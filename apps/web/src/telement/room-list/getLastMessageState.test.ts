/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { describe, expect, it } from "vitest";
import { EventStatus, MatrixEvent, type Room } from "matrix-js-sdk/src/matrix";

import { getLastMessageState } from "./getLastMessageState";

const ME = "@me:example.org";
const ALICE = "@alice:example.org";

function message(sender: string, status: EventStatus | null = null): MatrixEvent {
    const event = new MatrixEvent({ type: "m.room.message", sender, event_id: "$message", content: { body: "Hi" } });
    event.setStatus(status);
    return event;
}

/** A room whose live timeline holds the events, each with the members whose receipt is on it. */
function roomWith(...timeline: [event: MatrixEvent, ...readers: string[]][]): Room {
    const readers = new Map(timeline.map(([event, ...userIds]) => [event, userIds]));
    return {
        getLiveTimeline: () => ({ getEvents: () => [...readers.keys()] }),
        getUsersReadUpTo: (event: MatrixEvent) => readers.get(event) ?? [],
    } as unknown as Room;
}

describe("getLastMessageState", () => {
    it("shows nothing without a message, or for someone else's", () => {
        const theirs = message(ALICE);
        const room = roomWith([theirs, ME, ALICE]);

        expect(getLastMessageState(room, undefined, ME)).toBeUndefined();
        expect(getLastMessageState(room, theirs, ME)).toBeUndefined();
    });

    it.each([EventStatus.ENCRYPTING, EventStatus.QUEUED, EventStatus.SENDING])(
        "shows a clock while the message is %s",
        (status) => {
            expect(getLastMessageState(roomWith(), message(ME, status), ME)).toBe("sending");
        },
    );

    it.each([EventStatus.NOT_SENT, EventStatus.CANCELLED])("leaves a %s message to the unsent warning", (status) => {
        expect(getLastMessageState(roomWith(), message(ME, status), ME)).toBeUndefined();
    });

    it.each([null, EventStatus.SENT])("shows one check for a sent message nobody else has read (%s)", (status) => {
        const mine = message(ME, status);

        expect(getLastMessageState(roomWith([message(ALICE), ALICE], [mine, ME]), mine, ME)).toBe("sent");
    });

    it("shows two checks once any other member has read it", () => {
        const mine = message(ME);

        expect(getLastMessageState(roomWith([mine, ME, ALICE]), mine, ME)).toBe("read");
    });

    it("keeps the two checks when the reader's receipt moves on to a later event, such as someone joining", () => {
        const mine = message(ME);
        const join = new MatrixEvent({ type: "m.room.member", sender: "@bob:example.org", event_id: "$join" });

        expect(getLastMessageState(roomWith([mine, ME], [join, ALICE]), mine, ME)).toBe("read");
    });
});
