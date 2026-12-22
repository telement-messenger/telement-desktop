/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React, { type JSX, type MouseEvent, type ReactNode, useState } from "react";
import { ContextMenu, MenuItem } from "@vector-im/compound-web";
import {
    ArrowDownIcon,
    ArrowLeftIcon,
    ArrowRightIcon,
    ArrowUpIcon,
} from "@vector-im/compound-design-tokens/assets/web/icons";

import { _t } from "../../core/i18n/i18n";
import type { ReorderOptions } from "./useReorder";

interface ReorderMenuProps extends ReorderOptions {
    /** The menu's name for assistive technologies. */
    title: string;
    /** The list or grid, whose items have the props `useReorder` gives them. */
    children: ReactNode;
}

/**
 * The right-click menu of the items {@link useReorder} lets the user move, for people who can't drag: it moves an item by
 * one place, up or down in a list and left or right in a grid. Anything else in the list or grid keeps the browser's menu.
 */
export function ReorderMenu({ ids, onMove, columns = 1, title, children }: Readonly<ReorderMenuProps>): JSX.Element {
    const [id, setId] = useState<string>();
    const index = id === undefined ? -1 : ids.indexOf(id);
    const inGrid = columns > 1;

    const onContextMenuCapture = (event: MouseEvent): void => {
        const item = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-reorder-id]") : null;
        if (item) setId(item.dataset.reorderId);
        else event.stopPropagation();
    };

    return (
        <ContextMenu
            title={title}
            showTitle={false}
            // Alt with the arrow keys
            hasAccessibleAlternative
            trigger={<div onContextMenuCapture={onContextMenuCapture}>{children}</div>}
        >
            <MenuItem
                Icon={inGrid ? ArrowLeftIcon : ArrowUpIcon}
                label={inGrid ? _t("widget|context_menu|move_left") : _t("telement|reorder|move_up")}
                disabled={index <= 0}
                onSelect={() => onMove(ids[index], index - 1)}
            />
            <MenuItem
                Icon={inGrid ? ArrowRightIcon : ArrowDownIcon}
                label={inGrid ? _t("widget|context_menu|move_right") : _t("telement|reorder|move_down")}
                disabled={index < 0 || index === ids.length - 1}
                onSelect={() => onMove(ids[index], index + 1)}
            />
        </ContextMenu>
    );
}
