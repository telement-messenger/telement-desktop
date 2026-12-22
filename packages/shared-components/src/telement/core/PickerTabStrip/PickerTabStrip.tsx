/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React, { type JSX, type KeyboardEvent, type ReactNode, useEffect, useRef } from "react";
import classNames from "classnames";
import { IconButton, Tooltip } from "@vector-im/compound-web";

import { controlIconButtonProps } from "../controlIconButtonProps";
import { scrollSidewaysOnWheel } from "../scrollSidewaysOnWheel";
import styles from "./PickerTabStrip.module.css";

/**
 * A tab of a picker's strip.
 */
export interface PickerTab {
    id: string;
    /** The tab's name for assistive technologies, and its tooltip unless {@link PickerTab.showTitle} is false. */
    label: string;
    icon: ReactNode;
    /** Whether the icon is an outline glyph, in an icon button's colors, rather than an image or an emoji. */
    glyph?: boolean;
    /** Whether the label shows as the tab's tooltip, as it does by default. */
    showTitle?: boolean;
}

/**
 * A button after a picker's tabs, an outline glyph like theirs.
 */
export interface PickerStripButton {
    label: string;
    icon: ReactNode;
    onClick: () => void;
}

interface PickerTabStripProps {
    tabs: PickerTab[];
    selectedTab?: string;
    onTabSelected: (id: string) => void;
    /** The ID of what the tabs fill or scroll, while there is one. */
    controlsId?: string;
    /** The strip's name for assistive technologies. */
    ariaLabel: string;
    /** A button after the tabs that stays in view while they scroll, such as "Create a pack". */
    endButton?: PickerStripButton;
}

const TAB_KEYS: Record<string, (index: number, count: number) => number> = {
    ArrowLeft: (index, count) => (index - 1 + count) % count,
    ArrowRight: (index, count) => (index + 1) % count,
    Home: () => 0,
    End: (_index, count) => count - 1,
};

/**
 * The strip at the top of a picker in the composer's drawer, as in Telegram: tabs scrolling sideways when they don't
 * fit, and a button after them that stays in view. The selected tab is marked with the emoji picker's line; arrow keys,
 * Home and End move between tabs.
 */
export function PickerTabStrip({
    tabs,
    selectedTab,
    onTabSelected,
    controlsId,
    ariaLabel,
    endButton,
}: Readonly<PickerTabStripProps>): JSX.Element {
    const stripRef = useRef<HTMLElement>(null);
    // Only one tab takes the focus from Tab and the drawer's focus lock: the selected one, else the first
    const focusableTab = tabs.some((tab) => tab.id === selectedTab) ? selectedTab : tabs[0]?.id;

    useEffect(() => {
        stripRef.current
            ?.querySelector("[aria-selected=true]")
            ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }, [selectedTab]);

    useEffect(() => scrollSidewaysOnWheel(stripRef.current), []);

    const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
        const move = TAB_KEYS[event.key];
        if (!move || tabs.length === 0) return;
        event.preventDefault();
        event.stopPropagation();
        const index = tabs.findIndex((tab) => tab.id === focusableTab);
        const next = move(Math.max(index, 0), tabs.length);
        onTabSelected(tabs[next].id);
        event.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")[next].focus();
    };

    return (
        <div className={styles.strip}>
            <nav
                ref={stripRef}
                className={classNames(styles.tabs, { [styles.tabsBeforeButton]: endButton !== undefined })}
                role="tablist"
                aria-label={ariaLabel}
                onKeyDown={onKeyDown}
            >
                {tabs.map((tab) => {
                    const selected = tab.id === selectedTab;
                    return (
                        <Tooltip key={tab.id} label={tab.label} disabled={tab.showTitle === false}>
                            <button
                                type="button"
                                role="tab"
                                className={classNames(styles.tab, {
                                    [styles.selected]: selected,
                                    [styles.glyph]: tab.glyph,
                                })}
                                aria-selected={selected}
                                aria-controls={controlsId}
                                tabIndex={tab.id === focusableTab ? 0 : -1}
                                // The drawer's focus lock focuses this, leaving the search field at rest
                                data-autofocus={tab.id === focusableTab || undefined}
                                onClick={() => onTabSelected(tab.id)}
                            >
                                {tab.icon}
                            </button>
                        </Tooltip>
                    );
                })}
            </nav>
            {endButton && (
                <IconButton
                    {...controlIconButtonProps}
                    className={styles.endButton}
                    tooltip={endButton.label}
                    onClick={endButton.onClick}
                >
                    {endButton.icon}
                </IconButton>
            )}
        </div>
    );
}
