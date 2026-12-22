/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React, { type JSX, useState } from "react";
import { act, render, screen } from "@test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import {
    VideoNoteBodyView,
    VideoNoteBodyViewState,
    VideoNoteCorner,
    VideoNotePlaybackState,
    type VideoNoteBodyViewModel,
    type VideoNoteBodyViewSnapshot,
} from "./VideoNoteBodyView";
import { VideoNoteSlotView } from "./VideoNoteSlotView";
import { TestViewModel } from "../../../../test/utils/TestViewModel";

class TestVideoNoteViewModel extends TestViewModel<VideoNoteBodyViewSnapshot> implements VideoNoteBodyViewModel {
    public readonly onPreviewClick = vi.fn();
    public readonly onToggle = vi.fn();
    public readonly onTimeUpdate = vi.fn();
    public readonly onEnded = vi.fn();
    public readonly onMediaError = vi.fn();
    public readonly onCancelUpload = vi.fn();
    public readonly onVisibilityChange = vi.fn();
    public readonly onHoverChange = vi.fn();
    public readonly onFloatingCornerChange = vi.fn();
    public readonly onStop = vi.fn();
}

const preview = { playbackState: VideoNotePlaybackState.PREVIEW, toggleLabel: "Play video message" };
const playing = { playbackState: VideoNotePlaybackState.PLAYING, toggleLabel: "Pause video message" };
const floating = { corner: VideoNoteCorner.TOP_RIGHT, stopLabel: "Stop video message" };

let setPlayed: (played: boolean) => void;

/** The message's tile and the player, which renders the note while it plays, as in the app. */
function TileAndPlayer({ vm }: Readonly<{ vm: VideoNoteBodyViewModel }>): JSX.Element {
    const [played, setPlayedState] = useState(false);
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    setPlayed = setPlayedState;
    if (!played) return <VideoNoteBodyView vm={vm} />;
    return (
        <>
            <VideoNoteSlotView vm={vm} onAnchor={setAnchor} />
            <VideoNoteBodyView vm={vm} host={{ anchor, floatingBounds: () => new DOMRect(0, 0, 600, 400) }} />
        </>
    );
}

describe("VideoNoteBodyView's play button", () => {
    let vm: TestVideoNoteViewModel;

    beforeEach(() => {
        vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
        vm = new TestVideoNoteViewModel({ state: VideoNoteBodyViewState.READY, diameter: 280, ...preview });
    });

    function play(): void {
        act(() => {
            vm.update({ state: VideoNoteBodyViewState.READY, ...playing });
            setPlayed(true);
        });
    }

    it("keeps the keyboard's focus as the player takes the note, floats it and gives it back", async () => {
        vm.onToggle.mockImplementationOnce(play);
        render(<TileAndPlayer vm={vm} />);
        await userEvent.tab();

        await userEvent.keyboard("{Enter}");
        const pause = screen.getByRole("button", { name: "Pause video message" });
        expect(pause).toHaveFocus();
        expect(pause.matches(":focus-visible")).toBe(true);
        await userEvent.keyboard(" ");
        expect(vm.onToggle).toHaveBeenCalledTimes(2);

        act(() => vm.update({ floating }));
        expect(pause.closest("body > div")).toHaveStyle({ position: "fixed" });
        expect(pause).toHaveFocus();

        act(() => {
            vm.update({ ...preview, floating: undefined });
            setPlayed(false);
        });
        expect(screen.getByRole("button", { name: "Play video message" })).toHaveFocus();
    });

    it("gets the focus back once an encrypted note has loaded, unless the user has moved it elsewhere", async () => {
        const load = (): void => act(() => vm.update({ state: VideoNoteBodyViewState.LOADING }));
        vm.onToggle.mockImplementation(load);
        render(
            <>
                <TileAndPlayer vm={vm} />
                <input aria-label="Message" />
            </>,
        );
        await userEvent.tab();
        await userEvent.keyboard("{Enter}");
        expect(document.body).toHaveFocus();

        play();
        expect(screen.getByRole("button", { name: "Pause video message" })).toHaveFocus();

        load();
        screen.getByRole("textbox", { name: "Message" }).focus();
        play();
        expect(screen.getByRole("textbox", { name: "Message" })).toHaveFocus();
    });

    it("doesn't take the focus after a click, as the keys go to the message field then", async () => {
        vm.onToggle.mockImplementationOnce(play);
        render(<TileAndPlayer vm={vm} />);

        await userEvent.click(screen.getByRole("button", { name: "Play video message" }));

        expect(screen.getByRole("button", { name: "Pause video message" })).not.toHaveFocus();
    });
});
