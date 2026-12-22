/*
Copyright 2025 New Vector Ltd.

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE files in the repository root for full details.
*/

import React, { type ChangeEventHandler, useCallback } from "react";
import { Field, InlineField, Label, RadioInput, Root, SettingsToggleInput } from "@vector-im/compound-web";

import { MediaPreviewValue } from "../../../../../@types/media_preview";
import { _t } from "../../../../../languageHandler";
import { useSettingValue } from "../../../../../hooks/useSettings";
import { MatrixClientPeg } from "../../../../../MatrixClientPeg";
import MediaPreviewConfigController from "../../../../../settings/controllers/MediaPreviewConfigController";
import SettingsStore from "../../../../../settings/SettingsStore";
import { SettingLevel } from "../../../../../settings/SettingLevel";
import { SettingsSubsection } from "../../shared/SettingsSubsection";

/**
 * Telement: the "Hide avatars of room and inviter" toggle on its own, so that it stays in "Moderation and safety" while
 * the choices of media to show are a group of their own ({@link MediaPreviewAccountSettings}), as Telegram groups each
 * list of choices.
 */
export const InviteAvatarsAccountSetting: React.FC = () => {
    const currentMediaPreview = useSettingValue("mediaPreviewConfig");

    const avatarOnChange = useCallback<ChangeEventHandler<HTMLInputElement>>(
        (evt) => {
            void SettingsStore.setValue("mediaPreviewConfig", null, SettingLevel.ACCOUNT, {
                ...currentMediaPreview,
                // Switch is inverted. "Hide avatars..."
                invite_avatars: evt.target.checked ? MediaPreviewValue.Off : MediaPreviewValue.On,
            });
        },
        [currentMediaPreview],
    );

    return (
        <Root className="mx_MediaPreviewAccountSetting_Form">
            <SettingsToggleInput
                name="hide_avatars"
                label={_t("settings|media_preview|hide_avatars")}
                checked={currentMediaPreview.invite_avatars === MediaPreviewValue.Off}
                onChange={avatarOnChange}
            />
        </Root>
    );
};

function choiceLabel(value: MediaPreviewValue): string {
    switch (value) {
        case MediaPreviewValue.Off:
            return _t("settings|media_preview|hide_media");
        case MediaPreviewValue.Private:
            return _t("settings|media_preview|show_in_private");
        case MediaPreviewValue.On:
            return _t("settings|media_preview|show_media");
    }
}

/**
 * The choices of media to show in the timeline, for the account, or for one room, which can follow the account's.
 * Telement: they are a group of their own, labelled above their card, so the group's label ("Show media in timeline")
 * and help are its subsection's heading and description.
 */
export const MediaPreviewAccountSettings: React.FC<{ roomId?: string }> = ({ roomId }) => {
    const accountMediaPreview = useSettingValue("mediaPreviewConfig");
    // Watches the room's account data, which tells the room's own choice from the account's
    useSettingValue("mediaPreviewConfig", roomId);
    const current = roomId
        ? MediaPreviewConfigController.getRoomChoice(MatrixClientPeg.safeGet().getRoom(roomId))
        : accountMediaPreview.media_previews;

    const choose = (choice?: MediaPreviewValue): void => {
        if (roomId) {
            void SettingsStore.setValue(
                "mediaPreviewConfig",
                roomId,
                SettingLevel.ROOM_ACCOUNT,
                choice ? { media_previews: choice } : {},
            );
        } else {
            void SettingsStore.setValue("mediaPreviewConfig", null, SettingLevel.ACCOUNT, {
                ...accountMediaPreview,
                media_previews: choice,
            });
        }
    };

    const choices: Array<{ id: string; label: string; value?: MediaPreviewValue }> = [
        { id: "off", label: choiceLabel(MediaPreviewValue.Off), value: MediaPreviewValue.Off },
        { id: "on", label: choiceLabel(MediaPreviewValue.On), value: MediaPreviewValue.On },
    ];
    if (roomId) {
        const account = choiceLabel(accountMediaPreview.media_previews ?? MediaPreviewValue.On);
        choices.unshift({
            id: "account",
            label: _t("telement|room_settings|media_same_as_account", { choice: account }),
        });
    } else {
        choices.splice(1, 0, {
            id: "private",
            label: choiceLabel(MediaPreviewValue.Private),
            value: MediaPreviewValue.Private,
        });
    }

    return (
        <SettingsSubsection
            heading={_t("settings|media_preview|media_preview_label")}
            description={_t("settings|media_preview|media_preview_description")}
            legacy={false}
        >
            <Root className="mx_MediaPreviewAccountSetting_Form">
                {/* Explict label here because htmlFor is not supported for linking to radiogroups */}
                <Field
                    id="mx_media_previews"
                    role="radiogroup"
                    name="media_previews"
                    aria-label={_t("settings|media_preview|media_preview_label")}
                >
                    {choices.map(({ id, label, value }) => (
                        <InlineField
                            key={id}
                            name={`media_preview_${id}`}
                            className="mx_MediaPreviewAccountSetting_Radio"
                            control={
                                <RadioInput
                                    id={`mx_media_previews_${id}`}
                                    name="media_previews"
                                    checked={current === value}
                                    onChange={(event) => event.target.checked && choose(value)}
                                />
                            }
                        >
                            <Label htmlFor={`mx_media_previews_${id}`}>{label}</Label>
                        </InlineField>
                    ))}
                </Field>
            </Root>
        </SettingsSubsection>
    );
};
