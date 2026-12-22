/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React, { type JSX, memo, type ReactNode, useEffect, useRef } from "react";
import classNames from "classnames";
import { InlineSpinner } from "@vector-im/compound-web";

import { type ViewModel, useViewModel } from "../../../core/viewmodel";
import { _t } from "../../../core/i18n/i18n";
import { scrollSidewaysOnWheel } from "../../core/scrollSidewaysOnWheel";
import styles from "./ChatListSearchView.module.css";

/** One result of the chat list's search. */
export interface ChatListSearchItem {
    /** Unique among the results, and the id of its row, for the field's `aria-activedescendant`. */
    id: string;
    /** The chat's, person's or room's name; for a message, its chat's. */
    title: string;
    /** A second line: a person's Matrix ID, a public room's members, a message's sender and text. */
    subtitle?: string;
    /** For a message, when it was sent, as it should show. */
    date?: string;
}

export interface ChatListSearchViewSnapshot {
    /** What the field holds, trimmed; empty before the user types. */
    query: string;
    /** Before typing: the chats opened last, as a strip of avatars. */
    recentChats: ChatListSearchItem[];
    /** Before typing: what the user picked from earlier searches, newest first. */
    recentSearches: ChatListSearchItem[];
    /** The user's own chats and direct chats that match. */
    chats: ChatListSearchItem[];
    /** People of the server's directory and public rooms that match, which aren't among {@link chats}. */
    global: ChatListSearchItem[];
    /** Whether {@link global} has more than it shows, which Show more reveals. */
    globalMore: boolean;
    globalLoading: boolean;
    /** Messages of all chats that match, newest first. */
    messages: ChatListSearchItem[];
    messagesLoading: boolean;
    /** Whether older messages match too, which load as the list scrolls to its end. */
    messagesMore: boolean;
    /** Whether the search for messages failed, or that for older ones, which {@link messages} then lacks. */
    messagesFailed: boolean;
    /** Why some messages can't be found, such as encrypted ones in a browser. */
    messagesNotice?: string;
    /** The result the arrow keys or the pointer reached, which Enter selects. */
    activeId?: string;
}

export interface ChatListSearchViewActions {
    /** Opens what a result stands for. */
    select: (id: string) => void;
    /** The pointer reached a result. */
    setActive: (id: string) => void;
    /** Shows every result of {@link ChatListSearchViewSnapshot.global}. */
    showMoreGlobal: () => void;
    /** Loads older matching messages. */
    loadMoreMessages: () => void;
    /** Searches again for the messages that failed to load. */
    retryMessages: () => void;
    /** Forgets the recent searches. */
    clearRecentSearches: () => void;
}

export type ChatListSearchViewModel = ViewModel<ChatListSearchViewSnapshot, ChatListSearchViewActions>;

/** What the chat list's search field shows of the search it drives. */
export interface ChatListSearchFieldSnapshot extends Pick<ChatListSearchViewSnapshot, "activeId"> {
    /** What the field holds as typed, spaces included; {@link ChatListSearchViewSnapshot.query} is it trimmed. */
    text: string;
    /** Whether the results show in place of the chat list. */
    open: boolean;
    /** Goes up each time something, such as ⇧⌘F, asks for the field's focus. */
    focusRequest: number;
}

export interface ChatListSearchFieldActions {
    /** The user typed in the field, or cleared it. */
    setQuery: (text: string) => void;
    /**
     * The user clicked the field, which shows the results. Focus alone, as from landmark navigation, doesn't, so that
     * the chat list stays where the keyboard expects it.
     */
    openResults: () => void;
    /** The user is done with the field: an empty search closes. */
    onBlur: () => void;
    /**
     * A key in the field. The arrow keys move through the results, Enter opens the one they reached, and Escape clears
     * the field, then closes the search. Returns whether it used the key.
     */
    onKey: (key: string) => boolean;
}

export type ChatListSearchFieldViewModel = ViewModel<ChatListSearchFieldSnapshot, ChatListSearchFieldActions>;

export interface ChatListSearchViewProps {
    vm: ChatListSearchViewModel;
    /** Draws a result's avatar at the size asked for. */
    renderAvatar: (item: ChatListSearchItem, size: string) => ReactNode;
    /** The id of the results region, which the search field controls. */
    id: string;
}

/** Keeps the focus in the search field, so that typing goes on. */
const keepFieldFocus = (event: React.MouseEvent): void => event.preventDefault();

/** An accent text button, such as the one at the end of a heading. */
function TextButton({ onClick, children }: Readonly<{ onClick: () => void; children: ReactNode }>): JSX.Element {
    return (
        <button type="button" className={styles.textButton} onClick={onClick} onMouseDown={keepFieldFocus}>
            {children}
        </button>
    );
}

/** A result the arrow keys can reach, which scrolls into view once they do. The pointer moves the same highlight. */
function Option({
    item,
    active,
    vm,
    className,
    children,
}: Readonly<{
    item: ChatListSearchItem;
    active: boolean;
    vm: ChatListSearchViewModel;
    className: string;
    children: ReactNode;
}>): JSX.Element {
    const ref = useRef<HTMLDivElement>(null);
    const pointed = useRef(false);
    useEffect(() => {
        // A result cut off at the list's edge stays under the pointer, which is about to click it
        if (active && !pointed.current) ref.current?.scrollIntoView({ block: "nearest" });
        pointed.current = false;
    }, [active]);

    const onPointerMove = (): void => {
        pointed.current = true;
        vm.setActive(item.id);
    };

    return (
        // Keys reach the options through the field (aria-activedescendant), as in a combobox
        // oxlint-disable-next-line jsx-a11y/click-events-have-key-events
        <div
            ref={ref}
            id={item.id}
            role="option"
            tabIndex={-1}
            aria-selected={active}
            className={classNames(className, { [styles.active]: active })}
            onClick={() => vm.select(item.id)}
            onMouseDown={keepFieldFocus}
            onPointerMove={active ? undefined : onPointerMove}
        >
            {children}
        </div>
    );
}

/** A result's row: its avatar, then its name with its date, and the line under it. */
const Row = memo(function Row({
    item,
    active,
    vm,
    renderAvatar,
}: Readonly<{
    item: ChatListSearchItem;
    active: boolean;
    vm: ChatListSearchViewModel;
    renderAvatar: ChatListSearchViewProps["renderAvatar"];
}>): JSX.Element {
    return (
        <Option className={styles.row} item={item} active={active} vm={vm}>
            <span className={styles.avatar}>{renderAvatar(item, "40px")}</span>
            <span className={styles.text}>
                <span className={styles.titleLine}>
                    <span className={styles.title}>{item.title}</span>
                    {item.date && <span className={styles.date}>{item.date}</span>}
                </span>
                {item.subtitle && <span className={styles.subtitle}>{item.subtitle}</span>}
            </span>
        </Option>
    );
});

/** A heading with its link, then its results as a listbox, then what follows them, such as a spinner. */
function Section({
    id,
    title,
    action,
    options,
    children,
}: Readonly<{
    id: string;
    title: string;
    action?: ReactNode;
    options: ReactNode[];
    children?: ReactNode;
}>): JSX.Element {
    return (
        <div className={styles.section}>
            <div className={styles.heading}>
                <span id={id}>{title}</span>
                {action}
            </div>
            {options.length > 0 && (
                <div role="listbox" aria-labelledby={id}>
                    {options}
                </div>
            )}
            {children}
        </div>
    );
}

/**
 * The chat list's search results, shown in its place while the search field is in use, as in Telegram for macOS. The
 * field keeps the focus and points at the active option.
 */
export function ChatListSearchView({ vm, renderAvatar, id }: Readonly<ChatListSearchViewProps>): JSX.Element {
    const snapshot = useViewModel(vm);
    const { query, activeId } = snapshot;
    const sentinel = useRef<HTMLDivElement>(null);

    // Older messages load once the end of the list comes into view
    useEffect(() => {
        const target = sentinel.current;
        if (!target || !snapshot.messagesMore || snapshot.messagesLoading) return;
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) vm.loadMoreMessages();
        });
        observer.observe(target);
        return () => observer.disconnect();
    }, [vm, snapshot.messagesMore, snapshot.messagesLoading, snapshot.messages.length]);

    const rows = (items: ChatListSearchItem[]): ReactNode[] =>
        items.map((item) => (
            <Row key={item.id} item={item} active={item.id === activeId} vm={vm} renderAvatar={renderAvatar} />
        ));

    let body: ReactNode;
    if (!query) {
        const { recentChats, recentSearches } = snapshot;
        body = (
            <>
                {recentChats.length > 0 && (
                    <div
                        ref={scrollSidewaysOnWheel}
                        className={styles.strip}
                        role="listbox"
                        aria-orientation="horizontal"
                        aria-label={_t("telement|chat_search|recent_chats")}
                    >
                        {recentChats.map((item) => (
                            <Option
                                key={item.id}
                                className={styles.peer}
                                item={item}
                                active={item.id === activeId}
                                vm={vm}
                            >
                                {renderAvatar(item, "48px")}
                                <span className={styles.peerName}>{item.title}</span>
                            </Option>
                        ))}
                    </div>
                )}
                {recentSearches.length > 0 && (
                    <Section
                        id={`${id}-recent`}
                        title={_t("telement|chat_search|recent")}
                        action={<TextButton onClick={vm.clearRecentSearches}>{_t("action|clear")}</TextButton>}
                        options={rows(recentSearches)}
                    />
                )}
                {recentChats.length === 0 && recentSearches.length === 0 && (
                    <p className={styles.empty}>{_t("telement|chat_search|hint")}</p>
                )}
            </>
        );
    } else {
        const { chats, global, globalMore, globalLoading, messages, messagesFailed, messagesNotice } = snapshot;
        // A page of the server's may hold only what the search leaves out, so the next one can still have messages
        const messagesPending = snapshot.messagesLoading || snapshot.messagesMore;
        const messagesUnknown = messagesPending || messagesFailed;
        const nothing = !chats.length && !global.length && !messages.length && !globalLoading && !messagesUnknown;
        body = (
            <>
                {nothing && (
                    <p role="status" className={styles.empty}>
                        {_t("telement|chat_search|no_results")}
                    </p>
                )}
                {chats.length > 0 && (
                    <Section id={`${id}-chats`} title={_t("telement|chat_search|chats")} options={rows(chats)} />
                )}
                {(global.length > 0 || globalLoading) && (
                    <Section
                        id={`${id}-global`}
                        title={_t("telement|chat_search|global")}
                        action={
                            globalMore && (
                                <TextButton onClick={vm.showMoreGlobal}>
                                    {_t("telement|chat_search|show_more")}
                                </TextButton>
                            )
                        }
                        options={rows(global)}
                    >
                        {globalLoading && global.length === 0 && <Loading />}
                    </Section>
                )}
                {(messages.length > 0 || messagesUnknown || messagesNotice) && (
                    <Section id={`${id}-messages`} title={_t("telement|chat_search|messages")} options={rows(messages)}>
                        {snapshot.messagesLoading && <Loading />}
                        {messagesFailed ? (
                            <div className={styles.failed}>
                                <span role="status">{_t("telement|chat_search|messages_failed")}</span>
                                <TextButton onClick={vm.retryMessages}>{_t("action|retry")}</TextButton>
                            </div>
                        ) : (
                            messagesNotice && <p className={styles.notice}>{messagesNotice}</p>
                        )}
                        <div ref={sentinel} aria-hidden="true" />
                    </Section>
                )}
            </>
        );
    }

    return (
        <div id={id} role="region" aria-label={_t("telement|chat_search|results")} className={styles.view}>
            {body}
        </div>
    );
}

function Loading(): JSX.Element {
    return (
        <div className={styles.loading}>
            <InlineSpinner aria-label={_t("common|loading")} role="progressbar" />
        </div>
    );
}
