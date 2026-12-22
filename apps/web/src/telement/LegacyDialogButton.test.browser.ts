/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import compoundBase from "@vector-im/compound-design-tokens/assets/web/css/cpd-common-base.css?raw";
import compoundSemantic from "@vector-im/compound-design-tokens/assets/web/css/cpd-common-semantic.css?raw";
import compoundLightTheme from "@vector-im/compound-design-tokens/assets/web/css/cpd-theme-light-base.css?raw";
import compoundStyles from "@vector-im/compound-web/dist/style.css?raw";

// The package doesn't export its token stylesheet on its own
// eslint-disable-next-line no-restricted-imports
import telementTokens from "../../../../packages/shared-components/src/telement/tokens.css?raw";
import commonStyles from "../../res/css/_common.pcss?raw";
import fontSizes from "../../res/css/_font-sizes.pcss?raw";
import lightTheme from "../../res/themes/light/css/_light.pcss?raw";
import focusRing from "../../res/css/telement/FocusRing.pcss?raw";
import { toBrowserCss } from "../test/telement/browserCss";
import { mouseButton, press, settledStyle, tokenColor } from "../test/telement/computedStyle";

/** A legacy dialog button, such as developer tools' or an interactive auth stage's. */
const BUTTON = `<button id="button" class="mx_LegacyDialogButton" type="button">Leave</button>`;

/** InteractiveAuthDialog after an error: the message, a line break, then the Dismiss button. */
const AUTH_ERROR = `
    <div id="mx_Dialog_content">
        <p role="alert">Invalid username or password</p>
        <br>
        <div id="dismiss" class="mx_AccessibleButton mx_GeneralButton" role="button" tabindex="0">Dismiss</div>
        <div id="below">Below the button</div>
    </div>
`;

function render(html: string): void {
    document.body.innerHTML = `
        <div class="cpd-theme-light"><div class="mx_Dialog" style="width: 600px">${html}</div></div>
    `;
}

function element(id: string): HTMLElement {
    return document.getElementById(id)!;
}

function lightColor(token: string): string {
    return tokenColor(token, document.querySelector(".cpd-theme-light")!);
}

let stylesheet: HTMLStyleElement;

describe("Legacy dialog button styles", () => {
    beforeAll(() => {
        stylesheet = document.createElement("style");
        stylesheet.textContent = `
            @layer compound-tokens, compound-web, shared-components, app-web;
            @layer compound-tokens { ${compoundBase} ${compoundSemantic} ${compoundLightTheme} ${focusRing} }
            /* Compound's stylesheet defines the pill radius */
            @layer compound-web { ${compoundStyles} }
            @layer shared-components { ${telementTokens} }
            @layer app-web {
                ${toBrowserCss(lightTheme)}
                ${toBrowserCss(commonStyles, commonStyles, fontSizes, lightTheme)}
            }
        `;
        document.head.append(stylesheet);
    });

    afterAll(() => {
        stylesheet.remove();
    });

    afterEach(async () => {
        await userEvent.keyboard("[/Space]");
        document.body.innerHTML = "";
    });

    it("gives a button Compound's md geometry, as wide as its label", () => {
        render(BUTTON);
        const button = element("button");
        const style = getComputedStyle(button);

        expect(button.getBoundingClientRect().height).toBe(36);
        expect(style.borderTopWidth).toBe("1px");
        expect([style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft]).toEqual([
            "3px",
            "19px",
            "3px",
            "19px",
        ]);
        expect(parseFloat(style.borderTopLeftRadius)).toBeGreaterThanOrEqual(18);
        expect(style.fontWeight).toBe("600");
        // No 156px minimum (TELEMENT.md, "Colors, type and components")
        const label = document.createRange();
        label.selectNodeContents(button);
        expect(button.getBoundingClientRect().width).toBeCloseTo(label.getBoundingClientRect().width + 2 * (19 + 1), 0);
    });

    it("colors a button like Compound's outline Button on hover and when pressed", async () => {
        render(BUTTON);
        const button = element("button");
        const border = lightColor("--cpd-color-border-interactive-hovered");

        await userEvent.hover(button);
        const hovered = settledStyle(button);
        expect([hovered.backgroundColor, hovered.borderTopColor]).toEqual([
            lightColor("--cpd-color-bg-subtle-secondary"),
            border,
        ]);

        const pressed = await press(button);
        expect([pressed.backgroundColor, pressed.borderTopColor]).toEqual([
            lightColor("--cpd-color-bg-subtle-primary"),
            border,
        ]);
    });

    it("shows Compound's pressed color, unfiltered, while the mouse holds a button down", async () => {
        render(BUTTON);
        const button = element("button");

        await mouseButton("mousePressed", button);
        const style = settledStyle(button);
        const pressed = { active: button.matches(":active"), focusVisible: button.matches(":focus-visible") };
        const { filter, backgroundColor } = style;
        await mouseButton("mouseReleased", button);

        expect(pressed).toEqual({ active: true, focusVisible: false });
        expect(filter).toBe("none");
        expect(backgroundColor).toBe(lightColor("--cpd-color-bg-subtle-primary"));
        // Still focused after the click, still without the filter
        expect(button.matches(":focus")).toBe(true);
        expect(getComputedStyle(button).filter).toBe("none");
    });

    it("rings a button focused from the keyboard in the app's one focus ring, rather than brightening it", async () => {
        render(BUTTON);
        const button = element("button");

        const style = await press(button);

        expect(button.matches(":focus-visible")).toBe(true);
        expect(style.filter).toBe("none");
        expect(`${style.outlineStyle} ${style.outlineWidth} ${style.outlineOffset}`).toBe("solid 2px 1px");
        expect(style.outlineColor).toBe(lightColor("--cpd-color-border-focused"));
    });

    it("leaves a disabled button's colors alone on hover", async () => {
        render(BUTTON.replace(">Leave", " disabled>Leave"));
        const before = getComputedStyle(element("button")).backgroundColor;

        await userEvent.hover(element("button"));

        expect(settledStyle(element("button")).backgroundColor).toBe(before);
    });

    it("lays the interactive auth Dismiss button out as a 36px Compound md button", () => {
        render(AUTH_ERROR);
        const button = element("dismiss");
        const style = getComputedStyle(button);
        const box = button.getBoundingClientRect();

        expect([style.display, style.alignItems, style.justifyContent]).toEqual(["inline-flex", "center", "center"]);
        expect(box.height).toBe(36);
        expect([style.paddingTop, style.paddingLeft]).toEqual(["4px", "20px"]);
        expect(parseFloat(style.borderTopLeftRadius)).toBeGreaterThanOrEqual(18);
        expect(style.fontWeight).toBe("600");
        // The whole button takes part in layout, so what follows starts below it
        expect(element("below").getBoundingClientRect().top).toBeGreaterThanOrEqual(box.bottom);
    });

    it("colors the Dismiss button like Compound's primary Button on hover and when pressed", async () => {
        // A <button> so that holding Space presses it; the rules don't depend on the element
        render(
            AUTH_ERROR.replace(/<div id="dismiss"([^>]*)>Dismiss<\/div>/, '<button id="dismiss"$1>Dismiss</button>'),
        );

        await userEvent.hover(element("dismiss"));
        expect(settledStyle(element("dismiss")).backgroundColor).toBe(
            lightColor("--cpd-color-bg-action-primary-hovered"),
        );

        const pressed = await press(element("dismiss"));
        expect(pressed.backgroundColor).toBe(lightColor("--cpd-color-bg-action-primary-pressed"));
    });
});
