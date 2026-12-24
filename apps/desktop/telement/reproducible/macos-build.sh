#!/bin/bash
# Usage: macos-build.sh [--sign] <tag or commit> <directory with the release's Linux tar.gz>
# Builds a release's Mac apps from git into that directory, on an Apple silicon Mac with the Xcode below. The web app and
# the notices come from the Linux tar.gz, as the web app holds the address that the container built it at.
# Without --sign it makes macos-unsigned.tar.gz for macos-verify.sh. With --sign it signs the apps with the team's
# certificate, notarizes them with APPLE_KEYCHAIN_PROFILE, and makes the files to publish.
set -euo pipefail
umask 022
export PATH=/usr/bin:/bin:/usr/sbin:/sbin GIT_ATTR_NOSYSTEM=1

readonly team_id=L3W5ZXTBAF
readonly xcode_build=27A266a
readonly node=26.14.0
readonly node_sha256=1c65aaa7d4f1a86e3448f09c536ea45f6e23e2ef472390eee080e9a8deb9a1fe
readonly pnpm=12.25.1
readonly pnpm_sha256=4085aac529c6583d0e6805079a4826faec4f1dbf7c6b5bceb178badf7b58d489
readonly rust=1.100.1
readonly rustup=1.29.0
readonly rustup_sha256=aeb4105778ca1bd3c6b0e75768f581c656633cd51368fa61289b6a71696ac7e1
# Compiled files hold the paths of their sources, so it is the same everywhere
readonly root=/private/tmp/telement-release
readonly desktop=$root/src/apps/desktop

# ZERO_AR_DATE leaves the times of object files out of pkcs11js. APPLE_TEAM_ID has the fuses set in the same way with and
# without a signature.
run() {
    env -i HOME="$home" PATH="$root/cargo/bin:$root/pnpm:$root/node/bin:$PATH" \
        DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}" \
        CARGO_HOME="$root/cargo" RUSTUP_HOME="$root/rustup" SOURCE_DATE_EPOCH="$epoch" ZERO_AR_DATE=1 TZ=UTC LC_ALL=C \
        CI=true HUSKY=0 NX_DAEMON=false NX_SKIP_NX_CACHE=true pnpm_config_verify_deps_before_run=false \
        APPLE_TEAM_ID="$team_id" "$@"
}

fetch() {
    curl --proto '=https' -fsSLo "$root/$1" "$2"
    shasum -a 256 --check --quiet --strict <<< "$3  $root/$1"
}

package() {
    (cd "$desktop" && run VARIANT_PATH=telement/release/build.json "${signing[@]}" pnpm run build --mac "$@" --publish never)
}

# spctl asks Apple, whatever the ticket in the app holds, which a Mac without a network needs
is_notarized() { xcrun stapler validate "$1" > /dev/null 2>&1 && [[ $(spctl --assess -vv "$1" 2>&1) == *"source=Notarized Developer ID"* ]]; }

# Zips an app, on every Mac to the same bytes: in one order and with one time
pack() {
    find "$1" -exec touch -h -d "$(date -u -r "$epoch" +%Y-%m-%dT%H:%M:%SZ)" {} +
    rm -f "$2"
    (cd "$(dirname "$1")" && find "$(basename "$1")" | LC_ALL=C sort | TZ=UTC LC_ALL=C zip -q -X -y -9 -@ "$2")
}

build() {
    local sign=$1 repository commit version files found app
    repository=$(git -C "$(dirname "${BASH_SOURCE[0]}")" rev-parse --show-toplevel)
    commit=$(git -C "$repository" rev-parse --verify "$2^{commit}")
    git -C "$repository" show "$commit:apps/desktop/telement/reproducible/macos-build.sh" | cmp -s - "${BASH_SOURCE[0]}" ||
        { echo "Check out $2 first: its macos-build.sh is another one" >&2; exit 1; }
    epoch=$(git -C "$repository" log -1 --no-show-signature --format=%ct "$commit")
    version=$(git -C "$repository" show "$commit:apps/desktop/package.json" | sed -n 's/^    "version": "\(.*\)",$/\1/p')
    files=$(cd "$3" && pwd -P)/telement-v$version

    home=$HOME
    found=$(run xcodebuild -version | awk '/Build version/ { print $3 }') || true
    [ "$found" = "$xcode_build" ] || { echo "Xcode $xcode_build is required, found ${found:-none}; set DEVELOPER_DIR to it" >&2; exit 1; }
    mkdir "$root.lock" || { echo "$root is in use, or remove $root.lock" >&2; exit 1; }
    trap 'rmdir "$root.lock"' EXIT
    rm -rf /private/tmp/telement-release
    mkdir -p "$root"/{src,home,node,pnpm}
    home=$root/home

    fetch node.tar.gz "https://nodejs.org/dist/v$node/node-v$node-darwin-arm64.tar.gz" "$node_sha256"
    fetch pnpm.tar.gz "https://github.com/pnpm/pnpm/releases/download/v$pnpm/pnpm-darwin-arm64.tar.gz" "$pnpm_sha256"
    fetch rustup-init "https://static.rust-lang.org/rustup/archive/$rustup/aarch64-apple-darwin/rustup-init" "$rustup_sha256"
    tar -xzf "$root/node.tar.gz" -C "$root/node" --strip-components 1
    tar -xzf "$root/pnpm.tar.gz" -C "$root/pnpm"
    chmod +x "$root/rustup-init"
    run "$root/rustup-init" -q -y --no-modify-path --profile minimal --default-toolchain "$rust" --target x86_64-apple-darwin

    git -C "$repository" -c core.autocrlf=false -c core.attributesFile=/dev/null -c tar.umask=0022 archive "$commit" | tar -x -C "$root/src"
    tar -xzf "$files-linux-x86_64.tar.gz" -C "$root" "telement-desktop-$version/resources/"{webapp.asar,THIRD-PARTY-NOTICES.txt}
    mv "$root/telement-desktop-$version/resources/webapp.asar" "$desktop/"
    mv "$root/telement-desktop-$version/resources/THIRD-PARTY-NOTICES.txt" "$desktop/telement/release/"
    (cd "$root/src" && run pnpm install --frozen-lockfile --os darwin --cpu arm64 --cpu x64)
    (cd "$desktop" && run node telement/native.ts mac-arm64 mac-x64)

    if [ -z "$sign" ]; then
        signing=(CSC_IDENTITY_AUTO_DISCOVERY=false)
        package dir --arm64 -c.mac.identity=-
        package dir --x64 -c.mac.identity=-
        # macos-verify.sh takes the time in the zips from these
        touch -d "$(date -u -r "$epoch" +%Y-%m-%dT%H:%M:%SZ)" "$desktop/dist/mac-arm64/Telement.app" "$desktop/dist/mac/Telement.app"
        tar -czf "$(dirname "$files")/macos-unsigned.tar.gz" -C "$desktop/dist" mac-arm64/Telement.app mac/Telement.app
        return
    fi
    home=$HOME # Its keychain holds the certificate and the notarization credentials
    signing=(CSC_IDENTITY_AUTO_DISCOVERY=true APPLE_KEYCHAIN_PROFILE="$APPLE_KEYCHAIN_PROFILE")
    package dir --arm64 -c.forceCodeSigning=true
    package dir --x64 -c.forceCodeSigning=true
    if grep -rlF "$HOME" "$desktop"/dist/mac*/Telement.app; then
        echo "These files hold the path of your home folder" >&2
        exit 1
    fi
    for app in "$desktop"/dist/mac{-arm64,}/Telement.app; do
        codesign --verify --deep --strict "$app" && is_notarized "$app" || { echo "$app isn't signed and notarized" >&2; exit 1; }
    done
    pack "$desktop/dist/mac-arm64/Telement.app" "$files-macos-arm64.zip"
    pack "$desktop/dist/mac/Telement.app" "$files-macos-x86_64.zip"
}

if [ "${BASH_SOURCE[0]}" = "$0" ]; then
    sign=
    if [ "${1:-}" = --sign ]; then
        sign=1
        shift
        : "${APPLE_KEYCHAIN_PROFILE:?}"
    fi
    build "$sign" "${1:?}" "${2:?}"
fi
