/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { tearDownAfterTest } from "test-utils/teardown";
import { EventStatus, type MatrixClient, MatrixEvent } from "matrix-js-sdk/src/matrix";

import Resend from "../../../Resend";
import { Action } from "../../../dispatcher/actions";
import dis from "../../../dispatcher/dispatcher";
import { FailedMessageMarkViewModel } from "./FailedMessageMarkViewModel";

describe("FailedMessageMarkViewModel", () => {
    const client = {} as MatrixClient;
    const message = (status: EventStatus | null, eventId = "$message"): MatrixEvent => {
        const event = new MatrixEvent({ type: "m.room.message", event_id: eventId, content: { body: "Hi" } });
        event.setStatus(status);
        return event;
    };

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("opens and closes its menu", () => {
        const vm = new FailedMessageMarkViewModel({ mxEvent: message(EventStatus.NOT_SENT), client });
        tearDownAfterTest(vm);
        expect(vm.getSnapshot()).toMatchObject({ menuOpen: false });

        vm.setMenuOpen(true);
        expect(vm.getSnapshot()).toMatchObject({ menuOpen: true });

        vm.setMenuOpen(false);
        expect(vm.getSnapshot()).toMatchObject({ menuOpen: false });
    });

    it("sends a message that failed again, or takes it out of the queue", () => {
        const resend = vi.spyOn(Resend, "resend").mockResolvedValue();
        const removeFromQueue = vi.spyOn(Resend, "removeFromQueue").mockImplementation(() => {});
        const mxEvent = message(EventStatus.NOT_SENT);
        const vm = new FailedMessageMarkViewModel({ mxEvent, client });
        tearDownAfterTest(vm);

        vm.resend();
        vm.delete();

        expect(resend).toHaveBeenCalledWith(client, mxEvent);
        expect(removeFromQueue).toHaveBeenCalledWith(client, mxEvent);
    });

    it("leaves the focus in the composer, as its menu goes with the mark", () => {
        vi.spyOn(Resend, "resend").mockResolvedValue();
        vi.spyOn(Resend, "removeFromQueue").mockImplementation(() => {});
        const dispatch = vi.spyOn(dis, "dispatch").mockReturnValue();
        const focusComposer = expect.objectContaining({ action: Action.FocusSendMessageComposer });
        const vm = new FailedMessageMarkViewModel({ mxEvent: message(EventStatus.NOT_SENT), client });
        tearDownAfterTest(vm);

        vm.resend();
        expect(dispatch).toHaveBeenLastCalledWith(focusComposer);

        vm.delete();
        expect(dispatch).toHaveBeenCalledTimes(2);
        expect(dispatch).toHaveBeenLastCalledWith(focusComposer);
    });

    it("acts on the edit that failed rather than on the message it edits", () => {
        const resend = vi.spyOn(Resend, "resend").mockResolvedValue();
        const removeFromQueue = vi.spyOn(Resend, "removeFromQueue").mockImplementation(() => {});
        const mxEvent = message(null);
        const edit = message(EventStatus.NOT_SENT, "$edit");
        vi.spyOn(mxEvent, "replacingEvent").mockReturnValue(edit);
        const vm = new FailedMessageMarkViewModel({ mxEvent, client });
        tearDownAfterTest(vm);

        vm.resend();
        vm.delete();

        expect(resend).toHaveBeenCalledWith(client, edit);
        expect(removeFromQueue).toHaveBeenCalledWith(client, edit);
    });

    it("sends a failed message again before its failed edit, and takes both out of the queue", () => {
        const resend = vi.spyOn(Resend, "resend").mockResolvedValue();
        const removeFromQueue = vi.spyOn(Resend, "removeFromQueue").mockImplementation(() => {});
        const mxEvent = message(EventStatus.NOT_SENT);
        const edit = message(EventStatus.NOT_SENT, "$edit");
        vi.spyOn(mxEvent, "replacingEvent").mockReturnValue(edit);
        const vm = new FailedMessageMarkViewModel({ mxEvent, client });
        tearDownAfterTest(vm);

        vm.resend();
        vm.delete();

        expect(resend.mock.calls).toEqual([
            [client, mxEvent],
            [client, edit],
        ]);
        expect(removeFromQueue.mock.calls).toEqual([
            [client, edit],
            [client, mxEvent],
        ]);
    });

    it("sends the edit that failed again while the message's removal is still being sent", () => {
        const resend = vi.spyOn(Resend, "resend").mockResolvedValue();
        const mxEvent = message(null);
        const edit = message(EventStatus.NOT_SENT, "$edit");
        vi.spyOn(mxEvent, "replacingEvent").mockReturnValue(edit);
        vi.spyOn(mxEvent, "localRedactionEvent").mockReturnValue(message(EventStatus.SENDING, "$removal"));
        const vm = new FailedMessageMarkViewModel({ mxEvent, client });
        tearDownAfterTest(vm);

        vm.resend();

        expect(resend).toHaveBeenCalledExactlyOnceWith(client, edit);
    });

    it("says whether the message itself failed, or only its edit, also once the tile shows another", () => {
        const edited = message(null, "$edited");
        vi.spyOn(edited, "replacingEvent").mockReturnValue(message(EventStatus.NOT_SENT, "$edit"));
        const vm = new FailedMessageMarkViewModel({ mxEvent: message(EventStatus.NOT_SENT), client });
        tearDownAfterTest(vm);
        expect(vm.getSnapshot().isSendFailed).toBe(true);

        vm.setEvent(edited);
        expect(vm.getSnapshot().isSendFailed).toBe(false);
    });

    it("follows the tile to another message", () => {
        const resend = vi.spyOn(Resend, "resend").mockResolvedValue();
        const vm = new FailedMessageMarkViewModel({ mxEvent: message(EventStatus.NOT_SENT), client });
        tearDownAfterTest(vm);
        const other = message(EventStatus.NOT_SENT, "$other");

        vm.setEvent(other);
        vm.resend();

        expect(resend).toHaveBeenCalledWith(client, other);
    });

    it("does nothing once nothing is left to send", () => {
        const resend = vi.spyOn(Resend, "resend").mockResolvedValue();
        const removeFromQueue = vi.spyOn(Resend, "removeFromQueue").mockImplementation(() => {});
        const vm = new FailedMessageMarkViewModel({ mxEvent: message(null), client });
        tearDownAfterTest(vm);

        vm.resend();
        vm.delete();

        expect(resend).not.toHaveBeenCalled();
        expect(removeFromQueue).not.toHaveBeenCalled();
    });
});
