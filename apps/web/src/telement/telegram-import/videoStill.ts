/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { loadFirstFrame } from "../media/loadFirstFrame";

/** How long a video may take to show its first frame before it is given up. */
const STILL_TIMEOUT_MS = 5_000;

/**
 * The first frame of a video, such as a saved GIF's MP4 that came without a preview image, as an image at most `side`
 * pixels on its longer side. Null when it can't be shown in time.
 */
export async function videoStill(video: Blob, side: number): Promise<Blob | null> {
    try {
        const { still } = await loadFirstFrame(video, side, STILL_TIMEOUT_MS);
        return await new Promise<Blob | null>((resolve) => still.toBlob(resolve, "image/webp", 0.9));
    } catch {
        return null;
    }
}
