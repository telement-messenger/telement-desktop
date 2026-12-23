/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { app, dialog } from "electron";
import fs from "node:fs";
import path from "node:path";

import { _t } from "../language-helper.js";
import type Store from "../store.js";

/** In the path of the hidden read-only copy from which macOS runs a downloaded app until it is moved in Finder. */
const TRANSLOCATED = "/AppTranslocation/";

/** Whether the app runs from where it can't update itself, or from Downloads, where it gets deleted by mistake. */
function isMisplaced(): boolean {
    if (process.platform !== "darwin" || !app.isPackaged || app.isInApplicationsFolder()) return false;
    const executable = app.getPath("exe");
    return executable.includes(TRANSLOCATED) || executable.startsWith(app.getPath("downloads") + path.sep);
}

/**
 * Offers to move a downloaded Mac app to the Applications folder, on every start until it is moved or the user asks not
 * to be asked again. Returns whether it was moved: the app then quits and starts again from there.
 */
export async function offerMoveToApplications(store: Store, brand: string): Promise<boolean> {
    if (!isMisplaced() || store.get("skipMoveToApplications")) return false;

    const isReplacing = fs.existsSync(path.join("/Applications", `${app.getName()}.app`));
    const { response, checkboxChecked } = await dialog.showMessageBox({
        type: "question",
        message: _t("telement|move_to_applications|message", { brand }),
        detail: [
            _t("telement|move_to_applications|detail", { brand }),
            ...(isReplacing ? [_t("telement|move_to_applications|detail_replace")] : []),
        ].join(" "),
        buttons: [_t("telement|move_to_applications|move"), _t("telement|move_to_applications|not_now")],
        defaultId: 0,
        cancelId: 1,
        checkboxLabel: _t("telement|move_to_applications|dont_ask"),
    });
    if (response !== 0) {
        if (checkboxChecked) store.set("skipMoveToApplications", true);
        return false;
    }

    try {
        return app.moveToApplicationsFolder();
    } catch (error) {
        console.error("Couldn't move the app to the Applications folder", error);
        await dialog.showMessageBox({
            type: "error",
            message: _t("telement|move_to_applications|failed", { brand }),
            detail: _t("telement|move_to_applications|failed_detail", { brand }),
            buttons: [_t("action|close")],
        });
        return false;
    }
}
