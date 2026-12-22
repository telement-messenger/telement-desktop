/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import "@vector-im/compound-design-tokens/assets/web/css/compound-design-tokens.css";
import "@vector-im/compound-web/dist/style.css";
import "../../telement/tokens.css";
import "../../../../../apps/web/res/css/telement/_CompoundOverrides.pcss";
import React from "react";
import { composeStories } from "@storybook/react-vite";
import { render, screen, waitFor, within } from "@test-utils";
import { describe, it, expect } from "vitest";
import { userEvent } from "vitest/browser";

import * as stories from "./UserMenu.stories.tsx";
import { tokenColor } from "../../test/utils/styles";

const { Default, Open } = composeStories(stories);

/** The space panel's width when collapsed; the app's 32px space avatars start 18px from its edge, so center on 34px. */
const SPACE_PANEL_WIDTH = 68;
const SPACE_AVATAR_AXIS = 18 + 32 / 2;

describe("User menu insets", () => {
    it("insets the items 4px from the menu's edge as 32px rows, 4px under the separator, which spans them", async () => {
        render(<Open />);
        const menu = await screen.findByRole("menu");
        await Promise.all(menu.getAnimations().map((animation) => animation.finished));
        const edge = menu.getBoundingClientRect();
        const items = screen.getAllByRole("menuitem").map((item) => item.getBoundingClientRect());

        for (const [index, item] of items.entries()) {
            expect([item.left - edge.left, edge.right - item.right, item.height]).toEqual([4, 4, 32]);
            if (index > 0) expect(item.top).toBe(items[index - 1].bottom);
        }
        expect(edge.bottom - items.at(-1)!.bottom).toBe(4);
        const separator = menu.querySelector('[role="separator"]')!.getBoundingClientRect();
        expect([separator.left - edge.left, edge.right - separator.right]).toEqual([4, 4]);
        expect(items[0].top - separator.bottom).toBe(4);
    });

    it.each([true, false])(
        "keeps the name, the status (shown: %s) and the Matrix ID 4px apart, 8px under the avatar",
        async (showUserStatus) => {
            render(<Open showUserStatus={showUserStatus} />);
            const menu = await screen.findByRole("menu");
            await Promise.all(menu.getAnimations().map((animation) => animation.finished));
            const name = within(menu).getByText(Open.args.displayName!);
            const status = name.nextElementSibling;
            const lines = [name, ...(status ? [status] : []), within(menu).getByTestId("userId")];

            expect(Boolean(status)).toBe(showUserStatus);
            expect(name.getBoundingClientRect().top - name.previousElementSibling!.getBoundingClientRect().bottom).toBe(
                8,
            );
            for (const [index, line] of lines.entries()) {
                if (index === 0) continue;
                const gap = line.getBoundingClientRect().top - lines[index - 1].getBoundingClientRect().bottom;
                expect(gap).toBeCloseTo(4, 1);
            }
        },
    );

    it("rings the avatar in the space items' hover gray when hovered, a 40px circle round the 36px avatar", async () => {
        render(<Default />);
        const trigger = screen.getByRole("button", { name: "User menu" });
        const avatar = trigger.firstElementChild!.firstElementChild!;
        expect(getComputedStyle(avatar).boxShadow).toBe("none");
        await userEvent.hover(trigger);
        expect(getComputedStyle(avatar).boxShadow).toBe(
            `${tokenColor("--cpd-color-bg-action-tertiary-hovered")} 0px 0px 0px 2px`,
        );
    });

    it("rings the round avatar, outside its hover circle, when the keyboard focuses the button", async () => {
        render(<Default />);
        const trigger = screen.getByRole("button", { name: "User menu" });
        const avatar = trigger.firstElementChild!.firstElementChild!;
        await userEvent.keyboard("{Shift}");
        trigger.focus();

        expect(trigger.matches(":focus-visible")).toBe(true);
        expect(getComputedStyle(trigger).outlineStyle).toBe("none");
        const ring = getComputedStyle(avatar);
        expect(`${ring.outlineStyle} ${ring.outlineWidth} ${ring.outlineOffset}`).toBe("solid 2px 2px");
        expect(ring.borderRadius).toBe("50%");
    });

    it("opens the menu at the space panel's edge, clear of the space badges that reach past the space avatars", async () => {
        render(
            <div data-testid="space-panel" style={{ inlineSize: `${SPACE_PANEL_WIDTH}px` }}>
                <Open expanded={false} />
            </div>,
        );
        const menu = await screen.findByRole("menu");
        await Promise.all(menu.getAnimations().map((animation) => animation.finished));
        const panel = screen.getByTestId("space-panel").getBoundingClientRect();

        await waitFor(() => expect(menu.getBoundingClientRect().left - panel.left).toBe(SPACE_PANEL_WIDTH));
    });

    it("hides the expanded display name only while the menu that opens past its start is open", async () => {
        const { unmount } = render(<Default expanded />);
        expect(getComputedStyle(screen.getByText(Default.args.displayName!)).visibility).toBe("visible");
        unmount();

        render(<Open expanded />);
        const menu = await screen.findByRole("menu");
        await Promise.all(menu.getAnimations().map((animation) => animation.finished));
        const name = screen.getAllByText(Open.args.displayName!).find((element) => !menu.contains(element))!;

        await waitFor(() =>
            expect(menu.getBoundingClientRect().left).toBeGreaterThan(name.getBoundingClientRect().left),
        );
        expect(getComputedStyle(name).visibility).toBe("hidden");
    });

    it.each([false, true])(
        "centers the avatar on the space panel's axis, as the space avatars are, when expanded is %s",
        (expanded) => {
            render(
                <div data-testid="space-panel" style={{ inlineSize: expanded ? "240px" : `${SPACE_PANEL_WIDTH}px` }}>
                    <Default expanded={expanded} />
                </div>,
            );
            const avatarWrapper = screen.getByRole("button", { name: "User menu" }).firstElementChild!;
            const box = avatarWrapper.firstElementChild!.getBoundingClientRect();
            const start = box.left - screen.getByTestId("space-panel").getBoundingClientRect().left;

            expect(box.width).toBe(36);
            expect(start + box.width / 2).toBe(SPACE_AVATAR_AXIS);
        },
    );
});
