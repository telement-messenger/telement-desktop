/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { buildableTargets, pathFlags } from "../../telement/native.ts";

const desktopDir = path.join(import.meta.dirname, "..", "..");
const repository = path.join(desktopDir, "..", "..");
const read = (...parts: string[]): string => fs.readFileSync(path.join(repository, ...parts), "utf8");

describe("reproducible releases", () => {
    // An upstream merge changes only upstream's container
    it("are built on the images and the Node version of upstream's Linux container", () => {
        const digests = (dockerfile: string): string[] =>
            [...dockerfile.matchAll(/^FROM \S*(?:pnpm|rust)\S*(@sha256:\w+)/gm)].map((match) => match[1]);
        const release = digests(read("apps/desktop/telement/reproducible/Dockerfile"));
        expect(release).toHaveLength(2);
        expect(release).toEqual(digests(read("apps/desktop/dockerbuild/Dockerfile")));

        const node = read("apps/desktop/.node-version").trim().replace(/^v/, "");
        for (const file of ["Dockerfile", "tools.sha256"]) {
            expect(read("apps/desktop/telement/reproducible", file)).toContain(`node-v${node}-linux-x64.tar.gz`);
        }
    });

    it("build the Mac apps with the versions of the container and of package.json", () => {
        const script = read("apps/desktop/telement/reproducible/macos-build.sh");
        const pinned = (tool: string): string | undefined =>
            new RegExp(`^readonly ${tool}=(.+)$`, "m").exec(script)?.[1];
        expect(pinned("node")).toBe(read("apps/desktop/.node-version").trim().replace(/^v/, ""));
        expect(pinned("pnpm")).toBe(JSON.parse(read("package.json")).devEngines.packageManager.version);
        expect(read("apps/desktop/telement/reproducible/Dockerfile")).toContain(
            `RUN test "$RUST_VERSION" = ${pinned("rust")}\n`,
        );
        expect(read("BUILDING.md")).toContain(`(${pinned("xcode_build")})`);
    });

    // The mirror would run any workflow that an upstream merge adds, some with rights to write
    it("are the only thing that GitHub runs on the mirror", () => {
        const files = execFileSync("git", ["ls-files", ".github"], { cwd: repository, encoding: "utf8" });
        expect(files.trim()).toBe(".github/workflows/reproduce.yml");
    });

    it("name the helper's sources by the same paths on every machine, also with a space in them", () => {
        const flags = pathFlags().split("\x1f");
        expect(flags).toHaveLength(2);
        for (const flag of flags) expect(flag).toMatch(/^--remap-path-prefix=\/.+=\/(cargo|telement-media)$/);
    });

    it("build the helper for Macs only on a Mac", () => {
        expect(buildableTargets("darwin")).toEqual(["mac-arm64", "mac-x64", "win-x64", "linux-x64"]);
        expect(buildableTargets("linux")).toEqual(["win-x64", "linux-x64"]);
    });

    describe("release-notes.sh", () => {
        const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: repository, encoding: "utf8" }).trim();
        let dir: string;

        beforeEach(() => {
            dir = fs.mkdtempSync(path.join(os.tmpdir(), "release-notes-"));
            const files = { "notes.txt": "- Added a thing\n", "telement-v1-web.tar.gz": "web", "telement.yml": "" };
            for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), content);
            fs.writeFileSync(path.join(dir, "telement-v1-web.tar.gz.minisig"), "signature");
            const stub = (name: string, script: string): void => {
                fs.writeFileSync(path.join(dir, "bin", name), `#!/bin/sh\n${script}`, { mode: 0o755 });
            };
            fs.mkdirSync(path.join(dir, "bin"));
            // Stands in for gpg, which needs the maintainer's key: --output is followed by the result, then the input
            stub(
                "gpg",
                `while [ $# -gt 2 ]; do shift; done\n{ echo '-----BEGIN PGP SIGNED MESSAGE-----'; cat "$2"; } > "$1"\n`,
            );
            const task = { workflow_id: "release.yml", name: "compare", status: "success", head_sha: commit };
            const tasks = [
                { ...task, status: "failure", url: "https://forgejo/runs/9" },
                { ...task, name: "build (hetzner)", url: "https://forgejo/runs/8" },
                { ...task, head_sha: "another", url: "https://forgejo/runs/7" },
                { ...task, url: "https://forgejo/runs/6" },
            ];
            const api = "https://git.hloth.dev/api/v1/repos/telement/telement-desktop/actions/tasks";
            stub(
                "curl",
                `case "$*" in *" ${api}?"*) echo '${JSON.stringify({ workflow_runs: tasks })}' ;; *) exit 1 ;; esac\n`,
            );
            const lookup = `run list --repo telement-messenger/telement-desktop --workflow reproduce.yml --commit ${commit} --json conclusion,event,url --jq `;
            const runs = [
                { event: "pull_request", conclusion: "success", url: "https://github/runs/4" },
                { event: "push", conclusion: "cancelled", url: "https://github/runs/3" },
                { event: "push", conclusion: "", url: "https://github/runs/2" },
            ];
            stub(
                "gh",
                `case "$*" in "${lookup}"*) echo '${JSON.stringify(runs)}' | jq -r "\${12}" ;; *) exit 1 ;; esac\n`,
            );
        });

        afterEach(() => {
            fs.rmSync(dir, { recursive: true });
        });

        // reproduce.yml and apt.yml look for these lines, and the updater shows what is above the first ---
        it("writes the changes, then the checksums and the commit that the workflows look for", () => {
            const env = { ...process.env, PATH: `${path.join(dir, "bin")}:${process.env.PATH}` };
            execFileSync(path.join(desktopDir, "telement", "release-notes.sh"), [dir, "HEAD"], { env });

            const notes = fs.readFileSync(path.join(dir, "RELEASE_NOTES.md"), "utf8");
            expect(notes.split(/\n---\n/)[0].trim()).toBe("- Added a thing");
            expect(notes).toMatch(/^-----BEGIN PGP SIGNED MESSAGE-----$/m);
            expect(notes).toMatch(/^[0-9a-f]{64} {2}telement-v1-web\.tar\.gz$/m);
            expect(notes).not.toContain("minisig");
            expect(notes).toMatch(new RegExp(`^built ${commit} with Electron \\d+\\.\\d+\\.\\d+$`, "m"));
            expect(notes.trim().split("\n").at(-1)).toBe(
                "> Builds were independently [reproduced](https://git.hloth.dev/telement/telement-desktop/src/tag/HEAD/BUILDING.md#reproducible-releases)" +
                    " by: [Hetzner](https://forgejo/runs/6/jobs/1), [DigitalOcean](https://forgejo/runs/6/jobs/0), [GitHub Actions](https://github/runs/2)" +
                    " ([provenance attestation](https://github.com/telement-messenger/telement-desktop/attestations)).",
            );
        });
    });
});
