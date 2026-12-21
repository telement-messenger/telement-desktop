/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { describe, expect, it } from "vitest";

import { emojiKey, toPickerEmoji } from "./emojiKey";

describe("emoji keys", () => {
    it("are the same with and without U+FE0F, also inside a joined emoji", () => {
        expect(emojiKey("❤\uFE0F")).toBe(emojiKey("❤"));
        expect(emojiKey("❤\uFE0F\u200D🔥")).toBe(emojiKey("❤\u200D🔥"));
    });

    it("lead to the picker's emoji, and leave other reactions as they are", () => {
        expect(toPickerEmoji("❤")).toBe("❤\uFE0F");
        expect(toPickerEmoji("👍")).toBe("👍\uFE0F");
        expect(toPickerEmoji("mxc://example.org/blob")).toBe("mxc://example.org/blob");
    });
});
