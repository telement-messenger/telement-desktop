/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { type MatrixEvent, type Relations } from "matrix-js-sdk/src/matrix";

import { emojiKey } from "./emojiKey";

/**
 * The user's own reactions to a message, by {@link emojiKey}. An emoji has several when the user reacted with it both
 * with and without U+FE0F, such as by clicking other people's reactions.
 */
export function getOwnReactions(reactions: Relations | null | undefined, userId: string): Map<string, MatrixEvent[]> {
    const own = new Map<string, MatrixEvent[]>();
    for (const event of reactions?.getAnnotationsBySender()?.[userId] ?? []) {
        const key = event.getRelation()?.key;
        if (!key || event.isRedacted()) continue;
        own.set(emojiKey(key), [...(own.get(emojiKey(key)) ?? []), event]);
    }
    return own;
}
