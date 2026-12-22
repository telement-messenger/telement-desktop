/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React, { type JSX, type MouseEvent, type ReactNode } from "react";
import classNames from "classnames";

import { clamp } from "../../../core/utils/numbers";
import { leaveFocusOnRemoval } from "../../core/leaveFocus";
import styles from "./MediaDownloadProgressView.module.css";

/** Props for {@link ProgressDisc}. */
interface ProgressDiscProps {
    /**
     * `large`: a 48px dark disc over a picture's placeholder. `small`: in place of a player's 32px play button, in
     * its colors.
     */
    size?: "large" | "small";
    /** What a click does. */
    label: string;
    /** The glyph in the middle. */
    icon: ReactNode;
    /** The ring: its name, and how far it has filled, from 0 to 1. Without a value it spins, without a ring it hides. */
    ring?: { label: string; value?: number };
    onClick: () => void;
}

/** The ring's radius in each size: 4px inside a large disc's edge and 3px inside a small one's, on a 2px line. */
const RADIUS = { large: 20, small: 13 };
const BOX = { large: 48, small: 32 };

/** Telegram's round button of a file that downloads or uploads, inside the ring that shows how far it has come. */
export function ProgressDisc({ size = "large", label, icon, ring, onClick }: Readonly<ProgressDiscProps>): JSX.Element {
    const radius = RADIUS[size];
    const box = BOX[size];
    const circumference = 2 * Math.PI * radius;
    // An unknown size spins a quarter of the ring
    const filled = ring?.value === undefined ? 0.25 : clamp(ring.value, 0, 1);

    return (
        <span ref={leaveFocusOnRemoval} className={classNames(styles.root, styles[size])}>
            <button
                type="button"
                className={styles.button}
                aria-label={label}
                // The disc sits in a picture's link or a player's region: its click is its own
                onClick={(ev: MouseEvent): void => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    onClick();
                }}
            >
                {icon}
            </button>
            {ring && (
                <svg
                    className={classNames(styles.ring, { [styles.indeterminate]: ring.value === undefined })}
                    viewBox={`0 0 ${box} ${box}`}
                    role="progressbar"
                    aria-label={ring.label}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={ring.value === undefined ? undefined : Math.round(filled * 100)}
                >
                    <circle
                        className={styles.arc}
                        cx={box / 2}
                        cy={box / 2}
                        r={radius}
                        strokeDasharray={circumference}
                        strokeDashoffset={circumference * (1 - filled)}
                    />
                </svg>
            )}
        </span>
    );
}
