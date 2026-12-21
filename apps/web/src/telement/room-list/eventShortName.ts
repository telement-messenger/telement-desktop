/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { EventType, type MatrixEvent, MsgType } from "matrix-js-sdk/src/matrix";

import { _t } from "../../languageHandler";
import { readStickerEmoji } from "../stickers/stickerEmoji";
import { isVideoNote } from "../video-notes/isVideoNote";

/**
 * Telegram's short name for an event whose body is a fallback for other apps: "😺 Sticker" from a sticker's first
 * emoji, "Video message" for a round video note and "Verification request". The chat list and notifications both use
 * it, so they name these events alike. Null for any other event, which keeps its body.
 */
export function eventShortName(event: MatrixEvent): string | null {
    const content = event.getContent();
    if (event.getType() === EventType.Sticker) {
        const emoji = readStickerEmoji(content)[0];
        const sticker = _t("telement|stickers|sticker");
        return emoji ? `${emoji} ${sticker}` : sticker;
    }
    if (isVideoNote(content)) return _t("telement|video_note|preview");
    if (content.msgtype === MsgType.KeyVerificationRequest)
        return _t("telement|room_list|verification_request_preview");
    return null;
}
