# Accounts and security

This area covers getting into Telement and keeping the account safe: the welcome and sign-in pages, OAuth 2.0 (next-generation auth) and single sign-on with Telement's own client identity and URL scheme, confirming the digital identity after sign-in, encryption setup and recovery, verifying devices and people, the Encryption and Devices tabs, signing out, the client information toggle, the identity server, custom status and Desktop's macOS keychain recovery. Cross-signing, key backup and verification have no Telegram counterpart, so Telement keeps Element's flows and changes only their wording and look. The Telegram references are Telegram for macOS's red "Log Out" row at the end of a settings card and its flat text buttons at the bottom right of every dialog (TL-FND-037). Related entries elsewhere: the Security & privacy tab (TL-SET-021), the settings tab order (TL-SET-001), the profile header with its Sign out row (TL-SET-009), email addresses, phone numbers and account deletion (TL-SET-010), action rows (TL-SET-005), no analytics or crash reporting (TL-FND-015), the default homeserver and identity server (TL-FND-009, TL-FND-010), app identity (TL-FND-004), QR sign-in wording (TL-FND-007), dialogs (TL-FND-036, TL-FND-037), the room header's encryption status (TL-ROM-006), the right panel's panes (TL-ROM-001) and the English overrides (TL-FND-019).

### TL-SEC-001 OAuth 2.0 (next-generation auth) client registration

**What:** On matrix.org and other servers with next-generation auth (Matrix Authentication Service), Telement signs in as its own OAuth client: the server's consent page names Telement, shows its logo and returns to Telement, never to Element.

**Behavior:**

- When the homeserver advertises OAuth 2.0 auth metadata, sign-in and registration happen on the server's pages in the browser, which ask "Continue to Telement?". The redirect brings the user back with the authorization code (upstream flow).
- The app registers itself through dynamic client registration each time the sign-in or registration page prepares a server's OAuth flow, and when a QR sign-in needs a client ID. Nothing is cached between attempts. Only a client ID for the server's issuer in the config's `oidc_static_clients` skips it; Telement's config has none.
- Every Telement app registers the same client data:
    - `client_name` "Telement" (the config's `brand` on Desktop);
    - `client_uri` `https://telement.hloth.dev`, with no path;
    - `logo_uri` `https://telement.hloth.dev/logo.png`;
    - `redirect_uris`: one callback on the scheme `dev.hloth.telement`, the `client_uri` host reversed, with a single slash after the colon;
    - `application_type` `native` (`web` only in a browser build);
    - no `tos_uri` and no `policy_uri`;
    - `response_types` `["code"]`, `token_endpoint_auth_method` `none`, and `grant_types` `authorization_code` and `refresh_token`, plus the device code grant QR sign-in needs.
- No Telement app registers Element's name, `client_uri` (`https://element.io`), schemes or app IDs: the consent page would name Element, and the callback could open Element's app.
- The server refuses a registration, so login fails, unless `client_uri` uses https, the redirect's custom scheme starts with the `client_uri` host in reverse-DNS order (`telement.hloth.dev` gives `dev.hloth.telement`; an https redirect on that host or a subdomain would pass too), and `logo_uri`, `tos_uri` and `policy_uri` are https URLs on that host or a subdomain. Desktop drops a `logo_uri`, `tos_uri` or `policy_uri` on another host before sending, so a wrong logo disappears from the consent page instead of failing the login.
- A test or nightly build that installs beside the release uses a longer scheme, such as `dev.hloth.telement.nightly`, and its own app name as `client_name`.
- Upstream falls back to the config's `terms_and_conditions_links[0]` and `privacy_policy_url` for `tos_uri` and `policy_uri`. Telement's config has neither, so Element's pages are never registered.
- Desktop's callback is `dev.hloth.telement:/vector/webapp/?no_universal_links=true`: the app's page URL with the scheme swapped and the double slash cut to one (RFC 8252, section 7.1). `no_universal_links=true` is upstream's guard against Element X on Apple silicon Macs claiming the callback. The OAuth `state` ends in `:element-desktop-ssoid:<session id>`, so the callback reaches the Desktop profile that started it (TL-SEC-002).
- `https://telement.hloth.dev/logo.png` serves `apps/web/res/vector-icons/1024.png`; upload it again when the icon changes. The site's root, which the consent page links to, returns 404; it needs a page before the phone apps ship.
- Unpackaged Desktop runs use Element's scheme `io.element.desktop`, which doesn't match `client_uri`, so OAuth login can only be tested with a packaged build.

**Data and interop:**

- Config `oidc_metadata` (in `apps/desktop/telement/release/config.json`):

```json
{
    "oidc_metadata": {
        "client_uri": "https://telement.hloth.dev",
        "logo_uri": "https://telement.hloth.dev/logo.png"
    }
}
```

- The registration request Desktop sends (MSC2966 dynamic client registration, now in the Matrix spec's OAuth API). Another platform's release differs only in its redirect's path and query, and in whether it asks for the device code grant (below):

```json
{
    "client_name": "Telement",
    "client_uri": "https://telement.hloth.dev",
    "redirect_uris": ["dev.hloth.telement:/vector/webapp/?no_universal_links=true"],
    "logo_uri": "https://telement.hloth.dev/logo.png",
    "application_type": "native",
    "response_types": ["code"],
    "token_endpoint_auth_method": "none",
    "grant_types": ["authorization_code", "refresh_token"]
}
```

- Desktop adds `urn:ietf:params:oauth:grant-type:device_code` to `grant_types` only when the server's auth metadata lists it. It never asks for a grant the metadata doesn't list: without `authorization_code` or `refresh_token` there, Desktop itself rejects the metadata and sends no registration.
- The server keeps Telement as an OAuth client apart from Element's; how the account page lists its sessions is the server's choice (not checked).

**Settings:** None. Config keys `oidc_metadata.client_uri`, `oidc_metadata.logo_uri` (and the unused `tos_uri`, `policy_uri`), `brand`.

**Desktop reference:**

- Code: [config.json](../apps/desktop/telement/release/config.json) (`oidc_metadata`), [build.json](../apps/desktop/telement/release/build.json) (`protocols`), [BasePlatform.ts](../apps/web/src/BasePlatform.ts) (`getOAuthClientMetadata`, `getOAuthCallbackUrl`), [ElectronPlatform.tsx](../apps/web/src/vector/platform/ElectronPlatform.tsx), [registerClient.ts](../apps/web/src/utils/oauth/registerClient.ts).
- TELEMENT.md: [OAuth login](../TELEMENT.md#oauth-login), [What makes it Telement](../TELEMENT.md#what-makes-it-telement).
- Tests: [variant.test.ts](../apps/desktop/src/telement/variant.test.ts) (the server's rules), [registerClient.test.ts](../apps/web/src/utils/oauth/registerClient.test.ts), [ElectronPlatform.test.ts](../apps/web/src/vector/platform/ElectronPlatform.test.ts), [oidc-native.spec.ts](../apps/web/playwright/e2e/oidc/oidc-native.spec.ts).

**Priority:** P0 (sign-in on matrix.org fails without a valid registration)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SEC-002 URL scheme and SSO callbacks

**What:** Telement answers only to its own URL scheme, `dev.hloth.telement`, for sign-in callbacks and deep links, and never claims Element's `element://` or `io.element.*`, so it installs and signs in beside Element.

**Behavior:**

- Desktop registers with the system only the schemes its build variant lists (`protocols` in `build.json`): `dev.hloth.telement` alone. A second scheme there would be accepted as an older `scheme://` form. Upstream always registered `element://` as well.
- A link on the scheme opens the app keeping only the link's query (sign-in returns) and fragment (deep links such as `dev.hloth.telement:/#/room/#matrix:matrix.org`); any other path is dropped. Links on other schemes are ignored and logged.
- Legacy SSO (`m.login.sso`) and CAS (servers without next-generation auth) open the identity provider in the browser and show "Go to your browser to complete sign in" with a spinner until the browser returns.
- Legacy SSO and CAS return through Telement's scheme, as OAuth does, but with a double slash: the `redirectUrl` is `dev.hloth.telement://vector/webapp/?element-desktop-ssoid=<id>#<fragment after login>`. Upstream hardcoded `element:`, which Telement doesn't register, so the browser had no app to return to (or opened Element Desktop).
- Several Desktop profiles can be signed in at once. Each running instance writes `<session id>: <profile folder>` to `sso-sessions.json` in the default data folder (one entry per profile, the latest). A callback finds its profile from the `element-desktop-ssoid` query parameter (legacy SSO) or from the `state` suffix `:element-desktop-ssoid:<id>` (OAuth, in the query or the fragment, whichever `response_mode` the server used).
- The Linux desktop file declares `MimeType=x-scheme-handler/dev.hloth.telement;`.
- Unpackaged runs keep Element's `io.element.desktop` and `element`. In a browser build the SSO return is the page itself (upstream).

**Data and interop:**

- `apps/desktop/telement/release/build.json`: `"protocols": ["dev.hloth.telement"]`, written into `package.json` as `electron_protocol` `dev.hloth.telement`, with no `electron_legacy_protocol`.
- Query parameter `element-desktop-ssoid` (legacy SSO, on a `dev.hloth.telement://` return); OAuth `state` suffix `:element-desktop-ssoid:<uuid>` (on a `dev.hloth.telement:/` return). Both belong to Desktop's profiles; an app without them sends neither.
- `sso-sessions.json`: `{ "<uuid>": "<profile folder>" }`.
- Upstream local storage keys kept for the SSO return: `mx_sso_hs_url`, `mx_sso_is_url`, `mx_sso_idp_id`.

**Settings:** None.

**Desktop reference:**

- Code: [protocol.ts](../apps/desktop/src/protocol.ts), [build-config.ts](../apps/desktop/src/build-config.ts) (`legacyProtocol`), [electron-builder.ts](../apps/desktop/electron-builder.ts), [ElectronPlatform.tsx](../apps/web/src/vector/platform/ElectronPlatform.tsx) (`getSSOCallbackUrl`, `startSingleSignOn`), [telement-desktop.desktop](../apps/desktop/telement/release/telement-desktop.desktop).
- TELEMENT.md: [What makes it Telement](../TELEMENT.md#what-makes-it-telement).
- Tests: [protocol.test.ts](../apps/desktop/src/protocol.test.ts), [ElectronPlatform.test.ts](../apps/web/src/vector/platform/ElectronPlatform.test.ts), [build-config.test.ts](../apps/desktop/src/build-config.test.ts), [variant.test.ts](../apps/desktop/src/telement/variant.test.ts).

**On phones:**

- `dev.hloth.telement:/#/room/<id or alias>` deep links open the room as on Desktop, but are P2; `matrix.to` links and `matrix:` URIs matter more on a phone.

**Priority:** P0 (sign-in callbacks must return to Telement)

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-SEC-003 Sign-in pages

**What:** The welcome, sign-in, registration and server picker pages are Element's, branded Telement: Telement's logo, "Welcome to Telement", a "Source code" footer link, and fields and dialogs on Telement's spacing and accent.

**Behavior:**

- Welcome (`#/welcome`): the logo (alt text "Telement", linking to `https://telement.hloth.dev`), the heading "Welcome to Telement" (Element's "Be in your element" and its tagline are gone), then "Sign in", "Create account" and, for guests, "Explore rooms". With the config-only feature `feature_login_with_qr` (off by default) and a server that supports MSC4108, "Sign in with QR code" comes first and "Sign in" becomes "Sign in manually".
- Sign-in, registration, forgot password and soft logout keep Element's flows: password login with a "Sign in with" menu (Username, Email address, Phone) unless `disable_3pid_login` is set, SSO buttons, and the server block: "Account provider" ("Host account on" when registering) with the server's name, "Edit", which opens the server picker, and a help button, which opens "Server options".
- Screen readers name the "Sign in with" menu by its label (upstream's label named nothing).
- Footer: "Source code" (`https://git.hloth.dev/telement/telement-desktop`), then upstream's "Powered by Matrix" (`https://matrix.org`). Upstream's links were Blog, Mastodon and GitHub. A config's `branding.auth_footer_links` replaces the default.
- The page is as tall as the app, not the window, so the footer stays inside the window under macOS's hidden-inset title bar.
- Spacing: the card is padded 24px by 60px, the header 24px; fields are 16px apart, between rows and within one; the country code's flag starts where the option text would, with 8px after it.
- Usernames, email addresses, phone numbers, keys and the server name are drawn as typed (TL-FND-028).
- Server picker dialog ("Choose your account provider", or "Decide where your account is hosted" when registering): Continue spans the dialog from edge to edge, "Learn more" and its link start on the 24px edge, the help sits under the options' labels (after the 20px radio and its 12px gap) and the "Other account provider" field ends on the dialog's edge. The help button beside the server is a 24px control with the control radius.
- The check-your-email picture's dot is the accent (`#2481cc`, with a 10% tint ring) instead of Element's green. Hovering "Resend" turns its text to the accent step for gray fills (TL-FND-023).
- While the app loads a stored session, the splash shows a 32px spinner in the middle of the screen and a "Sign out" link (upstream: "Logout"). It gives way to the chats once the first sync completes, from the last session's cache when there is one, so the chats show even while the server can't be reached.
- If syncing fails before then, the splash says what it waits for, in the chat list title's words (TL-LST-015): "Waiting for network…" while the device is offline or the server can't be reached (no response at all), otherwise "Updating…" (the server answers with an error). The words are 15px regular secondary text, centered 16px under the spinner, wrapping within 24px of the screen's edges, and screen readers announce changes. A resource limit error (`M_RESOURCE_LIMIT_EXCEEDED`) keeps upstream's message, its admin contact an underlined link in primary text. Upstream showed "Unable to connect. Retrying…" in a pink box above the spinner.
- QR sign-in steps don't name Element (TL-FND-007). The code a new, signed-out device shows ("Sign in with QR code" on the welcome page) starts with "Open your Matrix client on your mobile device", then tells the user to open "Link new device" there. The code a signed-in device shows from Settings › Devices › "Link new device" starts with "Open your Matrix client on your other device", then to select "Sign in with QR code" there and point the camera.
- English in sentence case through the overrides: "Sign in or create account", "Create account", "Signing in…", "Server options", "Single sign-on", "Go to your browser to complete sign in", "Registration successful", "Country dropdown", "Verification pending".
- Registration and sign-in send no analytics (TL-FND-015).

**Data and interop:** None (local presentation only). Config `branding.auth_header_logo_url` `vector-icons/1024.png`, `branding.logo_link_url` `https://telement.hloth.dev`, optional `branding.auth_footer_links`, `disable_3pid_login`. Strings `telement|auth_footer|source_code`, `telement|qr_code_login|open_matrix_client`, `telement|qr_code_login|open_matrix_client_other_device`, `action|sign_out_before_verify` ("Sign out"), `telement|room_list|sync_status|waiting_for_network` and `…|updating`; upstream's `error|sync` is gone.

**Settings:** None.

**Desktop reference:**

- Code: [AuthFooter.tsx](../apps/web/src/components/views/auth/AuthFooter.tsx), [DefaultWelcome.tsx](../apps/web/src/components/views/auth/DefaultWelcome.tsx) (upstream), [PasswordLogin.tsx](../apps/web/src/components/views/auth/PasswordLogin.tsx), [LoginSplashView.tsx](../apps/web/src/components/structures/auth/LoginSplashView.tsx), [getSyncErrorStatus.ts](../apps/web/src/telement/room-list/getSyncErrorStatus.ts), [LoginWithQRFlow.tsx](../apps/web/src/components/views/auth/LoginWithQRFlow.tsx), [\_AuthBody.pcss](../apps/web/res/css/views/auth/_AuthBody.pcss), [\_ServerPickerDialog.pcss](../apps/web/res/css/views/dialogs/_ServerPickerDialog.pcss).
- TELEMENT.md: [Branding](../TELEMENT.md#branding), [Behavior changes](../TELEMENT.md#behavior-changes) (Splash screen).
- Tests: [LoginSplashView.test.tsx](../apps/web/src/components/structures/auth/LoginSplashView.test.tsx), [LoginSplashView.test.browser.tsx](../apps/web/src/components/structures/auth/LoginSplashView.test.browser.tsx), [MatrixChat.test.tsx](../apps/web/src/components/structures/MatrixChat.test.tsx), [Dialogs.test.browser.ts](../apps/web/src/telement/Dialogs.test.browser.ts) (server picker), [login-consent.spec.ts](../apps/web/playwright/e2e/login/login-consent.spec.ts).

**On phones:**

- A new phone signs in by scanning the code Desktop's "Link new device" shows (TL-SEC-005), rather than showing one. On Android, the welcome page always offers QR sign-in.
- The footer stays clear of the system's bars.
- The server picker says at once when a server lacks something the app needs, instead of failing after sign-in.
- Fields work with password managers and one-time codes; usernames and server names get no autocorrect or capitalization.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SEC-004 Sign out wording

**What:** Signing out of this device is called "Sign out" everywhere: in the Account tab, the Devices tab, its menus and dialogs, while the app loads and in error dialogs. Other sessions keep "Remove this session".

**Behavior:**

- "Sign out" where upstream said "Remove this device" or "Logout":
    - the Account tab's red Sign out row with its icon at the end of the profile card (TL-SET-009);
    - the current session's "…" menu in the Devices tab, and the button in its details;
    - the splash shown while a stored session loads;
    - the session restore error's red button, and the question it opens: "Sign out", "Sign out and remove this device's encryption keys?", Cancel and a red "Sign out".
- Already "Sign out" upstream: the confirm-your-identity card's button (TL-SEC-014) and the reset identity card's cancel button when the user has nothing to verify with.
- Signing out other sessions keeps upstream's "remove" wording: "Remove this session" in a session's details; "Remove all other devices (%(otherSessionsCount)s)" under "Sign out" in the current session's "…" menu; "Remove %(count)s devices" in the Other sessions "…" menu, the selection's bulk button and the confirmation they open ("Are you sure you want to remove %(count)s devices?"). With next-generation auth, another session's details link to the account page instead: "Manage this device", drawn as a link that leaves the app.
- The sessions' destructive menu items are red, with every destructive menu item's red fills (TL-SET-005).
- Signing out asks first (upstream). Only the Account tab's row skips the dialog, when the client has no encryption set up at all, and signs out at once.
    - If the account has another verified device, or no crypto: "Are you sure you want to sign out?" with "Make sure you always have access to another verified device or your recovery key to avoid losing your encrypted chat history.", Cancel and a red "Sign out".
    - If this is the only device and key storage is on: "Make sure you have access to your recovery key before signing out" with "This is your only device. If you sign out, you'll need a recovery key in order to confirm your digital identity and restore your encrypted chats the next time you sign in." The footer reads "Create new recovery key", "Check your recovery key", then a red "Continue to sign out".
    - If key storage is off: "You're about to lose access to your encrypted chats" with a red "Sign out anyway", then "Create recovery key", the suggested step.
    - After checking or creating a key, the success card's footer reads "Take me back to the app", then "Continue to sign out".
    - The dialog is 400px wide (upstream 26rem), named "Sign out", hides its close button after the first step, and a click on the backdrop doesn't close it (upstream).
- The session restore error dialog offers only a red "Sign out" and "Refresh"; Element's "Send logs" is gone (TL-FND-017). The storage eviction dialog ("Missing saved data") says "Sign out and sign in again" (upstream: "Remove this device and sign in again") and its only button is "Sign out".
- Related wording: "Please either downgrade to <version> first or sign out.", "Clearing your browser's storage may fix the problem, but will sign you out and cause any encrypted chat history to become unreadable."

**Data and interop:** None (local presentation only). Overrides in `overrides.en.json`: `action|sign_out` and `action|remove_this_device` ("Sign out"), `auth|logout_dialog|description`, `auth|logout_dialog|check_recovery_key_title`, `auth|logout_dialog|continue`, `auth|logout_dialog|setup_secure_backup_description`, `auth|logout_dialog|skip_key_backup`, `error|session_restore|clear_storage_button`, `error|session_restore|clear_storage_description`, `error|session_restore|description_3`, `error|storage_evicted_description_1`, `error|legacy_crypto_unsupported|actions`. Signing out calls `/logout` as upstream.

**Settings:** None.

**Desktop reference:**

- Code: [overrides.en.json](../apps/web/src/telement/i18n/overrides.en.json), [LogoutDialog.tsx](../apps/web/src/components/views/dialogs/LogoutDialog.tsx), [DeviceDetails.tsx](../apps/web/src/components/views/settings/devices/DeviceDetails.tsx), [CurrentDeviceSection.tsx](../apps/web/src/components/views/settings/devices/CurrentDeviceSection.tsx), [UserProfileSettings.tsx](../apps/web/src/components/views/settings/UserProfileSettings.tsx) (`SignOutButton`), [SessionRestoreErrorDialog.tsx](../apps/web/src/components/views/dialogs/SessionRestoreErrorDialog.tsx).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) (English text).
- Tests: [englishOverrides.test.ts](../apps/web/src/telement/i18n/englishOverrides.test.ts), [DeviceDetails.test.tsx](../apps/web/src/components/views/settings/devices/DeviceDetails.test.tsx), [Dialogs.test.browser.ts](../apps/web/src/telement/Dialogs.test.browser.ts), [logout.spec.ts](../apps/web/playwright/e2e/crypto/logout.spec.ts).

**On phones:**

- Sign out is red text at the end of the settings or profile screen and asks in an alert, Cancel before the red action.
- The recovery steps are full screens or sheets with the same button order.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SEC-005 Encryption and Devices tabs

**What:** Settings › Encryption holds key storage, recovery, the offline device and the advanced details as Telement settings cards; Settings › Devices lists the sessions on cards and ends with the client information toggle.

**Behavior:**

- Encryption tab, in order: Key storage (its toggle, with "Learn more" drawn as a link that leaves the app), Recovery and Offline device (both only while key storage is on), Advanced. Each is a settings group without upstream's separators (TL-SET-003). Setting up or changing the recovery key and resetting the identity show as one of the tab's cards (12px corners, 24px padding), without a border or shadow of their own.
- Offline device (dehydrated device): its label and description always show ("The offline device feature allows you to receive encrypted messages even when you are not signed in to any devices."). Its card says "Active" when the account has an offline device, or "Not available" when the homeserver doesn't support them. There is no card while that is being found out, or when the server supports them but the account has none. Upstream put the status in the heading.
- Advanced:
    - The encryption details (Session ID, Session key) are a table drawn as menu rows: each row reaches 4px from the card's edge with the row radius, its text on the card's 16px content edge with 8px above and below, every other row filled with `--cpd-color-bg-subtle-secondary`. Labels inside the card ("Encryption details", "Other people's devices") have no line under them.
    - Export keys and Import keys are buttons.
    - "In encrypted rooms, only send messages to verified users" (upstream).
    - "Reset digital identity" is a red text row (upstream: a red tertiary button).
- Devices tab, in order: Link new device, Security recommendations (when any), Current session, Other sessions, the client information toggle (TL-SEC-009).
    - The current session's verification card follows its tile at the card's gap.
    - "Link new device" explains itself in help under its card: "Use a QR code to sign in to another device and set up secure messaging." Its "Show QR code" button always shows (upstream). It is disabled, with "Not supported by your account provider" under it, unless the server's auth metadata lists the OAuth device authorization grant, the server advertises `org.matrix.msc4108`, the crypto can export a secrets bundle and cross-signing is ready.
    - Sessions start on the card's 16px content edge. The selection header is a band drawn as a menu row, 4px from the card's edges with an 8px radius. Boxes inside have a 1px `--cpd-color-separator-primary` border: the session details box is padded 12px by 16px with a 4px radius and 13px text; the session's security card has an 8px radius and its icon box a 4px one.
    - The sessions' "…" menus and Sign out items follow TL-SEC-004.
- Desktop names its session "Telement Desktop: macOS" (or Windows, Linux, FreeBSD…); a browser build names it "<host/path>: <browser> on <OS>" (upstream, no brand). The name is sent at password and legacy SSO login; a config's `default_device_display_name` wins.
- Nothing here reports to analytics (TL-FND-015); upstream reported the crypto session state and clicks on the set-up-encryption toast.

**Data and interop:**

- Upstream data, unchanged: key backup (`m.megolm_backup.v1.curve25519-aes-sha2`), secret storage (`m.secret_storage.*` account data), cross-signing, dehydrated devices (MSC3814), QR sign-in (MSC4108 rendezvous, with the new device signing in through the OAuth device authorization grant, `urn:ietf:params:oauth:grant-type:device_code`), the setting `blacklistUnverifiedDevices`.
- Device names are the `display_name` of `/devices`, set at login through `initial_device_display_name`; any client shows them.

**Settings:** `deviceClientInformationOptIn` (TL-SEC-009). `blacklistUnverifiedDevices` (upstream, device and room). Config `default_device_display_name` (upstream).

**Desktop reference:**

- Code: [EncryptionUserSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/user/EncryptionUserSettingsTab.tsx), [AdvancedPanel.tsx](../apps/web/src/components/views/settings/encryption/AdvancedPanel.tsx), [KeyStoragePanel.tsx](../apps/web/src/components/views/settings/encryption/KeyStoragePanel.tsx), [SessionManagerTab.tsx](../apps/web/src/components/views/settings/tabs/user/SessionManagerTab.tsx), [CurrentDeviceSection.tsx](../apps/web/src/components/views/settings/devices/CurrentDeviceSection.tsx), [LoginWithQRSection.tsx](../apps/web/src/components/views/settings/devices/LoginWithQRSection.tsx), [DeviceDetails.tsx](../apps/web/src/components/views/settings/devices/DeviceDetails.tsx), [ElectronPlatform.tsx](../apps/web/src/vector/platform/ElectronPlatform.tsx) (`getDefaultDeviceDisplayName`).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) (settings tabs).
- Tests: [EncryptionUserSettingsTab.test.tsx](../apps/web/src/components/views/settings/tabs/user/EncryptionUserSettingsTab.test.tsx), [AdvancedPanel.test.tsx](../apps/web/src/components/views/settings/encryption/AdvancedPanel.test.tsx), [SessionManagerTab.test.tsx](../apps/web/src/components/views/settings/tabs/user/SessionManagerTab.test.tsx), [encryption-tab.spec.ts](../apps/web/playwright/e2e/settings/encryption-user-tab/encryption-tab.spec.ts), [device-management.spec.ts](../apps/web/playwright/e2e/settings/device-management.spec.ts).

**On phones:**

- Encryption and Devices are two screens under Settings with the same sections in the same order.
- "Link new device" can both show a code and scan one with the camera, as Telegram's "Link Desktop Device" does.
- Proposed: sessions are named like Desktop's, "Telement iOS: <model>" and "Telement Android: <model>".

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SEC-006 Encryption cards and recovery dialogs

**What:** Every encryption card and recovery dialog ends in Telement's shared dialog footer of flat text buttons, the other choices first and the action last.

**Behavior:**

- An encryption card has a big icon, a centered title (every line of it) and text, then the footer (TL-FND-037): accent text buttons at the end, labels 24px from the card's edges and 24px under the content, red for destructive actions. In the auth dialog the card starts 16px under the dialog's title. Where the card is the dialog's whole body (turning off key storage, resetting the identity), the footer sits on the dialog's edges.
- Footers, in order:
    - Set up or change the recovery key: Cancel, Continue. Entering the key to confirm it: Cancel, then the submit button, disabled until the key matches. The confirmation ("Your new recovery key is now active"): Done.
    - Enter your recovery key: Cancel, then Continue, disabled until the typed key unlocks the account's secret storage (checked while typing, after a short pause). Help 4px under the field: "If you have a security key or security phrase, this will work too." in secondary text while the field is empty, nothing once the key is right, and an error icon with "The recovery key you entered is not correct." in red while it is wrong.
    - Turn off key storage ("Are you sure you want to keep key storage turned off?"): "Yes, dismiss", then "Go to Settings", which has focus.
    - Delete key storage ("Are you sure you want to delete key storage?"), a 400px confirmation: Cancel, then a red Delete; while it runs both are disabled and a spinner sits before "Delete".
    - Reset digital identity: "Go back", then a red Continue. When the user has no way to verify (no other device and no recovery key, after sign-in) the first button is "Sign out" and Continue isn't red, whether or not the account has encrypted chats. While the reset runs, the first button disappears, Continue shows a spinner and "Do not close this window until the reset is finished" shows above the footer.
    - Re-authenticating with a password: a 300px field, Cancel (when the dialog can be canceled), then Continue (or the caller's red action).
    - Resetting cross-signing on a next-generation auth server: Retry, then "Continue to account" (focused).
    - Export room keys and Import room keys: Cancel, then Export or Import; Enter in a passphrase field submits.
    - Legacy "Set up secure backup" steps: Cancel and Skip are red text buttons beside the action.
- The reset identity dialog has no close button and opens with its title focused, so a card taller than the window shows its top.
- Recovery key fields are the standard 36px field: 15px text, 12px side padding and a 1px `--cpd-color-border-interactive-secondary` border that turns `--cpd-color-border-interactive-hovered` on hover and the accent `--cpd-color-border-focused` on focus, with no shadow or 2px ring (upstream: a 70px field with no focus border). The prompt's field keeps upstream's 448px width, with a 28px reveal button centered in it.
- The setup-encryption dialog after sign-in (shown on the auth page for a new account) has the dialog's rounded corners and title line. The Change recovery key dialog is 400px wide (upstream 26rem).
- The key storage out-of-sync warning reads "Your key storage is out of sync. Use one of these buttons to fix it." (upstream: "Select one of the buttons below to fix the problem.", though they are above it). Its toast's primary button has the solid key icon (upstream: outlined).
- English through the overrides: "recovery key", "security phrase", "Enter recovery key", "Not a valid recovery key", "Set up secure backup", "New recovery method", "Recovery method removed", "Key storage".

**Data and interop:** None (local presentation only). The flows write upstream's data unchanged: secret storage keys and `m.cross_signing.*` and `m.megolm_backup.v1` secrets in account data, key backups, and exported room keys in Element's passphrase-encrypted megolm export format.

**Settings:** None.

**Desktop reference:**

- Code: [EncryptionCard.tsx](../apps/web/src/components/views/settings/encryption/EncryptionCard.tsx), [ChangeRecoveryKeyBody.tsx](../apps/web/src/components/views/settings/encryption/ChangeRecoveryKeyBody.tsx), [ResetIdentityBody.tsx](../apps/web/src/components/views/settings/encryption/ResetIdentityBody.tsx), [AccessSecretStorageDialog.tsx](../apps/web/src/components/views/dialogs/security/AccessSecretStorageDialog.tsx), [ConfirmKeyStorageOffDialog.tsx](../apps/web/src/components/views/dialogs/ConfirmKeyStorageOffDialog.tsx), [DeleteKeyStorageView.tsx](../packages/shared-components/src/crypto/DeleteKeyStorageView/DeleteKeyStorageView.tsx), [InteractiveAuthEntryComponents.tsx](../apps/web/src/components/views/auth/InteractiveAuthEntryComponents.tsx), [ExportE2eKeysDialog.tsx](../apps/web/src/async-components/views/dialogs/security/ExportE2eKeysDialog.tsx), [ImportE2eKeysDialog.tsx](../apps/web/src/async-components/views/dialogs/security/ImportE2eKeysDialog.tsx), [CreateSecretStorageDialog.tsx](../apps/web/src/async-components/views/dialogs/security/CreateSecretStorageDialog.tsx), [SetupEncryptionToast.tsx](../apps/web/src/toasts/SetupEncryptionToast.tsx), [DialogFooterView.tsx](../packages/shared-components/src/telement/core/DialogFooterView/DialogFooterView.tsx).
- TELEMENT.md: [Colors, type and components](../TELEMENT.md#colors-type-and-components) (dialogs, footer).
- Tests: [Dialogs.test.browser.ts](../apps/web/src/telement/Dialogs.test.browser.ts), [ResetIdentityDialog.test.tsx](../apps/web/src/components/views/dialogs/ResetIdentityDialog.test.tsx), [AccessSecretStorageDialog.test.tsx](../apps/web/src/components/views/dialogs/security/AccessSecretStorageDialog.test.tsx), [InteractiveAuthDialog.test.tsx](../apps/web/src/components/views/dialogs/InteractiveAuthDialog.test.tsx), [recovery.spec.ts](../apps/web/playwright/e2e/settings/encryption-user-tab/recovery.spec.ts).

**On phones:**

- These are full screens or sheets with the actions at the bottom, in the same order, as text buttons where the platform allows.
- The recovery key field is monospaced or styled as an identifier, supports paste, has no autocorrect and shows the same live help.
- Exported room keys go through the system's share sheet or file picker.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SEC-007 Verification panel and Escape

**What:** Verifying a person or a device opens as a page of the People pane without a close button: Escape or Cancel cancels a pending verification, and choosing between the QR code and emoji is a wide dialog with equal cards.

**Behavior:**

- The verification is a page of the People pane (in a DM, of Room info; TL-ROM-001), with no back or close button; the header's People button stays marked open and goes back to the list.
- While the verification is pending, the panel shows a secondary "Cancel" button under its content, which cancels the request. It replaces upstream's close button. The verification dialog doesn't get it, as it has its own close button.
- Escape inside the panel cancels a pending verification and keeps the panel open, saying that the verification was canceled; once nothing is pending, Escape closes the pane and returns focus to its header button. Escape elsewhere never cancels a verification and doesn't close the pane while one is pending.
- Choosing how to verify (the QR code or "Verify by emoji"): when both are offered, the dialog is 640px with the two options as equal cards (12px radius) around "or", their titles centered; with one way or none it stays 480px. While the code loads, a spinner sits in the middle of its card, level with "or".
- After the other device scanned the code ("Confirm the green shield"), a dialog ends in the shared footer: "No, I don't see a green shield", then "Yes, I see a green shield"; both disable once one is clicked. The right panel keeps upstream's buttons there.
- The panel's other buttons (Start verification, Verify by emoji, Cancel) sit 16px under the text before them, at the content edge and as wide as their label.
- Desktop shows QR codes but can't scan them (upstream).
- English through the overrides: "Verify user", "Start verification", "Incoming verification request", "Verification request", "Got it", "QR code" (alt text).

**Data and interop:** Upstream verification, unchanged: in-room requests (`m.key.verification.request` messages, see TL-SEC-013) and to-device requests, SAS (`m.sas.v1`), QR (`m.qr_code.show.v1`, `m.reciprocate.v1`), and `cancel` with `m.user` when the user cancels.

**Settings:** None.

**Desktop reference:**

- Code: [EncryptionPanel.tsx](../apps/web/src/components/views/right_panel/EncryptionPanel.tsx), [VerificationPanel.tsx](../apps/web/src/components/views/right_panel/VerificationPanel.tsx), [RightPanel.tsx](../apps/web/src/components/structures/RightPanel.tsx) (`pendingVerification`), [panes.ts](../apps/web/src/telement/right-panel/panes.ts) (`PEOPLE_PANE`).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) (side panes), [Colors, type and components](../TELEMENT.md#colors-type-and-components) (640px lists).
- Tests: [RightPanel.test.tsx](../apps/web/src/components/structures/RightPanel.test.tsx), [VerificationPanel.test.tsx](../apps/web/src/components/views/right_panel/VerificationPanel.test.tsx), [AppControls.test.browser.ts](../apps/web/src/telement/AppControls.test.browser.ts), [user-verification.spec.ts](../apps/web/playwright/e2e/crypto/user-verification.spec.ts), [device-verification.spec.ts](../apps/web/playwright/e2e/crypto/device-verification.spec.ts).

**On phones:**

- The verification is a screen or sheet with a visible Cancel button. Going back takes Escape's place: while pending it cancels and stays, saying so; a second back leaves.
- A phone can scan: offer "Scan QR code" (`m.qr_code.scan.v1`; the other device then confirms the green shield) and "Verify by emoji", stacked.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SEC-008 Key backup authenticity shield kept

**What:** Messages decrypted with keys restored from server-side key backup keep Element's gray shield and its explanation, because nothing proves who wrote a backup entry.

**Behavior:**

- Such a message shows the gray shield with "The authenticity of this encrypted message can't be guaranteed on this device." (upstream, element-web#14323). Don't hide it to make history look cleaner.
- The reason: backup entries are encrypted to the backup's public key, which needs no secret, so whoever can write to the backup (the homeserver, or a stolen access token) could add a key claiming to be someone's and forge their history. Emoji verification proves who the devices are, not who wrote each entry.
- MSC4048 (a MAC on each backup entry, keyed from the backup secret only verified devices hold) is on the backlog. It needs a forked crypto library, covers only keys Telement devices upload after the change, and the MSC may still change.

**Data and interop:** Upstream key backup (`m.megolm_backup.v1.curve25519-aes-sha2`), unchanged; no MSC4048 MAC is written or read.

**Settings:** None.

**Desktop reference:**

- TELEMENT.md: [Authenticated key backup (MSC4048)](../TELEMENT.md#authenticated-key-backup-msc4048), [Open questions](../TELEMENT.md#open-questions).
- No Telement code or tests: the shield is upstream's.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SEC-009 Client information toggle

**What:** An account-wide toggle, off by default, that records this app's name, version and web address in the user's own account data, so their other sessions can show which app each device runs.

**Behavior:**

- The toggle reads "Record the client name, version, and url to recognise devices more easily in devices manager" (upstream text) and always shows, as the last group of Settings › Devices. Upstream showed it under Security & privacy, only in builds with analytics.
- While on, each session writes its own record when it starts and when the toggle turns on. While off, it deletes its own record (if one has content) at start and when the toggle turns off. Opening the Devices tab deletes the records of devices that no longer exist, whatever the setting.
- The name written is "Telement" (the brand). Only a browser build writes a URL: its host and path, without query or fragment.
- A session's details show its recorded name and version (upstream).
- Not in settings search.

**Data and interop:**

- Account data `io.element.matrix_client_information.<device_id>` (Element's [matrix_client_information](https://github.com/vector-im/element-meta/blob/develop/spec/matrix_client_information.md) convention), for example:

```json
{
    "type": "io.element.matrix_client_information.ABCDEFGHIJ",
    "content": { "name": "Telement", "version": "1.12.37-2" }
}
```

- Every Telement app writes `name` "Telement" and its own version; apps without a web address leave out `url`. Element Web's device manager shows the record too.
- The toggle roams in `im.vector.web.settings` (TL-DAT-013).

**Settings:** `deviceClientInformationOptIn` (account level, default false), shown in Settings › Devices.

**Desktop reference:**

- Code: [SessionManagerTab.tsx](../apps/web/src/components/views/settings/tabs/user/SessionManagerTab.tsx), [clientInformation.ts](../apps/web/src/utils/device/clientInformation.ts) (upstream), [DeviceListener.ts](../apps/web/src/device-listener/DeviceListener.ts) (upstream).
- TELEMENT.md: [Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home) ("Kept").
- Tests: [SessionManagerTab.test.tsx](../apps/web/src/components/views/settings/tabs/user/SessionManagerTab.test.tsx).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SEC-010 Identity server rows

**What:** Settings › Security & privacy › Discovery shows the identity server as a field with help under it, and disconnecting is a red text row instead of a red button.

**Behavior:**

- The group's label is "Identity server (<server>)" or "Identity server". Its help, under the field, points up to it:
    - connected: "You are currently using <server> to discover and be discoverable by existing contacts you know. You can change your identity server above.";
    - terms not accepted: "If you don't want to use <server> to discover and be discoverable by existing contacts you know, enter another identity server above.";
    - none: "You are not currently using an identity server. To discover and be discoverable by existing contacts you know, add one above."
- With a server, a red action row under the field reads "Disconnect" ("Do not use an identity server" when terms are missing), disabled with a spinner at its end while it runs. A second paragraph of help says what disconnecting means ("Disconnecting from your identity server will mean you won't be discoverable by other users and you won't be able to invite others by email or phone.", or the optional-use text).
- The field keeps upstream's edit-in-place with Reset; the default server stays Element's `vector.im` (TL-FND-010).
- The addresses shared with the server follow the settings rows (TL-SET-010).

**Data and interop:** Upstream, unchanged: account data `m.identity_server` `{ "base_url": "https://vector.im" }`, the identity server's terms. An app without this screen leaves the account data untouched, so a choice made elsewhere stands. Strings `telement|identity_server|description_connected`, `…|change_server_prompt`, `…|description_disconnected` (upstream's keys with "below" are removed).

**Settings:** Upstream's identity server (account data), shown in Settings › Security & privacy › Discovery.

**Desktop reference:**

- Code: [SetIdServer.tsx](../apps/web/src/components/views/settings/SetIdServer.tsx).
- Tests: [SetIdServer.test.tsx](../apps/web/src/components/views/settings/SetIdServer.test.tsx), [security-user-settings-tab.spec.ts](../apps/web/playwright/e2e/settings/security-user-settings-tab.spec.ts).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SEC-011 Custom status emoji feeds the emoji history

**What:** Custom status (an emoji plus text, and an "on a call" status) is upstream Element's lab. The chosen emoji lands in the emoji history, from which Telement's quick reactions are built; Telement makes the status emoji picker reachable from the keyboard.

**Behavior:**

- Upstream (`feature_user_status`, on by default but forced off unless the server advertises `org.matrix.msc4429` or `org.matrix.msc4429.stable` in `/versions`): a status is one emoji and a text, shown for example after a DM's name in the chat list. Joining a call sets the call status, which shows only when no status is set.
- The text takes at most 30 graphemes (a ZWJ family emoji counts as one) and 256 bytes of UTF-8, never splitting a grapheme; a longer pasted text is cut to fit. Whitespace is trimmed, and with no text the field's link reads Cancel instead of Save.
- Picking a status emoji records it in the emoji history (upstream #34710), which feeds the quick reactions above the message menu (TL-TML-020).
- Telement: the status emoji picker takes focus when it opens, on its selected category tab. Up reaches the search field, the arrows move through the grid, Enter picks, Escape closes it back to its button. Upstream focused only the menu itself.
- Telement: the emoji button keeps its hovered border (`--cpd-color-border-interactive-hovered`) while the picker is open.

**Data and interop:** Extended profile fields (MSC4133), synced through MSC4429:

```json
{ "org.matrix.msc4426.status": { "emoji": "🏖️", "text": "On holiday" } }
```

- `org.matrix.msc4426.call`: `{ "call_joined_ts": 1765900000 }` while on a call, a Unix time in seconds as MSC4426 defines it. Desktop wrote milliseconds before 2026-12-21, so readers take any positive number as "on a call".
- `emoji` is one grapheme; `text` at most 256 bytes of UTF-8. Clearing deletes both fields.
- Emoji history: `m.recent_emoji` account data, reading `io.element.recent_emoji` as legacy (TL-TML-020).

**Settings:** `feature_user_status` (upstream lab, device level with the config taking priority, default on; forced off on a server that doesn't advertise MSC4429).

**Desktop reference:**

- Code: [CustomStatusView.tsx](../packages/shared-components/src/status/CustomStatusView.tsx), [SetStatusViewModel.ts](../apps/web/src/viewmodels/status/SetStatusViewModel.ts) (upstream), [userStatus.ts](../apps/web/src/utils/userStatus.ts) (upstream), [recent.ts](../apps/web/src/emojipicker/recent.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) (message menu).
- Tests: [CustomStatusView.test.tsx](../packages/shared-components/src/status/CustomStatusView.test.tsx).

**On phones:**

- The status picker is a sheet with the app's emoji grid or the system's emoji keyboard; the focus rule applies only with a hardware keyboard.

**Priority:** P2 (P0 for the field names if the port shows statuses)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SEC-012 macOS keychain recovery dialog

**What:** When Telement Desktop on macOS can't read its encryption key from the keychain, it says so once and offers to quit or start over, instead of upstream's repeating prompt.

**Behavior:**

- The key that protects the stored session and encryption keys, and the cookie key, are in the keychain item "Telement Safe Storage" (account "Telement Key"). Only the build that created it reads it without a password prompt; a differently signed build, such as a local unsigned one, gets the prompt.
- The check runs on macOS, in encrypted mode, when Electron's safeStorage reports no encryption, the stored backend wasn't plaintext and the keychain item exists. Existence is checked with `/usr/bin/security find-generic-password` on its attributes only, which never prompts.
- Then a warning dialog, "Keychain item unreadable": "Telement can't read its encryption key from your keychain." with the detail "Access to the "Telement Safe Storage" keychain item was denied, or another copy of Telement created it. To keep your data, quit, open Telement again and allow access when asked. Or start over: Telement deletes the keychain item and its data, and makes a new key. You will have to sign in again, and to read past encrypted messages you need your recovery key or another signed-in device."
- "Quit" (default and cancel) leaves the data untouched. "Clear data and restart" deletes the item with `/usr/bin/security delete-generic-password` (which works even when reading was denied), clears the app's data and relaunches with a new key, without asking. If the item can't be deleted, the data is kept and the app stops.
- Without the item, or for data the user chose to keep in plaintext, upstream's dialogs apply.
- Upstream's prompt repeats, its keyring dialog offers only "Use no encryption", and its "Clear data and reload?" keeps the unreadable item, which prompts on every launch (element-web#35886).

**Data and interop:** Keychain generic password, service `<app name> Safe Storage`, account `<app name> Key` (`Telement Safe Storage`, `Telement Key`). Strings `telement|store|keychain_unreadable_title`, `telement|store|keychain_unreadable`, `telement|store|keychain_unreadable_detail`, `telement|store|keychain_unreadable_reset` in Desktop's own `en_EN.json`.

**Settings:** None.

**Desktop reference:**

- Code: [safeStorageKeychain.ts](../apps/desktop/src/telement/safeStorageKeychain.ts), [store.ts](../apps/desktop/src/store.ts) (`consultUserKeychainItemUnreadable`), [en_EN.json](../apps/desktop/src/i18n/strings/en_EN.json) (`telement|store`).
- TELEMENT.md: [Keychain on macOS](../TELEMENT.md#keychain-on-macos).
- Tests: [safeStorageKeychain.test.ts](../apps/desktop/src/telement/safeStorageKeychain.test.ts), [store.test.ts](../apps/desktop/src/store.test.ts).

**On phones:**

- If the key protecting the local store can't be read (after a device restore, a removed screen lock, or a backup moved to another device), say so once and offer to start over: wipe the local data, sign in again, and recover with the recovery key or another device. Never loop or crash.
- The store's key is never restored to another device.

**Priority:** Desktop-only. Its phone counterpart, saying once that the store's key can't be read and offering a clean start-over, is P2 and is tracked here.

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SEC-013 Verification request in the chat list

**What:** A verification request sent in a chat shows as "Verification request" in the chat list, not as the long fallback text other clients need.

**Behavior:**

- The preview of a message with msgtype `m.key.verification.request` is "Verification request". A request with an empty or missing `body` gets no preview, as for any message (upstream).
- In a one-to-one chat the row shows just "Verification request"; in a group room "Alice: Verification request" or "You: Verification request" (TL-LST-006).
- In an encrypted room the request is previewed once decrypted.
- Upstream showed the body, which depends on the sender's client, for example "@alice:example.org is requesting to verify your key, but your client does not support in-chat key verification."
- The timeline keeps Element's verification card, centered under the date separators (TL-TML-016).
- Desktop notifications keep upstream's "<name> is requesting verification"; a phone app may use the chat list's wording in its push notifications instead.

**Data and interop:** Reads only. The request is an `m.room.message` (encrypted in encrypted rooms):

```json
{
    "msgtype": "m.key.verification.request",
    "body": "<fallback text for clients that can't verify in the chat>",
    "from_device": "ABCDEFGHIJ",
    "methods": ["m.sas.v1", "m.qr_code.show.v1", "m.reciprocate.v1"],
    "to": "@bob:example.org"
}
```

String `telement|room_list|verification_request_preview` ("Verification request").

**Settings:** None.

**Desktop reference:**

- Code: [MessageEventPreview.ts](../apps/web/src/stores/message-preview/previews/MessageEventPreview.ts), [splitMessagePreview.ts](../apps/web/src/telement/room-list/splitMessagePreview.ts), [Notifier.ts](../apps/web/src/Notifier.ts) (`msgTypeHandlers`, upstream).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) (room list rows).
- Tests: [MessageEventPreview.test.ts](../apps/web/src/stores/message-preview/previews/MessageEventPreview.test.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SEC-014 Confirm your digital identity after sign-in

**What:** After signing in on a new device, Telement asks the user to confirm their digital identity with another device or the recovery key before using the app, in a card whose best choice is the footer's last button.

**Behavior:**

- Shown after a new login when the account has cross-signing set up and this device isn't verified yet. `force_verification` is on by default (upstream), so the card can't be skipped; with it off, an × in its corner ("Skip verification for now") leads to the skip warning below.
- The card: a lock icon, "Confirm your digital identity", "Choose how to verify to set up secure messaging." and a "Learn more" link (Element's help page). Its footer, in order: "Sign out" (when allowed), "Can't confirm?", "Use recovery key", "Use another device". Upstream stacked them, "Use another device" first.
- A way that isn't available stays in the footer, disabled, with a tooltip saying why: "This option is not available because you do not have any other devices" or "…because you have not set up a recovery key". All four buttons look the same; upstream made "Can't confirm?" the primary button when it was the only way.
- "Can't confirm?" opens the reset identity dialog (TL-SEC-006). It reads "Can't confirm? You'll need to reset your digital identity." while another device or the recovery key could still be used, and "You need to reset your digital identity" when neither can; without encrypted chats its text says that resetting is safe.
- Done step: the verified shield, the message and "Done". Skip warning ("Without verifying, you won't have access to all your messages and may appear as untrusted to others."): "Go back", then a red "I'll verify later" (upstream: the other way around).
- The card is as tall as its content, and the page scrolls when the window is too low (upstream cut the card 24px short). Its padding is 20px top, 24px sides, and 24px under a footer (60px without one).
- Using another device opens the verification request dialog, whose QR or emoji choice follows TL-SEC-007.

**Data and interop:** Upstream, unchanged: local storage `force_verification_on_at_login` marks a fresh login. Verification as in TL-SEC-007, recovery as in TL-SEC-006.

**Settings:** Config `force_verification` (upstream, default true).

**Desktop reference:**

- Code: [SetupEncryptionBody.tsx](../apps/web/src/components/structures/auth/SetupEncryptionBody.tsx), [CompleteSecurity.tsx](../apps/web/src/components/structures/auth/CompleteSecurity.tsx) (upstream).
- Tests: [CompleteSecurity.test.tsx](../apps/web/src/components/structures/auth/CompleteSecurity.test.tsx), [Dialogs.test.browser.ts](../apps/web/src/telement/Dialogs.test.browser.ts), [BaseDialog.test.browser.ts](../apps/web/src/components/views/dialogs/BaseDialog.test.browser.ts), [login-consent.spec.ts](../apps/web/playwright/e2e/login/login-consent.spec.ts), [device-verification.spec.ts](../apps/web/playwright/e2e/crypto/device-verification.spec.ts).

**On phones:**

- A disabled way shows its reason as text under the button.
- "Use another device" offers to scan the other device's QR code (TL-SEC-007).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐
