#!/usr/bin/env bash
# Usage: release-notes.sh <release directory> <tag>
# Writes RELEASE_NOTES.md there: notes.txt, then the PGP-signed checksums of the release's files, which release.ts has
# signed with minisign before, and the commit they were built from, then links to the runs that built the same files. The
# updater shows what is above the first ---. apt.yml and GitHub's reproduce.yml read the checksums.
set -euo pipefail

directory=$(cd "$1" && pwd -P)
commit=$(git -C "$(dirname "${BASH_SOURCE[0]}")" rev-parse --verify "$2^{commit}")
desktop=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)
electron=$(git -C "$desktop" show "$commit:apps/desktop/package.json" | node -p 'JSON.parse(require("fs").readFileSync(0, "utf8")).devDependencies.electron')
repository=telement/telement-desktop
mirror=https://github.com/telement-messenger/telement-desktop
api=https://git.hloth.dev/api/v1/repos/$repository/actions
run=$(curl -fsS "$api/runs?workflow_id=release.yml&status=success&head_sha=$commit" | jq -r 'first(.workflow_runs[].id) // empty')
[ -n "$run" ] || { echo "No finished run of the release workflow for $commit" >&2; exit 1; }
job() { curl -fsS "$api/runs/$run/jobs" | jq -er --arg name "build ($1)" 'first(.[] | select(.name == $name) | .html_url)'; }
hetzner=$(job hetzner)
digitalocean=$(job digitalocean)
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
    printf '```\n\n</details>\n\n'
    printf '> Builds were independently [reproduced](%s) by: [Hetzner](%s), [DigitalOcean](%s). [GitHub Actions](%s) rebuilds the release on its own and [attests](%s) the files if they match.\n' \
        "https://git.hloth.dev/$repository/src/tag/$2/BUILDING.md#reproducible-releases" "$hetzner" "$digitalocean" "$mirror/actions/workflows/reproduce.yml?query=branch%3A$2" "$mirror/attestations"
} > RELEASE_NOTES.md
echo "Wrote $directory/RELEASE_NOTES.md"
