/*
 * Copyright 2025 New Vector Ltd.
 *
 * SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
 * Please see LICENSE files in the repository root for full details.
 */

import React, { useEffect, type JSX, useContext } from "react";
import { RoomListSearchView, useCreateAutoDisposedViewModel } from "@element-hq/web-shared-components";

import { RoomListSearchViewModel } from "../../../../viewmodels/room-list/RoomListSearchViewModel";
import {
    CHAT_LIST_SEARCH_RESULTS_ID,
    type ChatListSearchViewModel,
} from "../../../../viewmodels/telement/room-list/ChatListSearchViewModel";
import { SDKContext } from "../../../../contexts/SDKContext.ts";

type RoomListSearchProps = {
    /**
     * Current active space
     * The explore button is only displayed in the Home meta space
     */
    activeSpace: string;
    /**
     * Telement: the search the field drives, which the panel shows in place of the chat list while it is open.
     */
    search: ChatListSearchViewModel;
};

/**
 * A search component to be displayed at the top of the room list
 * The `Explore` button is displayed only in the Home meta space and when UIComponent.ExploreRooms is enabled.
 */
export function RoomListSearch({ activeSpace, search }: RoomListSearchProps): JSX.Element {
    const sdkContext = useContext(SDKContext);
    const vm = useCreateAutoDisposedViewModel(
        () => new RoomListSearchViewModel({ activeSpace, legacyCallHandler: sdkContext.legacyCallHandler }),
    );
    useEffect(() => {
        vm.setActiveSpace(activeSpace);
    }, [activeSpace, vm]);

    return <RoomListSearchView vm={vm} search={search} resultsId={CHAT_LIST_SEARCH_RESULTS_ID} />;
}
