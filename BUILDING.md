# Building

You need Node 26, pnpm 12, and Rust with zig, which builds the media helper:

```sh
rustup target add x86_64-pc-windows-gnu x86_64-unknown-linux-musl
cargo install cargo-zigbuild
```

On a Mac also:

```sh
rustup target add aarch64-apple-darwin x86_64-apple-darwin
```

Then:

```sh
pnpm install
apps/desktop/telement/build.sh --dir   # an unpacked app in apps/desktop/dist
apps/desktop/telement/build.sh         # packages to install (a zip on macOS)
DIST_VERSION=1.12.38-1 pnpm --filter element-web dist   # the web app to host, in apps/web/dist
```

Signing, notarization and the API keys are in [TELEMENT.md](./TELEMENT.md#building).

## Reproducible releases

From the release after 1.12.38-2, every release can be rebuilt from its tag. Two cloud providers build each tag's files for Linux, Windows and the web, which must be the same byte for byte before they are signed. The maintainer builds the Mac apps. GitHub Actions checks each release on its own once it is published: it builds all files too, the Mac apps included, and attests the published ones only if they are the same. It attests the Mac apps separately, as soon as it has a free Mac. Each release's notes link to both providers' runs, and to GitHub's run and attestation once it is done.

The published Mac apps have the maintainer's signature and Apple's notarization, which only the maintainer can make. With these put on any other build of the tag, the zips are the same byte for byte. Only the icon catalog, `Assets.car`, differs in every build, as Apple's tool writes random names and a time into it: it is compared by the icons it shows.

To rebuild the files for Linux, Windows and the web, you need git, jq, GnuPG and Docker or Podman, 8 GB of memory and an x86-64 computer; an ARM one emulates it and takes much longer. Tags and release notes are signed with the key `036F7D224297D873A4FCE9DA299E9A450132A28C`, which `git verify-tag` and `gpg --verify` must name.

```sh
tag=telement-v<version>
git clone https://git.hloth.dev/telement/telement-desktop.git && cd telement-desktop
curl -fsSL https://git.hloth.dev/hloth.gpg | gpg --import
git verify-tag $tag && git checkout $tag
apps/desktop/telement/reproducible/build.sh $tag rebuilt

# The checksums in the release's notes
curl -fsSL https://git.hloth.dev/api/v1/repos/telement/telement-desktop/releases/tags/$tag | jq -r .body | tr -d '\r' |
    sed -n '/^-----BEGIN PGP SIGNED MESSAGE-----$/,/^-----END PGP SIGNATURE-----$/p' > notes.asc
gpg --verify notes.asc
gpg --decrypt notes.asc 2> /dev/null | grep -E '^[0-9a-f]{64}  ' > notes.sums
(cd rebuilt && sha256sum --check --ignore-missing ../notes.sums)
```

The last command must say `OK` for all six files.

To rebuild the Mac apps, you need an Apple silicon Mac with 10 GB of free disk space and Xcode 27.0 (27A266a), which Apple's developer site offers to any Apple Account. If it isn't `/Applications/Xcode.app`, set `DEVELOPER_DIR=/Applications/<name>.app/Contents/Developer`. Run the commands above without `build.sh` and the last one, download the release's two Mac zips and its Linux tar.gz into a new folder `release` there, then:

```sh
(cd release && shasum -a 256 --check --ignore-missing ../notes.sums)
apps/desktop/telement/reproducible/macos-build.sh $tag release
apps/desktop/telement/reproducible/macos-verify.sh release/macos-unsigned.tar.gz release
```

The first command must say `OK` for all three files, and the last must show a ✓ for both zips. The web app in the Mac apps comes from the Linux tar.gz, which the container rebuilds.

To check GitHub's attestation of a file instead, with GitHub's `gh` signed in:

```sh
gh attestation verify <file> --repo telement-messenger/telement-desktop --source-digest "$(git rev-parse "$tag^{commit}")" --deny-self-hosted-runners
```

| What                                                            | Pinned by                                                                                    |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Base system, C compiler and Rust                                | the digest of the image in the [Dockerfile](./apps/desktop/telement/reproducible/Dockerfile) |
| Node, zig and cargo-zigbuild                                    | [tools.sha256](./apps/desktop/telement/reproducible/tools.sha256)                            |
| pnpm and the JavaScript packages                                | `package.json` and `pnpm-lock.yaml`                                                          |
| Electron                                                        | the SHA-256 in its npm package                                                               |
| electron-builder's tools: fpm, NSIS and 7-Zip                   | their SHA-256 in `app-builder-lib`                                                           |
| Electron's headers, for the smart card module on Linux and Macs | Electron's version                                                                           |
| Xcode, Node, pnpm and Rust for the Mac apps                     | `macos-build.sh`                                                                             |
| Rust crates                                                     | `apps/desktop/native/telement-media/Cargo.lock`                                              |
| Microsoft's C runtime for Windows                               | its SHA-256 in `windowsRuntime.ts`                                                           |
| Times and the copyright year in the packages                    | the commit's time                                                                            |
| Paths in the files                                              | the source is always built in `/telement`, on a Mac in `/private/tmp/telement-release`       |
