/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { EMOJI } from "@matrix-org/emojibase-bindings";

/**
 * What an emoji is compared by: itself without the invisible U+FE0F, which some apps send and others don't ("❤️" and
 * "❤").
 */
export function emojiKey(emoji: string): string {
    return emoji.replaceAll("\uFE0F", "");
}

let pickerEmoji: Map<string, string> | undefined;

/** The emoji picker's form of an emoji, or a reaction's key as it is when the picker doesn't have it. */
export function toPickerEmoji(emoji: string): string {
    pickerEmoji ??= new Map(EMOJI.map(({ unicode }) => [emojiKey(unicode), unicode]));
    return pickerEmoji.get(emojiKey(emoji)) ?? emoji;
}
