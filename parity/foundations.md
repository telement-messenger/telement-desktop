# Foundations

What every other area builds on: the product rule and fork principles, Telement's identity, what it removed from Element, its English wording, and the design system. The main reference is Telegram for macOS in its Day and Night themes; Telegram for iOS and Android are the references for touch.

Values are CSS custom properties: `--cpd-*` names are Compound's (compound-design-tokens 11.3.0 and compound-web 10.8.0 in this tree), `--tl-*` names are Telement's, all in [tokens.css](../packages/shared-components/src/telement/tokens.css). A port can keep Compound's role names and repoint them as described here. A value applies to all four themes (light, dark, light high contrast, dark high contrast) unless an entry says otherwise. An entry without **Data and interop** sends and stores nothing.

### TL-FND-001 Product goal and parity rule

**What:** Telement is Element Web and Element Desktop restyled and extended after Telegram's UX and UI. A port is upstream Element plus every Telement change in these documents, and nothing else.

**Behavior:**

- The reference client is Telegram for macOS. Telegram for Android and iOS, Telegram Desktop (Windows and Linux) and Telegram Web are used where they fit better.
- Telement adds to Element without rewriting it and keeps every Element feature. It changes, hides or removes one only when it conflicts with something Telement builds, and TELEMENT.md's decision log records each case.
- The baseline is the upstream release Telement last merged: Element Web `v1.12.37-rc.1`, shipped as Telement 1.12.37-1. Anything these documents don't describe behaves as in that release.
- Upstream bugs Telement didn't cause are fixed upstream, not in Telement, except those listed under [Upstream pull requests](../TELEMENT.md#upstream-pull-requests), which Telement fixes until Element does.

**Settings:** None.

**Desktop reference:** [TELEMENT.md › Telement](../TELEMENT.md#telement), [Open questions](../TELEMENT.md#open-questions), [Decision log](../TELEMENT.md#decision-log).

**On phones:**

- Pointer gestures (right-click, double-click, hover, opening as the button goes down) need touch equivalents, which the entry's On phones part names.
- The same part says where Telegram's phone apps differ from Telegram for macOS. Example: a double-click replies on macOS; on phones a double tap reacts and a swipe left replies.
- The phone apps don't have the Element Web features that Element's phone apps lack, such as widgets, slash commands and multiple accounts; threads are on by default ([open question 1](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-002 Fork principles: delete what Telement replaces, hardcode Telement's choices

**What:** The rules Telement follows when it changes upstream code, on every platform.

**Behavior:**

- Delete what Telement replaces or drops, with its tests, never hiding it behind a switch, a flag or a config key. The same goes for analytics, metrics and anything that contacts Element's servers.
- Hardcode Telement's choices instead of offering settings or config defaults: chat list message previews always on, no room list sections, GIF search on wherever the build has a GIPHY key, no analytics. Bubbles are the default message layout (the layout setting stays).
- Touch no more than the change needs: no reformatting, reordering or renaming of upstream code around it.
- Telement's own code lives in `telement` folders, its strings under `telement|…` keys, and its English for upstream strings in an overrides file, never in upstream's English file (TL-FND-019, TL-FND-020).
- Every upstream merge is reviewed by hand, so unused code isn't kept to make merges easier.

**Settings:** None.

**Desktop reference:** [TELEMENT.md › Changing upstream code](../TELEMENT.md#changing-upstream-code).

**Priority:** P1

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-FND-003 Design rules carried over from the Matrogram review

**What:** Lessons from Matrogram, an earlier Telegram-style fork of Element 1.11.102.

**Behavior:**

- Restyle the message action bar and the chat row hover menus, never delete them: they are the keyboard and touch path to reply, react and edit. The action bar shows only for keyboard focus (TL-TML-021).
- Never remove encryption indicators or presence badges without showing them elsewhere.
- Never replace the voice recorder with the video recorder.
- No untranslated strings and no new file without a copyright header.
- Never add Telegram's wallpaper images without a source and license notice.
- Recorded but not built: a tooltip with the shortcode on each emoji in the emoji picker.

**Settings:** None.

**Desktop reference:** [TELEMENT.md › Matrogram review](../TELEMENT.md#matrogram-review), [Emoji.tsx](../packages/shared-components/src/core/EmojiPicker/Emoji.tsx) (the cell the tooltip would go on).

**On phones:**

- The long-press menu and swipe to reply are the paths to reply, react and edit. Keep both, and offer the same three as screen reader actions on each message.
- The shortcode tooltip would be a long-press preview in the emoji picker, which Telegram's phone pickers don't have.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-004 App identity: app ID, product name and URL scheme

**What:** Telement installs and runs beside Element, with its own app ID, name, URL scheme and data folder.

**Behavior:**

- The app ID is `dev.hloth.telement` on Desktop, Android and iOS, and the product name is Telement. App extensions and test builds add a suffix to the ID (TL-SEC-001). Never use one of Element's IDs.
- The one URL scheme, for OAuth callbacks and deep links, is also `dev.hloth.telement` on every platform. The app registers none of Element's schemes and claims no links to Element's domains.
- Single sign-on in the browser (SSO or CAS, on a homeserver without OAuth login) returns through the same scheme.
- The Linux package is `telement-desktop`. Installer metadata: description "Telement: a Telegram-style Matrix client based on Element", author Viktor Shchelochkov <hi@hloth.dev>, homepage https://telement.hloth.dev, repository https://git.hloth.dev/telement/telement-desktop, license AGPL-3.0-only.
- Permission prompts on macOS and iOS: camera "Telement uses the camera for video messages and calls."; microphone "Telement uses the microphone for voice and video messages and calls."
- Desktop's data folder comes from the product name: `~/Library/Application Support/Telement` on macOS, `%APPDATA%\Telement` on Windows. Unpackaged runs (`pnpm start`) use it too, but keep Element's scheme `io.element.desktop`, so OAuth login works only in a packaged build.
- Known gap: when the `ELEMENT_PROFILE_DIR` environment variable is set, Desktop and Element Desktop use the same profile folder.

**Data and interop:**

- The scheme must be the reverse-DNS form of the registered `client_uri` host (`https://telement.hloth.dev`), or the homeserver rejects the client registration and login fails (TL-SEC-001).
- Web links that open the phone apps need `telement.hloth.dev` to serve `apple-app-site-association` and `.well-known/assetlinks.json` naming `dev.hloth.telement`. Telement's web build ships neither; `telement.hloth.dev` is to serve them (TL-FND-007, [open question 9](porting-guide.md#open-questions)).
- A separate app ID needs its own push gateway and credentials (TL-NTF-016).
- Other clients see only the client name and URL that the client information toggle records (TL-SEC-009).

**Settings:** None.

**Desktop reference:** [build.json](../apps/desktop/telement/release/build.json), [package.json](../apps/desktop/package.json), [protocol.ts](../apps/desktop/src/protocol.ts), [packaging.ts](../apps/desktop/telement/packaging.ts), [ElectronPlatform.tsx](../apps/web/src/vector/platform/ElectronPlatform.tsx) (SSO return scheme); tests [variant.test.ts](../apps/desktop/src/telement/variant.test.ts), [ElectronPlatform.test.ts](../apps/web/src/vector/platform/ElectronPlatform.test.ts), [protocol.test.ts](../apps/desktop/src/protocol.test.ts); [TELEMENT.md › What makes it Telement](../TELEMENT.md#what-makes-it-telement), [Known gaps](../TELEMENT.md#known-gaps).

**Priority:** P0 (a scheme that doesn't match `client_uri` breaks OAuth login)

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-FND-005 Brand name and wording

**What:** The app calls itself Telement everywhere. It names Element only where Element's apps or pages are the useful pointer, and then says that any Matrix client works.

**Behavior:**

- Every `%(brand)s` string, the page title and the web manifest say Telement. Without JavaScript: "Sorry, Telement requires JavaScript to be enabled."
- Startup errors: "Your Telement is misconfigured" with "Your Telement configuration contains invalid JSON. Please correct the problem and reload the page." The mobile guide's config error is headed "Error loading Telement". The static pages say "Telement can't load" and "Something went wrong and Telement was unable to load."; the incompatible browser page links "Go to telement.hloth.dev".
- The browser console's developer note: "If you know what you're doing, Telement is open-source, be sure to check out its source code (https://git.hloth.dev/telement/telement-desktop) and contribute!"
- Kept as Element's: "Element Call", Element X in the mobile prompts (TL-FND-007) and Element's help pages (TL-FND-006).
- The name stays, although Element's trademark policy discourages names that incorporate its marks. Telegram for iOS's README asks third-party apps not to use Telegram's name or paper-plane logo; Telement uses neither.

**Data and interop:** config `brand: "Telement"`. Strings `telement|error|misconfigured`, `telement|error|invalid_json`, `telement|console_dev_note`.

**Settings:** a deployment's `config.json` may set `brand`.

**Desktop reference:** [SdkConfig.ts](../apps/web/src/SdkConfig.ts), [index.ts](../apps/web/src/vector/index.ts), [mobile_guide/index.ts](../apps/web/src/vector/mobile_guide/index.ts), [index.html](../apps/web/src/vector/index.html), [unable-to-load.html](../apps/web/src/vector/static/unable-to-load.html), [incompatible-browser.html](../apps/web/src/vector/static/incompatible-browser.html), [MatrixChat.tsx](../apps/web/src/components/structures/MatrixChat.tsx) (console note), [manifest.json](../apps/web/res/manifest.json); [TELEMENT.md › Branding](../TELEMENT.md#branding), [Element trademarks](../TELEMENT.md#element-trademarks).

**On phones:**

- The display name is Telement, and text in which Element's phone app names itself says Telement. Session names: TL-SEC-005.

**Priority:** P1

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-FND-006 Links: Telement site, repository and Element help

**What:** The app's own links go to Telement's site and repository; help links stay with Element's help pages.

**Behavior:**

- The logo links to https://telement.hloth.dev, and the login footer has a "Source code" link to https://git.hloth.dev/telement/telement-desktop.
- "Use Telement Desktop" and download prompts link to https://git.hloth.dev/telement/telement-desktop/releases, with `vector-icons/1024.png` as their logo.
- Link previews of the web app (`og:image`) use https://telement.hloth.dev/logo.png, also the OAuth logo (TL-FND-008).
- Help links go to Element's help pages: `help_url` https://element.io/help, `help_encryption_url` https://element.io/help#encryption, `help_key_storage_url` https://element.io/help#encryption5.
- `web_base_url` keeps Element's default (app.element.io) until Telement hosts its own. It is used for Jitsi widget links and links copied from inside the app.
- Nothing links to Element's issue tracker (TL-FND-017), terms or privacy policy (TL-FND-009). Telement has no issue tracker yet.

**Data and interop:** config `branding.logo_link_url`, `help_url`, `help_encryption_url`, `help_key_storage_url`, `desktop_builds`; constants `TELEMENT_SOURCE_URL` and `TELEMENT_RELEASES_URL`; string `telement|auth_footer|source_code` ("Source code"). The `feedback` config is removed and ignored if a deployment still sets it (TL-DAT-014).

**Settings:** None.

**Desktop reference:** [sourceUrl.ts](../apps/web/src/telement/sourceUrl.ts), [SdkConfig.ts](../apps/web/src/SdkConfig.ts), [AuthFooter.tsx](../apps/web/src/components/views/auth/AuthFooter.tsx), [webpack.config.ts](../apps/web/webpack.config.ts) (`og_image_url`); test [SdkConfig.test.ts](../apps/web/src/SdkConfig.test.ts); [TELEMENT.md › Branding](../TELEMENT.md#branding), [OAuth login](../TELEMENT.md#oauth-login), [Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-007 Download and mobile prompts point to Telement Desktop and other Matrix clients

**What:** Telement has no mobile app yet, so every prompt aimed at phones recommends Element X or any Matrix client, and desktop download prompts point to Telement's releases.

**Behavior:**

- The mobile guide (`/mobile_guide/`, shown to mobile browsers) is titled "Telement Mobile Guide" and headed "Use Matrix on your phone.", or "Join <server> with a Matrix client" when a server is known. Its text: "Telement doesn't work in mobile browsers and has no mobile app yet. Use Element X, or any other Matrix client." with a link to https://matrix.org/ecosystem/clients/.
- Its first step, "Download Element X", links Element X's App Store, Google Play and F-Droid pages. Its sign-in button opens Element X through `https://mobile.element.io/element`, with `?account_provider=<server name>` when the server is known. The logo is 32×32 with the alt text "Telement Logo".
- The toast in phone browsers keeps Element's title and button, which opens the mobile guide, and says "%(brand)s doesn't fully work in mobile browsers. For a better experience, use a Matrix client for your phone, such as Element X."
- The incompatible browser page says "Use a Matrix client on your phone instead" (or "Or use a Matrix client on your phone" after the desktop option).
- Login with a QR code says "Open your Matrix client on your mobile device" (or "…on your other device").
- Element X is the only Element app Telement names, and only the mobile guide keeps an App Store banner, Element X's (`app-id=id1631335820`). A test fails if a file the web app ships names Element Classic or Element Pro (`id1083446067`, `im.vector.app`, `id6502951615`, `io.element.enterprise`).
- Removed: the `mobile_guide_app_variant` config (Element Classic or Element Pro), the Element Classic App Store banner on the static error pages, the web manifest's `related_applications`, and `apple-app-site-association` and `.well-known/assetlinks.json`, which tied the web app's domain to Element's apps.
- To do once Telement's phone apps exist: point these prompts, `mobile_builds`, the App Store banner and the manifest's `related_applications` to them, and let the mobile guide's sign-in button open them ([open question 9](porting-guide.md#open-questions)).

**Data and interop:**

- `desktop_builds`: `available` true, `logo` `vector-icons/1024.png`; `url`, `url_macos`, `url_win64`, `url_win64arm` and `url_linux` all https://git.hloth.dev/telement/telement-desktop/releases.
- `mobile_builds`: `ios` https://apps.apple.com/app/element-x-secure-chat-call/id1631335820, `android` https://play.google.com/store/apps/details?id=io.element.android.x, `fdroid` https://f-droid.org/packages/io.element.android.x.
- Strings `telement|mobile_guide|toast_description`, `telement|incompatible_browser|use_mobile_heading`, `…|use_mobile_heading_after_desktop`, `telement|qr_code_login|open_matrix_client`, `…|open_matrix_client_other_device`.

**Settings:** None.

**Desktop reference:** [SdkConfig.ts](../apps/web/src/SdkConfig.ts), [mobile_guide/index.html](../apps/web/src/vector/mobile_guide/index.html), [mobile_guide/index.ts](../apps/web/src/vector/mobile_guide/index.ts), [MobileGuideToast.ts](../apps/web/src/toasts/MobileGuideToast.ts), [ErrorView.tsx](../apps/web/src/async-components/structures/ErrorView.tsx), [LoginWithQRFlow.tsx](../apps/web/src/components/views/auth/LoginWithQRFlow.tsx), [manifest.json](../apps/web/res/manifest.json); tests [mobile_guide/index.test.ts](../apps/web/src/vector/mobile_guide/index.test.ts), [elementApps.test.ts](../apps/web/src/telement/elementApps.test.ts), [webapp.test.ts](../apps/desktop/src/telement/webapp.test.ts); [TELEMENT.md › Branding](../TELEMENT.md#branding) (Downloads).

**On phones:**

- The phone apps never show these prompts.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-008 App icon, logos and Element trademarks

**What:** Telement's own icon, a white "T" on a blue gradient, everywhere Element's logo was.

**Behavior:**

- Artwork on a 1024 grid: a vertical linear gradient from `#3CB4F0` (top) to `#1D8BCB` (bottom), and a white `#FFFFFF` "T" of two rounded bars, 480×120 at (272, 272) and 120×480 at (452, 272), both with `rx` 60.
- The macOS icon is a full square, which the system masks. All other Desktop and web icons and logos are round with transparent corners.
- The favicon's unread badge is drawn over `vector-icons/144.png`. The web manifest's `theme_color` is `#ffffff`.
- No recolored Element logo: Element's trademark policy forbids altered or confusingly similar logos, and the AGPL grants no trademark rights (section 7(e)).

**Data and interop:**

- Config `branding.auth_header_logo_url` `vector-icons/1024.png` (Desktop). The OAuth `logo_uri` https://telement.hloth.dev/logo.png serves the 1024px icon and must be uploaded again when the icon changes.
- `icon.svg` is the one source of the artwork. Each port keeps a copy, and a change to it is copied to every port.

**Settings:** None.

**Desktop reference:** [icon.svg](../telement/branding/icon.svg), [generate-icons.sh](../telement/branding/generate-icons.sh) (renders every icon), [icon.json](../apps/desktop/build/icon.icon/icon.json), [manifest.json](../apps/web/res/manifest.json); test [favicon.test.browser.ts](../apps/web/src/favicon.test.browser.ts); [TELEMENT.md › Icons](../TELEMENT.md#icons), [Element trademarks](../TELEMENT.md#element-trademarks), [Branding](../TELEMENT.md#branding).

**On phones:**

- The icon fills the square with the gradient, and the system masks it. Never ship Element's icon.
- Android's themed icon and notification icon are the "T" alone. Recommended tint for notifications: the light accent, `#2481cc` (TL-FND-021).
- Deferred with iOS: its dark and tinted icons ([open question 10](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-FND-009 Default client configuration

**What:** The default config keeps Element's homeserver and service defaults and drops what reports to Element.

**Behavior:**

- The default homeserver is matrix.org on every platform. Desktop keeps the deprecated `default_server_name` beside `default_server_config`: without it, a start with no session and no network shows `matrix-client.matrix.org` on the login page.
- Kept: Element's identity server, the Scalar integration manager, the room directory servers, presence turned off for matrix.org, and video rooms with Element Call video rooms on.
- Dropped from Element's Desktop config: `bug_report_endpoint_url`, `uisi_autorageshake_app`, `posthog`, `show_labs_settings`, Element's `terms_and_conditions_links` and `privacy_policy_url`, `setting_defaults` (`RustCrypto.staged_rollout_percent` 60), and Element's MapTiler key; its `map_style_url` is OpenFreeMap's instead.
- `map_style_url` is OpenFreeMap's `https://tiles.openfreemap.org/styles/liberty`, which needs no key or account; a homeserver's tile server (`m.tile_server` in `.well-known`) wins over it.
- `update_base_url` points at Forgejo's latest release API (TL-NTF-004). Added: `branding` and `oidc_metadata`.

**Data and interop:** `apps/desktop/telement/release/config.json`:

```json
{
    "default_server_name": "matrix.org",
    "default_server_config": {
        "m.homeserver": { "base_url": "https://matrix-client.matrix.org" },
        "m.identity_server": { "base_url": "https://vector.im" }
    },
    "brand": "Telement",
    "update_base_url": "https://git.hloth.dev/api/v1/repos/telement/telement-desktop/releases/latest",
    "branding": {
        "auth_header_logo_url": "vector-icons/1024.png",
        "logo_link_url": "https://telement.hloth.dev"
    },
    "oidc_metadata": { "client_uri": "https://telement.hloth.dev", "logo_uri": "https://telement.hloth.dev/logo.png" },
    "integrations_ui_url": "https://scalar.vector.im/",
    "integrations_rest_url": "https://scalar.vector.im/api",
    "integrations_widgets_urls": [
        "https://scalar.vector.im/_matrix/integrations/v1",
        "https://scalar.vector.im/api",
        "https://scalar-staging.vector.im/_matrix/integrations/v1",
        "https://scalar-staging.vector.im/api",
        "https://scalar-staging.riot.im/scalar/api"
    ],
    "room_directory": { "servers": ["matrix.org", "gitter.im"] },
    "enable_presence_by_hs_url": { "https://matrix.org": false, "https://matrix-client.matrix.org": false },
    "features": { "feature_video_rooms": true, "feature_element_call_video_rooms": true }
}
```

TL-DAT-014 lists every config key Telement added, changed and removed.

**Settings:** Desktop users may add a `config.json` to their profile folder, applied over the embedded one.

**Desktop reference:** [release/config.json](../apps/desktop/telement/release/config.json) against [element.io/release/config.json](../apps/desktop/element.io/release/config.json), [SdkConfig.ts](../apps/web/src/SdkConfig.ts); test [variant.test.ts](../apps/desktop/src/telement/variant.test.ts); [TELEMENT.md › What makes it Telement](../TELEMENT.md#what-makes-it-telement), [Open questions](../TELEMENT.md#open-questions).

**On phones:**

- Maps come from the homeserver's tile server, else OpenFreeMap, as on Desktop. Never use Element's MapTiler key.

**Priority:** P1

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-FND-010 Services still contacted by design

**What:** The outside services Telement still talks to, kept on purpose and to be revisited. TL-DAT-018 lists every endpoint.

**Behavior:**

- Element's: the identity server `vector.im`, the Scalar integration manager (`scalar.vector.im`), Jitsi at `meet.element.io`, Element Call, Element's help pages, `web_base_url` app.element.io, and mobile.element.io (the mobile guide's sign-in button).
- GIPHY (`api.giphy.com` and its media hosts) receives the user's IP address and search queries, only while the GIFs tab is used (TL-STK-017).
- Telegram's servers are contacted only during an account import on Desktop. `t.me` links open in the browser.
- Telement's own: Desktop updates from git.hloth.dev (TL-NTF-004) and the apt repository on Linux.
- Gone: Element's update feed (packages.element.io), the changelog fetched from riot.im, the MapTiler key, and PostHog, Sentry and rageshake.

**Data and interop:** config `jitsi.preferred_domain` meet.element.io, `element_call.brand` "Element Call"; TL-FND-009 has the identity server's and Scalar's.

**Settings:** None.

**Desktop reference:** [SdkConfig.ts](../apps/web/src/SdkConfig.ts), [release/config.json](../apps/desktop/telement/release/config.json); [TELEMENT.md › Branding](../TELEMENT.md#branding) (Unchanged on purpose), [Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home), [Open questions](../TELEMENT.md#open-questions).

**On phones:**

- Added: Telement's own push gateway, with push credentials for its app ID (TL-NTF-016).
- The phone apps have no Jitsi, and Element Call doesn't interoperate with Jitsi calls.

**Priority:** P1

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-FND-011 Build-time keys kept out of git

**What:** The GIPHY API key and Telegram API credentials are added at build time and never committed. A build without them works with those features off.

**Behavior:**

- Desktop's `build.sh` writes the packed `webapp/config.json` from `release/config.json`, with the git-ignored `release/config.local.json` merged over it (objects key by key, any other value replaced), then environment variables over both.
- The build reports, without printing the keys, "GIF search is on in this build, with the GIPHY key from <source>." or warns "GIF search is off in this build, as it has no GIPHY key." Likewise for importing from a Telegram account.
- No GIPHY key: no GIFs tab. No Telegram credentials: the import says "This build of Telement can't sign in to Telegram."
- GIPHY wants one key per platform, so Desktop, Android, iOS and a web deployment each have their own. Telegram asks third-party apps to use their own credentials, from my.telegram.org.

**Data and interop:**

- Config: `giphy.api_key` (a string; blank counts as none); `telegram_api_id` (a positive safe integer, or a string of one); `telegram_api_hash` (32 hexadecimal characters, either case).
- Desktop's environment: `TELEMENT_GIPHY_API_KEY`, `TELEMENT_TELEGRAM_API_ID`, `TELEMENT_TELEGRAM_API_HASH` (the Telegram pair applies only when both are set); `TELEMENT_NATIVE_BIN_DIR` points packing at other media helper builds.
- The GIPHY key isn't secret once built, as every GIPHY request shows it. It stays out of git so forks don't use up its quota. A user's own `config.json` can supply one (TL-FND-009).

**Settings:** None.

**Desktop reference:** [build.sh](../apps/desktop/telement/build.sh), [webapp.ts](../apps/desktop/telement/webapp.ts), [telegramCredentials.ts](../apps/desktop/src/telement/telegramCredentials.ts), [giphyConfig.ts](../apps/web/src/telement/gifs/giphyConfig.ts); tests [webapp.test.ts](../apps/desktop/src/telement/webapp.test.ts), [telegramCredentials.test.ts](../apps/desktop/src/telement/telegramCredentials.test.ts), [variant.test.ts](../apps/desktop/src/telement/variant.test.ts); [TELEMENT.md › Building](../TELEMENT.md#building) (GIPHY key), [GIFs](../TELEMENT.md#gifs).

**On phones:**

- Maps need no key, as on Desktop (TL-FND-009). Never use Element's MapTiler key.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-012 Version numbering and release tags

**What:** A Telement version is Element's version plus the number of the release on it, "<Element version>-<release>", so updaters always rank a newer Telement release higher.

**Behavior:**

- 1.12.37-1 is the first release on upstream 1.12.37, 1.12.37-2 the second. The number starts at 1 again with every upstream release merged. It is required: semver ranks a bare 1.12.37 above 1.12.37-2, so a version without it would never count as an update.
- Telement builds on upstream release tags, never `develop`, so upstream's changelog describes what it ships. The tag may be a release candidate (1.12.37-1 is on `v1.12.37-rc.1`).
- Desktop's git tags are `telement-v<version>`, never a bare `vX.Y.Z`, which belongs to upstream.
- Desktop's version is in `apps/web/package.json` and `apps/desktop/package.json`, which Help & about, the packages and the updaters read. `release.ts` refuses a version without the number.
- The deb uses the release number as the Debian revision (1.12.37-1, sorted after 1.12.37), not electron-builder's 1.12.37~1, a prerelease to apt.
- The updater compares the four numbers in order; a version that doesn't match counts as lower than any release.

**Data and interop:** version regex `^(\d+)\.(\d+)\.(\d+)-([1-9]\d*)$`; tag `telement-v1.12.37-1`; Desktop's release files `telement-v<version>-macos-arm64.zip`, `-macos-x86_64.zip`, `-windows-x86_64-setup.exe`.

**Settings:** None.

**Desktop reference:** [forgejoUpdater.ts](../apps/desktop/src/telement/forgejoUpdater.ts) (`compareVersions`), [release.ts](../apps/desktop/telement/release.ts), [packaging.ts](../apps/desktop/telement/packaging.ts); tests [release.test.ts](../apps/desktop/src/telement/release.test.ts), [forgejoUpdater.test.ts](../apps/desktop/src/telement/forgejoUpdater.test.ts), [variant.test.ts](../apps/desktop/src/telement/variant.test.ts); [TELEMENT.md › Versions and release tags](../TELEMENT.md#versions-and-release-tags), [Remotes and branches](../TELEMENT.md#remotes-and-branches).

**On phones:**

- Decided ([open question 5](porting-guide.md#open-questions)): "Element's version" is that of Element's phone app the port is based on, not Element Web's, so 26.12.3 gives 26.12.3-1, and tags take a platform prefix so they don't collide, `telement-android-v26.12.3-1` and `telement-ios-v26.12.3-1`.
- iOS allows only three numbers in an app's version, so there the version is 26.12.3 and the release number goes in the build number.

**Priority:** P1

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-FND-013 License and third-party notices

**What:** Telement as a whole is AGPL-3.0-only and ships the license texts and notices of everything it bundles.

**Behavior:**

- Many upstream files are "AGPL-3.0-only OR LicenseRef-Element-Commercial", so the GPL-3.0 option of other files isn't available for the whole app.
- Telement's own files carry the author as holder and no commercial option, which covers only agreements with Element. No app ships Element's `LICENSE-COMMERCIAL`, and the repositories don't have it; upstream's headers keep naming it.
- Names and links alone don't meet MIT's or Apache-2.0's notice terms, so every app ships the full texts, and its build fails if a bundled work has none. Works that aren't packages (fonts, emoji artwork, the wallpaper pattern, native libraries) are listed by hand.
- Desktop's packages hold `LICENSE-AGPL-3.0`, `COPYRIGHT`, `THIRD-PARTY-NOTICES.txt` and `THIRD-PARTY-LICENSES` (the LGPL-3.0 and GPL-3.0 texts diff-dom needs). `COPYRIGHT` names Telement's author and upstream's holders.
- `notices/generate.ts` builds the notices from what the web and desktop apps bundle, plus Telegram Web A's `pattern.svg` (GPL-3.0-or-later, with its `NOTICE.md`), the default cover photo (CC-BY-SA-4.0), the Twemoji Mozilla font (Apache-2.0 and CC-BY-4.0), KaTeX and other fonts. Rust crates are used under Apache-2.0 where they offer it.
- Help & about credits diff-dom, as LGPL-3.0 section 4c requires: "The <library>diff-dom</library> library is © <author>Johannes Wilm and other contributors</author> used under the terms of <terms>LGPL 3.0</terms>. Its license texts are in THIRD-PARTY-LICENSES, and those of other libraries, fonts and data in THIRD-PARTY-NOTICES.txt, in the app's resources folder."
- gifski (AGPL-3.0-or-later) and libimagequant (GPL-3.0-or-later) in the media helper fit this license.

**Data and interop:** header for Telement's files on every platform, in the file's comment form:

```
/*
Copyright 2026 Your Name

SPDX-License-Identifier: AGPL-3.0-only OR GPL-3.0-only
Please see LICENSE files in the repository root for full details.
*/
```

String `telement|credits|diff_dom`. Output `apps/desktop/telement/release/THIRD-PARTY-NOTICES.txt` (git-ignored).

**Settings:** None.

**Desktop reference:** [notices/](../apps/desktop/telement/notices) (`generate.ts`, `overrides.ts`, `crates.json`, `texts/`), [COPYRIGHT](../apps/desktop/telement/release/COPYRIGHT), [HelpUserSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/user/HelpUserSettingsTab.tsx); tests [notices.test.ts](../apps/desktop/src/telement/notices.test.ts), [variant.test.ts](../apps/desktop/src/telement/variant.test.ts); [TELEMENT.md › Commits, tags and upstream contributions](../TELEMENT.md#commits-tags-and-upstream-contributions), [What makes it Telement](../TELEMENT.md#what-makes-it-telement), [Building](../TELEMENT.md#building), [Media helper](../TELEMENT.md#media-helper).

**On phones:**

- A licenses screen shows each text.
- The AGPL's source offer is a "Source code" link in About (recommended key `telement|about|source_code`) to the port's own repository (Android: https://git.hloth.dev/telement/telement-android).
- Android ships on Google Play and as a build without Google services for F-Droid or Forgejo. The App Store, and whether a third party may ship an AGPL app there, is settled with iOS ([open question 3](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-014 CI on Forgejo

**What:** Telement's CI runs on Forgejo Actions; upstream's GitHub workflows never run.

**Behavior:**

- Each CI job costs money, so lint and tests run locally before pushing.
- Forgejo Actions uses the first of `.forgejo/workflows/`, `.gitea/workflows/` and `.github/workflows/` that exists, even an empty one. `.forgejo/workflows/.gitkeep` keeps that folder present; every port's repository needs the same.
- Desktop's only workflow is `apt.yml`, which puts each published release's deb in the apt repository after checking its signed checksum (TL-NTF-004).
- Telement's update signing key is never in CI. The app stores' signing keys are kept offline like it ([open question 7](porting-guide.md#open-questions)).

**Settings:** None.

**Desktop reference:** [TELEMENT.md › CI](../TELEMENT.md#ci), [Updates](../TELEMENT.md#updates); [apt.yml](../.forgejo/workflows/apt.yml).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-015 No analytics (PostHog removed)

**What:** Telement has no analytics on any platform, not even as an opt-in.

**Behavior:**

- Removed: every tracking call, the opt-in toast, the analytics settings, the decryption failure tracker, the analytics and log settings passed to Element Call (TL-DAT-019), and the `io.element.performance_metric` events sent into rooms (TL-DAT-015).
- Kept: the Devices tab's client information toggle, which records the client's name, version and URL in the user's own account data and always shows (TL-SEC-009).
- The embedded Element Call build still contains PostHog and Sentry code. Telement passes it no analytics, Sentry or rageshake settings and no analytics ID, so it sends nothing.
- Upstream merges keep these deleted, new tracking calls included.

**Data and interop:**

- No longer read or written: account data `im.vector.analytics` (`{ "id": "…", "pseudonymousAnalyticsOptIn": true }`); settings `analyticsOptIn`, `pseudonymousAnalyticsOptIn`; config `posthog`, `analytics_owner`.
- Another Element client of the same account may still write `im.vector.analytics`; Telement ignores it and leaves it alone.

**Settings:** Removed: the analytics section in Security & privacy.

**Desktop reference:** deleted `PosthogAnalytics.ts`, `PosthogTrackers.ts`, `DecryptionFailureTracker.ts`, `AnalyticsToast.tsx`, `AnalyticsLearnMoreDialog.tsx` and `AnalyticsController.ts`, and the `posthog-js` and `@matrix-org/analytics-events` packages; [AccountSettingsHandler.ts](../apps/web/src/settings/handlers/AccountSettingsHandler.ts); [TELEMENT.md › Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home), [Upstream merge log](../TELEMENT.md#upstream-merge-log).

**Priority:** P1

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-FND-016 No crash reporting (Sentry removed)

**What:** Telement sends no crash or error reports anywhere, on any platform.

**Behavior:**

- Sentry is removed from the web app, Desktop and their builds. Errors are logged on the device only.
- Element Call receives no Sentry parameters (TL-DAT-019).

**Data and interop:** Removed config `sentry` (`{ "dsn": "…", "environment": "…" }`).

**Settings:** None.

**Desktop reference:** deleted `apps/web/src/sentry.ts`, the webpack Sentry plugin and `@sentry/electron`; [electron-main.ts](../apps/desktop/src/electron-main.ts), [package.json](../apps/desktop/package.json), [config.json.d.ts](../packages/shared-types/lib/config.json.d.ts); [TELEMENT.md › Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home) (Sentry).

**On phones:**

- The app stores' own crash reports, sent only when the user's device shares them, are the store's: Telement never looks at them and its privacy text doesn't mention them ([open question 6](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-FND-017 No bug reports, rageshake or feedback

**What:** Nothing in the app, on any platform, collects or uploads logs or feedback; bug and security reports are written by hand.

**Behavior:**

- Removed: rageshake log capture and upload; the bug report and feedback dialogs; the user menu's Feedback entry; `/rageshake`; every "submit debug logs" button and link; Help & about's bug reporting section. The rageshake capability Element Call asks for is refused without asking the user.
- Messages keep their explanation and the server's error code but no longer ask for a bug report:
    - A room or space that can't be opened: when looking up its address fails with any error but `M_NOT_FOUND` (which has its own "not found" message), the room preview keeps upstream's title ("%(roomName)s is not accessible at this time.", or "This room or space is not accessible at this time." without a name) and first line ("Try again later, or ask a room or space admin to check if you have access."). The second line is only "%(errcode)s was returned while trying to access the room or space.", without upstream's link to Element's GitHub issues.
    - The room upgrade warning dialog (`/upgraderoom`, or a join rule change that needs a newer room version) says only "This usually only affects how the room is processed on the server.", without "If you're having problems with your %(brand)s, please report a bug."
- In other languages, the room preview's line shows in English until it is translated, and the upgrade dialog's keeps its full translation, which still asks for a bug report, with no link.
- Desktop keeps its own main process log (`main.log` and the one before it, 5 MB each at most) in the app's data folder, for attaching to an issue by hand (TL-NTF-012).

**Data and interop:** Removed config `bug_report_endpoint_url`, `uisi_autorageshake_app` and `feedback` (`existing_issues_url`, `new_issue_url`; TL-DAT-014); removed `UIFeature.Feedback`, the `shouldExportToRageshake` property of setting definitions, `window.mxSendRageshake` and `mxSendSentryReport`. Strings: removed `room|inaccessible_subtitle_2` and `room_settings|advanced|upgrade_warning_dialog_report_bug_prompt_link`; added `telement|room|inaccessible_errcode` (placeholder `errcode`, the error's `errcode` as text); overridden in English `room_settings|advanced|upgrade_warning_dialog_report_bug_prompt`.

**Settings:** Removed: Help & about's bug reporting section.

**Desktop reference:** deleted `apps/web/src/rageshake/*`, `vector/rageshakesetup.ts`, the report and feedback dialogs, and the `getMainProcessLogs` IPC; [main-process-log.ts](../apps/desktop/src/main-process-log.ts), [RoomPreviewBar.tsx](../apps/web/src/components/views/rooms/RoomPreviewBar.tsx) (`MessageCase.OtherError`), [RoomUpgradeWarningDialog.tsx](../apps/web/src/components/views/dialogs/RoomUpgradeWarningDialog.tsx), [overrides.en.json](../apps/web/src/telement/i18n/overrides.en.json); tests [RoomPreviewBar.test.tsx](../apps/web/src/components/views/rooms/RoomPreviewBar.test.tsx), [englishOverrides.test.ts](../apps/web/src/telement/i18n/englishOverrides.test.ts), [SdkConfig.test.ts](../apps/web/src/SdkConfig.test.ts); [TELEMENT.md › Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home) (Bug reports and feedback, Config keys, Kept).

**On phones:**

- No bug report screen, no shake to report, and no prompt to report after a crash.

**Priority:** P1

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-FND-018 Upstream pieces removed (index)

**What:** A checklist of upstream UI that Telement deleted, described in the areas that replace it.

**Behavior:**

- Room list: sections (headers, drag and drop, section dialogs), the Favourites filter (favourites are pinned instead, TL-LST-002 and TL-LST-011), the room row's bell and its general context menu.
- Timeline: the "Jump to first unread message" bar (TL-TML-025 replaces it), download buttons under media, and Electron's native picture context menu.
- Composer: the "+" menu, the emoji and location buttons, the rich text composer's own emoji button and lock, the live recording waveform and clock, and the integration manager's sticker picker.
- Settings and menus: the Quick settings popup with its theme switcher, the Developer tools option, the room Polls settings tab, custom and legacy themes, and the changelog dialog.
- Right panel: the document viewer card (documents open in a full-window viewer instead).
- Prompts and files for Element's other apps (TL-FND-007), and all analytics, crash and bug report code (TL-FND-015 to TL-FND-017).

**Data and interop:** Stored values of removed settings are ignored (TL-DAT-012). A persisted room list filter Telement lacks, such as Element's Favourites, is ignored.

**Settings:** See TL-DAT-012.

**Desktop reference:** `git diff --diff-filter=D v1.12.37-rc.1 HEAD -- apps/web/src packages/shared-components`; [TELEMENT.md › Behavior changes](../TELEMENT.md#behavior-changes), [Upstream merge log](../TELEMENT.md#upstream-merge-log).

**On phones:**

- No check for Element Pro: neither the request for `<server>/.well-known/element/element.json` while a server is chosen, by hand or by a sign-in QR code, nor the "Element Pro required" prompt. Desktop has none.

**Priority:** P1

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-FND-019 English text overrides: sentence case and Telement wording

**What:** Telement's English for upstream strings comes from a separate overrides file, so upstream's English file merges untouched.

**Behavior:**

- 294 overrides, each keyed by translation key, record the upstream English they were written against (`upstream`) and Telement's (`telement`). They cover the strings of apps/web and shared-components.
- Telement's text also shows where another language falls back to English. Other languages keep their translations, and a deployment's custom translations still win.
- Rules and examples:
    - starting a chat: "Start chat" → "New message";
    - signing out of this device: "Remove this device" → "Sign out" (`action|sign_out`, `action|remove_this_device`), "Are you sure you want to remove this device?" → "Are you sure you want to sign out?", "Remove this device anyway" → "Sign out anyway"; other devices keep "Remove this session";
    - sentence case: "Change Password" → "Change password", "Create Account" → "Create account", "Single Sign On" → "Single sign-on", "Leave Space" → "Leave space";
    - American spelling in Settings, dialogs, slash commands, and the room, message and call menus and controls: "Start-up and window behaviour" → "Start-up and window behavior", "Minimise call" → "Minimize call", "authorised" → "authorized", "outside your organisation" → "outside your organization", "Unrecognised command" → "Unrecognized command";
    - media devices: "Input devices" → "Microphones", "Output devices" → "Speakers", "Audio Output" → "Speaker", "No Webcams detected" → "No cameras detected", "webcam" → "camera" everywhere;
    - "Autoplay videos" → "Autoplay video messages"; "Set timezone" → "Time zone";
    - no quotes around names, no space before an ellipsis: "Leave '%(roomName)s'?" → "Leave %(roomName)s?"; "%(displayName)s is typing …" → "%(displayName)s is typing…";
    - curly quotes: `Use "%(query)s" to search` → `Use “%(query)s” to search`.
- The same wording applies on every platform, whatever its strings' keys.
- A test fails when upstream's English for an overridden key changes, or when an override adds placeholders or tags, changes plural forms, names a string upstream dropped or repeats upstream's text. A port keeps its overrides apart and tests them the same way.

**Data and interop:** `apps/web/src/telement/i18n/overrides.en.json`:

```json
{
    "action|start_chat": { "upstream": "Start chat", "telement": "New message" },
    "settings|voip|audio_output_empty": { "upstream": "No Audio Outputs detected", "telement": "No speakers detected" }
}
```

Plural entries hold objects (`{ "one": "…", "other": "…" }`) in both fields.

**Settings:** None.

**Desktop reference:** [englishOverrides.ts](../apps/web/src/telement/i18n/englishOverrides.ts), [overrides.en.json](../apps/web/src/telement/i18n/overrides.en.json), [i18n/settings.ts](../apps/web/src/i18n/settings.ts); tests [englishOverrides.test.ts](../apps/web/src/telement/i18n/englishOverrides.test.ts), [mediaTerms.test.ts](../apps/web/src/telement/i18n/mediaTerms.test.ts), [webpackResolution.test.ts](../apps/web/src/telement/webpackResolution.test.ts); [TELEMENT.md › Changing upstream code](../TELEMENT.md#changing-upstream-code) (Strings), [Behavior changes](../TELEMENT.md#behavior-changes) (English text).

**On phones:**

- Titles are in sentence case on iOS too, where Telegram writes many in title case.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-020 Telement-only strings under telement|… keys

**What:** Every string Telement adds uses a `telement|…` key, so they can be translated and shared as a set.

**Behavior:**

- apps/web: 29 groups, 239 keys (250 strings counting plural forms; 11 plural keys). shared-components: 16 groups, 170 keys (181 strings; 11 plural keys).
- Other languages show these strings in English until Telement has translations, also where a Telement key replaces a translated upstream string.

**Data and interop:**

- apps/web groups: `auth_footer`, `chat_search`, `composer`, `console_dev_note`, `credits`, `error`, `gifs`, `identity_server`, `incompatible_browser`, `keyboard`, `media`, `mobile_guide`, `power_level`, `qr_code_login`, `right_panel`, `room`, `room_list`, `room_settings`, `search`, `settings`, `space_home`, `space_menu`, `space_settings`, `stickers`, `telegram_import`, `threads`, `timeline`, `upload`, `video_note`.
- shared-components groups: `chat_search`, `composer`, `gifs`, `media`, `message_status`, `player`, `profile_header`, `room_list`, `search_field`, `settings_search`, `space_menu`, `stickers`, `telegram_import`, `timeline`, `video_lightbox`, `wallpaper`.
- Examples: `telement|room_list|verification_request_preview` "Verification request"; `telement|timeline|jump_back` "Back to where you were".
- Placeholders use `%(name)s`; tags such as `<b>` wrap rich text; plurals are objects with `one` and `other`.
- Ports keep the key names, so translations can be shared. Where a platform's names can't hold `|`, `telement|<group>|<key>` becomes `telement_<group>_<key>`: `telement_room_list_verification_request_preview`. Strings only the phones need take new keys in the same form, such as `telement|about|source_code`. Desktop-only groups (`console_dev_note`, `incompatible_browser`, `mobile_guide`, `keyboard`) needn't be ported.

**Settings:** None.

**Desktop reference:** [apps/web en_EN.json](../apps/web/src/i18n/strings/en_EN.json) and [shared-components en_EN.json](../packages/shared-components/src/i18n/strings/en_EN.json) (the `telement` blocks); [TELEMENT.md › Changing upstream code](../TELEMENT.md#changing-upstream-code) (Strings), [Branding](../TELEMENT.md#branding).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-021 Telegram blue accent scale

**What:** A 14-step accent scale built on Telegram for macOS's blue replaces Compound's green in every theme, on every platform.

**Behavior:**

- The accent is step 900: `#2481cc` in light themes and `#2ea6ff` in dark ones, Telegram for macOS's day and night accents. Each step keeps the OKLCH lightness and chroma profile of Compound's blue scale, moved to Telegram's hue; high contrast themes move as far as Compound's own blue does.
- Success stays green.
- Compound's action gradient stops are 500, 700, 900, 1100 in light and light high contrast, reversed in dark ones.
- Planned, not built: following the system's accent color (CSS `AccentColor`) where the OS has one.

**Data and interop:** tokens `--tl-accent-100` … `--tl-accent-1400`:

| Step | Light     | Dark      | Light high contrast | Dark high contrast |
| ---- | --------- | --------- | ------------------- | ------------------ |
| 100  | `#fafcfe` | `#001c33` | `#f3f8fd`           | `#011e36`          |
| 200  | `#f4f9fd` | `#001e37` | `#e9f3fd`           | `#002440`          |
| 300  | `#ebf3fc` | `#002541` | `#d9eafb`           | `#012e4f`          |
| 400  | `#dceaf9` | `#002f51` | `#c9e1f9`           | `#01365a`          |
| 500  | `#c1dbf4` | `#013f69` | `#a6cdf4`           | `#034979`          |
| 600  | `#accef0` | `#024c7c` | `#82b9ee`           | `#015d97`          |
| 700  | `#8bbbe9` | `#08609a` | `#4c9ee7`           | `#0778c1`          |
| 800  | `#539bdd` | `#0183d3` | `#0a84d8`           | `#0097f2`          |
| 900  | `#2481cc` | `#2ea6ff` | `#015d9c`           | `#9fd1fe`          |
| 1000 | `#1470b5` | `#5ab3fe` | `#05538a`           | `#add7fe`          |
| 1100 | `#045f9f` | `#7ac1fe` | `#034474`           | `#bfe0fe`          |
| 1200 | `#044a7d` | `#a1d2fe` | `#013963`           | `#cde7ff`          |
| 1300 | `#00345b` | `#cae5fe` | `#002747`           | `#e4f2ff`          |
| 1400 | `#01223e` | `#e1effd` | `#00213c`           | `#ecf6ff`          |

**Settings:** None (hardcoded; no accent choice).

**Desktop reference:** [tokens.css](../packages/shared-components/src/telement/tokens.css), [`_light.pcss`](../apps/web/res/themes/light/css/_light.pcss); test [ChromeColors.test.browser.ts](../apps/web/src/telement/ChromeColors.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Accent).

**On phones:**

- Telegram's phone apps have blues of their own; Telement keeps these values. No system accent color until Desktop follows one.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-022 Accent roles on Compound tokens and where the accent is used

**What:** All of Compound's accent and info roles point at the Telegram scale, so the accent is the app's only blue, and anything drawn on an accent fill is white.

**Behavior:**

- Accent fills: rest 900, hovered 1000, pressed 1100 in light and light high contrast. White on `#2481cc` is 4.1:1, kept by choice (TL-FND-026).
- Dark themes fill with step 800 (`#0183d3`, white 4.05:1), as white on `#2ea6ff` would be 2.6:1. Hovered and pressed they go deeper, 25% and 50% of the way to step 700 in sRGB (`#037ac5`, white 4.6:1, and `#0472b6`, 5.2:1), where a whole step would leave a radio under 3:1 on a dialog; text, icons, lines and focus rings keep 900. Dark high contrast fills with 600 (`#015d97`, white 7:1), hovered 700, pressed 800.
- The focus color (`border-focused`) is a step deeper than the accent in light and light high contrast (1000, so a focused field's label is 5.2:1 on white) and the accent (900) in dark and dark high contrast.
- White in every theme on an accent fill: counter digits, the @, checks, radio dots and switch knobs.
- Primary buttons keep Compound's fill, not the accent: near-black in light themes, near-white with dark text in dark ones (`bg-action-primary-rest`, gray-1400).
- In the accent: links; Compound's info blue (its info alert and the composer's info banner included); focused field labels; search highlights (an accent fill with white text); the BETA pill (an accent badge with 11px white capitals); voice, audio, poll and file controls in other people's bubbles; open header and composer controls (accent glyph, no fill); the ring of a selected settings card; the avatar's edit badge (a 28px accent circle with a white 16px camera); standalone text buttons; the empty state glow; home page tiles; the online presence label; the toggled face pile; mention badges; the jump to bottom counter.
- Gray, not accent: status glyphs next to the room name. Icon buttons use `icon-secondary` at rest (upstream used `icon-tertiary`) and `icon-primary` when hovered.

**Data and interop:** `--cpd-color-…` tokens and the `--tl-accent-*` step each takes:

- `bg-accent-rest`, `bg-accent-hovered` and `bg-accent-pressed` as above; `bg-accent-subtle` 200; `bg-badge-accent` 400; `border-accent-primary` 900; `border-accent-subtle` 700; `icon-accent-primary` 900; `icon-accent-tertiary` 800; `text-action-accent` 900; `text-badge-accent` 1100; `text-link-external` 900.
- Info: `icon-info-primary` 900; `text-info-primary` 1100; `bg-info-subtle` 200; `border-info-subtle` 700; `bg-badge-info` 400; `text-badge-info` 1100; `gradient-info-stop1` 200.
- `--tl-color-on-accent` is `#ffffff`.

**Settings:** None.

**Desktop reference:** [tokens.css](../packages/shared-components/src/telement/tokens.css), [`_CompoundOverrides.pcss`](../apps/web/res/css/telement/_CompoundOverrides.pcss); tests [ChromeColors.test.browser.ts](../apps/web/src/telement/ChromeColors.test.browser.ts), [AppAccents.test.browser.ts](../apps/web/src/telement/AppAccents.test.browser.ts), [OpenControls.test.browser.ts](../apps/web/src/telement/OpenControls.test.browser.ts), [SearchHighlight.test.browser.ts](../apps/web/src/telement/SearchHighlight.test.browser.ts), [MessageAccents.test.browser.ts](../apps/web/src/telement/MessageAccents.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Accent).

**On phones:**

- Primary buttons keep Compound's fill, where Telegram's phone apps use the accent.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-023 Accent text on gray fills

**What:** Accent text and links on Telement's gray fills take the scale's next step in light themes, so they stay readable.

**Behavior:**

- In light themes, accent text on a gray fill is `#1470b5` (step 1000): 4.7:1 on `#f0f2f5` and 4.2:1 on `#e1e6ec`, where `#2481cc` would be 3.7:1 and 3.3:1. On white the accent stays `#2481cc`.
- On the darker gray `#e1e6ec` (code and hidden media in other people's bubbles, the new notification settings' banner, hovered text buttons, pressed rows) it stays under 4.5:1, so that it matches the accent text around it.
- Dark and high contrast themes keep their accent, which is at least 4.7:1 on their own grays.
- The gray fills: other people's bubbles, notices, hidden media placeholders, link previews (in messages and in the composer), inline code and links in code blocks, the open thread summary, settings help and the settings pane, the new notification settings banner, the Markdown viewer, the "typing…" preview on a chat row's gray plate (hovered, focused from the keyboard or with its menu open), the hover and pressed fills of rows (room header, right panel and sticker pack rows included) and text buttons, the email verification's Resend button, and the pinned message and player banners.
- The user's own bubbles turn accent text white (TL-TML-004). Other people's bubbles over a wallpaper are white, so they keep `#2481cc`.

**Data and interop:** `--tl-color-text-accent-on-gray`: `--tl-accent-1000` in light themes, `--tl-accent-900` in dark, light high contrast and dark high contrast. Each gray surface repoints `text-action-accent` and `text-link-external` to it.

**Settings:** None.

**Desktop reference:** [tokens.css](../packages/shared-components/src/telement/tokens.css); `Telement:` comments in [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css) and [DialogFooterView.module.css](../packages/shared-components/src/telement/core/DialogFooterView/DialogFooterView.module.css); test [ControlFills.test.browser.ts](../apps/web/src/telement/ControlFills.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Accent on gray).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-024 Color roles, hover and pressed fills

**What:** One color per role across the app, and one hover and one pressed fill, as strong as the chat list's, for every row and control.

**Behavior:**

- One secondary text color (`text-secondary`) for meta, previews, captions, timestamps and placeholders; one divider (`separator-primary`); one hover fill; one pressed fill, also used for keyboard selection in lists; one media overlay (TL-MED-008).
- Rows, menu items and tabs hover at about 1.12:1 and press at about 1.3:1 against the page. Icon buttons and chips are a step deeper (`bg-subtle-primary` hovered, gray-500 pressed).
- Unread counters and mentions look like the chat list's everywhere, the jump to bottom count included: accent counter, gray when muted, accent @. Red is left for messages that failed to send and for destructive actions.
- Secondary text on a settings row's pressed fill, and on the row chosen in the autocomplete, Forward, Start chat and lists of people, darkens to stay 4.5:1 or more in every theme.

**Data and interop:**

- `--cpd-color-bg-action-secondary-hovered` alpha-gray-300, `--cpd-color-bg-action-secondary-pressed` alpha-gray-400.
- `--tl-color-bg-subtle-pressed` gray-500 (Compound's icon buttons take it when pressed).
- `--tl-color-bg-badge-accent-hovered` accent 500, `--tl-color-bg-badge-accent-pressed` accent 600 (reaction chips).
- `--tl-color-text-secondary-floating` gray-900 (dark gray-1000), the secondary text of floating surfaces (TL-FND-025); `--tl-color-text-secondary-on-pressed` gray-1000 (dark and dark high contrast gray-1100).
- Compound roles Telement relies on (the same in every theme): `text-primary` gray-1400, `text-secondary` gray-900, `icon-secondary` gray-900, `icon-tertiary` gray-800, `separator-primary` gray-400, `bg-subtle-secondary` gray-300, `bg-subtle-primary` gray-400, `border-interactive-primary` gray-800, `border-interactive-secondary` gray-600, `bg-canvas-default` theme-bg; `bg-canvas-default-level-1` is theme-bg in light themes and gray-300 in dark ones.
- Compound's primitives in compound-design-tokens 11.3.0:

| Compound color | Light     | Dark      | Light high contrast | Dark high contrast |
| -------------- | --------- | --------- | ------------------- | ------------------ |
| `theme-bg`     | `#ffffff` | `#101317` | `#ffffff`           | `#101317`          |
| `gray-200`     | `#f7f9fa` | `#181a1f` | `#f0f2f5`           | `#1d1f24`          |
| `gray-300`     | `#f0f2f5` | `#1d1f24` | `#e1e6ec`           | `#26282d`          |
| `gray-400`     | `#e1e6ec` | `#26282d` | `#d7dce3`           | `#2b2e33`          |
| `gray-500`     | `#cdd3da` | `#323539` | `#bdc4cc`           | `#3c3f44`          |
| `gray-600`     | `#bdc4cc` | `#3c3f44` | `#a6adb7`           | `#4a4f55`          |
| `gray-800`     | `#818a95` | `#656c76` | `#6c737e`           | `#79818d`          |
| `gray-900`     | `#656d77` | `#808994` | `#474a51`           | `#acb4bd`          |
| `gray-1000`    | `#595e67` | `#9199a4` | `#3f4248`           | `#b8bfc7`          |
| `gray-1100`    | `#4c5158` | `#a3aab4` | `#35383d`           | `#c8ced5`          |
| `gray-1400`    | `#1b1d22` | `#ebeef2` | `#1a1c21`           | `#f2f5f7`          |
| `red-300`      | `#ffefec` | `#470000` | `#ffdfda`           | `#590000`          |
| `red-400`      | `#ffdfda` | `#590000` | `#ffd1ca`           | `#640000`          |
| `red-700`      | `#ff8c81` | `#9f0d1e` | `#ff4e49`           | `#c81e28`          |
| `red-900`      | `#d51928` | `#fd3e3c` | `#99001a`           | `#ff968c`          |
| `red-1000`     | `#bc0f22` | `#ff665d` | `#8b000c`           | `#ffa79d`          |

- Alpha grays: `alpha-gray-300` light `hsla(216, 89%, 18%, 0.06)`, dark `hsla(280, 41%, 90%, 0.06)`, light high contrast `hsla(213, 90%, 20%, 0.12)`, dark high contrast `hsla(270, 37%, 93%, 0.1)`; `alpha-gray-400` light `hsla(213, 90%, 20%, 0.12)`, dark `hsla(270, 37%, 93%, 0.1)`, light high contrast `hsla(215, 88%, 17%, 0.16)`, dark high contrast `hsla(227, 29%, 91%, 0.13)`; `alpha-gray-600` light `hsla(212, 97%, 12%, 0.26)`, dark `hsla(225, 46%, 95%, 0.2)`, light high contrast `hsla(215, 96%, 10%, 0.35)`, dark high contrast `hsla(213, 85%, 95%, 0.27)`.

**Settings:** None.

**Desktop reference:** [tokens.css](../packages/shared-components/src/telement/tokens.css), [`_CompoundOverrides.pcss`](../apps/web/res/css/telement/_CompoundOverrides.pcss) (icon button pressed fill), theme files `apps/web/res/themes/{light,dark,light-high-contrast}/css/`; tests [ControlFills.test.browser.ts](../apps/web/src/telement/ControlFills.test.browser.ts), [ChromeColors.test.browser.ts](../apps/web/src/telement/ChromeColors.test.browser.ts), [DarkTheme.test.browser.ts](../apps/web/src/telement/DarkTheme.test.browser.ts), [SettingsRows.test.browser.ts](../apps/web/src/telement/SettingsRows.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Color roles).

**On phones:**

- A touched row or control takes the pressed fill, not the platform's ripple or dimming. The hover fill shows only under a mouse or trackpad.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-025 Floating surfaces in dark themes

**What:** Shadows barely show on near-black, so in dark themes menus, pickers, the autocomplete, dropdowns and dialogs sit one gray step above the page, with their fills and separators one step further.

**Behavior:**

- A floating surface repoints Compound's canvas, subtle, action and separator roles at the floating tokens, so everything inside keeps its usual roles.
- In dark themes a floating surface shares the color of other people's bubbles, so it also gets a stronger shadow and, for dialogs, a lighter Glass frame.
- Secondary and red text, and red icons, are 4.5:1 or more on the surface and on hovered items, and in dark themes, which lighten them a step, red ones on pressed items too (4.2:1 in the light theme). What sits on a stronger fill (a key's label, a hovered tab of the composer's drawer) is primary text.
- Disabled fills, dividers, search selection and radio rings stay distinct on it. The player's speed menu and every Compound menu count as floating.

**Data and interop:** tokens `--tl-color-bg-floating*`, `--tl-color-bg-menu-critical-hovered`, `--tl-color-bg-menu-critical-pressed`, `--tl-color-critical-floating`, `--tl-color-separator-floating`, `--tl-shadow-floating`, `--tl-shadow-floating-filter`:

- Light and light high contrast: surface `theme-bg`; hovered alpha-gray-300; pressed alpha-gray-400; subtle secondary gray-300; subtle primary gray-400; subtle pressed gray-500; destructive hovered red-300, pressed red-400; red text and icons red-900; disabled gray-200; frame alpha-gray-400; separator gray-400; shadow `0 4px 24px rgb(0 0 0 / 10%)` (filter `drop-shadow(0 4px 12px rgb(0 0 0 / 10%))`).
- Dark and dark high contrast: surface `bg-canvas-default-level-1` (gray-300); hovered gray-400; pressed gray-500; subtle secondary gray-400; subtle primary gray-500; subtle pressed gray-600; destructive red-900 at 12% (hovered) and 20% (pressed); red text and icons red-1000; disabled gray-400; frame alpha-gray-600; separator gray-500; shadow `0 4px 16px rgb(0 0 0 / 50%)` (filter `drop-shadow(0 4px 8px rgb(0 0 0 / 50%))`).
- Roles repointed: `bg-canvas-default`, `bg-canvas-disabled`, `bg-action-secondary-rest/-hovered/-pressed`, `bg-action-tertiary-rest/-hovered/-selected`, `bg-subtle-secondary`, `bg-subtle-primary`, `--tl-color-bg-subtle-pressed`, `separator-primary`, `text-secondary`, `text-critical-primary` and `icon-critical-primary`.

**Settings:** None.

**Desktop reference:** [tokens.css](../packages/shared-components/src/telement/tokens.css), [`_common.pcss`](../apps/web/res/css/_common.pcss) (`floatingSurface`, `.mx_Dialog`), [`_CompoundOverrides.pcss`](../apps/web/res/css/telement/_CompoundOverrides.pcss); test [ChromeColors.test.browser.ts](../apps/web/src/telement/ChromeColors.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Floating surfaces).

**On phones:**

- Sheets, menus, popovers and alerts take these colors, not the platform's own elevation grays.
- Telegram for iOS draws its context menus on blurred materials; Telement's surfaces are opaque. Blur on iOS is an open choice.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-026 Contrast targets and accepted exceptions

**What:** Text targets 4.5:1 and everything else 3:1, with two deliberate exceptions taken from Telegram.

**Behavior:**

- Targets: 4.5:1 for text, 3:1 for non-text (icons, borders, focus indicators, control states).
- Exception 1: white on the light accent `#2481cc` is 4.1:1. The accessibility checks expect 4.1 for normal text.
- Exception 2: secondary text in the user's own bubble is Telegram's 80% white on the accent, 3.06:1.
- Text enlarged by the system's text size may count as large, where 3:1 is enough.

**Settings:** None.

**Desktop reference:** [preview.tsx](../packages/shared-components/.storybook/preview.tsx) (`contrastRatio`), [element-web-test.ts](../apps/web/playwright/element-web-test.ts), [EventTileView.stories.tsx](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.stories.tsx) (`ownBubbleContrast`), [SeparatorView.module.css](../packages/shared-components/src/resize/separator/SeparatorView.module.css); test [AppAccents.test.browser.ts](../apps/web/src/telement/AppAccents.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-027 Type scale and fonts

**What:** Only Compound's eight type sizes, with semibold in place of bold.

**Behavior:**

- Sizes (line height, letter spacing), in rem from a 16px root, so they follow the font size setting: body-xs 11px (1.5, 0.0048em), body-sm 13px (1.5, −0.0031em), body-md 15px (1.5, −0.0088em), body-lg 17px (1.5, −0.0128em), heading-sm 20px (1.25, −0.0166em), heading-md 24px (1.25, −0.0195em), heading-lg 28px (1.25, −0.0209em), heading-xl 32px (1.25, −0.0216em). Weights: regular 400, medium 500, semibold 600.
- Mapping from upstream's other sizes: 12px → 13 (11 in badges), 18 → 20, 10 → 11; bold → semibold.
- Settings and their dialogs use 11, 13, 15 and 20. Right panel card titles are 17px semibold, like the room name in the room header. Dialog titles are 20px semibold.
- Fonts are upstream's: Inter for text; Fira Code for code in messages, the composer and developer tools; the system's monospace font in a few shared views such as the Markdown viewer; and the bundled Twemoji Mozilla font for emoji while "Use bundled emoji font" is on (its default).

**Data and interop:** Compound tokens `--cpd-font-size-body-xs` to `--cpd-font-size-heading-xl`.

**Settings:** upstream's font size and system font settings (Appearance); `useBundledEmojiFont` (device, default on).

**Desktop reference:** [`_light.pcss`](../apps/web/res/themes/light/css/_light.pcss) (`$font-family`, `$monospace-font-family`), [theme.ts](../apps/web/src/theme.ts) (font imports); tests [SettingsContent.test.browser.ts](../apps/web/src/telement/SettingsContent.test.browser.ts), [RightPanel.test.browser.ts](../apps/web/src/telement/RightPanel.test.browser.ts), [Dialogs.test.browser.ts](../apps/web/src/telement/Dialogs.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Type).

**On phones:**

- Text follows the system's text size, not an in-app font size setting.
- Phones use the system font, as Telegram does, following the system's text size; Desktop keeps Inter ([open question 12](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-028 Identifiers drawn as typed

**What:** Matrix IDs, addresses, server names and code turn off Inter's contextual alternates, so an "x" between digits isn't drawn as a multiplication sign.

**Behavior:**

- Applies to Matrix user and room IDs, room addresses, server names, usernames, copyable values, settings row descriptions and code, also in the user menu, lists of people and after a sender name.
- Kerning and ligatures stay on, and body text keeps the alternates.
- Needed only with a font that has this alternate, as Inter does. To check another font, see whether `@1x2:example.org` draws as typed.
- Fixes element-web#25538.

**Data and interop:** token `--tl-font-feature-settings-identifier: "kern" 1, "liga" 1, "calt" 0`.

**Settings:** None.

**Desktop reference:** [tokens.css](../packages/shared-components/src/telement/tokens.css), [SettingsRow.module.css](../packages/shared-components/src/telement/settings/SettingsRow.module.css), [`_common.pcss`](../apps/web/res/css/_common.pcss) (code); tests [Identifiers.test.browser.ts](../apps/web/src/telement/Identifiers.test.browser.ts), [Identifiers.test.tsx](../packages/shared-components/src/telement/Identifiers.test.tsx).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-029 Radius tokens and concentric containers

**What:** Leaf elements take a fixed radius by role, and containers compute theirs from what they hold, so corners stay concentric.

**Behavior:**

- Leaf radii:
    - inline 4px: `kbd`, inline code, code blocks, checkboxes, emoji cells, search highlights, icon tiles in cards;
    - row 8px: list and menu items, chat list rows, search results, settings rows, text fields, dropdowns, sticker cells;
    - bubble 12px: message bubbles and media flush with their edge, standalone cards (toasts, home page tiles, notices);
    - control, a pill: buttons, icon buttons, badges, chips, tabs, search fields, toggles.
- A container's radius is its child's radius plus the padding between them (plus any outside border), with no cap; if a container looks too round, its padding shrinks. Menus 8 + 4 = 12; surfaces 8 + 16 = 24; dialogs 14 + 16 = 30 around their 28px close button, in a Glass frame of 30 + 12 = 42; the sticker sheet 26px at the top (36px buttons inset 8px) and 34px at the bottom (36px pill inset 16px).
- Bars and fields that can wrap keep their one-line radius, `calc(control height / 2 + inset)`, instead of a pill.
- Docked surfaces (chat list, timeline, panels, headers, composer bar, video stage) have no radius. Avatars (circles) in rows are exempt.
- Inside a bubble or a settings card, an inset child gets `max(12 − inset, 4px)`: a link preview in a bubble or media under a reply quote is 4; bordered boxes in a settings card round to a row's 8.
- Timeline cards are 12 in the bubble layout and 8 in the modern and IRC layouts.
- Kept at upstream sizes: 76px space home tiles and 58px recently viewed tiles.

**Data and interop:** tokens `--tl-radius-inline` 4px, `--tl-radius-row` 8px, `--tl-radius-bubble` 12px, `--tl-radius-control` `--cpd-radius-pill-effect`, `--tl-radius-menu` 12px, `--tl-radius-surface` 24px, `--tl-radius-sheet` `26px 26px 34px 34px`.

**Settings:** None.

**Desktop reference:** [tokens.css](../packages/shared-components/src/telement/tokens.css), [`_CompoundOverrides.pcss`](../apps/web/res/css/telement/_CompoundOverrides.pcss), [`_common.pcss`](../apps/web/res/css/_common.pcss) (`.mx_Dialog`, `--MBody-border-radius` for timeline cards); tests [CompoundOverrides.test.browser.ts](../apps/web/src/telement/CompoundOverrides.test.browser.ts), [TimelineCards.test.browser.ts](../apps/web/src/telement/TimelineCards.test.browser.ts), [Dialogs.test.browser.ts](../apps/web/src/telement/Dialogs.test.browser.ts); [TELEMENT.md › Radius and spacing](../TELEMENT.md#radius-and-spacing).

**On phones:**

- Corners that must be concentric are circular arcs; iOS's continuous corners don't stay concentric under this arithmetic.
- Sheets against the screen's edge keep the system's corner radius. The 26 and 34px rule is for a sheet that floats.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-030 Spacing, control sizes and content edges

**What:** Compound's 4px spacing scale, 36px controls and one content edge per container.

**Behavior:**

- Spacing that isn't on Compound's scale rounds to a step of it: 10px to 8 or 12, 14px to 12 or 16.
- Controls are 36px (Compound md). Buttons with a label hold 20px icons; icon buttons in headers and media viewers hold 24px ones, and legacy call buttons 20px ones.
- Filter chips are 28px, so four fit at the chat list's default width (chat list, Polls dialog, Threads popup and pane): 1px border in `border-interactive-secondary`, 8px side padding, 13px medium primary text trimmed to its cap height. Hovered, the border darkens to `border-interactive-primary` over `bg-subtle-primary`; pressed fills `--tl-color-bg-subtle-pressed`. The selected chip takes the primary button's fill and text (TL-FND-042).
- Reaction chips are 24px, as in Telegram. Menu rows are 32px (TL-FND-035).
- One content edge per container: 12px in the chat list, the room header, right panel cards and their headers; 16px in menus and settings cards; 24px in dialogs and the search dialog. Row highlights sit 4px from a menu's or panel's edge (16px in the search dialog), so row content stays on the edge. A control puts its box on the edge.
- Equal insets: an icon or avatar sits as far from its box's start as from its top and bottom (menu rows excepted).
- Fields stack 16px apart at every font size, and a field at a settings card's top is 16px from its edge.
- Unread counters are 20px tall at the default font size, and one digit is a circle.

**Data and interop:** tokens `--tl-control-size` 36px, `--tl-inset-menu` 4px, `--tl-inset-surface` 16px, `--tl-menu-row-size` 32px, `--tl-menu-icon-gap` 10px, `--tl-menu-separator-spacing` 2px, `--tl-counter-inset` `round(calc((1.25rem - 1cap) / 2), 1px)`. Compound's `--cpd-space-<n>x` is n × 4px: 0.5x, 1x, 1.5x, 2x, then whole steps.

**Settings:** None.

**Desktop reference:** [tokens.css](../packages/shared-components/src/telement/tokens.css), [controlIconButtonProps.ts](../packages/shared-components/src/telement/core/controlIconButtonProps.ts), [`_common.pcss`](../apps/web/res/css/_common.pcss) (`filterChip`); tests [AppControls.test.browser.ts](../apps/web/src/telement/AppControls.test.browser.ts), [Headers.test.browser.ts](../apps/web/src/telement/Headers.test.browser.ts), [RightPanel.test.browser.ts](../apps/web/src/telement/RightPanel.test.browser.ts); [TELEMENT.md › Radius and spacing](../TELEMENT.md#radius-and-spacing) (Controls are 36px, Equal insets, One content edge, Fields stack).

**On phones:**

- Controls draw at these sizes but take touches over at least 44pt on iOS and 48dp on Android.
- Chat rows keep Desktop's sizes on phones, not Telegram's phone metrics ([open question 19](porting-guide.md#open-questions)). The one-edge and concentric rules stay.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-031 Optical centering

**What:** Text and icons are centered on the pixels actually drawn, within 0.5px, not on their boxes.

**Behavior:**

- Text in a fixed-height pill (counters, chips) is trimmed to its cap height and centered on it.
- Icons sit a whole number of pixels inside their box.
- Reaction emoji, the date chevron and the arrow-key hints are centered by their painted pixels.
- Tests measure the painted pixels with the real styles and font.

**Settings:** None.

**Desktop reference:** [TELEMENT.md › Radius and spacing](../TELEMENT.md#radius-and-spacing) (Centering by painted pixels, Tests); browser tests in [apps/web/src/telement/](../apps/web/src/telement), for example [TimelinePieces.test.browser.ts](../apps/web/src/telement/TimelinePieces.test.browser.ts) and [AppControls.test.browser.ts](../apps/web/src/telement/AppControls.test.browser.ts).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-032 Icon sizes, family and Telement glyphs

**What:** Four icon sizes, one icon family (Compound's), and two glyphs Telement adds.

**Behavior:**

- Sizes: 16 (menus, inline status, 24px buttons), 20 (composer, buttons with labels, 28px buttons, toasts, tabs, badges), 24 (header-class icon buttons including media viewer controls, right panel rows) and 48 (media play).
- One family: Compound's outline icons in menus, lists, headers and tabs; Solid only for badges, toasts and status.
- Where Compound's glyph is much smaller than its neighbors, its larger variant is used (`share-ios` for Share). Mark as read keeps Compound's filled envelope, which has no outline variant. An icon that fills its whole box, unlike Compound's, gets a 20px box so it looks as big as its neighbors.
- `DoubleCheckIcon`, Telegram's read mark: Compound's check drawn twice on a 24 grid, 2.5 units left and right of center, the second clipped so its short arm starts past the first's long arm.
- `TrendingIcon`, Telegram's trending glyph, on the same grid with a 2px round stroke: a circle of radius 9 around a rising zigzag and its arrowhead.

**Data and interop:** glyph paths:

```
DoubleCheckIcon (viewBox 0 0 24 24, fill currentColor), Compound's check path:
  "M9.55 17.575q-.2 0-.375-.062a.9.9 0 0 1-.325-.213L4.55 13q-.274-.274-.262-.713.012-.437.287-.712a.95.95 0 0 1 " +
  ".7-.275q.425 0 .7.275L9.55 15.15l8.475-8.475q.274-.275.713-.275.437 0 .712.275.275.274.275.713 0 .437-.275.712" +
  "l-9.2 9.2q-.15.15-.325.212a1.1 1.1 0 0 1-.375.063"
  drawn once with transform translate(-2.5 0), and once with translate(2.5 0) inside a clip path
  "M0.35 25 26.35 -1H30V25Z"
TrendingIcon (viewBox 0 0 24 24, stroke currentColor, width 2, round caps and joins, no fill):
  <circle cx="12" cy="12" r="9"/> <path d="M7.5 15l3.5-3.5 2.5 2.5 3.5-4"/> <path d="M14 9.5h3.5V13"/>
```

**Settings:** None.

**Desktop reference:** [DoubleCheckIcon.tsx](../packages/shared-components/src/telement/core/icons/DoubleCheckIcon.tsx), [TrendingIcon.tsx](../packages/shared-components/src/telement/core/icons/TrendingIcon.tsx); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Icons).

**On phones:**

- Compound's icons and the two glyphs, not the platform's icons or Telegram's phone icons.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-033 Shadows, tooltips and motion durations

**What:** A small, fixed set of shadows, one tooltip and three animation durations.

**Behavior:**

- Four kinds of shadow: floating (menus, pickers, dialogs; TL-FND-025), raised, edge and on media. Only the floating shadow has a token. Each feature that draws another sets its own value, such as the floating round video note's (TL-MED-025) and its paused glyph's `drop-shadow(0 0 4px rgb(0 0 0 / 40%))`.
- One tooltip, Compound's, with no arrow, as in Telegram, and a radius of half a line plus 6px: a pill on one line, a rounded rectangle once it wraps. It stays 6px off its target. Compound's release announcements keep their arrow.
- Three durations: 100ms (fills, as in the dialog footer's buttons), 200ms ease-out (the search field's slide) and 300ms. Exceptions: the jump highlight's 1.5s fade, and the settings search flash (2s: two flashes, then a fade). Reduced motion: TL-FND-053.

**Data and interop:** tokens `--tl-shadow-floating` (TL-FND-025); `--tl-shadow-switch-knob` `0 1px 3px rgb(0 0 0 / 25%), 0 0 1px rgb(0 0 0 / 20%)` (TL-FND-043).

**Settings:** None.

**Desktop reference:** [tokens.css](../packages/shared-components/src/telement/tokens.css), [`_CompoundOverrides.pcss`](../apps/web/res/css/telement/_CompoundOverrides.pcss) (tooltip); test [CompoundOverrides.test.browser.ts](../apps/web/src/telement/CompoundOverrides.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (The rest).

**On phones:**

- Tooltips show only under a mouse or trackpad. On touch, the tooltip's text is the control's accessibility label, with a long-press hint where Telegram has one.
- The system's own transitions, such as a sheet sliding in, keep the system's timing.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-034 Short toasts

**What:** Confirmations and small failures appear as a short toast that goes away after 3 seconds, as long as Telegram's.

**Behavior:**

- Shown in Element's non-urgent toast area at the bottom left of the window, with the text only.
- A toast shown with a key while the same key is still up is extended, not stacked (its text stays the first one's).
- Used for:
    - stickers, with their failures: added to or removed from favorites; recent stickers cleared; the legacy personal pack moved to Telement's packs; a pack added, updated, saved partly, moved, removed, too large to save or not allowed in this room; pack icon and sticker zip import problems; "Link copied" for a pack's link;
    - GIFs: "GIF saved", "GIF saved in place of the oldest one" when the list is full, removed, and failures to save, remove or send;
    - video and voice messages: "Hold longer to record" (keyed `hold-longer`, so repeated short presses extend one toast).

**Data and interop:** `SHORT_TOAST_DURATION_MS = 3000`.

**Settings:** None.

**Desktop reference:** [showShortToast.tsx](../apps/web/src/telement/toast/showShortToast.tsx); test [showShortToast.test.tsx](../apps/web/src/telement/toast/showShortToast.test.tsx); [TELEMENT.md › Stickers pane](../TELEMENT.md#stickers-pane).

**On phones:**

- An overlay at the bottom, above the composer, up for the same 3 seconds, its text announced to screen readers.
- Telegram's phone apps often add Undo to theirs; Telement's have no action.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-035 Menus: one geometry, trailing checks

**What:** Every floating menu and dropdown shares one geometry taken from Telegram for macOS.

**Behavior:**

- 12px corners; 32px rows with no gaps (Telegram's 28px rows at 13px text, scaled to 15px); rows inset 4px from the menu's edge with an 8px highlight radius; 12px side padding, so content sits 16px from the menu's edge; 16px icons with the label 10px after; regular 15px text; separators spanning the highlights, 2px from the rows; title rows as tall as items, their line a separator. Legacy menus keep Element's 146px minimum width.
- Icons, checks, toggles and chevrons sit on the label's first line, also when the label wraps.
- The chosen option has a check at the row's end, 16px from the menu's edge. An option that runs an action shows an icon in the check's place.
- Only submenus have chevrons; other items show none when hovered.
- Destructive items are red, with a red hover as strong as the gray one (TL-FND-025).
- The highlight and the focus ring (2px, inside the highlight) show only while the keyboard is in use, not for the focus an item gets under the mouse.
- A value menu of more than 20 options (time zone, language) starts with a search pill (TL-FND-041).
- Context menus can carry a header above their list (the message menu's quick reactions).
- Autocomplete, read receipts and search results share one dense list spec.

**Data and interop:** tokens in TL-FND-025, TL-FND-029 and TL-FND-030.

**Settings:** None.

**Desktop reference:** [`_CompoundOverrides.pcss`](../apps/web/res/css/telement/_CompoundOverrides.pcss), [Dropdown.tsx](../apps/web/src/components/views/elements/Dropdown.tsx), [GenericDropdownMenu.tsx](../apps/web/src/components/structures/GenericDropdownMenu.tsx), [IconizedContextMenu.tsx](../apps/web/src/components/views/context_menus/IconizedContextMenu.tsx), [ValueRowView.tsx](../packages/shared-components/src/telement/settings/ValueRowView/ValueRowView.tsx); tests [CompoundMenus.test.browser.ts](../apps/web/src/telement/CompoundMenus.test.browser.ts), [ContextMenus.test.browser.ts](../apps/web/src/telement/ContextMenus.test.browser.ts), [Dropdown.test.tsx](../apps/web/src/components/views/elements/Dropdown.test.tsx); [TELEMENT.md › Radius and spacing](../TELEMENT.md#radius-and-spacing) (Menus share one geometry), [Colors, type and components](../TELEMENT.md#colors-type-and-components) (Menus).

**On phones:**

- Rows are at least 44pt tall on iOS and 48dp on Android; the other proportions stay.
- Phones use the system's native menus; Android's takes the trailing check ([open question 13](porting-guide.md#open-questions)).
- A value menu of more than 20 options becomes a list screen with search.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-036 Dialog anatomy and widths

**What:** Every dialog has one layout and one of four widths by kind.

**Behavior:**

- Title, body and footer sit on a 24px edge, with 16px of padding at the top. Every dialog has a 28px close button on the title's line.
- Titles are 20px semibold, start-aligned; hero cards (security flows, a big icon) center theirs.
- Content starts 16px under the title; the footer's labels sit 24px under the content. Body text is the primary text color; help and subtitles are secondary.
- Widths, including the 24px padding on each side:
    - 400px for confirmations and alerts (errors, questions, text prompts, confirming an action on a user, Delete key storage, Unpin all, the sign out dialog, Change recovery key);
    - 480px for forms and any fixed-width dialog nobody sized;
    - 640px for lists and dialogs that show as much as a list (Forward, Invite, Add existing room, View source, developer tools, a widget's own dialog, the screen sharing picker, the Polls dialog, message edit history, the sticker pack editor, the rooms with their own notification setting, the verification method choice when it offers both ways);
    - 980px for tabbed settings;
    - exceptions: 560px for Import from Telegram (QR code and steps side by side), and 608px for the secure backup and cross-signing setup dialogs (upstream's 560px of content).
- Content that scrolls above the footer keeps whole focus rings: it ends 24px above the footer's line, or its scroll area reaches a little past the content edge.
- The dialog is a floating surface (TL-FND-025) with a 30px radius in a 42px Glass frame.
- Unchanged: image and video viewers, the search dialog (60vw, at most 704px), the spinner, maps and the dial pad.

**Settings:** None.

**Desktop reference:** [`_common.pcss`](../apps/web/res/css/_common.pcss) (`.mx_Dialog`, `.mx_Dialog_fixedWidth`, `dialogScrollArea`), [`_SettingsDialog.pcss`](../apps/web/res/css/views/dialogs/_SettingsDialog.pcss), [`_ForwardDialog.pcss`](../apps/web/res/css/views/dialogs/_ForwardDialog.pcss), [`_InviteDialog.pcss`](../apps/web/res/css/views/dialogs/_InviteDialog.pcss), [`_VerificationPanel.pcss`](../apps/web/res/css/views/right_panel/_VerificationPanel.pcss), [askQuestion.ts](../apps/web/src/telement/dialogs/askQuestion.ts); tests [Dialogs.test.browser.ts](../apps/web/src/telement/Dialogs.test.browser.ts), [SettingsDialog.test.browser.ts](../apps/web/src/telement/SettingsDialog.test.browser.ts), [ForwardDialog.test.browser.ts](../apps/web/src/telement/ForwardDialog.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Dialogs).

**On phones:**

- Confirmations and alerts are the system's alerts, with Cancel before the action and destructive actions in red.
- Forms and lists are sheets or full screens with a title bar; the widths don't apply.
- For a choice among actions, Telegram for iOS uses action sheets, and Telegram for Android dialogs with flat text buttons, which match TL-FND-037.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-037 Dialog footer (Telegram text buttons)

**What:** Dialogs end in one shared footer of flat accent text buttons, as Telegram draws them.

**Behavior:**

- Buttons at the end of the last line, Cancel (or the other choices) before the action; red for destructive actions; no filled button.
- Each button is a 36px pill with its label 12px inside. The labels, not the pills, sit on the 24px content edge, so the last button's 18px radius is concentric with the dialog's 30px corner.
- Labels are 15px semibold in the accent. Fills are alpha-gray-300 hovered and alpha-gray-400 pressed, on which the label takes the accent's step for gray (TL-FND-023); a destructive button's are the red ones of TL-FND-025. Fills transition over 100ms, none with reduced motion.
- Disabled buttons use the disabled text color and the not-allowed cursor. A button that can't be used but has a tooltip saying why looks disabled and still shows the tooltip.
- An optional start slot holds a checkbox (Remember my choice) or a button whose label sits on the start edge (a red Remove).
- Buttons wrap and stack 8px apart. A spinner can sit 8px before a running action's label.
- Encryption cards, hero cards, password steps and the widget permission prompt use it too. The green shield confirmation has No before Yes.

**Settings:** None.

**Desktop reference:** [DialogFooterView](../packages/shared-components/src/telement/core/DialogFooterView), [DialogButtons.tsx](../apps/web/src/components/views/elements/DialogButtons.tsx); tests [DialogFooterView.test.tsx](../packages/shared-components/src/telement/core/DialogFooterView/DialogFooterView.test.tsx), [Dialogs.test.browser.ts](../apps/web/src/telement/Dialogs.test.browser.ts), [LegacyDialogButton.test.browser.ts](../apps/web/src/telement/LegacyDialogButton.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Dialogs).

**On phones:**

- iOS alerts keep the system's buttons, in the same order and with the same red.
- An action disabled for a reason says why through its accessibility hint.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-038 Empty state view

**What:** Every empty panel or popover uses one shared view: an icon tile, then text, then buttons.

**Behavior:**

- A 32px icon in a 56px tile (8px radius, alpha-gray-300 fill, secondary icon color), then the text, then buttons, centered both ways in the space given, 16px apart. The description is 8px under the title.
- Panel size (right panel, chat list, space home): 16px padding at the top and bottom and 12px at the sides; 20px semibold title in the primary color; 15px description in the secondary color; text at most 360px wide; buttons stacked at the text's width, 16px apart, 24px under the text.
- Compact size (popovers): 12px padding at the top and bottom and 16px at the sides; no title; a 13px secondary caption at most 280px wide; an optional centered text button such as Retry 16px under it.
- In the right panel's cards (such as empty Files, Pinned messages and Extensions) the view sits over upstream's glow, recolored to the accent: a radial gradient from the accent icon color at 12% to transparent, 642 × 775px, rotated −89.69°, off the card's end.
- Example: an empty space's home shows "No rooms yet", with Add existing room and New room for people who may add rooms.

**Settings:** None.

**Desktop reference:** [EmptyStateView](../packages/shared-components/src/telement/core/EmptyStateView), [`_EmptyState.pcss`](../apps/web/res/css/views/right_panel/_EmptyState.pcss) and [EmptyState.tsx](../apps/web/src/components/views/right_panel/EmptyState.tsx) (right panel glow); tests [EmptyStateView.test.tsx](../packages/shared-components/src/telement/core/EmptyStateView/EmptyStateView.test.tsx), [SpaceHome.test.browser.ts](../apps/web/src/telement/SpaceHome.test.browser.ts), [AppAccents.test.browser.ts](../apps/web/src/telement/AppAccents.test.browser.ts); [TELEMENT.md › Radius and spacing](../TELEMENT.md#radius-and-spacing) (Visible results › Empty states).

**On phones:**

- The panel size fills the screen's content area, and its buttons span the text's width.
- Compound's icons, not the animated stickers Telegram's phone apps often show here (TL-FND-055).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-039 Form fields

**What:** Legacy and Compound text fields share one spec, with a label that floats onto the border. Legacy dropdowns match them.

**Behavior:**

- 36px tall, 1px border in `border-interactive-secondary`, 8px radius, text 12px inside, 15px regular text.
- Hover darkens the border (`border-interactive-hovered`); focus turns it the focus color, with no shadow or second ring.
- A legacy field's label sits inside the field until focus or a value, then floats onto the middle of the top border; a Compound field's label sits on the border all the time. There it is 11px secondary text on the field's background, its text where the input's starts; it takes the focus color while focused and red when invalid.
- A validated value doesn't change a field: only the focused one is in the focus color.
- One invalid look (red border and label) and one disabled look (Compound's disabled border, gray fill, disabled text). Read-only fields have a `bg-subtle-secondary` border.
- A placeholder that only repeats the label is hidden; a field named only for screen readers has no floated label.
- Copy fields are 36px read-only fields. The phone number's country code sits inside the field. The password field's reveal button is a 28px icon button with a 20px icon, centered in the field.

**Settings:** None.

**Desktop reference:** [Field.tsx](../apps/web/src/components/views/elements/Field.tsx), [`_Field.pcss`](../apps/web/res/css/views/elements/_Field.pcss), [`_CompoundOverrides.pcss`](../apps/web/res/css/telement/_CompoundOverrides.pcss) (fields, password reveal, floating label); tests [AppControls.test.browser.ts](../apps/web/src/telement/AppControls.test.browser.ts), [ChromeColors.test.browser.ts](../apps/web/src/telement/ChromeColors.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Fields).

**On phones:**

- Android uses native fields styled like Telegram for Android's, not Desktop's field; iOS is settled later ([open question 15](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-040 Telegram search field

**What:** Every search is Telegram's filled pill: centered at rest, sliding to the start once in use.

**Behavior:**

- A 36px pill filled with `bg-subtle-secondary`, 15px text. At rest the 20px magnifier (secondary icon color) and the placeholder sit in the middle, 8px apart.
- On focus or with text they slide to the start edge, 12px in (200ms ease-out), and a round clear button fades in at the end: a 28px target 4px from the end with a 16px filled circle (`icon-tertiary`, `icon-secondary` when hovered) under a 16px cross in `icon-on-solid-primary` (the page's color: white in light themes, near-black in dark ones). The placeholder is secondary text; typed text is primary.
- The placeholder defaults to "Search" and is also the field's accessible name; the clear button's is "Clear search". Autocomplete and spellcheck are off. The focus ring is drawn inside the pill (2px, focus color), so a container can't clip it.
- Clearing with the pointer also releases the focus, to what holds the field (such as the dialog, which still closes on Escape), so the field rests again; clearing from the keyboard keeps the focus in the field.
- Keys pressed while an input method composes text, such as Enter to accept it or Escape to cancel it, go to neither the results nor the dialog around the field.
- A button variant draws the resting pill as a 36px circle around the magnifier (settings search in windows up to 1024px wide), hovering in `bg-subtle-primary`.

**Data and interop:** strings `action|search` ("Search"), `telement|search_field|clear` ("Clear search").

**Settings:** None.

**Desktop reference:** [SearchFieldView](../packages/shared-components/src/telement/core/SearchFieldView); test [SearchFieldView.test.tsx](../packages/shared-components/src/telement/core/SearchFieldView/SearchFieldView.test.tsx); [TELEMENT.md › Behavior changes](../TELEMENT.md#behavior-changes) (Search fields).

**On phones:**

- On iOS, a Cancel button beside the active field closes the search and the keyboard, as in Telegram for iOS.
- Tapping the clear button keeps the keyboard up, as Telegram does.
- Telegram for Android opens search from a toolbar icon instead. Android's search is native and styled like Telegram for Android's ([open question 15](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-041 Search text normalization

**What:** Value filters and settings search compare text lower-cased and without accents, word by word.

**Behavior:**

- Text is lower-cased without the locale (so a Turkish "I" doesn't become a dotless "ı"), then decomposed (NFKD) with combining marks removed.
- A query splits into words on anything but letters and digits. A query of only spaces or punctuation doesn't filter.
- The search pill of value menus with more than 20 options: an option stays when every word of the query appears anywhere in its normalized label or its other names (`searchTerms`), and the options keep their order. "sao paulo" finds "São Paulo", "buenos aires" finds "America/Argentina/Buenos_Aires".
- Settings search (TL-SET-006) is stricter: every word of the query must start a word of the setting's path (tab, group, label). Settings whose label starts with the whole query come first, then those whose label alone holds every word, then the rest, each in the order the index lists them, at most 50.
- The emoji, sticker and GIF pickers search their own way (see the stickers and GIFs area).

**Data and interop:** the reference functions:

```ts
normalizeSearchText = (text) => text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");
searchWords = (text) =>
    normalizeSearchText(text)
        .split(/[^\p{L}\p{N}]+/u)
        .filter(Boolean);
```

**Settings:** None.

**Desktop reference:** [searchText.ts](../packages/shared-components/src/telement/core/searchText.ts), [filterChoices.ts](../packages/shared-components/src/telement/settings/ValueRowView/filterChoices.ts), [SettingsSearchViewModel.ts](../apps/web/src/viewmodels/telement/settings/SettingsSearchViewModel.ts); test [searchText.test.ts](../packages/shared-components/src/telement/core/searchText.test.ts).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-042 Buttons, text buttons and links

**What:** A short set of button kinds on Compound's md geometry, and underlined inline links.

**Behavior:**

- Kinds: filled, outline and plain (each with a destructive variant), inline links, and icon buttons at 24, 28 and 36px.
- Pill buttons are 36px tall with 20px side padding (16px before an icon), in place of Compound's default 48px too.
- Filled primary buttons are `bg-action-primary-rest` (TL-FND-022) with `text-on-solid-primary`; destructive ones are `bg-critical-primary`.
- Disabled buttons don't fade: disabled text (`text-disabled`); an outline button keeps its gray outline (`border-interactive-secondary`) on `bg-subtle-secondary`; a filled one, red included, turns `bg-subtle-primary`.
- Standalone text and link buttons are semibold and, except in forced colors (TL-FND-056), have no underline. Inline links keep their underline, regular or in the weight of the sentence around them, in the accent.
- Every link that leaves the app is underlined and followed by Compound's pop-out icon: 11px at the default font size, 4px after the last word and kept on that word's line. It opens a new tab.
- Link preview titles use the text color.

**Settings:** None.

**Desktop reference:** [ExternalLink](../packages/shared-components/src/telement/core/ExternalLink), [`_CompoundOverrides.pcss`](../apps/web/res/css/telement/_CompoundOverrides.pcss) (Button lg, tertiary underline), [`_common.pcss`](../apps/web/res/css/_common.pcss) (legacy buttons); tests [ExternalLink.test.tsx](../packages/shared-components/src/telement/core/ExternalLink/ExternalLink.test.tsx), [InlineLinks.test.browser.ts](../apps/web/src/telement/InlineLinks.test.browser.ts), [AppControls.test.browser.ts](../apps/web/src/telement/AppControls.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Buttons).

**On phones:**

- External links open in an in-app browser tab or the browser, and keep the pop-out icon.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-043 Switches and radios

**What:** Telegram's switches, filled gray when off, and Compound's radios with one label gap everywhere.

**Behavior:**

- Switches: the off track is filled with its surface's separator gray instead of outlined; the knob is white in both states with a soft shadow. The border stays, in the track's color, so forced colors still outline the track. Compound's switch size is unchanged.
- High contrast themes fill the off track with Compound's outline color (`border-interactive-primary`), as the separator gray is under 3:1 against the page.
- A disabled switch keeps Compound's disabled knob (flat, no shadow) and checked track; off, its track is the separator gray.
- Radios are 20px, filled with the accent and an 8px white dot when checked, the label 12px after, rows 12px apart.
- A disabled radio's label is gray like its ring, except in an ended poll, which shows the result.
- In dark high contrast the accent fill is under 3:1 on dark cards, so a checked radio is ringed in the accent's border color, poll options in bubbles included; elsewhere the ring is the fill.
- Unselected theme, layout and image size choices use Compound's darker outline gray, 3:1 or more against the card.

**Data and interop:** tokens `--tl-shadow-switch-knob` (TL-FND-033); `--tl-color-bg-switch-off` (only in high contrast themes; elsewhere the off track falls back to `separator-primary`); `--tl-color-border-radio-checked` (`border-accent-primary` in dark high contrast, `initial` elsewhere), which also edges the user's own reaction (TL-TML-013).

**Settings:** None.

**Desktop reference:** [tokens.css](../packages/shared-components/src/telement/tokens.css), [`_CompoundOverrides.pcss`](../apps/web/res/css/telement/_CompoundOverrides.pcss), [`_ToggleSwitch.pcss`](../apps/web/res/css/views/elements/_ToggleSwitch.pcss), [`_StyledRadioButton.pcss`](../apps/web/res/css/views/elements/_StyledRadioButton.pcss); tests [ChromeColors.test.browser.ts](../apps/web/src/telement/ChromeColors.test.browser.ts), [AppAccents.test.browser.ts](../apps/web/src/telement/AppAccents.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Switches, Choices in settings).

**On phones:**

- Switches look the same on both platforms: no outline on the off track and no icon on the knob.
- iOS has no radios; single choices are rows with a check, as in Telegram for iOS.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-044 Telegram letter avatars

**What:** Avatars without a photo use Telegram's look, a gradient with white initials, and every avatar shows its letters until its photo has loaded.

**Behavior:**

- A top-to-bottom gradient from Telegram's avatar palette with white initials, in every theme, running to the avatar's edge. Exception: in the live location list and the user's own sharing status, a letter avatar keeps upstream's 2px live-location ring (`$location-live-color`), as photos there do (TL-ROM-022).
- The initial is the first grapheme of the name, after a leading `@`, `#` or `+`, uppercased, in bold Inter at 56.25% of the avatar's size (at most 60px), centered.
- An avatar keeps its letters if the photo fails, and nothing moves when the photo appears. A photo shown once in the session shows at once the next time.
- Eleven avatar sizes: 14, 16, 20, 24, 32, 36, 40, 48, 64, 80 and 120px.

**Data and interop:** the color comes from the Matrix user or room ID, so every Telement app shows the same color for the same ID: the sum of the ID's UTF-16 code units, modulo 6, plus 1, as Compound computes it. Each of Compound's six colors maps to the nearest Telegram hue:

| Compound color | Top       | Bottom    |
| -------------- | --------- | --------- |
| 1              | `#a0de7e` | `#54cb68` |
| 2              | `#53edd6` | `#28c9b7` |
| 3              | `#e0a2f3` | `#d669ed` |
| 4              | `#82b1ff` | `#665fff` |
| 5              | `#ff885e` | `#ff516a` |
| 6              | `#ffcd6a` | `#ffa85c` |

**Settings:** None.

**Desktop reference:** [`_CompoundOverrides.pcss`](../apps/web/res/css/telement/_CompoundOverrides.pcss), [Avatar.tsx](../packages/shared-components/src/telement/core/Avatar/Avatar.tsx), [BaseAvatar.tsx](../apps/web/src/components/views/avatars/BaseAvatar.tsx); tests [Avatar.test.tsx](../packages/shared-components/src/telement/core/Avatar/Avatar.test.tsx), [CompoundOverrides.test.browser.ts](../apps/web/src/telement/CompoundOverrides.test.browser.ts), [LiveLocationAvatars.test.browser.ts](../apps/web/src/components/views/beacon/LiveLocationAvatars.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Letter avatars, The rest).

**On phones:**

- Telegram's phone apps pick from seven colors of their own; Telement keeps these six.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-045 Presence dot only when online

**What:** Someone offline, or whose presence is unknown, has no presence dot and no avatar notch anywhere, as in Telegram.

**Behavior:**

- Online (or `currently_active`), away (`unavailable`) and busy (`busy`, or MSC3026's unstable `org.matrix.msc3026.busy`) keep Element's dots.
- Someone coming online doesn't reload their avatar's image.
- A low priority, video or public room's badge still takes precedence over presence, as in Element.

**Data and interop:** reads `m.presence` as Element does; nothing sent changes. Matrix.org accounts show no presence, as `enable_presence_by_hs_url` is false for matrix.org (TL-FND-009).

**Settings:** None.

**Desktop reference:** [RoomAvatarViewModel.ts](../apps/web/src/components/viewmodels/avatars/RoomAvatarViewModel.ts), [DecoratedRoomAvatar.tsx](../apps/web/src/components/views/avatars/DecoratedRoomAvatar.tsx), [PresenceIconView.tsx](../apps/web/src/components/views/rooms/MemberList/tiles/common/PresenceIconView.tsx); Playwright `presence/presence.spec.ts`; [TELEMENT.md › Behavior changes](../TELEMENT.md#behavior-changes) (Presence).

**On phones:**

- Telegram's phone apps show a dot only for people who are online. Phones show the online, away and busy dots, as Desktop does, when the server delivers presence, never polling for it ([open question 16](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-046 Instant theme switch

**What:** Switching theme repaints the whole app in one frame; nothing fades from the old theme's colors.

**Behavior:**

- Applies to every switch, high contrast and match system included. Transitions are suspended while the theme changes and resume two animation frames after the new theme is drawn. Overlapping switches keep them off until the last one finishes.
- Compound's colors and the app's own change in the same frame.

**Settings:** None.

**Desktop reference:** [suspendTransitions.ts](../apps/web/src/telement/theme/suspendTransitions.ts), [theme.ts](../apps/web/src/theme.ts), [`_ThemeSwitch.pcss`](../apps/web/res/css/telement/_ThemeSwitch.pcss); tests [suspendTransitions.test.ts](../apps/web/src/telement/theme/suspendTransitions.test.ts), [ThemeSwitch.test.browser.ts](../apps/web/src/telement/ThemeSwitch.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (A theme switch is instant).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-047 Unified keyboard focus ring

**What:** One keyboard focus ring for the whole app, Compound's.

**Behavior:**

- A 2px ring in the focus color, 1px outside the element, following its corners. A component's own ring (inset or none) wins.
- A focused message is marked by the selected band instead of a ring (TL-TML-023). A focused panel separator is drawn in the focus color.
- Pictures, video posters, hidden media and the floating video note draw the ring inside themselves over the picture, in the page's focus color even in the user's own bubbles, with a 1px white line inside it so it shows on any picture; above a caption its top corners follow the bubble's, or are square under the sender's name.
- Menu items draw the ring inside their highlight (TL-FND-035). The selected settings tab is ringed in white, a ring's width inside its plate.
- Scroll areas, timelines and viewers that a click focused draw no ring at the next key press; the controls in them keep theirs.
- A tab focused as its dialog opens (TL-FND-048) is ringed only if the keyboard opened the dialog.

**Data and interop:** `outline: var(--cpd-border-width-2) solid var(--cpd-color-border-focused); outline-offset: var(--cpd-border-width-1);` on `:focus-visible`.

**Settings:** None.

**Desktop reference:** [FocusRing.pcss](../apps/web/res/css/telement/FocusRing.pcss), [`_common.pcss`](../apps/web/res/css/_common.pcss) (`forcedColorsOutline`), [SeparatorView.module.css](../packages/shared-components/src/resize/separator/SeparatorView.module.css); tests [FocusRings.test.browser.ts](../apps/web/src/telement/FocusRings.test.browser.ts), [TimelineNavigation.test.browser.ts](../apps/web/src/telement/TimelineNavigation.test.browser.ts); [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Focus), [Behavior changes](../TELEMENT.md#behavior-changes) (Focus after a click).

**On phones:**

- The ring shows with a hardware keyboard or switch control, never for touch. Screen readers draw their own cursor.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-048 Keyboard navigation and focus order

**What:** Tab follows what is drawn, composite widgets are one Tab stop each, and keys go to the innermost thing that handles them.

**Behavior:**

- Tab follows the order things are drawn in.
- Room info and the chat list filters are one Tab stop each, moved through with the arrow keys, Home and End.
- Virtualized lists (chat list, member list) are a Tab stop only while the focus is outside them, so Tab reaches an item scrolled out of view and Shift+Tab leaves. Pressing their scrollbar doesn't scroll back to the focused item.
- Tab leaves an empty composer at once. Tab and Shift+Tab close a legacy context menu and return focus to its opener.
- A name is a button only where clicking it does something: a reply quote is one Tab stop (the link that jumps to its message), and member list names are not Tab stops.
- A dialog ignores a key that something inside it already handled, so Escape in a menu closes only the menu, and leaves the focus to a menu opened in it, which gives it back when it closes.
- Dialogs with tabs focus the selected tab when they open, so Escape works at once.
- In the search dialog, the Forward dialog, the chat list's search and value row menus the pointer and the arrow keys move one shared selection, so only one row is highlighted. The Forward dialog's preview can't be interacted with.
- A message's time comes after its links and reactions in Tab order. The arrow key that edits the last message skips polls. A thread's message takes focus on right-click as the room's do.

**Settings:** None.

**Desktop reference:** [RovingMenu.tsx](../apps/web/src/telement/right-panel/RovingMenu.tsx), [virtualized-list.ts](../packages/shared-components/src/core/VirtualizedList/virtualized-list.ts), [BasicMessageComposer.tsx](../apps/web/src/components/views/rooms/BasicMessageComposer.tsx), `RoomListPrimaryFilters`; tests [TimelineNavigation.test.browser.ts](../apps/web/src/telement/TimelineNavigation.test.browser.ts), [ForwardDialog.test.browser.ts](../apps/web/src/telement/ForwardDialog.test.browser.ts), Playwright `accessibility/keyboard-navigation.spec.ts`; [TELEMENT.md › Behavior changes](../TELEMENT.md#behavior-changes) (Keyboard, Dialogs with tabs).

**On phones:**

- Screen readers move in the same order, and take a composite widget (the filter chips, the room info rows) as one group.
- With a hardware keyboard, the arrow keys move through the filter chips and lists.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-049 Keyboard shortcuts added, changed and removed

**What:** Telegram's shortcuts for searching, choosing a reply target and switching the recorder, on top of Element's.

**Behavior:**

- New: Ctrl/Cmd+Shift+F "Search all chats" focuses the chat list's search field (also Edit › Search All Chats on Desktop).
- Changed: Ctrl/Cmd+F always opens and focuses the open chat's search bar, in a browser instead of the browser's find. With no chat open it does what Ctrl/Cmd+Shift+F does.
- New: Ctrl/Cmd+Up and Ctrl/Cmd+Down choose the message to reply to (the previous, or the next; past the last one stops replying), only in the room's plain composer while it is empty or a message is already being chosen; with text, and in threads, they move the caret. These are Telegram Desktop's keys.
- New: Ctrl+Alt+V (Cmd+Option+V on macOS) switches the record button between voice and video messages. Where AltGr+V types a character, the character wins; on macOS a letter typed with Option is matched by its key position.
- Changed: the room list section collapse and expand keys (Left and Right arrows) now fold spaces in the space bar, listed under Navigation. Jumping to the first unread message is only Shift+Page Up.
- Removed: Ctrl/Cmd+; for the sticker picker.
- Kept: Ctrl/Cmd+K opens Element's search dialog, as Telegram's opens its quick switcher.
- Settings › Keyboard draws keys as flat tiles, as the search dialog does: 24px tall and at least 24px wide, 8px side padding, 4px radius, `bg-subtle-primary` fill, 13px medium secondary text in the app's font; an arrow key is a square tile around a 16px arrow, with the arrow as text for screen readers and copying. Rows are at least 32px, the keys centered on the name.

**Data and interop:** actions `KeyBinding.telementSearchAllChats`, `KeyBinding.telementReplyToPreviousMessage`, `KeyBinding.telementReplyToNextMessage`, `KeyBinding.telementSwitchRecordMode`; `KeyBinding.searchInRoom` Ctrl/Cmd+F; removed `KeyBinding.showStickerPicker`. Strings `telement|keyboard|search_all_chats` "Search all chats", `…|reply_to_previous_message` "Reply to the previous message", `…|reply_to_next_message` "Reply to the next message", `…|switch_voice_video_messages` "Switch between voice and video messages", `…|space_bar_collapse_space` "Collapse a space in the space bar", `…|space_bar_expand_space` "Expand a space in the space bar".

**Settings:** Removed `ctrlFForSearch` ("Use Ctrl + F to search timeline").

**Desktop reference:** [KeyboardShortcuts.ts](../apps/web/src/accessibility/KeyboardShortcuts.ts), [KeyboardShortcutUtils.ts](../apps/web/src/accessibility/KeyboardShortcutUtils.ts), [KeyBindingsDefaults.ts](../apps/web/src/KeyBindingsDefaults.ts), [KeyBindingsManager.ts](../apps/web/src/KeyBindingsManager.ts) (`isOptionLetter`), [LoggedInView.tsx](../apps/web/src/components/structures/LoggedInView.tsx), [`_KeyboardShortcut.pcss`](../apps/web/res/css/views/settings/_KeyboardShortcut.pcss); [TELEMENT.md › Next version](../TELEMENT.md#next-version), [Behavior changes](../TELEMENT.md#behavior-changes) (Replying, Unread mentions, Chat list search).

**On phones:**

- Hardware keyboards get the same shortcuts, with Cmd on iPad and Ctrl on Android, listed in the system's shortcuts overlay.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-050 Pointer cursors like a native app

**What:** The arrow on every control, as in a native app; the hand only on links in messages.

**Behavior:**

- Every control and what it contains shows the arrow, links outside messages, sliders' thumbs and floating UI (tooltips) included.
- The pointing hand only on links in message text and on link preview headers.
- The I-beam on text fields and composers, also inside a control, and over a message's whole text block, unless the message sits inside a control such as a reply quote.
- Not-allowed on disabled controls, what they contain and their labels.
- Hovering or dragging the left panel's separator no longer changes the cursor of the whole page.

**Settings:** None.

**Desktop reference:** [`_Cursor.pcss`](../apps/web/res/css/telement/_Cursor.pcss); test [Cursor.test.browser.ts](../apps/web/src/telement/Cursor.test.browser.ts); [TELEMENT.md › Behavior changes](../TELEMENT.md#behavior-changes) (Cursors).

**On phones:**

- On an iPad with a pointer, the system's pointer effects take the place of cursors; keep them subtle on rows.
- On Android with a mouse, the hand shows only on message links and the I-beam on text.

**Priority:** Desktop-only. Its counterpart on an iPad or Android device with a mouse or trackpad, the pointer effects and pointer icons above, is P2 and is tracked here.

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-051 Text selection like a native app

**What:** The text of controls can't be selected; message text and fields can.

**Behavior:**

- Not selectable: the text of buttons, labels, menu items, options, switches, tabs, tree items and other controls. A triple click on a control selects nothing.
- Still selectable: message text with the controls inside it (such as a revealed spoiler), links (not treated as controls), and text fields and composers, also inside a control such as a search field's label.

**Settings:** None.

**Desktop reference:** [`_UserSelect.pcss`](../apps/web/res/css/telement/_UserSelect.pcss); test [UserSelect.test.browser.ts](../apps/web/src/telement/UserSelect.test.browser.ts); [TELEMENT.md › Behavior changes](../TELEMENT.md#behavior-changes) (Text selection).

**On phones:**

- Long press opens the message menu, so Telegram's phone apps select message text from that menu ("Select"). Telement's message menu has a "Select text" item that opens the text where it can be selected ([open question 31](porting-guide.md#open-questions)).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-052 Reorder by dragging and from the keyboard

**What:** Reorderable lists and grids accept dragging, Alt with an arrow key, and a right-click menu.

**Behavior:**

- Used for sticker packs in Settings › Stickers (a list) and stickers in the pack editor (a grid).
- Dragging an item onto another drops it before or after that one, by which half the pointer is over: the upper or lower half in a list, the start or end half in a grid. The dragged item dims to 40%, and a 2px line in the accent fill marks where it will land.
- From the keyboard: Alt+Up and Alt+Down move the focused item by one place (in a grid by a row); Alt+Left and Alt+Right move it by one place in grids. It stays in view. What takes the focus in an item announces these keys in `aria-keyshortcuts`, and the help text beside the list or grid names them.
- For people who can't drag, right-clicking an item opens a menu that moves it by one place, "Move up" and "Move down" in a list, "Move left" and "Move right" in a grid, disabled at the ends. An item that can't move has no menu.

**Data and interop:** drag data type `application/x-telement-reorder`, used only inside the app. The sticker features save the order.

**Settings:** None.

**Desktop reference:** [useReorder.ts](../packages/shared-components/src/telement/core/useReorder.ts), [ReorderMenu.tsx](../packages/shared-components/src/telement/core/ReorderMenu.tsx), [StickerPackListView.module.css](../packages/shared-components/src/telement/stickers/StickerPackListView/StickerPackListView.module.css), [StickerPackEditorView.module.css](../packages/shared-components/src/telement/stickers/StickerPackEditorView/StickerPackEditorView.module.css).

**On phones:**

- A long press picks the item up to drag it.
- Screen readers get "Move up" and "Move down" actions (and left and right in grids). Hardware keyboards keep Alt with the arrow keys.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-053 Reduced motion

**What:** When the system asks for reduced motion, animation settings are forced off, animated media stay still, and fades hold.

**Behavior:**

- "Autoplay GIFs", "Autoplay video messages", "Show chat effects" and "Loop animated stickers" are forced off and shown disabled with "Off while your system is set to reduce motion." under their label.
- Animated media follow one mode: loop (setting on), hover (setting off: first frame, plays while hovered or focused) or still (reduced motion). Under reduced motion, GIFs and video messages in chats show their first frame and play only while hovered or focused; animated stickers stay on their first frame even when hovered; the GIFs tab and the sticker picker show first frames.
- Transitions stop, smooth scrolling in settings search included. The chat wallpaper's gradient doesn't step when a message is sent.
- The jump highlight and the settings search flash hold for 2s instead of fading.
- Escape in a menu that would fade out doesn't also close the dialog behind it.
- Changes to the system preference apply at once.

**Data and interop:** media query `(prefers-reduced-motion: reduce)`; `animationMode()` returns `"loop"`, `"hover"` or `"still"`; string `telement|settings|off_for_reduced_motion`.

**Settings:** `autoplayGifs` (account, default true; upstream false), `autoplayVideo` (account, default true; upstream false; now only video messages), `showChatEffects` (room or account, default true), `Stickers.loopAnimated` (account, default true).

**Desktop reference:** [ReducedMotionController.ts](../apps/web/src/settings/controllers/ReducedMotionController.ts), [Settings.tsx](../apps/web/src/settings/Settings.tsx), [animationMode.ts](../apps/web/src/telement/media/animationMode.ts), [prefersReducedMotion.ts](../apps/web/src/telement/media/prefersReducedMotion.ts), [MediaAnimation.ts](../packages/shared-components/src/telement/core/MediaAnimation.ts), [useHoverOrFocus.ts](../packages/shared-components/src/telement/core/useHoverOrFocus.ts), [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css) (`jumpFlash`); tests [ReducedMotionController.test.ts](../apps/web/src/settings/controllers/ReducedMotionController.test.ts), [animationMode.test.ts](../apps/web/src/telement/media/animationMode.test.ts); [TELEMENT.md › Behavior changes](../TELEMENT.md#behavior-changes) (Defaults).

**On phones:**

- Press takes hover's place: with a setting off or reduced motion on, a tap or a press and hold plays a GIF, a video message or an animated sticker. Under reduced motion, stickers stay still even then.
- Android has no reduced motion setting; its "Remove animations" counts as one.
- Telegram's phone apps have a power saving screen with a switch per kind of animation; Telement keeps its four settings.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-054 Right-to-left scope

**What:** Right-to-left support covers message content; the interface itself isn't mirrored, as in Element Web.

**Behavior:**

- It covers quotes, code blocks, captions and other right-to-left text. Telement adds no code only to mirror the interface.
- Mirroring (slider and player fills, bubble tails, the pin's tilt) follows the direction of the text, not the app's language.
- An edited right-to-left message keeps its time clear of its text.
- Interface-only right-to-left fixes don't go upstream.

**Settings:** None.

**Desktop reference:** [vite.config.ts](../packages/shared-components/vite.config.ts) (`lightningcss.exclude: Features.DirSelector` keeps `:dir()` as written); test [rightToLeftStyles.test.browser.tsx](../apps/web/src/telement/build/rightToLeftStyles.test.browser.tsx); [TELEMENT.md › Radius and spacing](../TELEMENT.md#radius-and-spacing) (Right to left), [Upstream pull requests](../TELEMENT.md#upstream-pull-requests).

**On phones:**

- The system mirrors the whole interface for right-to-left languages, as in Telegram's phone apps. Keep that, although Desktop doesn't mirror.
- Inside messages, each text's own direction decides, as on Desktop.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-055 Emoji artwork licensing

**What:** Which emoji artwork Telement may ship: not Apple's and not Telegram's animated emoji.

**Behavior:**

- Apple licenses no emoji artwork, and its fonts only for its own systems. App Store Review Guideline 4.5.6: "Apple emoji may not be used on other platforms or embedded directly in your app binary". On macOS and iOS the system font may draw them.
- Telegram grants no license for its animated emoji: clients download them at runtime, they are in no GPL repository, and their designs follow Apple's.
- Emoji in text stay Element's bundled Twemoji Mozilla font for now (artwork CC-BY 4.0; "Use bundled emoji font", on by default).
- Legitimate alternatives: Google Noto Color Emoji (OFL-1.1 and Apache-2.0), Microsoft Fluent Emoji (MIT), OpenMoji (CC BY-SA 4.0).
- Considered, not built: animated single-emoji messages with Noto Animated Emoji (CC BY 4.0, 881 emoji as Lottie, WebP or GIF), self-hosted rather than loaded from Google. They would look inconsistent next to Twemoji.

**Data and interop:** emoji are sent as Unicode text, so other clients draw them with their own fonts.

**Settings:** `useBundledEmojiFont` (device, default true).

**Desktop reference:** [TELEMENT.md › Emoji artwork](../TELEMENT.md#emoji-artwork); notices entry "Twemoji Mozilla" in [overrides.ts](../apps/desktop/telement/notices/overrides.ts).

**On phones:**

- iOS may draw Apple's emoji through the system font, as Telegram for iOS does.
- Android uses the system's emoji font, Noto Color Emoji, not bundled Twemoji ([open question 14](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-FND-056 Themes: light, dark and high contrast

**What:** Four Compound themes, light, dark and their high contrast variants, each with its own set of Telement tokens; Element's custom and legacy themes are gone.

**Behavior:**

- Theme choices are the pills Light (`light`, the default), Dark (`dark`) and High contrast (`light-high-contrast`), plus "Match system" (on by default on each device), which follows the system's light or dark appearance (TL-SET-013).
- High contrast shows for the light high contrast theme and whenever the system asks for more contrast, so dark high contrast appears only through the system preference, as upstream.
- An account that chose one of Element's custom themes, or legacy-light or legacy-dark, gets the light theme (TL-SET-016).
- High contrast themes differ beyond Compound's own colors: accent anchors moved as far as Compound moves its blue (TL-FND-021), deeper fills in dark high contrast (TL-FND-022), outlined settings cards, the off switch track and the checked radio's ring (TL-FND-043), deeper own bubbles (TL-TML-004) and no chat wallpaper (TL-TML-031).
- Forced colors (Windows' contrast themes) drop every fill, so controls and dialog buttons are outlined, standalone text buttons are underlined, the user's own reactions have a second outline, the selected filter chip takes the system's selection colors, and icons that are white on an accent, selected or own bubble's fill take the system's text color. The focus ring stays (TL-FND-047), and there is no chat wallpaper.
- The picture, video and document viewers always use the dark theme, and its high contrast variant when the app shows a high contrast theme.
- Each switch is instant (TL-FND-046) and recolors the browser's chrome through the page's `theme-color`.

**Data and interop:**

- Settings `theme` (default `"light"`) and `use_system_theme` (device level, default true); Appearance writes both at device level, so they don't roam.
- An account-level `theme` value another Element client wrote (in `im.vector.web.settings`) that names a custom or legacy theme falls back to light.

**Settings:** Settings › Appearance › Theme (TL-SET-013).

**Desktop reference:** [theme.ts](../apps/web/src/theme.ts), [ThemeController.ts](../apps/web/src/settings/controllers/ThemeController.ts), [ThemeWatcher.ts](../apps/web/src/settings/watchers/ThemeWatcher.ts), [tokens.css](../packages/shared-components/src/telement/tokens.css), [isHighContrast.ts](../apps/web/src/telement/media/isHighContrast.ts), [preview.tsx](../packages/shared-components/.storybook/preview.tsx) (the theme toolbar); tests [DarkTheme.test.browser.ts](../apps/web/src/telement/DarkTheme.test.browser.ts), [ChromeColors.test.browser.ts](../apps/web/src/telement/ChromeColors.test.browser.ts), [ThemeSwitch.test.browser.ts](../apps/web/src/telement/ThemeSwitch.test.browser.ts), Playwright `settings/appearance-user-settings-tab/theme-choice-panel.spec.ts`; [TELEMENT.md › Colors, type and components](../TELEMENT.md#colors-type-and-components) (Themes).

**On phones:**

- The same choices, with none of the extra themes and accent colors Telegram's phone apps offer. The system's increased contrast setting turns high contrast on.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐
