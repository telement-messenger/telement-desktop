/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import { EventType, MatrixEvent, RelationType, Relations, type MatrixClient } from "matrix-js-sdk/src/matrix";
import React from "react";
import { stubClient } from "test-utils";
import { render } from "test-utils-rtl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import RoomContext, { type RoomContextType } from "../../../contexts/RoomContext";
import { EmojiPickerWithRecents } from "../../../emojipicker/EmojiPickerWithRecents";
import ReactionPicker from "./ReactionPicker";

vi.mock("../../../dispatcher/dispatcher");
vi.mock("../../../emojipicker/EmojiPickerWithRecents", () => ({ EmojiPickerWithRecents: vi.fn(() => null) }));

describe("ReactionPicker", () => {
    const roomId = "!room:example.org";
    let client: MatrixClient;

    const renderPicker = async (ownKeys: string[], canSelfRedact = true): Promise<void> => {
        const reactions = new Relations(RelationType.Annotation, EventType.Reaction, client);
        for (const key of ownKeys) {
            await reactions.addEvent(
                new MatrixEvent({
                    type: EventType.Reaction,
                    room_id: roomId,
                    event_id: `$${key}`,
                    sender: client.getSafeUserId(),
                    content: { "m.relates_to": { rel_type: RelationType.Annotation, event_id: "$message", key } },
                }),
            );
        }
        render(
            <RoomContext.Provider value={{ canSelfRedact } as RoomContextType}>
                <ReactionPicker
                    mxEvent={new MatrixEvent({ type: EventType.RoomMessage, room_id: roomId, event_id: "$message" })}
                    reactions={reactions}
                    onFinished={vi.fn()}
                />
            </RoomContext.Provider>,
        );
    };
    const picker = (): React.ComponentProps<typeof EmojiPickerWithRecents> =>
        vi.mocked(EmojiPickerWithRecents).mock.lastCall![0];

    beforeEach(() => {
        client = stubClient();
        vi.clearAllMocks();
    });

    it("marks the user's own reactions with and without U+FE0F as the picker's emoji, and removes them all", async () => {
        await renderPicker(["❤", "❤\uFE0F", "👍"]);

        expect([...picker().selectedEmojis!]).toEqual(["❤\uFE0F", "👍\uFE0F"]);
        expect(picker().onChoose("❤\uFE0F")).toBe(false);
        expect(vi.mocked(client.redactEvent).mock.calls).toEqual([
            [roomId, "$❤"],
            [roomId, "$❤\uFE0F"],
        ]);
        expect(client.sendEvent).not.toHaveBeenCalled();
    });

    it("disables the user's own reactions in either form where they can't be removed", async () => {
        await renderPicker(["👍"], false);

        expect(picker().isEmojiDisabled!("👍\uFE0F")).toBe(true);
        expect(picker().isEmojiDisabled!("❤\uFE0F")).toBe(false);
    });

    it("sends an emoji the user hasn't reacted with as the picker gives it", async () => {
        await renderPicker(["👍"]);

        void picker().onChoose("❤\uFE0F");
        expect(client.sendEvent).toHaveBeenCalledWith(roomId, EventType.Reaction, {
            "m.relates_to": { rel_type: RelationType.Annotation, event_id: "$message", key: "❤\uFE0F" },
        });
    });
});
