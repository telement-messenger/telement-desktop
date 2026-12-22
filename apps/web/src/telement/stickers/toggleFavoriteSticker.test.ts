/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { beforeEach, describe, expect, it, vi } from "vitest";
import { type MatrixClient, type MatrixEvent } from "matrix-js-sdk/src/matrix";

import { FAVORITE_STICKERS_EVENT_TYPE, MAX_FAVORITE_STICKERS, type StickerEntry } from "./stickerCollections";
import { accountDataClient } from "../../test/telement/accountDataClient";
import { showShortToast } from "../toast/showShortToast";
import { toggleFavoriteSticker } from "./toggleFavoriteSticker";

vi.mock("../toast/showShortToast", () => ({ showShortToast: vi.fn() }));

const entry = (name: string): StickerEntry => ({ url: `mxc://example.org/${name}`, body: name, info: {} });

describe("toggleFavoriteSticker", () => {
    let accountData: Map<string, MatrixEvent>;
    let client: MatrixClient;
    let setContent: (type: string, content: object) => void;

    const favorites = (): StickerEntry[] => accountData.get(FAVORITE_STICKERS_EVENT_TYPE)?.getContent().stickers;

    beforeEach(() => {
        vi.mocked(showShortToast).mockClear();
        ({ client, accountData, setContent } = accountDataClient());
    });

    it("adds a sticker to the favorites, then removes it, saying so each time", async () => {
        await toggleFavoriteSticker(client, entry("cat"));
        expect(favorites()).toEqual([entry("cat")]);
        expect(showShortToast).toHaveBeenLastCalledWith("Sticker added to favorites");

        await toggleFavoriteSticker(client, entry("cat"));
        expect(favorites()).toEqual([]);
        expect(showShortToast).toHaveBeenLastCalledWith("Sticker removed from favorites");
    });

    it("says when the oldest favorite made room", async () => {
        setContent(FAVORITE_STICKERS_EVENT_TYPE, {
            stickers: Array.from({ length: MAX_FAVORITE_STICKERS }, (_, index) => entry(String(index))),
        });

        await toggleFavoriteSticker(client, entry("cat"));

        expect(favorites()[0]).toEqual(entry("cat"));
        expect(showShortToast).toHaveBeenLastCalledWith("Sticker added to favorites in place of the oldest one");
    });

    it("says when the favorites couldn't be changed", async () => {
        vi.mocked(client.setAccountData).mockRejectedValueOnce(new Error("Network error"));

        await toggleFavoriteSticker(client, entry("cat"));

        expect(showShortToast).toHaveBeenLastCalledWith("Couldn't change your favorite stickers");
    });
});
