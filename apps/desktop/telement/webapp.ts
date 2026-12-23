/*
Copyright 2026 Viktor Shchelochkov

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/

/*
 * Prepares the build of the web app that Desktop packs.
 * Usage: node webapp.ts copy <directory of apps/web> <destination>
 *        node webapp.ts remove-source-maps <directory>
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

/** The comment at the end of a script or stylesheet that tells developer tools where its source map is. */
const SOURCE_MAP_COMMENT = /\n?(?:\/\/# sourceMappingURL=(\S+)|\/\*# sourceMappingURL=(\S+?) ?\*\/)\s*$/;

/** Finds the directory of the bundle that index.html loads. */
function findBundle(build: string): string {
    const indexFile = path.join(build, "index.html");
    const bundle = /"bundles\/([0-9a-f]+)\//.exec(fs.readFileSync(indexFile, "utf8"))?.[1];
    if (!bundle) throw new Error(`No bundle referenced by ${indexFile}`);
    return bundle;
}

/**
 * Copies the web app that `webDir` has built to `destination`. Webpack never clears the build's directory, so a build
 * there next to an earlier one mixes in that one's files, which nothing tells apart: this refuses it, and build.sh
 * builds into an empty one. Hidden files and folders, such as .DS_Store, stay out.
 */
export function copyWebapp(webDir: string, destination: string): void {
    const build = path.join(webDir, "webapp");
    const bundle = findBundle(build);
    const earlier = fs
        .readdirSync(path.join(build, "bundles"))
        .filter((name) => name !== bundle && !name.startsWith("."));
    if (earlier.length > 0) {
        throw new Error(
            `${build} also has the bundles of earlier builds (${earlier.join(", ")}), whose other files would ship too. ` +
                "Delete it and build the web app again.",
        );
    }
    const isVisible = (source: string): boolean => !path.basename(source).startsWith(".");
    fs.cpSync(build, destination, { recursive: true, filter: isVisible });
}

/** Removes the comment at the end of a script or stylesheet that points to a source map in the app, not on the web. */
function removeSourceMapComment(file: string): void {
    // Read as Latin-1, which maps every byte to a character and back, so the rest of the file stays as it is
    const content = fs.readFileSync(file, "latin1");
    const end = Math.max(0, content.length - 1024);
    const comment = SOURCE_MAP_COMMENT.exec(content.slice(end));
    if (comment && new URL(comment[1] ?? comment[2], pathToFileURL(file)).protocol === "file:") {
        fs.writeFileSync(file, content.slice(0, end + comment.index), "latin1");
    }
}

/**
 * Deletes the source maps in `directory`, which the app doesn't need. Scripts and stylesheets that end with a comment
 * pointing to a source map in the app lose it, so that developer tools don't ask for files that aren't there.
 */
export function removeSourceMaps(directory: string): void {
    const files = fs
        .readdirSync(path.resolve(directory), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.join(entry.parentPath, entry.name));

    for (const file of files.filter((name) => name.endsWith(".map"))) fs.rmSync(file);
    for (const file of files.filter((name) => /\.([cm]?js|css)$/.test(name))) removeSourceMapComment(file);
}

// Whether this is run, rather than imported
if (fs.realpathSync(process.argv[1]) === import.meta.filename) {
    const { positionals } = parseArgs({ allowPositionals: true });
    const [command, ...paths] = positionals;
    if (command === "copy" && paths.length === 2) {
        copyWebapp(paths[0], paths[1]);
    } else if (command === "remove-source-maps" && paths.length === 1) {
        removeSourceMaps(paths[0]);
    } else {
        console.error("Usage: node webapp.ts copy <directory of apps/web> <destination>");
        console.error("       node webapp.ts remove-source-maps <directory>");
        process.exitCode = 1;
    }
}
