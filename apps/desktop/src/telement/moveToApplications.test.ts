/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { app, dialog, type MessageBoxOptions, type MessageBoxReturnValue } from "electron";
import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type Store from "../store.js";
import { offerMoveToApplications } from "./moveToApplications.js";

vi.mock("electron", () => ({
    app: {
        isPackaged: true,
        getName: () => "Telement",
        getPath: vi.fn(),
        isInApplicationsFolder: vi.fn(),
        moveToApplicationsFolder: vi.fn(),
    },
    dialog: { showMessageBox: vi.fn() },
}));
vi.mock("../language-helper.js", () => ({ _t: (key: string) => key.split("|").at(-1) }));

const DOWNLOADED = "/Users/alice/Downloads/Telement.app/Contents/MacOS/Telement";
const TRANSLOCATED = "/private/var/folders/x/T/AppTranslocation/1A2B/d/Telement.app/Contents/MacOS/Telement";
const MOVE = { response: 0, checkboxChecked: false };
const NOT_NOW = { response: 1, checkboxChecked: false };

describe("offerMoveToApplications", () => {
    const stored = new Map<string, unknown>();
    const store = {
        get: (key: string) => stored.get(key),
        set: (key: string, value: unknown) => stored.set(key, value),
    } as unknown as Store;

    /** Starts the app from this path, with an answer to the question, and returns what the function returns. */
    function start(executable: string, answer: MessageBoxReturnValue): Promise<boolean> {
        vi.mocked(app.getPath).mockImplementation((name) => (name === "exe" ? executable : "/Users/alice/Downloads"));
        vi.mocked(app.isInApplicationsFolder).mockReturnValue(executable.startsWith("/Applications/"));
        vi.mocked(dialog.showMessageBox).mockResolvedValue(answer);
        return offerMoveToApplications(store, "Telement");
    }
    const shown = (): MessageBoxOptions[] =>
        vi.mocked(dialog.showMessageBox).mock.calls.map((call) => call[0] as unknown as MessageBoxOptions);

    beforeEach(() => {
        stored.clear();
        vi.stubGlobal("process", { ...process, platform: "darwin" });
        vi.spyOn(fs, "existsSync").mockReturnValue(false);
        vi.mocked(app.moveToApplicationsFolder).mockReturnValue(true);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
        vi.clearAllMocks();
    });

    it.each([DOWNLOADED, TRANSLOCATED])("moves the app started from %s when the user agrees", async (executable) => {
        expect(await start(executable, MOVE)).toBe(true);
        expect(app.moveToApplicationsFolder).toHaveBeenCalledOnce();
        expect(shown()).toEqual([expect.objectContaining({ message: "message", detail: "detail", cancelId: 1 })]);
    });

    it("says that a copy that is already there goes to the Trash", async () => {
        vi.mocked(fs.existsSync).mockReturnValue(true);
        await start(DOWNLOADED, NOT_NOW);
        expect(fs.existsSync).toHaveBeenCalledWith("/Applications/Telement.app");
        expect(shown()[0].detail).toBe("detail detail_replace");
    });

    it("asks again on the next start, unless the user doesn't want that", async () => {
        expect(await start(DOWNLOADED, NOT_NOW)).toBe(false);
        expect(await start(DOWNLOADED, { ...NOT_NOW, checkboxChecked: true })).toBe(false);
        expect(shown()).toHaveLength(2);
        expect(await start(DOWNLOADED, MOVE)).toBe(false);
        expect(shown()).toHaveLength(2);
        expect(app.moveToApplicationsFolder).not.toHaveBeenCalled();
    });

    it.each([
        "/Applications/Telement.app/Contents/MacOS/Telement",
        "/Users/alice/Apps/Telement.app/Contents/MacOS/Telement",
    ])("doesn't ask about an app that can update itself: %s", async (executable) => {
        expect(await start(executable, MOVE)).toBe(false);
        expect(shown()).toEqual([]);
    });

    it("doesn't ask on other systems", async () => {
        vi.stubGlobal("process", { ...process, platform: "linux" });
        expect(await start(DOWNLOADED, MOVE)).toBe(false);
        expect(shown()).toEqual([]);
    });

    it("goes on when the user cancels the password prompt, and says so when the move fails", async () => {
        vi.mocked(app.moveToApplicationsFolder).mockReturnValue(false);
        expect(await start(DOWNLOADED, MOVE)).toBe(false);
        expect(shown()).toHaveLength(1);

        vi.spyOn(console, "error").mockImplementation(() => {});
        vi.mocked(app.moveToApplicationsFolder).mockImplementation(() => {
            throw new Error("Failed to copy");
        });
        expect(await start(DOWNLOADED, MOVE)).toBe(false);
        expect(shown().at(-1)).toMatchObject({ type: "error", message: "failed", detail: "failed_detail" });
    });
});
