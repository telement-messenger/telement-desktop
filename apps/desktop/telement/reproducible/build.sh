#!/usr/bin/env bash
# Usage: build.sh [<tag or commit>] [<output directory>]
# Builds a release's files for Linux, Windows and the web from git, in the container of the Dockerfile here, with docker
# or podman (CONTAINER picks one). The same commit gives the same files, byte for byte, on any machine.
# CACHE=<name> keeps downloads in volumes of that name between builds.
set -euo pipefail

# Git's settings of whoever builds would change the line endings and modes of the source
export GIT_ATTR_NOSYSTEM=1
source_of() { git -C "$repository" -c core.autocrlf=false -c core.attributesFile=/dev/null -c tar.umask=0022 archive "$1"; }

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)
repository=$(git -C "$here" rev-parse --show-toplevel)
commit=$(git -C "$repository" rev-parse --verify "${1:-HEAD}^{commit}")
epoch=$(git -C "$repository" log -1 --no-show-signature --format=%ct "$commit")
mkdir -p "${2:-$repository/releases/$commit}"
output=$(cd "${2:-$repository/releases/$commit}" && pwd -P)
container=${CONTAINER:-$(command -v docker > /dev/null && echo docker || echo podman)}

# The container is the commit's own
context=$(mktemp -d)
trap 'rm -rf "$context"' EXIT
source_of "$commit:apps/desktop/telement/reproducible" | tar -x -C "$context"
"$container" build --platform linux/amd64 --tag telement-release "$context"

cache=()
if [ -n "${CACHE:-}" ]; then
    cache=(--volume "$CACHE-pnpm:/.pnpm-store" --volume "$CACHE-cargo:/usr/local/cargo/registry"
        --volume "$CACHE-electron:/root/.cache")
fi
source_of "$commit" | "$container" run --rm --interactive --platform linux/amd64 --security-opt label=disable \
    --env SOURCE_DATE_EPOCH="$epoch" --env TZ=UTC --env LC_ALL=C --env CI=true --env HUSKY=0 \
    --env NX_DAEMON=false --env NODE_OPTIONS=--max-old-space-size=4096 \
    ${cache[@]+"${cache[@]}"} --volume "$output:/out" telement-release bash /in-container.sh
echo "Built $commit into $output"
