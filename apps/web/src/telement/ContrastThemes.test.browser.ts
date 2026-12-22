/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Button, ChatFilter, CheckboxInput } from "@vector-im/compound-web";
import compoundStyles from "@vector-im/compound-web/dist/style.css?raw";

// The package doesn't export its stylesheets on their own
/* eslint-disable no-restricted-imports */
import filtersStyles from "../../../../packages/shared-components/src/room-list/RoomListPrimaryFilters/RoomListPrimaryFilters.module.css?raw";
import reactionStyles from "../../../../packages/shared-components/src/room/timeline/event-tile/reactions/ReactionsRowButton/ReactionsRowButton.module.css?raw";
import dialogFooterStyles from "../../../../packages/shared-components/src/telement/core/DialogFooterView/DialogFooterView.module.css?raw";
import telementTokens from "../../../../packages/shared-components/src/telement/tokens.css?raw";
/* eslint-enable no-restricted-imports */
import commonStyles from "../../res/css/_common.pcss?raw";
import fontSizes from "../../res/css/_font-sizes.pcss?raw";
import filterTabGroupStyles from "../../res/css/components/views/elements/_FilterTabGroup.pcss?raw";
import compoundOverrides from "../../res/css/telement/_CompoundOverrides.pcss?raw";
import focusRing from "../../res/css/telement/FocusRing.pcss?raw";
import quickReactionsStyles from "../../res/css/telement/_MessageQuickReactions.pcss?raw";
import spotlightDialogStyles from "../../res/css/views/dialogs/_SpotlightDialog.pcss?raw";
import accessibleButtonStyles from "../../res/css/views/elements/_AccessibleButton.pcss?raw";
import toggleSwitchStyles from "../../res/css/views/elements/_ToggleSwitch.pcss?raw";
import { moduleCss, toBrowserCss } from "../test/telement/browserCss";
import {
    colorChannels,
    hoveredFill,
    keyboardFocus,
    outlineRing,
    sendCdp,
    tokenColor,
} from "../test/telement/computedStyle";
import { COMPOUND_TOKENS, THEMES } from "../test/telement/themes";

const APP_STYLES = [
    filterTabGroupStyles,
    compoundOverrides,
    quickReactionsStyles,
    spotlightDialogStyles,
    accessibleButtonStyles,
    toggleSwitchStyles,
].join("\n");

let stylesheet: HTMLStyleElement;

beforeAll(() => {
    // Each theme's variables and rules apply within its own class, as each theme is a separate stylesheet in the app
    const themed = THEMES.map(
        ([theme, sources]) =>
            `.${theme} { ${toBrowserCss([...sources.slice(1), APP_STYLES].join("\n"), commonStyles, fontSizes, ...sources)} }`,
    ).join("\n");
    stylesheet = document.createElement("style");
    stylesheet.textContent = `
        @layer compound-tokens, compound-web, shared-components, app-web;
        @layer compound-tokens { ${COMPOUND_TOKENS} ${focusRing} }
        @layer compound-web { ${compoundStyles} }
        @layer shared-components {
            ${telementTokens}
            ${moduleCss(filtersStyles, "RoomListPrimaryFilters")}
            ${moduleCss(reactionStyles, "ReactionsRowButton")}
            ${moduleCss(dialogFooterStyles, "DialogFooterView")}
        }
        @layer app-web { ${themed} }
    `;
    document.head.append(stylesheet);
});

afterAll(() => {
    stylesheet.remove();
});

afterEach(() => {
    document.body.innerHTML = "";
});

function render(html: string, theme = "cpd-theme-light"): HTMLElement {
    document.body.innerHTML = `<div class="${theme}">${html}</div>`;
    return document.body.querySelector<HTMLElement>(`.${theme}`)!;
}

function get(selector: string): HTMLElement {
    return document.querySelector<HTMLElement>(selector)!;
}

describe("The light high contrast theme", () => {
    it("rings a focused button as the other themes do", async () => {
        const theme = render(
            `<div class="mx_AccessibleButton" role="button" tabindex="0">Room options</div>`,
            "cpd-theme-light-hc",
        );
        const style = await keyboardFocus(get(".mx_AccessibleButton"));

        expect(outlineRing(style)).toBe("solid 2px 1px");
        expect(style.outlineColor).toBe(tokenColor("--cpd-color-border-focused", theme));
    });

    it("fills only the search dialog's selected option, not the one under the pointer", async () => {
        render(
            `<div class="mx_SpotlightDialog"><div id="mx_SpotlightDialog_content"><div class="mx_SpotlightDialog_results">
                <div class="mx_SpotlightDialog_option" role="option" aria-selected="true">Studio</div>
                <div class="mx_SpotlightDialog_option" role="option" aria-selected="false">General</div>
            </div></div></div>`,
            "cpd-theme-light-hc",
        );
        const [selected, other] = document.querySelectorAll<HTMLElement>(".mx_SpotlightDialog_option");

        expect(await hoveredFill(other)).toBe("rgba(0, 0, 0, 0)");
        expect(getComputedStyle(selected).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    });
});

describe("Forced colors", () => {
    beforeAll(async () => {
        await sendCdp("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }] });
    });

    afterAll(async () => {
        await sendCdp("Emulation.setEmulatedMedia", { features: [] });
    });

    it.each(THEMES.map(([theme]) => theme))(
        "draw icons that are white on an accent, selected or own bubble's fill in the text color in %s, dropping the fill",
        (theme) => {
            const tokens = [
                "--tl-color-on-accent",
                "--tl-color-on-selection",
                "--tl-color-on-bubble-own",
                "--tl-color-on-bubble-own-secondary",
            ];
            const icons = tokens.map((token) => `<svg style="color: var(${token})"></svg>`).join("");
            const checkbox = renderToStaticMarkup(createElement(CheckboxInput, { defaultChecked: true }));
            // As own bubbles fill their buttons with these colors
            const fills = tokens.map((token) => `<button style="background-color: var(${token})"></button>`).join("");
            render(icons + checkbox + fills, theme);
            const glyphs = [...document.querySelectorAll("svg")];

            expect(glyphs).toHaveLength(tokens.length + 1);
            for (const glyph of glyphs) {
                expect(colorChannels(getComputedStyle(glyph).color)).toEqual(colorChannels(tokenColor("CanvasText")));
            }
            for (const fill of document.querySelectorAll("button")) {
                expect(getComputedStyle(fill).backgroundColor).toBe(tokenColor("ButtonFace"));
            }
        },
    );

    it("draw the selected filter chip in the selection colors", () => {
        const filter = (selected: boolean): string =>
            renderToStaticMarkup(
                createElement(ChatFilter, { selected, "role": "option", "aria-selected": selected }, "Unread"),
            );
        render(`
            <fieldset class="mx_FilterTabGroup">
                <label><input type="radio" name="filter" checked><span>All</span></label>
                <label><input type="radio" name="filter"><span>My threads</span></label>
            </fieldset>
            <div class="RoomListPrimaryFilters_list">${filter(true)}${filter(false)}</div>
        `);
        const fills = (selector: string): string[] =>
            [...document.querySelectorAll(selector)].map((chip) => getComputedStyle(chip).backgroundColor);

        for (const [selected, other] of [fills("span"), fills(".RoomListPrimaryFilters_list > *")]) {
            expect(selected).toBe(tokenColor("Highlight"));
            expect(other).not.toBe(selected);
        }
    });

    it("outline the user's own reactions, in the message menu and under the message", () => {
        render(`
            <div class="mx_MessageQuickReactions_reaction" aria-checked="true" data-own></div>
            <div class="mx_MessageQuickReactions_reaction" aria-checked="false"></div>
            <button class="ReactionsRowButton_reactionsRowButton ReactionsRowButton_reactionsRowButtonSelected" data-own></button>
            <button class="ReactionsRowButton_reactionsRowButton"></button>
        `);

        for (const own of document.querySelectorAll("[data-own]")) {
            expect(getComputedStyle(own).outlineStyle).toBe("solid");
            expect(getComputedStyle(own.nextElementSibling!).outlineStyle).toBe("none");
        }
    });

    it("outline a legacy switch's knob, as its place is all that shows whether the switch is on", () => {
        render(`<div class="mx_ToggleSwitch mx_ToggleSwitch_enabled"><div class="mx_ToggleSwitch_ball"></div></div>`);
        const knob = getComputedStyle(get(".mx_ToggleSwitch_ball"));

        expect([knob.borderTopWidth, knob.borderTopStyle]).toEqual(["1px", "solid"]);
        expect(knob.borderTopColor).not.toBe(tokenColor("Canvas"));
    });

    it("outline a dialog's text buttons and underline the others, which nothing else tells from text", () => {
        render(`
            <button class="DialogFooterView_button">Cancel</button>
            ${renderToStaticMarkup(createElement(Button, { kind: "tertiary", className: "underlined" }, "Clear"))}
            <div class="mx_AccessibleButton mx_AccessibleButton_hasKind mx_AccessibleButton_kind_secondary underlined">Skip</div>
            <div class="mx_AccessibleButton mx_AccessibleButton_hasKind mx_AccessibleButton_kind_link underlined">More</div>
        `);

        expect(getComputedStyle(get(".DialogFooterView_button")).outlineStyle).toBe("solid");
        const underlined = [...document.querySelectorAll(".underlined")];
        expect(underlined.map((button) => getComputedStyle(button).textDecorationLine)).toEqual(
            Array(3).fill("underline"),
        );
    });
});
