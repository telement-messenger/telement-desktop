/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { afterEach, describe, expect, it, vi } from "vitest";
import { ConnectionError, MatrixError } from "matrix-js-sdk/src/matrix";

import { getSyncErrorStatus } from "./getSyncErrorStatus";

describe("getSyncErrorStatus", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("waits for the network when the server can't be reached", () => {
        expect(getSyncErrorStatus(new ConnectionError("fetch failed"))).toBe("waiting_for_network");
    });

    it("waits for the network while the browser is offline, whatever the error", () => {
        vi.stubGlobal("navigator", { onLine: false });
        expect(getSyncErrorStatus(new MatrixError({ errcode: "M_UNKNOWN" }, 502))).toBe("waiting_for_network");
    });

    it("is updating when the server answers with an error", () => {
        expect(getSyncErrorStatus(new MatrixError({ errcode: "M_UNKNOWN" }, 502))).toBe("updating");
    });
});
