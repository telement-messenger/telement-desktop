/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React, { type JSX, useMemo, useSyncExternalStore } from "react";
import { VideoNoteBodyView } from "@element-hq/web-shared-components";

import { getOrCreateMasterContainer } from "../../components/views/elements/PersistedElement";
import { useTypedEventEmitterState } from "../../hooks/useEventEmitter";
import { VideoNoteBodyViewModel } from "../../viewmodels/telement/message-body/VideoNoteBodyViewModel";
import { MessagePlayer, MessagePlayerEvent } from "./MessagePlayer";
import { VideoNoteTrack } from "./VideoNoteTrack";
import { usePauseForCalls } from "./usePauseForCalls";
import { getVideoNoteAnchor, watchVideoNoteAnchor } from "./videoNoteAnchor";

/**
 * The area the playing note floats in a corner of when its message's timeline isn't shown: the timeline of the chat
 * open now, else the main area under the player's pane, as on the home screen.
 */
function floatingBounds(): DOMRect | null {
    const timeline = document.querySelector(".mx_RoomView_messagePanel");
    if (timeline) return timeline.getBoundingClientRect();
    const main = document.querySelector(".mx_RoomView_wrapper")?.getBoundingClientRect();
    if (!main) return null;
    const pane = document.querySelector(".mx_RoomView_wrapper_player")?.getBoundingClientRect();
    const top = pane ? pane.bottom : main.top;
    return new DOMRect(main.left, top, main.width, main.bottom - top);
}

/**
 * Telement: the round video message the player plays, rendered from outside the timeline, so that it plays on in other
 * chats and screens. Its circle goes to the message's place while it shows, and floats in a corner otherwise.
 */
export function PlayingVideoNote(): JSX.Element | null {
    const player = MessagePlayer.instance;
    // Here, as this is always there while the user is signed in
    usePauseForCalls(player);
    const note = useTypedEventEmitterState(player, MessagePlayerEvent.Update, () =>
        player.track instanceof VideoNoteTrack ? player.track.note : null,
    );
    const anchor = useSyncExternalStore(watchVideoNoteAnchor, getVideoNoteAnchor);
    const host = useMemo(() => ({ anchor, floatingBounds, floatingParent: getOrCreateMasterContainer }), [anchor]);
    if (!(note instanceof VideoNoteBodyViewModel)) return null;
    // A circle for each message, so that the focus on its button goes back to its place and not on to the next message.
    // The transaction ID stays the same as a message is sent, unlike the event's ID.
    const key = note.event.getTxnId() ?? note.event.getId();
    return <VideoNoteBodyView key={key} vm={note} host={host} className="mx_VideoNoteBody" />;
}
