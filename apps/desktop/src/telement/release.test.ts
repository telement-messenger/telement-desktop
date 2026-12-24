/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { GenericProvider } from "electron-updater/out/providers/GenericProvider.js";
import { findFile } from "electron-updater/out/providers/Provider.js";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
    aptUploadCommand,
    checkContainerFiles,
    checkMacZips,
    checkReleaseFiles,
    checkReleaseVersion,
    checkTag,
    fetchProviderFiles,
    prepareRelease,
    releaseFiles,
    releaseFileUrl,
    signFiles,
    windowsFeed,
    writeFeeds,
} from "../../telement/release.ts";

const DATE = "2026-12-08T12:00:00.000Z";

const hasMinisign = spawnSync("minisign", ["-v"]).status === 0;

/**
 * Where releases up to 1.12.37-1 look for their feeds: the latest release's. Later ones ask Forgejo's API for the
 * latest release and check signatures, but those older installs update only through the feeds, which every release
 * therefore keeps until nobody runs them. It is the repository's address before it moved, built into those installs,
 * which reach telement/telement-desktop through Forgejo's redirect.
 */
const LEGACY_FEED_BASE = "https://git.hloth.dev/valegram/telement/releases/download/latest/";

/**
 * Reads a Windows feed as electron-updater does, from the URL the app asks for, and returns the update it finds and
 * where it would download the installer from.
 */
async function readWindowsFeed(feed: string): Promise<{ requested: string; version: string; installer: string }> {
    let requested = "";
    const executor = {
        request: async (options: { protocol?: string; hostname?: string; path?: string }) => {
            requested = `${options.protocol}//${options.hostname}${options.path}`;
            return feed;
        },
    };
    const updater = { channel: null, isAddNoCacheQuery: false };
    const options = { provider: "generic" as const, url: LEGACY_FEED_BASE, channel: "telement-windows-x86_64" };
    const provider = new GenericProvider(options, updater as never, {
        executor: executor as never,
        platform: "win32",
        isUseMultipleRangeRequest: false,
    });
    const info = await provider.getLatestVersion();
    const installer = findFile(provider.resolveFiles(info), "exe")!;
    return { requested, version: info.version, installer: installer.url.href };
}

describe("release", () => {
    describe("version", () => {
        it.each(["1.12.37-1", "1.12.37-2", "1.13.0-10"])("takes %s", (version) => {
            expect(() => checkReleaseVersion(version)).not.toThrow();
        });

        // The updaters rank 1.12.37 above 1.12.37-2 and would never update to the second release on it
        it.each(["1.12.37", "1.12.37-0", "1.12.37-rc.0", "v1.12.37-1"])("refuses %s", (version) => {
            expect(() => checkReleaseVersion(version)).toThrow(/numbered on Element's version from 1/);
        });
    });

    it("points at a file of the release itself, which a newer release doesn't replace", () => {
        expect(releaseFileUrl("1.12.37-1", "telement-v1.12.37-1-macos-arm64.zip")).toBe(
            "https://git.hloth.dev/telement/telement-desktop/releases/download/telement-v1.12.37-1/telement-v1.12.37-1-macos-arm64.zip",
        );
    });

    it("gives electron-updater the latest version and its installer, where the app looks for them", async () => {
        const setupUrl = releaseFileUrl("1.12.37-1", "telement-v1.12.37-1-windows-x86_64-setup.exe");
        const feed = windowsFeed({ version: "1.12.37-1", date: DATE, notes: 'Line one\n"Two"' }, setupUrl, "c2hh", 42);
        expect(await readWindowsFeed(feed)).toEqual({
            requested: "https://git.hloth.dev/valegram/telement/releases/download/latest/telement-windows-x86_64.yml",
            version: "1.12.37-1",
            installer: setupUrl,
        });
    });

    it("prints the upload of the deb to the stable main component of the apt repository, without a token", () => {
        expect(aptUploadCommand("/r/telement-v1.12.37-1-linux-x86_64.deb")).toBe(
            'curl --user <forgejo-user>:<token> --upload-file "/r/telement-v1.12.37-1-linux-x86_64.deb" ' +
                "https://git.hloth.dev/api/packages/telement/debian/pool/stable/main/upload",
        );
    });

    describe("writeFeeds", () => {
        let dir: string;
        const files = releaseFiles("1.12.37-1");

        beforeEach(() => {
            dir = fs.mkdtempSync(path.join(os.tmpdir(), "telement-release-"));
        });

        afterEach(() => {
            fs.rmSync(dir, { recursive: true });
        });

        it("writes a feed for each Mac architecture and one for Windows, with the installer's size and SHA-512", async () => {
            for (const file of [files.macZip.arm64, files.macZip.x86_64]) fs.writeFileSync(path.join(dir, file), file);
            fs.writeFileSync(path.join(dir, files.windowsSetup), "installer");

            const written = writeFeeds(dir, { version: "1.12.37-1", date: DATE });

            expect(written).toEqual([
                "telement-macos-arm64.json",
                "telement-macos-x86_64.json",
                "telement-windows-x86_64.yml",
            ]);
            for (const arch of ["arm64", "x86_64"] as const) {
                const feed = JSON.parse(fs.readFileSync(path.join(dir, `telement-macos-${arch}.json`), "utf8"));
                expect(feed.releases[0].updateTo.url).toBe(releaseFileUrl("1.12.37-1", files.macZip[arch]));
            }
            const windows = fs.readFileSync(path.join(dir, "telement-windows-x86_64.yml"), "utf8");
            const sha512 = createHash("sha512").update("installer").digest("base64");
            expect(windows).toContain(`    sha512: "${sha512}"\n    size: 9\n`);
            expect((await readWindowsFeed(windows)).installer).toBe(releaseFileUrl("1.12.37-1", files.windowsSetup));
        });

        // To test an update before it's published, from a local server
        it("points a test's feeds at the files under another URL, and writes feeds only for the files there", () => {
            fs.writeFileSync(path.join(dir, files.macZip.arm64), "");

            const written = writeFeeds(dir, { version: "1.12.37-1", date: DATE }, "http://localhost:8765/");

            expect(written).toEqual(["telement-macos-arm64.json"]);
            const feed = JSON.parse(fs.readFileSync(path.join(dir, "telement-macos-arm64.json"), "utf8"));
            expect(feed.releases[0].updateTo.url).toBe(`http://localhost:8765/${files.macZip.arm64}`);
        });
    });

    describe("fetchProviderFiles", () => {
        const COMMIT = "0123456789abcdef0123456789abcdef01234567";
        const VERSION = "1.12.37-1";
        const { windowsSetup, windowsZip, deb, tarGz, web } = releaseFiles(VERSION);
        const NAMES = [windowsSetup, `${windowsSetup}.blockmap`, windowsZip, deb, tarGz, web];
        const API = "https://git.hloth.dev/api/v1/repos/telement/telement-desktop/actions";
        let dir: string;
        let requested: string[];

        beforeEach(() => {
            dir = fs.mkdtempSync(path.join(os.tmpdir(), "telement-release-"));
            fs.mkdirSync(path.join(dir, "release"));
            requested = [];
            vi.spyOn(console, "log").mockImplementation(() => {});
        });

        afterEach(() => {
            vi.unstubAllGlobals();
            vi.restoreAllMocks();
            fs.rmSync(dir, { recursive: true });
        });

        /** Builds the release's files at a provider, with this content, and returns the log of its job. */
        function build(provider: string, content: string): string {
            const folder = path.join(dir, provider);
            fs.mkdirSync(folder);
            for (const name of [...NAMES, "unexpected.txt"]) fs.writeFileSync(path.join(folder, name), content + name);
            const sum = (name: string): string =>
                createHash("sha256")
                    .update(fs.readFileSync(path.join(folder, name)))
                    .digest("hex");
            const lines = [`${"0".repeat(64)}  rustup-init`, ...NAMES.map((name) => `${sum(name)}  ${name}`), "done"];
            return lines.map((line) => `2026-12-24T10:00:00.1234567Z ${line}\n`).join("");
        }

        const RUN = { id: 7, html_url: "RUN" };

        /** Answers as Forgejo does for a run with these logs, and artifacts that each hold a provider's folder. */
        function stubForgejo(logs: Record<string, string>, artifacts: Record<string, string>, runs = [RUN]): void {
            const jobs = Object.keys(logs).map((provider, id) => ({ id, name: `build (${provider})` }));
            const list = Object.keys(artifacts).map((name) => ({
                name,
                expired: artifacts[name] === "expired",
                archive_download_url: `zip:${name}`,
            }));
            const answer = (url: string): string | Buffer | undefined => {
                const query = `workflow_id=release.yml&status=success&head_sha=${COMMIT}`;
                if (url === `${API}/runs?${query}`) return JSON.stringify({ workflow_runs: runs });
                if (url === `${API}/runs/7/jobs`) return JSON.stringify(jobs);
                if (url === `${API}/runs/7/artifacts`) return JSON.stringify(list);
                const job = jobs.find(({ id }) => url === `${API}/jobs/${id}/logs`);
                if (job) return Object.values(logs)[job.id];
                const folder = artifacts[url.replace("zip:", "")];
                if (!folder) return undefined;
                spawnSync("zip", ["-qr", path.join(dir, "artifact.zip"), "."], { cwd: path.join(dir, folder) });
                const content = fs.readFileSync(path.join(dir, "artifact.zip"));
                fs.rmSync(path.join(dir, "artifact.zip"));
                return content;
            };
            vi.stubGlobal("fetch", async (url: string) => {
                requested.push(url);
                const body = answer(url);
                return new Response(body as BodyInit, { status: body === undefined ? 404 : 200 });
            });
        }

        const fetchFiles = (): Promise<void> => fetchProviderFiles(path.join(dir, "release"), VERSION, COMMIT);
        const downloads = (): string[] => requested.filter((url) => url.startsWith("zip:"));

        it("gets the release's files when both providers' logs have the same checksums", async () => {
            const log = build("a", "same");
            stubForgejo({ digitalocean: log, hetzner: log }, { [`telement-v${VERSION}-hetzner`]: "a" });
            await fetchFiles();
            expect(fs.readdirSync(path.join(dir, "release")).sort()).toEqual([...NAMES, "SHA256SUMS"].sort());
            expect(downloads()).toHaveLength(1);

            await fetchFiles();
            expect(downloads()).toHaveLength(1);
            fs.appendFileSync(path.join(dir, "release", deb), "changed");
            await fetchFiles();
            expect(fs.readFileSync(path.join(dir, "release", deb), "utf8")).toBe(`same${deb}`);
        });

        it("refuses builds that differ, and files that aren't the ones of the checksums", async () => {
            const log = build("a", "same");
            const other = build("b", "other");
            stubForgejo({ hetzner: log, digitalocean: other }, { [`telement-v${VERSION}-hetzner`]: "a" });
            await expect(fetchFiles()).rejects.toThrow("The providers built different files: RUN");
            expect(fs.readdirSync(path.join(dir, "release"))).toEqual([]);

            stubForgejo({ hetzner: log, digitalocean: log }, { [`telement-v${VERSION}-digitalocean`]: "b" });
            await expect(fetchFiles()).rejects.toThrow("Not the files that SHA256SUMS lists");
        });

        it("refuses a log without the checksum of each file, or with two of one file", async () => {
            const log = build("a", "same");
            const line = log.split("\n").find((candidate) => candidate.endsWith(deb))!;
            for (const changed of [log.replace(`${line}\n`, ""), `${log}${line}\n`]) {
                stubForgejo({ hetzner: changed, digitalocean: changed }, { [`telement-v${VERSION}-hetzner`]: "a" });
                await expect(fetchFiles()).rejects.toThrow("Expected checksums of");
            }
        });

        it("says what is missing in Forgejo", async () => {
            const log = build("a", "same");
            stubForgejo({}, {}, []);
            await expect(fetchFiles()).rejects.toThrow(`No successful run of the release workflow for ${COMMIT}`);
            stubForgejo({ hetzner: log }, {});
            await expect(fetchFiles()).rejects.toThrow("No job of digitalocean in RUN");
            const expired = { [`telement-v${VERSION}-hetzner`]: "expired" };
            stubForgejo({ hetzner: log, digitalocean: log }, expired);
            await expect(fetchFiles()).rejects.toThrow("Forgejo no longer has the run's files");
        });
    });

    describe("checkTag", () => {
        let dir: string;

        beforeEach(() => {
            dir = fs.mkdtempSync(path.join(os.tmpdir(), "telement-release-"));
        });

        afterEach(() => {
            fs.rmSync(dir, { recursive: true });
        });

        const KEY = "036F7D224297D873A4FCE9DA299E9A450132A28C";

        /** Stands in for gpg, which needs the maintainer's key: signs with nothing, and reports this when verifying. */
        function stubGpg(...status: string[]): void {
            const lines = status.map((line) => `echo '[GNUPG:] ${line} rest'`).join("; ");
            const script = `#!/bin/sh
case "$*" in
*--verify*) ${lines || ":"} ;;
*) echo '[GNUPG:] SIG_CREATED ' >&2; echo '-----BEGIN PGP SIGNATURE-----'; echo '-----END PGP SIGNATURE-----' ;;
esac
`;
            fs.writeFileSync(path.join(dir, "gpg"), script, { mode: 0o755 });
        }

        it("accepts only a tag with the maintainer's signature that the repository has too", () => {
            const git = (folder: string, ...args: string[]): string => {
                const config = ["user.name=t", "user.email=t@example.org", "commit.gpgSign=false", "tag.gpgSign=false"];
                const options = { cwd: path.join(dir, folder), encoding: "utf8" } as const;
                return spawnSync("git", [...config.flatMap((entry) => ["-c", entry]), ...args], options).stdout.trim();
            };
            const [forge, local] = [path.join(dir, "forge"), path.join(dir, "local")];
            const push = (tag: string): string => git("local", "push", "-q", "origin", tag);
            git(".", "init", "-q", "forge");
            git("forge", "commit", "-q", "--allow-empty", "-m", "a");
            git(".", "clone", "-q", "forge", "local");
            git("local", "config", "gpg.program", path.join(dir, "gpg"));

            stubGpg(`GOODSIG ${KEY.slice(-16)}`, `VALIDSIG ${KEY}`);
            git("local", "tag", "-s", "v1", "-m", "first");
            expect(() => checkTag("v1", local, forge)).toThrow("v1 isn't the tag in");
            push("v1");
            expect(checkTag("v1", local, forge)).toEqual({
                commit: git("forge", "rev-parse", "HEAD"),
                time: Number(git("forge", "log", "-1", "--format=%ct")),
            });

            for (const status of [
                [],
                [`REVKEYSIG ${KEY.slice(-16)}`, `VALIDSIG ${KEY}`],
                [`GOODSIG ${"1".repeat(16)}`, `VALIDSIG ${"1".repeat(40)}`],
                [`GOODSIG 1 [GNUPG:] GOODSIG ${KEY.slice(-16)} [GNUPG:] VALIDSIG ${KEY}`],
            ]) {
                stubGpg(...status);
                expect(() => checkTag("v1", local, forge)).toThrow("v1 isn't signed with");
            }
            git("local", "tag", "-a", "unsigned", "-m", "no signature");
            git("local", "tag", "light");
            for (const tag of ["unsigned", "light"]) {
                push(tag);
                expect(() => checkTag(tag, local, forge)).toThrow(`${tag} isn't signed with`);
            }
            git("local", "tag", "-f", "-s", "v1", "-m", "another tag on the same commit");
            expect(() => checkTag("v1", local, forge)).toThrow("v1 isn't the tag in");
        });
    });

    describe("checkMacZips", () => {
        const VERSION = "1.12.37-1";
        const { macZip, tarGz } = releaseFiles(VERSION);
        const { arm64, x86_64 } = macZip;
        const COMMIT_TIME = 1_798_027_201;
        let dir: string;

        beforeEach(() => {
            dir = fs.mkdtempSync(path.join(os.tmpdir(), "telement-release-"));
            const resources = `telement-desktop-${VERSION}/resources`;
            fs.mkdirSync(path.join(dir, resources), { recursive: true });
            fs.writeFileSync(path.join(dir, resources, "webapp.asar"), "the web app");
            spawnSync("tar", ["-czf", tarGz, resources], { cwd: dir });
        });

        afterEach(() => {
            fs.rmSync(dir, { recursive: true });
        });

        /** Zips a web app and another file, with these times, as macos-build.sh does. */
        function pack(zip: string, webApp: string, webAppTime: number, otherTime: number): void {
            const resources = "Telement.app/Contents/Resources";
            fs.mkdirSync(path.join(dir, resources), { recursive: true });
            for (const [name, content, time] of [
                ["webapp.asar", webApp, webAppTime],
                ["other", "", otherTime],
            ] as const) {
                fs.writeFileSync(path.join(dir, resources, name), content);
                fs.utimesSync(path.join(dir, resources, name), time, time);
            }
            fs.rmSync(path.join(dir, zip), { force: true });
            const files = ["webapp.asar", "other"].map((name) => `${resources}/${name}`);
            spawnSync("zip", ["-q", "-X", zip, ...files], { cwd: dir, env: { ...process.env, TZ: "UTC" } });
        }

        it("accepts only zips with the release's web app whose every entry has the commit's time", () => {
            const check =
                (time = COMMIT_TIME) =>
                () =>
                    checkMacZips(dir, VERSION, time);
            pack(arm64, "the web app", COMMIT_TIME, COMMIT_TIME);
            expect(check()).toThrow(`Missing from ${dir}: ${x86_64}`);
            pack(x86_64, "the web app", COMMIT_TIME, COMMIT_TIME);
            expect(check()).not.toThrow();
            expect(check(COMMIT_TIME + 60)).toThrow(`${arm64} wasn't built from`);
            pack(x86_64, "the web app", COMMIT_TIME, COMMIT_TIME + 60);
            expect(check()).toThrow(`${x86_64} wasn't built from`);
            pack(x86_64, "an old web app", COMMIT_TIME, COMMIT_TIME);
            expect(check()).toThrow(`${x86_64} was built with another web app than ${tarGz}`);
        });
    });

    describe("prepareRelease", () => {
        let dir: string;
        const files = releaseFiles("1.12.37-1");
        const updateFiles = [files.macZip.arm64, files.macZip.x86_64, files.windowsSetup];

        beforeEach(() => {
            dir = fs.mkdtempSync(path.join(os.tmpdir(), "telement-release-"));
            for (const file of updateFiles) fs.writeFileSync(path.join(dir, file), file);
        });

        afterEach(() => {
            fs.rmSync(dir, { recursive: true });
        });

        /** Lists the files as sha256sum does, which the release container runs. */
        function writeSums(names: string[]): void {
            const sum = (name: string): string =>
                createHash("sha256")
                    .update(fs.readFileSync(path.join(dir, name)))
                    .digest("hex");
            fs.writeFileSync(path.join(dir, "SHA256SUMS"), names.map((name) => `${sum(name)}  ${name}\n`).join(""));
        }

        it("refuses a file that the release container didn't build or that changed since", () => {
            writeSums([files.windowsSetup]);
            expect(() => checkContainerFiles(dir, [files.windowsSetup])).not.toThrow();
            fs.appendFileSync(path.join(dir, files.windowsSetup), "changed");
            expect(() => checkContainerFiles(dir, [files.windowsSetup, files.macZip.arm64])).toThrow(
                `Not the files that SHA256SUMS lists: ${files.windowsSetup}, ${files.macZip.arm64}`,
            );
        });

        it("names every file the release lacks", () => {
            expect(() => checkReleaseFiles(dir, "1.12.37-1")).toThrow(
                `Missing from ${dir}: ${files.windowsSetup}.blockmap, ${files.windowsZip}, ` +
                    `${files.deb}, ${files.tarGz}, ${files.web}, SHA256SUMS`,
            );
        });

        it.skipIf(!hasMinisign)("signs every file, the blockmap too, and writes the feeds", () => {
            spawnSync("minisign", ["-G", "-W", "-f", "-p", "test.pub", "-s", "test.key"], { cwd: dir });
            const blockmap = `${files.windowsSetup}.blockmap`;
            for (const file of [blockmap, files.windowsZip, files.deb, files.tarGz, files.web]) {
                fs.writeFileSync(path.join(dir, file), file);
            }
            writeSums([files.windowsSetup, blockmap, files.windowsZip, files.deb, files.tarGz, files.web]);

            const { assets, signatures, feeds } = prepareRelease(
                dir,
                { version: "1.12.37-1", date: DATE },
                path.join(dir, "test.key"),
                path.join(dir, "test.pub"),
            );

            expect(assets).toEqual([
                files.macZip.arm64,
                files.macZip.x86_64,
                files.windowsSetup,
                blockmap,
                files.windowsZip,
                files.deb,
                files.tarGz,
                files.web,
            ]);
            expect(signatures).toEqual(assets.map((file) => `${file}.minisig`));
            expect(feeds).toEqual([
                "telement-macos-arm64.json",
                "telement-macos-x86_64.json",
                "telement-windows-x86_64.yml",
            ]);
            for (const file of [...signatures, ...feeds]) expect(fs.existsSync(path.join(dir, file))).toBe(true);
        });
    });

    describe("signFiles", () => {
        let dir: string;

        beforeEach(() => {
            dir = fs.mkdtempSync(path.join(os.tmpdir(), "telement-sign-"));
            // A key without a password, made for this test only
            spawnSync("minisign", ["-G", "-W", "-f", "-p", "test.pub", "-s", "test.key"], { cwd: dir });
            fs.writeFileSync(path.join(dir, "a.zip"), "a");
            fs.writeFileSync(path.join(dir, "b.exe"), "b");
        });

        afterEach(() => {
            fs.rmSync(dir, { recursive: true });
        });

        it.skipIf(!hasMinisign)("signs each file under its own name and checks it against the public key", () => {
            const key = path.join(dir, "test.key");
            expect(signFiles(dir, ["a.zip", "b.exe"], key, path.join(dir, "test.pub"))).toEqual([
                "a.zip.minisig",
                "b.exe.minisig",
            ]);
            expect(fs.readFileSync(path.join(dir, "b.exe.minisig"), "utf8")).toContain("\tfile:b.exe\t");
        });

        it.skipIf(!hasMinisign)("throws when the signatures aren't the public key's", () => {
            fs.renameSync(path.join(dir, "test.pub"), path.join(dir, "first.pub"));
            spawnSync("minisign", ["-G", "-W", "-f", "-p", "other.pub", "-s", "other.key"], { cwd: dir });
            expect(() => signFiles(dir, ["a.zip"], path.join(dir, "other.key"), path.join(dir, "first.pub"))).toThrow(
                "minisign -V failed",
            );
        });
    });
});
