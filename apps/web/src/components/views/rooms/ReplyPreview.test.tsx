/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import React from "react";
import { act, render, screen, waitFor, within } from "test-utils-rtl";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type MatrixClient, type MatrixEvent, type Room, RoomMember } from "matrix-js-sdk/src/matrix";
import { getRoomContext, mkEvent, stubClient } from "test-utils";

import ReplyPreview from "./ReplyPreview";
import dis from "../../../dispatcher/dispatcher";
import { TimelineRenderingType } from "../../../contexts/RoomContext";
import { ScopedRoomContextProvider } from "../../../contexts/ScopedRoomContext";
import MatrixClientContext from "../../../contexts/MatrixClientContext";
import { getUserNameColorClass } from "../../../utils/FormattingUtils";
import { MockedPlayback } from "../../../audio/__mocks__";
import { type Playback, PlaybackState } from "../../../audio/Playback";
import { PlaybackManager } from "../../../audio/PlaybackManager";
import type { MediaEventHelper } from "../../../utils/MediaEventHelper";
import MVoiceMessageBody from "../messages/MVoiceMessageBody";

const ALICE = "@alice:example.org";

describe("ReplyPreview", () => {
    let cli: MatrixClient;
    let room: Room;

    beforeEach(async () => {
        cli = stubClient();
        const { room_id: roomId } = await cli.createRoom({});
        room = cli.getRoom(roomId)!;
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    function mkReplyTarget(displayName: string | null, body = "Hello there", disambiguate = false): MatrixEvent {
        const event = mkEvent({
            event: true,
            type: "m.room.message",
            user: ALICE,
            room: room.roomId,
            id: "$replied",
            content: { msgtype: "m.text", body },
        });
        if (displayName === null) {
            event.sender = null;
        } else {
            const member = new RoomMember(room.roomId, ALICE);
            member.rawDisplayName = displayName;
            member.name = displayName;
            member.disambiguate = disambiguate;
            event.sender = member;
        }
        return event;
    }

    function renderPreview(
        replyToEvent?: MatrixEvent,
        timelineRenderingType = TimelineRenderingType.Room,
    ): ReturnType<typeof render> {
        return render(
            <MatrixClientContext.Provider value={cli}>
                <ScopedRoomContextProvider {...getRoomContext(room, { timelineRenderingType })}>
                    <ReplyPreview replyToEvent={replyToEvent} />
                </ScopedRoomContextProvider>
            </MatrixClientContext.Provider>,
        );
    }

    it("tells screen readers whose message is chosen to reply to, also when the next one has the same sender", () => {
        const inRoom = (replyToEvent?: MatrixEvent): React.ReactElement => (
            <MatrixClientContext.Provider value={cli}>
                <ScopedRoomContextProvider {...getRoomContext(room, {})}>
                    <ReplyPreview replyToEvent={replyToEvent} />
                </ScopedRoomContextProvider>
            </MatrixClientContext.Provider>
        );
        const { container, rerender } = render(inRoom());
        const status = screen.getByRole("status");
        expect(status).toBeEmptyDOMElement();
        expect(container.querySelector(".mx_ReplyPreview")).not.toBeInTheDocument();

        rerender(inRoom(mkReplyTarget("Alice")));
        const first = within(status).getByText("Reply to Alice");
        const other = mkReplyTarget("Alice", "Another one");
        vi.spyOn(other, "getId").mockReturnValue("$other");
        rerender(inRoom(other));

        expect(within(status).getByText("Reply to Alice")).not.toBe(first);
    });

    it("tells screen readers that Ctrl/Cmd+Down ended the reply, in the room's composer only", () => {
        const inRoom = (replyToEvent?: MatrixEvent): React.ReactElement => (
            <MatrixClientContext.Provider value={cli}>
                <ScopedRoomContextProvider {...getRoomContext(room, {})}>
                    <ReplyPreview replyToEvent={replyToEvent} />
                </ScopedRoomContextProvider>
            </MatrixClientContext.Provider>
        );
        const { rerender } = render(inRoom(mkReplyTarget("Alice")));
        const status = screen.getByRole("status");
        const stopReplying = (payload: object): void => {
            act(() => dis.dispatch({ action: "reply_to_event", event: null, ...payload }, true));
            rerender(inRoom());
        };

        stopReplying({ context: TimelineRenderingType.Room });
        expect(status).toBeEmptyDOMElement();

        stopReplying({ context: TimelineRenderingType.Thread, fromWalk: true });
        expect(status).toBeEmptyDOMElement();

        stopReplying({ context: TimelineRenderingType.Room, fromWalk: true });
        expect(status).toHaveTextContent("Reply canceled");

        rerender(inRoom(mkReplyTarget("Alice")));
        expect(status).toHaveTextContent("Reply to Alice");
        stopReplying({ context: TimelineRenderingType.Room });
        expect(status).toBeEmptyDOMElement();
    });

    it("keeps the title and the cancel button when the message can't be drawn", () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        const picture = mkEvent({
            event: true,
            type: "m.room.message",
            user: ALICE,
            room: room.roomId,
            content: { msgtype: "m.image", body: "picture.png", url: "mxc://server/picture", info: null },
        });

        const { container } = renderPreview(picture);

        expect(container.querySelector(".mx_ReplyPreview_title")).toHaveTextContent(`Reply to ${ALICE}`);
        expect(screen.getByRole("button", { name: "Cancel reply" })).toBeInTheDocument();
        expect(screen.getByText(/Can't load this message/)).toBeInTheDocument();
    });

    it("titles the preview with the sender's name, coloured like the quote's sender", () => {
        const { container } = renderPreview(mkReplyTarget("Alice"));

        const title = screen.getByText((_, element) => element?.textContent === "Reply to Alice", {
            selector: ".mx_ReplyPreview_title",
        });
        expect(title.querySelector("bdi")).toHaveTextContent("Alice");
        expect(container.querySelector(".mx_ReplyPreview_section")).toHaveClass(getUserNameColorClass(ALICE));
        expect(container.querySelector(".mx_ReplyPreview_mxid")).not.toBeInTheDocument();
        expect(screen.queryByText("Replying")).not.toBeInTheDocument();
    });

    it("tells apart a member who shares their name with another by their Matrix ID", () => {
        renderPreview(mkReplyTarget("Alice", "Hello there", true));

        const mxid = screen.getByText(ALICE);
        expect(mxid.tagName).toBe("BDI");
        expect(mxid).toHaveClass("mx_ReplyPreview_mxid");
        expect(mxid.closest(".mx_ReplyPreview_title")).toHaveTextContent(`Reply to Alice ${ALICE}`, {
            normalizeWhitespace: false,
        });
    });

    it("shows the replied message as an excerpt without a second sender row", () => {
        renderPreview(mkReplyTarget("Alice"));

        expect(screen.getByTestId("reply-tile-body")).toHaveTextContent("Hello there");
        expect(screen.queryByTestId("reply-tile-sender")).not.toBeInTheDocument();
    });

    it("shows the picture of another message picked to reply to", async () => {
        const mkPicture = (name: string): MatrixEvent =>
            mkEvent({
                event: true,
                type: "m.room.message",
                user: ALICE,
                room: room.roomId,
                id: `$${name}`,
                content: { msgtype: "m.image", body: `${name}.png`, url: `mxc://server/${name}` },
            });
        const inRoom = (replyToEvent: MatrixEvent): React.ReactElement => (
            <MatrixClientContext.Provider value={cli}>
                <ScopedRoomContextProvider {...getRoomContext(room, {})}>
                    <ReplyPreview replyToEvent={replyToEvent} />
                </ScopedRoomContextProvider>
            </MatrixClientContext.Provider>
        );
        const { container, rerender } = render(inRoom(mkPicture("first")));
        const picture = (): string | undefined => container.querySelector("img")?.src;
        await waitFor(() => expect(picture()).toContain("server/first"));

        rerender(inRoom(mkPicture("second")));

        await waitFor(() => expect(picture()).toContain("server/second"));
    });

    it("isolates a right-to-left name from the title around it", () => {
        renderPreview(mkReplyTarget("אליס (2)"));

        const name = screen.getByText("אליס (2)");
        expect(name.tagName).toBe("BDI");
        expect(name.closest(".mx_ReplyPreview_title")).toHaveTextContent("Reply to אליס (2)");
    });

    it("falls back to the user ID when the sender isn't a known member", () => {
        renderPreview(mkReplyTarget(null));

        expect(screen.getByText(ALICE).closest(".mx_ReplyPreview_title")).toHaveTextContent(`Reply to ${ALICE}`);
    });

    it.each([TimelineRenderingType.Room, TimelineRenderingType.Thread])(
        "cancels the reply in the %s composer",
        async (timelineRenderingType) => {
            const dispatch = vi.spyOn(dis, "dispatch");
            renderPreview(mkReplyTarget("Alice"), timelineRenderingType);

            await userEvent.click(screen.getByRole("button", { name: "Cancel reply" }));

            expect(dispatch).toHaveBeenCalledWith({
                action: "reply_to_event",
                event: null,
                context: timelineRenderingType,
            });
        },
    );

    it("keeps the cancel button in the title's row", () => {
        renderPreview(mkReplyTarget("Alice"));

        const cancel = screen.getByRole("button", { name: "Cancel reply" });
        expect(cancel.parentElement).toHaveClass("mx_ReplyPreview_header");
        expect(cancel.parentElement).toContainElement(
            cancel.parentElement!.querySelector<HTMLElement>(".mx_ReplyPreview_title"),
        );
    });

    it("quotes the voice message playing with the player of the message, which plays on, rather than loading it again", async () => {
        const playback = new MockedPlayback(PlaybackState.Playing, 30, 4);
        const create = vi
            .spyOn(PlaybackManager.instance, "createPlaybackInstance")
            .mockReturnValue(playback as unknown as Playback);
        const voiceMessage = mkEvent({
            event: true,
            type: "m.room.message",
            user: ALICE,
            room: room.roomId,
            id: "$voice",
            content: {
                "msgtype": "m.audio",
                "body": "Voice message.ogg",
                "url": "mxc://server/voice",
                "org.matrix.msc3245.voice": {},
            },
        });
        const loaded = {
            sourceBlob: { value: { arrayBuffer: () => new ArrayBuffer(8) } },
        } as unknown as MediaEventHelper;
        const inRoom = (children: React.ReactNode): React.ReactElement => (
            <MatrixClientContext.Provider value={cli}>
                <ScopedRoomContextProvider {...getRoomContext(room, {})}>{children}</ScopedRoomContextProvider>
            </MatrixClientContext.Provider>
        );
        // The message plays in the timeline
        const timelineMessage = <MVoiceMessageBody mxEvent={voiceMessage} mediaEventHelper={loaded} />;
        const { rerender } = render(inRoom(timelineMessage));
        await screen.findByRole("button", { name: "Pause" });

        // Reply to it
        rerender(
            inRoom(
                <>
                    {timelineMessage}
                    <ReplyPreview replyToEvent={voiceMessage} />
                </>,
            ),
        );

        const quote = screen.getByTestId("reply-tile-body");
        expect(await within(quote).findByRole("button", { name: "Pause" })).toBeInTheDocument();
        expect(create).toHaveBeenCalledTimes(1);
        expect(playback.pause).not.toHaveBeenCalled();
        expect(playback.skipTo).not.toHaveBeenCalled();
    });
});
