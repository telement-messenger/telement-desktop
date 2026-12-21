/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import { type HierarchyRoom } from "matrix-js-sdk/src/matrix";
import { mkStubRoom, stubClient } from "test-utils";
import { renderHook, waitFor } from "test-utils-rtl";
import { describe, expect, it, vi } from "vitest";

import { useSpaceResults } from "./useSpaceResults";

describe("useSpaceResults", () => {
    it("leaves out sticker pack rooms", async () => {
        const client = stubClient();
        vi.mocked(client.getRoom).mockReturnValue(null);
        const room = (room_id: string, room_type?: string): HierarchyRoom => ({
            room_id,
            name: "Cats",
            room_type,
            children_state: [],
            num_joined_members: 1,
            world_readable: true,
            guest_can_join: true,
        });
        vi.mocked(client.getRoomHierarchy).mockResolvedValue({
            rooms: [room("!pack:example.org", "com.beeper.image_pack"), room("!chat:example.org")],
        });
        const space = mkStubRoom("!space:example.org", "Space", client);
        const { result } = renderHook(() => useSpaceResults(space, "cat"));

        await waitFor(() => expect(result.current[0].map((found) => found.room_id)).toEqual(["!chat:example.org"]));
    });
});
