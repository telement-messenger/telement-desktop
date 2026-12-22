/*
Copyright 2024 New Vector Ltd.
Copyright 2017-2021 The Matrix.org Foundation C.I.C.

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE files in the repository root for full details.
*/

import React, { useEffect, useState, type JSX } from "react";
import classNames from "classnames";
import { type MatrixEvent } from "matrix-js-sdk/src/matrix";
import { CloseIcon } from "@vector-im/compound-design-tokens/assets/web/icons";
import { ReplyTileView, useCreateAutoDisposedViewModel } from "@element-hq/web-shared-components";

import dis from "../../../dispatcher/dispatcher";
import { _t } from "../../../languageHandler";
import { type RoomPermalinkCreator } from "../../../utils/permalinks/Permalinks";
import RoomContext, { type TimelineRenderingType } from "../../../contexts/RoomContext";
import AccessibleButton from "../elements/AccessibleButton";
import { useMatrixClientContext } from "../../../contexts/MatrixClientContext";
import { ReplyTileViewModel } from "../../../viewmodels/room/timeline/event-tile/ReplyTileViewModel";
import { useUserStatus } from "../../../hooks/useUserStatus";
import { useDispatcher } from "../../../hooks/useDispatcher";
import { getUserNameColorClass } from "../../../utils/FormattingUtils";
import { getSenderName } from "../../../utils/event/getSenderName";
import { EventTileErrorBoundary } from "./EventTile";

function cancelQuoting(context: TimelineRenderingType): void {
    dis.dispatch({
        action: "reply_to_event",
        event: null,
        context,
    });
}

interface IProps {
    permalinkCreator?: RoomPermalinkCreator;
    replyToEvent?: MatrixEvent;
}

interface ReplyTileProps {
    mxEvent: MatrixEvent;
    permalinkCreator?: RoomPermalinkCreator;
}

function ReplyTile({ mxEvent, permalinkCreator }: ReplyTileProps): JSX.Element {
    const cli = useMatrixClientContext();
    const userStatus = useUserStatus(mxEvent.getSender() ?? mxEvent.sender?.userId);
    const vm = useCreateAutoDisposedViewModel(
        () =>
            new ReplyTileViewModel({
                mxEvent,
                permalinkCreator,
                cli,
                userStatus,
            }),
    );

    useEffect(() => {
        vm.setProps({
            mxEvent,
            permalinkCreator,
            cli,
            userStatus,
        });
    }, [cli, mxEvent, permalinkCreator, userStatus, vm]);

    return <ReplyTileView vm={vm} excerpt />;
}

interface ReplyStatusProps {
    replyToEvent?: MatrixEvent;
    context: TimelineRenderingType;
}

/**
 * Telement: tells screen readers which message Ctrl/Cmd+Up and Down chose, and that going past the newest one ended the
 * reply. Always there, as they read only what changes in it, and keyed, as they'd skip a second message of the same
 * sender.
 */
function ReplyStatus({ replyToEvent, context }: ReplyStatusProps): JSX.Element {
    const [walkEnded, setWalkEnded] = useState(false);
    useDispatcher(dis, (payload) => {
        if (payload.action !== "reply_to_event" || payload.context !== context) return;
        setWalkEnded(!!payload.fromWalk && !payload.event);
    });

    return (
        <span className="mx_ReplyPreview_status" role="status">
            {replyToEvent ? (
                <span key={replyToEvent.getId()}>
                    {_t("telement|composer|reply_to", { name: getSenderName(replyToEvent) })}
                </span>
            ) : (
                walkEnded && <span>{_t("telement|composer|reply_canceled")}</span>
            )}
        </span>
    );
}

export default class ReplyPreview extends React.Component<IProps> {
    public static contextType = RoomContext;
    declare public context: React.ContextType<typeof RoomContext>;

    public render(): JSX.Element {
        const { replyToEvent } = this.props;
        return (
            <>
                <ReplyStatus replyToEvent={replyToEvent} context={this.context.timelineRenderingType} />
                {replyToEvent && this.renderPreview(replyToEvent)}
            </>
        );
    }

    private renderPreview(replyToEvent: MatrixEvent): JSX.Element {
        // As the quote's sender row: a member who shares their name with another is told apart by their Matrix ID.
        const sender = replyToEvent.sender;
        const senderId = replyToEvent.getSender() ?? "";
        const name = (
            <>
                <bdi>{sender?.rawDisplayName || senderId}</bdi>
                {sender?.disambiguate ? (
                    <>
                        {" "}
                        <bdi className="mx_ReplyPreview_mxid">{senderId}</bdi>
                    </>
                ) : null}
            </>
        );

        return (
            <div className="mx_ReplyPreview mx_ReplyQuote">
                <div className={classNames("mx_ReplyPreview_section", getUserNameColorClass(senderId))}>
                    <div className="mx_ReplyPreview_header">
                        <span className="mx_ReplyPreview_title">{_t("telement|composer|reply_to", { name })}</span>
                        <AccessibleButton
                            className="mx_ReplyPreview_header_cancel"
                            aria-label={_t("telement|composer|cancel_reply")}
                            onClick={() => cancelQuoting(this.context.timelineRenderingType)}
                        >
                            <CloseIcon />
                        </AccessibleButton>
                    </div>
                    {/* Telement: keyed, as bodies load their picture or recording only once */}
                    <EventTileErrorBoundary key={replyToEvent.getId()} mxEvent={replyToEvent}>
                        <ReplyTile mxEvent={replyToEvent} permalinkCreator={this.props.permalinkCreator} />
                    </EventTileErrorBoundary>
                </div>
            </div>
        );
    }
}
