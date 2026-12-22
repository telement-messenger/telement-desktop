/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React from "react";
import { describe, expect, it, onTestFinished } from "vitest";
import "@vector-im/compound-design-tokens/assets/web/css/compound-design-tokens.css";
import "../../../tokens.css";

import { cleanup, render, screen } from "@test-utils";
import { MockViewModel } from "../../../../core/viewmodel";
import { RecordingRowView, type RecordingRowViewSnapshot } from "./RecordingRowView";
import styles from "./RecordingRowView.module.css";

const snapshot: RecordingRowViewSnapshot = {
    recordingTime: "0:05,42",
    recordingHint: "Slide to cancel",
    slideToCancel: true,
    dragX: 0,
    cancelProgress: 0,
    recordingRunning: true,
    recordingAnnouncement: "Recording a video message, 0:00",
};

const locked: Partial<RecordingRowViewSnapshot> = {
    recordingHint: "Click outside of circle to cancel",
    slideToCancel: false,
};

function renderRow(changes: Partial<RecordingRowViewSnapshot> = {}, width = 800): HTMLElement {
    const vm = new MockViewModel<RecordingRowViewSnapshot>({ ...snapshot, ...changes });
    const { container } = render(
        <div style={{ width, height: 51 }}>
            <RecordingRowView vm={vm} />
        </div>,
    );
    return container.querySelector<HTMLElement>(`.${styles.row}`)!;
}

function getHint(row: HTMLElement): HTMLElement {
    return row.querySelector<HTMLElement>(`.${styles.hint}`)!;
}

describe("RecordingRowView", () => {
    it("shows Telegram's accent dot, the length and the hint in the middle of the row", () => {
        const row = renderRow();
        const dot = row.querySelector<HTMLElement>(`.${styles.dot}`)!;
        const hint = getHint(row);
        const rowBox = row.getBoundingClientRect();
        const hintBox = hint.getBoundingClientRect();

        expect(hint).toHaveTextContent("Slide to cancel");
        expect(screen.getByText("0:05,42")).toBeVisible();
        expect(dot.getBoundingClientRect().width).toBe(14);
        expect(getComputedStyle(dot).backgroundColor).toBe("rgb(36, 129, 204)");
        expect(hintBox.left + hintBox.width / 2).toBeCloseTo(rowBox.left + rowBox.width / 2, 0);
        expect(hint.querySelector("svg")).not.toBeNull();
    });

    it("moves the slide to cancel with the pointer, fading it", () => {
        const row = renderRow({ dragX: -60, cancelProgress: 0.5 });
        const hint = getHint(row);
        const rowBox = row.getBoundingClientRect();
        const hintBox = hint.getBoundingClientRect();

        expect(hintBox.left + hintBox.width / 2).toBeCloseTo(rowBox.left + rowBox.width / 2 - 60, 0);
        expect(Number(getComputedStyle(hint).opacity)).toBeCloseTo(0.5);
    });

    it("says to click outside once locked, without an arrow", () => {
        const hint = getHint(renderRow(locked));
        expect(hint).toHaveTextContent("Click outside of circle to cancel");
        expect(hint.querySelector("svg")).toBeNull();
        expect(getComputedStyle(hint).opacity).toBe("1");
    });

    it.each([
        ["with large text in a default window", 586, "24px"],
        ["in a narrow thread", 420, "16px"],
    ])("ends the hint in an ellipsis, clear of the length and the round button, %s", (_where, width, rootFontSize) => {
        document.documentElement.style.fontSize = rootFontSize;
        onTestFinished(() => {
            document.documentElement.style.fontSize = "";
        });
        const row = renderRow(locked, width);
        const hintBox = getHint(row).getBoundingClientRect();
        const hintText = screen.getByText("Click outside of circle to cancel");

        expect(hintText.scrollWidth).toBeGreaterThan(hintText.clientWidth);
        expect(getComputedStyle(hintText).textOverflow).toBe("ellipsis");
        expect(hintBox.left).toBeGreaterThan(screen.getByText("0:05,42").getBoundingClientRect().right);
        expect(hintBox.right).toBeLessThanOrEqual(row.getBoundingClientRect().right - 83);
    });

    it("pulses the dot only while recording", () => {
        expect(renderRow().querySelector(`.${styles.dot}`)).toHaveClass(styles.pulsing);
        cleanup();

        const row = renderRow({ recordingRunning: false });
        expect(row.querySelector(`.${styles.dot}`)).not.toHaveClass(styles.pulsing);
    });

    it("tells screen readers what it records", () => {
        renderRow();
        expect(screen.getByRole("status")).toHaveTextContent("Recording a video message, 0:00");
    });
});
