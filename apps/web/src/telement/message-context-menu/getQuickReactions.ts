/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { uniq } from "lodash";

import * as recent from "../../emojipicker/recent";
import { toPickerEmoji } from "../emoji/emojiKey";

/** How many reactions the message menu offers before the full picker, as Telegram does */
const QUICK_REACTION_COUNT = 6;

/** Telegram's default reactions, which fill the row until the user has used enough emoji of their own */
const TELEGRAM_REACTIONS = ["👍", "❤️", "🔥", "🥰", "👏", "😁"];

/**
 * The reactions the message menu offers: the emoji the user has used most, from the emoji picker's history, then
 * Telegram's defaults, each in the picker's form, so that they join other people's reactions from the picker.
 */
export function getQuickReactions(): string[] {
    const reactions = [...recent.get(QUICK_REACTION_COUNT), ...TELEGRAM_REACTIONS].map(toPickerEmoji);
    return uniq(reactions).slice(0, QUICK_REACTION_COUNT);
}
