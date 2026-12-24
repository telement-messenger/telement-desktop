/*
 * Copyright 2026 Element Creations Ltd.
 *
 * SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
 * Please see LICENSE files in the repository root for full details.
 */

import { isEqual } from "lodash";
import { EventType, type MatrixClient, type MatrixEvent, RelationType, type Room } from "matrix-js-sdk/src/matrix";
import {
    BaseViewModel,
    type ReactionsRowButtonReactor,
    type ReactionsRowButtonViewSnapshot,
    type ReactionsRowButtonViewModel as ReactionsRowButtonViewModelInterface,
} from "@element-hq/web-shared-components";

import { mediaFromMxc } from "../../../../../customisations/Media";
import { _t } from "../../../../../languageHandler";
import SettingsStore from "../../../../../settings/SettingsStore";
import { formatList } from "../../../../../utils/FormattingUtils";
import { getMediaVisibility } from "../../../../../utils/media/mediaVisibility";
import dis from "../../../../../dispatcher/dispatcher";
import { ReactionsRowButtonTooltipViewModel } from "./ReactionsRowButtonTooltipViewModel";
import { findReactionShortcode } from "./reactionShortcode";

/** Telement: how many people who reacted a chip shows as avatars, in place of the count, as Telegram does. */
const MAX_REACTORS_SHOWN = 3;
const REACTOR_AVATAR_SIZE_PX = 16;

export interface ReactionsRowButtonViewModelProps {
    /**
     * The Matrix client instance.
     */
    client: MatrixClient;
    /**
     * The event we're displaying reactions for.
     */
    mxEvent: MatrixEvent;
    /**
     * The reaction content / key / emoji.
     */
    content: string;
    /**
     * The count of votes for this key.
     */
    count: number;
    /**
     * The CSS class name.
     */
    className?: string;
    /**
     * A list of Matrix reaction events for this key.
     */
    reactionEvents: MatrixEvent[];
    /**
     * A possible Matrix event if the current user has voted for this type.
     */
    myReactionEvent?: MatrixEvent;
    /**
     * Whether to prevent quick-reactions by clicking on this reaction.
     */
    disabled?: boolean;
    /**
     * Whether to render custom image reactions.
     */
    customReactionImagesEnabled?: boolean;
}

export class ReactionsRowButtonViewModel
    extends BaseViewModel<ReactionsRowButtonViewSnapshot, ReactionsRowButtonViewModelProps>
    implements ReactionsRowButtonViewModelInterface
{
    private readonly tooltipVm: ReactionsRowButtonTooltipViewModel;
    private hoveredOrFocused = false;
    private static readonly getAriaLabel = (snapshot: ReactionsRowButtonViewSnapshot): string | undefined =>
        (snapshot as ReactionsRowButtonViewSnapshot & { ariaLabel?: string }).ariaLabel;

    /**
     * A thumbnail keeps the size of the download bounded, unlike the original media.
     * Without autoplay, the image only animates while hovered or focused.
     */
    private static readonly getImageSrc = (
        props: ReactionsRowButtonViewModelProps,
        hoveredOrFocused: boolean,
    ): string | undefined => {
        if (!props.customReactionImagesEnabled || !props.content.startsWith("mxc://")) return undefined;
        // Telement: hidden media include the pictures of reactions, except the user's own
        if (!props.reactionEvents.some((event) => getMediaVisibility(event, props.client))) return undefined;
        const animated = hoveredOrFocused || SettingsStore.getValue("autoplayGifs");
        return mediaFromMxc(props.content).getThumbnailOfSourceHttp(16, 16, "scale", animated) ?? undefined;
    };

    private static readonly computeSnapshot = (
        props: ReactionsRowButtonViewModelProps,
        tooltipVm: ReactionsRowButtonTooltipViewModel,
        hoveredOrFocused: boolean,
    ): ReactionsRowButtonViewSnapshot => {
        const {
            client,
            mxEvent,
            content,
            count,
            className,
            reactionEvents,
            myReactionEvent,
            disabled,
            customReactionImagesEnabled,
        } = props;

        const room = client.getRoom(mxEvent.getRoomId());
        let ariaLabel: string | undefined;
        let customReactionName = customReactionImagesEnabled ? findReactionShortcode(reactionEvents) : undefined;
        if (customReactionImagesEnabled && content.startsWith("mxc://")) {
            customReactionName ||= _t("timeline|reactions|custom_reaction_fallback_label");
        }

        if (room) {
            const senders: string[] = [];
            for (const reactionEvent of reactionEvents) {
                const member = room.getMember(reactionEvent.getSender()!);
                senders.push(member?.name || reactionEvent.getSender()!);
            }

            const reactors = formatList(senders, 6);
            if (content) {
                ariaLabel = _t("timeline|reactions|label", {
                    reactors,
                    content: customReactionName || content,
                });
            } else {
                ariaLabel = reactors;
            }
        }

        const imageSrc = ReactionsRowButtonViewModel.getImageSrc(props, hoveredOrFocused);
        const imageAlt = imageSrc ? customReactionName : undefined;

        const snapshot = {
            // Telement: a picture that doesn't show has its name instead of its mxc:// address
            content: (content.startsWith("mxc://") && customReactionName) || content,
            count,
            className,
            ariaLabel,
            isSelected: !!myReactionEvent,
            isDisabled: !!disabled,
            imageSrc,
            imageAlt,
            tooltipVm,
            reactors: room
                ? ReactionsRowButtonViewModel.computeReactors(
                      client,
                      room,
                      reactionEvents,
                      SettingsStore.getValue("lowBandwidth"),
                  )
                : undefined,
        };

        return snapshot;
    };

    /**
     * Telement: the people who reacted, while there are few enough for their avatars to stand in for the count, as in
     * Telegram. In low bandwidth mode they show initials only, as other avatars do.
     */
    private static computeReactors(
        client: MatrixClient,
        room: Room,
        reactionEvents: MatrixEvent[],
        lowBandwidth: boolean,
    ): ReactionsRowButtonReactor[] | undefined {
        if (reactionEvents.length === 0 || reactionEvents.length > MAX_REACTORS_SHOWN) return undefined;

        return reactionEvents.map((event) => {
            const userId = event.getSender()!;
            const member = room.getMember(userId);
            const mxcAvatarUrl = lowBandwidth ? undefined : member?.getMxcAvatarUrl();
            return {
                id: userId,
                name: member?.name || userId,
                avatarUrl: mxcAvatarUrl
                    ? (mediaFromMxc(mxcAvatarUrl, client).getThumbnailOfSourceHttp(
                          REACTOR_AVATAR_SIZE_PX,
                          REACTOR_AVATAR_SIZE_PX,
                          "crop",
                      ) ?? undefined)
                    : undefined,
            };
        });
    }

    public constructor(props: ReactionsRowButtonViewModelProps) {
        const tooltipVm = new ReactionsRowButtonTooltipViewModel({
            client: props.client,
            mxEvent: props.mxEvent,
            content: props.content,
            reactionEvents: props.reactionEvents,
            customReactionImagesEnabled: props.customReactionImagesEnabled,
        });
        super(props, ReactionsRowButtonViewModel.computeSnapshot(props, tooltipVm, false));
        this.tooltipVm = tooltipVm;
        this.disposables.track(tooltipVm);
        if (props.content.startsWith("mxc://")) {
            // Telement: the picture hides and shows with the room's other media
            const watcher = SettingsStore.watchSetting("mediaPreviewConfig", props.mxEvent.getRoomId() ?? null, () =>
                this.updateSnapshot(),
            );
            this.disposables.track(() => SettingsStore.unwatchSetting(watcher));
        }
    }

    private setSnapshot(nextSnapshot: ReactionsRowButtonViewSnapshot): void {
        const currentSnapshot = this.snapshot.current;

        if (
            nextSnapshot.content === currentSnapshot.content &&
            nextSnapshot.count === currentSnapshot.count &&
            ReactionsRowButtonViewModel.getAriaLabel(nextSnapshot) ===
                ReactionsRowButtonViewModel.getAriaLabel(currentSnapshot) &&
            nextSnapshot.isSelected === currentSnapshot.isSelected &&
            nextSnapshot.isDisabled === currentSnapshot.isDisabled &&
            nextSnapshot.imageSrc === currentSnapshot.imageSrc &&
            nextSnapshot.imageAlt === currentSnapshot.imageAlt &&
            isEqual(nextSnapshot.reactors, currentSnapshot.reactors)
        ) {
            return;
        }

        this.snapshot.set(nextSnapshot);
    }

    public setReactionData(
        content: string,
        reactionEvents: MatrixEvent[],
        customReactionImagesEnabled?: boolean,
    ): void {
        this.props = { ...this.props, content, reactionEvents, customReactionImagesEnabled };

        this.tooltipVm.setProps({ content, reactionEvents, customReactionImagesEnabled });
        this.updateSnapshot();
    }

    private updateSnapshot(): void {
        this.setSnapshot(
            ReactionsRowButtonViewModel.computeSnapshot(this.props, this.tooltipVm, this.hoveredOrFocused),
        );
    }

    public setCount(count: number): void {
        this.props = { ...this.props, count };
        this.snapshot.merge({ count });
    }

    public setMyReactionEvent(myReactionEvent?: MatrixEvent): void {
        this.props = { ...this.props, myReactionEvent };
        this.snapshot.merge({ isSelected: !!myReactionEvent });
    }

    public setDisabled(disabled?: boolean): void {
        this.props = { ...this.props, disabled };
        this.snapshot.merge({ isDisabled: !!disabled });
    }

    public setHoveredOrFocused = (hoveredOrFocused: boolean): void => {
        this.hoveredOrFocused = hoveredOrFocused;
        this.snapshot.merge({ imageSrc: ReactionsRowButtonViewModel.getImageSrc(this.props, hoveredOrFocused) });
    };

    public onClick = (): void => {
        const { client, mxEvent, myReactionEvent, content, disabled } = this.props;
        if (disabled) return;

        if (myReactionEvent) {
            void client.redactEvent(mxEvent.getRoomId()!, myReactionEvent.getId()!);
            return;
        }

        void client.sendEvent(mxEvent.getRoomId()!, EventType.Reaction, {
            "m.relates_to": {
                rel_type: RelationType.Annotation,
                event_id: mxEvent.getId()!,
                key: content,
            },
        });
        dis.dispatch({ action: "message_sent" });
    };
}
