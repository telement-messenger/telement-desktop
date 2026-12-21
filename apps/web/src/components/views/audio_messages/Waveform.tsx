/*
Copyright 2024 New Vector Ltd.
Copyright 2021 The Matrix.org Foundation C.I.C.

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE files in the repository root for full details.
*/

import React, { createRef, type CSSProperties } from "react";
import classNames from "classnames";

interface WaveformCSSProperties extends CSSProperties {
    "--barHeight": number;
}

interface IProps {
    relHeights: number[]; // relative heights (0-1)
    progress: number; // percent complete, 0-1, default 100%
}

interface IState {
    /** Telement: how many bars fit in the waveform's width, once measured. */
    fittingBars?: number;
}

/** Telement: the width a bar takes, 2px with 1px of margin on either side. */
const BAR_STEP = 4;

/**
 * Telement: `count` bars for the heights, each the highest of the samples it stands for, so that a waveform narrower
 * than all of them shows the whole recording rather than its start.
 */
function fitBars(heights: number[], count: number): number[] {
    if (heights.length <= count) return heights;
    return Array.from({ length: count }, (_, bar) => {
        const start = Math.floor((bar * heights.length) / count);
        const end = Math.max(start + 1, Math.floor(((bar + 1) * heights.length) / count));
        return Math.max(...heights.slice(start, end));
    });
}

/**
 * A simple waveform component. This renders bars (centered vertically) for each
 * height provided in the component properties. Updating the properties will update
 * the rendered waveform.
 *
 * For CSS purposes, a mx_Waveform_bar_100pct class is added when the bar should be
 * "filled", as a demonstration of the progress property.
 */
export default class Waveform extends React.PureComponent<IProps, IState> {
    public static defaultProps = {
        progress: 1,
    };

    public state: IState = {};
    private readonly container = createRef<HTMLDivElement>();
    private resizeObserver?: ResizeObserver;

    // Telement: the bars fit the waveform's width, as in Telegram, rather than being cut off at its end
    public componentDidMount(): void {
        if (!this.container.current || typeof ResizeObserver === "undefined") return;
        this.resizeObserver = new ResizeObserver(this.measure);
        this.resizeObserver.observe(this.container.current);
    }

    public componentWillUnmount(): void {
        this.resizeObserver?.disconnect();
    }

    private measure = (): void => {
        const width = this.container.current?.clientWidth;
        if (!width) return;
        this.setState({ fittingBars: Math.max(1, Math.floor(width / BAR_STEP)) });
    };

    public render(): React.ReactNode {
        const { fittingBars } = this.state;
        const relHeights = fittingBars ? fitBars(this.props.relHeights, fittingBars) : this.props.relHeights;
        return (
            <div className="mx_Waveform" ref={this.container}>
                {relHeights.map((h, i) => {
                    const progress = this.props.progress;
                    const isCompleteBar = i / relHeights.length <= progress && progress > 0;
                    const classes = classNames({
                        mx_Waveform_bar: true,
                        mx_Waveform_bar_100pct: isCompleteBar,
                    });
                    return (
                        <span
                            // oxlint-disable-next-line react/no-array-index-key
                            key={i}
                            style={
                                {
                                    "--barHeight": h,
                                } as WaveformCSSProperties
                            }
                            className={classes}
                        />
                    );
                })}
            </div>
        );
    }
}
