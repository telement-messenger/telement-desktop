/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import EventEmitter from "node:events";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type MatrixClient, type MatrixEvent, MatrixEventEvent, type Room, RoomEvent } from "matrix-js-sdk/src/matrix";
import { logger } from "matrix-js-sdk/src/logger";
import { findLast } from "lodash";

import { MessagePlayer, MessagePlayerEvent } from "./MessagePlayer";
import { type Playback, PlaybackState } from "../../audio/Playback";
import { PlaybackManager } from "../../audio/PlaybackManager";
import { PlaybackQueue } from "../../audio/PlaybackQueue";
import { MockedPlayback } from "../../audio/__mocks__";
import { Action } from "../../dispatcher/actions";
import defaultDispatcher from "../../dispatcher/dispatcher";
import { UPDATE_EVENT } from "../../stores/AsyncStore";
import { getMediaVisibility } from "../../utils/media/mediaVisibility";
import { registerVideoNote } from "../video-notes/videoNotePlayback";
import { playDetachedVideoNote } from "./playDetachedVideoNote";
import { type PlayableVideoNote } from "./VideoNoteTrack";

let speedWatcher: ((speed: number) => void) | undefined;
let download: () => Promise<Blob>;
vi.mock("./playDetachedVideoNote", () => ({ playDetachedVideoNote: vi.fn() }));
vi.mock("../../utils/media/mediaVisibility", () => ({ getMediaVisibility: vi.fn() }));
vi.mock("../../dispatcher/dispatcher");

vi.mock("../../utils/MediaEventHelper", () => ({
    MediaEventHelper: class {
        public get sourceBlob(): { value: Promise<Blob> } {
            return { value: download() };
        }
        public destroy(): void {}
    },
}));

vi.mock("../media/playbackSpeed", () => ({
    getPlaybackSpeed: () => 1.5,
    watchPlaybackSpeed: (callback: (speed: number) => void) => {
        speedWatcher = callback;
        return () => {};
    },
}));

function message(id: string, content: Record<string, unknown>, fields: Record<string, unknown> = {}): MatrixEvent {
    return {
        getId: () => id,
        getType: () => "m.room.message",
        getContent: () => content,
        getRoomId: () => "!room:example.org",
        getSender: () => "@leo:example.org",
        sender: { name: "Leo" },
        isRedacted: () => false,
        isDecryptionFailure: () => false,
        isThreadRoot: false,
        threadRootId: undefined,
        ...fields,
    } as unknown as MatrixEvent;
}

const voice = (id: string, fields?: Record<string, unknown>, content?: Record<string, unknown>): MatrixEvent =>
    message(
        id,
        { "msgtype": "m.audio", "org.matrix.msc3245.voice": {}, "url": `mxc://example.org/${id}`, ...content },
        fields,
    );
const note = (id: string): MatrixEvent =>
    message(id, { "msgtype": "m.video", "org.interferolog.circle": true, "url": `mxc://example.org/${id}` });
/** A round video message's view model, playing with sound. */
const videoNote = (event: MatrixEvent) =>
    ({
        event,
        playing: true as boolean,
        currentTimeSeconds: 2,
        durationSeconds: 8,
        subscribe: vi.fn((_listener: () => void) => () => {}),
        subscribeToEnd: vi.fn((_listener: () => void) => () => {}),
        resume: vi.fn(),
        pause: vi.fn(),
        seekTo: vi.fn(),
        stop: vi.fn(),
        dispose: vi.fn(),
    }) satisfies PlayableVideoNote;
const text = (id: string): MatrixEvent => message(id, { msgtype: "m.text", body: "Nice view" });

describe("MessagePlayer", () => {
    let events: MatrixEvent[];
    let threadEvents: MatrixEvent[];
    let client: EventEmitter;
    let player: MessagePlayer;
    let playbacks: Map<string, MockedPlayback>;
    let session: {
        metadata: unknown;
        playbackState: string;
        setActionHandler: ReturnType<typeof vi.fn>;
        setPositionState: ReturnType<typeof vi.fn>;
    };

    /** What the system's media key for this action does now: the player's handler, or null for the browser's own. */
    const handler = (action: string): ((details?: unknown) => void) | null =>
        findLast(session.setActionHandler.mock.calls, ([name]) => name === action)?.[1] ?? null;

    beforeEach(() => {
        events = [];
        threadEvents = [];
        playbacks = new Map();
        download = () => Promise.reject(new Error("No file to download in this test"));
        session = { metadata: null, playbackState: "none", setActionHandler: vi.fn(), setPositionState: vi.fn() };
        vi.stubGlobal("navigator", { ...navigator, mediaSession: session });
        vi.stubGlobal(
            "MediaMetadata",
            class {
                public constructor(public readonly init: Record<string, string>) {}
            },
        );
        vi.spyOn(PlaybackManager.instance, "holdPlayback").mockReturnValue(true);
        vi.spyOn(PlaybackManager.instance, "releasePlayback").mockImplementation(() => {});
        vi.spyOn(PlaybackManager.instance, "acquireEventPlayback").mockImplementation(
            (eventId) => playbacks.get(eventId) as unknown as Playback | undefined,
        );
        vi.spyOn(PlaybackQueue, "forRoom").mockReturnValue({ unsortedEnqueue: vi.fn() } as unknown as PlaybackQueue);
        vi.mocked(getMediaVisibility).mockReturnValue(true);
        const room = {
            name: "Trip to Lisbon",
            getLiveTimeline: () => ({ getEvents: () => events }),
            getThread: (id: string) => (id === "$root" ? { liveTimeline: { getEvents: () => threadEvents } } : null),
        };
        client = Object.assign(new EventEmitter(), { getRoom: () => room });
        player = new MessagePlayer(() => client as unknown as MatrixClient);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    /** A voice message whose view shows it, with its playback ready. */
    function shown(event: MatrixEvent): MockedPlayback {
        const playback = new MockedPlayback(PlaybackState.Stopped, 10, 0);
        playbacks.set(event.getId()!, playback);
        player.followVoice(event, playback as unknown as Playback);
        return playback;
    }

    it("takes a voice message once it plays, at the device's speed, holding its playback for other chats", () => {
        const first = voice("$first");
        events = [first];
        const playback = shown(first);
        const onUpdate = vi.fn();
        player.on(MessagePlayerEvent.Update, onUpdate);

        expect(player.track).toBeNull();
        playback.setState(PlaybackState.Playing);

        expect(player.track).toMatchObject({ event: first, kind: "voice", playing: true, durationSeconds: 10 });
        expect(playback.rate).toBe(1.5);
        expect(PlaybackManager.instance.holdPlayback).toHaveBeenCalledWith(playback);
        expect(onUpdate).toHaveBeenCalled();
        expect(session.metadata).toMatchObject({ init: { title: "Leo", artist: "Trip to Lisbon" } });
        expect(session.playbackState).toBe("playing");
    });

    it("plays the next voice message of the chat when one ends, skipping text, up to the newest, then closes", async () => {
        const [first, second] = [voice("$first"), voice("$second")];
        events = [first, text("$text"), second, text("$last")];
        const firstPlayback = shown(first);
        const secondPlayback = shown(second);
        firstPlayback.setState(PlaybackState.Playing);
        expect(player.hasNext).toBe(true);
        expect(player.hasPrevious).toBe(false);

        firstPlayback.setState(PlaybackState.Stopped);
        await vi.waitFor(() => expect(secondPlayback.play).toHaveBeenCalled());
        expect(player.track?.event).toBe(second);
        expect(secondPlayback.rate).toBe(1.5);
        expect(PlaybackManager.instance.releasePlayback).toHaveBeenCalledWith(firstPlayback);
        expect(player.hasNext).toBe(false);
        expect(player.hasPrevious).toBe(true);

        secondPlayback.setState(PlaybackState.Playing);
        secondPlayback.setState(PlaybackState.Stopped);
        await vi.waitFor(() => expect(player.track).toBeNull());
        expect(session.playbackState).toBe("none");
    });

    it("doesn't take a message's end for a playback getting ready", async () => {
        const [first, second] = [voice("$first"), voice("$second")];
        events = [first, second];
        const playback = new MockedPlayback(PlaybackState.Decoding, 10, 0);
        playbacks.set("$first", playback);
        const secondPlayback = shown(second);
        await player.playEvent(first);
        expect(playback.prepare).toHaveBeenCalled();

        // prepare() reports the end of its decoding as Stopped
        playback.setState(PlaybackState.Stopped);
        await new Promise((resolve) => setTimeout(resolve));

        expect(player.track?.event).toBe(first);
        expect(secondPlayback.play).not.toHaveBeenCalled();
    });

    it("downloads the next voice message that no view shows, with the waveform it carries", async () => {
        const first = voice("$first");
        const second = voice("$second", {}, { "org.matrix.msc1767.audio": { waveform: [0, 512, 1024] } });
        events = [first, second];
        const firstPlayback = shown(first);
        const buffer = new ArrayBuffer(8);
        download = () => Promise.resolve({ arrayBuffer: () => Promise.resolve(buffer) } as unknown as Blob);
        const secondPlayback = new MockedPlayback(PlaybackState.Decoding, 10, 0);
        vi.spyOn(PlaybackManager.instance, "createEventPlayback").mockReturnValue(
            secondPlayback as unknown as Playback,
        );
        firstPlayback.setState(PlaybackState.Playing);

        firstPlayback.setState(PlaybackState.Stopped);

        await vi.waitFor(() => expect(secondPlayback.play).toHaveBeenCalled());
        expect(PlaybackManager.instance.createEventPlayback).toHaveBeenCalledWith("$second", buffer, [0, 0.5, 1]);
        expect(secondPlayback.prepare).toHaveBeenCalled();
        expect(player.track?.event).toBe(second);
    });

    it("goes on past messages that don't load, both ways and as one ends", async () => {
        const [first, missing, malformed, last] = [
            voice("$first"),
            voice("$missing"),
            note("$malformed"),
            voice("$last"),
        ];
        events = [first, missing, malformed, last];
        const firstPlayback = shown(first);
        const lastPlayback = shown(last);
        vi.mocked(playDetachedVideoNote).mockRejectedValue(new Error("No file"));
        vi.spyOn(logger, "warn").mockImplementation(() => {});
        firstPlayback.setState(PlaybackState.Playing);

        await player.next();
        expect(player.track?.event).toBe(last);
        await player.previous();
        expect(player.track?.event).toBe(first);

        firstPlayback.setState(PlaybackState.Playing);
        firstPlayback.setState(PlaybackState.Stopped);
        await vi.waitFor(() => expect(lastPlayback.play).toHaveBeenCalledTimes(2));
        expect(player.track?.event).toBe(last);
        vi.mocked(playDetachedVideoNote).mockReset();
    });

    it("says while the next message downloads, once, however often it is asked for", async () => {
        const [first, second] = [voice("$first"), voice("$second")];
        events = [first, second];
        shown(first).setState(PlaybackState.Playing);
        const file = Promise.withResolvers<Blob>();
        const onDownload = vi.fn(() => file.promise);
        download = onDownload;
        vi.spyOn(PlaybackManager.instance, "createEventPlayback").mockReturnValue(
            new MockedPlayback(PlaybackState.Stopped, 10, 0) as unknown as Playback,
        );
        const loading: boolean[] = [];
        player.on(MessagePlayerEvent.Update, () => loading.push(player.loading));

        const next = player.next();
        expect(loading.at(-1)).toBe(true);
        await player.next();
        await player.previous();
        expect(player.track?.event).toBe(first);

        file.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) } as unknown as Blob);
        await next;
        expect(player.track?.event).toBe(second);
        expect(loading.at(-1)).toBe(false);
        expect(onDownload).toHaveBeenCalledTimes(1);
    });

    it("pauses for a call, and doesn't start the message still loading over it", async () => {
        const [first, second] = [voice("$first"), voice("$second")];
        events = [first, second];
        shown(first).setState(PlaybackState.Playing);
        const pauseAll = vi.spyOn(PlaybackManager.instance, "pauseAllExcept").mockImplementation(() => {});
        const file = Promise.withResolvers<Blob>();
        download = () => file.promise;
        const secondPlayback = new MockedPlayback(PlaybackState.Stopped, 10, 0);
        vi.spyOn(PlaybackManager.instance, "createEventPlayback").mockReturnValue(
            secondPlayback as unknown as Playback,
        );

        const next = player.next();
        player.pauseForCall();
        expect(pauseAll).toHaveBeenCalledWith();
        expect(player.loading).toBe(false);
        file.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) } as unknown as Blob);
        await next;

        expect(player.track?.event).toBe(first);
        expect(secondPlayback.play).not.toHaveBeenCalled();
    });

    it("keeps the track when the next voice message's file can't be downloaded", async () => {
        const [first, second] = [voice("$first"), voice("$second")];
        events = [first, second];
        shown(first).setState(PlaybackState.Playing);
        const createEventPlayback = vi.spyOn(PlaybackManager.instance, "createEventPlayback");
        const warn = vi.spyOn(logger, "warn").mockImplementation(() => {});

        await player.next();

        expect(warn).toHaveBeenCalled();
        expect(createEventPlayback).not.toHaveBeenCalled();
        expect(player.track?.event).toBe(first);
        expect(player.loading).toBe(false);
    });

    it.each([
        ["no view shows", false],
        ["a view shows too", true],
    ])("keeps the track when the next voice message, which %s, can't be decoded", async (_shown, isShown) => {
        const [first, second] = [voice("$first"), voice("$second")];
        events = [first, second];
        shown(first).setState(PlaybackState.Playing);
        const undecodable = isShown ? shown(second) : new MockedPlayback(PlaybackState.Decoding, 10, 0);
        undecodable.prepare.mockRejectedValue(new Error("Unable to decode audio data"));
        download = () => Promise.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) } as unknown as Blob);
        vi.spyOn(PlaybackManager.instance, "createEventPlayback").mockReturnValue(undecodable as unknown as Playback);
        const warn = vi.spyOn(logger, "warn").mockImplementation(() => {});

        await player.next();

        expect(warn).toHaveBeenCalled();
        expect(player.track?.event).toBe(first);
        expect(undecodable.play).not.toHaveBeenCalled();
        expect(PlaybackManager.instance.releasePlayback).toHaveBeenCalledWith(undecodable);
    });

    it("picks up a voice message no view shows where the user left it, and forgets where once it ends", async () => {
        const [first, second] = [voice("$first"), voice("$second")];
        events = [first, second];
        const clocks = "mx_voice_message_clocks_!room:example.org";
        localStorage.setItem(clocks, JSON.stringify([["$second", 4]]));
        vi.mocked(PlaybackQueue.forRoom).mockReturnValue(new PlaybackQueue({ roomId: "!room:example.org" } as Room));
        shown(first).setState(PlaybackState.Playing);
        const secondPlayback = new MockedPlayback(PlaybackState.Decoding, 10, 0);
        secondPlayback.prepare.mockImplementationOnce(async () => secondPlayback.setState(PlaybackState.Stopped));
        download = () => Promise.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) } as unknown as Blob);
        vi.spyOn(PlaybackManager.instance, "createEventPlayback").mockReturnValue(
            secondPlayback as unknown as Playback,
        );

        await player.next();
        expect(secondPlayback.skipTo).toHaveBeenCalledWith(4);

        // Its tile shows while it plays, as when the user opens its chat
        secondPlayback.setState(PlaybackState.Playing);
        const listeners = secondPlayback.listenerCount(UPDATE_EVENT);
        player.followVoice(second, secondPlayback as unknown as Playback);
        expect(secondPlayback.listenerCount(UPDATE_EVENT)).toBe(listeners);
        secondPlayback.liveData.update([9.9, 10]);
        secondPlayback.setState(PlaybackState.Stopped);

        expect(secondPlayback.skipTo).toHaveBeenCalledTimes(1);
        expect(localStorage.getItem(clocks)).toBe("[]");
    });

    it("steps through the voice messages of a thread, not its room's", async () => {
        const [first, second] = [
            voice("$first", { threadRootId: "$root" }),
            voice("$second", { threadRootId: "$root" }),
        ];
        events = [voice("$room")];
        threadEvents = [first, second];
        shown(first).setState(PlaybackState.Playing);
        const secondPlayback = shown(second);
        expect(player.hasPrevious).toBe(false);
        expect(player.hasNext).toBe(true);

        await player.next();

        expect(player.track?.event).toBe(second);
        expect(secondPlayback.play).toHaveBeenCalled();
    });

    it("skips redacted and undecryptable messages, and those without a file", async () => {
        const [first, last] = [voice("$first"), voice("$last")];
        const redacted = voice("$redacted", { isRedacted: () => true });
        const undecryptable = voice("$undecryptable", { isDecryptionFailure: () => true });
        const fileless = voice("$fileless", {}, { url: undefined });
        events = [first, redacted, undecryptable, fileless];
        shown(redacted);
        shown(undecryptable);
        shown(first).setState(PlaybackState.Playing);
        expect(player.hasNext).toBe(false);

        events = [first, redacted, undecryptable, fileless, last];
        const lastPlayback = shown(last);
        await player.next();

        expect(player.track?.event).toBe(last);
        expect(lastPlayback.play).toHaveBeenCalled();
    });

    it("steps to the previous and next voice message, and closes, leaving the message to its view", async () => {
        const [first, second] = [voice("$first"), voice("$second")];
        events = [first, second];
        const firstPlayback = shown(first);
        const secondPlayback = shown(second);
        secondPlayback.setState(PlaybackState.Playing);

        await player.previous();
        expect(player.track?.event).toBe(first);
        expect(firstPlayback.play).toHaveBeenCalled();
        await player.next();
        expect(player.track?.event).toBe(second);

        player.close();
        expect(player.track).toBeNull();
        expect(PlaybackManager.instance.releasePlayback).toHaveBeenCalledWith(secondPlayback);
    });

    it("plays the round video message that follows where the timeline shows it, else one of its own", async () => {
        const [first, shownNote, hiddenNote] = [voice("$first"), note("$shown"), note("$hidden")];
        events = [first, shownNote, hiddenNote];
        const playback = shown(first);
        const noteView = { pause: vi.fn(), playFromStart: vi.fn().mockResolvedValue(undefined) };
        const unregister = registerVideoNote(shownNote, noteView);
        playback.setState(PlaybackState.Playing);

        playback.setState(PlaybackState.Stopped);
        await vi.waitFor(() => expect(noteView.playFromStart).toHaveBeenCalled());
        unregister();

        await player.playEvent(hiddenNote);
        expect(playDetachedVideoNote).toHaveBeenCalledWith(hiddenNote, expect.any(AbortSignal));
    });

    it("keeps a round video message that plays with sound, as the track, until it stops or another plays", () => {
        const shownNote = note("$shown");
        events = [shownNote, voice("$after")];
        const view = videoNote(shownNote);
        const onUpdate = vi.fn();
        player.on(MessagePlayerEvent.Update, onUpdate);

        player.followVideoNote(view);
        expect(player.track).toMatchObject({ kind: "video", event: shownNote, playing: true, positionSeconds: 2 });
        expect(player.videoNoteFor("$shown")).toBe(view);
        expect(player.videoNoteFor("$after")).toBeUndefined();
        expect(player.hasNext).toBe(true);
        view.subscribe.mock.calls[0][0]();
        expect(onUpdate).toHaveBeenCalledTimes(2);

        void player.seek(5);
        expect(view.seekTo).toHaveBeenCalledWith(5);
        void player.toggle();
        expect(view.pause).toHaveBeenCalled();

        // Stopping it from its floating circle lets go of it, which no tile shows, so it goes
        player.forgetVideoNote(view);
        expect(player.track).toBeNull();
        expect(view.stop).toHaveBeenCalled();
        expect(view.dispose).toHaveBeenCalled();
    });

    it("keeps a round video message that ended as the track until the next message replaces it", async () => {
        const [ended, next] = [note("$ended"), voice("$next")];
        events = [ended, next];
        const view = videoNote(ended);
        const file = Promise.withResolvers<Blob>();
        download = () => file.promise;
        const nextPlayback = new MockedPlayback(PlaybackState.Stopped, 10, 0);
        vi.spyOn(PlaybackManager.instance, "createEventPlayback").mockReturnValue(nextPlayback as unknown as Playback);
        player.followVideoNote(view);

        view.playing = false;
        view.subscribeToEnd.mock.calls[0][0]();
        expect(player.track).toMatchObject({ kind: "video", event: ended, playing: false });
        expect(view.dispose).not.toHaveBeenCalled();

        file.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) } as unknown as Blob);
        await vi.waitFor(() => expect(player.track).toMatchObject({ kind: "voice", event: next }));
        // No tile shows the note that ended, so it goes once the next message replaces it
        expect(view.dispose).toHaveBeenCalled();
    });

    it("goes on past a round video message it stepped to whose video can't be played, and closes for one the user started", async () => {
        const [first, broken, last] = [voice("$first"), note("$broken"), voice("$last")];
        events = [first, broken, last];
        const firstPlayback = shown(first);
        const lastPlayback = shown(last);
        const view = videoNote(broken);
        vi.mocked(playDetachedVideoNote).mockImplementation(async () => player.followVideoNote(view));
        lastPlayback.setState(PlaybackState.Playing);

        await player.previous();
        expect(player.track?.event).toBe(broken);
        await player.passOverVideoNote(view);
        expect(player.track?.event).toBe(first);
        expect(firstPlayback.play).toHaveBeenCalled();

        player.followVideoNote(view);
        await player.passOverVideoNote(view);
        expect(player.track).toBeNull();
        vi.mocked(playDetachedVideoNote).mockReset();
    });

    it("keeps loading the message the user went on to when the round video message before it can't be played", async () => {
        const [broken, last] = [note("$broken"), voice("$last")];
        events = [broken, last];
        const view = videoNote(broken);
        const file = Promise.withResolvers<Blob>();
        download = () => file.promise;
        vi.spyOn(PlaybackManager.instance, "createEventPlayback").mockReturnValue(
            new MockedPlayback(PlaybackState.Stopped, 10, 0) as unknown as Playback,
        );
        player.followVideoNote(view);

        const next = player.next();
        const passedOver = player.passOverVideoNote(view);
        file.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) } as unknown as Blob);
        await Promise.all([next, passedOver]);

        expect(player.track?.event).toBe(last);
    });

    it("plays at the speed the device changes to", () => {
        const first = voice("$first");
        events = [first];
        const playback = shown(first);
        playback.setState(PlaybackState.Playing);

        speedWatcher!(2);

        expect(playback.rate).toBe(2);
        expect(player.playbackSpeed).toBe(2);
    });

    it("answers the system's media keys", async () => {
        const [first, second] = [voice("$first"), voice("$second")];
        events = [first, second];
        const firstPlayback = shown(first);
        const secondPlayback = shown(second);
        firstPlayback.setState(PlaybackState.Playing);

        handler("pause")!();
        expect(firstPlayback.pause).toHaveBeenCalled();
        handler("seekto")!({ seekTime: 4 });
        expect(firstPlayback.skipTo).toHaveBeenCalledWith(4);
        handler("nexttrack")!();
        await vi.waitFor(() => expect(secondPlayback.play).toHaveBeenCalled());
        handler("stop")!();
        expect(player.track).toBeNull();
    });

    it("leaves the media keys to the browser while it plays nothing, and pause while the track is paused", () => {
        const first = voice("$first");
        events = [first];
        const playback = shown(first);
        const actions = ["play", "pause", "previoustrack", "nexttrack", "seekto", "stop"];
        expect(session.setActionHandler).not.toHaveBeenCalled();

        playback.setState(PlaybackState.Playing);
        expect(actions.map(handler).every(Boolean)).toBe(true);

        // An audio file or video that paused the track is paused by the browser's own pause
        playback.setState(PlaybackState.Paused);
        expect(handler("pause")).toBeNull();
        expect(handler("play")).not.toBeNull();

        const registrations = session.setActionHandler.mock.calls.length;
        playback.liveData.update([1, 10]);
        expect(session.setActionHandler).toHaveBeenCalledTimes(registrations);

        player.close();
        expect(actions.map(handler)).toEqual(actions.map(() => null));
    });

    it.each([Action.OnLoggedOut, Action.ClientNotViable])(
        "closes as the session ends (%s), letting go of the playback",
        (action) => {
            const first = voice("$first");
            events = [first];
            const playback = shown(first);
            playback.setState(PlaybackState.Playing);

            const onAction = vi.mocked(defaultDispatcher.register).mock.calls.at(-1)![0];
            onAction({ action });

            expect(player.track).toBeNull();
            expect(playback.pause).toHaveBeenCalled();
            expect(PlaybackManager.instance.releasePlayback).toHaveBeenCalledWith(playback);
        },
    );

    it("stays closed when the next voice message finishes downloading after the user closed it", async () => {
        const [first, second] = [voice("$first"), voice("$second")];
        events = [first, second];
        shown(first).setState(PlaybackState.Playing);
        const file = Promise.withResolvers<Blob>();
        download = () => file.promise;
        const secondPlayback = new MockedPlayback(PlaybackState.Decoding, 10, 0);
        vi.spyOn(PlaybackManager.instance, "createEventPlayback").mockReturnValue(
            secondPlayback as unknown as Playback,
        );

        const next = player.next();
        player.close();
        file.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) } as unknown as Blob);
        await next;

        expect(player.track).toBeNull();
        expect(secondPlayback.play).not.toHaveBeenCalled();
        expect(PlaybackManager.instance.releasePlayback).toHaveBeenCalledWith(secondPlayback);
    });

    it("cancels a round video message that loads floating once the user closes the player", async () => {
        const [first, floatingNote] = [voice("$first"), note("$floating")];
        events = [first, floatingNote];
        shown(first).setState(PlaybackState.Playing);

        await player.next();
        const cancel = vi.mocked(playDetachedVideoNote).mock.calls.at(-1)![1];
        expect(cancel.aborted).toBe(false);

        player.close();
        expect(cancel.aborted).toBe(true);
    });

    it("cancels a round video message that the timeline shows, still decrypting, once the user closes the player", async () => {
        const [first, shownNote] = [voice("$first"), note("$shown")];
        events = [first, shownNote];
        shown(first).setState(PlaybackState.Playing);
        const noteView = { pause: vi.fn(), playFromStart: vi.fn(async (_cancel?: AbortSignal) => {}) };
        const unregister = registerVideoNote(shownNote, noteView);

        await player.next();
        unregister();
        const cancel = noteView.playFromStart.mock.calls[0][0]!;
        expect(cancel.aborted).toBe(false);

        player.close();
        expect(cancel.aborted).toBe(true);
    });

    it("plays a voice message that a view is still decoding once it's ready, unless the player closed meanwhile", async () => {
        const [first, second] = [voice("$first"), voice("$second")];
        events = [first, second];
        const preparing = (event: MatrixEvent): [MockedPlayback, ready: () => void] => {
            const playback = new MockedPlayback(PlaybackState.Preparing, 10, 0);
            const decoding = Promise.withResolvers<void>();
            playback.prepare.mockReturnValue(decoding.promise);
            playbacks.set(event.getId()!, playback);
            return [playback, decoding.resolve];
        };

        const [firstPlayback, firstReady] = preparing(first);
        const playingFirst = player.playEvent(first);
        await vi.waitFor(() => expect(firstPlayback.prepare).toHaveBeenCalled());
        expect(player.track).toBeNull();
        firstReady();
        await playingFirst;
        expect(player.track?.event).toBe(first);
        expect(firstPlayback.play).toHaveBeenCalled();

        const [secondPlayback, secondReady] = preparing(second);
        const playingSecond = player.playEvent(second);
        await vi.waitFor(() => expect(secondPlayback.prepare).toHaveBeenCalled());
        player.close();
        secondReady();
        await playingSecond;
        expect(player.track).toBeNull();
        expect(secondPlayback.play).not.toHaveBeenCalled();
    });

    it("skips round video messages whose media the user hides", async () => {
        const [first, hiddenNote, last] = [voice("$first"), note("$hidden"), voice("$last")];
        vi.mocked(getMediaVisibility).mockImplementation((event) => event !== hiddenNote);
        vi.mocked(playDetachedVideoNote).mockClear();
        events = [first, hiddenNote];
        const firstPlayback = shown(first);
        firstPlayback.setState(PlaybackState.Playing);
        expect(player.hasNext).toBe(false);
        expect(getMediaVisibility).toHaveBeenCalledWith(hiddenNote, client);

        events = [first, hiddenNote, last];
        const lastPlayback = shown(last);
        expect(player.hasNext).toBe(true);
        await player.next();
        expect(player.track?.event).toBe(last);

        await player.previous();
        expect(player.track?.event).toBe(first);
        firstPlayback.setState(PlaybackState.Playing);
        firstPlayback.setState(PlaybackState.Stopped);
        await vi.waitFor(() => expect(lastPlayback.play).toHaveBeenCalledTimes(2));
        expect(playDetachedVideoNote).not.toHaveBeenCalled();
    });

    it("finds the message after a paused one as it arrives or decrypts in its chat", () => {
        const [first, second] = [voice("$first"), voice("$second")];
        events = [first];
        const playback = shown(first);
        playback.setState(PlaybackState.Playing);
        playback.setState(PlaybackState.Paused);
        const onUpdate = vi.fn();
        player.on(MessagePlayerEvent.Update, onUpdate);

        client.emit(RoomEvent.Timeline, message("$elsewhere", {}, { getRoomId: () => "!other:example.org" }));
        expect(onUpdate).not.toHaveBeenCalled();

        events = [first, second];
        client.emit(RoomEvent.Timeline, second);
        expect(onUpdate).toHaveBeenCalledTimes(1);
        expect(player.hasNext).toBe(true);
        client.emit(MatrixEventEvent.Decrypted, second);
        expect(onUpdate).toHaveBeenCalledTimes(2);

        player.close();
        expect(client.listenerCount(RoomEvent.Timeline)).toBe(0);
        expect(client.listenerCount(MatrixEventEvent.Decrypted)).toBe(0);
        expect(client.listenerCount(RoomEvent.Redaction)).toBe(0);
    });

    it("closes once its message is deleted, not another one", () => {
        const [first, second] = [voice("$first"), voice("$second")];
        events = [first, second];
        const playback = shown(first);
        playback.setState(PlaybackState.Playing);

        second.isRedacted = () => true;
        client.emit(RoomEvent.Redaction, message("$redaction", {}));
        expect(player.track?.event).toBe(first);

        first.isRedacted = () => true;
        client.emit(RoomEvent.Redaction, message("$redaction", {}));
        expect(player.track).toBeNull();
        expect(playback.pause).toHaveBeenCalled();
    });
});
