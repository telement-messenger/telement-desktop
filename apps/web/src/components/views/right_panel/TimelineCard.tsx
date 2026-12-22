/*
Copyright 2024 New Vector Ltd.
Copyright 2021, 2022 The Matrix.org Foundation C.I.C.

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE files in the repository root for full details.
*/

import React from "react";
import {
    type IEventRelation,
    NotificationCountType,
    type Room,
    type EventTimelineSet,
    type Thread,
} from "matrix-js-sdk/src/matrix";
import { KnownMembership } from "matrix-js-sdk/src/types";

import BaseCard from "./BaseCard";
import type ResizeNotifier from "../../../utils/ResizeNotifier";
import MessageComposer from "../rooms/MessageComposer";
import { type RoomPermalinkCreator } from "../../../utils/permalinks/Permalinks";
import { Layout } from "../../../settings/enums/Layout";
import TimelinePanel from "../../structures/TimelinePanel";
import EditorStateTransfer from "../../../utils/EditorStateTransfer";
import RoomContext, { TimelineRenderingType } from "../../../contexts/RoomContext";
import dis from "../../../dispatcher/dispatcher";
import { _t } from "../../../languageHandler";
import { type ActionPayload } from "../../../dispatcher/payloads";
import { Action } from "../../../dispatcher/actions";
import ContentMessages from "../../../ContentMessages";
import UploadBar from "../../structures/UploadBar";
import FileDropTarget from "../../structures/FileDropTarget";
import SettingsStore from "../../../settings/SettingsStore";
import JumpToBottomButton from "../rooms/JumpToBottomButton";
import { type ViewRoomPayload } from "../../../dispatcher/payloads/ViewRoomPayload";
import Measured from "../elements/Measured";
import { ScopedRoomContextProvider } from "../../../contexts/ScopedRoomContext.tsx";
import { RoomUploadContextProvider } from "../../../viewmodels/room/RoomUploadViewModel.tsx";
import { EventPresentationContextProvider } from "../../../utils/EventPresentationContextProvider";

interface IProps {
    room: Room;
    resizeNotifier: ResizeNotifier;
    permalinkCreator: RoomPermalinkCreator;
    classNames?: string;
    timelineSet: EventTimelineSet;
    timelineRenderingType?: TimelineRenderingType;
    showComposer?: boolean;
    composerRelation?: IEventRelation;
}

interface IState {
    thread?: Thread;
    editState?: EditorStateTransfer;
    layout: Layout;
    atEndOfLiveTimeline: boolean;
    narrow: boolean;

    // settings:
    showReadReceipts?: boolean;
}

export default class TimelineCard extends React.Component<IProps, IState> {
    public static contextType = RoomContext;
    declare public context: React.ContextType<typeof RoomContext>;

    private dispatcherRef?: string;
    private layoutWatcherRef?: string;
    private timelinePanel = React.createRef<TimelinePanel>();
    private card = React.createRef<HTMLDivElement>();
    private readReceiptsSettingWatcher: string | undefined;

    public constructor(props: IProps) {
        super(props);
        this.state = {
            showReadReceipts: SettingsStore.getValue("showReadReceipts", props.room.roomId),
            layout: SettingsStore.getValue("layout"),
            atEndOfLiveTimeline: true,
            narrow: false,
        };
    }

    public componentDidMount(): void {
        this.dispatcherRef = dis.register(this.onAction);
        this.readReceiptsSettingWatcher = SettingsStore.watchSetting("showReadReceipts", null, (...[, , , value]) =>
            this.setState({ showReadReceipts: value! }),
        );
        this.layoutWatcherRef = SettingsStore.watchSetting("layout", null, (...[, , , value]) =>
            this.setState({ layout: value! }),
        );
    }

    public componentWillUnmount(): void {
        SettingsStore.unwatchSetting(this.readReceiptsSettingWatcher);
        SettingsStore.unwatchSetting(this.layoutWatcherRef);

        dis.unregister(this.dispatcherRef);
    }

    private onAction = (payload: ActionPayload): void => {
        switch (payload.action) {
            case Action.EditEvent:
                this.setState(
                    {
                        editState: payload.event ? new EditorStateTransfer(payload.event) : undefined,
                    },
                    () => {
                        if (payload.event) {
                            this.timelinePanel.current?.scrollToEventIfNeeded(payload.event.getId());
                        }
                    },
                );
                break;
            // Telement: the room's timeline, which jumps to a sent message, isn't there while this card is
            case "scroll_to_bottom":
                if (payload.timelineRenderingType === TimelineRenderingType.Room) {
                    this.timelinePanel.current?.jumpToLiveTimeline();
                }
                break;
            default:
                break;
        }
    };

    private onScroll = (): void => {
        const timelinePanel = this.timelinePanel.current;
        if (!timelinePanel) return;
        if (timelinePanel.isAtEndOfLiveTimeline()) {
            this.setState({
                atEndOfLiveTimeline: true,
            });
        } else {
            this.setState({
                atEndOfLiveTimeline: false,
            });
        }
    };

    // Telement: as RoomView does, so that the message keeps its highlight and can be jumped to again
    private resetJumpToEvent = (eventId?: string): void => {
        const { initialEventId, isInitialEventHighlighted, initialEventScrollIntoView } = this.context;
        if (initialEventId && initialEventScrollIntoView && initialEventId === eventId) {
            dis.dispatch<ViewRoomPayload>({
                action: Action.ViewRoom,
                room_id: this.props.room.roomId,
                event_id: initialEventId,
                highlighted: isInitialEventHighlighted,
                scroll_into_view: false,
            });
        }
    };

    private onMeasurement = (narrow: boolean): void => {
        this.setState({ narrow });
    };

    private jumpToLiveTimeline = (): void => {
        if (this.context.initialEventId && this.context.isInitialEventHighlighted) {
            // If we were viewing a highlighted event, firing view_room without
            // an event will take care of both clearing the URL fragment and
            // jumping to the bottom
            dis.dispatch({
                action: Action.ViewRoom,
                room_id: this.props.room.roomId,
            });
            // Telement: except when its scroll flag is cleared, as it is once the event was jumped to
            this.timelinePanel.current?.jumpToLiveTimeline();
        } else {
            // Otherwise we have to jump manually
            this.timelinePanel.current?.jumpToLiveTimeline();
            dis.fire(Action.FocusSendMessageComposer);
        }
    };

    public render(): React.ReactNode {
        // Telement: the message to show and the reply come from RoomView, as this card opens after the store's update
        const { initialEventId, isInitialEventHighlighted, initialEventScrollIntoView, replyToEvent } = this.context;
        const highlightedEventId = isInitialEventHighlighted ? initialEventId : undefined;

        let jumpToBottom;
        if (!this.state.atEndOfLiveTimeline) {
            jumpToBottom = (
                <JumpToBottomButton
                    room={this.props.room}
                    highlight={this.props.room.getUnreadNotificationCount(NotificationCountType.Highlight) > 0}
                    onScrollToBottomClick={this.jumpToLiveTimeline}
                />
            );
        }

        const isUploading = ContentMessages.sharedInstance().getCurrentUploads(this.props.composerRelation).length > 0;

        const myMembership = this.props.room.getMyMembership();
        const showComposer = myMembership === KnownMembership.Join;
        const layout = this.state.layout === Layout.Bubble ? Layout.Bubble : Layout.Group;

        return (
            <ScopedRoomContextProvider
                {...this.context}
                timelineRenderingType={this.props.timelineRenderingType ?? this.context.timelineRenderingType}
                liveTimeline={this.props.timelineSet?.getLiveTimeline()}
                narrow={this.state.narrow}
            >
                <BaseCard
                    className={this.props.classNames}
                    withoutScrollContainer={true}
                    header={_t("right_panel|video_room_chat|title")}
                    ref={this.card}
                >
                    <RoomUploadContextProvider>
                        <Measured breakpoint={400} sensor={this.card} onMeasurement={this.onMeasurement} />
                        <div className="mx_TimelineCard_timeline" data-layout={layout}>
                            <FileDropTarget parent={this.card.current} />
                            {jumpToBottom}
                            <EventPresentationContextProvider layout={layout}>
                                <TimelinePanel
                                    ref={this.timelinePanel}
                                    showReadReceipts={this.state.showReadReceipts}
                                    manageReadReceipts={true}
                                    manageReadMarkers={false} // No RM support in the TimelineCard
                                    sendReadReceiptOnLoad={true}
                                    timelineSet={this.props.timelineSet}
                                    shape={"Card"}
                                    showUrlPreview={this.context.showUrlPreview}
                                    // The right panel timeline (and therefore threads) don't support IRC layout at this time
                                    layout={layout}
                                    hideThreadedMessages={false}
                                    hidden={false}
                                    showReactions={true}
                                    className="mx_RoomView_messagePanel"
                                    permalinkCreator={this.props.permalinkCreator}
                                    membersLoaded={true}
                                    editState={this.state.editState}
                                    eventId={initialEventId}
                                    highlightedEventId={highlightedEventId}
                                    eventScrollIntoView={initialEventScrollIntoView}
                                    onEventScrolledIntoView={this.resetJumpToEvent}
                                    onScroll={this.onScroll}
                                />
                            </EventPresentationContextProvider>
                        </div>

                        {isUploading && <UploadBar room={this.props.room} relation={this.props.composerRelation} />}

                        {showComposer && (
                            <MessageComposer
                                room={this.props.room}
                                relation={this.props.composerRelation}
                                resizeNotifier={this.props.resizeNotifier}
                                replyToEvent={replyToEvent}
                                permalinkCreator={this.props.permalinkCreator}
                                compact={true}
                            />
                        )}
                    </RoomUploadContextProvider>
                </BaseCard>
            </ScopedRoomContextProvider>
        );
    }
}
