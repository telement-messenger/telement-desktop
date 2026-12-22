/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { useCallback, useEffect, useRef } from "react";

/**
 * Follows which section of a picker's virtual list is at the top of its scroll area, by its rows' `data-section`.
 *
 * @param scrollElement - The scroll area, once mounted.
 * @param onTopSection - Told the section after every scroll and new range, and whenever this callback changes.
 * @returns Virtuoso's `rangeChanged` handler.
 */
export function useTopSection(
    scrollElement: HTMLElement | null,
    onTopSection: (section: string | undefined) => void,
): () => void {
    const update = useCallback((): void => {
        if (!scrollElement) return;
        const visibleTop = scrollElement.getBoundingClientRect().top;
        const topRow = Array.from(scrollElement.querySelectorAll<HTMLElement>("[data-section]")).find(
            (row) => row.getBoundingClientRect().bottom > visibleTop,
        );
        onTopSection(topRow?.dataset.section);
    }, [scrollElement, onTopSection]);

    // Virtuoso renders new rows after it reports a new range or gets new items, so look at them in the next frame
    const pendingUpdate = useRef(0);
    const scheduleUpdate = useCallback((): void => {
        cancelAnimationFrame(pendingUpdate.current);
        pendingUpdate.current = requestAnimationFrame(update);
    }, [update]);

    // Rows can scroll out of view without changing Virtuoso's range, so follow scrolling too
    useEffect(() => {
        scheduleUpdate();
        scrollElement?.addEventListener("scroll", update, { passive: true });
        return () => {
            cancelAnimationFrame(pendingUpdate.current);
            scrollElement?.removeEventListener("scroll", update);
        };
    }, [scrollElement, scheduleUpdate, update]);

    return scheduleUpdate;
}
