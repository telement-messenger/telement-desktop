/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import React, { useImperativeHandle } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "test-utils-rtl";
import userEvent from "@testing-library/user-event";
import { type MatrixEvent, PendingEventOrdering, Room } from "matrix-js-sdk/src/matrix";
import { KnownMembership } from "matrix-js-sdk/src/types";
import { clientAndSDKContextRenderOptions, getRoomContext, mkMessage, stubClient, TestSDKContext } from "test-utils";

import TimelineCard from "./TimelineCard";
import type TimelinePanel from "../../structures/TimelinePanel";
import { type RoomContextType, TimelineRenderingType } from "../../../contexts/RoomContext";
import { ScopedRoomContextProvider } from "../../../contexts/ScopedRoomContext";
import { Action } from "../../../dispatcher/actions";
import dis from "../../../dispatcher/dispatcher";
import { RoomNotificationStateStore } from "../../../stores/notifications/RoomNotificationStateStore";
import UIStore, { UI_EVENTS } from "../../../stores/UIStore";
import DMRoomMap from "../../../utils/DMRoomMap";
import { RoomPermalinkCreator } from "../../../utils/permalinks/Permalinks";
import ResizeNotifier from "../../../utils/ResizeNotifier";

type TimelinePanelProps = React.ComponentProps<typeof TimelinePanel>;

// The timeline has its own tests: this one records what the card passes it and asks of it
const { timeline, timelineProps } = vi.hoisted(() => ({
    timeline: { isAtEndOfLiveTimeline: vi.fn(() => false), jumpToLiveTimeline: vi.fn() },
    timelineProps: { current: {} as TimelinePanelProps },
}));
vi.mock("../../structures/TimelinePanel", () => ({
    default: function TimelinePanel(props: TimelinePanelProps & { ref?: React.Ref<unknown> }) {
        timelineProps.current = props;
        useImperativeHandle(props.ref, () => timeline, []);
        return null;
    },
}));

describe("TimelineCard", () => {
    let room: Room;
    let event: MatrixEvent;

    const renderCard = (context: Partial<RoomContextType> = {}): void => {
        const client = stubClient();
        DMRoomMap.makeShared(client);
        room = new Room("!room:example.org", client, client.getSafeUserId(), {
            pendingEventOrdering: PendingEventOrdering.Detached,
        });
        vi.spyOn(room, "getMyMembership").mockReturnValue(KnownMembership.Join);
        render(
            <ScopedRoomContextProvider {...getRoomContext(room, { canSendMessages: true, ...context })}>
                <TimelineCard
                    room={room}
                    timelineSet={room.getUnfilteredTimelineSet()}
                    resizeNotifier={new ResizeNotifier()}
                    permalinkCreator={new RoomPermalinkCreator(room)}
                />
            </ScopedRoomContextProvider>,
            clientAndSDKContextRenderOptions(client, new TestSDKContext()),
        );
    };

    beforeEach(() => {
        vi.clearAllMocks();
        event = mkMessage({ room: "!room:example.org", user: "@alice:example.org", msg: "Hello", event: true });
    });

    // The button which jumps to the bottom watches the room's notifications
    afterEach(() => RoomNotificationStateStore.instance.clearRoomStates());

    it("opens at the message the room shows", () => {
        renderCard({
            initialEventId: event.getId(),
            isInitialEventHighlighted: true,
            initialEventScrollIntoView: true,
        });

        expect(timelineProps.current).toMatchObject({
            eventId: event.getId(),
            highlightedEventId: event.getId(),
            eventScrollIntoView: true,
        });
    });

    it("shows the reply the room already has", () => {
        renderCard({ replyToEvent: event });

        expect(screen.getByRole("button", { name: "Cancel reply" })).toBeVisible();
    });

    it("keeps the message it jumped to highlighted, and lets it be jumped to again", () => {
        renderCard({
            initialEventId: event.getId(),
            isInitialEventHighlighted: true,
            initialEventScrollIntoView: true,
        });
        const dispatch = vi.spyOn(dis, "dispatch");

        act(() => timelineProps.current.onScroll?.(new Event("scroll")));
        expect(dispatch).not.toHaveBeenCalled();

        timelineProps.current.onEventScrolledIntoView?.(event.getId());
        expect(dispatch).toHaveBeenCalledExactlyOnceWith({
            action: Action.ViewRoom,
            room_id: room.roomId,
            event_id: event.getId(),
            highlighted: true,
            scroll_into_view: false,
        });
    });

    it("goes to the bottom from the message it jumped to on its button's first press", async () => {
        renderCard({
            initialEventId: event.getId(),
            isInitialEventHighlighted: true,
            initialEventScrollIntoView: false,
        });
        act(() => timelineProps.current.onScroll?.(new Event("scroll")));
        const dispatch = vi.spyOn(dis, "dispatch");

        await userEvent.click(screen.getByRole("button", { name: "Scroll to most recent messages" }));

        expect(dispatch).toHaveBeenCalledWith({ action: Action.ViewRoom, room_id: room.roomId });
        expect(timeline.jumpToLiveTimeline).toHaveBeenCalledTimes(1);
    });

    it("jumps to a message sent from it, but not to one sent in a thread", () => {
        renderCard();

        dis.dispatch({ action: "scroll_to_bottom", timelineRenderingType: TimelineRenderingType.Thread }, true);
        expect(timeline.jumpToLiveTimeline).not.toHaveBeenCalled();

        dis.dispatch({ action: "scroll_to_bottom", timelineRenderingType: TimelineRenderingType.Room }, true);
        expect(timeline.jumpToLiveTimeline).toHaveBeenCalledTimes(1);
    });

    it("shows the record button from the same width as a thread", () => {
        const track = vi.spyOn(UIStore.instance, "trackElementDimensions");
        renderCard();
        const resizeTo = (width: number): void =>
            act(
                () => void UIStore.instance.emit(track.mock.lastCall![0], UI_EVENTS.Resize, { contentRect: { width } }),
            );

        resizeTo(401);
        expect(screen.getByRole("button", { name: "Voice message" })).toBeInTheDocument();

        resizeTo(400);
        expect(screen.queryByRole("button", { name: "Voice message" })).not.toBeInTheDocument();
    });
});
