/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type MatrixEvent, MatrixEventEvent, type Room, RoomEvent, TypedEventEmitter } from "matrix-js-sdk/src/matrix";

import { findUnreadMentions } from "../../../telement/room/findUnreadMentions";
import { highlightEvent } from "../../../utils/EventUtils";
import { UnreadMentionsButtonViewModel } from "./UnreadMentionsButtonViewModel";

vi.mock("../../../telement/room/findUnreadMentions", () => ({ findUnreadMentions: vi.fn() }));
vi.mock("../../../utils/EventUtils", () => ({ highlightEvent: vi.fn() }));

describe("UnreadMentionsButtonViewModel", () => {
    const roomId = "!room:server.org";
    const event = (eventId: string, inRoom = roomId): MatrixEvent =>
        ({ getId: () => eventId, getRoomId: () => inRoom }) as MatrixEvent;
    let client: TypedEventEmitter<string, Record<string, (...args: unknown[]) => void>>;
    let room: typeof client & Room;
    let vm: UnreadMentionsButtonViewModel;

    beforeEach(() => {
        client = Object.assign(new TypedEventEmitter(), { getUserId: () => "@me:server.org" }) as typeof client;
        room = Object.assign(new TypedEventEmitter(), { roomId, client }) as unknown as typeof client & Room;
        vi.mocked(findUnreadMentions).mockReturnValue([event("$first"), event("$second"), event("$third")]);
        vi.mocked(highlightEvent).mockClear();
        vm = new UnreadMentionsButtonViewModel({ room });
    });

    afterEach(() => {
        vm.dispose();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    const emitReceiptOf = (userId: string): void => {
        room.emit(RoomEvent.Receipt, { getContent: () => ({ $read: { "m.read": { [userId]: {} } } }) });
    };
    const jumpedTo = (): string[] => vi.mocked(highlightEvent).mock.calls.map(([, eventId]) => eventId);

    it("counts the room's unread mentions", () => {
        expect(vm.getSnapshot().count).toBe(3);
    });

    it.each([RoomEvent.Timeline, RoomEvent.TimelineReset, RoomEvent.Redaction])(
        "counts them again on %s",
        (roomEvent) => {
            vi.mocked(findUnreadMentions).mockReturnValue([event("$third")]);
            room.emit(roomEvent);

            expect(vm.getSnapshot().count).toBe(1);
        },
    );

    it("counts them again when the user reads some, not when someone else does", () => {
        vi.mocked(findUnreadMentions).mockReturnValue([]);
        emitReceiptOf("@bob:server.org");

        expect(vm.getSnapshot().count).toBe(3);

        emitReceiptOf("@me:server.org");

        expect(vm.getSnapshot().count).toBe(0);
    });

    it("counts them once at first and once more after a burst of messages", () => {
        vi.useFakeTimers();
        vi.mocked(findUnreadMentions).mockClear();

        for (let i = 0; i < 20; i++) room.emit(RoomEvent.Timeline);
        expect(findUnreadMentions).toHaveBeenCalledTimes(1);
        vi.runAllTimers();

        expect(findUnreadMentions).toHaveBeenCalledTimes(2);
    });

    it("counts them again when a message of the room is decrypted, and only then", () => {
        vi.mocked(findUnreadMentions).mockReturnValue([]);
        client.emit(MatrixEventEvent.Decrypted, event("$elsewhere", "!other:server.org"));

        expect(vm.getSnapshot().count).toBe(3);

        client.emit(MatrixEventEvent.Decrypted, event("$here"));

        expect(vm.getSnapshot().count).toBe(0);
    });

    it("jumps to them oldest first, highlighting each, and starts over after the newest", () => {
        vm.onClick();
        vm.onClick();
        vm.onClick();
        vm.onClick();

        expect(jumpedTo()).toEqual(["$first", "$second", "$third", "$first"]);
        expect(highlightEvent).toHaveBeenCalledWith(roomId, "$first");
    });

    it("goes on from the oldest still unread once the one it jumped to is read", () => {
        vm.onClick();
        vm.onClick();
        vi.mocked(findUnreadMentions).mockReturnValue([event("$third")]);
        emitReceiptOf("@me:server.org");
        vm.onClick();

        expect(jumpedTo()).toEqual(["$first", "$second", "$third"]);
    });

    it("does nothing without unread mentions", () => {
        vi.mocked(findUnreadMentions).mockReturnValue([]);
        emitReceiptOf("@me:server.org");
        vm.onClick();

        expect(highlightEvent).not.toHaveBeenCalled();
    });

    it("stops listening when disposed", () => {
        vm.dispose();

        expect(room.listenerCount(RoomEvent.Timeline)).toBe(0);
        expect(client.listenerCount(MatrixEventEvent.Decrypted)).toBe(0);
    });
});
