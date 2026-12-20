# Porting guide

How Telement's phone apps follow this specification. Read the [README](README.md) first for how entries are written.

Each port is a long-lived fork of Element's phone app, in its own repository, with its own notes file for its merge log, implementation notes and platform-only decisions. This specification holds only what every app shares: behavior, data formats and product decisions.

## Interop contract (P0)

These must hold before anyone uses a port with a real account. A port that hasn't built a feature yet meets its item by not writing that data; it must never write it differently. The generator checks that the list holds every entry with a P0 part ([Regenerating the tables](README.md#regenerating-the-tables)).

Identity and sign-in:

- [TL-FND-004](foundations.md#tl-fnd-004-app-identity-app-id-product-name-and-url-scheme): app ID, name and URL scheme `dev.hloth.telement` on every platform, never Element's.
- [TL-SEC-001](accounts-security.md#tl-sec-001-oauth-20-next-generation-auth-client-registration): register as the OAuth client "Telement" with `client_uri` `https://telement.hloth.dev` and a redirect on Telement's scheme; without a valid registration, sign-in on matrix.org fails.
- [TL-SEC-002](accounts-security.md#tl-sec-002-url-scheme-and-sso-callbacks): OAuth and legacy single sign-on return only through Telement's own scheme.
- [TL-NTF-015](notifications-desktop.md#tl-ntf-015-deep-links-through-the-devhlothtelement-scheme) (P0 part): the OAuth redirect scheme; the other deep link routes are P2.

Privacy:

- [TL-DAT-019](data-protocol.md#tl-dat-019-analytics-crash-and-bug-report-data-flows-removed): no analytics, crash reports or bug reports, no Element Call reporting parameters, no `im.vector.analytics` account data.

Push and notification rules:

- [TL-NTF-016](notifications-desktop.md#tl-ntf-016-background-push-on-mobile): pushers with Telement's app IDs to Telement's gateway, `event_id_only`, with a per-device public key, and encrypted payloads of one fixed size (open question 8).
- [TL-NTF-014](notifications-desktop.md#tl-ntf-014-notification-sounds) (P0 part): each chat notification level writes exactly Element's push rules (room rules, the mute override, the sound tweak), which every client reads.

Shared settings and upstream data:

- [TL-DAT-013](data-protocol.md#tl-dat-013-imvectorwebsettings-is-shared-with-element-web): `im.vector.web.settings` is shared with Element Web; change one key at a time, keep every unknown key, and apply Telement's defaults only to absent keys.
- [TL-DAT-017](data-protocol.md#tl-dat-017-upstream-data-telement-relies-on): upstream formats Telement builds on, such as `m.recent_emoji`, the `m.favourite` and `m.lowpriority` tags, `m.direct`, read receipts, push rules, breadcrumbs and `m.mentions`.
- [TL-MED-009](media.md#tl-med-009-hidden-media-and-show-media-per-room): hidden media follows MSC4278's `io.element.msc4278.media_preview_config`, global and per room, so the user's choice holds on every device.
- [TL-SEC-011](accounts-security.md#tl-sec-011-custom-status-emoji-feeds-the-emoji-history) (P0 part): a port that shows custom statuses reads and writes the MSC4426 profile fields as Element does.

Sticker packs:

- [TL-DAT-001](data-protocol.md#tl-dat-001-image-pack-state-events-under-both-names-msc2545-spec-v119): each pack is one state event, written under `m.image_pack` and `im.ponies.room_emotes` with the same content.
- [TL-DAT-002](data-protocol.md#tl-dat-002-enabled-packs-account-data-with-msc4377-order): packs enabled for every room are one account data list under `m.image_pack.rooms` and `im.ponies.emote_rooms`, in MSC4377's order.
- [TL-DAT-003](data-protocol.md#tl-dat-003-pack-provenance-fields) (P0 part): rewriting a pack keeps its provenance fields.
- [TL-DAT-006](data-protocol.md#tl-dat-006-sticker-emoji-stored-in-image-info): each sticker's 1 to 20 emoji go in `info` as `dev.hloth.telement.emoji`, the first also as its `body`.
- [TL-STK-003](stickers-gifs.md#tl-stk-003-reading-image-packs-sources-and-order): which packs a chat offers and in which order: enabled packs, the room's own, its canonical spaces', then the legacy personal pack.
- [TL-STK-004](stickers-gifs.md#tl-stk-004-private-sticker-pack-room): the user's packs live in one private pack room of type `com.beeper.image_pack`, created on first need with Desktop's exact settings.
- [TL-STK-005](stickers-gifs.md#tl-stk-005-adding-and-removing-sticker-packs): adding a pack copies it into the pack room and enables it; removing one does what its status calls for.
- [TL-STK-011](stickers-gifs.md#tl-stk-011-sticker-pack-editor) (P0 part): the pack editor writes by TL-DAT-001's and TL-DAT-006's rules.
- [TL-STK-013](stickers-gifs.md#tl-stk-013-video-webm-stickers) (P0 part): WebM stickers (VP9, often with transparency) show, muted and looping; adding them is P1.
- [TL-LST-023](chat-list.md#tl-lst-023-sticker-pack-rooms-are-not-chats): pack rooms never show as chats, in room pickers or in the app badge.
- [TL-TGM-009](telegram.md#tl-tgm-009-favorite-stickers-from-telegram) (P0 part): rewriting the favorites keeps each item's `origin`.

Lists in account data:

- [TL-DAT-011](data-protocol.md#tl-dat-011-account-data-list-writes): the saved GIFs and the recent and favorite stickers are read, changed and written one write at a time per type, keeping other keys, within Desktop's limits.
- [TL-STK-007](stickers-gifs.md#tl-stk-007-recent-and-favorite-stickers): 20 recent and 20 favorite stickers under `dev.hloth.telement.recent_stickers` and `dev.hloth.telement.favorite_stickers`, each entry the whole image.
- [TL-STK-020](stickers-gifs.md#tl-stk-020-saved-gifs-the-users-gifs): the user's GIFs under `dev.hloth.telement.saved_gifs`, at most 400, as unencrypted copies on the homeserver.

Messages:

- [TL-DAT-007](data-protocol.md#tl-dat-007-sticker-message-content-msticker): a sticker is a spec `m.sticker` with its reply, thread and mentions and, from a pack anyone may join, MSC4459's pack reference.
- [TL-DAT-008](data-protocol.md#tl-dat-008-animated-flags-msc4230): stickers and GIFs say whether they move under both `is_animated` and `org.matrix.msc4230.is_animated`.
- [TL-DAT-009](data-protocol.md#tl-dat-009-round-video-message-format-msc4546): a video message is an `m.video` with `org.interferolog.circle: true`; read `m.circle` too.
- [TL-MED-014](media.md#tl-med-014-video-message-encoding): its file is a flat 512 × 512 MP4, H.264 Constrained Baseline and AAC, holding only the circle.
- [TL-MED-017](media.md#tl-med-017-sending-a-video-message): it is sent once its video and thumbnail are both uploaded, with Desktop's echo, cancel and resend rules.
- [TL-DAT-010](data-protocol.md#tl-dat-010-voice-messages-keep-elements-format): voice messages are exactly Element's content: `audio/ogg` with the MSC1767 and MSC3245 fields and a 0 to 1024 waveform.
- [TL-TML-030](timeline.md#tl-tml-030-editing-messages) (P0 part): edits use Element's `m.replace` format.
- [TL-TML-034](timeline.md#tl-tml-034-reply-quotes-in-messages) (P0 part): replies use `m.in_reply_to` with the quoted sender in `m.mentions`, send no fallback and strip incoming ones.
- [TL-TML-036](timeline.md#tl-tml-036-removed-messages): redactions are applied when received and sent as Element sends them.
- [TL-ROM-021](rooms-spaces-calls.md#tl-rom-021-polls): polls use MSC3381's unstable event types and content keys as matrix-js-sdk writes them.
- [TL-TML-037](timeline.md#tl-tml-037-polls-in-bubbles) (P0 part): the same poll event types, drawn in bubbles.
- [TL-ROM-022](rooms-spaces-calls.md#tl-rom-022-location-and-live-location): static and live location use `m.location` and the MSC3488 and MSC3672 events, reading the stable names too.

Index:

- [TL-DAT-016](data-protocol.md#tl-dat-016-telement-wire-keys-index): every wire name Telement uses beyond upstream, as a checklist for each port.

## Milestones

Both ports follow the same order, so the two stay comparable. P2 entries wait for the last milestone unless they come free with a P1 entry.

1. **Fork, identity and privacy.** The app signs in as Telement beside Element X and reports to nobody: TL-FND-002, TL-FND-004, TL-FND-005, TL-FND-008, TL-FND-009, TL-FND-010 (its push gateway comes in milestone 2), TL-FND-011 (the map key; the GIPHY key comes in milestone 5), TL-FND-012, TL-FND-013, TL-FND-015, TL-FND-016, TL-FND-017, TL-FND-018 (its Favourites chip and jump-to-unread parts go with milestones 3 and 4), TL-SEC-001, TL-SEC-002, TL-NTF-015 (the OAuth scheme), TL-DAT-014, TL-DAT-015, TL-DAT-018, TL-DAT-019.
2. **Interop and push.** Everything the port reads and writes matches Desktop, and notifications arrive in the background, so the port is usable daily on a real account:
    - shared settings and upstream data: TL-DAT-013, TL-DAT-016, TL-DAT-017, TL-MED-009, TL-NTF-014 (push rule writes);
    - reading packs and stickers: TL-LST-023, TL-STK-003, TL-DAT-001, TL-DAT-002, TL-DAT-006, TL-DAT-007, TL-DAT-008, TL-STK-013 (showing WebM);
    - messages: TL-DAT-009 and TL-DAT-010 (reading), TL-TML-030, TL-TML-034, TL-TML-036, TL-TML-037 and TL-ROM-021 (formats), TL-ROM-022, TL-SEC-011 (if statuses show);
    - push and notifications: TL-NTF-016 with the gateway, TL-NTF-001, TL-NTF-002.
3. **Telement's look and the chat list.** Tokens, type and controls first, as every later screen uses them: TL-FND-003, TL-FND-019, TL-FND-020, TL-FND-021, TL-FND-022, TL-FND-024, TL-FND-026, TL-FND-027, TL-FND-029, TL-FND-030, TL-FND-032, TL-FND-035, TL-FND-036, TL-FND-037, TL-FND-039, TL-FND-040, TL-FND-042, TL-FND-043, TL-FND-044, TL-FND-045, TL-FND-047, TL-FND-053, TL-FND-055, TL-FND-056, TL-SET-016, TL-SEC-003; then the chat list: TL-LST-001, TL-LST-002, TL-LST-004, TL-LST-006, TL-LST-008, TL-LST-009, TL-LST-010, TL-LST-011, TL-LST-012, TL-LST-013, TL-LST-014, TL-LST-015, TL-LST-018, TL-LST-019, TL-LST-020, TL-LST-022, TL-LST-024, TL-LST-025, and the space bar's phone form, TL-ROM-008.
4. **The chat.** Bubbles, the composer and the room header, where most time is spent: TL-TML-001, TL-TML-002, TL-TML-003, TL-TML-004, TL-TML-005, TL-TML-006, TL-TML-007, TL-TML-008, TL-TML-009, TL-TML-011, TL-TML-013, TL-TML-014, TL-TML-019, TL-TML-020, swipe to reply (TL-TML-022's counterpart), TL-TML-023, TL-TML-024, TL-TML-025, TL-TML-026, TL-TML-028, TL-TML-031, TL-TML-032, TL-TML-034 (the look), TL-TML-035, TL-TML-037, TL-CMP-001, TL-CMP-002, TL-CMP-003, TL-CMP-004, TL-CMP-016, TL-ROM-005, TL-ROM-006, TL-ROM-007, TL-MED-001, TL-MED-008, TL-MED-010, TL-SET-015.
5. **Stickers and GIFs.** The drawer, packs and GIFs, writing packs by milestone 2's rules: TL-CMP-007, TL-CMP-008, TL-CMP-014, TL-STK-002, TL-STK-004, TL-STK-005, TL-STK-007, TL-STK-008, TL-STK-009, TL-STK-011, TL-STK-012, TL-STK-013 (adding WebM), TL-STK-015, TL-STK-016, TL-STK-017, TL-STK-018, TL-STK-019, TL-STK-020, TL-STK-021, TL-DAT-003, TL-DAT-004, TL-DAT-005, TL-DAT-011, TL-SET-017, TL-TGM-006, TL-TGM-007, TL-TGM-009 (keeping `origin`).
6. **Voice, video messages and media.** The record button and round videos, the players and the viewers: TL-CMP-010, TL-CMP-011, TL-CMP-012, TL-CMP-013, TL-MED-002, TL-MED-003, TL-MED-006, TL-MED-011, TL-MED-013, TL-MED-014, TL-MED-015, TL-MED-016, TL-MED-017, TL-MED-018, TL-MED-019, TL-MED-020, TL-MED-022, TL-MED-023.
7. **Rooms, settings and security.** The rest of P1, which completes parity: TL-FND-001 (the parity check itself), TL-ROM-001, TL-ROM-003, TL-ROM-004, TL-ROM-014, TL-ROM-018, TL-ROM-019, TL-ROM-020, TL-SET-001, TL-SET-003, TL-SET-004, TL-SET-005, TL-SET-009, TL-SET-011, TL-SET-012, TL-SET-013, TL-SET-021, TL-SET-023, TL-SET-026, TL-DAT-012, TL-SEC-004, TL-SEC-005, TL-SEC-006, TL-SEC-007, TL-SEC-008, TL-SEC-009, TL-SEC-013, TL-SEC-014, TL-NTF-014 (sounds).
8. **P2 and the rest.** Every P2 entry and the P2 counterparts of Desktop-only entries (TL-FND-050, TL-SEC-012), in any order, and the Telegram account import (TL-TGM-001 to TL-TGM-005, TL-TGM-008, TL-TGM-010) only if the owner wants it on phones (open question 11).

Strings that tell Desktop users to right-click (TL-ROM-004, TL-ROM-007 and others) need touch wording under new `telement|…` keys; add them as the screens come.

## Platform conventions

Each port mirrors its own platform's Telegram app (Telegram for iOS on iOS, Telegram for Android on Android) unless the owner decides otherwise. Telement's design values stay the same everywhere (the accent, color roles, radii, spacing, type scale, wording); interaction patterns come from the platform's Telegram app. Where Telegram for macOS and Telegram's phone apps differ, the phone app wins on phones, and the entry says so under "On phones". Element's own patterns fill the gaps where Telegram has nothing to copy, such as verification and key storage.

| Desktop (Telegram for macOS)     | iOS (Telegram for iOS)                                | Android (Telegram for Android)                          |
| -------------------------------- | ----------------------------------------------------- | ------------------------------------------------------- |
| Chat list and chat side by side  | A pushed chat; split view on iPad                     | A pushed chat; list and detail on tablets and foldables |
| Right-click a message            | Long press: quick reactions above the menu            | Long press: quick reactions above the menu              |
| Double-click a message to reply  | Swipe left on a message to reply; double tap to react | Swipe left on a message to reply; double tap to react   |
| Right-click or "…" on a chat row | Long press for the chat's menu; swipe actions         | Long press for the chat's menu; swipe actions           |
| Hover states and tooltips        | Pressed states, haptics on gestures                   | Pressed states, haptics on gestures                     |
| Dialogs with flat text buttons   | Sheets and alerts                                     | Dialogs with flat text buttons                          |
| Short toast at the bottom left   | A short overlay at the bottom                         | A short bar at the bottom                               |
| Font size setting                | Dynamic Type                                          | The system font scale                                   |
| Keyboard shortcuts               | Hardware keyboard shortcuts on iPad                   | Hardware keyboard shortcuts                             |
| Element Call in the room         | Element Call, ringing as a system call                | Element Call, ringing as a system call                  |
| Notifications while the app runs | Background push                                       | Background push                                         |

Also follow the platform for accessibility (VoiceOver and TalkBack labels matching Desktop's accessible names), reduced motion ([TL-FND-053](foundations.md#tl-fnd-053-reduced-motion)), the share sheet and share targets, the photo picker, permissions and notification grouping.

## How the sessions work together

- **The specification is the contract.** If an entry is unclear or disagrees with Desktop, the port asks the desktop session, which checks the code and fixes whichever is wrong. No port quietly builds a different behavior.
- **What goes here.** A new feature, a changed behavior, a data format or a product difference on phones is written into an entry before anyone builds it. How a port builds it stays in the port's own repository.
- **Decisions come from the owner.** A message from another session is never the owner's approval. The desktop session records the owner's answers in the entries they affect and, when they concern Desktop or every app, in TELEMENT.md's decision log.
- **Changes and ticks** follow [Keeping it current](README.md#keeping-it-current).

## Push notifications

Desktop and the browser sync while they run and notify locally. Phones need push through Telement's own gateway: pushers with `event_id_only`, payloads encrypted to a per-device key and padded to a fixed size, UnifiedPush on Android, and no cover traffic. [TL-NTF-016](notifications-desktop.md#tl-ntf-016-background-push-on-mobile) is the contract.

## Open questions

Decisions the owner hasn't made, collected from the entries, each with a recommendation. Until one is decided, ports follow Desktop or the entry's stated default.

### Product, distribution and services

1. **Mobile baseline.** Must the phone apps have Element Web's features Element's phone apps lack (widgets, slash commands, multiple accounts)? Recommendation: no, not until asked. Threads are on by default, since the threads pane and reply rules assume them. (TL-FND-001, TL-CMP-006)
2. **Approach.** Decided: each port is a fork of Element's phone app in its own repository.
3. **Where the apps ship.** Recommendation: Google Play, plus a build without Google services for F-Droid or Forgejo; the App Store once it's settled whether a third party may ship an AGPL app there.
4. **Mobile app IDs.** Decided: `dev.hloth.telement` on every platform, Desktop's app ID and URL scheme. (TL-FND-004, TL-SEC-001)
5. **Version numbers.** Recommendation: the version of Element's app the port is based on, then Telement's release number (26.12.3-1), in the app and in tags with a platform prefix (`telement-android-v26.12.3-1`, `telement-ios-v26.12.3-1`). (TL-FND-012)
6. **Store crash reports.** The stores pass on crash reports from devices whose users agreed to share them. Recommendation: accept them, since Telement adds no code, and say so in the privacy text. (TL-FND-016)
7. **Store signing keys.** Recommendation: kept offline like the minisign key, never in CI. (TL-FND-014, TL-NTF-007)
8. **Push design and gateway.** Confirm the design in [Push notifications](#push-notifications) and where the gateway runs. Recommendation: as written there. (TL-NTF-016, TL-DAT-018)
9. **Links to the apps.** Should `telement.hloth.dev` serve `apple-app-site-association` and `assetlinks.json`, so links on it, and the mobile guide's sign-in button, open the app? Recommendation: yes; sign-in doesn't need it, as it returns through the app's own scheme. Fix the site root's 404 first, as the consent page links to it. (TL-FND-007, TL-NTF-015, TL-SEC-001)
10. **iOS icon variants.** Recommendation: the dark icon keeps the blue gradient; the tinted icon is the "T" alone. (TL-FND-008)
11. **Telegram account import on phones.** Recommendation: not in the first releases; imports made on Desktop already reach the phones through sync. Revisit later, with its own questions: one Telegram API ID for every app, gifski and libimagequant licenses in an App Store build, and a session kept only in memory. (TL-TGM-001, TL-TGM-010)

### Look and platform

12. **Font.** Telegram uses the system font (SF Pro, Roboto); Desktop uses Inter. Recommendation: the system font on phones, which follows Dynamic Type and the system font scale. (TL-FND-027)
13. **Menus.** Recommendation: native menus on both platforms, accepting the leading check and the system's look on iOS; Android's menu takes the trailing check. (TL-FND-035, TL-FND-025)
14. **Emoji artwork on Android.** Recommendation: the system's Noto Color Emoji ; bundling Twemoji would match Desktop but costs app size, and iOS uses Apple's emoji anyway. (TL-FND-055)
15. **Fields and search.** Recommendation: on iOS, grouped rows with labels as in Telegram for iOS; on Android, Desktop's field. Both put the search pill at the top of the chat list. (TL-FND-039, TL-FND-040)
16. **Presence dot.** Recommendation: show the online-only dot when the server delivers presence; don't poll for it. (TL-FND-045)

### Chat list and spaces

17. **Spaces on phones.** Recommendation: a strip of space tabs over the chat list, as Telegram shows folders, with "All chats" first and the selected tab in the selection color. (TL-LST-024, TL-ROM-008)
18. **Filters.** Recommendation: keep the filter chips under the space tabs; Telegram's folder tabs don't fit fixed filters. (TL-LST-002)
19. **Rows.** Recommendation: a full-width pressed highlight on phones and the selection plate only for the open chat on tablets; keep the 72 and 48 sizes, then compare with Telegram on a device. (TL-LST-004, TL-LST-005)
20. **12 or 24 hours.** Recommendation: the account's `showTwelveHourTimestamps` when set, else the system's choice. (TL-LST-010)
21. **Long press and swipes on a chat.** Recommendation: long press opens the room menu on both platforms (on iOS with the chat's preview above it), without Android's selection mode, as Telement has no bulk actions. Swiping right offers Mark as read or unread and Pin, swiping left offers Mute, as in Telegram for iOS without Archive and Delete. (TL-LST-014)
22. **Toasts while the list is hidden.** Recommendation: incoming calls ring as system calls; other toasts show only at the top of the chat list. (TL-LST-016)
23. **Compose menu.** Recommendation: move the dial pad and Explore rooms into the compose menu on phones. (TL-LST-018)
24. **Encrypted search notice.** Recommendation: "Encrypted messages are found from the time this device started indexing them." (TL-LST-022)

### Composer and timeline

25. **Slash commands.** Recommendation: none on phones. (TL-CMP-006)
26. **Recording gestures.** Recommendation: the platform's touch slop instead of Desktop's 4px, and haptics on start, lock and cancel, as in Telegram's apps. (TL-CMP-011)
27. **Sender names.** Above the bubble (Desktop) or inside it (Telegram's mobile apps)? Recommendation: above, as on Desktop, until the owner moves it inside on every platform at once. (TL-TML-002)
28. **Bubble width on phones.** Recommendation: compare with Telegram on a 360dp Android phone and a 390pt iPhone and use Telegram's phone measure on phones; tablets keep Desktop's rule. (TL-TML-003)
29. **Voice waveform.** Recommendation: fit the bars to the bubble's width on every platform, so the whole recording shows; Desktop clips it at 39 bars. (TL-TML-011)
30. **Typing.** Recommendation: on phones, show it in the header's subtitle as Telegram's mobile apps do, instead of the timeline row; tablets keep the row. (TL-TML-017)
31. **Selecting part of a message.** Recommendation: a "Select text" item in the message menu that opens the text where it can be selected. (TL-TML-019)
32. **Double tap.** Recommendation: double tap sends the first quick reaction. (TL-TML-020)
33. **Reading while the chat is open.** Desktop counts a message as read only after the user touches the mouse or keyboard. Recommendation: on phones, an open chat in the foreground counts as read, since it fills the screen. (TL-TML-026)
34. **Notification text.** Notifications still use Element's text for stickers and verification requests, while the chat list says "😺 Sticker" and "Verification request". Recommendation: use the chat list's wording in notifications too, built by one function, starting on Desktop. (TL-NTF-001)
35. **Upload a file shortcut.** Ctrl/Cmd+Shift+U does nothing, in Telement and in Element. Recommendation: fix it upstream, as Telement's rule says; ports don't list it until then. (TL-CMP-018)
36. **App badge color on Windows and the browser tab.** The overlay and favicon badges are still Element's red. Recommendation: keep red, like the system badges on macOS, iOS and Android, and record it. (TL-NTF-002)

### Media, stickers and GIFs

37. **Tapping a GIF with autoplay off.** Recommendation: the first tap plays it in place, the next opens the viewer. (TL-MED-010)
38. **Recording a video message on a phone.** Recommendation: start on the front camera, offer a flip button, and allow review of a locked recording, as Telegram's mobile apps do. (TL-MED-013)
39. **A playing video message when the app goes to the background.** Recommendation: pause it. (TL-MED-023)
40. **Stickers in reply quotes.** A quoted sticker follows "Autoplay GIFs" instead of the sticker looping modes. Recommendation: apply the sticker modes to quotes too, starting on Desktop. (TL-STK-010)
41. **Emoticon-only room packs.** Room settings › Stickers shows such a pack as "0 stickers", and its "Delete pack" deletes the emoticons for every client. Recommendation: leave packs without stickers out of that list, starting on Desktop. (TL-STK-021)
42. **Room emoticons in reactions.** Element's iOS app offers a room's custom emoticons in its reaction picker; Desktop doesn't. Recommendation: keep it on iOS and add it nowhere else for now. (TL-STK-021)
43. **Copied packs and Update.** A copy keeps its original's `imported_from`, so re-importing that Telegram set may offer to update the copy. Recommendation: drop `imported_from` from copies, starting on Desktop. (TL-DAT-003)

### Rooms

44. **Room header on phones.** Recommendation: the title and avatar open Room info; the bar shows the call button and an overflow menu with Search, Threads and People. (TL-ROM-005)
45. **New group order.** Telegram asks for members first. Recommendation: keep Element's order (name, topic, privacy, then invites). (TL-ROM-020)
