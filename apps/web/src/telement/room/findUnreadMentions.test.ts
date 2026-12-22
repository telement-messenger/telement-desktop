/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import { beforeEach, describe, expect, it, vi } from "vitest";
import { type IPushRules, type MatrixEvent } from "matrix-js-sdk/src/matrix";
import { stubClient } from "test-utils";

import { haveRendererForEvent } from "../../events/EventTileFactory";
import { MatrixClientPeg } from "../../MatrixClientPeg";
import { aliceId, createUnreadRoom, message } from "../../test/telement/unreadRoom";
import { findUnreadMentions } from "./findUnreadMentions";

vi.mock("../../events/EventTileFactory", () => ({
    haveRendererForEvent: vi.fn(),
}));

describe("findUnreadMentions", () => {
    stubClient();
    const client = MatrixClientPeg.safeGet();
    const myId = client.getSafeUserId();
    let { room, addMessages, readUpTo } = createUnreadRoom(client, { muted: false });

    const mention = (body: string): MatrixEvent => message(aliceId, body, { user_ids: [myId] });

    const bodies = (events: MatrixEvent[]): string[] => events.map((event) => event.getContent().body);

    beforeEach(() => {
        ({ room, addMessages, readUpTo } = createUnreadRoom(client, { muted: false }));
        vi.mocked(haveRendererForEvent).mockReturnValue(true);
    });

    it("finds nothing in a room without mentions", async () => {
        await addMessages(message(aliceId, "Hello"), message(aliceId, "Anyone?"));

        expect(findUnreadMentions(room)).toEqual([]);
    });

    it("finds the unread mentions of the user, oldest first", async () => {
        const [read] = await addMessages(mention("Old"), message(aliceId, "Read"));
        readUpTo(read);
        await addMessages(mention("First"), message(aliceId, "Between"), mention("Second"));

        expect(bodies(findUnreadMentions(room))).toEqual(["First", "Second"]);
    });

    it("counts the mentions before the user's own last message as read", async () => {
        await addMessages(mention("Answered"), message(myId, "Here"), mention("New"));

        expect(bodies(findUnreadMentions(room))).toEqual(["New"]);
    });

    it("finds the mentions of a muted room, as the room list's @ shows them", async () => {
        ({ room, addMessages } = createUnreadRoom(client, { muted: true }));
        await addMessages(mention("Muted but mentioned"));

        expect(bodies(findUnreadMentions(room))).toEqual(["Muted but mentioned"]);
    });

    it("finds nothing before the push rules have loaded", async () => {
        client.pushRules = {} as IPushRules;
        await addMessages(mention("Too early"));

        expect(findUnreadMentions(room)).toEqual([]);
    });

    it("leaves out mentions the timeline doesn't show", async () => {
        vi.mocked(haveRendererForEvent).mockImplementation((event) => event.getContent().body !== "Hidden");
        await addMessages(mention("Hidden"), mention("Shown"));

        expect(bodies(findUnreadMentions(room))).toEqual(["Shown"]);
    });
});
