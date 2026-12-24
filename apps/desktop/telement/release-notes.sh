#!/usr/bin/env bash
# Usage: release-notes.sh <release directory> <tag>
#        release-notes.sh --attested <tag>
# Writes RELEASE_NOTES.md there: notes.txt, then the PGP-signed checksums of the tag's files, which release.ts has to have
# signed with minisign before, and the commit they were built from, then links to both providers' jobs. The updater shows
# what is above the first ---. apt.yml and GitHub's reproduce.yml read the checksums.
# With --attested it prints the sentence to add to the published release once GitHub has rebuilt and attested all its files.
set -euo pipefail

mirror=telement-messenger/telement-desktop
commit=$(git -C "$(dirname "${BASH_SOURCE[0]}")" rev-parse --verify "$2^{commit}")
if [ "$1" = --attested ]; then
    run=$(gh run list --repo "$mirror" --workflow reproduce.yml --commit "$commit" --status success --json headBranch,url |
        jq -r --arg tag "$2" 'first(.[] | select(.headBranch == $tag) | .url) // empty')
    [ -n "$run" ] || { echo "GitHub hasn't attested all files of $2 yet: https://github.com/$mirror/actions/workflows/reproduce.yml?query=branch%3A$2" >&2; exit 1; }
    echo "[GitHub Actions]($run) reproduced these and the Mac apps ([provenance attestation](https://github.com/$mirror/attestations))."
    exit
fi

directory=$(cd "$1" && pwd -P)
rm -f "$directory/RELEASE_NOTES.md"
desktop=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)
electron=$(git -C "$desktop" show "$commit:apps/desktop/package.json" | node -p 'JSON.parse(require("fs").readFileSync(0, "utf8")).devDependencies.electron')
repository=telement/telement-desktop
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
    printf '> Builds for Linux, Windows and the web were independently [reproduced](%s) by: [Hetzner](%s), [DigitalOcean](%s).\n' \
        "https://git.hloth.dev/$repository/src/tag/$2/BUILDING.md#reproducible-releases" "$hetzner" "$digitalocean"
} > RELEASE_NOTES.md
echo "Wrote $directory/RELEASE_NOTES.md"
