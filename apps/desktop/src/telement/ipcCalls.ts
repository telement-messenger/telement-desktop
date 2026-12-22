/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { app, shell, systemPreferences } from "electron";

import { getConfig } from "../config.js";
import { compressMedia, findMediaHelper, FrameSessions, isMediaKind } from "./mediaHelper.js";
import { telegramCredentials } from "./telegramCredentials.js";
import { TelegramBridge } from "./telegramSession.js";

/** The panes of System Settings that allow the app to use the camera or the microphone. */
const MAC_MEDIA_PRIVACY_SETTINGS = {
    camera: "x-apple.systempreferences:com.apple.preference.security?Privacy_Camera",
    microphone: "x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone",
};

type MediaAccessKind = keyof typeof MAC_MEDIA_PRIVACY_SETTINGS;

function assertMediaAccessKind(kind: unknown): asserts kind is MediaAccessKind {
    if (kind !== "camera" && kind !== "microphone") throw new Error("Unknown media kind");
}

function getMediaHelper(): string | null {
    return findMediaHelper(process.resourcesPath, app.isPackaged);
}

const frameSessions = new FrameSessions(getMediaHelper);
const telegramBridge = new TelegramBridge(getMediaHelper, () => telegramCredentials(getConfig()));

/**
 * Telement's IPC calls, by name, which `ipc.ts` runs. The web app sends their arguments and gets what they return, or
 * the message of what they throw as an error.
 */
export const telementCalls: Record<string, (...args: any[]) => unknown> = {
    // Once the user denies the camera or microphone, macOS doesn't ask again and only System Settings can allow them.
    // Windows has a switch for all desktop apps.
    getMediaAccessStatus: (kind: unknown) => {
        assertMediaAccessKind(kind);
        const hasStatus = process.platform === "darwin" || process.platform === "win32";
        return hasStatus ? systemPreferences.getMediaAccessStatus(kind) : "unknown";
    },
    openMediaPrivacySettings: async (kind: unknown) => {
        assertMediaAccessKind(kind);
        if (process.platform === "darwin") await shell.openExternal(MAC_MEDIA_PRIVACY_SETTINGS[kind]);
    },

    compressMedia: (kind: unknown, input: unknown) => {
        if (!isMediaKind(kind) || !(input instanceof Uint8Array)) {
            throw new Error("Expected a media kind and the file's bytes");
        }
        return compressMedia(getMediaHelper(), kind, input);
    },
    beginGifFrames: (width: unknown, height: unknown) => frameSessions.begin(width, height),
    appendGifFrames: (id: unknown, records: unknown) => frameSessions.append(id, records),
    finishGifFrames: (id: unknown) => frameSessions.finish(id),
    cancelGifFrames: (id: unknown) => frameSessions.cancel(id),

    telegramAvailability: () => telegramBridge.availability(),
    telegramStart: () =>
        telegramBridge.start(app.getVersion(), app.getLocale().split("-")[0] || "en", (event) =>
            global.mainWindow?.webContents.send("telegramEvent", event),
        ),
    telegramCommand: (command: unknown) => telegramBridge.send(command),
    telegramTakeFile: (kind: unknown, id: unknown) => telegramBridge.take(kind, id),
    telegramEnd: () => telegramBridge.end(),
};
