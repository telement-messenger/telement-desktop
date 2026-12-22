/*
Copyright 2018-2024 New Vector Ltd.

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE files in the repository root for full details.
*/

import React, { type JSX, type ReactNode } from "react";
import classNames from "classnames";

import { ImageBodyBaseInner } from "./MImageReplyBody";
import { BLURHASH_FIELD } from "../../../utils/image-media";
import IconsShowStickersSvg from "../../../../res/img/icons-show-stickers.svg";
import { type IBodyProps } from "./IBodyProps";
import { useMediaVisible } from "../../../hooks/useMediaVisible";
import RoomContext from "../../../contexts/RoomContext";
import AccessibleButton, { type ButtonEvent } from "../elements/AccessibleButton.tsx";
import { MatrixClientPeg } from "../../../MatrixClientPeg";
import { stickerTimelineSize } from "../../../telement/stickers/stickerSize";
import { openStickerSheetForEvent } from "../../../telement/stickers/StickerPackSheet";

class MStickerBodyInner extends ImageBodyBaseInner {
    public static contextType = RoomContext;
    declare public context: React.ContextType<typeof RoomContext>;

    // Telement: a sticker opens its pack's preview, as in Telegram, once the media preview setting lets it show
    protected onClick = (ev: ButtonEvent): void => {
        ev.preventDefault();
        if (!this.props.mediaVisible) {
            this.props.setMediaVisible(true);
            return;
        }
        if (this.props.forExport) return;
        openStickerSheetForEvent(MatrixClientPeg.safeGet(), this.props.mxEvent, this.context.threadId);
    };

    // Telement: every sticker is scaled to fit Telegram's 208px box, even past the size its info gives
    protected thumbnailBox(width: number, height: number): { w: number; h: number; ratio: string } {
        const { w, h } = stickerTimelineSize(width, height);
        return { w, h, ratio: `${w}/${h}` };
    }

    // MStickerBody doesn't need a wrapping `<a href=...>`, but it does need extra padding
    // which is added by mx_MStickerBody_wrapper
    protected wrapImage(contentUrl: string, children: React.ReactNode): JSX.Element {
        const content = <> {children} </>;
        // Telement: mx_MStickerBody_video keeps the message menu from copying a video sticker as a picture
        const className = classNames("mx_MStickerBody_wrapper", { mx_MStickerBody_video: this.isVideoSticker });
        if (this.props.mediaVisible) {
            return (
                <AccessibleButton
                    className={className}
                    aria-label={this.isVideoSticker ? this.props.mxEvent.getContent().body : undefined}
                    onClick={this.onClick}
                    onFocus={this.onFocus}
                    onBlur={this.onBlur}
                >
                    {content}
                </AccessibleButton>
            );
        }
        return <div className={className}>{content}</div>;
    }

    // Placeholder to show in place of the sticker image if img onLoad hasn't fired yet.
    protected getPlaceholder(width: number, height: number): ReactNode {
        if (this.props.mxEvent.getContent().info?.[BLURHASH_FIELD]) return super.getPlaceholder(width, height);
        return (
            <img
                aria-hidden
                alt=""
                className="mx_MStickerBody_placeholder"
                src={IconsShowStickersSvg}
                width="80"
                height="80"
                onMouseEnter={this.onImageEnter}
                onMouseLeave={this.onImageLeave}
            />
        );
    }
}

const MStickerBody: React.FC<IBodyProps> = (props) => {
    const [mediaVisible, setVisible] = useMediaVisible(props.mxEvent);
    return <MStickerBodyInner mediaVisible={mediaVisible} setMediaVisible={setVisible} {...props} />;
};

export default MStickerBody;
