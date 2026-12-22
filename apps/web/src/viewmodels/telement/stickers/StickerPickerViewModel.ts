/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { EMOJI } from "@matrix-org/emojibase-bindings";
import {
    BaseViewModel,
    filterEmojis,
    type StickerPickerSection,
    type StickerPickerSticker,
    type StickerPickerTab,
    type StickerPickerViewModel as StickerPickerViewModelInterface,
    type StickerPickerViewSnapshot,
} from "@element-hq/web-shared-components";
import { logger } from "matrix-js-sdk/src/logger";

import { _t } from "../../../languageHandler";
import SettingsStore from "../../../settings/SettingsStore";
import { SettingLevel } from "../../../settings/SettingLevel";
import {
    clearRecentStickers,
    removeRecentSticker,
    type StickerEntry,
    stickerEntry,
} from "../../../telement/stickers/stickerCollections";
import {
    type ImagePack,
    ImagePackSource,
    ImagePackStore,
    ImagePackStoreEvent,
} from "../../../telement/stickers/ImagePackStore";
import { moveLegacyPack } from "../../../telement/stickers/stickerPackActions";
import { normalizeEmoji, readStickerEmoji, stickerEmojiList } from "../../../telement/stickers/stickerEmoji";
import { sendSticker } from "../../../telement/stickers/sendSticker";
import { toggleFavoriteSticker } from "../../../telement/stickers/toggleFavoriteSticker";
import { showShortToast } from "../../../telement/toast/showShortToast";
import { animationMode, watchAnimationMode } from "../../../telement/media/animationMode";
import { packIcon, packsInStripOrder, stickerItem } from "./stickerItem";
import { openStickerPackSheet } from "../../../telement/stickers/StickerPackSheet";
import { openPackEditor } from "../../../telement/stickers/openPackEditor";
import { type ComposerSendOptions } from "../../../telement/composer/clearReplyAndScroll";
import { getComposerReply } from "../../../telement/composer/composerReplies";
import { type ComposerTarget } from "../../../telement/composer/useComposerTarget";

const RECENT = "recent";
const RESULTS = "results";

/** How many of the emoji a text search finds it looks for among the stickers, the most relevant first. */
const MAX_SEARCHED_EMOJI = 40;

/** A section of the grid and the sticker each of its items sends. */
interface SectionEntries {
    section: StickerPickerSection;
    entries: Map<string, StickerEntry>;
    pack?: ImagePack;
}

/**
 * View model of the composer drawer's Stickers tab: the user's favorite and recent stickers and the packs they can use
 * in the room, from {@link ImagePackStore}, kept up to date. It searches stickers by emoji and text, sends them as the
 * composer would (in its thread, as a reply), and changes the favorites and recent stickers, which it can also empty.
 */
export class StickerPickerViewModel
    extends BaseViewModel<StickerPickerViewSnapshot, ComposerTarget>
    implements StickerPickerViewModelInterface
{
    private readonly store: ImagePackStore;
    private query = "";
    private sectionEntries = new Map<string, SectionEntries>();

    public constructor(props: ComposerTarget) {
        super(props, {
            tabs: [],
            sections: [],
            query: "",
            showEncryptionNotice: false,
            animation: animationMode("Stickers.loopAnimated"),
        });
        this.store = ImagePackStore.of(props.client);
        this.update();

        this.disposables.trackListener(this.store, ImagePackStoreEvent.Update, this.update);
        this.disposables.track(
            watchAnimationMode("Stickers.loopAnimated", (animation) => this.snapshot.merge({ animation })),
        );
        const noticeWatcher = SettingsStore.watchSetting("Stickers.encryptionNoticeDismissed", null, this.update);
        this.disposables.track(() => SettingsStore.unwatchSetting(noticeWatcher));
    }

    private update = (): void => {
        const { client, room } = this.props;
        const favorites = this.store.getFavoriteStickers();
        const recent = this.store.getRecentStickers();
        const packs = packsInStripOrder(this.store.getStickerPacks(room.roomId));
        const favoriteUrls = new Set(favorites.map((entry) => entry.url));

        const toSticker = (id: string, entry: StickerEntry): StickerPickerSticker => ({
            ...stickerItem(client, id, entry),
            favorite: favoriteUrls.has(entry.url),
        });
        const listSection = (kind: "favorites" | "recent", title: string, list: StickerEntry[]): SectionEntries => {
            const entries = new Map(list.map((entry) => [entry.url, entry]));
            return {
                section: { id: kind, kind, title, stickers: [...entries].map(([url, entry]) => toSticker(url, entry)) },
                entries,
            };
        };
        const packSection = (pack: ImagePack): SectionEntries => {
            const entries = new Map(pack.stickers.map((image) => [image.shortcode, stickerEntry(image, pack)]));
            return {
                section: {
                    id: pack.key,
                    kind: "pack",
                    title: pack.name ?? _t("telement|stickers|legacy_pack_title"),
                    stickers: [...entries].map(([shortcode, entry]) => toSticker(shortcode, entry)),
                    action:
                        pack.source === ImagePackSource.Legacy ? _t("telement|stickers|move_legacy_pack") : undefined,
                },
                entries,
                pack,
            };
        };

        const all: SectionEntries[] = [
            ...(favorites.length > 0 ? [listSection("favorites", _t("telement|stickers|favorites"), favorites)] : []),
            ...(recent.length > 0 ? [listSection("recent", _t("telement|stickers|recent"), recent)] : []),
            ...packs.map(packSection),
        ];
        const shown = this.query.trim() === "" ? all : this.findMatches(all, toSticker);
        this.sectionEntries = new Map(shown.map((entries) => [entries.section.id, entries]));

        const tabs: StickerPickerTab[] = all.map(({ section, pack }) => {
            const icon = pack && packIcon(client, pack);
            return {
                id: section.id,
                kind: section.kind === "pack" ? "pack" : section.kind === "favorites" ? "favorites" : "recent",
                label: section.title ?? "",
                iconSrc: icon?.src,
                round: icon?.round,
            };
        });

        this.snapshot.merge({
            tabs,
            sections: shown.map(({ section }) => section),
            query: this.query,
            showEncryptionNotice:
                room.hasEncryptionStateEvent() && !SettingsStore.getValue("Stickers.encryptionNoticeDismissed"),
        });
    };

    /**
     * What a search finds: first the stickers whose emoji it names, or whose emoji match its words, or whose text holds
     * them, each once and with no header; then each pack whose name holds the query, whole.
     */
    private findMatches(
        all: SectionEntries[],
        toSticker: (id: string, entry: StickerEntry) => StickerPickerSticker,
    ): SectionEntries[] {
        const query = this.query.trim();
        const lowerQuery = query.toLowerCase();
        const typedEmoji = stickerEmojiList([query]);
        const wanted = new Set(
            (typedEmoji.length > 0
                ? typedEmoji
                : filterEmojis(EMOJI, lowerQuery)
                      .slice(0, MAX_SEARCHED_EMOJI)
                      .map((emoji) => emoji.unicode)
            ).map(normalizeEmoji),
        );
        const textMatches = typedEmoji.length === 0;

        const entries = new Map<string, StickerEntry>();
        for (const { entries: sectionStickers } of all) {
            for (const [, entry] of sectionStickers) {
                if (entries.has(entry.url)) continue;
                const emoji = readStickerEmoji({ body: entry.body, info: entry.info });
                const text = `${entry.body} ${entry.source?.shortcode ?? ""}`.toLowerCase();
                if (
                    emoji.some((candidate) => wanted.has(normalizeEmoji(candidate))) ||
                    (textMatches && text.includes(lowerQuery))
                ) {
                    entries.set(entry.url, entry);
                }
            }
        }

        const results: SectionEntries[] = [];
        if (entries.size > 0) {
            results.push({
                section: {
                    id: RESULTS,
                    kind: "results",
                    stickers: [...entries].map(([url, entry]) => toSticker(url, entry)),
                },
                entries,
            });
        }
        results.push(...all.filter(({ pack }) => pack?.name?.toLowerCase().includes(lowerQuery)));
        return results;
    }

    private entry(sectionId: string, stickerId: string): StickerEntry | undefined {
        return this.sectionEntries.get(sectionId)?.entries.get(stickerId);
    }

    public search = (query: string): void => {
        this.query = query;
        this.update();
    };

    /** As the composer would send now, as the docked drawer stays open while its reply changes. */
    private get sendOptions(): ComposerSendOptions {
        const { room, threadId, timelineRenderingType } = this.props;
        return { threadId, replyTo: getComposerReply(room.roomId, threadId), context: timelineRenderingType };
    }

    public send = (sectionId: string, stickerId: string): void => {
        const entry = this.entry(sectionId, stickerId);
        if (!entry) return;
        sendSticker(this.props.room, entry, this.sendOptions).catch((e) => logger.error("Failed to send a sticker", e));
        this.props.onFinished();
    };

    public toggleFavorite = (sectionId: string, stickerId: string): void => {
        const entry = this.entry(sectionId, stickerId);
        if (!entry) return;
        void toggleFavoriteSticker(this.props.client, entry);
    };

    public removeFromRecent = (stickerId: string): void => {
        const entry = this.entry(RECENT, stickerId);
        if (!entry) return;
        removeRecentSticker(this.props.client, entry.url).catch((e) =>
            logger.warn("Failed to remove a recent sticker", e),
        );
    };

    public clearRecent = (): void => {
        clearRecentStickers(this.props.client)
            .then(() => showShortToast(_t("telement|stickers|recent_cleared")))
            .catch((e) => {
                logger.warn("Failed to clear the recent stickers", e);
                showShortToast(_t("telement|stickers|recent_clear_failed"));
            });
    };

    public viewPack = (sectionId: string, stickerId: string): void => {
        const entries = this.sectionEntries.get(sectionId);
        const entry = entries?.entries.get(stickerId);
        if (!entries || !entry) return;
        const { client, room } = this.props;
        const source = entry.source;
        const pack = entries.pack ?? (source && this.store.getPack(source.room_id, source.state_key));
        const target = pack?.stickers.some((image) => image.url === entry.url)
            ? { pack }
            : {
                  sticker: entry,
                  lookup: this.store.findPackForSticker(
                      { url: entry.url, body: entry.body, info: entry.info },
                      room.roomId,
                  ),
              };
        this.props.onFinished();
        openStickerPackSheet({ client, target, sendTo: { room, ...this.sendOptions } });
    };

    public dismissEncryptionNotice = (): void => {
        this.snapshot.merge({ showEncryptionNotice: false });
        SettingsStore.setValue("Stickers.encryptionNoticeDismissed", null, SettingLevel.ACCOUNT, true).catch((e) =>
            logger.warn("Failed to remember the dismissed sticker encryption notice", e),
        );
    };

    public createPack = (): void => {
        openPackEditor(this.props.client);
    };

    public runSectionAction = (sectionId: string): void => {
        const pack = this.sectionEntries.get(sectionId)?.pack;
        if (pack?.source !== ImagePackSource.Legacy) return;
        void moveLegacyPack(this.props.client, pack);
    };
}
