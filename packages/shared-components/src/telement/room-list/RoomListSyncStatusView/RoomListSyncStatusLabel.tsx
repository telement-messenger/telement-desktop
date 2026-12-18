/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React, { type JSX } from "react";

import { useI18n } from "../../../core/i18n/i18nContext";
import { type RoomListSyncStatusViewProps } from "./RoomListSyncStatusView";

/**
 * The words for a {@link RoomListSyncStatus}, "Updating…" or "Waiting for network…", as the room list's header says
 * them. The splash screen shown before the first sync says them too.
 *
 * @example
 * ```tsx
 * <RoomListSyncStatusLabel status="waiting_for_network" />
 * ```
 */
export function RoomListSyncStatusLabel({ status }: Readonly<RoomListSyncStatusViewProps>): JSX.Element {
    const { translate: _t } = useI18n();
    return (
        <>
            {status === "updating"
                ? _t("telement|room_list|sync_status|updating")
                : _t("telement|room_list|sync_status|waiting_for_network")}
        </>
    );
}
