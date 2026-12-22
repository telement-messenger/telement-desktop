/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React, { type JSX, useId, useState } from "react";
import classNames from "classnames";
import { Heading, IconButton, InlineSpinner, Menu, MenuItem } from "@vector-im/compound-web";
import {
    CloseIcon,
    DeleteIcon,
    LinkIcon,
    LockIcon,
    OverflowHorizontalIcon,
    PublicIcon,
} from "@vector-im/compound-design-tokens/assets/web/icons";

import { type ViewModel, useViewModel } from "../../../core/viewmodel";
import { _t } from "../../../core/i18n/i18n";
import { RovingTabIndexProvider, useRovingTabIndex } from "../../../core/roving";
import { StickerImage, type StickerItem } from "../StickerImage";
import { DialogFooterButton } from "../../core/DialogFooterView";
import { ExternalLink } from "../../core/ExternalLink";
import type { MediaAnimation } from "../../core/MediaAnimation";
import { moveByRow } from "../../core/moveByRow";
import { useHoverOrFocus } from "../../core/useHoverOrFocus";
import styles from "./StickerPackSheetView.module.css";

/**
 * What the sheet's main button does, given the pack's status.
 */
export type StickerPackSheetAction =
    /** Copy the pack into the user's own packs. */
    | "add"
    /** Take the pack out of the user's packs: delete their copy, or disable a pack another client enabled. */
    | "remove"
    /** Copy the legacy personal pack of older apps into Telement's packs. */
    | "move";

export interface StickerPackSheetViewSnapshot {
    /** The pack's name, or "Sticker" for a sticker whose pack can't be shown. */
    title: string;
    /** The pack's stickers; for a pack that can't be shown, its one sticker, or none for a pack link that failed. */
    stickers: StickerItem[];
    /**
     * Set when the pack can't be shown: its one sticker large, with its emoji ("" if none), why, and whether it is a
     * favorite. Without a sticker, as for a pack link that failed to load, only why shows.
     */
    single?: {
        emoji: string;
        explanation: string;
        /** Absent when there is no sticker to add to the favorites. */
        favorite?: boolean;
        /** A link to the pack elsewhere, such as on Telegram for a sticker bridged from there. */
        link?: string;
    };
    /** The main button at the bottom, if the pack has one. */
    action?: { kind: StickerPackSheetAction; label: string };
    /** A line above the main button, such as what adding a copy means. */
    note?: string;
    /** Whether the user may edit the pack, one they made. */
    canEdit: boolean;
    /** Whether the user may delete the pack, one they made, from the "…" menu. */
    canDelete: boolean;
    /** Whether the "…" menu offers to share the pack, one the user made that isn't shared. */
    canShare: boolean;
    /** Whether the "…" menu offers to copy a link to the pack, a shared one. */
    canCopyLink: boolean;
    /** Whether the "…" menu offers to stop sharing the pack, a shared one the user made. */
    canStopSharing: boolean;
    /** Whether the pack is being loaded, which shows a spinner in place of its stickers. */
    loading?: boolean;
    /** Whether clicking a sticker sends it to the chat the sheet was opened from. */
    canSend: boolean;
    /** Whether the main button's work or a menu item's is under way, which turns off all that changes the pack. */
    busy: boolean;
    animation: MediaAnimation;
}

export interface StickerPackSheetViewActions {
    close: () => void;
    /** Sends a sticker to the chat, which closes the sheet. */
    send: (stickerId: string) => void;
    /** Runs the main button's {@link StickerPackSheetViewSnapshot.action}. */
    runAction: () => void;
    editPack: () => void;
    deletePack: () => void;
    /** Shares the pack, once the user confirms that it and their Matrix ID become public. */
    sharePack: () => void;
    copyLink: () => void;
    stopSharing: () => void;
    /** Adds the one sticker of {@link StickerPackSheetViewSnapshot.single} to the favorites, or removes it. */
    toggleFavorite: () => void;
}

export type StickerPackSheetViewModel = ViewModel<StickerPackSheetViewSnapshot, StickerPackSheetViewActions>;

interface StickerPackSheetViewProps {
    vm: StickerPackSheetViewModel;
    /** The ID of the title, which names the dialog the sheet is in. */
    titleId?: string;
}

/** The header's buttons: Compound's icon button, filled at rest, at a control's size with a 20px icon. */
const headerButtonProps = {
    kind: "secondary",
    size: "var(--tl-control-size)",
    style: { padding: "var(--cpd-space-2x)" },
} as const;

/** How many stickers a row of the grid holds. */
const COLUMNS = 5;

interface SheetStickerProps {
    sticker: StickerItem;
    animation: MediaAnimation;
    onSend?: (stickerId: string) => void;
}

/** A sticker of the pack: a button that sends it, or only the image when it can't be sent from here. */
function SheetSticker({ sticker, animation, onSend }: Readonly<SheetStickerProps>): JSX.Element {
    const [active, hoverOrFocusHandlers] = useHoverOrFocus();
    const [onFocus, isTabStop, ref] = useRovingTabIndex<HTMLButtonElement>();
    const image = <StickerImage sticker={sticker} animation={animation} active={active} className={styles.image} />;
    if (!onSend) {
        return (
            <div className={styles.sticker} role="img" aria-label={sticker.label} {...hoverOrFocusHandlers}>
                {image}
            </div>
        );
    }
    return (
        <button
            ref={ref}
            type="button"
            className={classNames(styles.sticker, styles.sendable)}
            tabIndex={isTabStop ? 0 : -1}
            aria-label={sticker.label}
            onClick={() => onSend(sticker.id)}
            {...hoverOrFocusHandlers}
            onFocus={() => {
                hoverOrFocusHandlers.onFocus();
                onFocus();
            }}
        >
            {image}
        </button>
    );
}

interface SheetStickersProps extends Omit<SheetStickerProps, "sticker"> {
    stickers: StickerItem[];
    className: string;
}

/** The stickers, one Tab stop where they are buttons, whose arrow keys move the focus between them. */
function SheetStickers({ stickers, className, ...props }: Readonly<SheetStickersProps>): JSX.Element {
    return (
        <RovingTabIndexProvider
            handleLeftRight
            handleHomeEnd
            onKeyDown={(event, state) => moveByRow(event, state, COLUMNS)}
        >
            {({ onKeyDownHandler }) => (
                <div className={className} onKeyDown={onKeyDownHandler}>
                    {stickers.map((sticker) => (
                        <SheetSticker key={sticker.id} sticker={sticker} {...props} />
                    ))}
                </div>
            )}
        </RovingTabIndexProvider>
    );
}

/**
 * A sticker pack's preview, as Telegram's sheet: × at the start of its header, the pack's name in the middle and a
 * "…" menu at the end, the pack's stickers in five columns, and at the bottom the pack's main action (Add or Move as an
 * accent pill, Remove as red text) or, for a pack the user made, Edit pack. The "…" menu offers Share, Stop sharing and
 * Delete for the user's own packs, and Copy link for any shared one. Clicking a sticker sends it to the chat when
 * `canSend`. A sticker whose pack can't be shown is shown alone, large, with its emoji, why, and Add to favorites.
 */
export function StickerPackSheetView({ vm, titleId: givenTitleId }: Readonly<StickerPackSheetViewProps>): JSX.Element {
    const {
        title,
        stickers,
        single,
        action,
        note,
        canEdit,
        canDelete,
        canShare,
        canCopyLink,
        canStopSharing,
        canSend,
        busy,
        loading,
        animation,
    } = useViewModel(vm);
    const ownTitleId = useId();
    const titleId = givenTitleId ?? ownTitleId;
    const [menuOpen, setMenuOpen] = useState(false);
    const onSend = canSend ? vm.send : undefined;

    let body: JSX.Element;
    let footer: JSX.Element | null = null;
    if (loading) {
        body = (
            <div className={styles.loading}>
                <InlineSpinner aria-label={_t("common|loading")} />
            </div>
        );
    } else if (single) {
        body = (
            <div className={styles.single}>
                {stickers[0] && (
                    <SheetStickers
                        className={styles.singleSticker}
                        stickers={[stickers[0]]}
                        animation={animation}
                        onSend={onSend}
                    />
                )}
                {single.emoji && (
                    <span className={styles.singleEmoji} aria-hidden>
                        {single.emoji}
                    </span>
                )}
                <p className={styles.explanation}>{single.explanation}</p>
                {single.link && (
                    <p className={styles.explanation}>
                        <ExternalLink href={single.link}>{_t("telement|stickers|open_pack_elsewhere")}</ExternalLink>
                    </p>
                )}
            </div>
        );
        if (single.favorite !== undefined) {
            footer = (
                <div className={styles.footer}>
                    <DialogFooterButton className={styles.textButton} onClick={vm.toggleFavorite}>
                        {single.favorite
                            ? _t("telement|stickers|remove_from_favorites")
                            : _t("telement|stickers|add_to_favorites")}
                    </DialogFooterButton>
                </div>
            );
        }
    } else {
        body = <SheetStickers className={styles.grid} stickers={stickers} animation={animation} onSend={onSend} />;
        if (action || canEdit) {
            footer = (
                <div className={styles.footer}>
                    {note && <p className={styles.note}>{note}</p>}
                    {action?.kind === "remove" && (
                        <DialogFooterButton
                            destructive
                            className={styles.textButton}
                            onClick={vm.runAction}
                            disabled={busy}
                            aria-busy={busy}
                        >
                            {action.label}
                        </DialogFooterButton>
                    )}
                    {action && action.kind !== "remove" && (
                        <button
                            type="button"
                            className={styles.pill}
                            onClick={vm.runAction}
                            disabled={busy}
                            aria-busy={busy}
                        >
                            {action.label}
                        </button>
                    )}
                    {!action && canEdit && (
                        <DialogFooterButton className={styles.textButton} onClick={vm.editPack} disabled={busy}>
                            {_t("telement|stickers|edit_pack")}
                        </DialogFooterButton>
                    )}
                </div>
            );
        }
    }

    return (
        <div className={styles.sheet}>
            <div className={styles.header}>
                <IconButton {...headerButtonProps} aria-label={_t("action|close")} onClick={vm.close}>
                    <CloseIcon />
                </IconButton>
                <Heading as="h2" id={titleId} className={styles.title}>
                    {title}
                </Heading>
                {canShare || canCopyLink || canStopSharing || canDelete ? (
                    <Menu
                        open={menuOpen}
                        onOpenChange={setMenuOpen}
                        title={_t("telement|stickers|pack_options")}
                        showTitle={false}
                        align="end"
                        trigger={
                            <IconButton
                                {...headerButtonProps}
                                className={styles.optionsButton}
                                aria-label={_t("telement|stickers|pack_options")}
                                disabled={busy}
                            >
                                <OverflowHorizontalIcon />
                            </IconButton>
                        }
                    >
                        {canShare && (
                            <MenuItem
                                Icon={PublicIcon}
                                label={_t("telement|stickers|share_pack")}
                                onSelect={vm.sharePack}
                                hideChevron
                            />
                        )}
                        {canCopyLink && (
                            <MenuItem
                                Icon={LinkIcon}
                                label={_t("telement|stickers|copy_link")}
                                onSelect={vm.copyLink}
                                hideChevron
                            />
                        )}
                        {canStopSharing && (
                            <MenuItem
                                Icon={LockIcon}
                                label={_t("telement|stickers|stop_sharing_pack")}
                                onSelect={vm.stopSharing}
                                hideChevron
                            />
                        )}
                        {canDelete && (
                            <MenuItem
                                Icon={DeleteIcon}
                                label={_t("telement|stickers|delete_pack")}
                                kind="critical"
                                onSelect={vm.deletePack}
                                hideChevron
                            />
                        )}
                    </Menu>
                ) : (
                    <span className={styles.headerSpacer} />
                )}
            </div>
            {body}
            {footer}
        </div>
    );
}
