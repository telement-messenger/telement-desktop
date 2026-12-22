/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import {
    BaseViewModel,
    type UnreadMentionsButtonViewModel as UnreadMentionsButtonViewModelInterface,
    type UnreadMentionsButtonViewSnapshot,
} from "@element-hq/web-shared-components";
import { type MatrixEvent, MatrixEventEvent, type Room, RoomEvent } from "matrix-js-sdk/src/matrix";
import { throttle } from "lodash";

import { highlightEvent } from "../../../utils/EventUtils";
import { readReceiptChangeIsFor } from "../../../utils/read-receipts";
import { findUnreadMentions } from "../../../telement/room/findUnreadMentions";

export interface UnreadMentionsButtonViewModelProps {
    /** The room whose timeline the button is over. */
    room: Room;
}

/**
 * View model of the timeline's unread mentions button, as Telegram's: it counts the messages that mention the user and
 * that they haven't read, and each press jumps the timeline to the next of them, oldest first, starting over after the
 * newest. A mention stops counting once it is read, so the button goes once the room is read, as Escape marks it.
 */
export class UnreadMentionsButtonViewModel
    extends BaseViewModel<UnreadMentionsButtonViewSnapshot, UnreadMentionsButtonViewModelProps>
    implements UnreadMentionsButtonViewModelInterface
{
    private mentions: MatrixEvent[] = [];
    private lastJumpedTo?: string;

    public constructor(props: UnreadMentionsButtonViewModelProps) {
        super(props, { count: 0 });
        const { room } = props;
        // New messages, read receipts and redactions change which mentions are unread, and a message only shows
        // whether it mentions the user once it is decrypted
        for (const event of [RoomEvent.Timeline, RoomEvent.TimelineReset, RoomEvent.Redaction]) {
            this.disposables.trackListener(room, event, this.updateSoon);
        }
        this.disposables.trackListener(room, RoomEvent.Receipt, this.onReceipt);
        this.disposables.trackListener(room.client, MatrixEventEvent.Decrypted, this.onDecrypted);
        this.disposables.track(() => this.updateSoon.cancel());
        this.update();
    }

    private readonly update = (): void => {
        this.mentions = findUnreadMentions(this.props.room);
        this.snapshot.merge({ count: this.mentions.length });
    };

    /** Throttled, as it goes through every unread message, and a sync can bring many events at once. */
    private readonly updateSoon = throttle(this.update, 250);

    /** Only the user's own receipt changes what is unread, and every message comes with one of its sender's. */
    private readonly onReceipt = (...args: unknown[]): void => {
        if (readReceiptChangeIsFor(args[0] as MatrixEvent, this.props.room.client)) this.updateSoon();
    };

    private readonly onDecrypted = (...args: unknown[]): void => {
        const event = args[0] as MatrixEvent;
        if (event.getRoomId() === this.props.room.roomId) this.updateSoon();
    };

    /** Jumps to the unread mention after the one it jumped to last, or to the oldest. */
    public onClick = (): void => {
        const last = this.mentions.findIndex((event) => event.getId() === this.lastJumpedTo);
        const next = this.mentions[last + 1] ?? this.mentions[0];
        if (!next) return;

        this.lastJumpedTo = next.getId();
        highlightEvent(this.props.room.roomId, next.getId()!);
    };
}
