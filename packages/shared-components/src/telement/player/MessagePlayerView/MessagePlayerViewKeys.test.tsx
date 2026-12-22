/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React from "react";
import { composeStories } from "@storybook/react-vite";
import { render, screen } from "@test-utils";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import * as stories from "./MessagePlayerView.stories";

const { Playing } = composeStories(stories);

describe("MessagePlayerView, from the keyboard", () => {
    it("skips 5 seconds with the arrow keys on its line, as the message's bar in the timeline does", async () => {
        render(<Playing />);
        const position = screen.getByRole("slider", { name: "Position" });
        position.focus();

        await userEvent.keyboard("{ArrowRight}{ArrowLeft}{ArrowUp}{ArrowDown}");

        expect(vi.mocked(Playing.args.skip!).mock.calls).toEqual([[5], [-5], [5], [-5]]);
        expect(position).toHaveValue("400");

        // The app's shortcut for the chat above
        await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
        expect(Playing.args.skip).toHaveBeenCalledTimes(4);
    });

    it("closes the speed menu as Tab leaves it, and then leaves Escape to the rest of the app", async () => {
        render(
            <>
                <Playing />
                <input aria-label="Message" />
            </>,
        );
        await userEvent.click(screen.getByRole("button", { name: "Playback speed: 1x" }));
        expect(screen.getByRole("slider", { name: "Playback speed" })).toHaveFocus();

        await userEvent.tab();
        expect(screen.queryByRole("dialog", { name: "Playback speed" })).toBeNull();
        expect(screen.getByRole("button", { name: "Close player" })).toHaveFocus();

        const message = screen.getByRole("textbox", { name: "Message" });
        message.focus();
        await userEvent.keyboard("{Escape}");
        expect(message).toHaveFocus();
    });

    it("closes the speed menu with its button, which keeps the focus", async () => {
        render(<Playing />);
        const button = screen.getByRole("button", { name: "Playback speed: 1x" });

        await userEvent.click(button);
        await userEvent.click(button);

        expect(screen.queryByRole("dialog", { name: "Playback speed" })).toBeNull();
        expect(button).toHaveFocus();
    });
});
