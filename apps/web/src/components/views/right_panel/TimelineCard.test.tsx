/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import React, { useImperativeHandle } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "test-utils-rtl";
import { type MatrixEvent, PendingEventOrdering, Room } from "matrix-js-sdk/src/matrix";
import { KnownMembership } from "matrix-js-sdk/src/types";
import { clientAndSDKContextRenderOptions, getRoomContext, mkMessage, stubClient, TestSDKContext } from "test-utils";

import TimelineCard from "./TimelineCard";
import type TimelinePanel from "../../structures/TimelinePanel";
import { type RoomContextType, TimelineRenderingType } from "../../../contexts/RoomContext";
import { ScopedRoomContextProvider } from "../../../contexts/ScopedRoomContext";
import dis from "../../../dispatcher/dispatcher";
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

    it("opens at the message the room shows", () => {
        renderCard({
            initialEventId: event.getId(),
            isInitialEventHighlighted: true,
        });

        expect(timelineProps.current).toMatchObject({
            eventId: event.getId(),
            highlightedEventId: event.getId(),
        });
    });

    it("shows the reply the room already has", () => {
        renderCard({ replyToEvent: event });

        expect(screen.getByRole("button", { name: "Cancel reply" })).toBeVisible();
    });

    it("jumps to a message sent from it, but not to one sent in a thread", () => {
        renderCard();

        dis.dispatch({ action: "scroll_to_bottom", timelineRenderingType: TimelineRenderingType.Thread }, true);
        expect(timeline.jumpToLiveTimeline).not.toHaveBeenCalled();

        dis.dispatch({ action: "scroll_to_bottom", timelineRenderingType: TimelineRenderingType.Room }, true);
        expect(timeline.jumpToLiveTimeline).toHaveBeenCalledTimes(1);
    });
});
