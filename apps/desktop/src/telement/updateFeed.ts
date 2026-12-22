/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

/** What a feed says of a release, besides its files. */
export interface FeedDetails {
    version: string;
    /** The time of the release, ISO 8601 */
    date: string;
    notes?: string;
}

/** The JSON feed that Squirrel.Mac, Electron's updater on macOS, reads: the latest version and its zip. */
export function macFeed({ version, date, notes }: FeedDetails, zipUrl: string): string {
    const updateTo = { version, name: version, url: zipUrl, pub_date: date, ...(notes ? { notes } : {}) };
    return JSON.stringify({ currentRelease: version, releases: [{ version, updateTo }] }, null, 4) + "\n";
}

/** The release file that updates an app on this platform and architecture, or null where updates come otherwise. */
export function updateFileName(version: string, platform: string, arch: string): string | null {
    if (platform === "darwin" && arch === "arm64") return `telement-v${version}-macos-arm64.zip`;
    if (platform === "darwin" && arch === "x64") return `telement-v${version}-macos-x86_64.zip`;
    if (platform === "win32" && arch === "x64") return `telement-v${version}-windows-x86_64-setup.exe`;
    return null;
}
