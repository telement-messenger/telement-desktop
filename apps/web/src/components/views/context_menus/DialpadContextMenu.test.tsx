/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import React from "react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { type MatrixCall } from "matrix-js-sdk/src/webrtc/call";
import { render, screen } from "test-utils-rtl";

import DialpadContextMenu from "./DialpadContextMenu";

describe("<DialpadContextMenu />", () => {
    it("lets Tab walk to the digits, and closes with Escape", async () => {
        const user = userEvent.setup();
        const call = { sendDtmfDigit: vi.fn() } as unknown as MatrixCall;
        const onFinished = vi.fn();
        render(<DialpadContextMenu call={call} onFinished={onFinished} />);

        screen.getByRole("textbox").focus();
        await user.tab();
        await user.tab();
        expect(screen.getByRole("button", { name: "2 ABC" })).toHaveFocus();
        await user.keyboard("{Enter}");
        expect(call.sendDtmfDigit).toHaveBeenCalledWith("2");
        expect(onFinished).not.toHaveBeenCalled();

        await user.keyboard("{Escape}");
        expect(onFinished).toHaveBeenCalled();
    });
});
