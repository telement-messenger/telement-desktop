/*
Copyright 2025 New Vector Ltd.

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE files in the repository root for full details.
*/

import { type IContent, type MatrixClient, type Room } from "matrix-js-sdk/src/matrix";
import { type AccountDataEvents } from "matrix-js-sdk/src/types";

import {
    MEDIA_PREVIEW_ACCOUNT_DATA_TYPE,
    MEDIA_PREVIEW_ACCOUNT_DATA_TYPES,
    type MEDIA_PREVIEW_STABLE_ACCOUNT_DATA_TYPE,
    type MediaPreviewConfig,
    MediaPreviewValue,
} from "../../@types/media_preview.ts";
import { type SettingLevel } from "../SettingLevel.ts";
import MatrixClientBackedController from "./MatrixClientBackedController.ts";

declare module "matrix-js-sdk/src/types" {
    interface RoomAccountDataEvents {
        [MEDIA_PREVIEW_ACCOUNT_DATA_TYPE]: MediaPreviewConfig;
        [MEDIA_PREVIEW_STABLE_ACCOUNT_DATA_TYPE]: MediaPreviewConfig;
    }
}

/**
 * Handles media preview settings provided by MSC4278.
 * This uses both account-level and room-level account data.
 */
export default class MediaPreviewConfigController extends MatrixClientBackedController {
    public static readonly default: AccountDataEvents[typeof MEDIA_PREVIEW_ACCOUNT_DATA_TYPE] = {
        media_previews: MediaPreviewValue.On,
        invite_avatars: MediaPreviewValue.On,
    };

    private static getValidSettingData(content: IContent): Partial<MediaPreviewConfig> {
        const mediaPreviews: MediaPreviewConfig["media_previews"] = content.media_previews;
        const inviteAvatars: MediaPreviewConfig["invite_avatars"] = content.invite_avatars;
        const validMediaPreviews = Object.values(MediaPreviewValue);
        const validInviteAvatars = [MediaPreviewValue.Off, MediaPreviewValue.On];
        return {
            invite_avatars: validInviteAvatars.includes(inviteAvatars!) ? inviteAvatars : undefined,
            media_previews: validMediaPreviews.includes(mediaPreviews!) ? mediaPreviews : undefined,
        };
    }

    public constructor() {
        super();
    }

    /**
     * Telement: the config in the account data of the account or of a room: the stable one, else the unstable. An empty
     * one counts as absent, as `{}` is how account data is deleted.
     */
    private static getContent(source: MatrixClient | Room | null | undefined): MediaPreviewConfig {
        for (const type of MEDIA_PREVIEW_ACCOUNT_DATA_TYPES) {
            const content = source?.getAccountData(type)?.getContent<MediaPreviewConfig>();
            if (content && Object.keys(content).length > 0) return content;
        }
        return {};
    }

    /** Telement: the choice of media that a room has of its own, if any, rather than following the account. */
    public static getRoomChoice(room: Room | null | undefined): MediaPreviewValue | undefined {
        return this.getValidSettingData(this.getContent(room)).media_previews;
    }

    private getValue = (roomId?: string): MediaPreviewConfig => {
        const source = roomId ? this.client?.getRoom(roomId) : this.client;
        const calculatedConfig = MediaPreviewConfigController.getValidSettingData(
            MediaPreviewConfigController.getContent(source),
        );

        // Save an account data fetch if we have all the values.
        if (calculatedConfig.invite_avatars && calculatedConfig.media_previews) {
            return calculatedConfig;
        }

        // We're missing some keys.
        if (roomId) {
            const globalConfig = this.getValue();
            return {
                invite_avatars:
                    calculatedConfig.invite_avatars ??
                    globalConfig.invite_avatars ??
                    MediaPreviewConfigController.default.invite_avatars,
                media_previews:
                    calculatedConfig.media_previews ??
                    globalConfig.media_previews ??
                    MediaPreviewConfigController.default.media_previews,
            };
        }
        return {
            invite_avatars: calculatedConfig.invite_avatars ?? MediaPreviewConfigController.default.invite_avatars,
            media_previews: calculatedConfig.media_previews ?? MediaPreviewConfigController.default.media_previews,
        };
    };

    public getValueOverride(_level: SettingLevel, roomId: string | null): MediaPreviewConfig {
        return this.getValue(roomId ?? undefined);
    }

    public get settingDisabled(): false {
        // No homeserver support is required for this MSC.
        return false;
    }

    public async beforeChange(
        _level: SettingLevel,
        roomId: string | null,
        newValue: MediaPreviewConfig,
    ): Promise<boolean> {
        if (!this.client) {
            return false;
        }
        // Telement: Element reads only the unstable type; a stable copy, which is read first, is kept the same
        const source = roomId ? this.client.getRoom(roomId) : this.client;
        const types = MEDIA_PREVIEW_ACCOUNT_DATA_TYPES.filter(
            (type) => type === MEDIA_PREVIEW_ACCOUNT_DATA_TYPE || source?.getAccountData(type),
        );
        for (const type of types) {
            if (roomId) await this.client.setRoomAccountData(roomId, type, newValue);
            else await this.client.setAccountData(type, newValue);
        }
        return true;
    }
}
