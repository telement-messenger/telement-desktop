/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EventType } from "matrix-js-sdk/src/matrix";

import SettingsStore from "../../settings/SettingsStore";
import { SettingLevel } from "../../settings/SettingLevel";
import { ImagePackEventType, ImagePackRoomsEventType, LEGACY_USER_PACK_EVENT_TYPE } from "./imagePackEvents";
import { ImagePackRoomType } from "./imagePackRoom";
import { type ImagePack, ImagePackStore } from "./ImagePackStore";
import { ImagePackWriter, PackTooLargeError } from "./ImagePackWriter";
import { showShortToast } from "../toast/showShortToast";
import { addStickerPack, moveLegacyPack, removeStickerPack, sharePack, stopSharingPack } from "./stickerPackActions";
import {
    makeRoom,
    ME,
    packEvent,
    persistAccountData,
    setAccountData,
    setUpStickerTestClient,
    stateEvent,
    type StickerTestClient,
} from "./__mocks__/stickerTestClient";

vi.mock("../toast/showShortToast");

const MINE = "!mine:example.org";
const HIKES = "!hikes:example.org";

const pack = (name: string, extra: object = {}): object => ({
    images: { [name.toLowerCase()]: { url: `mxc://example.org/${name.toLowerCase()}` } },
    pack: { display_name: name, ...extra },
});

describe("sticker pack actions", () => {
    let test: StickerTestClient;
    let store: ImagePackStore;

    const offered = (roomId: string, name: string): ImagePack =>
        store.getStickerPacks(HIKES).find((candidate) => candidate.roomId === roomId && candidate.name === name)!;

    const sentTo = (): Array<[string, string, string]> =>
        vi
            .mocked(test.client.sendStateEvent)
            .mock.calls.map(([roomId, type, content, stateKey]) => [
                roomId,
                `${type} ${JSON.stringify(content)}`,
                stateKey!,
            ]);

    const toasts = (): string[] => vi.mocked(showShortToast).mock.calls.map(([text]) => text);

    beforeEach(() => {
        vi.mocked(showShortToast).mockClear();
        test = setUpStickerTestClient();
        store = ImagePackStore.of(test.client);
        persistAccountData(test);
        makeRoom(test, MINE, {
            type: ImagePackRoomType.Unstable,
            state: [
                stateEvent(MINE, EventType.RoomMember, ME, { membership: "join" }),
                stateEvent(MINE, EventType.RoomPowerLevels, "", { users: { [ME]: 100 }, state_default: 100 }),
                packEvent(MINE, "moods", pack("Moods")),
                packEvent(
                    MINE,
                    "trail-copy",
                    pack("Trail", { "dev.hloth.telement.source": { room_id: HIKES, state_key: "trail" } }),
                ),
            ],
        });
        makeRoom(test, HIKES, {
            state: [
                packEvent(HIKES, "trail", pack("Trail")),
                packEvent(HIKES, "lake", pack("Lake")),
                packEvent(HIKES, "peaks", pack("Peaks")),
            ],
        });
        setAccountData(test, ImagePackRoomsEventType.Stable, {
            rooms: { [MINE]: { "moods": {}, "trail-copy": {} }, [HIKES]: { lake: {} } },
        });
    });

    afterEach(() => {
        store.destroy();
        vi.restoreAllMocks();
    });

    it("adds a pack as a copy in the user's pack room, saying so", async () => {
        await expect(addStickerPack(test.client, offered(HIKES, "Peaks"))).resolves.toBe(true);

        expect(sentTo()[0][0]).toBe(MINE);
        expect(sentTo()[0][1]).toContain(`"dev.hloth.telement.source":{"room_id":"${HIKES}","state_key":"peaks"}`);
        expect(toasts()).toEqual(["Peaks has been added to your stickers."]);
    });

    it.each([
        ["adding", "copyPack", addStickerPack, "Couldn't add the pack"],
        ["removing", "deletePack", removeStickerPack, "Couldn't remove the pack"],
        ["moving the legacy pack", "copyPack", moveLegacyPack, "Couldn't move the stickers"],
        ["stopping sharing", "stopSharing", stopSharingPack, "Couldn't stop sharing the pack"],
    ] as const)("says when %s fails", async (_, method, action, text) => {
        vi.spyOn(ImagePackWriter.of(test.client), method).mockRejectedValue(new Error("offline"));

        await expect(action(test.client, offered(MINE, "Moods"))).resolves.toBe(false);

        expect(toasts()).toEqual([text]);
    });

    it("says when a pack is too large to add", async () => {
        vi.spyOn(ImagePackWriter.of(test.client), "copyPack").mockRejectedValue(new PackTooLargeError(70_000));

        await addStickerPack(test.client, offered(HIKES, "Peaks"));

        expect(toasts()).toEqual(["This pack is too large to add"]);
    });

    it("shares a pack and stops sharing it, saying so, and tells where it is only when that worked", async () => {
        const writer = ImagePackWriter.of(test.client);
        const moods = offered(MINE, "Moods");
        const location = { roomId: "!shared:example.org", stateKey: "moods" };
        vi.spyOn(writer, "stopSharing").mockResolvedValue();
        vi.spyOn(writer, "sharePack").mockResolvedValueOnce(location).mockRejectedValueOnce(new Error("offline"));

        await expect(sharePack(test.client, moods)).resolves.toBe(location);
        await stopSharingPack(test.client, moods);
        await expect(sharePack(test.client, moods)).resolves.toBeUndefined();

        expect(toasts()).toEqual([
            "Moods is shared. Copy its link from the … menu.",
            "Moods is no longer shared.",
            "Couldn't share the pack",
        ]);
    });

    it("deletes a pack the user made, saying so, and a copy, and deletes the copy of an added pack", async () => {
        await removeStickerPack(test.client, offered(MINE, "Moods"));
        await removeStickerPack(test.client, offered(MINE, "Trail"));
        expect(toasts()).toEqual(["Moods has been deleted.", "Trail is no longer in your stickers."]);
        expect(sentTo()).toEqual([
            [MINE, `${ImagePackEventType.Stable} {}`, "moods"],
            [MINE, `${ImagePackEventType.Unstable} {}`, "moods"],
            [MINE, `${ImagePackEventType.Stable} {}`, "trail-copy"],
            [MINE, `${ImagePackEventType.Unstable} {}`, "trail-copy"],
        ]);
        // The copy comes first, so look the original up by the pack it names
        const named = store.findPackForSticker(
            {
                "url": "mxc://example.org/trail",
                "com.beeper.msc4459.image_source_packs": {
                    "mxc://example.org/trail": { room_id: HIKES, state_key: "trail", shortcode: "trail" },
                },
            },
            HIKES,
        );
        if (named.kind !== "pack") throw new Error("No pack");
        vi.mocked(test.client.sendStateEvent).mockClear();

        await removeStickerPack(test.client, named.pack);

        expect(sentTo()).toEqual([
            [MINE, `${ImagePackEventType.Stable} {}`, "trail-copy"],
            [MINE, `${ImagePackEventType.Unstable} {}`, "trail-copy"],
        ]);
    });

    it("disables a pack another client enabled, and leaves a pack the user hasn't added alone", async () => {
        await removeStickerPack(test.client, offered(HIKES, "Lake"));
        expect(toasts()).toEqual(["Lake is no longer in your stickers."]);
        await removeStickerPack(test.client, offered(HIKES, "Peaks"));

        expect(test.client.sendStateEvent).not.toHaveBeenCalled();
        expect(test.accountData.get(ImagePackRoomsEventType.Stable)?.getContent()).toEqual({
            rooms: { [MINE]: { "moods": {}, "trail-copy": {} } },
        });
    });

    it("moves the legacy personal pack into the user's packs, once however often it is asked, and stops offering it", async () => {
        setAccountData(test, LEGACY_USER_PACK_EVENT_TYPE, { images: { party: { url: "mxc://example.org/party" } } });
        const setValue = vi.spyOn(SettingsStore, "setValue").mockResolvedValue();
        const legacy = store.getLegacyPack()!;

        await Promise.all([moveLegacyPack(test.client, legacy), moveLegacyPack(test.client, legacy)]);

        expect(sentTo()).toHaveLength(2);
        expect(sentTo()[0][1]).toContain(`"display_name":"My stickers"`);
        expect(toasts()).toEqual(["Stickers moved to Telement's packs"]);
        expect(setValue).toHaveBeenCalledWith("Stickers.legacyPackMoved", null, SettingLevel.ACCOUNT, true);
        expect(test.accountData.get(LEGACY_USER_PACK_EVENT_TYPE)).toBeDefined();
    });
});
