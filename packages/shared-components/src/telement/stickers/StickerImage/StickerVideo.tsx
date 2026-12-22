/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React, { type JSX, type ReactEventHandler, type MouseEventHandler, useEffect, useRef, useState } from "react";

/**
 * Whether an element is on screen, inside every scrolling area around it, as an intersection observer tells. Without
 * one, as in some tests, it counts as on screen.
 */
function useOnScreen(element: React.RefObject<Element | null>): boolean {
    const [onScreen, setOnScreen] = useState(typeof IntersectionObserver === "undefined");
    useEffect(() => {
        const target = element.current;
        if (!target || typeof IntersectionObserver === "undefined") return;
        const observer = new IntersectionObserver((entries) =>
            setOnScreen(entries.some((entry) => entry.isIntersecting)),
        );
        observer.observe(target);
        return () => observer.disconnect();
    }, [element]);
    return onScreen;
}

/** The longest side and length of a video that plays, as one received may be of any size: 600 frames at 30 a second. */
const MAX_PLAYED_SIDE = 1024;
const MAX_PLAYED_SECONDS = 20;

/**
 * Props of {@link StickerVideo}.
 */
export interface StickerVideoProps {
    /** The video sticker's file. */
    src: string;
    /** Its still, shown until the video's first frame is ready. */
    poster?: string;
    /** Whether it plays, looping; otherwise it shows its first frame. Either way it is paused while off screen. */
    playing: boolean;
    /** Whether it loads only once on screen, as a grid's stickers do; otherwise at once. */
    lazy?: boolean;
    className?: string;
    onLoadedData?: ReactEventHandler<HTMLVideoElement>;
    onError?: ReactEventHandler<HTMLVideoElement>;
    onMouseEnter?: MouseEventHandler<HTMLVideoElement>;
    onMouseLeave?: MouseEventHandler<HTMLVideoElement>;
}

/**
 * A video sticker, such as a Telegram one: a muted video without controls that loops while `playing` and on screen,
 * and stays on its first frame otherwise, so that only the stickers in view use the processor. A video larger than
 * 1024px, or longer than 20 seconds or of unknown length, stays on its first frame too. Its label comes from what holds
 * it, as for a sticker's image.
 */
export function StickerVideo({
    src,
    poster,
    playing,
    lazy,
    className,
    onLoadedData,
    onError,
    onMouseEnter,
    onMouseLeave,
}: Readonly<StickerVideoProps>): JSX.Element {
    const video = useRef<HTMLVideoElement>(null);
    const onScreen = useOnScreen(video);
    const [heldSrc, setHeldSrc] = useState<string>();
    const plays = playing && heldSrc !== src;
    const moving = plays && onScreen;

    // Again for a new file, which loads paused
    useEffect(() => {
        const element = video.current;
        if (!element) return;
        if (moving) {
            // A muted video may always play; a rejection only means it was paused or unloaded meanwhile
            element.play().catch(() => undefined);
        } else {
            element.pause();
            if (!plays) element.currentTime = 0;
        }
    }, [moving, plays, src]);

    const holdIfTooLarge: ReactEventHandler<HTMLVideoElement> = ({ currentTarget: element }) => {
        const side = Math.max(element.videoWidth, element.videoHeight);
        if (side > MAX_PLAYED_SIDE || element.duration > MAX_PLAYED_SECONDS) setHeldSrc(src);
    };

    return (
        <video
            ref={video}
            className={className}
            src={src}
            poster={poster}
            muted
            loop
            playsInline
            preload={lazy && !onScreen ? "none" : "auto"}
            disablePictureInPicture
            disableRemotePlayback
            aria-hidden
            tabIndex={-1}
            draggable={false}
            onLoadedMetadata={holdIfTooLarge}
            onDurationChange={holdIfTooLarge}
            onLoadedData={onLoadedData}
            onError={onError}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
        />
    );
}
