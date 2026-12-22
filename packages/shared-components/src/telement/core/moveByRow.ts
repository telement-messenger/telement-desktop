/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import type { KeyboardEvent } from "react";

import type { IState as RovingState } from "../../core/roving";

/**
 * Moves the focus a row up or down with the arrow keys, in a grid whose items make no row elements: for the `onKeyDown`
 * of its `RovingTabIndexProvider`, which moves it sideways.
 */
export function moveByRow(event: KeyboardEvent, { nodes, activeNode }: RovingState, columns: number): void {
    const step = { ArrowUp: -columns, ArrowDown: columns }[event.key];
    if (!step || !activeNode || event.defaultPrevented) return;
    const next = nodes[nodes.indexOf(activeNode) + step];
    if (!next) return;
    event.preventDefault();
    next.focus();
}
