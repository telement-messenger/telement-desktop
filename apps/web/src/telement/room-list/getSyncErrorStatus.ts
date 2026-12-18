/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { ConnectionError } from "matrix-js-sdk/src/matrix";
import { type RoomListSyncStatus } from "@element-hq/web-shared-components";

/**
 * What the splash screen says while the first sync fails, in the room list header's words: "Waiting for network…"
 * while the browser is offline or the server can't be reached, otherwise "Updating…".
 * @param error - why the last sync, or the check that the server is reachable, failed
 */
export function getSyncErrorStatus(error: Error): RoomListSyncStatus {
    return navigator.onLine === false || error instanceof ConnectionError ? "waiting_for_network" : "updating";
}
