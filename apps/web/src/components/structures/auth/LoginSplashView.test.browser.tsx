/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import React from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { merge } from "lodash";
import { ConnectionError, MatrixError } from "matrix-js-sdk/src/matrix";
import compoundStyles from "@vector-im/compound-web/dist/style.css?raw";
import sharedComponentsStyles from "@element-hq/web-shared-components/dist/element-web-shared-components.css?raw";
import { I18nApi, I18nContext, registerTranslations } from "@element-hq/web-shared-components";

// The package doesn't export its token stylesheet or its strings on their own
// eslint-disable-next-line no-restricted-imports
import telementTokens from "../../../../../../packages/shared-components/src/telement/tokens.css?raw";
// eslint-disable-next-line no-restricted-imports
import sharedStrings from "../../../../../../packages/shared-components/src/i18n/strings/en_EN.json";
import webStrings from "../../../i18n/strings/en_EN.json";
import fontSizes from "../../../../res/css/_font-sizes.pcss?raw";
import matrixChatStyles from "../../../../res/css/structures/_MatrixChat.pcss?raw";
import splashStyles from "../../../../res/css/structures/auth/_LoginSplashView.pcss?raw";
import spinnerStyles from "../../../../res/css/views/elements/_Spinner.pcss?raw";
import lightTheme from "../../../../res/themes/light/css/_light.pcss?raw";
import { toBrowserCss } from "../../../test/telement/browserCss";
import { COMPOUND_TOKENS, THEMES } from "../../../test/telement/themes";
import { contrastOver, tokenColor } from "../../../test/telement/computedStyle";
import { LoginSplashView } from "./LoginSplashView";

const i18nApi = new I18nApi();
let stylesheet: HTMLStyleElement;
let root: Root | undefined;

/** Renders the splash screen as the app does, filling the page, on the page's background. */
function renderSplash(theme: string, syncError: Error): HTMLElement {
    const container = document.createElement("div");
    container.className = theme;
    container.style.height = "720px";
    container.style.background = "var(--cpd-color-bg-canvas-default)";
    document.body.append(container);
    root = createRoot(container);
    flushSync(() =>
        root!.render(
            <I18nContext.Provider value={i18nApi}>
                <LoginSplashView onLogoutClick={() => {}} syncError={syncError} />
            </I18nContext.Provider>,
        ),
    );
    return container;
}

const resourceLimitError = (): MatrixError =>
    new MatrixError({
        errcode: "M_RESOURCE_LIMIT_EXCEEDED",
        limit_type: "monthly_active_user",
        admin_contact: "mailto:admin@example.org",
    });

describe("LoginSplashView's connection state", () => {
    beforeAll(() => {
        registerTranslations("en", merge({}, webStrings, sharedStrings));
        stylesheet = document.createElement("style");
        stylesheet.textContent = `
            @layer compound-tokens, compound-web, shared-components, app-web;
            @layer compound-tokens { ${COMPOUND_TOKENS} }
            @layer compound-web { ${compoundStyles} }
            @layer shared-components { ${telementTokens} }
            ${sharedComponentsStyles}
            @layer app-web {
                ${toBrowserCss(matrixChatStyles + spinnerStyles + splashStyles, fontSizes, lightTheme)}
            }
        `;
        document.head.append(stylesheet);
    });

    afterAll(() => {
        stylesheet.remove();
    });

    afterEach(() => {
        root?.unmount();
        root = undefined;
        document.body.innerHTML = "";
    });

    describe.each(THEMES.map(([theme]) => theme))("in %s", (theme) => {
        it("is plain secondary text with at least 4.5:1 contrast on the page", () => {
            const container = renderSplash(theme, new ConnectionError("fetch failed"));
            const status = container.querySelector<HTMLElement>("[role='status']")!;
            const style = getComputedStyle(status);

            expect(status).toHaveTextContent("Waiting for network…");
            expect(style.backgroundColor).toBe("rgba(0, 0, 0, 0)");
            expect(style.color).toBe(tokenColor("--cpd-color-text-secondary", container));
            const page = tokenColor("--cpd-color-bg-canvas-default", container, "backgroundColor");
            expect(contrastOver(style.color, page)).toBeGreaterThanOrEqual(4.5);
        });

        it("keeps the admin contact link readable, with at least 4.5:1 contrast", () => {
            const container = renderSplash(theme, resourceLimitError());
            const link = container.querySelector<HTMLElement>("[role='status'] a")!;
            const style = getComputedStyle(link);

            expect(style.textDecorationLine).toBe("underline");
            const page = tokenColor("--cpd-color-bg-canvas-default", container, "backgroundColor");
            expect(contrastOver(style.color, page)).toBeGreaterThanOrEqual(4.5);
        });
    });

    it("sits centered under the spinner, which stays in the middle of the page", () => {
        const container = renderSplash("cpd-theme-light", new ConnectionError("fetch failed"));
        const page = container.getBoundingClientRect();
        const spinner = container.querySelector("[data-testid='spinner']")!.getBoundingClientRect();
        const status = container.querySelector("[role='status']")!;
        const range = document.createRange();
        range.selectNodeContents(status);
        const text = range.getBoundingClientRect();

        expect(spinner.top + spinner.height / 2).toBeCloseTo(page.top + page.height / 2, 0);
        expect(status.getBoundingClientRect().top - spinner.bottom).toBeCloseTo(16, 0);
        expect(text.left + text.width / 2).toBeCloseTo(spinner.left + spinner.width / 2, 0);
    });
});
