/*
Copyright 2026 Element Creations Ltd.

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE files in the repository root for full details.
*/

import { afterEach, describe, it, expect, vi } from "vitest";

import SettingsStore from "../settings/SettingsStore";
import { add, get, translateLegacyEmojiData, mergeEmojiData } from "./recent.ts";

describe("recent", () => {
    // Telement
    describe("an emoji with and without U+FE0F", () => {
        afterEach(() => {
            vi.restoreAllMocks();
        });

        it("counts as one in the picker's form, with both totals", () => {
            vi.spyOn(SettingsStore, "getValue").mockReturnValue([
                { emoji: "👍", total: 4 },
                { emoji: "❤", total: 3 },
                { emoji: "❤\uFE0F", total: 2 },
            ]);
            const setValue = vi.spyOn(SettingsStore, "setValue").mockResolvedValue();

            expect(get()).toEqual(["❤\uFE0F", "👍\uFE0F"]);
            add("❤\uFE0F");
            expect(setValue.mock.calls[0][3]).toEqual([
                { emoji: "❤\uFE0F", total: 6 },
                { emoji: "👍\uFE0F", total: 4 },
            ]);
        });

        it("keeps both totals when the legacy history is merged, whose copy doesn't count twice", () => {
            const history = [
                { emoji: "❤", total: 3 },
                { emoji: "❤\uFE0F", total: 2 },
            ];
            expect(mergeEmojiData(history, [{ emoji: "❤", total: 4 }])).toEqual([{ emoji: "❤\uFE0F", total: 5 }]);
            expect(mergeEmojiData(history, [{ emoji: "❤", total: 6 }])).toEqual([{ emoji: "❤\uFE0F", total: 6 }]);
        });
    });

    describe("translateLegacyEmojiData", () => {
        it("should correctly translate to the new format", () => {
            expect(
                translateLegacyEmojiData([
                    ["🤩", 1],
                    ["😀", 2],
                ]),
            ).toEqual([
                { emoji: "🤩", total: 1 },
                { emoji: "😀", total: 2 },
            ]);
        });
    });

    describe("mergeEmojiData", () => {
        it("should merge given data correctly", () => {
            expect(
                mergeEmojiData(
                    [{ emoji: "🤩", total: 1 }],
                    [
                        { emoji: "🤩", total: 2 },
                        { emoji: "😀", total: 1 },
                    ],
                ),
            ).toEqual([
                { emoji: "🤩", total: 2 },
                { emoji: "😀", total: 1 },
            ]);
        });

        it("should handle data2 being undefined", () => {
            expect(mergeEmojiData([{ emoji: "🤩", total: 1 }])).toEqual([{ emoji: "🤩", total: 1 }]);
        });
    });
});
