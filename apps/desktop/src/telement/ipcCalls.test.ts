/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { afterEach, describe, expect, it, vi } from "vitest";
import { shell, systemPreferences } from "electron";

import { telementCalls } from "./ipcCalls.js";
import { compressMedia } from "./mediaHelper.js";

vi.mock("electron", () => ({
    app: { isPackaged: true },
    shell: { openExternal: vi.fn() },
    systemPreferences: { getMediaAccessStatus: vi.fn() },
}));
vi.mock("../config.js");
vi.mock("./mediaHelper.js", async (importOriginal) => ({
    ...(await importOriginal<typeof import("./mediaHelper.js")>()),
    findMediaHelper: vi.fn(() => "/resources/telement-media"),
    compressMedia: vi.fn(),
}));

function mockPlatform(platform: NodeJS.Platform): void {
    vi.spyOn(process, "platform", "get").mockReturnValue(platform);
}

afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
});

describe("getMediaAccessStatus", () => {
    it.each(["darwin", "win32"] as const)("returns what the system allows on %s", (platform) => {
        mockPlatform(platform);
        vi.mocked(systemPreferences.getMediaAccessStatus).mockReturnValue("denied");

        expect(telementCalls.getMediaAccessStatus("microphone")).toBe("denied");
        expect(systemPreferences.getMediaAccessStatus).toHaveBeenCalledExactlyOnceWith("microphone");
    });

    it("returns unknown on Linux, which has no such setting", () => {
        mockPlatform("linux");

        expect(telementCalls.getMediaAccessStatus("camera")).toBe("unknown");
        expect(systemPreferences.getMediaAccessStatus).not.toHaveBeenCalled();
    });

    it("refuses anything but the camera or the microphone", () => {
        mockPlatform("darwin");

        expect(() => telementCalls.getMediaAccessStatus("screen")).toThrow("Unknown media kind");
        expect(systemPreferences.getMediaAccessStatus).not.toHaveBeenCalled();
    });
});

describe("openMediaPrivacySettings", () => {
    it.each([
        ["camera", "x-apple.systempreferences:com.apple.preference.security?Privacy_Camera"],
        ["microphone", "x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone"],
    ])("opens the pane of System Settings that allows the %s on macOS", async (kind, url) => {
        mockPlatform("darwin");

        await telementCalls.openMediaPrivacySettings(kind);

        expect(shell.openExternal).toHaveBeenCalledExactlyOnceWith(url);
    });

    it.each(["win32", "linux"] as const)("opens nothing on %s", async (platform) => {
        mockPlatform(platform);

        await telementCalls.openMediaPrivacySettings("camera");

        expect(shell.openExternal).not.toHaveBeenCalled();
    });

    it("opens nothing for anything but the camera or the microphone, such as a URL", async () => {
        mockPlatform("darwin");

        await expect(telementCalls.openMediaPrivacySettings("https://example.org")).rejects.toThrow(
            "Unknown media kind",
        );
        expect(shell.openExternal).not.toHaveBeenCalled();
    });
});

describe("compressMedia", () => {
    it("returns what the media helper made of the file", async () => {
        const compressed = { data: new Uint8Array([1]), mimetype: "image/jpeg", width: 2, height: 1 };
        vi.mocked(compressMedia).mockResolvedValue(compressed);
        const input = new Uint8Array([1, 2, 3]);

        expect(await telementCalls.compressMedia("image", input)).toBe(compressed);
        expect(compressMedia).toHaveBeenCalledExactlyOnceWith("/resources/telement-media", "image", input);
    });

    it("refuses anything but a media kind and the file's bytes", () => {
        const error = "Expected a media kind and the file's bytes";
        expect(() => telementCalls.compressMedia("video", new Uint8Array([1]))).toThrow(error);
        expect(() => telementCalls.compressMedia("gif", "/etc/passwd")).toThrow(error);
        expect(compressMedia).not.toHaveBeenCalled();
    });
});
