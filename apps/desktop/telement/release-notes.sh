#!/usr/bin/env bash
# Usage: release-notes.sh <release directory> <tag>
# Writes RELEASE_NOTES.md there: notes.txt, then the PGP-signed checksums of the tag's files, which release.ts has to have
# signed with minisign before, and the commit they were built from, then links to both providers' jobs and to GitHub's own
# check. The updater shows what is above the first ---. apt.yml and GitHub's reproduce.yml read the checksums.
set -euo pipefail

directory=$(cd "$1" && pwd -P)
rm -f "$directory/RELEASE_NOTES.md"
commit=$(git -C "$(dirname "${BASH_SOURCE[0]}")" rev-parse --verify "$2^{commit}")
desktop=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)
electron=$(git -C "$desktop" show "$commit:apps/desktop/package.json" | node -p 'JSON.parse(require("fs").readFileSync(0, "utf8")).devDependencies.electron')
repository=telement/telement-desktop
mirror=https://github.com/telement-messenger/telement-desktop
api=https://git.hloth.dev/api/v1/repos/$repository/actions
run=$(curl -fsS "$api/runs?workflow_id=release.yml&status=success&head_sha=$commit" | jq -r 'first(.workflow_runs[].id) // empty')
[ -n "$run" ] || { echo "No successful run of the release workflow for $commit" >&2; exit 1; }
job() { curl -fsS "$api/runs/$run/jobs" | jq -er --arg name "build ($1)" 'first(.[] | select(.name == $name) | .html_url)'; }
hetzner=$(job hetzner)
digitalocean=$(job digitalocean)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

cd "$directory"
{
    for file in "$2"-*; do
        [[ $file != *.minisig ]] || continue
        minisign -V -q -p "$desktop/telement/release/minisign.pub" -m "$file" >&2 ||
            { echo "$file isn't as release.ts signed it: run that again" >&2; exit 1; }
        shasum -a 256 "$file"
    done
    shasum -a 256 telement-macos-arm64.json telement-macos-x86_64.json telement-windows-x86_64.yml
    echo "built $commit with Electron $electron"
} > "$work/sums"
gpg --batch --local-user 036F7D224297D873A4FCE9DA299E9A450132A28C --digest-algo SHA512 --clearsign --output "$work/sums.asc" "$work/sums"
{
    cat notes.txt
    printf '\n---\n\n<details>\n<summary>PGP signature</summary>\n\nSigned with [hloth.dev/pgp](https://hloth.dev/pgp)\n\n```\n'
    cat "$work/sums.asc"
    printf '```\n\n</details>\n\n'
    printf '> Builds for Linux, Windows and the web were independently [reproduced](%s) by: [Hetzner](%s), [DigitalOcean](%s). [GitHub Actions](%s) rebuilds these and the Mac apps on its own and [attests](%s) the files if they match.\n' \
        "https://git.hloth.dev/$repository/src/tag/$2/BUILDING.md#reproducible-releases" "$hetzner" "$digitalocean" "$mirror/actions/workflows/reproduce.yml?query=branch%3A$2" "$mirror/attestations"
} > RELEASE_NOTES.md
echo "Wrote $directory/RELEASE_NOTES.md"
