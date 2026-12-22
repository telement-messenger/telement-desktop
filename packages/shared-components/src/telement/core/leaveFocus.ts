/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

/**
 * Takes the focus out of `element` as a click beside it would: to what can take it around the element, such as the
 * message, picker or dialog it is in, or to nothing. No focus ring, as the user didn't move the focus there.
 */
export function leaveFocus(element: HTMLElement): void {
    const focused = document.activeElement;
    if (!(focused instanceof HTMLElement) || !element.contains(focused)) return;
    const holder = element.parentElement?.closest<HTMLElement>("[tabindex]");
    if (holder) holder.focus({ preventScroll: true, focusVisible: false });
    else focused.blur();
}

/**
 * A ref for a control that goes away once it is used, such as a button that dismisses its notice, so that the focus it
 * holds then goes to what is around it rather than to the page's body, where keys no longer reach the picker or room.
 */
export function leaveFocusOnRemoval(element: HTMLElement | null): (() => void) | undefined {
    // React runs a ref's cleanup before it takes the element out of the page
    return element ? () => leaveFocus(element) : undefined;
}
