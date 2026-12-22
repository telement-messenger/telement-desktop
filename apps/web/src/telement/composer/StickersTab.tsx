/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React, { type JSX } from "react";
import { type Room } from "matrix-js-sdk/src/matrix";
import { StickerPickerView, useCreateAutoDisposedViewModel } from "@element-hq/web-shared-components";

import { StickerPickerViewModel } from "../../viewmodels/telement/stickers/StickerPickerViewModel";
import { useComposerTarget } from "./useComposerTarget";

export interface StickersTabProps {
    /** The room the composer writes in. */
    room: Room;
    /** The thread the composer writes in, if any. */
    threadId?: string | null;
    /** Closes the drawer. */
    onFinished: () => void;
}

/**
 * The composer drawer's Stickers tab, which sends stickers where the composer would send a message: in its thread, as a
 * reply to the message it replies to.
 */
export function StickersTab(props: Readonly<StickersTabProps>): JSX.Element {
    const target = useComposerTarget(props);
    const vm = useCreateAutoDisposedViewModel(() => new StickerPickerViewModel(target));
    return <StickerPickerView vm={vm} />;
}
