#!/bin/bash
# Usage: macos-verify.sh <macos-unsigned.tar.gz> <directory with the release's files>
# Requires a release's Mac zips to be the build in macos-unsigned.tar.gz, from macos-build.sh, plus the team's signature
# and Apple's notarization: with these put on that build, they have to be the same byte for byte. The icon catalog is
# compared by what it shows, as actool writes random names and a time into it, and then taken from the published app.
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/macos-build.sh"

readonly requirement="anchor apple generic and certificate 1[field.1.2.840.113635.100.6.2.6] /* exists */ and certificate leaf[field.1.2.840.113635.100.6.1.13] /* exists */ and certificate leaf[subject.OU] = $team_id"
readonly car=Contents/Resources/Assets.car

fail() { echo "✗ $1" >&2; exit 1; }
entitlements() { codesign -d --entitlements - --xml "$1" 2> /dev/null; }
# An ad hoc signature of a file outside a bundle adds the file's UUID to its identifier
identifier() { codesign -d --verbose=2 "$1" 2>&1 | sed -nE 's/^Identifier=//p' | sed -E 's/-55554944[0-9a-f]{32}$//'; }
is_signed_like() {
    local id
    id=$(identifier "$2")
    codesign --verify --strict -R="identifier \"$id\" and $requirement" "$1" 2> /dev/null &&
        [ "$(codesign -d -r- "$1" 2> /dev/null | tr -d '"')" = "designated => identifier $id and $requirement" ] &&
        [[ $(codesign -d --verbose=2 "$1" 2>&1) == *" flags=0x10000(runtime) "* ]] &&
        [ "$(entitlements "$1")" = "$(entitlements "$2")" ]
}
# spctl asks Apple, whatever the ticket in the app holds, which a Mac without a network needs
is_notarized() { xcrun stapler validate "$1" > /dev/null 2>&1 && [[ $(spctl --assess -vv "$1" 2>&1) == *"source=Notarized Developer ID"* ]]; }

# Puts the published program's signature on the rebuilt one, as codesign does
graft() {
    local offset size
    # A copy, because removing the signature of a bundle's program also removes the bundle's
    cp "$2" "$work/unsigned"
    codesign --remove-signature "$work/unsigned"
    offset=$((($(stat -f %z "$work/unsigned") + 15) / 16 * 16))
    size=$(($(stat -f %z "$1") - offset))
    [ "$size" -gt 0 ] || return 0 # The comparison then fails
    xcrun codesign_allocate -i "$work/unsigned" -a "$(lipo -archs "$2")" "$size" -o "$work/grafted"
    perl -0777 -pi -e '
        my $segment = index $_, "__LINKEDIT";
        my $size = unpack "Q<", substr $_, $segment + 40, 8;
        substr($_, $segment + 24, 8) = pack "Q<", ($size + 0x3FFF) & ~0x3FFF;
    ' "$work/grafted"
    { head -c "$offset" "$work/grafted"; tail -c "$size" "$1"; } > "$2"
}

# What an icon catalog shows, without the random names and the time
car_content() {
    assetutil --info "$1" | sed -E '/"(Timestamp|SHA1Digest)"/d; s/_[0-9A-F]{8}(-[0-9A-F]{4}){3}-[0-9A-F]{12}-[0-9]+-[0-9A-F]{16}\.png/.png/'
    perl -0777 -MDigest::SHA=sha256_hex -ne '
        while (/ISTC/g) {
            my ($tlv, $data) = unpack "x168 V x8 V", substr $_, pos() - 4, 184;
            my $rendition = substr $_, pos() - 4, 184 + $tlv + $data;
            substr($rendition, 40, 128) =~ s/_[0-9A-F]{8}(?:-[0-9A-F]{4}){3}-[0-9A-F]{12}-\d+-[0-9A-F]{16}\.png\0*/"\0" x length $&/e;
            print sha256_hex($rendition), "\n";
        }' "$1" | sort
}

listing() {
    (cd "$1" && find . | LC_ALL=C sort | while IFS= read -r path; do
        if [ -L "$path" ]; then content=$(readlink "$path"); elif [ -f "$path" ]; then content=$(shasum -a 256 < "$path"); else content=; fi
        printf '%s %s %s\n' "$(stat -f %p "$path")" "$content" "$path"
    done)
}

# Puts on the rebuilt app what signing and actool changed in the published one, and requires them to be the same then
adopt() {
    local published=$1 rebuilt=$2 file programs=()
    while IFS= read -r file; do
        [[ $(file -b "$rebuilt/$file") == Mach-O* ]] || continue
        [ -f "$published/$file" ] && is_signed_like "$published/$file" "$rebuilt/$file" ||
            fail "$file isn't signed by team $team_id with this build's identifier and entitlements and the hardened runtime"
        programs+=("$file")
    done < <(cd "$rebuilt" && find . -type f)
    for file in "${programs[@]}"; do graft "$published/$file" "$rebuilt/$file"; done
    while IFS= read -r file; do cat "$published/$file" > "$rebuilt/$file"; done < <(cd "$rebuilt" && find . -path '*/_CodeSignature/CodeResources')
    [ ! -f "$published/Contents/CodeResources" ] || cp "$published/Contents/CodeResources" "$rebuilt/Contents/CodeResources" # The ticket
    if [ "$(stat -f %z "$published/$car")" = "$(stat -f %z "$rebuilt/$car")" ] && cmp -s <(car_content "$published/$car") <(car_content "$rebuilt/$car"); then
        cat "$published/$car" > "$rebuilt/$car"
    fi
    diff <(listing "$published") <(listing "$rebuilt") || fail "the published app isn't this build"
    codesign --verify --deep --strict "$published" || fail "the published app's signature is broken"
}

verify_zip() {
    local zip=$1 name published="$work/$2-published" rebuilt="$work/$2/Telement.app"
    name=$(basename "$zip")
    ditto -x -k "$zip" "$published"
    epoch=$(stat -f %m "$rebuilt")
    adopt "$published/Telement.app" "$rebuilt"
    pack "$rebuilt" "$work/$2.zip"
    cmp "$zip" "$work/$2.zip" || fail "$name holds more than this build"
    is_notarized "$published/Telement.app" || fail "$name isn't notarized"
    echo "✓ $name is this build plus its signature"
}

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export DEVELOPER_DIR=${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}
tar -xzpf "${1:?}" -C "$work"
published=$(echo "${2:?}"/telement-v*-macos-arm64.zip)
[ -f "$published" ] || fail "$2 has no Mac zip, or those of several versions"
verify_zip "$published" mac-arm64
verify_zip "${published%arm64.zip}x86_64.zip" mac
