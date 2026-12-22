/*
Copyright 2025 Element Creations Ltd.

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE files in the repository root for full details.
*/

// @vitest-environment happy-dom

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "test-utils-rtl";

import { GenericDropdownMenu, type GenericDropdownMenuItem } from "./GenericDropdownMenu.tsx";

describe("GenericDropdownMenu", () => {
    it("should mark the selected option with a check", async () => {
        const options: GenericDropdownMenuItem<string>[] = [
            {
                key: "selected",
                label: "Selected",
                description: "This item is selected",
            },
            {
                key: "not-selected",
                label: "Not selected",
            },
        ];

        render(
            <GenericDropdownMenu
                value="selected"
                options={options}
                onChange={vi.fn()}
                selectedLabel={() => "Selected"}
            />,
        );

        const trigger = screen.getByRole("button");
        fireEvent.click(trigger);

        const dropdown = await screen.findByRole("menu");
        expect(dropdown.querySelector('[aria-checked="true"] > svg')).toBeInTheDocument();
        expect(dropdown.querySelector('[aria-checked="false"] > svg')).toBeNull();
        expect(dropdown).toMatchSnapshot();
    });
});
