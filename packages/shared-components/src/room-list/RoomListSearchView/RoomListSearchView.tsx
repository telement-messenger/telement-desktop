/*
 * Copyright 2025 New Vector Ltd.
 *
 * SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
 * Please see LICENSE files in the repository root for full details.
 */

import React, { type JSX, type KeyboardEvent, type MouseEventHandler, useEffect, useRef } from "react";
import { IconButton } from "@vector-im/compound-web";
import ExploreIcon from "@vector-im/compound-design-tokens/assets/web/icons/explore";
import DialPadIcon from "@vector-im/compound-design-tokens/assets/web/icons/dial-pad";

import styles from "./RoomListSearchView.module.css";
import { type ViewModel, useViewModel } from "../../core/viewmodel";
import { Flex } from "../../core/utils/Flex";
import { useI18n } from "../../core/i18n/i18nContext";
import { isModifiedKeyEvent } from "../../core/VirtualizedList/virtualized-list";
import { SearchFieldView } from "../../telement/core/SearchFieldView";
import { type ChatListSearchFieldViewModel } from "../../telement/room-list/ChatListSearchView";
import { controlIconButtonProps } from "../../telement/core/controlIconButtonProps";

export interface RoomListSearchViewSnapshot {
    /**
     * Whether to display the explore button.
     */
    displayExploreButton: boolean;
    /**
     * Whether to display the dial pad button.
     */
    displayDialButton: boolean;
    /**
     * The keyboard shortcut text to display for the search action.
     * For example: "⇧⌘F" on macOS or "Ctrl+Shift+F" on other platforms.
     */
    searchShortcut: string;
}

export interface RoomListSearchViewActions {
    /**
     * Handles the click event on the dial pad button.
     */
    onDialPadClick: MouseEventHandler<HTMLButtonElement>;
    /**
     * Handles the click event on the explore button.
     */
    onExploreClick: MouseEventHandler<HTMLButtonElement>;
}

/**
 * The view model for the room list search component.
 */
export type RoomListSearchViewModel = ViewModel<RoomListSearchViewSnapshot, RoomListSearchViewActions>;

/** The strip of recent chats runs the other way in right-to-left text, and with it the arrow keys that go along it. */
const RTL_KEYS: Partial<Record<string, string>> = { ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft" };

interface RoomListSearchViewProps {
    /**
     * The view model for the room list search component.
     */
    vm: RoomListSearchViewModel;
    /**
     * Telement: the search the field drives, whose results ({@link ChatListSearchView}) take the chat list's place.
     */
    search: ChatListSearchFieldViewModel;
    /**
     * Telement: the id of the results, which the field controls.
     */
    resultsId: string;
}

/**
 * A search component to be displayed at the top of the room list.
 * The component provides search functionality, optional dial pad access, and optional room exploration.
 * Telement: the search is a real field.
 *
 * @example
 * ```tsx
 * <RoomListSearchView vm={roomListSearchViewModel} search={chatListSearchViewModel} resultsId="results" />
 * ```
 */
export function RoomListSearchView({ vm, search, resultsId }: Readonly<RoomListSearchViewProps>): JSX.Element {
    const { translate: _t } = useI18n();
    const { displayExploreButton, displayDialButton, searchShortcut } = useViewModel(vm);
    const { text, open, activeId, focusRequest } = useViewModel(search);
    const field = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (focusRequest) field.current?.focus();
    }, [focusRequest]);

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
        // With a modifier they are the app's shortcuts, such as Alt+Down for the next chat, or move the caret
        if (isModifiedKeyEvent(event)) return;
        const closing = event.key === "Escape" && text === "";
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
        if (search.onKey((rtl && RTL_KEYS[event.key]) || event.key)) {
            event.preventDefault();
            event.stopPropagation();
            // Escape in an empty field closes the search, which leaves the field too
            if (closing) event.currentTarget.blur();
        }
    };

    // A search left open, as after opening a message, closes with its text even when the field doesn't have the focus
    const releaseFocus = (): void => {
        field.current?.blur();
        search.onBlur();
    };

    return (
        <Flex
            data-testid="room-list-search"
            className={styles.view}
            role="search"
            gap="var(--cpd-space-2x)"
            align="center"
        >
            <SearchFieldView
                id="room-list-search-field"
                ref={field}
                className={styles.search}
                value={text}
                onChange={search.setQuery}
                releaseFocus={releaseFocus}
                onClick={search.openResults}
                onKeyDown={onKeyDown}
                placeholder={_t("telement|room_list|search_with_shortcut", { shortcut: searchShortcut })}
                role="combobox"
                aria-expanded={open}
                aria-controls={open ? resultsId : undefined}
                aria-activedescendant={open ? activeId : undefined}
                aria-autocomplete="list"
            />
            {/* Plain 36px icon buttons with 24px icons, transparent until hovered like the room list header's */}
            {displayDialButton && (
                <IconButton
                    {...controlIconButtonProps}
                    aria-label={_t("left_panel|open_dial_pad")}
                    onClick={vm.onDialPadClick}
                >
                    <DialPadIcon />
                </IconButton>
            )}
            {displayExploreButton && (
                <IconButton
                    {...controlIconButtonProps}
                    aria-label={_t("action|explore_rooms")}
                    onClick={vm.onExploreClick}
                >
                    <ExploreIcon />
                </IconButton>
            )}
        </Flex>
    );
}
