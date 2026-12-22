/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { CallState } from "matrix-js-sdk/src/webrtc/call";
import { render } from "test-utils-rtl";

import { SDKContextClass } from "../../contexts/SDKContextClass";
import { LegacyCallHandlerEvent } from "../../LegacyCallHandler";
import { type Call } from "../../models/Call";
import { CallStore, CallStoreEvent } from "../../stores/CallStore";
import { MessagePlayer } from "./MessagePlayer";
import { PlayingVideoNote } from "./PlayingVideoNote";

describe("usePauseForCalls", () => {
    it("pauses as a call connects, Element's own or Element Call's, not as one ends", () => {
        const pauseForCall = vi.spyOn(MessagePlayer.instance, "pauseForCall").mockImplementation(() => {});
        const { unmount } = render(createElement(PlayingVideoNote));
        const legacyCalls = SDKContextClass.instance.legacyCallHandler;
        const call = {} as Call;

        legacyCalls.emit(LegacyCallHandlerEvent.CallState, "!room:example.org", CallState.Connecting);
        expect(pauseForCall).toHaveBeenCalledTimes(1);
        legacyCalls.emit(LegacyCallHandlerEvent.CallState, "!room:example.org", CallState.Ended);
        expect(pauseForCall).toHaveBeenCalledTimes(1);

        CallStore.instance.emit(CallStoreEvent.ConnectedCalls, new Set([call]), new Set());
        expect(pauseForCall).toHaveBeenCalledTimes(2);
        CallStore.instance.emit(CallStoreEvent.ConnectedCalls, new Set(), new Set([call]));
        expect(pauseForCall).toHaveBeenCalledTimes(2);

        unmount();
        CallStore.instance.emit(CallStoreEvent.ConnectedCalls, new Set([call]), new Set());
        expect(pauseForCall).toHaveBeenCalledTimes(2);
    });
});
