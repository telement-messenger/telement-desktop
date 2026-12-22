/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { CallState } from "matrix-js-sdk/src/webrtc/call";

import { SDKContextClass } from "../../contexts/SDKContextClass";
import { useEventEmitter, useTypedEventEmitter } from "../../hooks/useEventEmitter";
import { LegacyCallHandlerEvent } from "../../LegacyCallHandler";
import { type Call } from "../../models/Call";
import { CallStore, CallStoreEvent } from "../../stores/CallStore";
import { type MessagePlayer } from "./MessagePlayer";

/** Pauses what plays as a call connects, Element's own or Element Call's. LegacyCallHandler.play does as one rings. */
export function usePauseForCalls(player: MessagePlayer): void {
    useTypedEventEmitter(
        SDKContextClass.instance.legacyCallHandler,
        LegacyCallHandlerEvent.CallState,
        (_roomId: string | null, state: CallState) => {
            if (state === CallState.Connecting) player.pauseForCall();
        },
    );
    useEventEmitter(CallStore.instance, CallStoreEvent.ConnectedCalls, (calls: Set<Call>, before: Set<Call>) => {
        if (calls.size > before.size) player.pauseForCall();
    });
}
