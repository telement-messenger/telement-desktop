/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { fitWithin } from "./fitWithin";

/** A video's size, how long it lasts in seconds, and its first frame. */
export interface FirstFrame {
    width: number;
    height: number;
    duration: number;
    still: HTMLCanvasElement;
}

/** Resolves once the video fires `ready`, and rejects when it fails to load or the signal fires. */
function once(video: HTMLVideoElement, ready: string, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
        const settle = (done: () => void) => (): void => {
            video.removeEventListener(ready, onReady);
            video.removeEventListener("error", onError);
            signal.removeEventListener("abort", onError);
            done();
        };
        const onReady = settle(resolve);
        const onError = settle(() => reject(video.error ?? signal.reason));
        if (signal.aborted) return onError();
        video.addEventListener(ready, onReady);
        video.addEventListener("error", onError);
        signal.addEventListener("abort", onError);
    });
}

/**
 * Plays a video in a muted element, outside the page, to read its size and length and draw its first frame, at most
 * `side` pixels on its longest side. A file without a length in its header (as recorders write them) is sought to its
 * end, which makes the browser find it. Rejects when the video doesn't play within `timeoutMs`.
 */
export async function loadFirstFrame(file: Blob, side: number, timeoutMs: number): Promise<FirstFrame> {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    const signal = AbortSignal.timeout(timeoutMs);
    try {
        video.muted = true;
        video.playsInline = true;
        video.preload = "auto";
        const loaded = once(video, "loadeddata", signal);
        video.src = url;
        await loaded;

        if (!Number.isFinite(video.duration)) {
            const known = once(video, "durationchange", signal);
            video.currentTime = Number.MAX_SAFE_INTEGER;
            await known;
        }
        const { videoWidth: width, videoHeight: height, duration } = video;
        if (!width || !height || !Number.isFinite(duration)) throw new Error("The video has no size or length");

        // The frame shown once the first is sought, as the one loaded first may not be drawn yet
        const sought = once(video, "seeked", signal);
        video.currentTime = 0;
        await sought;
        const still = Object.assign(document.createElement("canvas"), fitWithin(width, height, side));
        const context = still.getContext("2d");
        if (!context) throw new Error("No 2d context");
        context.imageSmoothingQuality = "high";
        context.drawImage(video, 0, 0, still.width, still.height);
        return { width, height, duration, still };
    } finally {
        video.removeAttribute("src");
        video.load();
        URL.revokeObjectURL(url);
    }
}
