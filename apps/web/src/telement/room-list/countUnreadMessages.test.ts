/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import { beforeEach, describe, expect, it, vi } from "vitest";
import { type IContent, RuleId } from "matrix-js-sdk/src/matrix";
import { PushProcessor } from "matrix-js-sdk/src/pushprocessor";
import { mkMembership, stubClient } from "test-utils";

import { haveRendererForEvent } from "../../events/EventTileFactory";
import { MatrixClientPeg } from "../../MatrixClientPeg";
import {
    aliceId,
    createUnreadRoom,
    message,
    messageWithContent,
    moderatorId,
    myDisplayName,
    roomId,
} from "../../test/telement/unreadRoom";
import { countUnreadMessages } from "./countUnreadMessages";

vi.mock("../../events/EventTileFactory", () => ({
    haveRendererForEvent: vi.fn(),
}));

describe("countUnreadMessages", () => {
    stubClient();
    const client = MatrixClientPeg.safeGet();
    const myId = client.getSafeUserId();
    let { room, addMessages, readUpTo } = createUnreadRoom(client, { muted: true });

    beforeEach(() => {
        ({ room, addMessages, readUpTo } = createUnreadRoom(client, { muted: true }));
        vi.mocked(haveRendererForEvent).mockReturnValue(true);
    });

    it("counts nothing in an empty room", () => {
        expect(countUnreadMessages(room)).toEqual({ count: 0, mentionsMe: false });
    });

    it("counts the messages after the read receipt", async () => {
        const [first] = await addMessages(message(aliceId), message(aliceId), message(aliceId));
        readUpTo(first);
        expect(countUnreadMessages(room).count).toBe(2);
    });

    it("counts nothing when the read receipt is at the latest message", async () => {
        const events = await addMessages(message(aliceId), message(aliceId));
        readUpTo(events[1]);
        expect(countUnreadMessages(room).count).toBe(0);
    });

    it("counts only the messages after the last one the user sent", async () => {
        await addMessages(message(aliceId), message(myId), message(aliceId), message(aliceId));
        expect(countUnreadMessages(room).count).toBe(2);
    });

    it("counts every loaded message when there is no read receipt", async () => {
        await addMessages(message(aliceId), message(aliceId), message(aliceId));
        expect(countUnreadMessages(room).count).toBe(3);
    });

    it("leaves out events that don't count as unread messages", async () => {
        const [first] = await addMessages(message(aliceId));
        readUpTo(first);
        await addMessages(
            message(aliceId),
            mkMembership({ event: true, mship: "join", user: "@bob:server.org", room: roomId }),
            message(aliceId),
        );
        vi.mocked(haveRendererForEvent).mockImplementation((event) => event.getContent().body !== "hidden");
        await addMessages(message(aliceId, "hidden"));

        expect(countUnreadMessages(room).count).toBe(2);
    });

    it("finds a mention of the user among the unread messages", async () => {
        const [first] = await addMessages(message(aliceId));
        readUpTo(first);
        await addMessages(message(aliceId, "Hi", { user_ids: [myId] }), message(aliceId));

        expect(countUnreadMessages(room)).toEqual({ count: 2, mentionsMe: true });
    });

    it.each<[string, string, IContent]>([
        ["an intentional mention of the user", aliceId, { "body": "Hi", "m.mentions": { user_ids: [myId] } }],
        [
            "a reply to the user",
            aliceId,
            {
                "body": "Sure",
                "m.mentions": { user_ids: [myId] },
                "m.relates_to": { "m.in_reply_to": { event_id: "$mine" } },
            },
        ],
        [
            "the user's display name in a message without mentions",
            aliceId,
            { body: `${myDisplayName}, are you there?` },
        ],
        ["the user's user name in a message without mentions", aliceId, { body: "userId, are you there?" }],
        ["@room from a sender allowed to notify the room", moderatorId, { "body": "Hi", "m.mentions": { room: true } }],
        ["a plain @room from a sender allowed to notify the room", moderatorId, { body: "@room hi" }],
        ["one of the user's keywords", aliceId, { body: "Pizza tonight?" }],
    ])("takes %s for a mention of the user", async (_, sender, content) => {
        await addMessages(messageWithContent(sender, content));
        expect(countUnreadMessages(room)).toEqual({ count: 1, mentionsMe: true });
    });

    it.each<[string, string, IContent]>([
        ["a plain message", aliceId, { body: "Hello" }],
        ["a mention of someone else", aliceId, { "body": "Hi", "m.mentions": { user_ids: [aliceId] } }],
        ["@room from a sender not allowed to notify the room", aliceId, { "body": "Hi", "m.mentions": { room: true } }],
        ["a plain @room from a sender not allowed to notify the room", aliceId, { body: "@room hi" }],
        [
            "the user's display name in a message whose mentions leave them out",
            aliceId,
            { "body": `${myDisplayName} said hi`, "m.mentions": {} },
        ],
    ])("doesn't take %s for a mention of the user", async (_, sender, content) => {
        await addMessages(messageWithContent(sender, content));
        expect(countUnreadMessages(room)).toEqual({ count: 1, mentionsMe: false });
    });

    it("finds a mention that the room's mute rule silences", async () => {
        const [mention] = await addMessages(message(aliceId, `${myDisplayName}, are you there?`));

        expect(new PushProcessor(client).actionsForEvent(mention).tweaks.highlight).toBe(false);
        expect(countUnreadMessages(room)).toEqual({ count: 1, mentionsMe: true });
    });

    it("finds no mentions when the user has turned off all notifications", async () => {
        client.pushRules!.global.override!.find((rule) => rule.rule_id === RuleId.Master)!.enabled = true;
        await addMessages(message(aliceId, `${myDisplayName}, are you there?`, { user_ids: [myId] }));

        expect(countUnreadMessages(room)).toEqual({ count: 1, mentionsMe: false });
    });

    it("leaves out a mention that the user has read", async () => {
        const [mention] = await addMessages(message(aliceId, "Hi", { user_ids: [myId] }));
        readUpTo(mention);
        await addMessages(message(aliceId));

        expect(countUnreadMessages(room)).toEqual({ count: 1, mentionsMe: false });
    });

    it("leaves out a mention that comes before the user's last message", async () => {
        await addMessages(message(aliceId, "Hi", { user_ids: [myId] }), message(myId), message(aliceId));

        expect(countUnreadMessages(room)).toEqual({ count: 1, mentionsMe: false });
    });

    it("leaves out mentions in events that don't count as unread messages", async () => {
        vi.mocked(haveRendererForEvent).mockImplementation((event) => event.getContent().body !== "hidden");
        await addMessages(message(aliceId, "hidden", { user_ids: [myId] }));

        expect(countUnreadMessages(room)).toEqual({ count: 0, mentionsMe: false });
    });
});
