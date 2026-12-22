/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React, { type JSX } from "react";
import { CloseIcon, DownloadIcon } from "@vector-im/compound-design-tokens/assets/web/icons";

import { _t } from "../../../core/i18n/i18n";
import { type ViewModel } from "../../../core/viewmodel/ViewModel";
import { useViewModel } from "../../../core/viewmodel/useViewModel";
import { ProgressDisc } from "./ProgressDisc";

/** What {@link MediaDownloadProgressView} shows. */
export interface MediaDownloadProgressViewSnapshot {
    /** Whether the file is downloading, or the user cancelled its download. */
    state: "downloading" | "cancelled";
    /** How much of the file has arrived, from 0 to 1, when its size is known. Without it the ring spins. */
    progress?: number;
}

/** What {@link MediaDownloadProgressView} can do. */
export interface MediaDownloadProgressViewActions {
    /** Stops the download. */
    cancel: () => void;
    /** Starts the download again after it was cancelled. */
    restart: () => void;
}

/** The view model of {@link MediaDownloadProgressView}. */
export type MediaDownloadProgressViewModel = ViewModel<
    MediaDownloadProgressViewSnapshot,
    MediaDownloadProgressViewActions
>;

/** Props for {@link MediaDownloadProgressView}. */
export interface MediaDownloadProgressViewProps {
    /** The view model. */
    vm: MediaDownloadProgressViewModel;
    /**
     * `large`: a 48px dark disc over a picture's placeholder. `small`: in place of a player's 32px play button, in
     * its colors.
     */
    size?: "large" | "small";
}

/**
 * Telegram's download ring: while a file downloads, a ring that fills as it arrives, or spins while its size is
 * unknown, around a × that cancels the download. Once cancelled, a download arrow starts it again.
 */
export function MediaDownloadProgressView({ vm, size }: Readonly<MediaDownloadProgressViewProps>): JSX.Element {
    const { state, progress } = useViewModel(vm);
    const downloading = state === "downloading";

    return (
        <ProgressDisc
            size={size}
            label={downloading ? _t("telement|media|cancel_download") : _t("action|download")}
            icon={downloading ? <CloseIcon aria-hidden /> : <DownloadIcon aria-hidden />}
            ring={downloading ? { label: _t("timeline|download_action_downloading"), value: progress } : undefined}
            onClick={downloading ? vm.cancel : vm.restart}
        />
    );
}
