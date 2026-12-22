/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

/** A playback speed as Telegram writes it, such as "1.25x". */
export function formatPlaybackSpeed(speed: number): string {
    return `${Number(speed.toFixed(2))}x`;
}
