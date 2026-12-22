/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import type { MatrixClient } from "matrix-js-sdk/src/matrix";
import { logger } from "matrix-js-sdk/src/logger";

import { _t } from "../../languageHandler";
import SettingsStore from "../../settings/SettingsStore";
import { SettingLevel } from "../../settings/SettingLevel";
import { showShortToast } from "../toast/showShortToast";
import { type ImagePack, ImagePackStore, StickerPackStatus } from "./ImagePackStore";
import { ImagePackWriter, type PackLocation, PackTooLargeError } from "./ImagePackWriter";

/**
 * Changes the user's packs and says how it went in a toast, as each action below does.
 *
 * @returns whether it worked.
 */
export async function runPackAction(
    work: () => Promise<unknown>,
    done: string,
    failed: (error: unknown) => string,
): Promise<boolean> {
    try {
        await work();
        showShortToast(done);
        return true;
    } catch (e) {
        logger.error("Failed to change the sticker packs", e);
        showShortToast(failed(e));
        return false;
    }
}

/**
 * Adds a pack the user can read to their own packs, as a copy in their pack room (see {@link ImagePackWriter.copyPack}).
 */
export function addStickerPack(client: MatrixClient, pack: ImagePack): Promise<boolean> {
    return runPackAction(
        () => ImagePackWriter.of(client).copyPack(pack),
        _t("telement|stickers|pack_added", { name: pack.name ?? "" }),
        (e) =>
            e instanceof PackTooLargeError
                ? _t("telement|stickers|pack_too_large")
                : _t("telement|stickers|pack_add_failed"),
    );
}

/**
 * Takes a pack out of the user's packs, as its status says: a pack they made or copied is deleted, a pack they have a
 * copy of loses the copy, and a pack another client enabled is disabled. Packs the user hasn't added stay as they are.
 * Deleting a pack the user made can't be undone, so the caller asks first.
 */
export function removeStickerPack(client: MatrixClient, pack: ImagePack): Promise<boolean> {
    const name = pack.name ?? "";
    const created = ImagePackStore.of(client).getPackStatus(pack) === StickerPackStatus.Created;
    return runPackAction(
        () => takeOutPack(client, pack),
        created ? _t("telement|stickers|pack_deleted", { name }) : _t("telement|stickers|pack_removed", { name }),
        () => _t("telement|stickers|pack_remove_failed"),
    );
}

async function takeOutPack(client: MatrixClient, pack: ImagePack): Promise<void> {
    const store = ImagePackStore.of(client);
    const writer = ImagePackWriter.of(client);
    const { roomId, stateKey } = pack;
    if (roomId === undefined || stateKey === undefined) return;

    switch (store.getPackStatus(pack)) {
        case StickerPackStatus.Created:
        case StickerPackStatus.Copy:
            return writer.deletePack(roomId, stateKey);
        case StickerPackStatus.Added: {
            const copy = store.findCopy(roomId, stateKey);
            if (copy?.roomId !== undefined && copy.stateKey !== undefined) {
                return writer.deletePack(copy.roomId, copy.stateKey);
            }
            return;
        }
        case StickerPackStatus.Enabled:
            return writer.disablePack(roomId, stateKey);
    }
}

/**
 * Shares a pack the user made, from a public room of its own (see {@link ImagePackWriter.sharePack}). Sharing makes
 * the pack and the user's Matrix ID public, so the caller asks first.
 *
 * @returns where the pack is shared from, if it worked.
 */
export async function sharePack(client: MatrixClient, pack: ImagePack): Promise<PackLocation | undefined> {
    let location: PackLocation | undefined;
    await runPackAction(
        async () => {
            location = await ImagePackWriter.of(client).sharePack(pack);
        },
        _t("telement|stickers|pack_shared", { name: pack.name ?? "" }),
        () => _t("telement|stickers|pack_share_failed"),
    );
    return location;
}

/**
 * Stops sharing a pack the user shared (see {@link ImagePackWriter.stopSharing}).
 */
export function stopSharingPack(client: MatrixClient, pack: ImagePack): Promise<boolean> {
    return runPackAction(
        () => ImagePackWriter.of(client).stopSharing(pack),
        _t("telement|stickers|pack_unshared", { name: pack.name ?? "" }),
        () => _t("telement|stickers|pack_unshare_failed"),
    );
}

const legacyMoves = new WeakMap<MatrixClient, Promise<boolean>>();

/**
 * Moves the legacy personal pack of older apps into the user's own packs: a copy in their pack room, after which
 * Telement no longer offers the legacy pack. Its account data stays for the apps that use it. Asked for again meanwhile,
 * it joins the move under way, as another would make a second copy.
 */
export function moveLegacyPack(client: MatrixClient, pack: ImagePack): Promise<boolean> {
    let move = legacyMoves.get(client);
    if (!move) {
        move = runPackAction(
            async () => {
                const name = pack.name ?? _t("telement|stickers|legacy_pack_copy_name");
                await ImagePackWriter.of(client).copyPack(pack, name);
                await SettingsStore.setValue("Stickers.legacyPackMoved", null, SettingLevel.ACCOUNT, true);
            },
            _t("telement|stickers|legacy_pack_moved"),
            () => _t("telement|stickers|legacy_pack_move_failed"),
        ).finally(() => legacyMoves.delete(client));
        legacyMoves.set(client, move);
    }
    return move;
}
