/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

/*
 * Builds telement-media, the native helper (media compression, the Telegram import and update signature checks), for
 * the targets Telement Desktop is released for, into native/bin/<os>-<arch>, where packaging takes it from. Windows and
 * Linux builds are cross-compiled with cargo-zigbuild, which needs zig.
 * Usage: node native.ts [mac-arm64] [mac-x64] [win-x64] [linux-x64]   (without arguments all that this system can build:
 * those for a Mac only on one)
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { helperFileName, NATIVE_BIN_DIR } from "../src/telement/mediaHelper.ts";

interface Target {
    triple: string;
    platform: NodeJS.Platform;
    /** cargo's subcommand: zigbuild links for another system with zig. */
    cargo: "build" | "zigbuild";
}

/** By electron-builder's names for a platform and architecture. Linux takes musl, whose binary runs on any distribution. */
export const TARGETS: Record<string, Target> = {
    "mac-arm64": { triple: "aarch64-apple-darwin", platform: "darwin", cargo: "build" },
    "mac-x64": { triple: "x86_64-apple-darwin", platform: "darwin", cargo: "build" },
    "win-x64": { triple: "x86_64-pc-windows-gnu", platform: "win32", cargo: "zigbuild" },
    "linux-x64": { triple: "x86_64-unknown-linux-musl", platform: "linux", cargo: "zigbuild" },
};

const desktopDir = path.join(import.meta.dirname, "..");
const CRATE_DIR = path.join(desktopDir, "native", "telement-media");

/**
 * rustc's flags that name the sources in the binary, which panic messages do, by paths that are the same on every machine
 * and don't tell whose it is.
 */
export function pathFlags(): string {
    const cargoHome = process.env.CARGO_HOME ?? path.join(os.homedir(), ".cargo");
    // Separated as CARGO_ENCODED_RUSTFLAGS wants them, since a path can have a space
    return [`--remap-path-prefix=${cargoHome}=/cargo`, `--remap-path-prefix=${CRATE_DIR}=/telement-media`].join("\x1f");
}

/** The targets that a system can build: those for a Mac need Apple's linker and SDK. */
export function buildableTargets(system: NodeJS.Platform): string[] {
    return Object.keys(TARGETS).filter((folder) => TARGETS[folder].cargo === "zigbuild" || system === "darwin");
}

function build(folder: string): void {
    const { triple, platform, cargo } = TARGETS[folder];
    const args = [cargo, "--release", "--locked", "--target", triple];
    console.log(`Building telement-media for ${folder} (${triple})`);
    execFileSync("cargo", args, {
        cwd: CRATE_DIR,
        stdio: "inherit",
        // Electron needs macOS 12
        env: { ...process.env, MACOSX_DEPLOYMENT_TARGET: "12.0", CARGO_ENCODED_RUSTFLAGS: pathFlags() },
    });
    const built = path.join(CRATE_DIR, "target", triple, "release", helperFileName(platform));
    const destination = path.join(NATIVE_BIN_DIR, folder, helperFileName(platform));
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(built, destination);
    fs.chmodSync(destination, 0o755);
}

// Whether this is run, rather than imported
if (fs.realpathSync(process.argv[1]) === import.meta.filename) {
    const folders = process.argv.length > 2 ? process.argv.slice(2) : buildableTargets(os.platform());
    const unknown = folders.filter((folder) => !(folder in TARGETS));
    if (unknown.length) {
        console.error(`Unknown targets: ${unknown.join(", ")}. Known: ${Object.keys(TARGETS).join(", ")}`);
        process.exitCode = 1;
    } else {
        folders.forEach(build);
    }
}
