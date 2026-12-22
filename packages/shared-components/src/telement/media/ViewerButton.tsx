/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React, { type ComponentProps, type CSSProperties, type JSX } from "react";
import { IconButton } from "@vector-im/compound-web";

import { controlIconButtonProps } from "../core/controlIconButtonProps";

interface ViewerButtonProps extends Omit<ComponentProps<typeof IconButton>, "aria-label" | "tooltip" | "size"> {
    /** What the button does: its name and its tooltip. */
    label: string;
}

/** A control of the media viewers, all in one bright color, where Compound draws icon buttons in the secondary one. */
export function ViewerButton({ label, style, ...props }: Readonly<ViewerButtonProps>): JSX.Element {
    return (
        <IconButton
            tooltipPlacement="bottom"
            {...props}
            size={controlIconButtonProps.size}
            style={
                {
                    ...controlIconButtonProps.style,
                    "--cpd-color-icon-secondary": "var(--cpd-color-icon-primary)",
                    ...style,
                } as CSSProperties
            }
            aria-label={label}
            tooltip={label}
        />
    );
}
