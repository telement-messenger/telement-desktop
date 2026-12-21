/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import React from "react";
import { act, render } from "test-utils-rtl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Waveform from "./Waveform";

describe("Waveform", () => {
    let resize: () => void;
    let width: number;

    beforeEach(() => {
        width = 0;
        vi.stubGlobal(
            "ResizeObserver",
            class {
                public constructor(callback: () => void) {
                    resize = callback;
                }
                public observe(): void {}
                public disconnect(): void {}
            },
        );
        vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => width);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    const heights = (container: HTMLElement): string[] =>
        [...container.querySelectorAll<HTMLElement>(".mx_Waveform_bar")].map((bar) =>
            bar.style.getPropertyValue("--barHeight"),
        );

    const played = (container: HTMLElement): number => container.querySelectorAll(".mx_Waveform_bar_100pct").length;

    const SAMPLES = Array.from({ length: 39 }, (_, index) => (index + 1) / 39);

    it("draws every sample where they all fit, a 2px bar and a 2px gap each", () => {
        width = 156;
        const { container } = render(<Waveform relHeights={SAMPLES} progress={1} />);
        act(() => resize());

        expect(heights(container)).toHaveLength(39);
    });

    it("draws as many bars as fit in a narrower waveform, each the peak of its samples, to the end", () => {
        width = 80;
        const { container } = render(<Waveform relHeights={SAMPLES} progress={1} />);
        act(() => resize());

        const bars = heights(container);
        expect(bars).toHaveLength(20);
        expect(Number(bars[0])).toBeCloseTo(SAMPLES[0]);
        expect(Number(bars[19])).toBeCloseTo(1);
    });

    it("marks the played bars by the same share of the recording", () => {
        width = 80;
        const { container } = render(<Waveform relHeights={SAMPLES} progress={0.5} />);
        act(() => resize());

        expect(played(container)).toBe(11);
    });

    it("draws again when the waveform gets wider", () => {
        width = 40;
        const { container } = render(<Waveform relHeights={SAMPLES} progress={1} />);
        act(() => resize());
        expect(heights(container)).toHaveLength(10);

        width = 400;
        act(() => resize());
        expect(heights(container)).toHaveLength(39);
    });
});
