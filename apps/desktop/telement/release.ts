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
 *        [--file-base <URL>]
 *
 * The directory holds the release's files under their release names (`telement-v<version>-macos-arm64.zip` and so
 * on). The version is the one in package.json, which the release was built with. Each file gets a `.minisig` made
 * with the key (by default `~/.minisign/telement.key`, asked for its password once), checked against
 * `release/minisign.pub`, which the app's updater installs nothing without. Nothing is signed before the files are found
 * to be GitHub's build of the release's tag, which `gh` downloads. `--file-base` is for testing an update before
 * publishing it: the feeds then point at the files under that URL, and only at those that are there, and nothing is
 * signed.
 */

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

import { type FeedDetails, macFeed, updateFileName } from "../src/telement/updateFeed.ts";

/** Where the files of each release are, under its tag. */
const RELEASE_DOWNLOADS = "https://git.hloth.dev/telement/telement-desktop/releases/download/";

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

/** The GitHub mirror, whose workflow builds every pushed release tag too and keeps its `SHA256SUMS` and Mac apps. */
const MIRROR = "telement-messenger/telement-desktop";
const MIRROR_WORKFLOW = "reproduce.yml";
const MIRROR_MAC_APPS = "macos-unsigned";

/** Requires the Mac files in a directory to be the given unsigned build with the team's signature. */
const VERIFY_MAC_SCRIPT = path.join(import.meta.dirname, "reproducible", "macos-verify.sh");

function sha256(file: string): string {
    return createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

/**
 * Throws unless the release's files for Linux, Windows and the web are the ones that its container built, so that no
 * file of a local build with the same name is signed.
 */
export function checkContainerFiles(dir: string, files: string[]): void {
    const lines = fs.readFileSync(path.join(dir, CONTAINER_SUMS), "utf8").trim().split("\n");
    const sums = new Map(lines.map((line) => [line.slice(66), line.slice(0, 64)]));
    const others = files.filter((file) => sums.get(file) !== sha256(path.join(dir, file)));
    if (others.length > 0) throw new Error(`Not the files that ${CONTAINER_SUMS} lists: ${others.join(", ")}`);
}

/**
 * Throws unless GitHub got the same files in `dir` from this commit, so that a wrong build is found before it is signed.
 * The Mac files have the maintainer's signature already, which `verifyMacScript` puts on GitHub's apps to compare them.
 * The commit also fixes the workflow that ran, except in a run for a pull request, which can bring its own.
 */
export function checkGitHubBuild(dir: string, commit: string, verifyMacScript = VERIFY_MAC_SCRIPT): void {
    const gh = (...args: string[]): string => execFileSync("gh", args, { encoding: "utf8" });
    const repo = ["--repo", MIRROR];
    const filter = ["--workflow", MIRROR_WORKFLOW, "--commit", commit];
    const runs: { databaseId: number; event: string; conclusion: string }[] = JSON.parse(
        gh("run", "list", ...repo, ...filter, "--json", "databaseId,event,conclusion"),
    );
    // GitHub can start two runs for one push, of which the workflow cancels the first
    const run = runs.find(
        ({ event, conclusion }) => (event === "push" || event === "workflow_dispatch") && conclusion !== "cancelled",
    );
    if (!run) throw new Error(`GitHub hasn't built ${commit}: is its tag in ${MIRROR}?`);

    const download = fs.mkdtempSync(path.join(os.tmpdir(), "telement-github-"));
    try {
        for (const artifact of [CONTAINER_SUMS, MIRROR_MAC_APPS]) {
            gh("run", "download", String(run.databaseId), ...repo, "--name", artifact, "--dir", download);
        }
        const [here, there] = [dir, download].map((folder) =>
            fs.readFileSync(path.join(folder, CONTAINER_SUMS), "utf8"),
        );
        if (here !== there) throw new Error(`GitHub built other files from ${commit}:\n${there}`);
        execFileSync(verifyMacScript, [path.join(download, `${MIRROR_MAC_APPS}.tar.gz`), dir], { stdio: "inherit" });
    } finally {
        fs.rmSync(download, { recursive: true });
    }
}

/** Returns the names of the release's files. Throws naming every one that is missing or that the container didn't build. */
export function checkReleaseFiles(dir: string, version: string): string[] {
    const files = releaseFiles(version);
    const blockmap = `${files.windowsSetup}.blockmap`;
    const containerFiles = [files.windowsSetup, blockmap, files.windowsZip, files.deb, files.tarGz, files.web];
    const assets = [files.macZip.arm64, files.macZip.x86_64, ...containerFiles];
    const missing = [...assets, CONTAINER_SUMS].filter((file) => !fs.existsSync(path.join(dir, file)));
    if (missing.length > 0) throw new Error(`Missing from ${dir}: ${missing.join(", ")}`);
    checkContainerFiles(dir, containerFiles);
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

function main(): void {
    const { positionals, values } = parseArgs({
        allowPositionals: true,
        options: { "notes": { type: "string" }, "file-base": { type: "string" }, "minisign-key": { type: "string" } },
    });
    const [dir] = positionals;
    if (!dir) {
        throw new Error(
            "Usage: release.ts <release directory> [--notes <text file>] [--minisign-key <file>] [--file-base <URL>]",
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

    // Before GitHub's build is downloaded, which takes a while
    checkReleaseFiles(dir, version);
    const secretKey = values["minisign-key"] ?? path.join(os.homedir(), ".minisign", "telement.key");
    const tag = `telement-v${version}`;
    const commit = execFileSync("git", ["rev-parse", "--verify", `refs/tags/${tag}^{commit}`], {
        cwd: desktopDir,
        encoding: "utf8",
    });
    checkGitHubBuild(dir, commit.trim());
    const { assets, signatures, feeds } = prepareRelease(dir, details, secretKey, MINISIGN_PUBLIC_KEY_FILE);

    console.log(`Signed ${assets.length} files and wrote the feeds of ${version}: ${feeds.join(", ")}`);
    console.log(`\nAttach to the release ${tag}, the feeds last, so that no feed names a missing file:`);
    for (const file of [...assets, ...signatures, ...feeds]) console.log(`  ${file}`);
    console.log("\nOnce the release is published, .forgejo/workflows/apt.yml puts the deb in apt; by hand it is:");
    console.log(`  ${aptUploadCommand(path.join(dir, releaseFiles(version).deb))}`);
}

if (fs.realpathSync(process.argv[1]) === import.meta.filename) main();
