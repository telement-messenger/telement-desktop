/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { type ChildProcess, execFile, spawn } from "node:child_process";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

import { macFeed, updateFileName } from "./updateFeed.js";

/**
 * Whether the app runs from where its installer put it, next to the uninstaller, rather than from the portable zip,
 * which an update by installer would turn into a second, installed copy.
 */
export function isInstalledByNsis(execPath: string, productName: string): boolean {
    return fs.existsSync(path.join(path.dirname(execPath), `Uninstall ${productName}.exe`));
}

/** A release version: Element's version and the number of the release on it, as in 1.12.37-1. */
const VERSION = /^(\d+)\.(\d+)\.(\d+)-([1-9]\d*)$/;

/** How long the helper may take to check a signature, which reads the whole file. */
const VERIFY_TIMEOUT_MS = 120_000;

/** The latest release, as the updater needs it. */
export interface LatestRelease {
    version: string;
    /** Its notes, without the checksums and their signature under them. */
    notes: string;
    date: Date;
    /** Its files' download URLs and sizes, by name. */
    assets: Map<string, { url: string; size: number }>;
}

/**
 * Compares two release versions: negative when `a` is older than `b`. A version that isn't a release one ranks below
 * every release, so it never counts as an update.
 */
export function compareVersions(a: string, b: string): number {
    const parts = (version: string): number[] => VERSION.exec(version)?.slice(1).map(Number) ?? [-1, 0, 0, 0];
    const [left, right] = [parts(a), parts(b)];
    for (let index = 0; index < 4; index++) {
        if (left[index] !== right[index]) return left[index] - right[index];
    }
    return 0;
}

/** Reads Forgejo's answer for the latest release; null for one that isn't a Telement release. */
export function parseRelease(value: unknown): LatestRelease | null {
    const release = value as {
        tag_name?: unknown;
        body?: unknown;
        published_at?: unknown;
        draft?: unknown;
        prerelease?: unknown;
        assets?: Array<{ name?: unknown; browser_download_url?: unknown; size?: unknown }>;
    } | null;
    const version = typeof release?.tag_name === "string" ? /^telement-v(.+)$/.exec(release.tag_name)?.[1] : undefined;
    if (!version || !VERSION.test(version) || release?.draft || release?.prerelease) return null;
    const assets = new Map<string, { url: string; size: number }>();
    for (const asset of release?.assets ?? []) {
        if (typeof asset.name !== "string" || typeof asset.browser_download_url !== "string") continue;
        assets.set(asset.name, {
            url: asset.browser_download_url,
            size: typeof asset.size === "number" ? asset.size : -1,
        });
    }
    const body = typeof release?.body === "string" ? release.body : "";
    return {
        version,
        // Forgejo's form sends its text with \r\n
        notes: body.replaceAll("\r\n", "\n").split("\n---\n")[0].trim(),
        date: new Date(typeof release?.published_at === "string" ? release.published_at : 0),
        assets,
    };
}

/** Checks a downloaded file against its signature, rejecting when it doesn't match. */
export type VerifyFile = (file: string, signature: string, name: string) => Promise<void>;

/** Checks signatures with the media helper's `verify` command, against the key built into the app. */
export function helperVerifier(helper: string, publicKey: string): VerifyFile {
    return (file, signature, name) =>
        new Promise((resolve, reject) => {
            execFile(
                helper,
                ["verify", file, signature, publicKey, name],
                { timeout: VERIFY_TIMEOUT_MS, windowsHide: true },
                (error, _stdout, stderr) => (error ? reject(new Error(stderr.trim() || error.message)) : resolve()),
            );
        });
}

/** What ForgejoUpdater needs from the app; `spawnInstaller` is for tests. */
export interface ForgejoUpdaterOptions {
    /** The running app's version. */
    currentVersion: string;
    platform: NodeJS.Platform;
    arch: string;
    /** Where updates are downloaded to; deleted by each check. Asked for then, as the profile can move it. */
    downloadDir: () => string;
    /** Checks a download's signature; null when the helper is missing, which turns updates off. */
    verify: () => VerifyFile | null;
    /** Squirrel.Mac, Electron's updater on macOS, which installs a verified zip that is signed like the app. */
    squirrel?: Electron.AutoUpdater;
    /** Quits the app, for the Windows installer to replace it. */
    quit: () => void;
    fetch: (url: string, init?: RequestInit) => Promise<Response>;
    spawnInstaller?: (file: string, args: string[]) => ChildProcess;
}

/**
 * Updates the app from the latest release on Forgejo, as Electron's updater does, with the same events, for
 * `updater.ts`. Its feed URL is the Forgejo API's latest release. A newer release's file for this platform downloads
 * with its minisign signature, which the helper checks against the key built into the app, and its name in the
 * signature against the file's, before anything installs it. On macOS, Squirrel then takes the verified zip from a
 * server on 127.0.0.1 and also checks that it is signed with the app's Developer ID, and installs it on quitting too;
 * on Windows only `quitAndInstall` installs it, by starting the installer silently. Downloads go nowhere else: a file
 * that doesn't verify is deleted and reported as an error.
 */
export class ForgejoUpdater extends EventEmitter implements Electron.AutoUpdater {
    private feedUrl = "";
    private phase?: "checking" | "downloading";
    /** The file downloaded and verified, ready to install. */
    private ready?: string;

    public constructor(private readonly options: ForgejoUpdaterOptions) {
        super();
    }

    public setFeedURL({ url }: Electron.FeedURLOptions): void {
        this.feedUrl = url;
    }

    public getFeedURL(): string {
        return this.feedUrl;
    }

    public checkForUpdates(): void {
        if (this.phase) {
            // "Check for update", pressed during a download, shows the download
            if (this.phase === "downloading") this.emit("update-available");
            return;
        }
        this.phase = "checking";
        this.check()
            .catch((error: Error) => this.emit("error", error))
            .finally(() => (this.phase = undefined));
    }

    public quitAndInstall(): void {
        if (!this.ready) return;
        if (this.options.platform === "darwin") {
            this.options.squirrel?.quitAndInstall();
            return;
        }
        // As electron-updater did for the NSIS installer: silently, starting the app again once installed
        const installer = (this.options.spawnInstaller ?? spawnDetached)(this.ready, [
            "--updated",
            "/S",
            "--force-run",
        ]);
        installer.unref();
        this.options.quit();
    }

    private async check(): Promise<void> {
        const { currentVersion, platform, arch } = this.options;
        // What the last update left; updater.ts doesn't check again once one is ready
        const dir = this.options.downloadDir();
        await fs.promises.rm(dir, { recursive: true, force: true });
        const response = await this.options.fetch(this.feedUrl, { headers: { accept: "application/json" } });
        if (response.status === 404) return void this.emit("update-not-available");
        if (!response.ok) throw new Error(`Forgejo answered ${response.status} for the latest release`);
        const release = parseRelease(await response.json());
        const name = release && updateFileName(release.version, platform, arch);
        if (!release || !name || compareVersions(release.version, currentVersion) <= 0) {
            return void this.emit("update-not-available");
        }
        const file = release.assets.get(name);
        const signature = release.assets.get(`${name}.minisig`);
        if (!file || !signature) throw new Error(`The release ${release.version} has no signed ${name}`);
        const verify = this.options.verify();
        if (!verify) throw new Error("Updates can't be checked without the media helper");
        this.phase = "downloading";
        this.emit("update-available");

        await fs.promises.mkdir(dir, { recursive: true });
        const filePath = path.join(dir, name);
        const signaturePath = `${filePath}.minisig`;
        try {
            await this.download(signature.url, signaturePath, signature.size);
            await this.download(file.url, filePath, file.size);
            await verify(filePath, signaturePath, name);
            if (platform === "darwin") await this.handToSquirrel(release, filePath);
        } catch (error) {
            await fs.promises.rm(dir, { recursive: true, force: true });
            throw error;
        }
        this.ready = filePath;
        this.emit("update-downloaded", {}, release.notes, release.version, release.date, file.url);
    }

    private async download(url: string, to: string, size: number): Promise<void> {
        const response = await this.options.fetch(url);
        if (!response.ok || !response.body) throw new Error(`Downloading ${url} failed with ${response.status}`);
        await pipeline(Readable.fromWeb(response.body as never), fs.createWriteStream(to));
        const written = (await fs.promises.stat(to)).size;
        if (size >= 0 && written !== size) throw new Error(`Downloaded ${written} bytes of ${url}, not ${size}`);
    }

    /**
     * Has Squirrel.Mac download the verified zip from a server on 127.0.0.1 that serves only that zip and a feed for
     * it, and waits until Squirrel has it ready to install, which includes its check of the app's signature.
     */
    private async handToSquirrel(release: LatestRelease, zip: string): Promise<void> {
        const squirrel = this.options.squirrel;
        if (!squirrel) throw new Error("Squirrel.Mac isn't available");
        const server = http.createServer((request, response) => {
            const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
            if (request.url === "/feed.json") {
                response.writeHead(200, { "content-type": "application/json" });
                response.end(
                    macFeed({ version: release.version, date: release.date.toISOString() }, `${base}/update.zip`),
                );
            } else if (request.url === "/update.zip") {
                response.writeHead(200, { "content-type": "application/zip" });
                fs.createReadStream(zip).pipe(response);
            } else {
                response.writeHead(404).end();
            }
        });
        await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
        try {
            await new Promise<void>((resolve, reject) => {
                const done = (): void => {
                    squirrel.off("error", failed);
                    resolve();
                };
                const failed = (error: Error): void => {
                    squirrel.off("update-downloaded", done);
                    reject(error);
                };
                squirrel.once("update-downloaded", done);
                squirrel.once("error", failed);
                squirrel.setFeedURL({
                    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/feed.json`,
                    serverType: "json",
                });
                squirrel.checkForUpdates();
            });
        } finally {
            server.close();
        }
    }
}

function spawnDetached(file: string, args: string[]): ChildProcess {
    return spawn(file, args, { detached: true, stdio: "ignore" });
}
