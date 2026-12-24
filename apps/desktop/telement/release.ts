/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

/**
 * Signs a release's files with minisign, writes the update feeds of releases up to 1.12.37-1 next to them, and lists
 * what to upload.
 *
 * Usage: node apps/desktop/telement/release.ts <release directory> [--notes <text file>] [--minisign-key <file>]
 *        [--fetch] [--file-base <URL>]
 *
 * The directory holds the release's files under their release names (`telement-v<version>-macos-arm64.zip` and so
 * on). The version is the one in package.json, which the release was built with. Each file gets a `.minisig` made
 * with the key (by default `~/.minisign/telement.key`, asked for its password once), checked against
 * `release/minisign.pub`, which the app's updater installs nothing without. Nothing is signed before the files
 * for Linux, Windows and the web are found to be the ones that both providers built from the release's tag, and the Mac
 * zips to have the time of its commit and the same web app. `--fetch` only downloads the providers' files, as
 * `macos-build.sh` needs the web app from them. `--file-base` is for testing an update before publishing it: the feeds then
 * point at the files under that URL, and only at those that are there, and nothing is signed.
 */

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

import { type FeedDetails, macFeed, updateFileName } from "../src/telement/updateFeed.ts";

const REPOSITORY = "https://git.hloth.dev/telement/telement-desktop";

/** Where the files of each release are, under its tag. */
const RELEASE_DOWNLOADS = `${REPOSITORY}/releases/download/`;

/** The feeds that installs up to 1.12.37-1 read to find the latest version. */
const MAC_FEED_ASSETS = { arm64: "telement-macos-arm64.json", x86_64: "telement-macos-x86_64.json" };
const WINDOWS_FEED_ASSET = "telement-windows-x86_64.yml";

/** The public key whose signatures the app's updater accepts, as a minisign public key file. */
const MINISIGN_PUBLIC_KEY_FILE = path.join(import.meta.dirname, "release", "minisign.pub");

/**
 * Forgejo's apt repository of the telement organization, and where the deb of each release goes in it. Releases after
 * 1.12.37-1 go here, to the owner of the repository; the valegram organization's apt repository, which had 1.12.37-1,
 * is deleted with that organization.
 */
const APT_REPOSITORY = "https://git.hloth.dev/api/packages/telement/debian";
const APT_DISTRIBUTION = "stable";
const APT_COMPONENT = "main";

/**
 * Throws unless the version is that of a release: Element's version and the number of the release on it, from 1.
 * A bare upstream version would rank above the later releases on it for the updaters (semver ranks 1.12.37 above
 * 1.12.37-2), and they would never update to them.
 */
export function checkReleaseVersion(version: string): void {
    if (!/^\d+\.\d+\.\d+-[1-9]\d*$/.test(version)) {
        throw new Error(
            `${version} isn't a release version: releases are numbered on Element's version from 1, as in 1.12.37-1`,
        );
    }
}

/** The names of a release's files. */
export function releaseFiles(version: string): {
    macZip: Record<"arm64" | "x86_64", string>;
    windowsSetup: string;
    windowsZip: string;
    deb: string;
    tarGz: string;
    /** The web app, to serve from one's own server. */
    web: string;
} {
    const prefix = `telement-v${version}`;
    return {
        macZip: {
            arm64: updateFileName(version, "darwin", "arm64")!,
            x86_64: updateFileName(version, "darwin", "x64")!,
        },
        windowsSetup: updateFileName(version, "win32", "x64")!,
        windowsZip: `${prefix}-windows-x86_64.zip`,
        deb: `${prefix}-linux-x86_64.deb`,
        tarGz: `${prefix}-linux-x86_64.tar.gz`,
        web: `${prefix}-web.tar.gz`,
    };
}

/** The URL of a file of the release with this version, which stays the same once newer releases come out. */
export function releaseFileUrl(version: string, file: string): string {
    return `${RELEASE_DOWNLOADS}telement-v${version}/${file}`;
}

/**
 * The YAML feed that electron-updater reads on Windows: the latest version and its installer, with the installer's
 * SHA-512 in base64, which electron-updater checks the download against.
 */
export function windowsFeed(
    { version, date, notes }: FeedDetails,
    setupUrl: string,
    sha512: string,
    size: number,
): string {
    // JSON strings are YAML strings too, with the same escapes
    const lines = [
        `version: ${JSON.stringify(version)}`,
        "files:",
        `  - url: ${JSON.stringify(setupUrl)}`,
        `    sha512: ${JSON.stringify(sha512)}`,
        `    size: ${size}`,
        `path: ${JSON.stringify(setupUrl)}`,
        `sha512: ${JSON.stringify(sha512)}`,
        `releaseDate: ${JSON.stringify(date)}`,
        `releaseName: ${JSON.stringify(version)}`,
    ];
    if (notes) lines.push(`releaseNotes: ${JSON.stringify(notes)}`);
    return lines.join("\n") + "\n";
}

function sha512Base64(file: string): string {
    return createHash("sha512").update(fs.readFileSync(file)).digest("base64");
}

/**
 * Writes the feeds of the release's files in `dir` next to them and returns their names. They point at the files under
 * `fileBase`, if given, for a test.
 */
export function writeFeeds(dir: string, details: FeedDetails, fileBase?: string): string[] {
    const files = releaseFiles(details.version);
    const has = (file: string): boolean => fs.existsSync(path.join(dir, file));
    const url = (file: string): string => (fileBase ? `${fileBase}${file}` : releaseFileUrl(details.version, file));

    const written: string[] = [];
    for (const arch of ["arm64", "x86_64"] as const) {
        if (!has(files.macZip[arch])) continue;
        fs.writeFileSync(path.join(dir, MAC_FEED_ASSETS[arch]), macFeed(details, url(files.macZip[arch])));
        written.push(MAC_FEED_ASSETS[arch]);
    }
    if (has(files.windowsSetup)) {
        const setup = path.join(dir, files.windowsSetup);
        const feed = windowsFeed(details, url(files.windowsSetup), sha512Base64(setup), fs.statSync(setup).size);
        fs.writeFileSync(path.join(dir, WINDOWS_FEED_ASSET), feed);
        written.push(WINDOWS_FEED_ASSET);
    }
    return written;
}

/**
 * Signs each file with minisign, as `<file>.minisig`, asking for the key's password once, and checks every signature
 * against the public key the app has. Throws when minisign fails or a signature doesn't check out.
 */
export function signFiles(dir: string, files: string[], secretKey: string, publicKeyFile: string): string[] {
    const run = (args: string[], quiet: boolean): void => {
        const result = spawnSync("minisign", args, { cwd: dir, stdio: quiet ? "pipe" : "inherit" });
        if (result.error) throw result.error;
        if (result.status !== 0) throw new Error(`minisign ${args[0]} failed: ${result.stderr ?? ""}`.trim());
    };
    run(["-S", "-s", secretKey, "-m", ...files], false);
    for (const file of files) run(["-V", "-q", "-p", publicKeyFile, "-m", file], true);
    return files.map((file) => `${file}.minisig`);
}

/** What `reproducible/build.sh` writes next to the files it builds: their SHA-256, the same at every provider. */
const CONTAINER_SUMS = "SHA256SUMS";

/** Forgejo's API for the repository's workflows. */
const ACTIONS_API = "https://git.hloth.dev/api/v1/repos/telement/telement-desktop/actions";
const PROVIDERS = ["hetzner", "digitalocean"];

/** The key that the maintainer signs the tags and the release notes with. */
const PGP_KEY = "036F7D224297D873A4FCE9DA299E9A450132A28C";

function sha256(file: string): string {
    return createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

/** The files that both providers build in the container, for Linux, Windows and the web. */
function containerFiles(version: string): string[] {
    const { windowsSetup, windowsZip, deb, tarGz, web } = releaseFiles(version);
    return [windowsSetup, `${windowsSetup}.blockmap`, windowsZip, deb, tarGz, web];
}

/** Those of the files that aren't in `dir` or don't have the checksum there. */
function otherThanContainerFiles(dir: string, files: string[]): string[] {
    const lines = fs.readFileSync(path.join(dir, CONTAINER_SUMS), "utf8").trim().split("\n");
    const sums = new Map(lines.map((line) => [line.slice(66), line.slice(0, 64)]));
    return files.filter(
        (file) => !fs.existsSync(path.join(dir, file)) || sums.get(file) !== sha256(path.join(dir, file)),
    );
}

/**
 * Throws unless the release's files for Linux, Windows and the web are the ones that its container built, so that no
 * file of a local build with the same name is signed.
 */
export function checkContainerFiles(dir: string, files: string[]): void {
    const others = otherThanContainerFiles(dir, files);
    if (others.length > 0) throw new Error(`Not the files that ${CONTAINER_SUMS} lists: ${others.join(", ")}`);
}

/** Returns the checksum lines that the container printed for these files. */
function checksumsInLog(log: string, files: string[]): string {
    const lines = Array.from(log.matchAll(/ ([0-9a-f]{64} {2}(telement-v\S+))\r?$/gm));
    const names = lines.map(([, , name]) => name);
    if (names.toSorted().join() !== files.toSorted().join()) {
        throw new Error(`Expected checksums of ${files.join(", ")} in the log, found: ${names.join(", ")}`);
    }
    return lines.map(([, line]) => `${line}\n`).join("");
}

/**
 * Gets the files for Linux, Windows and the web that both providers built from this commit into `dir`, unless they are
 * there already, and writes their checksums there. Throws when the providers' checksums differ. These come from the log of
 * each provider's own job, as Forgejo lets every job of a run replace the files of the others.
 */
export async function fetchProviderFiles(dir: string, version: string, commit: string): Promise<void> {
    const get = async (url: string): Promise<Response> => {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`${url} answered ${response.status}`);
        return response;
    };
    const query = new URLSearchParams({ workflow_id: "release.yml", status: "success", head_sha: commit });
    const [run] = (await (await get(`${ACTIONS_API}/runs?${query}`)).json()).workflow_runs;
    if (!run) throw new Error(`No successful run of the release workflow for ${commit}`);

    const files = containerFiles(version);
    const jobs: { id: number; name: string }[] = await (await get(`${ACTIONS_API}/runs/${run.id}/jobs`)).json();
    const checksums = async (provider: string): Promise<string> => {
        const job = jobs.find(({ name }) => name === `build (${provider})`);
        if (!job) throw new Error(`No job of ${provider} in ${run.html_url}`);
        return checksumsInLog(await (await get(`${ACTIONS_API}/jobs/${job.id}/logs`)).text(), files);
    };
    const [sums, otherSums] = await Promise.all(PROVIDERS.map(checksums));
    if (sums !== otherSums) throw new Error(`The providers built different files: ${run.html_url}`);
    fs.writeFileSync(path.join(dir, CONTAINER_SUMS), sums);
    if (otherThanContainerFiles(dir, files).length === 0) return;

    const artifacts: { name: string; expired: boolean; archive_download_url: string }[] = await (
        await get(`${ACTIONS_API}/runs/${run.id}/artifacts`)
    ).json();
    const names = PROVIDERS.map((provider) => `telement-v${version}-${provider}`);
    const artifact = artifacts.find(({ name, expired }) => !expired && names.includes(name));
    if (!artifact) throw new Error(`Forgejo no longer has the run's files, start the workflow again: ${run.html_url}`);
    console.log(`Downloading the files that both providers built: ${run.html_url}`);
    const download = fs.mkdtempSync(path.join(os.tmpdir(), "telement-providers-"));
    try {
        const archive = path.join(download, "archive.zip");
        await fsp.writeFile(archive, (await get(artifact.archive_download_url)).body!);
        execFileSync("unzip", ["-qo", archive, ...files, "-d", dir]);
    } finally {
        fs.rmSync(download, { recursive: true });
    }
    checkContainerFiles(dir, files);
}

/**
 * Throws unless the tag has the maintainer's PGP signature, which GitHub and whoever verifies the release require, and
 * Forgejo has the same tag. Returns the tag's commit and its time.
 */
export function checkTag(tag: string, cwd: string, repository = REPOSITORY): { commit: string; time: number } {
    const git = (...args: string[]): string => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
    const ref = `refs/tags/${tag}`;
    if (git("ls-remote", repository, ref).split("\t")[0] !== git("rev-parse", "--verify", ref)) {
        throw new Error(`${tag} isn't the tag in ${repository}: push it first`);
    }
    const signature = spawnSync("git", ["verify-tag", "--raw", ref], { cwd, encoding: "utf8" }).stderr;
    const signed = [`GOODSIG ${PGP_KEY.slice(-16)}`, `VALIDSIG ${PGP_KEY}`];
    const lines = signature.split("\n");
    if (!signed.every((status) => lines.some((line) => line.startsWith(`[GNUPG:] ${status} `)))) {
        throw new Error(`${tag} isn't signed with ${PGP_KEY}`);
    }
    const [commit, time] = git("log", "-1", "--no-show-signature", "--format=%H %ct", ref).split(" ");
    return { commit, time: Number(time) };
}

/**
 * Throws unless the Mac zips are this commit's and hold the web app that both providers built, which is in the Linux
 * tar.gz. `macos-build.sh` gives every entry the commit's time, in UTC and, as zips have it, rounded up to two seconds.
 */
export function checkMacZips(dir: string, version: string, commitTime: number): void {
    const time = new Date((commitTime + (commitTime % 2)) * 1000).toISOString();
    const expected = time.slice(0, 19).replaceAll(/[-:]/g, "").replace("T", ".");
    const { macZip, tarGz } = releaseFiles(version);
    const read = (command: string, ...args: string[]): Buffer => execFileSync(command, args, { maxBuffer: 2 ** 30 });
    const webApp = read("tar", "-xzOf", path.join(dir, tarGz), `telement-desktop-${version}/resources/webapp.asar`);
    for (const zip of Object.values(macZip)) {
        if (!fs.existsSync(path.join(dir, zip))) throw new Error(`Missing from ${dir}: ${zip}`);
        const entries = execFileSync("zipinfo", ["-T", path.join(dir, zip)], { encoding: "utf8" });
        const times = new Set(entries.match(/\b\d{8}\.\d{6}\b/g));
        if (times.size !== 1 || !times.has(expected)) throw new Error(`${zip} wasn't built from the release's commit`);
        const macWebApp = read("unzip", "-p", path.join(dir, zip), "Telement.app/Contents/Resources/webapp.asar");
        if (!macWebApp.equals(webApp)) throw new Error(`${zip} was built with another web app than ${tarGz}`);
    }
}

/** Returns the names of the release's files. Throws naming every one that is missing or that the container didn't build. */
export function checkReleaseFiles(dir: string, version: string): string[] {
    const { arm64, x86_64 } = releaseFiles(version).macZip;
    const assets = [arm64, x86_64, ...containerFiles(version)];
    const missing = [...assets, CONTAINER_SUMS].filter((file) => !fs.existsSync(path.join(dir, file)));
    if (missing.length > 0) throw new Error(`Missing from ${dir}: ${missing.join(", ")}`);
    checkContainerFiles(dir, containerFiles(version));
    return assets;
}

/** Writes the feeds of the release in `dir`, signs its files after checking them, and returns what to attach. */
export function prepareRelease(
    dir: string,
    details: FeedDetails,
    secretKey: string,
    publicKeyFile: string,
): { assets: string[]; signatures: string[]; feeds: string[] } {
    const assets = checkReleaseFiles(dir, details.version);
    const feeds = writeFeeds(dir, details);
    const signatures = signFiles(dir, assets, secretKey, publicKeyFile);
    return { assets, signatures, feeds };
}

/** The command that puts the release's deb in the apt repository, for whoever has a token to upload packages. */
export function aptUploadCommand(debPath: string): string {
    const upload = `${APT_REPOSITORY}/pool/${APT_DISTRIBUTION}/${APT_COMPONENT}/upload`;
    return `curl --user <forgejo-user>:<token> --upload-file ${JSON.stringify(debPath)} ${upload}`;
}

function readVersion(packageJson: string): string {
    return JSON.parse(fs.readFileSync(packageJson, "utf8")).version;
}

async function main(): Promise<void> {
    const { positionals, values } = parseArgs({
        allowPositionals: true,
        options: {
            "notes": { type: "string" },
            "file-base": { type: "string" },
            "minisign-key": { type: "string" },
            "fetch": { type: "boolean" },
        },
    });
    const [dir] = positionals;
    if (!dir) {
        throw new Error(
            "Usage: release.ts <release directory> [--notes <text file>] [--minisign-key <file>] [--fetch] [--file-base <URL>]",
        );
    }

    const desktopDir = path.join(import.meta.dirname, "..");
    const version = readVersion(path.join(desktopDir, "package.json"));
    const webVersion = readVersion(path.join(desktopDir, "..", "web", "package.json"));
    if (webVersion !== version) throw new Error(`The web app is ${webVersion} and the desktop app ${version}`);
    checkReleaseVersion(version);

    const notes = values.notes ? fs.readFileSync(values.notes, "utf8").trim() : undefined;
    const details = { version, date: new Date().toISOString(), notes };
    const fileBase = values["file-base"];
    if (fileBase) {
        const feeds = writeFeeds(dir, details, fileBase);
        console.log(`Wrote ${feeds.join(", ")} for a test, pointing at ${fileBase}`);
        return;
    }

    const tag = `telement-v${version}`;
    const { commit, time } = checkTag(tag, desktopDir);
    if (values.fetch) {
        fs.mkdirSync(dir, { recursive: true });
        await fetchProviderFiles(dir, version, commit);
        console.log(`${dir} has the files that both providers built from ${tag}`);
        return;
    }
    await fetchProviderFiles(dir, version, commit);
    checkMacZips(dir, version, time);
    const secretKey = values["minisign-key"] ?? path.join(os.homedir(), ".minisign", "telement.key");
    const { assets, signatures, feeds } = prepareRelease(dir, details, secretKey, MINISIGN_PUBLIC_KEY_FILE);

    console.log(`Signed ${assets.length} files and wrote the feeds of ${version}: ${feeds.join(", ")}`);
    console.log(`\nAttach to the release ${tag}, the feeds last, so that no feed names a missing file:`);
    for (const file of [...assets, ...signatures, ...feeds]) console.log(`  ${file}`);
    console.log("\nOnce the release is published, .forgejo/workflows/apt.yml puts the deb in apt; by hand it is:");
    console.log(`  ${aptUploadCommand(path.join(dir, releaseFiles(version).deb))}`);
}

if (fs.realpathSync(process.argv[1]) === import.meta.filename) {
    main().catch((error) => {
        console.error(error);
        process.exitCode = 1;
    });
}
