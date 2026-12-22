/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { StickerImageErrorReason, StickerImageError } from "./stickerImageError";
import { type FirstFrame, loadFirstFrame } from "../media/loadFirstFrame";

/** The largest video sticker: twice Telegram's 256 KB, as a file added by hand may be a little larger. */
export const MAX_VIDEO_BYTES = 512 * 1024;

/** The longest side of a video sticker, as on Telegram. */
const MAX_VIDEO_SIDE = 512;

/** The longest a video sticker may play, in seconds, as on Telegram, with a little to spare for its last frame. */
const MAX_VIDEO_SECONDS = 3;
const DURATION_SLACK_SECONDS = 0.05;

/** How long a video may take to load before it is given up as unreadable. */
const VIDEO_LOAD_TIMEOUT_MS = 10_000;

/** EBML's magic number, which every Matroska and WebM file starts with. */
const EBML_ID = 0x1a45dfa3;
const DOC_TYPE_ID = 0x4282;
/** How much of the file is read for its EBML header, which is a few dozen bytes. */
const HEADER_BYTES = 64;

/**
 * Reads an EBML element's ID or size at `offset`: its length is told by the first byte's leading zeros. IDs keep their
 * marker bit, sizes don't.
 */
function readVint(bytes: Uint8Array, offset: number, keepMarker: boolean): { value: number; length: number } | null {
    const first = bytes[offset];
    if (first === undefined || first === 0) return null;
    const length = Math.clz32(first) - 23;
    if (offset + length > bytes.length) return null;
    let value = keepMarker ? first : first & (0xff >> length);
    for (let index = 1; index < length; index++) value = value * 256 + bytes[offset + index];
    return { value, length };
}

/**
 * The document type the EBML header at the start of a file names, such as "webm" or "matroska", or `undefined` for a
 * file that doesn't start with one.
 */
export function ebmlDocType(head: Uint8Array): string | undefined {
    const id = readVint(head, 0, true);
    if (id?.value !== EBML_ID) return undefined;
    const size = readVint(head, id.length, false);
    if (!size) return undefined;
    const end = Math.min(head.length, id.length + size.length + size.value);
    let offset = id.length + size.length;
    while (offset < end) {
        const childId = readVint(head, offset, true);
        const childSize = childId && readVint(head, offset + childId.length, false);
        if (!childId || !childSize) return undefined;
        const start = offset + childId.length + childSize.length;
        if (childId.value === DOC_TYPE_ID) {
            return String.fromCharCode(...head.subarray(start, Math.min(end, start + childSize.value))).replace(
                /\0+$/,
                "",
            );
        }
        offset = start + childSize.value;
    }
    return undefined;
}

/** Whether a file starts with the EBML header of a WebM file. */
export async function isWebm(file: Blob): Promise<boolean> {
    return ebmlDocType(new Uint8Array(await file.slice(0, HEADER_BYTES).arrayBuffer())) === "webm";
}

/**
 * Reads a video sticker's size and length and draws its first frame, at most `stillSide` on its longest side.
 *
 * @throws StickerImageError when the video doesn't play in time, or is larger or longer than a sticker may be
 */
export async function loadStickerVideo(file: Blob, stillSide: number): Promise<FirstFrame> {
    const video = await loadFirstFrame(file, stillSide, VIDEO_LOAD_TIMEOUT_MS).catch(() => {
        throw new StickerImageError(StickerImageErrorReason.VideoUnreadable);
    });
    if (Math.max(video.width, video.height) > MAX_VIDEO_SIDE) {
        throw new StickerImageError(StickerImageErrorReason.VideoTooBig);
    }
    if (video.duration > MAX_VIDEO_SECONDS + DURATION_SLACK_SECONDS) {
        throw new StickerImageError(StickerImageErrorReason.VideoTooLong);
    }
    return video;
}
