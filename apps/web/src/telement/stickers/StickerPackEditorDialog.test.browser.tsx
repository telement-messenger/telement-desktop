/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import React from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider } from "@vector-im/compound-web";
import compoundBase from "@vector-im/compound-design-tokens/assets/web/css/cpd-common-base.css?raw";
import compoundSemantic from "@vector-im/compound-design-tokens/assets/web/css/cpd-common-semantic.css?raw";
import compoundLightTheme from "@vector-im/compound-design-tokens/assets/web/css/cpd-theme-light-base.css?raw";
import compoundLightSemantic from "@vector-im/compound-design-tokens/assets/web/css/cpd-theme-light-semantic.css?raw";
import compoundStyles from "@vector-im/compound-web/dist/style.css?raw";
import sharedComponentsStyles from "@element-hq/web-shared-components/dist/element-web-shared-components.css?raw";
import {
    MockViewModel,
    registerTranslations,
    type StickerPackEditorViewSnapshot,
} from "@element-hq/web-shared-components";

// The package doesn't export its token stylesheet or its strings on their own
// eslint-disable-next-line no-restricted-imports
import telementTokens from "../../../../../packages/shared-components/src/telement/tokens.css?raw";
// eslint-disable-next-line no-restricted-imports
import sharedStrings from "../../../../../packages/shared-components/src/i18n/strings/en_EN.json";
import commonStyles from "../../../res/css/_common.pcss?raw";
import fontSizes from "../../../res/css/_font-sizes.pcss?raw";
import lightTheme from "../../../res/themes/light/css/_light.pcss?raw";
import { toBrowserCss } from "../../test/telement/browserCss";
import type { StickerPackEditorViewModel } from "../../viewmodels/telement/stickers/StickerPackEditorViewModel";
import { StickerPackEditorDialog } from "./StickerPackEditorDialog";

let stylesheet: HTMLStyleElement;
let root: Root | undefined;

/** The editor of a pack of `count` stickers, in the boxes Modal puts its dialogs in. */
function renderEditor(count: number): { dialog: HTMLElement; close: () => void } {
    const snapshot: StickerPackEditorViewSnapshot = {
        name: "Daily moods",
        hasOwnIcon: false,
        iconBusy: false,
        stickers: Array.from({ length: count }, (_, index) => ({
            id: `sticker-${index}`,
            src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E",
            label: `Sticker ${index}`,
            emoji: ["😀"],
            status: "ready",
        })),
        maxEmoji: 20,
        recentEmoji: [],
        canAdd: true,
        note: { text: `${count} of 120 stickers.`, kind: "default" },
        canDelete: true,
        canSave: true,
        busy: false,
        animation: "still",
    };
    const close = vi.fn<() => void>();
    const vm = Object.assign(new MockViewModel(snapshot), {
        selectSticker: vi.fn<() => void>(),
        close,
    }) as unknown as StickerPackEditorViewModel;
    const container = document.createElement("div");
    container.className = "cpd-theme-light";
    document.body.append(container);
    root = createRoot(container);
    flushSync(() =>
        root!.render(
            <TooltipProvider>
                <div className="mx_Dialog_wrapper">
                    <div className="mx_Dialog_border">
                        <div className="mx_Dialog">
                            <StickerPackEditorDialog vm={vm} title="Edit pack" onFinished={vi.fn<() => void>()} />
                        </div>
                    </div>
                </div>
            </TooltipProvider>,
        ),
    );
    return { dialog: container.querySelector<HTMLElement>(".mx_Dialog")!, close };
}

const button = (name: string): HTMLElement =>
    [...document.querySelectorAll<HTMLElement>("button")].find((element) =>
        [element.getAttribute("aria-label"), element.textContent].includes(name),
    )!;

describe("StickerPackEditorDialog", () => {
    beforeAll(() => {
        registerTranslations("en", sharedStrings);
        stylesheet = document.createElement("style");
        stylesheet.textContent = `
            @layer compound-tokens, compound-web, shared-components, app-web;
            @layer compound-tokens { ${compoundBase} ${compoundSemantic} ${compoundLightTheme} ${compoundLightSemantic} }
            @layer compound-web { ${compoundStyles} }
            @layer shared-components { ${telementTokens} }
            ${sharedComponentsStyles}
            @layer app-web { ${toBrowserCss(commonStyles, fontSizes, lightTheme)} }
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

    it("keeps Done on the bottom edge while a full pack scrolls", () => {
        const { dialog } = renderEditor(120);
        expect(dialog.scrollHeight).toBeGreaterThan(dialog.clientHeight);

        for (const scrollTop of [0, dialog.scrollHeight]) {
            dialog.scrollTop = scrollTop;
            // The label's line on the dialog's 24px edge, its button reaching 12px further
            const distance = dialog.getBoundingClientRect().bottom - button("Done").getBoundingClientRect().bottom;
            expect(Math.abs(distance - 12)).toBeLessThan(1);
        }
    });

    it("leaves the focus in a sticker's menu opened from the keyboard, and has it back once the menu closes", async () => {
        const { close } = renderEditor(7);
        const sticker = button("Sticker 1");
        await expect.poll(() => document.activeElement?.closest("[role=dialog]")).toBeTruthy();
        sticker.focus();
        const focusMoved = vi.fn<() => void>();
        document.addEventListener("focusin", focusMoved);

        await userEvent.keyboard("{Shift>}{F10}{/Shift}");
        // Not every platform's browser opens a menu on these keys
        sticker.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true }));
        await expect.poll(() => document.activeElement?.textContent).toBe("Move left");
        await new Promise((resolve) => setTimeout(resolve, 100));
        document.removeEventListener("focusin", focusMoved);

        // On the menu, then on its first item, rather than back and forth with the dialog forever
        expect(focusMoved.mock.calls.length).toBeLessThan(5);
        expect(document.activeElement?.textContent).toBe("Move left");
        await userEvent.keyboard("{Escape}");
        await expect.poll(() => document.activeElement).toBe(sticker);
        expect(close).not.toHaveBeenCalled();
    });
});
