/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { vi } from "vitest";
import {
    ConditionKind,
    EventType,
    type IContent,
    type IMentions,
    type IPushRule,
    type IPushRules,
    type MatrixClient,
    MatrixEvent,
    PushRuleActionName,
    ReceiptType,
    Room,
    RuleId,
    TweakName,
} from "matrix-js-sdk/src/matrix";
import { mkEvent, mkMembership } from "test-utils";

export const roomId = "!room:server.org";
export const aliceId = "@alice:server.org";
/** May notify the room with @room. */
export const moderatorId = "@moderator:server.org";
export const myDisplayName = "Dana";

const pushRule = (ruleId: string, rule: Partial<IPushRule>): IPushRule => ({
    rule_id: ruleId,
    default: true,
    enabled: true,
    actions: [PushRuleActionName.Notify, { set_tweak: TweakName.Highlight }],
    ...rule,
});

/** The default rules a server sends, a keyword, and the one Element mutes a room with. */
const pushRules = (myId: string, muted: boolean): IPushRules => ({
    global: {
        override: [
            pushRule(RuleId.Master, { enabled: false, conditions: [], actions: [PushRuleActionName.DontNotify] }),
            pushRule(roomId, {
                default: false,
                enabled: muted,
                conditions: [{ kind: ConditionKind.EventMatch, key: "room_id", pattern: roomId }],
                actions: [PushRuleActionName.DontNotify],
            }),
            pushRule(RuleId.IsUserMention, {
                conditions: [
                    { kind: ConditionKind.EventPropertyContains, key: "content.m\\.mentions.user_ids", value: myId },
                ],
            }),
            pushRule(RuleId.ContainsDisplayName, { conditions: [{ kind: ConditionKind.ContainsDisplayName }] }),
            pushRule(RuleId.IsRoomMention, {
                conditions: [
                    { kind: ConditionKind.EventPropertyIs, key: "content.m\\.mentions.room", value: true },
                    { kind: ConditionKind.SenderNotificationPermission, key: "room" },
                ],
            }),
            pushRule(RuleId.AtRoomNotification, {
                conditions: [
                    { kind: ConditionKind.SenderNotificationPermission, key: "room" },
                    { kind: ConditionKind.EventMatch, key: "content.body", pattern: "@room" },
                ],
            }),
        ],
        content: [
            pushRule(RuleId.ContainsUserName, { pattern: "userId" }),
            pushRule("pizza", { default: false, pattern: "pizza", actions: [PushRuleActionName.Notify] }),
        ],
        room: [],
        sender: [],
        underride: [
            pushRule(RuleId.Message, {
                conditions: [{ kind: ConditionKind.EventMatch, key: "type", pattern: EventType.RoomMessage }],
                actions: [PushRuleActionName.Notify, { set_tweak: TweakName.Highlight, value: false }],
            }),
        ],
    },
});

export const messageWithContent = (sender: string, content: IContent): MatrixEvent =>
    mkEvent({ event: true, type: EventType.RoomMessage, user: sender, room: roomId, content });

export const message = (sender: string, body = "Hello", mentions?: IMentions): MatrixEvent =>
    messageWithContent(sender, { body, ...(mentions && { "m.mentions": mentions }) });

interface UnreadRoom {
    room: Room;
    addMessages(this: void, ...events: MatrixEvent[]): Promise<MatrixEvent[]>;
    readUpTo(this: void, event: MatrixEvent): void;
}

/** A room of the stubbed client's user, Alice and a moderator, for tests of its unread messages. */
export function createUnreadRoom(client: MatrixClient, { muted }: { muted: boolean }): UnreadRoom {
    const myId = client.getSafeUserId();
    const room = new Room(roomId, client, myId);
    const state = (type: EventType, content: IContent): MatrixEvent =>
        mkEvent({ event: true, type, user: moderatorId, room: roomId, skey: "", content });
    room.currentState.setStateEvents([
        state(EventType.RoomCreate, { room_version: "10" }),
        mkMembership({ event: true, mship: "join", user: myId, room: roomId, name: myDisplayName }),
        mkMembership({ event: true, mship: "join", user: aliceId, room: roomId }),
        mkMembership({ event: true, mship: "join", user: moderatorId, room: roomId }),
        state(EventType.RoomPowerLevels, { users: { [moderatorId]: 50 } }),
    ]);
    client.pushRules = pushRules(myId, muted);
    vi.mocked(client.getRoom).mockReturnValue(room);
    vi.mocked(client.supportsIntentionalMentions).mockReturnValue(true);

    return {
        room,
        addMessages: async (...events) => {
            await room.addLiveEvents(events, { addToState: false });
            return events;
        },
        readUpTo: (event) => {
            room.addReceipt(
                new MatrixEvent({
                    type: "m.receipt",
                    room_id: roomId,
                    content: { [event.getId()!]: { [ReceiptType.Read]: { [myId]: { ts: 1 } } } },
                }),
            );
        },
    };
}
