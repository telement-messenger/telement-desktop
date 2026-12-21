# Building

You need Node 26, pnpm 12 and Rust, which builds the media helper.

```sh
pnpm install
apps/desktop/telement/build.sh --dir   # an unpacked app in apps/desktop/dist
apps/desktop/telement/build.sh         # installers
```

Signing, notarization, Linux packages, Windows builds and the API keys are in [TELEMENT.md](./TELEMENT.md#building).
