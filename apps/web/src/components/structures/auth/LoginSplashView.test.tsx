/*
Copyright 2024 New Vector Ltd.
Copyright 2024 The Matrix.org Foundation C.I.C.

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import { vi, describe, it, expect, afterEach } from "vitest";
import { render, type RenderResult, within } from "test-utils-rtl";
import React, { type ComponentProps } from "react";
import { ConnectionError, MatrixError } from "matrix-js-sdk/src/matrix";

import { LoginSplashView } from "./LoginSplashView";

describe("<LoginSplashView />", () => {
    function getComponent(props: Partial<ComponentProps<typeof LoginSplashView>> = {}): RenderResult {
        const defaultProps = {
            onLogoutClick: () => {},
            syncError: null,
        };
        return render(<LoginSplashView {...defaultProps} {...props} />);
    }

    it("Renders a spinner", () => {
        const rendered = getComponent();
        expect(rendered.getByTestId("spinner")).toBeInTheDocument();
        expect(rendered.asFragment()).toMatchSnapshot();
    });

    it("Renders an error message", () => {
        const rendered = getComponent({ syncError: new Error("boohoo") });
        expect(rendered.asFragment()).toMatchSnapshot();
    });

    // Telement: the connection state is plain text in a status region, in the room list header's words
    describe("connection state", () => {
        afterEach(() => {
            vi.unstubAllGlobals();
        });

        it("has an empty status until syncing fails", () => {
            const rendered = getComponent();
            expect(rendered.getByRole("status")).toBeEmptyDOMElement();
        });

        it("says it waits for the network when the server can't be reached", () => {
            const rendered = getComponent({ syncError: new ConnectionError("fetch failed") });
            expect(rendered.getByRole("status")).toHaveTextContent(/^Waiting for network…$/);
        });

        it("says it waits for the network while the browser is offline", () => {
            vi.stubGlobal("navigator", { ...navigator, onLine: false });
            const rendered = getComponent({ syncError: new MatrixError({ errcode: "M_UNKNOWN" }, 502) });
            expect(rendered.getByRole("status")).toHaveTextContent(/^Waiting for network…$/);
        });

        it("says it is updating when the server answers with an error", () => {
            const rendered = getComponent({ syncError: new MatrixError({ errcode: "M_UNKNOWN" }, 502) });
            expect(rendered.getByRole("status")).toHaveTextContent(/^Updating…$/);
        });

        it("keeps the resource limit message and its admin contact", () => {
            const syncError = new MatrixError({
                errcode: "M_RESOURCE_LIMIT_EXCEEDED",
                limit_type: "monthly_active_user",
                admin_contact: "mailto:admin@example.org",
            });
            const status = getComponent({ syncError }).getByRole("status");
            expect(status).toHaveTextContent("This service has hit its Monthly Active User limit.");
            expect(within(status).getByRole("link", { name: "contact your account provider" })).toHaveAttribute(
                "href",
                "mailto:admin@example.org",
            );
        });
    });

    it("Calls onLogoutClick", () => {
        const onLogoutClick = vi.fn();
        const rendered = getComponent({ onLogoutClick });
        expect(onLogoutClick).not.toHaveBeenCalled();
        rendered.getByRole("button", { name: "Sign out" }).click();
        expect(onLogoutClick).toHaveBeenCalled();
    });
});
