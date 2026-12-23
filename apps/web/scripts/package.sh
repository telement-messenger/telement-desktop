#!/usr/bin/env bash

set -e

if [ -n "$DIST_VERSION" ]; then
    version=$DIST_VERSION
else
    version=`git describe --dirty --tags || echo unknown`
fi
# Telement: the version without a tag's "telement-v", and the names of Telement's other release files
version=${version#telement-}
version=${version#v}
name=telement-v$version

# Telement: webpack never clears webapp, so the package starts from an empty one, without files of earlier builds
rm -rf webapp
VERSION=$version pnpm build

# include the sample config in the tarball. Arguably this should be done by
# `pnpm build`, but it's just too painful.
cp config.sample.json webapp/

mkdir -p dist
cp -r webapp $name

# Just in case you have a local config, remove it before packaging
rm $name/config.json || true

# Telement: the license, the copyright notice and the third-party notices, as the desktop app ships them
node ../desktop/telement/notices/generate.ts --web --webapp webapp --output $name/THIRD-PARTY-NOTICES.txt
cp ../../LICENSE-AGPL-3.0 ../desktop/telement/release/COPYRIGHT $name/

# GNU/BSD compatibility workaround
# Telement: without macOS's extended attributes, which Linux unpacks as a "._" file beside every file
# and with GNU tar sorted and at the commit's time, if SOURCE_DATE_EPOCH has it, so that a release can be rebuilt
tar_perms=(--owner=0 --group=0 --numeric-owner --sort=name ${SOURCE_DATE_EPOCH:+--mtime=@$SOURCE_DATE_EPOCH}) && [ "$(uname)" == "Darwin" ] && tar_perms=(--uid=0 --gid=0 --no-xattrs --no-mac-metadata)
tar "${tar_perms[@]}" -chvzf dist/$name-web.tar.gz $name
rm -r $name

echo
echo "Packaged dist/$name-web.tar.gz"
