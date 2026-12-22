/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React from "react";
import { render, screen, waitFor } from "@test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import { StickerImage, type StickerItem } from "./StickerImage";
import type { MediaAnimation } from "../../core/MediaAnimation";
import { ballVideoSticker, emojiImage } from "../stickers-mock";

const VIDEO = ballVideoSticker();

function renderSticker(sticker: StickerItem, animation: MediaAnimation, active = false): HTMLElement {
    return render(
        <div style={{ inlineSize: 120, blockSize: 120 }}>
            <StickerImage sticker={sticker} animation={animation} active={active} />
        </div>,
    ).container;
}

describe("StickerImage", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("shows a still sticker's image, and an animated one's image or still as it is told", () => {
        const still = { id: "cat", src: emojiImage("😺"), label: "😺" };
        const animated = { id: "party", src: emojiImage("🎉"), stillSrc: emojiImage("🎊"), label: "🎉" };

        expect(renderSticker(still, "still").querySelector("img")).toHaveAttribute("src", still.src);
        expect(renderSticker(animated, "loop").querySelector("img")).toHaveAttribute("src", animated.src);
        expect(renderSticker(animated, "hover").querySelector("img")).toHaveAttribute("src", animated.stillSrc);
        expect(renderSticker(animated, "hover", true).querySelector("img")).toHaveAttribute("src", animated.src);
        expect(renderSticker(animated, "still", true).querySelector("img")).toHaveAttribute("src", animated.stillSrc);
    });

    it("loops a video sticker in a muted, hidden video, fitted into its box, which plays while on screen", async () => {
        const container = renderSticker(VIDEO, "loop");

        const video = container.querySelector("video")!;
        expect(video).toHaveAttribute("src", VIDEO.src);
        expect(video).toHaveAttribute("poster", VIDEO.stillSrc);
        expect(video).toHaveAttribute("aria-hidden", "true");
        expect([video.muted, video.loop, video.controls]).toEqual([true, true, false]);
        expect(getComputedStyle(video).objectFit).toBe("contain");
        await waitFor(() => expect(video.paused).toBe(false));
        expect(container.querySelector("img")).toBeNull();
    });

    it("plays a video sticker's new file, as one made ready replaces the file picked", async () => {
        const { rerender, container } = render(<StickerImage sticker={VIDEO} animation="loop" />);
        const video = container.querySelector("video")!;
        await waitFor(() => expect(video.paused).toBe(false));

        rerender(<StickerImage sticker={{ ...VIDEO, src: `${VIDEO.src}#again` }} animation="loop" />);

        expect(video.getAttribute("src")).toContain("#again");
        await waitFor(() => expect(video.paused).toBe(false));
    });

    it("shows a video sticker's still, playing the video only while hovered, as it is told", async () => {
        expect(renderSticker(VIDEO, "hover").querySelector("img")).toHaveAttribute("src", VIDEO.stillSrc);
        expect(renderSticker(VIDEO, "still", true).querySelector("img")).toHaveAttribute("src", VIDEO.stillSrc);
        expect(renderSticker(VIDEO, "still").querySelector("video")).toBeNull();

        const video = renderSticker(VIDEO, "hover", true).querySelector("video")!;
        await waitFor(() => expect(video.paused).toBe(false));
    });

    it("shows a video sticker without a still as its video's first frame, paused", async () => {
        const container = renderSticker({ ...VIDEO, stillSrc: undefined }, "still");

        const video = container.querySelector("video")!;
        await waitFor(() => expect(video.readyState).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_CURRENT_DATA));
        expect(video.paused).toBe(true);
        expect(video.currentTime).toBe(0);
    });

    it.each<[string, "videoWidth" | "videoHeight" | "duration", number]>([
        ["a picture over 1024px wide", "videoWidth", 1025],
        ["a picture over 1024px tall", "videoHeight", 1025],
        ["more than 20 seconds", "duration", 20.5],
        ["no length in its header", "duration", Infinity],
    ])("keeps a video with %s on its first frame", async (_, property, value) => {
        const owner = property === "duration" ? HTMLMediaElement.prototype : HTMLVideoElement.prototype;
        vi.spyOn(owner as HTMLVideoElement, property, "get").mockReturnValue(value);
        const container = renderSticker(VIDEO, "loop");

        const video = container.querySelector("video")!;
        await waitFor(() => expect(video.readyState).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_CURRENT_DATA));
        await waitFor(() => expect(video.paused).toBe(true));
        expect(video.currentTime).toBe(0);
    });

    it("plays a video of exactly 1024px and 20 seconds", async () => {
        vi.spyOn(HTMLVideoElement.prototype, "videoWidth", "get").mockReturnValue(1024);
        vi.spyOn(HTMLMediaElement.prototype, "duration", "get").mockReturnValue(20);
        const video = renderSticker(VIDEO, "loop").querySelector("video")!;

        await waitFor(() => expect(video.currentTime).toBeGreaterThan(0));
        expect(video.paused).toBe(false);
    });

    it("shows a video whose file is too large to play as its still, else as its first frame, paused", async () => {
        const tooLarge = { ...VIDEO, tooLargeToPlay: true };
        expect(renderSticker(tooLarge, "loop").querySelector("img")).toHaveAttribute("src", VIDEO.stillSrc);

        const video = renderSticker({ ...tooLarge, stillSrc: undefined }, "loop").querySelector("video")!;
        await waitFor(() => expect(video.readyState).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_CURRENT_DATA));
        expect(video.paused).toBe(true);
    });

    it("loads a video sticker once it is scrolled into view, and pauses it while out of view", async () => {
        const { container } = render(
            <div data-testid="scroller" style={{ blockSize: 100, overflow: "auto" }}>
                <div style={{ blockSize: 400 }} />
                <div style={{ inlineSize: 100, blockSize: 100 }}>
                    <StickerImage sticker={VIDEO} animation="loop" />
                </div>
            </div>,
        );
        const scroller = screen.getByTestId("scroller");
        const video = container.querySelector("video")!;
        // Long enough for the video to load if it were to
        await new Promise((resolve) => setTimeout(resolve, 200));
        expect([video.preload, video.readyState, video.paused]).toEqual(["none", HTMLMediaElement.HAVE_NOTHING, true]);

        scroller.scrollTop = 400;

        await waitFor(() => expect(video.paused).toBe(false));
        scroller.scrollTop = 0;
        await waitFor(() => expect(video.paused).toBe(true));
    });
});
