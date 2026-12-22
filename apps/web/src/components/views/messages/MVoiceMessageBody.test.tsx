/*
 * Copyright 2025 New Vector Ltd.
 *
 * SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
 * Please see LICENSE files in the repository root for full details.
 */

// @vitest-environment happy-dom

import { EventType, MatrixEvent } from "matrix-js-sdk/src/matrix";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, waitFor } from "test-utils-rtl";
import userEvent from "@testing-library/user-event";
import React from "react";

import { MockedPlayback } from "../../../audio/__mocks__";
import { type Playback, PlaybackState } from "../../../audio/Playback";
import { PlaybackManager } from "../../../audio/PlaybackManager";
import type { MediaEventHelper } from "../../../utils/MediaEventHelper";
import MVoiceMessageBody from "./MVoiceMessageBody";
import { MessagePlayer } from "../../../telement/player/MessagePlayer";
import { TimelineRenderingType } from "../../../contexts/RoomContext";
import { ScopedRoomContextProvider } from "../../../contexts/ScopedRoomContext";

describe("<MVvoiceMessageBody />", () => {
    let event: MatrixEvent;
    beforeEach(() => {
        const playback = new MockedPlayback(PlaybackState.Decoding, 50, 10) as unknown as Playback;
        vi.spyOn(PlaybackManager.instance, "createPlaybackInstance").mockReturnValue(playback);

        event = new MatrixEvent({
            room_id: "!room:server",
            sender: "@alice.example.org",
            type: EventType.RoomMessage,
            content: {
                "body": "audio name ",
                "msgtype": "m.audio",
                "url": "mxc://server/audio",
                "org.matrix.msc3946.voice": true,
            },
        });
    });

    it("should render", async () => {
        const mediaEventHelper = {
            sourceBlob: {
                value: {
                    arrayBuffer: () => new ArrayBuffer(8),
                },
            },
        } as unknown as MediaEventHelper;

        await act(() => render(<MVoiceMessageBody mxEvent={event} mediaEventHelper={mediaEventHelper} />));
        expect(await screen.findByTestId("recording-playback")).toBeInTheDocument();
    });

    it("puts no download button under the player outside room timelines, as the message menu saves it", async () => {
        const mediaEventHelper = {
            sourceBlob: { value: { arrayBuffer: () => new ArrayBuffer(8) } },
        } as unknown as MediaEventHelper;

        const { container } = await act(() =>
            render(
                // Only the rendering type matters here, so the rest of the room's state is left out
                <ScopedRoomContextProvider {...({ timelineRenderingType: TimelineRenderingType.Notification } as any)}>
                    <MVoiceMessageBody mxEvent={event} mediaEventHelper={mediaEventHelper} />
                </ScopedRoomContextProvider>,
            ),
        );

        expect(await screen.findByTestId("recording-playback")).toBeInTheDocument();
        expect(container.querySelector(".mx_MFileBody")).toBeNull();
        expect(screen.queryByText(/^Download/)).not.toBeInTheDocument();
    });

    it("lays out the player while the file downloads rather than a spinner, so the message keeps its size once it loads", async () => {
        const downloading = {
            sourceBlob: { value: new Promise(() => {}) },
        } as unknown as MediaEventHelper;
        event = new MatrixEvent({
            ...event.event,
            content: {
                ...event.getContent(),
                "info": { duration: 3000 },
                "org.matrix.msc1767.audio": { duration: 3000, waveform: [0, 512, 1024] },
            },
        });

        const { container } = await act(() =>
            render(<MVoiceMessageBody mxEvent={event} mediaEventHelper={downloading} />),
        );

        expect(screen.queryByTestId("recording-playback")).not.toBeInTheDocument();
        // The player's own containers, which size it, with the download's ring in place of its play button
        const player = container.querySelector(".mx_MVoiceMessageBody > .mx_VoiceMessagePrimaryContainer")!;
        expect(player).toContainElement(screen.getByRole("progressbar", { name: "Downloading" }));
        expect(player).toContainElement(screen.getByRole("button", { name: "Cancel download" }));
        expect(screen.queryByRole("button", { name: "Play" })).not.toBeInTheDocument();
        expect(player.querySelectorAll(".mx_RecordingPlayback_timelineLayoutMiddle .mx_Waveform_bar")).toHaveLength(39);
        expect(screen.getByRole("timer")).toHaveTextContent("00:03");
    });

    it("cancels the download from its ring without showing an error, and loads the player once it is started again", async () => {
        let abort!: (error: Error) => void;
        const first = new Promise<Blob>((_resolve, reject) => (abort = reject));
        const values = [first, Promise.resolve({ arrayBuffer: () => new ArrayBuffer(8) })];
        const mediaEventHelper = {
            sourceBlob: {
                get value() {
                    return values.shift();
                },
            },
        } as unknown as MediaEventHelper;
        await act(() => render(<MVoiceMessageBody mxEvent={event} mediaEventHelper={mediaEventHelper} />));

        await userEvent.click(screen.getByRole("button", { name: "Cancel download" }));
        await act(async () => abort(new DOMException("The download was cancelled", "AbortError")));

        expect(screen.queryByText("Error processing voice message")).not.toBeInTheDocument();
        expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole("button", { name: "Download" }));

        expect(await screen.findByTestId("recording-playback")).toBeInTheDocument();
    });

    it("shows the message's player whatever its waveform holds", async () => {
        const downloading = { sourceBlob: { value: new Promise(() => {}) } } as unknown as MediaEventHelper;
        event = new MatrixEvent({
            ...event.event,
            content: { ...event.getContent(), "org.matrix.msc1767.audio": { waveform: "loud" } },
        });

        const { container } = await act(() =>
            render(<MVoiceMessageBody mxEvent={event} mediaEventHelper={downloading} />),
        );

        expect(container.querySelectorAll(".mx_Waveform_bar")).toHaveLength(39);
    });

    it("hands its playback to the player, which plays the voice or video message after it", async () => {
        const follow = vi.spyOn(MessagePlayer.instance, "followVoice").mockImplementation(() => {});
        const playback = new MockedPlayback(PlaybackState.Stopped, 5, 0);
        vi.mocked(PlaybackManager.instance.createPlaybackInstance).mockReturnValueOnce(playback as unknown as Playback);
        const mediaEventHelper = {
            sourceBlob: { value: { arrayBuffer: () => new ArrayBuffer(8) } },
        } as unknown as MediaEventHelper;
        event = new MatrixEvent({
            ...event.event,
            event_id: "$voice",
            content: { "msgtype": "m.audio", "url": "mxc://server/audio", "org.matrix.msc3245.voice": {} },
        });

        await act(() => render(<MVoiceMessageBody mxEvent={event} mediaEventHelper={mediaEventHelper} />));

        await waitFor(() => expect(follow).toHaveBeenCalledWith(event, playback));
    });
});
