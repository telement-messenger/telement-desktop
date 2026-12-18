# Telement

Telement is a Telegram-style Element fork for Matrix.

<img src="telement/readme/player-speed-menu.webp" alt="The player under a chat's header with its speed menu at 1.5x, over a round video message, a voice message and a Telegram sticker" width="350" />
<img src="telement/readme/conversation-light.webp" alt="A group chat in the light theme, next to the chat list" width="350" />
<img src="telement/readme/conversation-dark.webp" alt="The same chat in the dark theme on a wallpaper, with GIFs from GIPHY open" width="350" />

**[Download from releases](https://git.hloth.dev/telement/telement-desktop/releases)**

## Features

- **Telegram design:** bubbles, chat list, pins, drafts, read checks, quick reactions, chat wallpapers, redesigned
  panes, settings and search, some gestures
- **Video messages:** round video messages, app-wide player, playback speed
- **Stickers:** Stickers tab (static, video, animated), favorites and recents, pack editor, sticker suggestions
- **GIFs:** GIPHY search
- **Media and files:** download progress, "Save as…"
- **Import from Telegram:** sign in to Telegram in the app to import your sticker sets, favorite stickers and saved GIFs
- **Privacy:** no analytics, no crash reports, no bug-report uploads

All releases are signed with GPG. macOS releases are notarized.

<details>
<summary>apt repository installation (Debian, Ubuntu)</summary>

```sh
sudo curl -fsSL https://git.hloth.dev/api/packages/telement/debian/repository.key -o /etc/apt/keyrings/telement.asc
echo "deb [signed-by=/etc/apt/keyrings/telement.asc] https://git.hloth.dev/api/packages/telement/debian stable main" | sudo tee /etc/apt/sources.list.d/telement.list
sudo apt update && sudo apt install telement-desktop
```

</details>

## Building

[TELEMENT.md](./TELEMENT.md) covers what is specific to the fork. Build the desktop app with
`apps/desktop/telement/build.sh`: `--dir` for an unpacked app, no arguments for installers.

## Licensing

Copyright (c) 2026 Viktor Shchelochkov<br>
Copyright (c) 2014-2017 OpenMarket Ltd<br>
Copyright (c) 2017 Vector Creations Ltd<br>
Copyright (c) 2017-2025 New Vector Ltd

Telement as a whole is licensed under the GNU Affero General Public License v3.0 only (AGPL-3.0-only): see
[LICENSE-AGPL-3.0](LICENSE-AGPL-3.0). Each source file's SPDX header states its own license; some files, mostly from
Element Web, also allow other licenses. Telement comes with no warranty; see the license for details.

Third-party notices ship with the app in `THIRD-PARTY-NOTICES.txt`.

Telement is not affiliated with Telegram, Element or the Matrix.org Foundation.
