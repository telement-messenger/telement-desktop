/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { describe, expect, it } from "vitest";

import { ebmlSize, type WebmFrame, writeWebm } from "./webmWriter";
import { findElement, findElements, ID, readEbml, readFloat, readText, readUint } from "./__mocks__/readWebm";

/** Frames of 33 ms whose data is their index, and their alpha its negative, a key frame at the start. */
function frames(count: number, keyFrames = [0]): WebmFrame[] {
    return Array.from({ length: count }, (_, index) => ({
        data: new Uint8Array([index]),
        alpha: new Uint8Array([255 - index]),
        keyFrame: keyFrames.includes(index),
        timestamp: index * 33_333,
    }));
}

/** A block's track, its offset from its cluster's timestamp, its flags and its frame. */
function readBlock(data: Uint8Array): { track: number; offset: number; flags: number; frame: number[] } {
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    return { track: data[0] & 0x7f, offset: view.getInt16(1), flags: data[3], frame: [...data.subarray(4)] };
}

describe("ebmlSize", () => {
    it.each([
        [0, [0x80]],
        [126, [0xfe]],
        // 127 in one byte would be all ones, which means an unknown size
        [127, [0x40, 0x7f]],
        [16_382, [0x7f, 0xfe]],
        [16_383, [0x20, 0x3f, 0xff]],
        [70_000, [0x21, 0x11, 0x70]],
    ])("writes %d in as few bytes as it needs", (size, bytes) => {
        expect([...ebmlSize(size)]).toEqual(bytes);
    });

    it("refuses what isn't a size", () => {
        expect(() => ebmlSize(-1)).toThrow(RangeError);
        expect(() => ebmlSize(1.5)).toThrow(RangeError);
    });
});

describe("writeWebm", () => {
    it("writes a WebM file of one VP9 track, with its size, length and frame rate", () => {
        const file = readEbml(
            writeWebm({ codec: "V_VP9", width: 512, height: 300, frameDuration: 33_333, frames: frames(90) }),
        );

        expect(file.map((element) => element.id)).toEqual([ID.EBML, ID.Segment]);
        expect(readText(findElement(file, ID.DocType)!)).toBe("webm");
        expect(readUint(findElement(file, ID.DocTypeVersion)!)).toBe(4);
        expect(readUint(findElement(file, ID.TimestampScale)!)).toBe(1_000_000);
        expect(readFloat(findElement(file, ID.Duration)!)).toBeCloseTo(3000, 0);
        expect(readText(findElement(file, ID.CodecID)!)).toBe("V_VP9");
        expect(readUint(findElement(file, ID.DefaultDuration)!)).toBe(33_333_000);
        expect(readUint(findElement(file, ID.PixelWidth)!)).toBe(512);
        expect(readUint(findElement(file, ID.PixelHeight)!)).toBe(300);
    });

    it("keeps each frame's alpha beside it, as Matroska's alpha, naming the frame before as a reference", () => {
        const file = readEbml(
            writeWebm({ codec: "V_VP9", width: 4, height: 4, frameDuration: 33_333, frames: frames(3) }),
        );

        expect(readUint(findElement(file, ID.AlphaMode)!)).toBe(1);
        expect(readUint(findElement(file, ID.MaxBlockAdditionID)!)).toBe(1);
        const groups = findElements(file, ID.BlockGroup);
        expect(groups.map((group) => readBlock(findElement(group.children!, ID.Block)!.data))).toEqual([
            { track: 1, offset: 0, flags: 0, frame: [0] },
            { track: 1, offset: 33, flags: 0, frame: [1] },
            { track: 1, offset: 67, flags: 0, frame: [2] },
        ]);
        expect(groups.map((group) => findElement(group.children!, ID.BlockAdditional)!.data[0])).toEqual([
            255, 254, 253,
        ]);
        expect(groups.map((group) => readUint(findElement(group.children!, ID.BlockAddID)!))).toEqual([1, 1, 1]);
        // A key frame has no reference; the others name the one before, as a negative offset
        expect(
            groups.map((group) => {
                const reference = findElement(group.children!, ID.ReferenceBlock);
                return reference && new DataView(reference.data.buffer, reference.data.byteOffset).getInt16(0);
            }),
        ).toEqual([undefined, -33, -34]);
    });

    it("starts a cluster at each key frame", () => {
        const file = readEbml(
            writeWebm({ codec: "V_VP9", width: 4, height: 4, frameDuration: 33_333, frames: frames(4, [0, 2]) }),
        );
        expect(
            findElements(file, ID.Cluster).map((cluster) => findElements(cluster.children!, ID.Block).length),
        ).toEqual([2, 2]);
    });

    it("refuses a video that doesn't start with a key frame", () => {
        const video = { codec: "V_VP9", width: 4, height: 4, frameDuration: 33_333 };

        expect(() => writeWebm({ ...video, frames: [] })).toThrow(RangeError);
        expect(() => writeWebm({ ...video, frames: frames(2, [1]) })).toThrow(RangeError);
    });
});
