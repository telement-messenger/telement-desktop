/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { type MatrixClient } from "matrix-js-sdk/src/matrix";

import { useMatrixClientContext } from "../../contexts/MatrixClientContext";
import { useScopedRoomContext } from "../../contexts/ScopedRoomContext";
import { type TimelineRenderingType } from "../../contexts/RoomContext";
import type { StickersTabProps } from "./StickersTab";

/** Where the composer would send a message, which the drawer's tabs send to as well. */
export interface ComposerTarget extends StickersTabProps {
    client: MatrixClient;
    /** Where the composer is, whose reply preview goes once something is sent. */
    timelineRenderingType: TimelineRenderingType;
}

/**
 * Where the composer that a tab of the drawer belongs to would send a message.
 */
export function useComposerTarget(props: StickersTabProps): ComposerTarget {
    const client = useMatrixClientContext();
    const { timelineRenderingType } = useScopedRoomContext("timelineRenderingType");
    return { ...props, client, timelineRenderingType };
}
