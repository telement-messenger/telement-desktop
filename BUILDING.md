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
apps/desktop/telement/build.sh         # installers
DIST_VERSION=1.12.38-1 pnpm --filter element-web dist   # the web app to host, in apps/web/dist
```

Signing, notarization and the API keys are in [TELEMENT.md](./TELEMENT.md#building).

## Reproducible releases

From the release after 1.12.38-2, the files for Linux, Windows and the web can be rebuilt from the release's tag, the same byte for byte. Two cloud providers and GitHub Actions build each tag, and must all get the same files before they are signed. GitHub attests the files once they are published, only if they are the ones it built. Each release's notes link to these runs and to the attestation. The macOS app isn't covered yet.

To rebuild a release yourself, you need git, jq, GnuPG and Docker or Podman, 8 GB of memory and an x86-64 computer; an ARM one emulates it and takes much longer. Tags and release notes are signed with the key `036F7D224297D873A4FCE9DA299E9A450132A28C`, which `git verify-tag` and `gpg --verify` must name.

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

To check GitHub's attestation of a file for Linux, Windows or the web instead, with GitHub's `gh` signed in:

```sh
gh attestation verify <file> --repo telement-messenger/telement-desktop --source-digest "$(git rev-parse "$tag^{commit}")" --deny-self-hosted-runners
```

| What                                                   | Pinned by                                                                                    |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Base system, C compiler and Rust                       | the digest of the image in the [Dockerfile](./apps/desktop/telement/reproducible/Dockerfile) |
| Node, zig and cargo-zigbuild                           | [tools.sha256](./apps/desktop/telement/reproducible/tools.sha256)                            |
| pnpm and the JavaScript packages                       | `package.json` and `pnpm-lock.yaml`                                                          |
| Electron                                               | the SHA-256 in its npm package                                                               |
| electron-builder's tools: fpm, NSIS and 7-Zip          | their SHA-256 in `app-builder-lib`                                                           |
| Electron's headers, for the smart card module on Linux | Electron's version                                                                           |
| Rust crates                                            | `apps/desktop/native/telement-media/Cargo.lock`                                              |
| Microsoft's C runtime for Windows                      | its SHA-256 in `windowsRuntime.ts`                                                           |
| Times and the copyright year in the packages           | the commit's time                                                                            |
| Paths in the files                                     | the source is always built in `/telement`                                                    |
