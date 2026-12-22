/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { _t } from "../../languageHandler";
import { DownloadError } from "../../utils/DecryptFile";

/** Says why an encrypted video can't be shown: it couldn't be downloaded, or else decrypted. */
export function videoErrorLabel(error: unknown): string {
    return error instanceof DownloadError
        ? _t("telement|media|video_download_failed")
        : _t("timeline|m.video|error_decrypting");
}
