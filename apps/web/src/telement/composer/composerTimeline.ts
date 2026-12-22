/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

/** The timeline above a composer: the room's, a thread's, or that of the chat beside a call. */
const TIMELINE = ":scope > :is(.mx_RoomView_timeline, .mx_ThreadView_timelinePanelWrapper, .mx_TimelineCard_timeline)";

/**
 * Finds the timeline above the composer holding `element`, if there is one.
 */
export function findComposerTimeline(element: Element): HTMLElement | null {
    return element.closest(".mx_MessageComposer")?.parentElement?.querySelector<HTMLElement>(TIMELINE) ?? null;
}
