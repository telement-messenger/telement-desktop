/*
Copyright 2025 New Vector Ltd.

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi, type MockedObject } from "vitest";
import { render } from "test-utils-rtl";
import { getMockClientWithEventEmitter, mockClientMethodsServer, mockClientMethodsUser } from "test-utils";
import userEvent from "@testing-library/user-event";
import { type MatrixClient, MatrixEvent, type Room } from "matrix-js-sdk/src/matrix";

import { InviteAvatarsAccountSetting, MediaPreviewAccountSettings } from "./MediaPreviewAccountSettings";
import MatrixClientBackedController from "../../../../../settings/controllers/MatrixClientBackedController";
import MatrixClientBackedSettingsHandler from "../../../../../settings/handlers/MatrixClientBackedSettingsHandler";
import {
    MEDIA_PREVIEW_ACCOUNT_DATA_TYPE,
    type MediaPreviewConfig,
    MediaPreviewValue,
} from "../../../../../@types/media_preview";
import MediaPreviewConfigController from "../../../../../settings/controllers/MediaPreviewConfigController";

describe("MediaPreviewAccountSettings", () => {
    let client: MockedObject<MatrixClient>;
    beforeEach(() => {
        client = getMockClientWithEventEmitter({
            ...mockClientMethodsServer(),
            ...mockClientMethodsUser(),
            getRoom: vi.fn(),
            setAccountData: vi.fn(),
            isVersionSupported: vi.fn().mockResolvedValue(true),
        });
        MatrixClientBackedController.matrixClient = client;
        MatrixClientBackedSettingsHandler.matrixClient = client;
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("should render", () => {
        const { getByLabelText } = render(
            <>
                <InviteAvatarsAccountSetting />
                <MediaPreviewAccountSettings />
            </>,
        );
        // Defaults
        expect(getByLabelText("Hide avatars of room and inviter")).not.toBeChecked();
        expect(getByLabelText("Always hide")).not.toBeChecked();
        expect(getByLabelText("In private rooms")).not.toBeChecked();
        expect(getByLabelText("Always show")).toBeChecked();
    });

    it("should label the choices of media by their subsection's heading and help alone, without the avatar toggle", () => {
        const { getAllByRole, getByRole, getAllByText, getByText, queryByLabelText } = render(
            <MediaPreviewAccountSettings />,
        );
        const choices = getByRole("radiogroup", { name: "Show media in timeline" });

        expect(queryByLabelText("Hide avatars of room and inviter")).not.toBeInTheDocument();
        expect(getAllByText("Show media in timeline")).toHaveLength(1);
        expect(choices).not.toContainElement(getByRole("heading", { name: "Show media in timeline" }));
        expect(choices).not.toContainElement(getByText("Hidden media can always be shown by selecting it"));
        // One group for the browser too, so that the arrow keys move between them
        expect(getAllByRole("radio").map((radio) => radio.getAttribute("name"))).toEqual(
            Array(3).fill("media_previews"),
        );
    });

    it("should be able to toggle hide avatar", async () => {
        const { getByLabelText } = render(<InviteAvatarsAccountSetting />);
        // Defaults
        const element = getByLabelText("Hide avatars of room and inviter");
        await userEvent.click(element);
        expect(client.setAccountData).toHaveBeenCalledWith(MEDIA_PREVIEW_ACCOUNT_DATA_TYPE, {
            invite_avatars: MediaPreviewValue.Off,
            media_previews: MediaPreviewValue.On,
        });
        // Ensure we don't double set the account data.
        expect(client.setAccountData).toHaveBeenCalledTimes(1);
    });

    // Skip the default.
    it.each([
        ["Always hide", MediaPreviewValue.Off],
        ["In private rooms", MediaPreviewValue.Private],
        ["Always show", MediaPreviewValue.On],
    ])("should be able to toggle media preview option %s", async (key, value) => {
        if (value === MediaPreviewConfigController.default.media_previews) {
            // This is the default, so switch away first.
            client.getAccountData.mockImplementation((type) => {
                if (type === MEDIA_PREVIEW_ACCOUNT_DATA_TYPE) {
                    return new MatrixEvent({
                        content: {
                            media_previews: MediaPreviewValue.Off,
                        } satisfies Partial<MediaPreviewConfig>,
                    });
                }
                return undefined;
            });
        }
        const { getByLabelText } = render(<MediaPreviewAccountSettings />);

        const element = getByLabelText(key);
        await userEvent.click(element);
        expect(client.setAccountData).toHaveBeenCalledWith(MEDIA_PREVIEW_ACCOUNT_DATA_TYPE, {
            invite_avatars: MediaPreviewValue.On,
            media_previews: value,
        });
        // Ensure we don't double set the account data.
        expect(client.setAccountData).toHaveBeenCalledTimes(1);
    });

    // Telement
    describe("for a room", () => {
        const ROOM_ID = "!room:example.org";
        const mockRoom = (content?: MediaPreviewConfig): void => {
            client.setRoomAccountData = vi.fn();
            client.getAccountData.mockImplementation((type) =>
                type === MEDIA_PREVIEW_ACCOUNT_DATA_TYPE
                    ? new MatrixEvent({ content: { media_previews: MediaPreviewValue.Private } })
                    : undefined,
            );
            client.getRoom.mockReturnValue({
                getAccountData: (type: string) =>
                    content && type === MEDIA_PREVIEW_ACCOUNT_DATA_TYPE ? new MatrixEvent({ content }) : undefined,
            } as unknown as Room);
        };

        it("follows the account, saying its choice, until the room has one of its own", async () => {
            mockRoom();
            const { getAllByRole, getByLabelText } = render(<MediaPreviewAccountSettings roomId={ROOM_ID} />);

            expect(getAllByRole("radio")).toHaveLength(3);
            expect(getByLabelText("Same as account (In private rooms)")).toBeChecked();
            await userEvent.click(getByLabelText("Always hide"));
            expect(client.setRoomAccountData).toHaveBeenCalledExactlyOnceWith(
                ROOM_ID,
                MEDIA_PREVIEW_ACCOUNT_DATA_TYPE,
                {
                    media_previews: MediaPreviewValue.Off,
                },
            );
        });

        it("goes back to following the account", async () => {
            mockRoom({ media_previews: MediaPreviewValue.On, invite_avatars: MediaPreviewValue.On });
            const { getByLabelText } = render(<MediaPreviewAccountSettings roomId={ROOM_ID} />);

            expect(getByLabelText("Always show")).toBeChecked();
            await userEvent.click(getByLabelText("Same as account (In private rooms)"));
            expect(client.setRoomAccountData).toHaveBeenCalledExactlyOnceWith(
                ROOM_ID,
                MEDIA_PREVIEW_ACCOUNT_DATA_TYPE,
                {},
            );
        });
    });
});
