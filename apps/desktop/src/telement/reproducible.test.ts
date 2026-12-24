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

        function stub(name: string, script: string): void {
            fs.writeFileSync(path.join(dir, "bin", name), `#!/bin/sh\n${script}`, { mode: 0o755 });
        }

        beforeEach(() => {
            dir = fs.mkdtempSync(path.join(os.tmpdir(), "release-notes-"));
            const feeds = ["telement-macos-arm64.json", "telement-macos-x86_64.json", "telement-windows-x86_64.yml"];
            for (const name of ["HEAD-web.tar.gz", "HEAD-web.tar.gz.minisig", "telement-v1-web.tar.gz", ...feeds]) {
                fs.writeFileSync(path.join(dir, name), name);
            }
            fs.writeFileSync(path.join(dir, "notes.txt"), "- Added a thing\n");
            fs.mkdirSync(path.join(dir, "bin"));
            // Stands in for gpg, which needs the maintainer's key: --output is followed by the result, then the input
            stub(
                "gpg",
                `while [ $# -gt 2 ]; do shift; done\n{ echo '-----BEGIN PGP SIGNED MESSAGE-----'; cat "$2"; } > "$1"\n`,
            );
            // Stands in for minisign, which needs a signature by the release's key: any .minisig next to the file is good
            stub("minisign", `[ "$1 $3 $5" = "-V -p -m" ] && [ -f "$4" ] && [ -f "$6.minisig" ]\n`);
            const api = "https://git.hloth.dev/api/v1/repos/telement/telement-desktop/actions";
            const runs = JSON.stringify({ workflow_runs: [{ id: 7 }, { id: 6 }] });
            const jobs = ["digitalocean", "hetzner"].map((provider, index) => ({
                name: `build (${provider})`,
                html_url: `https://forgejo/jobs/${index}`,
            }));
            stub(
                "curl",
                `case "$2" in
"${api}/runs?workflow_id=release.yml&status=success&head_sha=${commit}") echo '${runs}' ;;
"${api}/runs/7/jobs") echo '${JSON.stringify(jobs)}' ;;
*) exit 1 ;;
esac
`,
            );
        });

        afterEach(() => {
            fs.rmSync(dir, { recursive: true });
        });

        function runScript(...args: string[]): string {
            const env = { ...process.env, PATH: `${path.join(dir, "bin")}:${process.env.PATH}` };
            const script = path.join(desktopDir, "telement", "release-notes.sh");
            return execFileSync(script, args, { env, stdio: "pipe", encoding: "utf8" });
        }

        const writeNotes = (): string => runScript(dir, "HEAD");

        it("signs nothing when a file of the tag has no minisign signature, or there are none", () => {
            writeNotes();
            fs.rmSync(path.join(dir, "HEAD-web.tar.gz.minisig"));
            expect(writeNotes).toThrow("HEAD-web.tar.gz isn't as release.ts signed it");
            fs.rmSync(path.join(dir, "HEAD-web.tar.gz"));
            expect(writeNotes).toThrow();
            expect(fs.existsSync(path.join(dir, "RELEASE_NOTES.md"))).toBe(false);
        });

        // reproduce.yml and apt.yml look for these lines, and the updater shows what is above the first ---
        it("writes the changes, then the checksums and the commit that the workflows look for", () => {
            writeNotes();
            const notes = fs.readFileSync(path.join(dir, "RELEASE_NOTES.md"), "utf8");
            expect(notes.split(/\n---\n/)[0].trim()).toBe("- Added a thing");
            expect(notes).toMatch(/^-----BEGIN PGP SIGNED MESSAGE-----$/m);
            const listed = Array.from(notes.matchAll(/^[0-9a-f]{64} {2}(\S+)$/gm), ([, name]) => name);
            expect(listed).toEqual([
                "HEAD-web.tar.gz",
                "telement-macos-arm64.json",
                "telement-macos-x86_64.json",
                "telement-windows-x86_64.yml",
            ]);
            expect(notes).toMatch(new RegExp(`^built ${commit} with Electron \\d+\\.\\d+\\.\\d+$`, "m"));
            expect(notes.trim().split("\n").at(-1)).toBe(
                "> Builds for Linux, Windows and the web were independently [reproduced](https://git.hloth.dev/telement/telement-desktop/src/tag/HEAD/BUILDING.md#reproducible-releases)" +
                    " by: [Hetzner](https://forgejo/jobs/1), [DigitalOcean](https://forgejo/jobs/0).",
            );
        });

        it("names GitHub only once its run of the tag has succeeded", () => {
            stub("gh", `shift 9; [ "$1" = success ] && cat "${dir}/runs"\n`);
            const run = { headBranch: "HEAD", url: "https://github/run" };
            fs.writeFileSync(path.join(dir, "runs"), JSON.stringify([{ ...run, headBranch: "main" }]));
            expect(() => runScript("--attested", "HEAD")).toThrow("GitHub hasn't attested all files of HEAD yet");
            fs.writeFileSync(path.join(dir, "runs"), JSON.stringify([run]));
            expect(runScript("--attested", "HEAD")).toBe(
                "[GitHub Actions](https://github/run) reproduced these and the Mac apps" +
                    " ([provenance attestation](https://github.com/telement-messenger/telement-desktop/attestations)).\n",
            );
        });
    });
});
