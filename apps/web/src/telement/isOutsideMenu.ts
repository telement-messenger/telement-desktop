/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

/**
 * Whether a focus lock (its `whiteList`) manages an element: not inside a Compound menu opened from what it holds, such
 * as a sticker's, which manages the focus itself. Otherwise the lock and a menu opened from the keyboard pull the focus
 * back and forth forever, freezing the app.
 */
export function isOutsideMenu(element: HTMLElement): boolean {
    return !element.closest("[data-radix-menu-content]");
}
