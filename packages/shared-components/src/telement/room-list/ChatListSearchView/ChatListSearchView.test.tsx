/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import "@vector-im/compound-design-tokens/assets/web/css/compound-design-tokens.css";
import "@vector-im/compound-web/dist/style.css";
import "../../tokens.css";
import { fireEvent, render, screen } from "@test-utils";
import { composeStories } from "@storybook/react-vite";
import React, { type JSX } from "react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { userEvent as browserUserEvent } from "vitest/browser";

import * as stories from "./ChatListSearchView.stories";
import {
    ChatListSearchView,
    type ChatListSearchViewActions,
    type ChatListSearchViewSnapshot,
} from "./ChatListSearchView";
import { MockViewModel } from "../../../core/viewmodel";
import { tokenColor } from "../../../test/utils/styles";

const { Recent, Results, Loading, NoResults, MessagesFailed } = composeStories(stories);

class TestViewModel extends MockViewModel<ChatListSearchViewSnapshot> implements ChatListSearchViewActions {
    public select = vi.fn();
    public setActive = vi.fn();
    public showMoreGlobal = vi.fn();
    public loadMoreMessages = vi.fn();
    public retryMessages = vi.fn();
    public clearRecentSearches = vi.fn();
}

const empty: ChatListSearchViewSnapshot = {
    query: "",
    recentChats: [],
    recentSearches: [],
    chats: [],
    global: [],
    globalMore: false,
    globalLoading: false,
    messages: [],
    messagesLoading: false,
    messagesMore: false,
    messagesFailed: false,
};

describe("ChatListSearchView", () => {
    it("shows the chats opened last and the recent searches before anything is typed", () => {
        render(<Recent />);
        const results = screen.getByRole("region", { name: "Search results" });
        expect(screen.getByRole("listbox", { name: "Recent chats" })).toBeVisible();
        expect(screen.getByRole("listbox", { name: "Recent" })).toBeVisible();
        expect(results.textContent).toMatch(/^AAnnaDDesign team.*RecentClearHHoliday trip4 members/);
        expect(screen.getAllByRole("option").map((option) => option.id)).toEqual(["r1", "r2", "r3", "r4", "s1", "s2"]);
    });

    it("rounds the recent chats and the results as rows, not as pills", () => {
        render(<Recent />);
        for (const id of ["r1", "s1"]) {
            expect(getComputedStyle(document.getElementById(id)!).borderRadius).toBe("8px");
        }
    });

    it("lists the user's chats, then the server's people and rooms, then messages, the active one selected", () => {
        render(<Results />);
        expect(screen.getAllByRole("listbox").map((listbox) => listbox.getAttribute("aria-labelledby"))).toEqual([
            "results-chats",
            "results-global",
            "results-messages",
        ]);
        expect(screen.getByRole("option", { selected: true })).toHaveAttribute("id", "c1");
        expect(screen.getByRole("option", { name: /Anna: the holiday photos are up/ })).toHaveTextContent(
            "AAnna14:02Anna: the holiday photos are up",
        );
    });

    it("fills only the result Enter opens, which the pointer moves, without scrolling away from under it", async () => {
        const chats = Array.from({ length: 12 }, (_, index) => ({ id: `c${index}`, title: `Chat ${index}` }));
        const vm = new TestViewModel({ ...empty, query: "chat", chats, activeId: "c0" });
        const list = (vm: TestViewModel): JSX.Element => (
            <div style={{ display: "flex", blockSize: 200, inlineSize: 340 }}>
                <ChatListSearchView vm={vm} renderAvatar={() => null} id="results" />
            </div>
        );
        const { rerender } = render(list(vm));
        const results = screen.getByRole("region");
        const filled = (): string[] =>
            screen
                .getAllByRole("option")
                .filter((option) => getComputedStyle(option).backgroundColor !== "rgba(0, 0, 0, 0)")
                .map((option) => option.id);
        const edge = results.getBoundingClientRect().bottom;
        const cut = screen.getAllByRole("option").find((option) => option.getBoundingClientRect().bottom > edge)!;

        await browserUserEvent.hover(cut, { position: { x: 20, y: 2 } });
        expect(vm.setActive).toHaveBeenCalledWith(cut.id);
        expect(filled()).toEqual(["c0"]);
        rerender(list(new TestViewModel({ ...vm.getSnapshot(), activeId: cut.id })));
        expect(filled()).toEqual([cut.id]);
        expect(getComputedStyle(cut).backgroundColor).toBe(tokenColor("--cpd-color-bg-action-secondary-pressed"));
        expect(results.scrollTop).toBe(0);
    });

    it("lines its avatars and headings up with the chat list's, 12px from the edge, its highlights 4px", () => {
        const { unmount } = render(<Recent />);
        const left = screen.getByRole("region").getBoundingClientRect().left;
        const edges = (id: string): number[] => {
            const option = document.getElementById(id)!;
            const avatar = option.querySelector("[aria-hidden]")!.getBoundingClientRect();
            return [option.getBoundingClientRect().left - left, avatar.left - left, avatar.width];
        };
        expect(edges("r1")).toEqual([4, 12, 48]);
        expect(edges("s1")).toEqual([4, 12, 40]);
        expect(screen.getByText("Recent").getBoundingClientRect().left - left).toBe(12);
        unmount();
        render(<NoResults />);
        expect(getComputedStyle(screen.getByText("No results")).paddingInline).toBe("12px");
    });

    it("hides the dates where large text and a narrow list leave the names no room", () => {
        const renderAt = (inlineSize: number): (() => void) =>
            render(
                <div style={{ inlineSize }}>
                    <ChatListSearchView
                        vm={
                            new TestViewModel({
                                ...empty,
                                query: "ho",
                                messages: [{ id: "m1", title: "Holiday trip", date: "12/12/26" }],
                            })
                        }
                        renderAvatar={() => <span style={{ inlineSize: 40 }} />}
                        id="results"
                    />
                </div>,
            ).unmount;
        document.documentElement.style.fontSize = "36px";
        try {
            const unmount = renderAt(200);
            expect(screen.getByText("12/12/26")).not.toBeVisible();
            expect(screen.getByText("Holiday trip").getBoundingClientRect().width).toBeGreaterThan(100);
            unmount();
            renderAt(370);
            expect(screen.getByText("12/12/26")).toBeVisible();
        } finally {
            document.documentElement.style.fontSize = "";
        }
    });

    it("opens a result and shows more of the server's, keeping the field's focus", async () => {
        const user = userEvent.setup();
        const vm = new TestViewModel({
            ...empty,
            query: "ho",
            chats: [{ id: "c1", title: "Holiday trip" }],
            global: [{ id: "g1", title: "Holly" }],
            globalMore: true,
        });
        render(
            <>
                <input aria-label="field" />
                <ChatListSearchView vm={vm} renderAvatar={() => null} id="results" />
            </>,
        );
        const field = screen.getByRole("textbox", { name: "field" });
        field.focus();

        await user.click(screen.getByRole("option", { name: "Holiday trip" }));
        expect(vm.select).toHaveBeenCalledWith("c1");
        await user.click(screen.getByRole("button", { name: "Show more" }));
        expect(vm.showMoreGlobal).toHaveBeenCalled();
        expect(field).toHaveFocus();
    });

    it("opens a recent chat and clears the recent searches", async () => {
        const user = userEvent.setup();
        const vm = new TestViewModel({
            ...empty,
            recentChats: [{ id: "r1", title: "Boris" }],
            recentSearches: [{ id: "s1", title: "Anna" }],
        });
        render(<ChatListSearchView vm={vm} renderAvatar={() => null} id="results" />);
        await user.click(screen.getByRole("option", { name: "Boris" }));
        expect(vm.select).toHaveBeenCalledWith("r1");
        await user.click(screen.getByRole("button", { name: "Clear" }));
        expect(vm.clearRecentSearches).toHaveBeenCalled();
    });

    it("scrolls the recent chat the arrow keys reached into view", () => {
        const recentChats = Array.from({ length: 8 }, (_, index) => ({ id: `r${index}`, title: `Chat ${index}` }));
        const vm = new TestViewModel({ ...empty, recentChats, activeId: "r7" });
        render(
            <div style={{ inlineSize: 200 }}>
                <ChatListSearchView vm={vm} renderAvatar={() => null} id="results" />
            </div>,
        );
        const strip = screen.getByRole("listbox", { name: "Recent chats" }).getBoundingClientRect();
        const active = screen.getByRole("option", { selected: true }).getBoundingClientRect();
        expect(active.left).toBeGreaterThanOrEqual(strip.left);
        expect(active.right).toBeLessThanOrEqual(strip.right);
    });

    it("scrolls the recent chats sideways with a mouse wheel, as they show no scrollbar", () => {
        const recentChats = Array.from({ length: 8 }, (_, index) => ({ id: `r${index}`, title: `Chat ${index}` }));
        render(
            <div style={{ inlineSize: 200 }}>
                <ChatListSearchView
                    vm={new TestViewModel({ ...empty, recentChats })}
                    renderAvatar={() => null}
                    id="results"
                />
            </div>,
        );
        const strip = screen.getByRole("listbox", { name: "Recent chats" });
        fireEvent.wheel(strip, { deltaY: 60 });
        expect(strip.scrollLeft).toBe(60);
    });

    it("loads older messages once the end of the list is in view", async () => {
        const vm = new TestViewModel({
            ...empty,
            query: "ho",
            messages: [{ id: "m1", title: "Anna", subtitle: "Anna: hello" }],
            messagesMore: true,
        });
        render(<ChatListSearchView vm={vm} renderAvatar={() => null} id="results" />);
        await vi.waitFor(() => expect(vm.loadMoreMessages).toHaveBeenCalled());
    });

    it("loads older messages when the newest matches are all ones it leaves out, before it says nothing matches", async () => {
        const vm = new TestViewModel({ ...empty, query: "ho", messagesMore: true });
        render(<ChatListSearchView vm={vm} renderAvatar={() => null} id="results" />);
        await vi.waitFor(() => expect(vm.loadMoreMessages).toHaveBeenCalled());
        expect(screen.queryByText("No results")).toBeNull();
    });

    it("says that the messages couldn't be searched, never that nothing matches, and tries again", async () => {
        const user = userEvent.setup();
        const vm = new TestViewModel({ ...empty, query: "ho", messagesFailed: true, messagesNotice: "Not all" });
        render(<ChatListSearchView vm={vm} renderAvatar={() => null} id="results" />);
        expect(screen.getByRole("status")).toHaveTextContent("Couldn't search messages");
        expect(screen.queryByText("No results")).toBeNull();
        expect(screen.queryByText("Not all")).toBeNull();
        await user.click(screen.getByRole("button", { name: "Retry" }));
        expect(vm.retryMessages).toHaveBeenCalled();
    });

    it("says after the messages it found that the older ones couldn't be loaded", () => {
        render(<MessagesFailed messages={[{ id: "m1", title: "Anna", subtitle: "Anna: hello" }]} />);
        const failed = screen.getByRole("status");
        expect(failed).toHaveTextContent("Couldn't search messages");
        expect(screen.getByRole("listbox", { name: "Messages" }).compareDocumentPosition(failed)).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
    });

    it("shows spinners while the server answers, and says when nothing matches and why messages may be missing", () => {
        const { unmount } = render(<Loading />);
        expect(screen.getAllByRole("progressbar")).toHaveLength(2);
        unmount();
        render(<NoResults />);
        expect(screen.getByRole("status")).toHaveTextContent("No results");
        expect(screen.getByText(/can be searched only in Telement Desktop/)).toBeVisible();
    });
});
