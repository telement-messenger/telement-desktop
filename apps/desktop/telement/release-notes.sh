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
mirror=telement-messenger/telement-desktop
providers=$(curl -fsS "https://git.hloth.dev/api/v1/repos/$repository/actions/tasks?limit=50" |
    jq -r --arg commit "$commit" 'first(.workflow_runs[] | select(.workflow_id == "release.yml" and .name == "compare" and .status == "success" and .head_sha == $commit) | .url) // empty')
[ -n "$providers" ] || { echo "No finished run of Forgejo's release workflow for $commit" >&2; exit 1; }
github=$(gh run list --repo "$mirror" --workflow reproduce.yml --commit "$commit" --json conclusion,event,url --jq 'first(.[] | select((.event == "push" or .event == "workflow_dispatch") and .conclusion != "cancelled") | .url) // empty')
[ -n "$github" ] || { echo "No run of GitHub's reproduce workflow for $commit" >&2; exit 1; }
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

cd "$directory"
find . -maxdepth 1 -type f -name 'telement-*' ! -name '*.minisig' | sed 's|^\./||' | LC_ALL=C sort | xargs shasum -a 256 > "$work/sums"
echo "built $commit with Electron $electron" >> "$work/sums"
gpg --batch --local-user 036F7D224297D873A4FCE9DA299E9A450132A28C --digest-algo SHA512 --clearsign --output "$work/sums.asc" "$work/sums"
# Forgejo numbers the providers' jobs by name
{
    cat notes.txt
    printf '\n---\n\n<details>\n<summary>PGP signature</summary>\n\nSigned with [hloth.dev/pgp](https://hloth.dev/pgp)\n\n```\n'
    cat "$work/sums.asc"
    printf '```\n\n</details>\n\n'
    printf '> Builds were independently [reproduced](%s) by: [Hetzner](%s), [DigitalOcean](%s), [GitHub Actions](%s) ([provenance attestation](%s)).\n' \
        "https://git.hloth.dev/$repository/src/tag/$2/BUILDING.md#reproducible-releases" "$providers/jobs/1" "$providers/jobs/0" "$github" "https://github.com/$mirror/attestations"
} > RELEASE_NOTES.md
echo "Wrote $directory/RELEASE_NOTES.md"
