/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { EventStatus, type MatrixClient, type MatrixEvent } from "matrix-js-sdk/src/matrix";

import Resend from "../../Resend";
import { TimelineRenderingType } from "../../contexts/RoomContext";
import { Action } from "../../dispatcher/actions";
import dis from "../../dispatcher/dispatcher";
import { type FocusComposerPayload } from "../../dispatcher/payloads/FocusComposerPayload";
import { canCancel } from "../../utils/EventUtils";

/**
 * Sends a message, its edit and its removal again where they failed. The message goes first, as the others can't be
 * sent before it.
 */
export function resendFailed(client: MatrixClient, mxEvent: MatrixEvent): void {
    for (const event of [mxEvent, mxEvent.replacingEvent(), mxEvent.localRedactionEvent()]) {
        if (event?.status === EventStatus.NOT_SENT) void Resend.resend(client, event);
    }
}

/** Focuses the composer the message was sent from, as whatever had the focus goes with the message or its mark. */
export function focusComposerOf(mxEvent: MatrixEvent): void {
    const isThreadReply = mxEvent.threadRootId && !mxEvent.isThreadRoot;
    dis.dispatch<FocusComposerPayload>({
        action: Action.FocusSendMessageComposer,
        context: isThreadReply ? TimelineRenderingType.Thread : TimelineRenderingType.Room,
    });
}

/** Takes a message's removal, its edit and the message itself out of the queue where they haven't been sent. */
export function cancelPending(client: MatrixClient, mxEvent: MatrixEvent): void {
    for (const event of [mxEvent.localRedactionEvent(), mxEvent.replacingEvent(), mxEvent]) {
        if (event && canCancel(event.status)) Resend.removeFromQueue(client, event);
    }
    focusComposerOf(mxEvent);
}
