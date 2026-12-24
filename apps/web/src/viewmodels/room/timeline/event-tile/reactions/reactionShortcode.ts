/*
 * Copyright 2026 Element Creations Ltd.
 *
 * SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
 * Please see LICENSE files in the repository root for full details.
 */

import { type MatrixEvent } from "matrix-js-sdk/src/matrix";
import { UnstableValue } from "matrix-js-sdk/src/NamespacedValue";

const REACTION_SHORTCODE_KEY = new UnstableValue("shortcode", "com.beeper.reaction.shortcode");

/** Telement: the first shortcode of these reactions that is text, as anyone can send anything in its place. */
export function findReactionShortcode(reactionEvents: MatrixEvent[]): string | undefined {
    return reactionEvents
        .map((event): unknown => REACTION_SHORTCODE_KEY.findIn(event.getContent()))
        .find((shortcode) => typeof shortcode === "string" && shortcode.trim() !== "") as string | undefined;
}
