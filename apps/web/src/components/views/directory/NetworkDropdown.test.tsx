/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import React from "react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getMockClientWithEventEmitter } from "test-utils";
import { render, screen, waitFor } from "test-utils-rtl";

import { NetworkDropdown } from "./NetworkDropdown";
import SettingsStore from "../../../settings/SettingsStore";

describe("<NetworkDropdown />", () => {
    beforeEach(() => {
        getMockClientWithEventEmitter({ getDomain: vi.fn().mockReturnValue("example.org") });
        vi.spyOn(SettingsStore, "getValue").mockReturnValue(["matrix.org"]);
        vi.spyOn(SettingsStore, "setValue").mockResolvedValue();
    });

    it("lets the keyboard reach the button that removes a server, and keeps the focus in the menu after it", async () => {
        const user = userEvent.setup();
        render(<NetworkDropdown protocols={null} config={{ roomServer: "example.org" }} setConfig={vi.fn()} />);

        await user.click(screen.getByRole("button"));
        expect(screen.getAllByRole("menuitemradio")[0]).toHaveFocus();
        await user.keyboard("{ArrowDown}");
        expect(screen.getByRole("menuitem", { name: "Remove server “matrix.org”" })).toHaveFocus();
        await user.keyboard("{Enter}");

        expect(SettingsStore.setValue).toHaveBeenCalledWith("room_directory_servers", null, "account", []);
        await waitFor(() => expect(screen.getByRole("menuitemradio")).toHaveFocus());
    });
});
