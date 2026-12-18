/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React from "react";
import { render } from "@test-utils";
import { describe, expect, it } from "vitest";

import { RoomListSyncStatusLabel } from "./RoomListSyncStatusLabel";
import { RoomListSyncStatusView } from "./RoomListSyncStatusView";

describe("RoomListSyncStatusLabel", () => {
    it.each([
        ["updating", "Updating…"],
        ["waiting_for_network", "Waiting for network…"],
    ] as const)("says the words for %s, as plain text", (status, words) => {
        const { container } = render(<RoomListSyncStatusLabel status={status} />);
        expect(container.innerHTML).toBe(words);
    });

    it("gives the room list header's status its words", () => {
        const { getByRole } = render(<RoomListSyncStatusView status="waiting_for_network" />);
        expect(getByRole("status")).toHaveTextContent("Waiting for network…");
    });
});
