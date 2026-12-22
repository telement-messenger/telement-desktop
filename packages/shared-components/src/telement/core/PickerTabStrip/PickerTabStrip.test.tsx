/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React from "react";
import userEvent from "@testing-library/user-event";
import { cleanup, render, screen, waitFor, within } from "@test-utils";
import { describe, expect, it, vi } from "vitest";
// Clips the closed tooltips
import "@vector-im/compound-web/dist/style.css";

import { PickerTabStrip, type PickerTab } from "./PickerTabStrip";

const TABS: PickerTab[] = [
    { id: "recent", label: "Recently used", icon: <svg aria-hidden />, glyph: true },
    { id: "laugh", label: "laugh", icon: <span aria-hidden>😂</span>, showTitle: false },
    { id: "cats", label: "Cats", icon: <img alt="" /> },
];

function renderStrip(props: Partial<React.ComponentProps<typeof PickerTabStrip>> = {}): {
    onTabSelected: ReturnType<typeof vi.fn>;
} {
    const onTabSelected = vi.fn();
    render(<PickerTabStrip tabs={TABS} onTabSelected={onTabSelected} ariaLabel="Lists" controlsId="grid" {...props} />);
    return { onTabSelected };
}

describe("PickerTabStrip", () => {
    it("names its tabs, marks the selected one and lets only it take the focus", () => {
        renderStrip({ selectedTab: "laugh" });

        const strip = screen.getByRole("tablist", { name: "Lists" });
        const tabs = within(strip).getAllByRole("tab");
        expect(TABS.map(({ label }) => within(strip).getByRole("tab", { name: label }))).toEqual(tabs);
        expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual(["false", "true", "false"]);
        expect(tabs.map((tab) => tab.tabIndex)).toEqual([-1, 0, -1]);
        expect(tabs[1]).toHaveAttribute("data-autofocus");
        expect(tabs[0]).toHaveAttribute("aria-controls", "grid");
    });

    it("shows the focused tab's name in a tooltip, unless the tab goes without one", async () => {
        // Compound clips a closed tooltip, which still names its button
        const shown = (label: string): boolean =>
            getComputedStyle(screen.getByText(label).parentElement!).clipPath === "none";
        renderStrip({ selectedTab: "recent" });
        expect(shown("Recently used")).toBe(false);

        await userEvent.tab();
        await waitFor(() => expect(shown("Recently used")).toBe(true));
        cleanup();

        renderStrip({ selectedTab: "laugh" });
        await userEvent.tab();
        expect(screen.getByRole("tab", { name: "laugh" })).toHaveFocus();
        expect(shown("laugh")).toBe(false);
    });

    it("lets the first tab take the focus while none is selected", () => {
        renderStrip();

        expect(screen.getAllByRole("tab").map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
    });

    it("moves between tabs with the arrow keys, Home and End, wrapping around", async () => {
        const { onTabSelected } = renderStrip({ selectedTab: "recent" });
        screen.getByRole("tab", { name: "Recently used" }).focus();

        await userEvent.keyboard("{ArrowLeft}");
        expect(onTabSelected).toHaveBeenLastCalledWith("cats");
        expect(screen.getByRole("tab", { name: "Cats" })).toHaveFocus();
        await userEvent.keyboard("{ArrowRight}");
        expect(onTabSelected).toHaveBeenLastCalledWith("laugh");
        await userEvent.keyboard("{End}");
        expect(onTabSelected).toHaveBeenLastCalledWith("cats");
        await userEvent.keyboard("{Home}");
        expect(onTabSelected).toHaveBeenLastCalledWith("recent");
    });

    it("scrolls its tabs sideways with a mouse wheel, as they show no scrollbar", () => {
        render(
            <div style={{ width: 60 }}>
                <PickerTabStrip tabs={TABS} onTabSelected={vi.fn()} ariaLabel="Lists" />
            </div>,
        );
        const strip = screen.getByRole("tablist");

        strip.dispatchEvent(new WheelEvent("wheel", { cancelable: true, deltaY: 20 }));

        expect(strip.scrollLeft).toBe(20);
    });

    it("selects a clicked tab", async () => {
        const { onTabSelected } = renderStrip();

        await userEvent.click(screen.getByRole("tab", { name: "Cats" }));
        expect(onTabSelected).toHaveBeenCalledWith("cats");
    });

    it("shows a button after the tabs", async () => {
        const onClick = vi.fn();
        renderStrip({ endButton: { label: "Create a pack", icon: <svg aria-hidden />, onClick } });

        const button = screen.getByRole("button", { name: "Create a pack" });
        expect(screen.getByRole("tablist")).not.toContainElement(button);
        await userEvent.click(button);
        expect(onClick).toHaveBeenCalled();
    });
});
