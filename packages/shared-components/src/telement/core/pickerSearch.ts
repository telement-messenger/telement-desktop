/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { type KeyboardEvent, useCallback, useLayoutEffect, useRef } from "react";

/**
 * Types a key pressed outside a picker's search field into it when it belongs there: a character typed without Ctrl or Meta
 * (Alt types some, such as ą on a Mac), a dead key, or Backspace while there is a query to shorten. The field takes the
 * focus before the key's default action, so the browser types the key into it, and nothing around the picker takes the
 * key, such as the room, which types into its composer. Space is left to the focused tab or item, which it activates.
 *
 * @returns Whether the field took the key.
 */
export function typeIntoSearch(event: KeyboardEvent, search: HTMLInputElement | null | undefined): boolean {
    if (!search || event.target === search) return false;
    if (event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return false;
    const typed =
        event.key === "Backspace"
            ? search.value !== ""
            : event.key === "Dead" || ([...event.key].length === 1 && event.key.trim() !== "");
    if (!typed) return false;
    search.focus();
    search.setSelectionRange(search.value.length, search.value.length);
    event.stopPropagation();
    return true;
}

/**
 * The search field's `releaseFocus` for a picker: cleared with the pointer, the field hands the focus to `focusTarget`,
 * where the picker's keys still work, once the emptied query has rendered, as that may enable the target.
 *
 * @param query - The picker's query.
 * @param focusTarget - Focuses what takes the focus, such as the picker's tabs; a stable callback.
 */
export function useReleaseSearchFocus(query: string, focusTarget: () => void): () => void {
    const leavingSearch = useRef(false);
    const releaseSearchFocus = useCallback((): void => {
        if (query === "") focusTarget();
        else leavingSearch.current = true;
    }, [query, focusTarget]);
    useLayoutEffect(() => {
        if (leavingSearch.current) focusTarget();
        leavingSearch.current = false;
    }, [query, focusTarget]);
    return releaseSearchFocus;
}
