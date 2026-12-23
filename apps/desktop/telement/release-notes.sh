#!/usr/bin/env bash
# Usage: release-notes.sh <release directory> <commit>
# Writes RELEASE_NOTES.md there: notes.txt, then the PGP-signed checksums of the release's files, which release.ts has
# signed with minisign before, and the commit they were built from. apt.yml and GitHub's reproduce.yml read them.
set -euo pipefail

directory=$(cd "$1" && pwd -P)
commit=$(git -C "$(dirname "${BASH_SOURCE[0]}")" rev-parse --verify "$2^{commit}")
desktop=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)
electron=$(git -C "$desktop" show "$commit:apps/desktop/package.json" | node -p 'JSON.parse(require("fs").readFileSync(0, "utf8")).devDependencies.electron')
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

cd "$directory"
find . -maxdepth 1 -type f -name 'telement-*' ! -name '*.minisig' | sed 's|^\./||' | LC_ALL=C sort | xargs shasum -a 256 > "$work/sums"
echo "built $commit with Electron $electron" >> "$work/sums"
gpg --batch --local-user 036F7D224297D873A4FCE9DA299E9A450132A28C --digest-algo SHA512 --clearsign --output "$work/sums.asc" "$work/sums"
{
    cat notes.txt
    printf '\n---\n\n<details>\n<summary>PGP signature</summary>\n\nSigned with [hloth.dev/pgp](https://hloth.dev/pgp)\n\n```\n'
    cat "$work/sums.asc"
    printf '```\n\n</details>\n'
} > RELEASE_NOTES.md
echo "Wrote $directory/RELEASE_NOTES.md"
