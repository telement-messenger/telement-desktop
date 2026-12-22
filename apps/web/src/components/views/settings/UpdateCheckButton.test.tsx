/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import React from "react";
import { describe, expect, it } from "vitest";
import { act, render, screen } from "test-utils-rtl";

import { UpdateCheckStatus } from "../../../BasePlatform";
import dis from "../../../dispatcher/dispatcher";
import { Action } from "../../../dispatcher/actions";
import { type CheckUpdatesPayload } from "../../../dispatcher/payloads/CheckUpdatesPayload";
import UpdateCheckButton from "./UpdateCheckButton";

describe("UpdateCheckButton", () => {
    it("shows a short status at the row's end, and an error, which may be long, whole under the row", () => {
        render(<UpdateCheckButton />);
        const row = screen.getByRole("button", { name: /^Check for update/ });
        const report = (status: UpdateCheckStatus, detail?: string): void =>
            act(() => dis.dispatch<CheckUpdatesPayload>({ action: Action.CheckUpdates, status, detail }, true));

        report(UpdateCheckStatus.NotAvailable);
        expect(row).toHaveTextContent("Check for updateNo update available.");

        report(UpdateCheckStatus.Error, "Downloading https://example.org/update.zip failed with 404");
        expect(row).toHaveTextContent(/^Check for update$/);
        expect(
            screen.getByText("Error encountered (Downloading https://example.org/update.zip failed with 404)."),
        ).toBeInTheDocument();
    });
});
