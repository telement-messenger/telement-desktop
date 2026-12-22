/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import React from "react";
import userEvent from "@testing-library/user-event";
import { render, screen, waitFor, within } from "@test-utils";
import { beforeAll, describe, expect, it, onTestFinished, vi } from "vitest";
import { page } from "vitest/browser";
// The layout assertions need the real spacing tokens, Compound's pill radius and Telement's radius tokens
import "@vector-im/compound-design-tokens/assets/web/css/compound-design-tokens.css";
import "../../tokens.css";

import {
    StickerPackEditorView,
    type StickerPackEditorSticker,
    type StickerPackEditorViewActions,
    type StickerPackEditorViewModel,
    type StickerPackEditorViewSnapshot,
} from "./StickerPackEditorView";
import { ballVideoSticker, emojiImage, emojiStickers, MOOD_STICKERS } from "../stickers-mock";
import { TestViewModel } from "../../../test/utils/TestViewModel";
import { drag } from "../../../test/utils/drag";
import { installCompoundWebLayer } from "../../../test/utils/compoundWebLayer";
import { contrast, textBox, tokenColor } from "../../../test/utils/styles";

const IDS = MOOD_STICKERS.map((sticker) => sticker.id);

const SNAPSHOT: StickerPackEditorViewSnapshot = {
    name: "Work moods",
    iconSrc: emojiImage("😀"),
    hasOwnIcon: true,
    iconBusy: false,
    stickers: MOOD_STICKERS,
    maxEmoji: 20,
    recentEmoji: [],
    canAdd: true,
    note: {
        text: "7 of 120 stickers. Drop images or animations here. Drag a sticker to move it, or use Alt and the arrow keys.",
        kind: "default",
    },
    canDelete: true,
    canSave: true,
    busy: false,
    animation: "loop",
};

class TestEditorViewModel extends TestViewModel<StickerPackEditorViewSnapshot> implements StickerPackEditorViewModel {
    public readonly setName = vi.fn<StickerPackEditorViewActions["setName"]>();
    public readonly changeIcon = vi.fn<StickerPackEditorViewActions["changeIcon"]>();
    public readonly resetIcon = vi.fn();
    public readonly addFiles = vi.fn<StickerPackEditorViewActions["addFiles"]>();
    public readonly selectSticker = vi.fn<StickerPackEditorViewActions["selectSticker"]>();
    public readonly addEmoji = vi.fn<StickerPackEditorViewActions["addEmoji"]>();
    public readonly removeEmoji = vi.fn<StickerPackEditorViewActions["removeEmoji"]>();
    public readonly moveSticker = vi.fn<StickerPackEditorViewActions["moveSticker"]>();
    public readonly removeSticker = vi.fn<StickerPackEditorViewActions["removeSticker"]>();
    public readonly deletePack = vi.fn();
    public readonly save = vi.fn();
}

const renderEditor = (changes: Partial<StickerPackEditorViewSnapshot> = {}) => {
    const vm = new TestEditorViewModel({ ...SNAPSHOT, ...changes });
    // The 640px dialog's content, on its 24px edge
    const result = render(
        <div style={{ width: 592 }}>
            <StickerPackEditorView vm={vm} />
        </div>,
    );
    return { vm, ...result };
};

const tile = (emoji: string): HTMLElement => screen.getByRole("button", { name: emoji });

function dataTransfer(files: File[] = []): DataTransfer {
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(file);
    return transfer;
}

describe("StickerPackEditorView", () => {
    installCompoundWebLayer();
    beforeAll(async () => {
        // A window as wide as the app's, which has room for the popover beside the dialog
        await page.viewport(1024, 768);
    });

    it("shows the 64px icon beside the name, then the Add tile and the stickers five a row", async () => {
        const { vm } = renderEditor();

        const icon = screen.getByRole("button", { name: "Change the pack's icon" }).getBoundingClientRect();
        const name = screen.getByRole("textbox", { name: "Name" });
        const field = name.parentElement!.getBoundingClientRect();
        expect([icon.width, icon.height]).toEqual([64, 64]);
        expect(field.height).toBe(36);
        expect(field.left - icon.right).toBe(16);
        expect(field.top + field.height / 2).toBe(icon.top + icon.height / 2);
        expect(name).toHaveValue("Work moods");

        const add = screen.getByRole("button", { name: "Add" }).getBoundingClientRect();
        const tiles = MOOD_STICKERS.map((sticker) => tile(sticker.label).getBoundingClientRect());
        // 592px across five columns 8px apart
        expect([add.width, add.height]).toEqual([112, 112]);
        expect(tiles[0].left - add.right).toBe(8);
        expect(tiles.slice(0, 4).every((rect) => rect.top === add.top)).toBe(true);
        expect([tiles[4].left, tiles[4].top]).toEqual([add.left, add.bottom + 8]);
        expect(add.top - icon.bottom).toBe(16);
        // No note unless there is something to say
        expect(screen.queryByRole("note")).toBeNull();

        await userEvent.type(name, "!");
        expect(vm.setName).toHaveBeenLastCalledWith("Work moods!");
    });

    it("puts each sticker's first emoji in its tile's corner", () => {
        renderEditor({ stickers: [{ ...MOOD_STICKERS[0], emoji: ["😀", "🙂"], label: "😀 🙂" }] });

        const button = tile("😀 🙂");
        const badge = within(button).getByText("😀");
        const box = button.getBoundingClientRect();
        const corner = badge.getBoundingClientRect();
        expect([corner.width, corner.height]).toEqual([24, 24]);
        expect([box.right - corner.right, box.bottom - corner.bottom]).toEqual([6, 6]);
        expect(within(button).queryByText("🙂")).toBeNull();
    });

    it("marks a sticker without emoji in red, with a mark in its corner, as needing one", () => {
        const hedgehog: StickerPackEditorSticker = {
            ...emojiStickers(["🦔"])[0],
            id: "new-0",
            label: "Sticker",
            emoji: [],
            status: "ready",
            needsEmoji: true,
        };
        renderEditor({ stickers: [MOOD_STICKERS[0], hedgehog] });

        const marked = tile("Sticker");
        expect(marked).toHaveAccessibleDescription("Needs an emoji");
        expect(getComputedStyle(marked).borderColor).toBe(tokenColor("--cpd-color-border-critical-primary"));
        const mark = marked.querySelector("[aria-hidden] svg")!.getBoundingClientRect();
        const box = marked.getBoundingClientRect();
        // The 20px mark in the middle of the emoji's 24px circle, 6px from the tile's bottom end
        expect([mark.width, box.right - mark.right, box.bottom - mark.bottom]).toEqual([20, 8, 8]);

        const fine = tile("😀");
        expect(fine).not.toHaveAccessibleDescription();
        expect(getComputedStyle(fine).borderColor).not.toBe(getComputedStyle(marked).borderColor);
    });

    it("adds images picked with the Add tile or dropped anywhere on the editor", async () => {
        const { vm, container } = renderEditor();
        const files = [
            new File(["a"], "a.png", { type: "image/png" }),
            new File(["b"], "b.gif", { type: "image/gif" }),
        ];

        const [input] = container.querySelectorAll<HTMLInputElement>("input[type=file][multiple]");
        expect(input).toHaveAttribute("accept", "image/png,image/webp,image/gif,video/webm,.webm,.tgs");
        await userEvent.upload(input, files);
        expect(vm.addFiles).toHaveBeenLastCalledWith(files);

        // Such as on the line under the grid, which says to drop them there
        const note = screen.getByText(SNAPSHOT.note.text);
        drag("dragover", note, dataTransfer(files));
        expect(screen.getByRole("button", { name: "Add" }).className).toMatch(/filesOver/);
        drag("drop", note, dataTransfer(files));
        expect(vm.addFiles).toHaveBeenCalledTimes(2);
        expect(vm.addFiles.mock.lastCall?.[0].map((file) => file.name)).toEqual(["a.png", "b.gif"]);
    });

    it("takes no more images once the pack is full, nor leaves them to the browser, which would open them", () => {
        const { vm } = renderEditor({ canAdd: false });
        const grid = screen.getByRole("list", { name: "Stickers" });
        const transfer = dataTransfer([new File(["a"], "a.png")]);
        let prevented = false;
        document.addEventListener("dragover", (event) => (prevented = event.defaultPrevented), { once: true });

        expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
        drag("dragover", grid, transfer);
        expect(prevented).toBe(true);
        expect(transfer.dropEffect).toBe("none");
        drag("drop", grid, transfer);
        expect(vm.addFiles).not.toHaveBeenCalled();
    });

    it("opens a menu under the icon, whose Change icon picks an image for it", async () => {
        const { vm, container } = renderEditor();
        const input = container.querySelector<HTMLInputElement>("input[type=file]:not([multiple])")!;
        expect(input).toHaveAttribute("accept", "image/png,image/webp,image/gif");
        const pick = vi.spyOn(input, "click").mockImplementation(() => {});

        const icon = screen.getByRole("button", { name: "Change the pack's icon" });
        await userEvent.click(icon);
        const menu = screen.getByRole("menu", { name: "Change the pack's icon" });
        const items = within(menu).getAllByRole("menuitem");
        expect(items.map((item) => item.textContent)).toEqual(["Change icon", "Use first sticker"]);
        // Under the icon, from its start
        const box = menu.getBoundingClientRect();
        const iconBox = icon.getBoundingClientRect();
        expect(box.top).toBeGreaterThanOrEqual(iconBox.bottom);
        expect(box.left).toBe(iconBox.left);

        await userEvent.click(within(menu).getByRole("menuitem", { name: "Change icon" }));
        expect(pick).toHaveBeenCalled();
        expect(screen.queryByRole("menu")).toBeNull();

        const file = new File(["a"], "icon.png", { type: "image/png" });
        await userEvent.upload(input, file);
        expect(vm.changeIcon).toHaveBeenCalledWith(file);
    });

    it("goes back to the first sticker from the icon's menu, which it offers only for an icon of the pack's own", async () => {
        const { vm } = renderEditor();

        await userEvent.click(screen.getByRole("button", { name: "Change the pack's icon" }));
        await userEvent.click(screen.getByRole("menuitem", { name: "Use first sticker" }));
        expect(vm.resetIcon).toHaveBeenCalled();

        vm.update({ hasOwnIcon: false, iconSrc: MOOD_STICKERS[0].src });
        await userEvent.click(screen.getByRole("button", { name: "Change the pack's icon" }));
        expect(screen.getByRole("menuitem", { name: "Use first sticker" })).toBeDisabled();
        expect(screen.getByRole("menuitem", { name: "Change icon" })).toBeEnabled();
    });

    it("moves a sticker dropped on another, before or after it by the half it lands on", () => {
        const { vm } = renderEditor();
        const transfer = dataTransfer();
        const target = tile("🤔");
        const box = target.getBoundingClientRect();

        drag("dragstart", tile("😂"), transfer);
        drag("dragover", target, transfer, { clientX: box.right - 4, clientY: box.top + 4 });
        expect(target).toHaveAttribute("data-drop-position", "after");
        drag("drop", target, transfer, { clientX: box.right - 4, clientY: box.top + 4 });
        // From index 1 to after index 5, which is index 5 once it has left its place
        expect(vm.moveSticker).toHaveBeenCalledWith(IDS[1], 5);
        expect(target).not.toHaveAttribute("data-drop-position");

        const other = dataTransfer();
        const first = tile("😀").getBoundingClientRect();
        drag("dragstart", tile("😴"), other);
        drag("dragover", tile("😀"), other, { clientX: first.left + 4, clientY: first.top + 4 });
        expect(tile("😀")).toHaveAttribute("data-drop-position", "before");
        drag("drop", tile("😀"), other, { clientX: first.left + 4, clientY: first.top + 4 });
        expect(vm.moveSticker).toHaveBeenLastCalledWith(IDS[6], 0);
    });

    it("moves the focused sticker with Alt and the arrow keys, and the focus with the arrow keys", async () => {
        const { vm } = renderEditor();

        tile("😂").focus();
        await userEvent.keyboard("{Alt>}{ArrowRight}{/Alt}");
        expect(vm.moveSticker).toHaveBeenLastCalledWith(IDS[1], 2);
        await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
        expect(vm.moveSticker).toHaveBeenLastCalledWith(IDS[1], 6);

        // The Add tile comes first, so 😂 is the row's third
        await userEvent.keyboard("{ArrowRight}");
        expect(tile("🤣")).toHaveFocus();
        await userEvent.keyboard("{ArrowLeft}{ArrowDown}");
        expect(tile("😴")).toHaveFocus();
        await userEvent.keyboard("{ArrowUp}{ArrowLeft}{ArrowLeft}");
        expect(screen.getByRole("button", { name: "Add" })).toHaveFocus();
    });

    it("follows the stickers' new order with the arrow keys once one has moved", async () => {
        const { vm } = renderEditor();
        vm.moveSticker.mockImplementation(() =>
            vm.update({ stickers: [MOOD_STICKERS[1], MOOD_STICKERS[0], ...MOOD_STICKERS.slice(2)] }),
        );

        tile("😀").focus();
        await userEvent.keyboard("{Alt>}{ArrowRight}{/Alt}");
        expect(tile("😀")).toHaveFocus();
        await userEvent.keyboard("{ArrowRight}");
        expect(tile("🤣")).toHaveFocus();
        await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
        expect(tile("😂")).toHaveFocus();
    });

    it("moves a sticker left or right from its right-click menu, whose order the arrow keys then follow", async () => {
        const { vm } = renderEditor({ selectedId: IDS[1] });
        vm.selectSticker.mockImplementation((selectedId) => vm.update({ selectedId }));
        vm.moveSticker.mockImplementation(() =>
            vm.update({ stickers: [MOOD_STICKERS[1], MOOD_STICKERS[0], ...MOOD_STICKERS.slice(2)] }),
        );
        expect(tile("😀")).toHaveAttribute("aria-keyshortcuts", expect.stringContaining("Alt+ArrowRight"));

        await userEvent.pointer({ keys: "[MouseRight]", target: tile("😀") });
        const menu = await screen.findByRole("menu", { name: "Sticker options" });
        // It takes the place of the emoji popover
        expect(screen.queryByRole("dialog", { name: "The sticker's emoji" })).toBeNull();
        expect(within(menu).getByRole("menuitem", { name: "Move left" })).toBeDisabled();
        await userEvent.click(within(menu).getByRole("menuitem", { name: "Move right" }));

        expect(vm.moveSticker).toHaveBeenCalledWith(IDS[0], 1);
        await waitFor(() => expect(tile("😀")).toHaveFocus());
        await userEvent.keyboard("{ArrowRight}");
        expect(tile("🤣")).toHaveFocus();
    });

    it("keeps the note and the footer at the dialog's bottom, and a tile the keys reach or move clear of them", async () => {
        const stickers = Array.from({ length: 8 }, (_, batch) =>
            MOOD_STICKERS.map((sticker) => ({
                ...sticker,
                id: `${batch}-${sticker.id}`,
                label: `${sticker.label} ${batch}`,
            })),
        ).flat();
        const vm = new TestEditorViewModel({ ...SNAPSHOT, stickers });
        vm.moveSticker.mockImplementation((id, index) => {
            const moved = vm.getSnapshot().stickers.filter((sticker) => sticker.id !== id);
            moved.splice(
                index,
                0,
                stickers.find((sticker) => sticker.id === id)!,
            );
            vm.update({ stickers: moved });
        });
        render(
            // The app's dialog, which scrolls as a whole inside its padding
            <div
                data-testid="dialog"
                style={{
                    boxSizing: "border-box",
                    width: 640,
                    height: 480,
                    padding: "16px 24px 24px",
                    overflowY: "auto",
                }}
            >
                <StickerPackEditorView vm={vm} />
            </div>,
        );
        const dialog = screen.getByTestId("dialog");
        const note = screen.getByText(/^7 of 120 stickers/);
        const done = screen.getByRole("button", { name: "Done" });
        const bottomEdge = dialog.getBoundingClientRect().bottom;
        const fromBottom = (): number[] => [note, done].map((part) => bottomEdge - part.getBoundingClientRect().bottom);

        const atTop = fromBottom();
        // The label's line on the 24px edge, its button reaching 12px further
        expect(atTop[1]).toBe(12);
        const covered = document.elementFromPoint(dialog.getBoundingClientRect().left + 100, bottomEdge - 4)!;
        expect(covered.closest("li")).toBeNull();

        const clearOfNote = (label: string): void => {
            expect(tile(label)).toHaveFocus();
            expect(tile(label).getBoundingClientRect().bottom).toBeLessThan(note.getBoundingClientRect().top);
        };
        tile("😀 0").focus();
        await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}");
        clearOfNote("😴 2");
        await userEvent.keyboard("{Alt>}{ArrowDown}{ArrowDown}{/Alt}");
        await waitFor(() => clearOfNote("😴 2"));

        dialog.scrollTop = dialog.scrollHeight;
        // Within the pixel the scroll position is rounded by
        for (const [index, distance] of fromBottom().entries())
            expect(Math.abs(distance - atTop[index])).toBeLessThan(1);
        expect(note.getBoundingClientRect().top - tile("😴 7").getBoundingClientRect().bottom).toBeGreaterThanOrEqual(
            16,
        );
    });

    it("moves the focus past a sticker that failed, whose Remove takes it", async () => {
        const failed: StickerPackEditorSticker = {
            id: "new-0",
            src: "",
            label: "Sticker",
            emoji: [],
            status: "failed",
            error: "Too large to upload",
        };
        renderEditor({ stickers: [MOOD_STICKERS[0], failed, MOOD_STICKERS[1]] });

        tile("😀").focus();
        await userEvent.keyboard("{ArrowRight}");
        expect(screen.getByRole("button", { name: "Remove" })).toHaveFocus();
        await userEvent.keyboard("{ArrowRight}");
        expect(tile("😂")).toHaveFocus();
    });

    it("is one Tab stop between the name and the buttons, which comes back to the tile last focused", async () => {
        renderEditor();

        screen.getByRole("textbox", { name: "Name" }).focus();
        await userEvent.tab();
        expect(screen.getByRole("button", { name: "Add" })).toHaveFocus();
        await userEvent.keyboard("{ArrowRight}{ArrowRight}");
        await userEvent.tab();
        expect(screen.getByRole("button", { name: "Delete pack" })).toHaveFocus();
        await userEvent.tab({ shift: true });
        expect(tile("😂")).toHaveFocus();
    });

    it("is reached by Tab with a full pack, whose Add tile is off", async () => {
        renderEditor({ canAdd: false });

        screen.getByRole("textbox", { name: "Name" }).focus();
        await userEvent.tab();
        expect(tile("😀")).toHaveFocus();
    });

    it("moves the focus to the next sticker once one is deleted from its popover", async () => {
        const { vm } = renderEditor();
        await userEvent.click(tile("😂"));
        vm.update({ selectedId: IDS[1] });
        vm.removeSticker.mockImplementation((id) =>
            vm.update({ stickers: MOOD_STICKERS.filter((sticker) => sticker.id !== id), selectedId: undefined }),
        );

        await userEvent.click(await screen.findByRole("button", { name: "Delete sticker" }));

        await vi.waitFor(() => expect(tile("🤣")).toHaveFocus());
    });

    it("opens a sticker's emoji popover beside its tile, with its emoji as chips and the emoji picker", async () => {
        const stickers = MOOD_STICKERS.map((sticker) =>
            sticker.label === "😂" ? { ...sticker, emoji: ["😂", "🤣"], label: "😂 🤣" } : sticker,
        );
        const { vm } = renderEditor({ stickers });

        await userEvent.click(tile("😂 🤣"));
        expect(vm.selectSticker).toHaveBeenCalledWith(IDS[1]);
        vm.update({ selectedId: IDS[1] });

        const popover = await screen.findByRole("dialog", { name: "The sticker's emoji" });
        expect(tile("😂 🤣")).toHaveAttribute("aria-expanded", "true");
        expect(within(popover).getByText("2 of 20 emoji")).toBeVisible();
        const box = popover.getBoundingClientRect();
        const anchor = tile("😂 🤣").getBoundingClientRect();
        expect(box.left - anchor.right).toBe(8);
        expect(box.width).toBe(340);

        await userEvent.click(within(popover).getByRole("button", { name: "Remove 🤣" }));
        expect(vm.removeEmoji).toHaveBeenCalledWith(IDS[1], "🤣");

        await userEvent.click(within(popover).getByRole("button", { name: "Delete sticker" }));
        expect(vm.removeSticker).toHaveBeenCalledWith(IDS[1]);

        await userEvent.keyboard("{Escape}");
        expect(vm.selectSticker).toHaveBeenLastCalledWith(undefined);
    });

    it.each(["cpd-theme-light", "cpd-theme-dark", "cpd-theme-light-hc", "cpd-theme-dark-hc"])(
        "keeps the popover's search placeholder and count at 4.5:1, and its red trash icon at 3:1, in %s",
        async (theme) => {
            document.body.classList.add(theme);
            onTestFinished(() => document.body.classList.remove(theme));
            renderEditor({ selectedId: IDS[0] });
            const popover = await screen.findByRole("dialog", { name: "The sticker's emoji" });
            const field = (await within(popover).findByRole("textbox")).parentElement!;
            const trash = within(popover).getByRole("button", { name: "Delete sticker" });
            const ratio = (element: Element, surface: Element): number =>
                contrast(getComputedStyle(element).color, getComputedStyle(surface).backgroundColor);

            expect(ratio(field, field)).toBeGreaterThanOrEqual(4.5);
            expect(ratio(within(popover).getByText("1 of 20 emoji"), popover)).toBeGreaterThanOrEqual(4.5);
            expect(ratio(trash, trash)).toBeGreaterThanOrEqual(3);
            expect(getComputedStyle(trash).color).toBe(tokenColor("--tl-color-critical-floating"));
        },
    );

    it("adds an emoji picked in the popover, and removes one the sticker has", async () => {
        const { vm } = renderEditor({ selectedId: IDS[0] });
        const popover = await screen.findByRole("dialog", { name: "The sticker's emoji" });

        await userEvent.click(await within(popover).findByRole("checkbox", { name: "😃" }));
        expect(vm.addEmoji).toHaveBeenCalledWith(IDS[0], "😃");
        const own = within(popover).getByRole("checkbox", { name: "😀" });
        expect(own).toBeChecked();
        await userEvent.click(own);
        expect(vm.removeEmoji).toHaveBeenCalledWith(IDS[0], "😀");
    });

    it("disables other emoji once a sticker has the most it may have, keeping its own", async () => {
        renderEditor({ selectedId: IDS[0], maxEmoji: 1 });
        const popover = await screen.findByRole("dialog", { name: "The sticker's emoji" });

        expect(await within(popover).findByRole("checkbox", { name: "😃" })).toBeDisabled();
        expect(within(popover).getByRole("checkbox", { name: "😀" })).toBeEnabled();
    });

    it("gives the popover the focus as it opens, and closes it on Escape from its tile, not the dialog", async () => {
        const vm = new TestEditorViewModel({ ...SNAPSHOT, selectedId: IDS[0] });
        // Where the dialog listens, as BaseDialog does, leaving alone keys something inside acted on
        const dialogKeyDown = vi.fn((event: React.KeyboardEvent) => event.defaultPrevented);
        render(
            <div style={{ width: 592 }} onKeyDown={dialogKeyDown}>
                <StickerPackEditorView vm={vm} />
            </div>,
        );

        const popover = await screen.findByRole("dialog", { name: "The sticker's emoji" });
        await vi.waitFor(() => expect(popover).toContainElement(document.activeElement as HTMLElement));
        tile("😀").focus();
        await userEvent.keyboard("{Escape}");

        expect(vm.selectSticker).toHaveBeenLastCalledWith(undefined);
        expect(dialogKeyDown).not.toHaveBeenCalled();
    });

    it("keeps the popover within the window as its emoji chips wrap onto more lines", async () => {
        const vm = new TestEditorViewModel({ ...SNAPSHOT, selectedId: IDS[0] });
        // A tile low in the window, so the popover rises from it to end 8px above the window's bottom
        render(
            <div style={{ width: 592, paddingTop: 480 }}>
                <StickerPackEditorView vm={vm} />
            </div>,
        );
        const popover = await screen.findByRole("dialog", { name: "The sticker's emoji" });
        const bottom = (): number => Math.round(popover.getBoundingClientRect().bottom);
        await vi.waitFor(() => expect(bottom()).toBe(window.innerHeight - 8));
        const { height } = popover.getBoundingClientRect();

        const emoji = ["😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃", "😉", "😊", "😇", "🥰", "😍", "🤩"];
        vm.update({ stickers: MOOD_STICKERS.map((sticker, index) => (index === 0 ? { ...sticker, emoji } : sticker)) });

        await vi.waitFor(() => expect(popover.getBoundingClientRect().height).toBeGreaterThan(height + 20));
        await vi.waitFor(() => expect(bottom()).toBe(window.innerHeight - 8));
    });

    it("closes the popover on a click outside it", async () => {
        const { vm } = renderEditor({ selectedId: IDS[0] });
        await screen.findByRole("dialog", { name: "The sticker's emoji" });

        await userEvent.click(screen.getByRole("textbox", { name: "Name" }));
        expect(vm.selectSticker).toHaveBeenLastCalledWith(undefined);
    });

    it("shows an upload's progress, and why an image couldn't be added with a button to drop it", async () => {
        const { vm } = renderEditor({
            stickers: [
                { ...MOOD_STICKERS[0], id: "new-0", emoji: [], label: "Sticker", status: "uploading", progress: 0.4 },
                { id: "new-1", src: "", label: "Sticker", emoji: [], status: "failed", error: "Too large to upload" },
            ],
        });

        expect(tile("Sticker")).toHaveAccessibleDescription("Uploading");
        expect(tile("Sticker").querySelector("[class*=progress]")).toHaveStyle("--progress: 0.4");
        expect(screen.getByText("Too large to upload")).toBeVisible();
        expect(screen.getByRole("button", { name: "Remove" })).not.toHaveAccessibleDescription();
        await userEvent.click(screen.getByRole("button", { name: "Remove" }));
        expect(vm.removeSticker).toHaveBeenCalledWith("new-1");
    });

    it("gives the whole reason a failed tile shortens in its tooltip and as its Remove button's description", async () => {
        renderEditor({
            stickers: [
                {
                    id: "new-0",
                    src: "",
                    label: "Sticker",
                    emoji: [],
                    status: "failed",
                    error: "Unsupported file",
                    errorDescription: "Not a PNG, WebP, GIF, WebM or TGS file",
                },
            ],
        });

        expect(screen.getByText("Unsupported file")).toBeVisible();
        expect(screen.getByRole("button", { name: "Remove" })).toHaveAccessibleDescription(
            "Not a PNG, WebP, GIF, WebM or TGS file",
        );
        expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
        await userEvent.hover(screen.getByText("Unsupported file"));
        expect(await screen.findByRole("tooltip")).toHaveTextContent("Not a PNG, WebP, GIF, WebM or TGS file");
    });

    it("plays a video sticker's tile while it moves, and shows nothing of an animation being converted", async () => {
        const ball = { ...ballVideoSticker(), emoji: ["⚽"], status: "ready" as const };
        const converting = { id: "new-0", src: "", label: "Sticker", emoji: [], status: "uploading" as const };
        const { vm } = renderEditor({ stickers: [ball, converting] });

        expect(tile("⚽").querySelector("video")).toHaveAttribute("src", ball.src);
        expect(tile("Sticker").querySelector("img, video")).toBeNull();
        expect(tile("Sticker")).toHaveAccessibleDescription("Uploading");

        vm.update({ animation: "hover" });
        expect(tile("⚽").querySelector("img")).toHaveAttribute("src", ball.stillSrc);
    });

    it("ends with Delete pack in red and Done, which is off while the pack can't be saved", async () => {
        const { vm } = renderEditor();

        await userEvent.click(screen.getByRole("button", { name: "Delete pack" }));
        expect(vm.deletePack).toHaveBeenCalled();
        await userEvent.click(screen.getByRole("button", { name: "Done" }));
        expect(vm.save).toHaveBeenCalled();
        const note = screen.getByText(SNAPSHOT.note.text).getBoundingClientRect();
        const done = screen.getByRole("button", { name: "Done" }).getBoundingClientRect();
        // The footer's labels 24px under the note: the button's 36px box puts 12px of it above them
        expect(Math.round(done.top + 12 - note.bottom)).toBe(24);

        vm.update({ canSave: false, note: { text: "The pack is too large to save.", kind: "critical" } });
        expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
        expect(getComputedStyle(screen.getByText("The pack is too large to save.")).color).not.toBe(
            getComputedStyle(screen.getByRole("textbox", { name: "Name" })).color,
        );
    });

    it("shows a note between the name and the stickers, 16px from each, in the Stickers tab's notice style", () => {
        renderEditor({ notice: "12 animated stickers can't be imported yet." });

        const note = screen.getByRole("note");
        expect(note).toHaveTextContent("12 animated stickers can't be imported yet.");
        const box = note.getBoundingClientRect();
        const icon = screen.getByRole("button", { name: "Change the pack's icon" }).getBoundingClientRect();
        const add = screen.getByRole("button", { name: "Add" }).getBoundingClientRect();
        expect([box.top - icon.bottom, add.top - box.bottom]).toEqual([16, 16]);
        expect([box.left, box.right]).toEqual([add.left, icon.left + 592]);
        const style = getComputedStyle(note);
        expect([style.fontSize, style.borderRadius]).toEqual(["13px", "12px"]);
        expect(style.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
        // The info icon centered on the first line, 12px from the note's start, 8px before the text
        const glyph = note.querySelector("svg")!.getBoundingClientRect();
        expect([glyph.width, glyph.left - box.left, glyph.top - box.top]).toEqual([16, 12, 10]);
        expect(textBox(note.lastChild!).left - glyph.right).toBe(8);
    });

    it("has no Delete pack for a pack that doesn't exist yet", () => {
        renderEditor({ canDelete: false, name: "", iconSrc: undefined, stickers: [] });

        expect(screen.queryByRole("button", { name: "Delete pack" })).toBeNull();
        expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("");
    });
});
