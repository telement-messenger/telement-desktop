/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { describe, expect, it } from "vitest";

import { macFeed, updateFileName } from "./updateFeed.js";

describe("macFeed", () => {
    it("gives Squirrel.Mac the latest version and its zip, under its own version", () => {
        const feed = JSON.parse(
            macFeed({ version: "1.12.37-1", date: "2026-12-08T12:00:00.000Z", notes: "- Custom emoji" }, "https://z"),
        );
        expect(feed).toEqual({
            currentRelease: "1.12.37-1",
            releases: [
                {
                    version: "1.12.37-1",
                    updateTo: {
                        version: "1.12.37-1",
                        name: "1.12.37-1",
                        url: "https://z",
                        pub_date: "2026-12-08T12:00:00.000Z",
                        notes: "- Custom emoji",
                    },
                },
            ],
        });
    });
});

describe("updateFileName", () => {
    it.each([
        ["darwin", "arm64", "telement-v1.12.38-1-macos-arm64.zip"],
        ["darwin", "x64", "telement-v1.12.38-1-macos-x86_64.zip"],
        ["win32", "x64", "telement-v1.12.38-1-windows-x86_64-setup.exe"],
        ["win32", "arm64", null],
        ["linux", "x64", null],
    ])("updates %s on %s with %s", (platform, arch, name) => {
        expect(updateFileName("1.12.38-1", platform, arch)).toBe(name);
    });
});
