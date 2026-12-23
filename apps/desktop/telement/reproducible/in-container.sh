#!/usr/bin/env bash
# Builds a release for Linux, Windows and the web from the source on stdin into /out. build.sh runs it in the container.
set -euo pipefail
: "${SOURCE_DATE_EPOCH:?}"

# The path is in the output, as some scripts hold their own address, so it is the same everywhere
readonly source=/telement
mkdir "$source"
tar -x -C "$source"
cd "$source"

pnpm install --frozen-lockfile --os linux --os win32 --cpu x64
# Or `pnpm run` installs again, only for this system
export pnpm_config_verify_deps_before_run=false

version=$(node -p 'require("./apps/desktop/package.json").version')
# One after the other, as electron-builder adds a file for the deb to the folder that it is still packing in the tar.gz
apps/desktop/telement/build.sh --linux tar.gz --x64 --publish never
apps/desktop/telement/build.sh --reuse-web --linux deb --x64 --publish never
# Native modules can't be compiled for Windows here, and the app needs none that aren't prebuilt
apps/desktop/telement/build.sh --reuse-web --win nsis zip --x64 --publish never -c.npmRebuild=false
DIST_VERSION=$version pnpm --filter element-web dist

readonly name="/out/telement-v$version"
cd "$source/apps/desktop/dist"
cp "telement-desktop_${version}_amd64.deb" "$name-linux-x86_64.deb"
cp "telement-desktop-$version.tar.gz" "$name-linux-x86_64.tar.gz"
cp "Telement Setup $version.exe" "$name-windows-x86_64-setup.exe"
cp "Telement Setup $version.exe.blockmap" "$name-windows-x86_64-setup.exe.blockmap"
cp "Telement-$version-win.zip" "$name-windows-x86_64.zip"
cp "$source/apps/web/dist/telement-v$version-web.tar.gz" /out/
cd /out
sha256sum -- telement-v* | tee SHA256SUMS
