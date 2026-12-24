# Notifications, sounds, unread counts and desktop integration

How Telement tells the user about new messages outside the open chat (notifications, sounds, the unread count, push on phones) and what the desktop app adds around the web app: tray and window title, deep links, signed updates and releases, packaging, the native media helper, the config override and the local log. Notifications stay Element's, built on the user's push rules. Telegram references: Telegram for macOS's notification settings (Badge Counter, Bounce Dock Icon, Notification Tone, Message Preview), its Edit › Find, and the push texts of Telegram's phone apps ("sent you a video message", "sent you a 😀 sticker"). Related entries: the muted chats' counter (TL-LST-012), badge looks (TL-LST-013), the Notifications submenu (TL-LST-014), connection status (TL-LST-015), the Notifications tab and its exceptions (TL-SET-011, TL-SET-012), the desktop app's Preferences (TL-SET-019), Help & about (TL-SET-022), app identity and versions (TL-FND-004, TL-FND-012), OAuth and the URL scheme (TL-SEC-001, TL-SEC-002), the Telegram session (TL-TGM-002), media controls (TL-MED-024) and the removed bug reports (TL-FND-017).

### TL-NTF-001 Notifications for Telement content

**What:** Each new message the user's push rules say to notify about shows as a system notification titled with the sender and the chat. A round video note reads "Video message" rather than its file name.

**Behavior:**

- Desktop and the browser build evaluate the push rules on the client for each live event while they run; they have no push. An event notifies when its push actions include `notify`.
- Never notified:
    - the user's own events, and anything before the first sync has finished;
    - an event in the room, and thread, the user is viewing, when the user was active recently and no dialog is open;
    - an event already notified through another timeline (thread lists, the notification timeline's copy of a highlight).
- Encrypted events wait for decryption, at most 20 at a time (the oldest is dropped); one that fails to decrypt doesn't notify. An invite notifies once, after the sync response that carried it has been applied (`.m.rule.invite_for_me`).
- Shown only when the platform allows it, desktop notifications are on for this device (`notificationsEnabled`) and this device isn't silenced (`is_silenced`, see Data).
- Title: the room's name when the room is named after the sender (as one-to-one chats are), when the event has no sender, or for member events (an invite, or a knock with the ask-to-join lab, whose body is Element's sentence for it); else `<sender> (<room>)`, such as "Alice (Design)".
- Body: the text of a non-empty `formatted_body`, each `data-mx-spoiler` element replaced by "[Spoiler]"; otherwise the plain `body` (an image or file its file name, an emote its text without the sender). The reply fallback is stripped. Special cases:
    - a sticker, a round video note (`m.video` with `org.interferolog.circle` or `m.circle` true, TL-DAT-009) and a verification request take the chat list's names (TL-LST-006), from the same function (`eventShortName`): "😺 Sticker" from the sticker's first emoji, else "Sticker"; "Video message"; "Verification request". A video with the flag false keeps its body;
    - a location: "`<sender>` has shared their location";
    - an audio file or voice message: "`<sender>`: `<body>`";
    - an event without a body: Element's sentence for it.
- "Show message in desktop notification" (`notificationBodyEnabled`) off: only the title shows.
- Icon: the sender's avatar, cropped to 40×40, unless low bandwidth mode is on.
- The system notification is silent; Telement plays its own sound (TL-NTF-014).
- Linux: `<` and `>` in the body are escaped, as notification daemons read markup.
- Click: opens the room (at the event when it is in a thread) and brings the window forward, restoring it when minimized.
- Closing: when a read receipt leaves a room with no unread notifications, all of its notifications close; a notification closes when its event is redacted.
- Permission (browser build): Element's toast "Notifications" with "Enable desktop notifications" shows after the first sync (not within 24 hours of registering), and as "Don't miss a reply" when the user sends a message in a chat with others. It shows only while desktop notifications are off, the master push rule allows notifications and the toast wasn't answered. Enable also writes `is_silenced: false` for this device. A browser that denies permission gets "Telement does not have permission to send you notifications - please check your browser settings". Desktop never shows the toast.
- Windows attributes notifications to the App User Model ID `dev.hloth.telement`, which must match the installer's for the app's name and icon to show.
- An incoming call shows Element's toast. It rings unless this device is silenced (`is_silenced`, which turning "Enable notifications for this device" off sets): a silenced device never rings, on every app.

**Data and interop:**

- Reads `m.push_rules` and the server's unread counts; writes only the per-device silence below.
- Per-device silence (MSC3890): account data `org.matrix.msc3890.local_notification_settings.<device_id>` (the unstable name, the only one Element Web, Desktop and matrix-js-sdk read and write; the stable one is `m.local_notification_settings`) with `{ "is_silenced": false }`. A session without it writes it after its first sync from the server (not from cache), `true` only if all three device toggles (`notificationsEnabled`, `notificationBodyEnabled`, `audioNotificationsEnabled`) are off. "Enable notifications for this device" writes it for this session, and other sessions' device managers toggle it to silence a session without a pusher. Desktop follows it whoever wrote it last: turned on from another session, it notifies again at once, and its own switch shows that when Settings › Notifications opens. It never writes its own switch back by itself.

- Local storage `notifications_hidden` is `"true"` once the permission toast was answered.

**Settings:** In Settings › Notifications (TL-SET-011), all device-level: `deviceNotificationsEnabled` "Enable notifications for this device" (default true; writes `is_silenced`), and, shown only while it is on, `notificationsEnabled` "Enable desktop notifications for this device", `notificationBodyEnabled` "Show message in desktop notification" (default true, indented under it; disabled, keeping its value, while it is off; off where the platform can't notify) and `audioNotificationsEnabled` "Enable audible notifications for this device" (default true). Until the user sets it, `notificationsEnabled` is on unless the master push rule (`.m.rule.master`) turns all notifications off or the platform may not notify (in a browser, until permission is granted).

**Desktop reference:**

- Code: [Notifier.ts](../apps/web/src/Notifier.ts), [BasePlatform.ts](../apps/web/src/BasePlatform.ts), [ElectronPlatform.tsx](../apps/web/src/vector/platform/ElectronPlatform.tsx), [isVideoNote.ts](../apps/web/src/telement/video-notes/isVideoNote.ts), [NotificationControllers.ts](../apps/web/src/settings/controllers/NotificationControllers.ts), [notifications.ts](../apps/web/src/utils/notifications.ts), [DesktopNotificationsToast.ts](../apps/web/src/toasts/DesktopNotificationsToast.ts), [IncomingCallToast.tsx](../apps/web/src/toasts/IncomingCallToast.tsx), [Notifications.tsx](../apps/web/src/components/views/settings/Notifications.tsx).
- TELEMENT.md: [Video messages](../TELEMENT.md#video-messages-round-video-notes).
- Tests: [Notifier.test.ts](../apps/web/src/Notifier.test.ts), [Notifications.test.tsx](../apps/web/src/components/views/settings/Notifications.test.tsx), [ElectronPlatform.test.ts](../apps/web/src/vector/platform/ElectronPlatform.test.ts).

**On phones:**

- Notifications come by push while the app is in the background or not running (TL-NTF-016), with the same titles and bodies. In the foreground Desktop's rules apply: nothing for the chat on screen, the usual notification for others.
- Where the notification already shows the sender, as a phone's conversation notification does, the body doesn't repeat the name: an audio file is its `body` without Desktop's "`<sender>`: " prefix, a voice message "Voice message", a poll "Poll: `<question>`", a location "Shared their location".
- A push whose event can't be fetched or decrypted shows a general notification, "You have new messages", as Element X does. Recommended: it belongs to the chat the push names and closes with that chat's other notifications, once the chat has no unread notifications, also when it was read elsewhere; when the event can be read later, its own notification replaces it. Without a chat it closes when the app opens or when a push reports no unread chats.
- An incoming call needs a push while the app isn't in the foreground. So with "Enable notifications for this device" off, which also removes the phone's pusher (TL-NTF-016), a call shows only while the app is open, without ringing, where Desktop always shows it.
- A missed call leaves a notification on a silenced device too (`is_silenced`), without sound or vibration. This differs from Desktop, where a silenced device shows no notification at all.
- Notifications are grouped by chat and show the sender's avatar. "Show message" off keeps only the title; the system's lock-screen privacy comes on top. Telegram's phone apps add switches Telement lacks (Names on lock-screen, In-App Preview, Sounds and Vibrate).
- Accepted: a deleted message's text can stay in its notification until the next push or until the chat is read, as no push rule matches a redaction; a silence set in another session while the app is closed can miss one push.
- Permission is asked once after sign-in and, if dismissed, again after the first message sent in a chat with others. Tapping a notification opens the room, or the thread for a thread event.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-NTF-002 App badge, tray and window title

**What:** The app icon's badge, the tray icon and the window title show how many chats are unread, from Element's notification counts. Muted chats and sticker pack rooms never add to it.

**Behavior:**

- The number counts chats, not messages: rooms with unread notifications or mentions, pending invites and rooms with unsent messages (and, with the ask-to-join lab, denied knocks).
- Left out:
    - rooms that aren't chats: spaces, local rooms and sticker pack rooms (room types `m.image_pack` and `com.beeper.image_pack`, which upstream counted);
    - low priority rooms with only activity;
    - muted rooms, whose gray counter (TL-LST-012) shows in the room list only; a muted room still counts while it holds an unsent message or an invite;
    - a room marked as unread with no count;
    - unread messages in threads, which show in the space panel's Threads button instead (TL-ROM-004).
- It updates with each sync and at most every 100 ms after a room's state changes. Signing out, or a client that can't run, sets it to 0.
- macOS: the Dock badge, hidden at 0. Linux: the launcher's badge, where supported. Windows: a taskbar overlay, a 16×16 red (`#d00`) circle with the count in white bold sans-serif, "99+" above 99, described as "You have N unread notification(s)."; none at 0.
- Sync failing: the Windows overlay shows the count, or "×" without one, on `#f00`, described as "Error". macOS, Linux, the favicon and the tray icon never show the error (for the last two, an upstream bug).
- Window title: `<brand> <status> | <room name>` with a chat open, else `<brand> <status>`. The status is `[Offline] ` while sync fails, then `[N]` for N unread chats, or `*` when there is only activity, as in `Telement [3] | Design`.
- Tray (Windows and Linux), shown while "Show tray icon and minimize window to it on close" is on:
    - Tooltip: the brand at first, then the window title.
    - Icon: the app icon, with the unread badge once there is one; on Linux also the window icon.
    - Click: hides the window when it is visible and focused, else brings it forward. Menu: "Show/Hide", a separator, "Quit".
- Closing the window: macOS hides the app, as ⌘H does; Windows and Linux hide the window to the tray while the tray icon is on, and quit otherwise.
- Browser build: the favicon badge and the page title; an installed PWA sets the same number on its app icon instead of the favicon, where the browser can.
- The overlay and favicon badges stay Element's red ([open question 36](porting-guide.md#open-questions)) and the Dock badge the system's, as Telegram's is; Telement's own counters use the accent (TL-LST-013).
- Telegram's Badge Counter settings have no counterpart: Telement always counts chats, never muted ones, as Telegram does with Include Muted Chats and Count Unread Messages off.

**Data and interop:** Derived from the server's unread counts (`unread_notifications` in sync, which leaves out threads as the sync filter asks for `unread_thread_notifications`), `m.push_rules`, invites, local unsent messages and the room type in `m.room.create`. Nothing is written.

**Settings:** `Electron.showTrayIcon` (platform level, default true, Windows and Linux only; stored as `minimizeToTray`) in Settings › Preferences › Start-up and window behavior (TL-SET-019). There is no setting for the badge.

**Desktop reference:**

- Code: [MatrixChat.tsx](../apps/web/src/components/structures/MatrixChat.tsx) (`onUpdateStatusIndicator`, `setPageSubtitle`), [RoomNotificationStateStore.ts](../apps/web/src/stores/notifications/RoomNotificationStateStore.ts), [SummarizedNotificationState.ts](../apps/web/src/stores/notifications/SummarizedNotificationState.ts), [RoomNotifs.ts](../apps/web/src/RoomNotifs.ts), [isRoomVisible.ts](../apps/web/src/stores/room-list-v3/isRoomVisible.ts), [ElectronPlatform.tsx](../apps/web/src/vector/platform/ElectronPlatform.tsx), [PWAPlatform.ts](../apps/web/src/vector/platform/PWAPlatform.ts), [favicon.ts](../apps/web/src/favicon.ts), [badge.ts](../apps/desktop/src/badge.ts), [tray.ts](../apps/desktop/src/tray.ts), [window-close.ts](../apps/desktop/src/window-close.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) ("Muted chats", "Stickers").
- Tests: [RoomNotificationStateStore.test.ts](../apps/web/src/stores/notifications/RoomNotificationStateStore.test.ts), [isRoomVisible.test.ts](../apps/web/src/stores/room-list-v3/isRoomVisible.test.ts), [ElectronPlatform.test.ts](../apps/web/src/vector/platform/ElectronPlatform.test.ts), [favicon.test.ts](../apps/web/src/favicon.test.ts), [tray.test.ts](../apps/desktop/src/tray.test.ts), [window-close.test.ts](../apps/desktop/src/window-close.test.ts).

**On phones:**

- The app icon's badge shows the same number. A push sets it from its unread count (TL-NTF-016) and the next sync corrects it: Synapse's default count (`push.group_unread_count_by_room: true`) has the rooms with unread notifications, those with only unread thread messages included, and the invites, but not unsent messages. An app that keeps its own total while a push arrives uses that instead.
- Where the launcher draws a dot or a number from the notifications shown, keep one notification per unread chat and none for muted chats. There is no tray, window title or close-to-tray.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-NTF-003 Edit › Search All Chats menu item

**What:** Desktop's Edit menu has "Search All Chats" on ⇧⌘F (Ctrl+Shift+F on Windows and Linux), like Telegram's Edit › Find, which opens the chat list's search.

**Behavior:**

- The Edit menu ends with Select All, a separator, then "Search All Chats" (`telement|menu|search_all_chats`).
- The menu takes the key before the page sees it. Choosing the item or pressing the key focuses the chat list's search field and opens its results (TL-LST-020).
- In a browser there is no menu, and the web app handles the key itself (TL-FND-049). Ctrl/Cmd+F with no chat open does the same.

**Data and interop:** IPC event `search_all_chats`, main process to window. No Matrix data.

**Settings:** None.

**Desktop reference:**

- Code: [vectormenu.ts](../apps/desktop/src/vectormenu.ts), [ElectronPlatform.tsx](../apps/web/src/vector/platform/ElectronPlatform.tsx), [LoggedInView.tsx](../apps/web/src/components/structures/LoggedInView.tsx), [ChatListSearchViewModel.ts](../apps/web/src/viewmodels/telement/room-list/ChatListSearchViewModel.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) ("Chat list search").
- Tests: [vectormenu.test.ts](../apps/desktop/src/vectormenu.test.ts), [ElectronPlatform.test.ts](../apps/web/src/vector/platform/ElectronPlatform.test.ts).

**Priority:** Desktop-only. Its phone counterparts belong to other entries: the search field atop the chat list (TL-LST-019) and the shortcut on a hardware keyboard (TL-FND-049).

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-NTF-004 Signed self-updates from Forgejo releases

**What:** On macOS and Windows, Desktop finds new releases on Telement's Forgejo, downloads the one for its platform in the background, and installs only a file signed with Telement's own minisign key.

**Behavior:**

- Versions before 1.12.37-1 are updated by hand once; 1.12.37-1 reads the legacy feeds (TL-NTF-005); later versions use this updater. Element's update feed (packages.element.io) is gone.
- Finding a release: a GET of `update_base_url`, Forgejo's latest release that is neither a draft nor a prerelease, with `accept: application/json`. It and the downloads follow the system's proxy settings and trusted certificates, as the rest of the app does. 404 means no update; any other failure is an error ("Forgejo answered `<status>` for the latest release").
- A release counts when its tag is `telement-v<version>`, the version matches `^(\d+)\.(\d+)\.(\d+)-([1-9]\d*)$`, and it is newer than the running version, comparing the four numbers in order. 1.12.37-10 is newer than 1.12.37-9; a bare 1.12.37 never counts.
- The file for this platform: `telement-v<version>-macos-arm64.zip`, `-macos-x86_64.zip` or `-windows-x86_64-setup.exe`; other platforms and architectures have none.
- Refusals, each an error shown in Help & about:
    - the file, or the `<file>.minisig` beside it, not listed: "The release `<version>` has no signed `<file>`";
    - a download that answers with an error: "Downloading `<url>` failed with `<status>`";
    - no media helper to check signatures: "Updates can't be checked without the media helper" (only once a newer release is found);
    - a size other than Forgejo lists: "Downloaded X bytes of `<url>`, not Y";
    - a signature that fails (the helper's message, such as "failed: the update's signature is refused: …").
- Downloading: `<userData>/Updates` takes the signature and the file. Each check first deletes it, with what the last update left there.
- Checking: the media helper's `verify` (TL-NTF-009, 120 s timeout) checks the minisign signature against the key built into the app (key ID 3CA35A5A2B6C2ACC) and that its trusted comment has a tab-separated field `file:<name>`, so a file signed under another name, such as an older release's, fails. A failing file and its signature are deleted.
- macOS: Squirrel.Mac takes the verified zip from a server on 127.0.0.1 (random port) that serves only `/feed.json` (`{"currentRelease": v, "releases": [{"version": v, "updateTo": {"version", "name", "url", "pub_date"}}]}`) and `/update.zip`, and checks that the new app is signed with the same Developer ID.
- macOS runs a downloaded app that wasn't moved from a hidden read-only copy, which can't update. Such an app, and one in Downloads, asks at the start, unless it starts hidden: "Move Telement to the Applications folder?" / "Telement can't update itself from where it is now.", and if one is there already, "The copy that is already there goes to the Trash." Buttons "Move to Applications", after which it starts again from there, and "Not now", with a checkbox "Don't ask again". Otherwise it asks on the next start again. If moving fails: "Telement couldn't be moved" / "Quit Telement and drag it to the Applications folder in Finder."
- Windows: only an installed copy updates (`Uninstall Telement.exe` beside the executable), not the portable zip. Installing runs the NSIS installer with `--updated /S --force-run` and quits the app; the installer is per user, asks for no admin rights and starts the new version.
- Linux: no updater. The deb updates through Forgejo's apt repository (TL-NTF-007); the tar.gz doesn't update.
- Schedule: 30 s after start, then hourly, and on "Check for update" in Help & about; never two checks at once: "Check for update" during a download shows "Downloading update…". Once an update has downloaded, later polls only show it again.
- "Check for update" shows only where the updater runs: macOS 12 and later, and an installed Windows copy, with `update_base_url` set and without `--no-update`.
- Old macOS (upstream rule): macOS 11 or older gets no updates and the toast "System unsupported" / "You are running an unsupported version of macOS. Please upgrade to receive Telement updates."; macOS 12 keeps updating and gets "System unsupported" / "You are running an unsupported version of macOS. Please upgrade to ensure Telement keeps working." at each start.
- A stolen Forgejo account or token can't push an update, as it has no signing key.
- Known gaps: the updater's Windows path hasn't run on Windows; no published release has updated an installed app yet.

**Data and interop:**

- Feed: `https://git.hloth.dev/api/v1/repos/telement/telement-desktop/releases/latest`. Forgejo fields read: `tag_name`, `body`, `published_at`, `draft`, `prerelease`, and `assets[]` with `name`, `browser_download_url` and `size`.
- Release notes are the `body` above its first line of exactly `---` (where the PGP-signed checksums start), trimmed.
- Public key `RWTMKmwrWlqjPD4/IFkym2rXNdY5Nf0Q6xHQAIZTUMV86N0My59MNsHr`.

**Settings:** Config `update_base_url`, which a user config can point elsewhere for testing (TL-NTF-011).

**Desktop reference:**

- Code: [moveToApplications.ts](../apps/desktop/src/telement/moveToApplications.ts), [forgejoUpdater.ts](../apps/desktop/src/telement/forgejoUpdater.ts), [autoUpdater.ts](../apps/desktop/src/telement/autoUpdater.ts), [updateFeed.ts](../apps/desktop/src/telement/updateFeed.ts), [updateKey.ts](../apps/desktop/src/telement/updateKey.ts), [updater.ts](../apps/desktop/src/updater.ts), [verify.rs](../apps/desktop/native/telement-media/src/verify.rs), [minisign.pub](../apps/desktop/telement/release/minisign.pub), [config.json](../apps/desktop/telement/release/config.json).
- TELEMENT.md: [Updates](../TELEMENT.md#updates), [Known gaps](../TELEMENT.md#known-gaps).
- Tests: [forgejoUpdater.test.ts](../apps/desktop/src/telement/forgejoUpdater.test.ts), [autoUpdater.test.ts](../apps/desktop/src/telement/autoUpdater.test.ts), [updateFeed.test.ts](../apps/desktop/src/telement/updateFeed.test.ts), [variant.test.ts](../apps/desktop/src/telement/variant.test.ts).

**On phones:** The stores update the apps. An app installed outside a store could use the same release API. Where the system already refuses an update signed with another certificate, the minisign check would be optional.

**Priority:** Desktop-only

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-NTF-005 Legacy update feeds

**What:** Installs of 1.12.37-1, which predate the signing updater, find one last update through per-platform feeds attached to the latest release.

**Behavior:**

- Every release keeps attaching three feeds until nobody runs those versions:
    - `telement-macos-arm64.json` and `telement-macos-x86_64.json`, Squirrel.Mac's JSON: `{"currentRelease": "<version>", "releases": [{"version": "<version>", "updateTo": {"version", "name", "url", "pub_date", "notes"?}}]}`, with `url` that release's zip for the architecture;
    - `telement-windows-x86_64.yml`, electron-updater's YAML for the channel `telement-windows-x86_64`: `version`, `files` (one entry with `url`, `sha512` and `size`), `path`, `sha512` (the installer's SHA-512 in base64), `releaseDate`, `releaseName` and, with notes, `releaseNotes`.
- 1.12.37-1 reads them at `https://git.hloth.dev/valegram/telement/releases/download/latest/<feed>`, which git.hloth.dev's Caddy forwards (301, path and query kept) to `telement/telement-desktop`'s releases; keep that forward while those builds are in use. A feed's file URL is that release's own download (`…/releases/download/telement-v<version>/<file>`).
- Feeds are attached last, so `latest` never names a file that isn't there yet.
- `release.ts --file-base <URL>` writes test feeds that point at a local server, only for the files present, and signs nothing.
- Verified: 1.12.37-1 on macOS and on a clean Windows 11 updated through these feeds to a local test release.

**Data and interop:** The feed files and URLs above. No Matrix data.

**Settings:** None.

**Desktop reference:**

- Code: [updateFeed.ts](../apps/desktop/src/telement/updateFeed.ts), [release.ts](../apps/desktop/telement/release.ts).
- TELEMENT.md: [Updates](../TELEMENT.md#updates), [Known gaps](../TELEMENT.md#known-gaps).
- Tests: [release.test.ts](../apps/desktop/src/telement/release.test.ts), [updateFeed.test.ts](../apps/desktop/src/telement/updateFeed.test.ts).

**Priority:** Desktop-only

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-NTF-006 Update toast and release notes

**What:** Once an update has downloaded, a toast offers it, with the release's own notes behind "What's new?". Element's changelog fetched from riot.im is gone.

**Behavior:**

- Toast "Update Telement", "New version of Telement is available" (toast priority 20). Its buttons:
    - "What's new?" when the release has notes: a dialog titled "What's new" showing them as preformatted text, with an Update button;
    - "Update" when there are none;
    - "Dismiss", which defers that version until 8:00 the next morning (local time). A newer version shows anyway.
- No toast while the user registered on this client within the last 24 hours. An update downloaded while nobody is signed in shows its toast at the next hourly check.
- Update restarts into the new version. Quitting on macOS also installs a downloaded update (Squirrel.Mac's behavior). On Windows only Update runs the installer: after quitting without it, the old version starts again and downloads the update again. (Only 1.12.37-1, which used electron-updater, also installs it on quitting there.)
- With `--profile-dir`, Update starts the new app without command line options, in its default profile. On macOS, quit and start it again instead; on Windows, quit the new app and start it with the option again.
- Help & about's "Check for update" is an accent action row (TL-SET-022), disabled while busy. Clicking hides the toast and clears the deferral. Its status sits at the row's end: "Checking for an update…" or "Downloading update…" with a spinner, or "No update available.". Under the row show "Error encountered (`<detail>`).", whole, or for a ready update "New version available. Update now.", "Update now." being a link that installs it.
- Browser build (upstream, kept): it fetches the deployment's `version` file at start and every 10 minutes. At start an out-of-date page reloads once with `?updated=<version>`; later a new version shows the same toast with "Update", which reloads the page, without notes.

**Data and interop:** Local storage `mx_defer_update` = `["<version>", <time in ms>]`. Release notes come from the Forgejo release text (TL-NTF-004).

**Settings:** None.

**Desktop reference:**

- Code: [UpdateToast.tsx](../apps/web/src/toasts/UpdateToast.tsx), [UpdateCheckButton.tsx](../apps/web/src/components/views/settings/UpdateCheckButton.tsx), [BasePlatform.ts](../apps/web/src/BasePlatform.ts), [ElectronPlatform.tsx](../apps/web/src/vector/platform/ElectronPlatform.tsx), [WebPlatform.ts](../apps/web/src/vector/platform/WebPlatform.ts); deleted `apps/web/src/components/views/dialogs/ChangelogDialog.tsx`.
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) ("Update banner"), [Updates](../TELEMENT.md#updates).
- Tests: [ElectronPlatform.test.ts](../apps/web/src/vector/platform/ElectronPlatform.test.ts), [update.spec.ts](../apps/web/playwright/e2e/update/update.spec.ts) (upstream, the browser build).

**Priority:** Desktop-only

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-NTF-007 Release signing and publishing

**What:** Release files are signed with Telement's offline minisign key and their checksums with the maintainer's PGP key; publishing a release checks that and puts its deb in Telement's apt repository.

**Behavior:**

- The key: a password-protected minisign key for Telement only, kept offline on the Mac that makes releases (default `~/.minisign/telement.key`), backed up beside the PGP key's backup, never in CI. Installed apps trust only their built-in public key, so a new key must ship in a release signed with the old one.
- Release files: `telement-v<version>-macos-arm64.zip`, `-macos-x86_64.zip`, `-windows-x86_64-setup.exe` and its `.blockmap`, `-windows-x86_64.zip`, `-linux-x86_64.deb`, `-linux-x86_64.tar.gz` and `-web.tar.gz`.
- The files for Linux, Windows and the web are built from the signed tag in one pinned container (`reproducible/build.sh`), the same byte for byte on any machine. `.forgejo/workflows/release.yml`, started from the tag, builds them at two providers, and `release.ts` takes them from its run only when the checksums in both providers' logs are the same. The Mac apps are built from the tag, signed and notarized on the maintainer's Mac (`reproducible/macos-build.sh --sign`).
- `node apps/desktop/telement/release.ts <directory> [--notes <file>] [--minisign-key <file>]` (with `--fetch` it only gets the providers' files):
    - refuses when the web and desktop `package.json` versions differ, or the version lacks the release number;
    - gets each file for Linux, Windows and the web that is missing or isn't the one both providers built (`SHA256SUMS`), and refuses a missing Mac zip, before it signs anything;
    - refuses a tag that isn't signed with the maintainer's PGP key or that Forgejo doesn't have, and Mac zips whose files don't have the time of the tag's commit or that hold another web app than the Linux tar.gz;
    - writes the legacy feeds (TL-NTF-005);
    - signs all files (password asked once) and checks each against `telement/release/minisign.pub`;
    - prints what to attach (files, then signatures, then feeds last) and the `curl` that uploads the deb by hand.
- The release text carries the notes, a line `---`, then PGP-signed checksums and `built <commit> with Electron <version>`, then a line that links to both providers' jobs. `release-notes.sh` writes all of it. Once GitHub has attested all files, the line also gets the sentence that `release-notes.sh --attested <tag>` prints, with links to GitHub's run and attestations.
- `.github/workflows/reproduce.yml` runs on the GitHub mirror from each pushed release tag. It checks the release on its own, and no release waits for it. It checks the tag's signature and builds the files, the Mac apps without a signature. Then it waits for the published release and attests the files only if the PGP-signed notes list the same checksums and commit and the published files are the ones it built. The Mac zips have an attestation of their own, so the other files don't wait for a free Mac. For them, `reproducible/macos-verify.sh` puts the published signatures, notarization ticket and icon catalog on GitHub's own apps, and requires the same bytes. It compares the catalogs by the icons they show. It runs only from the tag, as the attestation names the commit of the run. No result files are kept in git.
- Publishing a release runs `.forgejo/workflows/apt.yml` (also runnable by hand for a tag) on a single-use runner. It builds nothing:
    - refuses a tag not matching `^telement-v[0-9]+\.[0-9]+\.[0-9]+-[1-9][0-9]*$`, and stops if any token or secret is reachable from the job's environment;
    - takes the PGP-signed block from the release text (refusing drafts and prereleases) and checks it against `.forgejo/release-signing-key.asc` for the signer 036F7D224297D873A4FCE9DA299E9A450132A28C;
    - downloads the deb and checks its SHA-256 against the signed list, and that its package is `telement-desktop` at the release's version;
    - uploads it unless the repository already lists that version, with `PACKAGES_TOKEN` (the `write:package` token of a bot user in the telement organization, given only to that step), and checks it is listed.
- Platform signing: macOS apps are signed with a Developer ID, notarized and stapled. Windows builds are unsigned, so SmartScreen warns.

**Data and interop:** Apt: `deb [signed-by=/etc/apt/keyrings/telement.asc] https://git.hloth.dev/api/packages/telement/debian stable main`, key `https://git.hloth.dev/api/packages/telement/debian/repository.key` (Forgejo's own for the organization), package `telement-desktop`, upload endpoint `https://git.hloth.dev/api/packages/telement/debian/pool/stable/main/upload`. It holds releases after 1.12.37-1; the valegram organization's registry, which held earlier ones, no longer exists, so an install with that source line needs the new key and source line.

**Settings:** None.

**Desktop reference:**

- Code: [release.ts](../apps/desktop/telement/release.ts), [release-notes.sh](../apps/desktop/telement/release-notes.sh), [reproducible/build.sh](../apps/desktop/telement/reproducible/build.sh), [macos-build.sh](../apps/desktop/telement/reproducible/macos-build.sh), [macos-verify.sh](../apps/desktop/telement/reproducible/macos-verify.sh), [release.yml](../.forgejo/workflows/release.yml), [reproduce.yml](../.github/workflows/reproduce.yml), [apt.yml](../.forgejo/workflows/apt.yml), [release-checksums.py](../.forgejo/scripts/release-checksums.py), [release-signing-key.asc](../.forgejo/release-signing-key.asc).
- TELEMENT.md: [Updates](../TELEMENT.md#updates) ("Releasing", "The signing key"), [Building](../TELEMENT.md#building) ("Signing", "Notarization"), [CI](../TELEMENT.md#ci).
- Tests: [release.test.ts](../apps/desktop/src/telement/release.test.ts), [reproducible.test.ts](../apps/desktop/src/telement/reproducible.test.ts).

**On phones:** Each store's own signing applies. Those keys stay offline too, and out of CI unless that is decided separately. An app file offered outside the stores can go in the same release, its checksum in the signed list.

**Priority:** Desktop-only

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-NTF-008 Desktop packaging

**What:** `apps/desktop/telement/build.sh` builds Telement Desktop for macOS, Windows and Linux with its own identity, licenses and native parts.

**Behavior:**

- `build.sh` builds the web app (unless `--reuse-web`), copies it into `webapp`, writes its config (TL-FND-011), builds the media helper for every target, gets the Windows C runtime for `--win`, generates the third-party notices, deletes source maps, packs `webapp.asar`, then runs electron-builder with `VARIANT_PATH=telement/release/build.json` and `NX_SKIP_NX_CACHE=true`. Extra arguments go to electron-builder.
- Shipped: the web build, made in an empty `apps/web/webapp` (one that also has an earlier build's bundle is refused), without source maps, hidden files and hidden folders.
- Stylesheets and scripts are built in ASCII, because nothing states the encoding of a file inside the `.asar`.
- Packing stops without the third-party notices or the media helper build.
- macOS: a zip with the app, built for releases by `reproducible/macos-build.sh` (TL-NTF-007) or by hand with `build.sh`, which signs it with the first "Developer ID Application" identity (`CSC_NAME` picks one, `CSC_IDENTITY_AUTO_DISCOVERY=false` builds unsigned) and notarized when `APPLE_KEYCHAIN_PROFILE` and `APPLE_TEAM_ID` are set. A single-architecture app keeps only its own Seshat build. Camera and microphone prompts: "Telement uses the camera for video messages and calls." and "Telement uses the microphone for voice and video messages and calls.".
- Windows: unsigned, built in the release container (TL-NTF-007) or by hand on a Mac (`--win nsis zip --x64 -c.npmRebuild=false`), with electron-builder's NSIS 3.12 toolset (`1.2.1`). `vcruntime140.dll`, from Microsoft's Visual C++ Redistributable (both pinned by SHA-256), ships next to `seshat-win32-x64`; without it a clean Windows has no search in encrypted rooms. Apps built for another platform than the building system's lack `pkcs11js`, so they can't sign the user's identity with a smart card.
- Linux: deb and tar.gz, built in the release container (TL-NTF-007) or by hand in upstream's Debian container (`INDOCKER_VARIANT_PATH`). The deb:
    - depends on `libasound2t64 | libasound2` (otherwise apt picks OSS's emulation on Ubuntu 24.04 and the app doesn't start) and recommends nothing;
    - has the synopsis "Telegram-style Matrix client based on Element" and a longer description under it;
    - is versioned 1.12.37 with Debian revision 1 for release 1.12.37-1, so apt sorts it after 1.12.37;
    - puts the copyright notice at `/usr/share/doc/telement-desktop/copyright`.
- The tar.gz adds `install.txt` (how to add it to the applications menu, and the SUID sandbox fix on Ubuntu 24.04), `share/applications/telement-desktop.desktop` (`MimeType=x-scheme-handler/dev.hloth.telement;`, `StartupWMClass=telement-desktop`) and a 512px icon.
- Every package ships `LICENSE-AGPL-3.0`, `COPYRIGHT`, `THIRD-PARTY-NOTICES.txt` and `THIRD-PARTY-LICENSES` (TL-FND-013).
- Verified: the signed, notarized macOS arm64 app and the Linux deb and tar.gz. The Windows installer has run only in the update test (TL-NTF-005), the Windows zip never.

**Data and interop:** Environment variables: those above, `ED_SIGNTOOL_SUBJECT_NAME` and `ED_SIGNTOOL_THUMBPRINT` (unset, so Windows isn't signed) and `TELEMENT_NATIVE_BIN_DIR`. Variant `build.json`: app ID `dev.hloth.telement`, name `telement-desktop`, product name Telement, protocol `dev.hloth.telement` (TL-FND-004).

**Settings:** None.

**Desktop reference:**

- Code: [build.sh](../apps/desktop/telement/build.sh), [packaging.ts](../apps/desktop/telement/packaging.ts), [webapp.ts](../apps/desktop/telement/webapp.ts), [windowsRuntime.ts](../apps/desktop/telement/windowsRuntime.ts), [electron-builder.ts](../apps/desktop/electron-builder.ts), [telement-desktop.desktop](../apps/desktop/telement/release/telement-desktop.desktop), [install.txt](../apps/desktop/telement/release/install.txt), [asciiCss.ts](../apps/web/src/telement/build/asciiCss.ts).
- TELEMENT.md: [Building](../TELEMENT.md#building), [What makes it Telement](../TELEMENT.md#what-makes-it-telement), [Known gaps](../TELEMENT.md#known-gaps), [Branding](../TELEMENT.md#branding) ("Downloads").
- Tests: [variant.test.ts](../apps/desktop/src/telement/variant.test.ts), [webapp.test.ts](../apps/desktop/src/telement/webapp.test.ts), [asciiCss.test.ts](../apps/web/src/telement/build/asciiCss.test.ts).

**On phones:** The same rules hold where they have a counterpart: only the translations Telement has, licenses generated from the dependencies (TL-FND-013), the camera and microphone texts (TL-MED-016), and keys outside git (TL-FND-011).

**Priority:** Desktop-only

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-NTF-009 Native media helper (telement-media)

**What:** A Rust program bundled with Desktop compresses pictures and GIFs, makes GIFs from video frames, runs the Telegram session and checks update signatures.

**Behavior:**

- Commands:
    - `gif <in> <out>`: re-encodes a GIF with gifski (quality 80, lossy 60, motion 60), keeping each frame's delay and the loop count;
    - `frames <in> <out>`: makes a looping GIF of a raw RGBA frames file (format in TL-TGM-004);
    - `image <in> <out>`: scales a still picture to at most 2560 px on its longer side, turns it upright by its EXIF orientation, and writes a progressive JPEG (quality 85) when opaque, else a PNG, keeping the color profile;
    - `telegram`: JSON lines on stdin and stdout (TL-TGM-002);
    - `verify <file> <sig> <public key> <name>` (TL-NTF-004);
    - `--version`.
- Output: JSON `{"width", "height", "size", "mimetype"}` on stdout. Exit 1 on failure, 2 on wrong arguments, 3 for an input it leaves as it is (animated PNG or WebP, unknown formats). The output file is deleted on failure.
- Desktop's side: files over 200 MB and empty files skip compression; timeouts are 120 s for a GIF, 60 s for a picture and 180 s for frames; the result is sent only when it is smaller (TL-MED-011, TL-MED-012, TL-CMP-015). The temporary files are deleted once the helper is done, or as the app quits, in any way.
- Without the helper: no compression (files go as they are), no Telegram import ("noHelper"), no updates.
- Finding it: `telement-media` (`.exe` on Windows) in the packaged app's resources; unpackaged, in `native/bin/<os>-<arch>` or the crate's `target/release`.
- Building, all from the Mac: `mac-arm64` and `mac-x64` with cargo (`MACOSX_DEPLOYMENT_TARGET=12.0`), `win-x64` (`x86_64-pc-windows-gnu`) and `linux-x64` (`x86_64-unknown-linux-musl`, static) with cargo-zigbuild. `TELEMENT_NATIVE_BIN_DIR` points packing at other builds.
- Known gap: only the macOS arm64 build has run.
- License: the crate is AGPL-3.0-only; gifski is AGPL-3.0-or-later and libimagequant GPL-3.0-or-later. A fork wanting another license must leave the helper out, and an app store's terms need checking before the encoder ships there.

**Data and interop:** Cargo dependencies: `fast_image_resize` 6.2, `gifski` 1.34 (`gifsicle` feature), `gif` 0.14, `image` 0.25 (bmp, gif, jpeg, png, tiff, webp), `jpeg-encoder` 0.7, `grammers-client` 0.12, `tokio` 1, `minisign-verify` 0.3.

**Settings:** None (the upload dialog's "Compress images", `Media.compress`, is TL-CMP-015).

**Desktop reference:**

- Code: [Cargo.toml](../apps/desktop/native/telement-media/Cargo.toml), [main.rs](../apps/desktop/native/telement-media/src/main.rs), [still.rs](../apps/desktop/native/telement-media/src/still.rs), [animation.rs](../apps/desktop/native/telement-media/src/animation.rs), [frames.rs](../apps/desktop/native/telement-media/src/frames.rs), [native.ts](../apps/desktop/telement/native.ts), [mediaHelper.ts](../apps/desktop/src/telement/mediaHelper.ts), [packaging.ts](../apps/desktop/telement/packaging.ts).
- TELEMENT.md: [Media helper](../TELEMENT.md#media-helper), [Known gaps](../TELEMENT.md#known-gaps).
- Tests: [mediaHelper.test.ts](../apps/desktop/src/telement/mediaHelper.test.ts), [variant.test.ts](../apps/desktop/src/telement/variant.test.ts), and the Rust tests in each source file.

**On phones:** The same work runs inside the app, with the same limits and formats; `verify` isn't needed where a store updates the app.

**Priority:** Desktop-only (the compression rules have their mobile priority under TL-MED-011 and TL-MED-012).

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-NTF-010 Desktop bridges the web app calls

**What:** New IPC between the web app and Electron for recording permissions, media compression, GIF making, the Telegram import and the Search All Chats menu item.

**Behavior:**

- Camera and microphone (TL-MED-015):
    - `getMediaAccessStatus(kind)`, kind `camera` or `microphone`: the system's answer on macOS and Windows (`not-determined`, `granted`, `denied`, `restricted`), `unknown` elsewhere or when the call fails;
    - `openMediaPrivacySettings(kind)`: on macOS opens `x-apple.systempreferences:com.apple.preference.security?Privacy_Camera` (or `?Privacy_Microphone`). Offered only on macOS.
- Compression: `compressMedia(kind, bytes)`, kind `gif` or `image`, returns `{data, mimetype, width, height}` or `null` (TL-NTF-009).
- GIFs from frames (limits in TL-TGM-004): `beginGifFrames(width, height)` returns a session ID such as `frames-1`, or `null` without a helper; `appendGifFrames(id, records)` returns `false` and drops the session when the records are refused; `finishGifFrames(id)` returns `{data, mimetype, width, height}` or `null`; `cancelGifFrames(id)`.
- Telegram import (TL-TGM-001, TL-TGM-002): `telegramAvailability` (`available`, `noHelper` or `notConfigured`), `telegramStart`, `telegramCommand` (what it accepts is in TL-TGM-010), `telegramTakeFile(kind, id)` (each downloaded file or preview handed over once, then deleted), `telegramEnd`, and the event channel `telegramEvent`.
- `search_all_chats`, a menu event (TL-NTF-003).
- A call that throws answers with an error, and the web app falls back (no compression, `unknown`, `noHelper`). The web app never sees file paths.
- Removed: `getMainProcessLogs` and the rageshake log flush on quitting (TL-FND-017). Kept and relied on: the Seshat event index IPC (TL-LST-022).

**Data and interop:** No Matrix data.

**Settings:** None.

**Desktop reference:**

- Code: [ipcCalls.ts](../apps/desktop/src/telement/ipcCalls.ts), [ipc.ts](../apps/desktop/src/ipc.ts), [preload.cts](../apps/desktop/src/preload.cts), [mediaHelper.ts](../apps/desktop/src/telement/mediaHelper.ts), [telegramSession.ts](../apps/desktop/src/telement/telegramSession.ts), [ElectronPlatform.tsx](../apps/web/src/vector/platform/ElectronPlatform.tsx), [BasePlatform.ts](../apps/web/src/BasePlatform.ts), [global.d.ts](../apps/web/src/@types/global.d.ts).
- Tests: [ElectronPlatform.test.ts](../apps/web/src/vector/platform/ElectronPlatform.test.ts), [mediaHelper.test.ts](../apps/desktop/src/telement/mediaHelper.test.ts), [telegramSession.test.ts](../apps/desktop/src/telement/telegramSession.test.ts), [ipcCalls.test.ts](../apps/desktop/src/telement/ipcCalls.test.ts), [ipc.test.ts](../apps/desktop/src/ipc.test.ts).

**Priority:** Desktop-only

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-NTF-011 User config override in the profile folder

**What:** Upstream behavior Telement relies on: Desktop applies a `config.json` from the profile folder over its embedded config.

**Behavior:**

- Desktop reads `config.json` in its user data folder (`~/Library/Application Support/Telement` on macOS, `%APPDATA%\Telement` on Windows, `~/.config/Telement` on Linux; `--profile-dir <path>`, `--profile <name>` or `ELEMENT_PROFILE_DIR` move it), or the file named by `--config <path>` or `ELEMENT_DESKTOP_CONFIG_JSON`.
- The merge is shallow: each top-level key replaces the embedded one, so a local `giphy` object replaces the embedded `giphy` as a whole. A local file naming any homeserver key (`default_is_url`, `default_hs_url`, `default_server_name`, `default_server_config`) drops all four embedded ones.
- Invalid JSON shows "Your Telement is misconfigured" and the app goes on with its own config; a missing file is ignored.
- Telement uses it so forks can add their own GIPHY key (`giphy.api_key`), and to test an update by pointing `update_base_url` at a local server (TL-NTF-004).

**Data and interop:** Config keys as in TL-DAT-014.

**Settings:** The file itself; no UI.

**Desktop reference:**

- Code: [config.ts](../apps/desktop/src/config.ts), [args.ts](../apps/desktop/src/args.ts) (both upstream).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs) ("The key"), [Updates](../TELEMENT.md#updates) ("Testing an update").
- Tests: [config.test.ts](../apps/desktop/src/config.test.ts) (upstream).

**Priority:** Desktop-only

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-NTF-012 Desktop local log kept

**What:** Desktop keeps its main process's log on disk so the user can attach it to an issue by hand.

**Behavior:**

- Files: `logs/main.log` in the user data folder and the one before it, `logs/main.1.log`, at most 5 MB each.
- Each run starts with a line naming the app, version, process ID, platform, architecture, Electron version and the names of command line flags only (deep links and flag values can hold secrets). Values of `token=` parameters are removed before writing.
- Only the instance holding the single-instance lock writes. Clearing the app's data empties the log.
- Removed: the code that read it into bug reports, and the web app's own rageshake log (TL-FND-017).

**Data and interop:** The two log files. No Matrix data.

**Settings:** None.

**Desktop reference:**

- Code: [main-process-log.ts](../apps/desktop/src/main-process-log.ts), [electron-main.ts](../apps/desktop/src/electron-main.ts), [store.ts](../apps/desktop/src/store.ts) (`clearData`).
- TELEMENT.md: [Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home) ("Kept").
- Tests: [main-process-log.test.ts](../apps/desktop/src/main-process-log.test.ts) (upstream).

**Priority:** Desktop-only. On phones, logs stay on the device with no export (TL-FND-017).

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-NTF-013 Upstream desktop shell kept

**What:** The parts of Element Desktop's shell that Telement keeps as they are and relies on.

**Behavior:**

- Single instance: a second start brings the window forward (unless started with `--hidden`) and hands over its deep link (TL-NTF-015). Window position and size are remembered.
- Menus: the macOS app menu with About Telement, Preferences… (⌘,), Services, Hide, Hide Others, Unhide and Quit; Edit (TL-NTF-003); View with zoom, full screen and developer tools; Window; Help with "Telement Help", which opens `help_url`, still Element's help center (`https://element.io/help`). On Windows and Linux the menu bar hides until Alt is pressed, unless "Always show the window menu bar" is on (TL-SET-019).
- The tray, close to tray and the badge (TL-NTF-002).
- Quitting: ⌘Q on macOS, Ctrl+Q and Alt+F4 elsewhere, with "Warn before quitting"; start at login (TL-SET-019).
- The system spell checker with a choice of languages, the screen-share source picker, the "download complete" toast, the Seshat event index for search in encrypted rooms (TL-LST-022), and the system keyring for the stored keys (Telement's recovery dialog is TL-SEC-012).
- OIDC and SSO returns through the URL scheme, with per-profile session IDs (TL-SEC-002, TL-NTF-015).
- macOS title bar: hidden, with the traffic lights at 12, 8. Telement's layouts leave it free: the space panel sits under it, and the Create a space popover doesn't cover it.
- The display stays awake during a connected call.

**Data and interop:** None.

**Settings:** The desktop toggles of TL-SET-019 (`Electron.autoLaunch`, `Electron.showTrayIcon`, `Electron.enableHardwareAcceleration`, `Electron.enableContentProtection`, `Electron.alwaysShowMenuBar`, `Electron.warnBeforeExit`).

**Desktop reference:**

- Code (upstream): [electron-main.ts](../apps/desktop/src/electron-main.ts), [vectormenu.ts](../apps/desktop/src/vectormenu.ts), [spellcheck.ts](../apps/desktop/src/spellcheck.ts), [displayMediaCallback.ts](../apps/desktop/src/displayMediaCallback.ts), [seshat.ts](../apps/desktop/src/seshat.ts), [webcontents-handler.ts](../apps/desktop/src/webcontents-handler.ts), [macos-titlebar.ts](../apps/desktop/src/macos-titlebar.ts), [auto-launch.ts](../apps/desktop/src/auto-launch.ts); Telement's [usePlacementBesideSpacePanel.ts](../apps/web/src/telement/spaces/usePlacementBesideSpacePanel.ts).
- TELEMENT.md: [Desktop](../TELEMENT.md#desktop), [Behavior changes](../TELEMENT.md#behavior-changes) ("Create a space").
- Tests (upstream): [vectormenu.test.ts](../apps/desktop/src/vectormenu.test.ts), [window-close.test.ts](../apps/desktop/src/window-close.test.ts), [macos-titlebar.test.ts](../apps/desktop/src/macos-titlebar.test.ts), [spellcheck.test.ts](../apps/desktop/src/spellcheck.test.ts), [seshat-index.test.ts](../apps/desktop/src/seshat-index.test.ts).

**On phones:** Layouts respect the safe areas as Desktop's do the title bar, and the screen stays on during calls. Spell checking, screen sharing, downloads and browser sign-in use the system's own.

**Priority:** Desktop-only

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-NTF-014 Notification sounds

**What:** A notification makes Element's message sound when the matching push rule asks for one; in Telement's settings that is the On column, while Silent notifies without it.

**Behavior:**

- The sound plays once per notifying event when its push actions include `notify` and the `sound` tweak, "Enable audible notifications for this device" is on, this device isn't silenced (`is_silenced`, TL-NTF-001) and the user isn't viewing that chat while active. Decide from the event's push actions, not from the app's own settings, so On and Silent mean the same everywhere.
- Desktop plays it even when desktop notifications are off, as upstream does.
- The sound: Element's `media/message.mp3` (`.ogg` where MP3 can't play), unchanged by Telement.
- The same sound plays at most once per 1000 ms, such as for a backlog after waking from sleep; two different sounds within that time both play.
- Per-chat custom sound (upstream, kept): in the room's settings › Notifications › Sounds, "Browse…" picks an audio file (`audio/*`) and "Save" uploads it and stores it for that room; "Notification sound: `<name>`" names the current one, and "Reset" returns to the default. Only an `mxc://` URL plays. Telegram has a Notification Tone picker and per-chat Custom Sound exceptions instead.
- Windows and Linux: an audible notification flashes the window frame while the window is unfocused, until it gets focus or the badge count reaches 0. macOS doesn't bounce the Dock icon.
- Telement's change is in the controls: the Notifications tab's columns are Off, Silent and On, where On makes a sound (TL-SET-011; upstream's On made none and its Noisy did). In the chat menus' Notifications submenu (TL-LST-014), "All messages" is Element's loud level and "Match default settings" follows the account's rules.
- Calls keep Element's ring, ringback, busy and call-end sounds. A silenced device doesn't ring (TL-NTF-001).

**Data and interop:**

- Push rules (`m.push_rules`): the sound comes from the action `{"set_tweak": "sound", "value": "default"}`. The chat levels write, as Element does (each also deletes the room's mute rule unless it is Mute):
    - "All messages" (`all_messages_loud`): a room rule (`room` kind, rule ID = room ID) with `["notify", {"set_tweak": "sound", "value": "default"}]`;
    - "Match default settings" (`all_messages`): deletes the room rule;
    - "Mentions and keywords" (`mentions_only`): a room rule with `["dont_notify"]`;
    - "Mute room" (`mute`): deletes the room rule and adds an override rule (rule ID = room ID) with the single condition `event_match` on `room_id` and `["dont_notify"]`, which also leaves the room without server counts.
    - Reading, an empty `actions` list counts as `["dont_notify"]` for both, as the Matrix spec makes them equal. Apps may write either: Desktop writes `["dont_notify"]`, matrix-rust-sdk an empty list.
- Silent and On in the Notifications tab change the actions of the predefined rules: notify without, or with, the sound tweak (Element's `VectorState` On and Loud).
- Custom sound: room account data `im.vector.web.settings` with `notificationSound: {"name", "type", "size", "url": "mxc://…"}`, or `null` after Reset. Element Web reads the same; other clients ignore it.
- Other clients read the same push rules, so every app writes identical rules.

**Settings:** `audioNotificationsEnabled` (device, default true, "Enable audible notifications for this device") in Settings › Notifications; `notificationSound` (room account level, default none) in the room's settings › Notifications › Sounds.

**Desktop reference:**

- Code: [Notifier.ts](../apps/web/src/Notifier.ts), [RoomNotifs.ts](../apps/web/src/RoomNotifs.ts) (`setRoomNotifsState`), [NotificationSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/room/NotificationSettingsTab.tsx), [ipc.ts](../apps/desktop/src/ipc.ts) (`loudNotification`), [badge.ts](../apps/desktop/src/badge.ts), [message.mp3](../apps/web/res/media/message.mp3).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) ("Settings tabs").
- Tests: [Notifier.test.ts](../apps/web/src/Notifier.test.ts), [Notifications.test.tsx](../apps/web/src/components/views/settings/Notifications.test.tsx), [RoomListItemNotificationMenu.test.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemNotificationMenu.test.tsx), [ElectronPlatform.test.ts](../apps/web/src/vector/platform/ElectronPlatform.test.ts).

**On phones:** Noisy and silent notifications are told apart the same way in the background and, for other chats, in the foreground; vibration follows the system's settings.

**Priority:** P1 (the push rule writes are P0; the per-chat custom sound is P2)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-NTF-015 Deep links through the dev.hloth.telement scheme

**What:** Links with Telement's own URL scheme open in the running app at a given screen, and carry OAuth and SSO logins back from the browser. Element's `element://` scheme is no longer claimed.

**Behavior:**

- The scheme is `dev.hloth.telement` only (TL-FND-004), accepted as `dev.hloth.telement:/…` and `dev.hloth.telement://…`. No Telement app registers `element`, `io.element.*` or another Element scheme.
- Opening one uses only the link's query and fragment, so a link can't load other pages: `dev.hloth.telement:/#/room/#matrix:matrix.org` opens `vector://vector/webapp/#/room/#matrix:matrix.org`.
- Fragment routes are the web app's screens: `#/room/<room ID or alias>[/<event ID>]`, `#/user/<user ID>`, `#/home`, `#/settings`, `#/directory`, `#/new`, `#/dm`, `#/share`, `#/login`, `#/register` and others.
- A link at first start opens once the window is ready; later ones open in the running app. Links of any other scheme are ignored.
- Registration: packaged apps register themselves as the scheme's handler at every start; unpackaged runs only on Windows. The deb's desktop file declares `MimeType=x-scheme-handler/dev.hloth.telement;`; the tar.gz needs the steps in `install.txt`.
- Logins: the OAuth redirect is `dev.hloth.telement:/vector/webapp/` with a single slash (RFC 8252 §7.1). Legacy SSO and CAS return with a double slash, `dev.hloth.telement://vector/webapp/?element-desktop-ssoid=<id>#<fragment after login>` (TL-SEC-002). SSO returns carry `element-desktop-ssoid` in the query and OAuth returns in the `state`; `sso-sessions.json` maps it to the profile that started the login, so the right profile opens.
- Links inside messages: `matrix.to` links open in the app; a shared sticker pack's link opens the pack without joining (TL-DAT-005, TL-STK-016).

**Data and interop:**

- Scheme `dev.hloth.telement`; query parameter `element-desktop-ssoid`; store file `sso-sessions.json` in the user data folder; `package.json` `electron_protocol`.
- Links Telement writes into messages are `https://matrix.to/#/…`, which every Matrix client reads; the app's own scheme never goes into messages.

**Settings:** None.

**Desktop reference:**

- Code: [protocol.ts](../apps/desktop/src/protocol.ts), [build-config.ts](../apps/desktop/src/build-config.ts), [electron-builder.ts](../apps/desktop/electron-builder.ts), [build.json](../apps/desktop/telement/release/build.json), [ElectronPlatform.tsx](../apps/web/src/vector/platform/ElectronPlatform.tsx) (`getOAuthCallbackUrl`, `getSSOCallbackUrl`), [MatrixChat.tsx](../apps/web/src/components/structures/MatrixChat.tsx) (`showScreen`), [packLink.ts](../apps/web/src/telement/stickers/packLink.ts).
- TELEMENT.md: [What makes it Telement](../TELEMENT.md#what-makes-it-telement), [OAuth login](../TELEMENT.md#oauth-login).
- Tests: [protocol.test.ts](../apps/desktop/src/protocol.test.ts), [ElectronPlatform.test.ts](../apps/web/src/vector/platform/ElectronPlatform.test.ts), [variant.test.ts](../apps/desktop/src/telement/variant.test.ts).

**On phones:**

- The same scheme takes the OAuth redirect (TL-SEC-001) and opens at least `#/room/…`, with an event ID, and `#/user/…`.
- `matrix.to` links tapped in the app open in the app. Web links from other apps could open it only on a domain Telement controls (TL-DAT-018).

**Priority:** P0 for the OAuth redirect scheme (a wrong one breaks login, TL-FND-004); P2 for the other routes.

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-NTF-016 Background push on mobile

**What:** Phones get notifications while Telement is in the background or not running, through Matrix push to Telement's own gateway, which encrypts what it forwards, so Apple and Google learn only that a push arrived and when.

**Behavior:**

- Status: decided ([open question 8](porting-guide.md#open-questions)). Pushes go through Telement's own gateway at `telement.hloth.dev`, which encrypts what it forwards with Web Push message encryption (RFC 8291, `aes128gcm`), to keys in the form MSC4174 (Web Push pusher kind) uses, so the same keys can later serve pushers the homeserver encrypts itself. MSC3013 (Encrypted Push) was rejected on 2026-04-20. The pusher fields and the payload are one contract between the phone apps and the gateway; change them only through this entry.
- The gateway is `telement-push`, a small Go service (MIT) in its own repository on git.hloth.dev, run as a systemd service behind `telement.hloth.dev`, whose reverse proxy forwards only `/_matrix/push/`. It is temporary: it stays until homeservers and matrix-rust-sdk support MSC4174's homeserver-encrypted pushers (Tuwunel and continuwuity already do, Synapse doesn't). Pincerbell was rejected (one person, early stage, no encryption or padding of FCM and APNs payloads), and so was Sygnal (no encryption or padding, and it logs IDs). UnifiedPush comes first, then FCM, then APNs. The owner holds the Firebase project, the VAPID key pair and later the APNs key, never in git.
- Each signed-in device registers an HTTP pusher, and removes it at sign-out:
    - `kind` `http`; `app_id` Telement's own, one per platform, never Element's: `dev.hloth.telement.android` on Android, for every build type; on iOS for example `dev.hloth.telement.ios.prod`;
    - `pushkey`: the FCM installation ID (FID) on Android with Google services, the UnifiedPush endpoint (an `https://` URL), or the APNs device token on iOS;
    - `app_display_name` "Telement"; `device_display_name` the session's name where the SDK can read it, else "Telement Android" or "Telement iOS";
    - `data.url` the gateway's `/_matrix/push/v1/notify` and `data.format` `event_id_only`, so no message content leaves the homeserver;
    - `data.default_payload`: `{"cs", "p256dh", "auth"}`: `cs` the client secret that tells the app which signed-in account a push is for, random and at most 64 characters from `A–Z a–z 0–9 - _` (a UUID fits), `p256dh` the device's P-256 public key (uncompressed point, base64url without padding) and `auth` its 16-byte authentication secret (base64url). The keys go in `default_payload` because the Rust SDK's pusher API sets no other `data` fields; the homeserver copies `default_payload` into every notify as is;
    - `device_id` and `enabled` (MSC3881) where the SDK can send them; the Rust SDK can't, so Desktop's device manager can't link such a pusher to its session and silences the session instead (see Settings).
- Keys: one key set per push registration (each UnifiedPush instance, and one for FCM), made on the device; the private key and the auth secret stay in the platform's secure storage, where the code that receives pushes can read them. One exception: UnifiedPush's Android library keeps its keys in the app's private database.
- Gateway, for each device in a notify:
    - reads `cs`, `p256dh` and `auth` from `data.default_payload`;
    - builds the plaintext `{"cs", "room_id", "event_id", "unread"}`, without `room_id` and `event_id` for a count-only notify. Matrix has homeservers leave out counts of zero, so a count-only notify without a count has `"unread": 0`, and an event's without one has no `unread`, which leaves the badge as it is. It encrypts the JSON as one RFC 8188 `aes128gcm` record, so every push has the same size. The record's content is the JSON (at most 1023 bytes), one 0x02 byte, then zeros to exactly 1024 bytes; `rs` in the header is 4096, not the padded size, as UnifiedPush's Android connector refuses less than the record's length (1040) and Tink anything but 4096. The body is 16 salt + 4 `rs` + 1 key length + 65 key + 1024 + 16 tag = 1126 bytes. `webpush-go` pads a body to its record size, so it can't make this one;
    - delivers it: to an `https://` pushkey (UnifiedPush) as a POST with `Content-Encoding: aes128gcm`, `TTL: 2419200` (28 days, FCM's default too; a push service may keep it for less), `Urgency` and VAPID; to an FCM FID as an HTTP v1 data message `{"fid", "data": {"c": "<base64url body>"}}` targeting `fid`, the body as 1502 characters without padding; to APNs as below;
    - priority: the notify's `prio` when the homeserver sends one, else high with an event ID and normal without;
    - answers `rejected`, on which the homeserver deletes the pusher without telling the phone, only for what can never work: an `app_id` it doesn't know, a missing or malformed `cs` or key, an endpoint of more than 1000 bytes or that isn't `https://` with an ASCII host on port 443 or a port from 1024 up, and a dead registration:
        - endpoint 410 at once; endpoint 404 only once it has come at least three times over at least 6 hours, counting those at least an hour apart, with no success and no more than 48 hours without a 404 in between, as some reverse proxies answer 404 while the push server behind them restarts;
        - FCM `UNREGISTERED` once FCM has accepted a message for another phone after this phone's first `UNREGISTERED`, as a wrong or restored Firebase project could answer it for every phone.
    - treats everything else as a temporary error, a fault of its own included, such as its credentials;
    - on a temporary error answers with one for the whole notify, which the homeserver then sends again to every device in it: 429 for one of its own limits, 502 for everything else, a push server over its quota included, so an app's push test can't tell why;
    - takes a notify as `application/json` of at most 16 KB with at most 10 devices;
    - sends each phone one push a second, with bursts of 60. More than that comes late, or never from a homeserver that doesn't retry, such as Dendrite. After a push server's 429 only that phone waits, for as long as the server asks, at most an hour;
    - needs a UnifiedPush server to speak HTTP/1.1 and to have a valid public certificate for its name, a certificate chain of at most about 16 KB and response headers of at most 8 KB. One with only an IPv6 address works only if the gateway has IPv6;
    - logs counts by transport and status only: never pushkeys, `cs`, keys, room IDs, event IDs or endpoint URLs. Only the endpoints above, no redirects, no private, loopback or link-local addresses.
- Phones: an app registers only once the gateway knows its `app_id`. It turns the endpoint's host into Punycode by UTS 46 (not IDNA 2003, which makes `ß` `ss`, another domain) before it checks, stores or registers it, checks the endpoint by the gateway's rule, and tells the user when it doesn't fit. As a rejection is silent, it asks the homeserver at most once a day whether its pusher is still there (`GET /_matrix/client/v3/pushers`) and registers again when it is gone, with a new endpoint and new keys, as the old endpoint may be why it was removed; one that is there but turned off stays off. A phone ignores an event it was already notified of, as the same push can come twice.
- The phone decrypts the body, checks `cs`, fetches and decrypts the event, and builds the notification (TL-NTF-001), its sound (TL-NTF-014) and the badge (TL-NTF-002). A body it can't decrypt is dropped.
- iOS: an alert push with `mutable-content: 1`, a placeholder alert (a localized "Notification" in the app's strings) and the body in a custom key. The app replaces the placeholder before it shows; if it runs out of time (about 30 seconds) or memory, iOS shows the placeholder.
- Android: FCM data messages (not notification messages). When FCM reports that it dropped waiting messages (over 100 for a phone that was off), the app syncs, closes what was read elsewhere, and notifies of what is unread: one by one where it can tell what should notify, otherwise with one general "You have new messages" for all chats and invites without a notification of their own. If it can't sync, it shows the general one.
- UnifiedPush on Android, for devices without Google services and users who want Google out of the loop: `data.url` is still Telement's gateway, so the distributor's server sees only the encrypted body. Never use the public gateway `https://matrix.gateway.unifiedpush.org/_matrix/push/v1/notify`, which forwards the homeserver's notify body as it is. A build without Firebase has only UnifiedPush.
- Count-only updates: Synapse also sends a notify with only counts when the unread count changes, as after reading on another device. Synapse doesn't send one again that failed, so a badge can stay wrong until the next push or sync. On Android it goes as the same padded message at normal priority. On iOS an alert push always shows something unless Apple grants the app its notification filtering entitlement, so until then the gateway sends a background push (`content-available: 1`), which iOS throttles: the badge may lag until the next notification or until the app opens. Apple and Google can tell these from message pushes by their push type and priority, but not which chat they concern.
- No cover traffic (dummy pushes) in the first version: Firebase lowers the priority of high-priority messages that show no notification, iOS throttles silent pushes, and random dummies don't hide the bursts a conversation makes.
- Honor the switches other sessions set: a pusher turned off (`enabled` false, MSC3881) and `is_silenced` in `org.matrix.msc3890.local_notification_settings.<device_id>` (TL-NTF-001). Re-register a pusher only when its pushkey, keys or URL change, when it is gone from the homeserver, or when the user turns the app's notifications switch off and on, so a pusher another session turned off stays off. The Rust SDK can't list pushers, so the app asks the homeserver itself.
- Telegram for Android also offers a Keep-Alive Service and Background Connection instead of push; Telement doesn't need them where UnifiedPush is available.

**Data and interop:**

- `POST /_matrix/client/v3/pushers/set`: `{"kind": "http", "app_id", "pushkey", "app_display_name", "device_display_name", "lang", "data": {"url": "https://telement.hloth.dev/_matrix/push/v1/notify", "format": "event_id_only", "default_payload": {"cs", "p256dh", "auth"}}}`, plus `device_id` and `enabled` (stable names, or `org.matrix.msc3881.*` while unstable) where the SDK sends them.
- The gateway receives `{"notification": {"event_id", "room_id", "counts": {"unread"}, "prio", "devices": [{"app_id", "pushkey", "pushkey_ts", "data": {"format", "default_payload"}}]}}`; a count-only notify has no `event_id` or `room_id`.
- What reaches FCM, APNs or the UnifiedPush endpoint: the 1126-byte `aes128gcm` body of the padded plaintext above, which fits FCM's and APNs' 4 KB limits and UnifiedPush's 4096 bytes. A room ID and an event ID are each at most 255 bytes, so with `cs` at most 64 the JSON fits 1023, unless an ID is full of characters that JSON escapes. The gateway drops such a notify and answers 200, as an error would hold up the ones after it.
- `GET /_matrix/push/v1/notify` answers `{"unifiedpush": {"gateway": "matrix"}}`, for UnifiedPush's gateway check.
- MSC4174 has the homeserver encrypt to the same `p256dh` and `auth`, with kind `webpush`, VAPID in `/capabilities` and an ack token; Tuwunel 2.1.1 and continuwuity 26.9.1 ship it, Synapse doesn't yet. Telement moves to it once Synapse and matrix-rust-sdk support it; it hides the IDs from any gateway but loses the fixed size.

**Settings:** On Desktop, "Enable notifications for this device" (`deviceNotificationsEnabled`) writes `is_silenced` for its own session, and the Devices tab's push notification toggle for another session sets its pusher's `enabled` (found by the pusher's `device_id`), or its `is_silenced` when it has no pusher (upstream). On a phone the same switch should also turn its own pusher off.

**Desktop reference:**

- Code (what Desktop shows of pushers): [NotificationTargets.tsx](../apps/web/src/telement/settings/NotificationTargets.tsx), [NotificationPusherSettings.tsx](../apps/web/src/components/views/settings/notifications/NotificationPusherSettings.tsx), [useOwnDevices.ts](../apps/web/src/components/views/settings/devices/useOwnDevices.ts), [notifications.ts](../apps/web/src/utils/notifications.ts).
- Tests: [Notifications.test.tsx](../apps/web/src/components/views/settings/Notifications.test.tsx), [SettingsRows.test.browser.ts](../apps/web/src/telement/SettingsRows.test.browser.ts).

**Priority:** P0 (the pusher fields and the payload format are one contract between both ports and Telement's gateway, and a phone app without background notifications isn't usable)

**Parity:** Desktop n/a · Android ☐ · iOS ☐
