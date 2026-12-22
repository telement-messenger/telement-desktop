/*
 * Copyright 2025 New Vector Ltd.
 *
 * SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
 * Please see LICENSE files in the repository root for full details.
 */

import "@vector-im/compound-design-tokens/assets/web/css/compound-design-tokens.css";
import "@vector-im/compound-web/dist/style.css";
import { act, render, screen } from "@test-utils";
import { composeStories } from "@storybook/react-vite";
import React from "react";
import userEvent from "@testing-library/user-event";
import { describe, it, vi, afterEach, expect } from "vitest";
import { userEvent as browserUserEvent } from "vitest/browser";

import * as stories from "./RoomListSearchView.stories";
import {
    RoomListSearchView,
    type RoomListSearchViewActions,
    type RoomListSearchViewSnapshot,
} from "./RoomListSearchView";
import { BaseViewModel, MockViewModel } from "../../core/viewmodel";
import {
    type ChatListSearchFieldActions,
    type ChatListSearchFieldSnapshot,
} from "../../telement/room-list/ChatListSearchView";
import { tokenColor } from "../../test/utils/styles";

const { Default, WithDialPad, WithoutExplore, AllButtons } = composeStories(stories);

describe("RoomListSearchView", () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    describe("Storybook snapshots", () => {
        it("renders the default state", () => {
            const { container } = render(<Default />);
            expect(container).toMatchSnapshot();
        });

        it("renders with dial pad button", () => {
            const { container } = render(<WithDialPad />);
            expect(container).toMatchSnapshot();
        });

        it("renders without explore button", () => {
            const { container } = render(<WithoutExplore />);
            expect(container).toMatchSnapshot();
        });

        it("renders with all buttons visible", () => {
            const { container } = render(<AllButtons />);
            expect(container).toMatchSnapshot();
        });
    });

    describe("User interactions", () => {
        const onDialPadClick = vi.fn();
        const onExploreClick = vi.fn();

        class TestViewModel extends MockViewModel<RoomListSearchViewSnapshot> implements RoomListSearchViewActions {
            public onDialPadClick = onDialPadClick;
            public onExploreClick = onExploreClick;
        }

        class TestSearch
            extends BaseViewModel<ChatListSearchFieldSnapshot, void>
            implements ChatListSearchFieldActions
        {
            public setQuery = vi.fn((text: string) => this.show({ text }));
            public openResults = vi.fn();
            public onBlur = vi.fn();
            public onKey = vi.fn((key: string) => key.length > 1);

            public constructor(snapshot: Partial<ChatListSearchFieldSnapshot>) {
                super(undefined, { text: "", open: false, focusRequest: 0, ...snapshot });
            }

            public show(more: Partial<ChatListSearchFieldSnapshot>): void {
                this.snapshot.merge(more);
            }
        }

        function renderSearch(
            snapshot: Partial<ChatListSearchFieldSnapshot> = {},
            buttons: Partial<RoomListSearchViewSnapshot> = {},
            dir: "ltr" | "rtl" = "ltr",
        ): TestSearch {
            const vm = new TestViewModel({
                displayExploreButton: false,
                displayDialButton: false,
                searchShortcut: "⇧⌘F",
                ...buttons,
            });
            const search = new TestSearch(snapshot);
            render(
                <div dir={dir}>
                    <RoomListSearchView vm={vm} search={search} resultsId="results" />
                </div>,
            );
            return search;
        }

        it("is a real field that searches as the user types, and opens the results when clicked", async () => {
            const user = userEvent.setup();
            const search = renderSearch();

            const field = screen.getByRole("combobox", { name: "Search (⇧⌘F)" });
            expect(field).toHaveAttribute("aria-expanded", "false");
            await user.click(field);
            expect(search.openResults).toHaveBeenCalledTimes(1);
            await user.type(field, "h");
            expect(search.setQuery).toHaveBeenCalledWith("h");
        });

        it("takes the focus when asked, as by ⇧⌘F, and leaves the field when Escape closes an empty search", async () => {
            const user = userEvent.setup();
            const search = renderSearch();
            const field = screen.getByRole("combobox");
            expect(field).not.toHaveFocus();

            act(() => search.show({ focusRequest: 1, open: true }));
            expect(field).toHaveFocus();
            await user.keyboard("{Escape}");
            expect(search.onKey).toHaveBeenLastCalledWith("Escape");
            expect(field).not.toHaveFocus();
        });

        it("points at its results and the one the arrow keys reached, and gives the search the keys", async () => {
            const user = userEvent.setup();
            const search = renderSearch({ text: "ho", open: true, activeId: "row-1" });

            const field = screen.getByRole("combobox");
            expect(field).toHaveAttribute("aria-expanded", "true");
            expect(field).toHaveAttribute("aria-controls", "results");
            expect(field).toHaveAttribute("aria-activedescendant", "row-1");
            field.focus();
            // The app's shortcut for the next chat, not a move through the results
            await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
            expect(search.onKey).not.toHaveBeenCalledWith("ArrowDown");
            await user.keyboard("{ArrowDown}");
            expect(search.onKey).toHaveBeenCalledWith("ArrowDown");
        });

        it.each([
            ["ltr", "ArrowLeft"],
            ["rtl", "ArrowRight"],
        ] as const)("goes along the recent chats the way they run (%s)", async (dir, key) => {
            const search = renderSearch({ open: true }, {}, dir);
            screen.getByRole("combobox").focus();
            await userEvent.keyboard("{ArrowLeft}");
            expect(search.onKey).toHaveBeenLastCalledWith(key);
        });

        it("ends the search when its text is cleared with the pointer, also without the focus in the field", async () => {
            const search = renderSearch({ text: "ho", open: true });

            await userEvent.click(screen.getByRole("button", { name: "Clear search" }));

            expect(search.setQuery).toHaveBeenCalledWith("");
            expect(search.onBlur).toHaveBeenCalled();
        });

        it("should call onDialPadClick when dial pad button is clicked", async () => {
            const user = userEvent.setup();
            renderSearch({}, { displayDialButton: true });

            await user.click(screen.getByRole("button", { name: "Open dial pad" }));
            expect(onDialPadClick).toHaveBeenCalledTimes(1);
        });

        it("should call onExploreClick when explore button is clicked", async () => {
            const user = userEvent.setup();
            renderSearch({}, { displayExploreButton: true });

            await user.click(screen.getByRole("button", { name: "Explore rooms" }));
            expect(onExploreClick).toHaveBeenCalledTimes(1);
        });
    });

    it.each(["Explore rooms", "Open dial pad"])(
        "makes %s a plain 36px icon button around a 24px icon, transparent and borderless until hovered",
        async (name) => {
            render(<AllButtons />);
            const button = screen.getByRole("button", { name });
            const icon = button.querySelector("svg")!.getBoundingClientRect();
            const box = button.getBoundingClientRect();

            expect([box.width, box.height]).toEqual([36, 36]);
            expect([icon.width, icon.height]).toEqual([24, 24]);
            expect([icon.left - box.left, icon.top - box.top]).toEqual([6, 6]);
            expect(getComputedStyle(button).backgroundColor).toBe("rgba(0, 0, 0, 0)");
            expect(getComputedStyle(button).borderTopWidth).toBe("0px");
            await browserUserEvent.hover(button);
            await expect
                .poll(() => getComputedStyle(button).backgroundColor)
                .toBe(tokenColor("--cpd-color-bg-subtle-primary"));
        },
    );

    it.each(["Explore rooms", "Open dial pad"])(
        "draws the %s icon in the gray of the header's icons, darker when it is hovered",
        async (name) => {
            render(<AllButtons />);
            const icon = screen.getByRole("button", { name }).querySelector("svg")!;

            expect(getComputedStyle(icon).fill).toBe(tokenColor("--cpd-color-icon-secondary"));
            await browserUserEvent.hover(screen.getByRole("button", { name }));
            await expect.poll(() => getComputedStyle(icon).fill).toBe(tokenColor("--cpd-color-icon-primary"));
        },
    );
});
