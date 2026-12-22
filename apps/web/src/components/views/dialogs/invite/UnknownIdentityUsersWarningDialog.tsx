/*
 Copyright 2026 Element Creations Ltd.

 SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
 Please see LICENSE files in the repository root for full details.
 */

import React, { type JSX, useCallback } from "react";
import { UserAddSolidIcon } from "@vector-im/compound-design-tokens/assets/web/icons";
import { PageHeader } from "@vector-im/compound-web";

import { InviteKind } from "../InviteDialogTypes.ts";
import { type Member } from "../../../../utils/direct-messages.ts";
import BaseDialog from "../BaseDialog.tsx";
import DialogButtons from "../../elements/DialogButtons";
import { DMRoomTile } from "./DMRoomTile.tsx";
import { _t } from "../../../../languageHandler";

interface Props {
    /** Callback that will be called when the 'Continue' or 'Invite' button is clicked. */
    onContinue: () => void;

    /** Callback that will be called when the 'Cancel' button is clicked. Unused unless {@link kind} is {@link InviteKind.Dm}. */
    onCancel: () => void;

    /** Callback that will be called when the 'Remove' button is clicked. Unused unless {@link kind} is {@link InviteKind.Invite}. */
    onRemove: () => void;

    /** The type of invite dialog: whether we are starting a new DM, or inviting users to an existing room */
    kind: InviteKind.Dm | InviteKind.Invite;

    /** The users whose identities we don't know */
    users: Member[];
}

/**
 * Part of the invite dialog: a screen that appears if there are any users whose cryptographic identity we don't know,
 * to confirm that they are the right users.
 *
 * Figma: https://www.figma.com/design/chAcaQAluTuRg6BsG4Npc0/-3163--Inviting-Unknown-People?node-id=150-17719&t=ISAikbnj97LM4NwT-0
 */
const UnknownIdentityUsersWarningDialog: React.FC<Props> = (props) => {
    const userListItem = useCallback((u: Member) => <DMRoomTile member={u} key={u.userId} />, []);

    let title: string;
    let headerText: string;
    let buttons: JSX.Element;

    switch (props.kind) {
        case InviteKind.Invite:
            title = _t("invite|confirm_unknown_users|invite_title");
            headerText = _t("invite|confirm_unknown_users|invite_subtitle");
            buttons = (
                <DialogButtons
                    cancelButton={_t("action|remove")}
                    onCancel={props.onRemove}
                    primaryButton={_t("action|invite")}
                    onPrimaryButtonClick={props.onContinue}
                />
            );
            break;

        case InviteKind.Dm:
            title =
                props.users.length == 1
                    ? _t("invite|confirm_unknown_users|start_chat_title_one_user")
                    : _t("invite|confirm_unknown_users|start_chat_title_multiple_users");

            headerText =
                props.users.length == 1
                    ? _t("invite|confirm_unknown_users|start_chat_subtitle_one_user")
                    : _t("invite|confirm_unknown_users|start_chat_subtitle_multiple_users");

            buttons = (
                <DialogButtons
                    onCancel={props.onCancel}
                    primaryButton={_t("action|continue")}
                    onPrimaryButtonClick={props.onContinue}
                />
            );
            break;
    }

    return (
        <BaseDialog onFinished={props.onCancel} className="mx_UnknownIdentityUsersWarningDialog">
            <div className="mx_UnknownIdentityUsersWarningDialog_headerContainer">
                <PageHeader Icon={UserAddSolidIcon} heading={title} size="md">
                    <p>{headerText}</p>
                </PageHeader>
            </div>

            <ul className="mx_UnknownIdentityUsersWarningDialog_userList" data-testid="userlist">
                {props.users.map(userListItem)}
            </ul>

            {buttons}
        </BaseDialog>
    );
};

export default UnknownIdentityUsersWarningDialog;
