# Timeline and messages

The room and thread timelines: messages and what sits in and around them, the message menu, the jump buttons, the read marker, in-room search and the chat wallpaper. The look and pointer gestures follow Telegram for macOS (Day and Night themes, "Bubbles" chat view); touch gestures follow Telegram for iOS and Android. Sizes are CSS pixels at the default 15px font size: use them 1:1 as dp or pt, and let text and the sizes set with it grow with the user's text size.

### TL-TML-001 Bubble layout is the default

**What:** Messages show as Telegram-style bubbles by default. Element's modern ("group") and IRC layouts stay selectable on Desktop.

**Behavior:**

- The three layout cards in Settings preview the user's own name and photo from the first render.
- Only the bubble layout has the chat wallpaper, reactions inside the bubble, reactors' avatars on chips, read checks and "Seen by", the pin before the time, and no add-reaction button.
- The modern and IRC layouts keep Element's read receipt avatars, "Pinned message" badge among the reactions, outlined reaction chips and add-reaction button, and share everything else here that isn't bubble geometry.
- "Show compact text and messages" works only in the modern layout. In the others its switch is disabled and its hint shows, "Modern layout must be selected to use this feature.", in secondary text (5.2:1 on the light settings card, 5.7:1 on the dark one; TL-SET-013).
- The timeline, status area and composer are at most 1200px wide, centered in the room (upstream).

**Data and interop:** None. `layout` is stored on the device (`mx_local_settings`) and never syncs.

**Settings:** `layout` (device; `group` | `bubble` | `irc`; default `bubble`, upstream `group`, shown as "Modern"), in Settings > Appearance > Message layout. `useCompactLayout` (device, default `false`), under the layout cards.

**Desktop reference:**

- Code: [Settings.tsx](../apps/web/src/settings/Settings.tsx) (`layout`), [LayoutSwitcher.tsx](../apps/web/src/components/views/settings/LayoutSwitcher.tsx)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) (Defaults); [Colors, type and components](../TELEMENT.md#colors-type-and-components) (the compact layout's switch)
- Tests: [LayoutSwitcher.test.tsx](../apps/web/src/components/views/settings/LayoutSwitcher.test.tsx)

**On phones:**

- Bubbles are the only layout, as in Telegram's phone apps. Ignore `layout`.

**Priority:** P1 for bubbles; the modern and IRC layouts are Desktop-only.

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-002 Bubble runs, tails, avatars and sender names

**What:** Consecutive messages from one person form a run. Its last bubble ends in Telegram's tail, with the sender's avatar beside it.

**Behavior:**

- A message joins the previous message's run (Element's rules) when all of these hold:
    - same sender, with the same display name and avatar, at most 5 minutes later;
    - no separator (date or late event) between them;
    - both removed, or neither;
    - the same event type (so two polls in a row join), or each either `m.room.message` or `m.sticker`;
    - no thread summary on either, in the main timeline;
    - the previous event isn't one shown only by "Show hidden events".
- An informational row or someone else's message ends a run. The thread list never groups.
- Bubbles of a run are 2px apart; runs are 12px apart (6px above a run's first bubble, 6px under its last).
- Corners are 12px. On the sender's side (the start for other people, the end for the user's own) the corners where two bubbles of a run meet are 4px, and the last bubble's bottom corner is square and runs into the tail. A message alone in its run has three 12px corners and the tail.
- The tail is 6px wide and 16px tall, the path `M6 0C6 7.5 4.5 12.5.9 14.9a.6.6 0 0 0 .3 1.1H6Z` in a `0 0 6 16` box. It sits outside the bubble on the sender's side, bottoms level, in the bubble's fill, mirrored for the user's own messages and in right-to-left text. Messages without a fill (a picture without a caption, a sticker, emoji alone, an emote) have no tail. The tail doesn't take clicks.
- Other people's 32px avatar sits outside the last bubble of their run only, 8px before its start, bottoms level. Beside text without a bubble (an emote, the text of a failed map) the avatar is centered on the last line instead. Clicking it opens the user's info. The user's own have none.
- The sender's name heads the first bubble of other people's runs, as in Telegram's phone apps: a line of its own above the text, any reply quote and a captioned picture, 15px semibold in Element's username color, level with the text. It widens the bubble up to its widest, then ends in an ellipsis; over a captioned picture or video it ends at the media's width. It is 2px above what comes under it. A message without a bubble (a picture without a caption, a sticker, emoji alone) keeps it above. It is a button, with the pointer cursor, only where clicking it does something.
- The timeline's content, in threads too, is inset 12px on both sides. Other people's avatars start on that inset and their bubbles 40px further in; the user's own tails end on it.
- Hovering a message draws no band (upstream: gray).

**Data and interop:** None.

**Settings:** None.

**Desktop reference:**

- Code: [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css) (geometry, tail, avatar slot), [\_EventBubbleTile.pcss](../apps/web/res/css/views/rooms/_EventBubbleTile.pcss), [EventTileDerivedState.ts](../apps/web/src/viewmodels/room/timeline/event-tile/EventTileDerivedState.ts) (`getEventTileSenderProfileState`), [MessagePanel.tsx](../apps/web/src/components/structures/MessagePanel.tsx) (`shouldFormContinuation`, `lastInSection`)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing) > Bubble runs
- Tests: [TimelineShell.test.browser.ts](../apps/web/src/telement/TimelineShell.test.browser.ts), [Bubbles.test.browser.ts](../apps/web/src/telement/Bubbles.test.browser.ts), [EventTileDerivedState.test.ts](../apps/web/src/viewmodels/room/timeline/event-tile/EventTileDerivedState.test.ts), [MessagePanel.test.tsx](../apps/web/src/components/structures/MessagePanel.test.tsx)

**On phones:**

- The name goes inside the first bubble on every app, as on Desktop ([open question 27](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-003 Bubble size and line height

**What:** Bubbles use Telegram's measure and spacing, and always leave the avatar column free on the far side.

**Behavior:**

- Padding is 8px block and 12px inline, and text sits 1px further in (13px from the side).
- Text is at most 480px wide, and the bubble ends at least 52px (the avatar column and a 12px gutter) from the content's far edge, 64px from the timeline's side. The limit on a text bubble's text is `min(content width - 40px - 52px - 24px, 480px)` for other people and `min(content width - 6px - 52px - 24px, 480px)` for the user's own, whose tail takes the last 6px. Audio, voice and file bubbles: TL-TML-011.
- Bubble text and quotes are 15px on a 20px line (upstream 18px); code keeps its 22px line.

**Data and interop:** None.

**Settings:** None. The font size slider (Settings > Appearance) scales the text and the sizes set with it.

**Desktop reference:**

- Code: [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css) (`--event-tile-bubble-*`), [\_EventBubbleTile.pcss](../apps/web/res/css/views/rooms/_EventBubbleTile.pcss)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing) > Bubble size and contents
- Tests: [TimelineShell.test.browser.ts](../apps/web/src/telement/TimelineShell.test.browser.ts), [Bubbles.test.browser.ts](../apps/web/src/telement/Bubbles.test.browser.ts)

**On phones:**

- On a 390pt screen a text bubble's text gets about 250pt. Telegram's phone bubbles are wider: phones use Telegram's phone measure, measured on a device; tablets keep Desktop's rule ([open question 28](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-004 The user's own bubbles in the accent

**What:** The user's own bubbles are filled as in Telegram's Day and Night themes, with their contents drawn for that fill.

**Behavior:**

- Fills: light `#2481cc` (accent 900), dark `#3d6a97`, light high contrast `#05538a` (accent 1000), dark high contrast `#2b5784`. Other people's bubbles are Compound `gray-300` (`#f0f2f5` in light).
- Inside the user's own bubble:
    - text is white (`#ffffff`, 4.1:1 on `#2481cc`, accepted as in Telegram); times and other secondary text are 80% white, `rgb(239 250 255 / 80%)` (3.06:1), or opaque `#effaff` in high contrast;
    - links are white and underlined; code is white without syntax colors; a quote's line is white and its text secondary white; table rows have no stripes and 35% white lines and rules;
    - a reply quote's sender, line and text are white;
    - a mention of the user is a white pill with the bubble's blue text, not red;
    - accent fills (the user's own reaction chip, radio dots, checks) turn white with the bubble's color on them; translucent fills are `rgb(255 255 255 / 12%)` (dark 10%, high contrast 8%), hovered or pressed 20% (16%, 14%);
    - the play button is a white circle with a blue glyph; file icons are translucent white with a white glyph;
    - on a translucent fill (a code block's language, line numbers and buttons, a link preview's description) secondary text is fully white, as 80% white drops under 3:1 there;
    - the edit composer's field takes the translucent fill, and its disabled Save label the secondary white;
    - selected text is highlighted in `#6da8d6` (dark `#355a80`, light high contrast accent 1300, dark high contrast `#1e4266`).
- The keyboard toolbar, the edit composer's autocomplete and formatting bar, and messages without a bubble (large emoji, a picture without a caption, an emote, a map) keep the page's colors.
- A picture's or video poster's focus ring keeps the page's color, with a 1px white line inside it.
- A failed message's mark stays red: a red disc with a white "!", ringed in white (TL-TML-009). The red is the page's (`icon-critical-primary`), and `red-700` (`#c81e28`) in dark high contrast, whose own light red leaves the "!" at 2.1:1 (`--tl-color-icon-failed-bubble-own`).
- While its menu is open, and as a jump's highlight (TL-TML-023), an own bubble takes the highlighted fill: light `#4b7bad`, dark `#5079a1`, light high contrast accent 1100, dark high contrast `#33608c`. Under the keyboard's selection band it keeps its plain fill.

**Data and interop:** None.

**Settings:** None. The fill follows the theme (Settings > Appearance).

**Desktop reference:**

- Code: [tokens.css](../packages/shared-components/src/telement/tokens.css) (`--tl-color-bg-bubble-own*`, `--tl-color-on-bubble-own*`, `--tl-color-separator-bubble-own`), [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css) ("Own-event modifiers")
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing) > Your own bubbles; [Colors, type and components](../TELEMENT.md#colors-type-and-components) > Accent
- Tests: [OwnBubbles.test.browser.ts](../apps/web/src/telement/OwnBubbles.test.browser.ts), [MessageAccents.test.browser.ts](../apps/web/src/telement/MessageAccents.test.browser.ts), [AppAccents.test.browser.ts](../apps/web/src/telement/AppAccents.test.browser.ts)

**On phones:**

- The high contrast fills follow the system's contrast setting.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-005 Timestamps always shown

**What:** Every message shows its time without hovering.

**Behavior:**

- The time is in the bubble's bottom end corner (TL-TML-006), on a badge over media without a caption (TL-TML-011), or at the end of the last line in the modern layout.
- The file name and size banner over a hovered picture is removed.
- Times are 24-hour (`14:05`) by default, or 12-hour with "Show timestamps in 12 hour format". Hovering one shows the full date. Clicking it jumps to the message and highlights it; right-clicking it opens the message menu with its permalink as "Copy link" (upstream).
- Times are as wide as "00:00", or "12:00 PM" on the 12-hour clock (30px or 50px at the default size), so they line up.

**Data and interop:** None.

**Settings:** Removed `alwaysShowTimestamps` ("Always show message timestamps"); a stored value is ignored. `showTwelveHourTimestamps` (account, default `false`) stays in Settings > Preferences.

**Desktop reference:**

- Code: [EventTileDerivedState.ts](../apps/web/src/viewmodels/room/timeline/event-tile/EventTileDerivedState.ts) (`getShouldShowTimestamp`), [TimelinePanel.tsx](../apps/web/src/components/structures/TimelinePanel.tsx)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) > Timestamps; [upstream merge log](../TELEMENT.md#upstream-merge-log) `v1.12.34`
- Tests: [EventTileDerivedState.test.ts](../apps/web/src/viewmodels/room/timeline/event-tile/EventTileDerivedState.test.ts), [EventTile.test.tsx](../apps/web/src/components/views/rooms/EventTile.test.tsx)

**On phones:**

- Follow the system's 12 or 24-hour clock only while the account hasn't set `showTwelveHourTimestamps`.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-006 Time, checks and pin inside the bubble

**What:** A bubble's time sits in its bottom end corner, level with the last line, with the status after it and the pin before it.

**Behavior:**

- The time is 11px regular secondary text at the bottom of a box one line tall (20px), 8px from the bubble's bottom and 12px from its end.
- Order: the pin (12px box), 4px, the time, 2px, the status (16px box). The pin and status are centered on the middle of the time's digits and take its color.
- Text keeps room for the time only at the end of its last line: the width of the time, pin and status plus 8px. When the last line is too long, the time gets a line of its own. Right-to-left and "(edited)" text keep the room on the same side.
- Text that ends in a code block needs no room: the time sits in the block's bottom margin.
- In other bubbles the time goes:
    - caption: as in text;
    - poll: on the vote summary line (TL-TML-037);
    - file card: at the end of the size line;
    - link previews at the end: a row under the last card (TL-TML-035), or beside their "Show N other previews" button;
    - reactions in the bubble: at the end of their last row, centered on it, or a row of its own under them when it doesn't fit (TL-TML-013);
    - anything else: a column on the bubble's end side.
- Text without a bubble (an emote, the text of a failed map) has its time centered on its last line.
- The time is hidden, and takes no room, while the message is edited in place.
- In the Tab order the time comes after the message's links and reactions.

**Data and interop:** None.

**Settings:** None.

**Desktop reference:**

- Code: [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css) (`.slotTimestamp`, `.hasStatusSlot`, `.hasPinSlot`), [EventTile.tsx](../apps/web/src/components/views/rooms/EventTile.tsx)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) > Timestamps
- Tests: [TimelineShell.test.browser.ts](../apps/web/src/telement/TimelineShell.test.browser.ts), [Bubbles.test.browser.ts](../apps/web/src/telement/Bubbles.test.browser.ts)

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-007 Status checks on the user's own messages

**What:** The user's own messages show a clock while sending, one check once sent, two once someone else has read them, and a red mark when they failed.

**Behavior:**

- Only in bubbles, in the room and thread timelines. Never on state events, removed messages or cancelled sends, or in lists such as search results, the thread list, notifications and pins.
- States with their accessible labels, in a 16px box in the time's color:
    - `sending`, "Sending": Compound's clock, 12px, while the message, its edit or its removal is queued, encrypting or sending;
    - `sent`, "Sent": one check, once the server has the message and nobody else has read it;
    - `read`, "Read": Telement's double check, once anyone else has read the message;
    - `failed`, "Failed to send": Compound's error mark, 12px, in the critical red (white "!" and white ring in the user's own bubbles), when the message, its edit or its removal failed. It is a button (TL-TML-009).
- A message is read when someone else's read receipt is on it or on any later message, shown or not.
- With "Show read receipts sent by other users" off, the checks stop at one and the menu has no "Seen by".
- The chat list's checks use the same rule (TL-LST-009).

**Data and interop:** Reads `m.receipt` events: other users' `m.read` receipts, threaded ones (`thread_id`) in threads. Private `m.read.private` receipts are never visible, so those readers don't count. Nothing new is sent. Strings `telement|message_status|*`.

**Settings:** `showReadReceipts` (account, default `true`), "Show read receipts sent by other users" in Settings > Preferences > Timeline.

**Desktop reference:**

- Code: [messageStatus.ts](../apps/web/src/telement/timeline/messageStatus.ts), [seenBy.ts](../apps/web/src/telement/timeline/seenBy.ts), [MessagePanel.tsx](../apps/web/src/components/structures/MessagePanel.tsx) (`getReadReceiptsAfter`), [MessageStatusView.tsx](../packages/shared-components/src/telement/room/timeline/MessageStatusView/MessageStatusView.tsx)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing) > Bubble status
- Tests: [messageStatus.test.ts](../apps/web/src/telement/timeline/messageStatus.test.ts), [seenBy.test.ts](../apps/web/src/telement/timeline/seenBy.test.ts), [MessagePanel.test.tsx](../apps/web/src/components/structures/MessagePanel.test.tsx), [TimelineShell.test.browser.ts](../apps/web/src/telement/TimelineShell.test.browser.ts)

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-008 Seen by (who read the user's message)

**What:** The menu of the user's own message starts with "Seen by N", which lists every reader and when they read it.

**Behavior:**

- Shown when the message's status is `read` (TL-TML-007), as the menu's first group under the quick reactions, and first in the menu the keyboard toolbar's Options button opens.
- The item reads "Seen by 1 person" or "Seen by N people", with the double check icon, and ends with a pile of the 3 latest readers' 20px avatars, 8px after the label, on the menu's 16px content edge.
- Hovering it, clicking it, Right arrow, Enter or Space open a submenu on whichever side has room. Left arrow, Escape or pointing at another item close it. The item keeps its hover fill meanwhile.
- The submenu lists every reader, counted as in TL-TML-007, most recent first, in 32px rows: 20px avatar, name and, at the row's end, when they read it, in Element's date format with the 12 or 24-hour setting. It is at most 320px wide and `min(420px, 60vh)` tall.
- Choosing a reader opens their user info in the right panel and closes the menus.
- The modern and IRC layouts keep Element's read receipts popup, with the menus' corners and dense rows and the time at each row's end.

**Data and interop:** Each receipt's `ts` (`m.receipt`, `m.read`) is the time shown. Nothing is sent.

**Settings:** `showReadReceipts`, as in TL-TML-007.

**Desktop reference:**

- Code: [SeenByMenuItem.tsx](../apps/web/src/telement/message-context-menu/SeenByMenuItem.tsx), [getSeenBySubmenuPosition.ts](../apps/web/src/telement/message-context-menu/getSeenBySubmenuPosition.ts), [\_SeenByMenu.pcss](../apps/web/res/css/telement/_SeenByMenu.pcss), [MessageContextMenu.tsx](../apps/web/src/components/views/context_menus/MessageContextMenu.tsx)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing) > Bubble status
- Tests: [SeenByMenuItem.test.tsx](../apps/web/src/telement/message-context-menu/SeenByMenuItem.test.tsx), [SeenByMenu.test.browser.ts](../apps/web/src/telement/message-context-menu/SeenByMenu.test.browser.ts), [getSeenBySubmenuPosition.test.ts](../apps/web/src/telement/message-context-menu/getSeenBySubmenuPosition.test.ts), [ContextMenus.test.browser.ts](../apps/web/src/telement/ContextMenus.test.browser.ts)

**On phones:**

- "Seen by N" comes first in the long-press menu. Recommended: tapping it replaces the menu with the list of readers, or opens the list as a sheet.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-009 Failed message mark and menu

**What:** The red mark of a message that failed to send offers Resend and Delete.

**Behavior:**

- The mark (TL-TML-007's `failed` status) is a button without a frame, named "Failed to send". Keyboard focus draws a 2px ring 1px outside it.
- It opens a menu above the mark, aligned to its end: Resend (restart icon) and Delete (trash icon, red). When only an edit of the message failed, Delete is Cancel (cross icon, not red), as the message stays with its old text.
- Resend sends every part that failed again, in order: the message, its edit, its removal. A round video message whose files failed to upload uploads them again first.
- Delete and Cancel take every unsent part (queued, encrypting or failed) out of the queue: the removal, the edit, then the message. Nothing is redacted.
- Each of them leaves the focus in the composer the message was sent from, the room's or the thread's, as Element's "Delete all" and "Retry all" do.
- Element's bar under the timeline stays: "Some of your messages have not been sent" with "Delete all" and "Retry all".

**Data and interop:** Resends the same events. Upstream's local echo statuses stay: `queued`, `encrypting`, `sending`, `not_sent`, `cancelled`. Strings `telement|message_status|failed`, `telement|message_status|resend`; Delete is `action|delete`, Cancel `action|cancel`.

**Settings:** None.

**Desktop reference:**

- Code: [FailedMessageMark.tsx](../apps/web/src/telement/timeline/FailedMessageMark.tsx), [pendingEvents.ts](../apps/web/src/telement/timeline/pendingEvents.ts) (`resendFailed`, `cancelPending`), [FailedMessageMarkViewModel.ts](../apps/web/src/viewmodels/telement/timeline/FailedMessageMarkViewModel.ts), [FailedMessageMarkView.tsx](../packages/shared-components/src/telement/room/timeline/FailedMessageMarkView/FailedMessageMarkView.tsx)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) > Failed messages
- Tests: [pendingEvents.test.ts](../apps/web/src/telement/timeline/pendingEvents.test.ts), [FailedMessageMarkViewModel.test.ts](../apps/web/src/viewmodels/telement/timeline/FailedMessageMarkViewModel.test.ts), [FailedMessageMarkView.test.tsx](../packages/shared-components/src/telement/room/timeline/FailedMessageMarkView/FailedMessageMarkView.test.tsx)

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-010 Pinned message mark

**What:** A pinned message in bubbles shows Telegram's small tilted pin before its time.

**Behavior:**

- The pin is the chat list's solid pin glyph in a 12px box, in the time's color, 4px before the time, rotated 45 degrees toward the text after it (-45 in right-to-left text). Its accessible label is "Pinned message".
- It follows the room's pinned events live.
- "Pin" and "Unpin" are in the message menu for people allowed to change the pins. The pinned messages banner and card are TL-ROM-007.

**Data and interop:** `m.room.pinned_events` state (`{"pinned": ["$event_id", ...]}`), upstream. Pin and Unpin rewrite that list.

**Settings:** None.

**Desktop reference:**

- Code: [PinnedMarkView.tsx](../packages/shared-components/src/telement/room/timeline/PinnedMarkView/PinnedMarkView.tsx), [EventTileDerivedState.ts](../apps/web/src/viewmodels/room/timeline/event-tile/EventTileDerivedState.ts) (`showPinBeforeTimestamp`), [EventTile.tsx](../apps/web/src/components/views/rooms/EventTile.tsx) (`onRoomStateEvents`)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing) > Bubble status
- Tests: [PinnedMarkView.test.tsx](../packages/shared-components/src/telement/room/timeline/PinnedMarkView/PinnedMarkView.test.tsx), [TimelineShell.test.browser.ts](../apps/web/src/telement/TimelineShell.test.browser.ts), [EventTileDerivedState.test.ts](../apps/web/src/viewmodels/room/timeline/event-tile/EventTileDerivedState.test.ts)

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-011 Media, file and card bubbles

**What:** How pictures, videos, files, audio, maps and cards sit in bubbles.

**Behavior:**

- **Captioned picture or video:** one bubble. The media spans its top, clipped to the bubble's corners (4px where the run joins), or square under the sender's name, with the caption below, padded like text. The caption and reactions wrap within the media's width. Media narrower than 160px is centered in a bubble 160px wide. Under a reply quote the media is inset like the quote, with 4px corners.
- **Picture, video or sticker without a caption:** no bubble. The time is a badge over the media's bottom end corner, 8px in: a 20px tall pill with 2px 8px padding on `rgb(0 0 0 / 55%)`, 11px medium white text on a 16px line. A small picture grows to fit it. Location maps carry the badge too. The text shown when a map, or a picture, video, sticker or round video message without a caption, fails to load has the plain time after it.
- **File, audio and voice message:** a bubble with or without a caption. The card has no frame of its own, 8px from the bubble's start, top and bottom.
- **Audio and voice width** (`m.audio`, voice messages included): at most the same sender's widest text bubble, TL-TML-003's text limit plus 12px on each side. That includes 8px before the player and, after it, the time's column (8px, the time with its pin and checks, 12px), or 12px when a caption or reactions carry the time.
    - In a narrow timeline (a thread, or the room beside the right panel) the player shrinks to fit: an audio file's name ends in an ellipsis and its seek bar shortens, and a voice message's waveform draws fewer bars. The play button and the voice message's duration keep their size, the player never runs under the time, and the bubble never past the timeline's end.
    - In a wide room upstream's 243px player limit comes first.
- **File width:** as wide as the name needs, from Telegram's 268px minimum to the time's width plus 4px more than the audio and voice limit, where the name is cut short. The time ends the size line or the caption rather than taking a column; the end padding is 12px. A file's buttons are 36px.
- **Known gap:** someone else's file with a long name ends 34px past their text bubbles, and the user's own runs past the end of a timeline narrower than 317px (by 7px at 310px, 25px at 280px). The right limit is undecided; once set, file bubbles will fit the timeline as audio does.
- Link previews are TL-TML-035, polls TL-TML-037.
- Legacy 1:1 call cards are as wide as their content and always stacked, with the time in their bottom end corner.
- Cards and media round to 12px in bubbles and 8px in the modern and IRC layouts. Narrow media has a plain fill around it, a loading picture's box the bubble gray, and hidden media's placeholder the next gray up.

**Data and interop:** Upstream's `m.image`, `m.video`, `m.file`, `m.audio` and `m.location`, with captions as `body` plus `filename` (MSC2530). A voice message is an `m.audio` event with `org.matrix.msc3245.voice` (TL-DAT-010).

**Settings:** None here. "Image size" (Settings > Appearance) and media visibility are in the media area.

**Desktop reference:**

- Code: [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css), [MediaBody.module.css](../packages/shared-components/src/room/timeline/event-tile/body/MediaBody/MediaBody.module.css) (upstream's 243px player), [EventTile.tsx](../apps/web/src/components/views/rooms/EventTile.tsx) (`isProbablyMedia`)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing) > Cards and media, and Bubble size and contents; [Open questions](../TELEMENT.md#open-questions) (file bubbles in a narrow timeline); [upstream merge log](../TELEMENT.md#upstream-merge-log) `v1.12.34` (Element's captioned-media timestamp change, #35644, is skipped)
- Tests: [Bubbles.test.browser.ts](../apps/web/src/telement/Bubbles.test.browser.ts), [TimelineCards.test.browser.ts](../apps/web/src/telement/TimelineCards.test.browser.ts)

**On phones:**

- On a 390pt screen the audio and voice limit is 274pt for other people, which leaves the player about 216pt.
- A file bubble must end inside the screen: don't copy Desktop's overrun.
- The waveform's bars fit the bubble's width on every app, as on Desktop, so the whole recording shows ([open question 29](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-012 Emoji-only messages

**What:** A message of only emoji has no bubble: the emoji are large and stand on the timeline.

**Behavior:**

- Element's rule decides which messages count: the text (the sanitized `formatted_body` if there is one, else `body`), without whitespace and zero-width spaces (U+200B), is one or more emoji and nothing else. There is no limit on their number. A `formatted_body` containing `http:` or `https:` doesn't count, such as a pill of a user whose name is emoji.
- Emoji are 48px on a 57px line. They start and end where a bubble would, without the text's 1px inset, 2px from the bubbles of their run and 8px above their reactions, measured from the emoji rather than their line.
- The time is the dark badge of pictures (TL-TML-011) at the end of the last line, or of the reactions' row, centered on its 24px height.
- The user's own emoji and their reactions end at the row's end, with the time last.
- A quoted reply keeps the bubble around the emoji.

**Data and interop:** None.

**Settings:** `TextualBody.enableBigEmoji` (account, default `true`), "Enable big emoji in chat" in Settings > Preferences > Timeline.

**Desktop reference:**

- Code: [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css) ("A message of only emoji"), [HtmlUtils.tsx](../apps/web/src/HtmlUtils.tsx) (`bodyToNode`)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing) > Bubble size and contents
- Tests: [TimelineShell.test.browser.ts](../apps/web/src/telement/TimelineShell.test.browser.ts), [OwnBubbles.test.browser.ts](../apps/web/src/telement/OwnBubbles.test.browser.ts)

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-013 Reactions in bubbles

**What:** Reactions are Telegram's borderless pills inside the bubble, with the reactors' avatars in place of a small count.

**Behavior:**

- They sit at the bubble's bottom, 8px under the message, starting on its padding; the bubble is as wide as the wider of the two. The time ends their last row (TL-TML-006).
- Messages without a bubble keep them 8px underneath; under the user's own, they end where the message does.
- Chips are 24px pills without a border: an accent tint (`bg-badge-accent`) for other people's, the solid accent with white text for the user's own, edged in the accent's border color in dark high contrast, where the two fills are 1.8:1 apart. Hovered: accent 500 (own: accent hovered). Pressed: accent 600 (own: accent pressed). Counts are 13px medium tabular digits.
- While three or fewer people reacted with an emoji, up to three 16px avatars replace the count, in DMs too, each overlapping the next by 4px with a 1.5px gap cut around it.
- The tooltip names who reacted and the emoji ("reacted with"; upstream used the shortcode). A custom image reaction shows its shortcode.
- Clicking a chip adds or removes the user's reaction. To assistive technologies it is a toggle button, pressed while the user's reaction is on it. New ones come from the message menu (TL-TML-020), as bubbles have no add-reaction button. A message with more than nine different reactions shows the first eight and a "Show all" button (upstream).

**Data and interop:** `m.reaction` with `{"m.relates_to": {"rel_type": "m.annotation", "event_id": "$target", "key": "👍"}}`; removing one redacts the user's own reaction event. Custom image reactions use an `mxc://` key and render only with the lab `feature_render_reaction_images` (upstream). Avatars are 16px `crop` thumbnails of the reactors' room avatars.

**Settings:** None. `lowBandwidth` (upstream) turns the avatars into initials.

**Desktop reference:**

- Code: [ReactionsRowButton.module.css](../packages/shared-components/src/room/timeline/event-tile/reactions/ReactionsRowButton/ReactionsRowButton.module.css), [ReactionsRowButtonView.tsx](../packages/shared-components/src/room/timeline/event-tile/reactions/ReactionsRowButton/ReactionsRowButtonView.tsx), [ReactionsRowButtonViewModel.ts](../apps/web/src/viewmodels/room/timeline/event-tile/reactions/ReactionsRowButtonViewModel.ts), [ReactionsRowButtonTooltipViewModel.ts](../apps/web/src/viewmodels/room/timeline/event-tile/reactions/ReactionsRowButtonTooltipViewModel.ts), [ReactionsRowViewModel.ts](../apps/web/src/viewmodels/room/timeline/event-tile/reactions/ReactionsRowViewModel.ts)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing) > Timeline pieces
- Tests: [ReactionsRowButtonViewModel.test.ts](../apps/web/src/viewmodels/room/timeline/event-tile/reactions/ReactionsRowButtonViewModel.test.ts), [ReactionsRowButtonTooltipViewModel.test.ts](../apps/web/src/viewmodels/room/timeline/event-tile/reactions/ReactionsRowButtonTooltipViewModel.test.ts), [ReactionsRowShape.test.tsx](../packages/shared-components/src/room/timeline/event-tile/reactions/ReactionsRow/ReactionsRowShape.test.tsx)

**On phones:**

- Recommended: long-pressing a chip lists who reacted, in place of the tooltip.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-014 Date pills

**What:** Date and other timeline separators are Telegram's centered pills without lines.

**Behavior:**

- A pill is at least 24px tall in every layout, with 4px 8px padding, 12px corners (also when the label wraps), 13px medium primary text on the opaque `bg-badge-secondary`, and 8px above and below.
- Search results, the edit history, exports and the late event separator use the same pill.
- Labels are Element's: "Today", "Yesterday", the long weekday name for a day less than 6 × 24 hours ago, else the full date with short weekday, short month, day and year ("Thu, Nov 17, 2026"), in the user's language and time zone. Exports, and builds whose config turns relative dates off, always show the full date.
- With the lab `feature_jump_to_date` on, the whole pill opens its menu, with the chevron 4px from the pill's end and menu rows inset 4px.

**Data and interop:** Jump to date calls `/timestamp_to_event` (MSC3030, spec v1.6), upstream.

**Settings:** `UIFeature.timelineEnableRelativeDates` (config, upstream); labs `feature_jump_to_date` (upstream, default off).

**Desktop reference:**

- Code: [TimelineSeparator.module.css](../packages/shared-components/src/room/timeline/TimelineSeparator/TimelineSeparator.module.css), [DateSeparatorView.module.css](../packages/shared-components/src/room/timeline/DateSeparatorView/DateSeparatorView.module.css), [DateSeparatorViewModel.tsx](../apps/web/src/viewmodels/room/timeline/DateSeparatorViewModel.tsx) (`computeLabel`)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing) > Timeline pieces
- Tests: [TimelineSeparatorPill.test.tsx](../packages/shared-components/src/room/timeline/TimelineSeparator/TimelineSeparatorPill.test.tsx), [DateSeparatorPill.test.tsx](../packages/shared-components/src/room/timeline/DateSeparatorView/DateSeparatorPill.test.tsx), [DateSeparatorViewModel.test.ts](../apps/web/src/viewmodels/room/timeline/DateSeparatorViewModel.test.ts)

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-015 Floating date while scrolling

**What:** While the timeline scrolls, the date of the first message in view floats at its top.

**Behavior:**

- Main room timeline only. The pill (TL-TML-014) sits 8px under the room header or pinned message banner, centered on the content, above the messages and under the jump buttons.
- It shows while the timeline scrolls and hides 1 second after scrolling stops, fading over 200ms (at once with reduced motion).
- It doesn't show at the bottom of the timeline, where arriving messages scroll it, or while one of the timeline's own date pills is under it.
- It ignores clicks and is hidden from screen readers.

**Data and interop:** None.

**Settings:** None.

**Desktop reference:**

- Code: [TimelineFloatingDate.tsx](../apps/web/src/telement/room/TimelineFloatingDate.tsx), [FloatingDateScrollPosition.ts](../apps/web/src/telement/room/FloatingDateScrollPosition.ts), [measureTimelinePosition.ts](../apps/web/src/telement/room/measureTimelinePosition.ts), [FloatingDateViewModel.ts](../apps/web/src/viewmodels/telement/room/FloatingDateViewModel.ts), [FloatingDateView.tsx](../packages/shared-components/src/telement/room/timeline/FloatingDateView/FloatingDateView.tsx)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) > Floating date
- Tests: [FloatingDateViewModel.test.ts](../apps/web/src/viewmodels/telement/room/FloatingDateViewModel.test.ts), [TimelineFloatingDate.test.tsx](../apps/web/src/telement/room/TimelineFloatingDate.test.tsx), [measureTimelinePosition.test.browser.ts](../apps/web/src/telement/room/measureTimelinePosition.test.browser.ts), [FloatingDateView.test.tsx](../packages/shared-components/src/telement/room/timeline/FloatingDateView/FloatingDateView.test.tsx)

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-016 Informational rows

**What:** How membership changes and other informational rows are laid out.

**Behavior:**

- In every layout and at every font size the avatar, pictures and time are centered on the text's lines.
- In bubbles a row, the user's own events included, starts on the bubble column: a 14px avatar centered on the first line, the text, then the time 8px after it on its last line. Rows formatted by modules and undecryptable rows do the same. The text runs to the timeline's content edge. Rows have 2px above and below.
- A collapsed summary ("Alice and 3 others joined") has a text button, Expand or Collapse, where a row has its time. The next message keeps a 20px gap, also with the read marker between them.
- The encryption, room creation and verification cards are centered under the date pills.
- In the modern layout avatars and padlocks center on the first line, and a room avatar change's small avatar on the text line.
- The room's intro begins where a message's text does. Its warning card rounds like the cards in bubbles, and its "(edit)" is an "Edit" link with the period outside the encryption link.

**Data and interop:** None.

**Settings:** Upstream's `showJoinLeaves`, `showDisplaynameChanges`, `showAvatarChanges` (Settings > Preferences > Timeline), unchanged.

**Desktop reference:**

- Code: [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css) (`.stateInfo`, `.stateBubbleContainer`), [GenericEventListSummary.tsx](../apps/web/src/components/views/elements/GenericEventListSummary.tsx), [RoomAvatarEventView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/RoomAvatarEventView/RoomAvatarEventView.module.css), [\_NewRoomIntro.pcss](../apps/web/res/css/views/rooms/_NewRoomIntro.pcss)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing)
- Tests: [TimelineShell.test.browser.ts](../apps/web/src/telement/TimelineShell.test.browser.ts), [Bubbles.test.browser.ts](../apps/web/src/telement/Bubbles.test.browser.ts)

**On phones:**

- Telegram's phone apps center these rows as pills. Follow Desktop: pills only over a colored wallpaper (TL-TML-032).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-017 Typing notice

**What:** The typing notice under the last message is informational text beside small avatars, and gives its space back when it hides.

**Behavior:**

- 13px regular secondary text (upstream 15px semibold) centered on 24px avatars, which a 1px ring in the page's color sets apart where they overlap.
- The text starts where a message's text does. In bubbles the last avatar is centered on the column of the message avatars, with more stacked toward the start.
- When it hides, the last message moves back to just above the composer (Element kept the space).
- One-to-one chats keep Element's "Alice is typing…". English has no space before the ellipsis in any typing string.

**Data and interop:** Reads `m.typing` ephemeral events, upstream. Sending them follows "Send typing notifications".

**Settings:** Upstream's `showTypingNotifications` and `sendTypingNotifications` (account, both default `true`, in Settings > Preferences), unchanged.

**Desktop reference:**

- Code: [\_WhoIsTypingTile.pcss](../apps/web/res/css/views/rooms/_WhoIsTypingTile.pcss), [MessagePanel.tsx](../apps/web/src/components/structures/MessagePanel.tsx) (`onTypingShownOrHidden`), [overrides.en.json](../apps/web/src/telement/i18n/overrides.en.json) (`timeline|typing_indicator|*`)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing) > Typing notice; [Open questions](../TELEMENT.md#open-questions)
- Tests: [TimelineShell.test.browser.ts](../apps/web/src/telement/TimelineShell.test.browser.ts)

**On phones:**

- Telegram's phone apps show typing in the chat header instead, and so do Telement's on phones; tablets keep the row ([open question 30](porting-guide.md#open-questions)).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-018 Code blocks with a header line

**What:** A code block has Telegram's header line with its language and always-visible copy and expand buttons.

**Behavior:**

- The header is 28px tall with a 1px line under it: the language (13px secondary text, drawn as typed and, like the line numbers, a step darker, to stay 4.5:1 on the gray) at the start, then expand, then copy.
- Expand shows only when the collapsed height, 30% of the window's height, hides lines.
- The code scrolls sideways, and fades out over 24px on each side scrolled out of view.
- The block's fill is one translucent gray step over what is behind it, with no outline. Code has no contextual alternates. Line numbers, when shown, start at the block's padding.
- A reply's quote shows the code alone, without the header, clamped.
- Inline code is a chip in the block's fill, with a border, on a 24px line. A link on inline code or in a block takes the accent's step for gray.
- Blocks in the editor and the Markdown viewer match sent ones.

**Data and interop:** Reads the language from `formatted_body` (`<pre><code class="language-ts">`), as the Matrix spec recommends. Nothing new is sent.

**Settings:** Upstream's `expandCodeByDefault` (account, default `false`) and `showCodeLineNumbers` (account, default `true`), Settings > Preferences > Code blocks, unchanged.

**Desktop reference:**

- Code: [CodeBlock.tsx](../apps/web/src/components/views/messages/CodeBlock.tsx), [getCodeBlockLanguage.ts](../apps/web/src/telement/code-block/getCodeBlockLanguage.ts), [useCollapsible.ts](../apps/web/src/telement/code-block/useCollapsible.ts), [useScrollEdges.ts](../apps/web/src/telement/code-block/useScrollEdges.ts), [\_EventTile.pcss](../apps/web/res/css/views/rooms/_EventTile.pcss) (`.mx_EventTile_codeBlockHeader`)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing) > Code
- Tests: [CodeBlock.test.tsx](../apps/web/src/components/views/messages/CodeBlock.test.tsx), [getCodeBlockLanguage.test.ts](../apps/web/src/telement/code-block/getCodeBlockLanguage.test.ts), [useCollapsible.test.browser.tsx](../apps/web/src/telement/code-block/useCollapsible.test.browser.tsx), [useScrollEdges.test.browser.tsx](../apps/web/src/telement/code-block/useScrollEdges.test.browser.tsx)

**On phones:**

- The collapsed height is 30% of the screen's height.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-019 Message menu (right-click, long press on mobile)

**What:** Right-clicking a message opens its actions in a fixed order, with quick reactions above.

**Behavior:**

- Right-clicking anywhere on a message's row opens the menu, pictures and links included. Text fields keep the browser's menu, and a message being edited has none. The row takes focus, gets it back when the menu closes (after Cancel or Delete the composer gets it), and shows the selection band (TL-TML-023).
- Order, each group separated:
    1. the quick reactions capsule (TL-TML-020), in place of Element's "React" item;
    2. "Seen by N" (TL-TML-008);
    3. Retry, for a message, edit or removal that failed; then a red Delete for a message that failed to send, or Cancel for a message that waits to send and for an edit or removal that failed or waits;
    4. "Save GIF" or "Remove from GIFs" (GIFs), Copy (selected text) or "Copy text", Quote, "Copy image", "Save as…" (TL-MED-006), "Copy link" (the link under the pointer);
    5. Reply, "Reply in thread", Edit, Pin or Unpin;
    6. for stickers, "View pack" and "Add to favorites" or "Remove from favorites";
    7. "View in room", "Open in OpenStreetMap", "End poll", Forward, Share, Report, "Source URL", "View related event" (developer mode), "Show preview", Hide (shown media, TL-MED-009), "View source", "Resend N reaction(s)", "Expand quotes" or "Collapse quotes", "Collapse reply thread";
    8. Remove, in red.
- "Copy text" copies the whole message or caption: the plain `body`, of the latest edit, of an `m.text`, `m.notice` or `m.emote` message or a captioned file, without an old reply fallback's quoted text. Polls, locations, stickers, files without a caption and removed messages don't have it. With text selected the item is Element's Copy.
- "Copy image" copies the picture under the pointer as PNG (an animated picture's first frame), in full size for the message's own picture. Avatars, custom reactions, reply quotes, video posters, video sticker stills and browsers that can't copy PNG don't have it. When the picture can't be downloaded or copied, a short toast says "Couldn't copy the image".
- "Copy link" is never offered for media download paths (`/_matrix/media/`, `/_matrix/client/v1/media/`) or `blob:` addresses.
- In the room's timeline "Reply in thread" also shows on a removed message that has a thread.
- "Expand quotes" and "Collapse quotes" show only on a quote long enough to collapse (TL-TML-034).
- Changed icons: Share `share-ios`, End poll the poll-end icon, Report the outline error icon, Source URL the pop-out icon, Collapse reply thread the collapse icon.

**Data and interop:** Upstream's events for every action. Strings `telement|timeline|context_menu|*`, `telement|media|save_as`.

**Settings:** "View source" needs `developerMode` (Settings > Help & about, or `/devtools`); upstream always showed it.

**Desktop reference:**

- Code: [MessageContextMenu.tsx](../apps/web/src/components/views/context_menus/MessageContextMenu.tsx), [getMessageContextMenuTarget.ts](../apps/web/src/telement/message-context-menu/getMessageContextMenuTarget.ts), [getMessageText.ts](../apps/web/src/telement/message-context-menu/getMessageText.ts), [copyImageToClipboard.ts](../apps/web/src/telement/message-context-menu/copyImageToClipboard.ts), [GifMenuOption.tsx](../apps/web/src/telement/message-context-menu/GifMenuOption.tsx), [StickerMenuOptions.tsx](../apps/web/src/telement/message-context-menu/StickerMenuOptions.tsx), [EventTile.tsx](../apps/web/src/components/views/rooms/EventTile.tsx) (`showContextMenu`)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) > Message menu, Saving files; [Floating toolbar](../TELEMENT.md#floating-toolbar)
- Tests: [MessageContextMenu.test.tsx](../apps/web/src/components/views/context_menus/MessageContextMenu.test.tsx), [getMessageContextMenuTarget.test.ts](../apps/web/src/telement/message-context-menu/getMessageContextMenuTarget.test.ts), [getMessageText.test.ts](../apps/web/src/telement/message-context-menu/getMessageText.test.ts), [copyImageToClipboard.test.browser.ts](../apps/web/src/telement/message-context-menu/copyImageToClipboard.test.browser.ts)

**On phones:**

- Long press opens the menu, with a haptic tick. Telegram for iOS lifts the message over a blurred chat; Telegram for Android shows a popup.
- Part of a message's text is selected through a "Select text" item in the message menu, which opens the text where it can be selected ([open question 31](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-020 Quick reactions above the message menu

**What:** A capsule above the message menu holds six reactions and a chevron that opens the full picker.

**Behavior:**

- The six are the most used emoji from the emoji history, then Telegram's defaults, `👍️` (U+1F44D U+FE0F), `❤️` (U+2764 U+FE0F), `🔥` (U+1F525), `🥰` (U+1F970), `👏` (U+1F44F), `😁` (U+1F601), without duplicates: all in the emoji picker's form, and compared without U+FE0F (TL-DAT-017).
- The capsule is a pill 8px above the menu, which is at least as wide. Its 32px round buttons are inset 4px from every edge, with 20px emoji, which grow with the font size up to 24px. The capsule and menu cast one shadow together.
- The user's own reactions have the accent 300 fill (400 hovered) and a 1px ring in the accent inside the button, as in the emoji picker; one they may not remove is dimmed to 50%. The capsule follows reactions made from other sessions while open.
- Choosing an emoji adds the reaction and records it in the history, or redacts it when it is already the user's and they may redact it. The menu then closes and focus returns to the timeline's composer.
- The chevron ("React") opens the full reaction picker in the capsule's place, without Element's own quick reactions bar, and hides the menu meanwhile.
- Keys: Left and Right move along the capsule in reading order, Down goes to the menu's first item, Up does nothing.
- Emoji inserted in the composer and status emoji (TL-SEC-011) are recorded in the history too.

**Data and interop:**

- Reactions: `m.reaction` as in TL-TML-013.
- History: account data `m.recent_emoji`, `{"recent_emoji": [{"emoji": "👍️", "total": 12}, ...]}`, most recent first, at most 100 entries. Using an emoji moves it to the front and adds 1 to its `total`. The quick reactions take the highest totals, ties in recency order.
- The legacy `io.element.recent_emoji` (`[["👍", 12], ...]`) is read and merged, keeping the higher count. Never write it: Element Web and every Telement app write only `m.recent_emoji`.

**Settings:** None.

**Desktop reference:**

- Code: [getQuickReactions.ts](../apps/web/src/telement/message-context-menu/getQuickReactions.ts), [MessageQuickReactions.tsx](../apps/web/src/telement/message-context-menu/MessageQuickReactions.tsx), [\_MessageQuickReactions.pcss](../apps/web/res/css/telement/_MessageQuickReactions.pcss), [recent.ts](../apps/web/src/emojipicker/recent.ts), [AccountSettingsHandler.ts](../apps/web/src/settings/handlers/AccountSettingsHandler.ts)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) > Message menu
- Tests: [getQuickReactions.test.ts](../apps/web/src/telement/message-context-menu/getQuickReactions.test.ts), [MessageQuickReactions.test.tsx](../apps/web/src/telement/message-context-menu/MessageQuickReactions.test.tsx), [MessageQuickReactions.test.browser.ts](../apps/web/src/telement/message-context-menu/MessageQuickReactions.test.browser.ts)

**On phones:**

- The chevron opens the emoji picker as a sheet.
- Double-tapping a message reacts, as in Telegram. It sends a quick reaction the user picks in Settings, the heart by default ([open question 32](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-021 No hover toolbar

**What:** Hovering a message shows no action toolbar; the right-click menu has every action.

**Behavior:**

- Element's floating toolbar shows only for keyboard focus inside the message (macOS keyboards have no context menu key), never on hover or on previews such as the Forward dialog's. Its download button saves through "Save as…", and it names Delete and Cancel as the message menu does (TL-TML-019).
- A thread in the thread list has its own right-click menu, "View in room" and "Copy link to thread", and shows its toolbar only for keyboard focus.
- The edit history dialog has no menu and keeps the toolbar on hover.
- The empty Threads and Pinned messages cards tell people to right-click a message (TL-ROM-004, TL-ROM-007).

**Data and interop:** None.

**Settings:** None.

**Desktop reference:**

- Code: [EventTileDerivedState.ts](../apps/web/src/viewmodels/room/timeline/event-tile/EventTileDerivedState.ts) (`getShouldShowMessageActionBar`), [EventTileActionBarViewModel.ts](../apps/web/src/viewmodels/room/EventTileActionBarViewModel.ts), [ThreadListTileContextMenu.tsx](../apps/web/src/telement/message-context-menu/ThreadListTileContextMenu.tsx), [ThreadPanel.tsx](../apps/web/src/components/structures/ThreadPanel.tsx)
- TELEMENT.md: [Floating toolbar](../TELEMENT.md#floating-toolbar)
- Tests: [EventTileDerivedState.test.ts](../apps/web/src/viewmodels/room/timeline/event-tile/EventTileDerivedState.test.ts), [ThreadListTileContextMenu.test.tsx](../apps/web/src/telement/message-context-menu/ThreadListTileContextMenu.test.tsx), [ThreadsMenus.test.browser.ts](../apps/web/src/telement/ThreadsMenus.test.browser.ts)

**On phones:**

- The long-press menu is the only action surface. Long-pressing a thread in the thread list opens its two items.
- With a hardware keyboard, a focused message may show its actions, as on Desktop.

**Priority:** Desktop-only. Its phone counterpart, the thread list's long-press menu, is part of TL-ROM-004.

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-TML-022 Double-click a message to reply

**What:** Double-clicking a message outside its text and controls replies to it, as in Telegram for macOS.

**Behavior:**

- Counts: the bubble's padding, and the space beside the bubble and between messages. No text gets selected.
- Doesn't count: text (which selects a word), links, buttons (avatars, reactions, names), fields, media and other controls.
- Works only in a room's or thread's timeline, where the user may send messages, on a message that isn't being edited and whose menu would offer Reply. It does what the menu's Reply does.

**Data and interop:** The reply itself is TL-TML-034.

**Settings:** None.

**Desktop reference:**

- Code: [isReplyDoubleClick.ts](../apps/web/src/telement/timeline/isReplyDoubleClick.ts), [canReplyOnDoubleClick.ts](../apps/web/src/telement/timeline/canReplyOnDoubleClick.ts), [EventTile.tsx](../apps/web/src/components/views/rooms/EventTile.tsx) (`onMouseDown`, `onDoubleClick`)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) > Replying
- Tests: [isReplyDoubleClick.test.browser.ts](../apps/web/src/telement/timeline/isReplyDoubleClick.test.browser.ts), [canReplyOnDoubleClick.test.ts](../apps/web/src/telement/timeline/canReplyOnDoubleClick.test.ts), [EventTile.test.tsx](../apps/web/src/components/views/rooms/EventTile.test.tsx)

**On phones:**

- Swiping a message from right to left replies to it, under the same conditions. A double tap reacts instead (TL-TML-020).

**Priority:** Desktop-only. Its phone counterpart, swiping a message to reply, is P1 and is tracked here.

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-023 Selection band

**What:** An accent tint behind the message being acted on, the same in every layout.

**Behavior:**

- It marks the message whose menu is open, the message a jump lands on, and, in place of a focus ring, the message with keyboard focus or chosen as the reply target with the composer's keys (TL-CMP-005).
- Color: 40% accent 400 and 60% accent 500 in light themes; 60% accent 300 and 40% accent 400 in dark ones, mixed in sRGB. It covers the highlight of a message that mentions the user.
- In bubbles the band spans the row, from 8px before the start margin to the end margin and 1px past the row at the top and bottom, with 4px corners. The avatar beside the message stays above it. In the modern and IRC layouts it fills the message's line.
- Secondary text drawn on the band (informational rows, messages without a bubble, the modern and IRC lines) takes a deeper gray (`gray-1000`), to stay 4.5:1.
- A jumped-to message lights up and fades back over 1.5s (ease-in). With reduced motion it holds for 2s, then goes. The user's own bubble fades from its highlighted fill the same way (TL-TML-004).
- The focus ring stays in forced colors (which draw no band), while a message is edited and in the side panels' lists. A message being edited in the modern and IRC layouts keeps its gray.

**Data and interop:** None.

**Settings:** None.

**Desktop reference:**

- Code: [tokens.css](../packages/shared-components/src/telement/tokens.css) (`--tl-color-bg-message-selected`), [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css) (`jumpFlash`, `.stateSelected`, `.stateKeyboardTarget`), [EventTile.tsx](../apps/web/src/components/views/rooms/EventTile.tsx) (`isKeyboardTarget`)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing) > Selected band; [Colors, type and components](../TELEMENT.md#colors-type-and-components) > Focus
- Tests: [Bubbles.test.browser.ts](../apps/web/src/telement/Bubbles.test.browser.ts), [TimelineNavigation.test.browser.ts](../apps/web/src/telement/TimelineNavigation.test.browser.ts), [FocusRings.test.browser.ts](../apps/web/src/telement/FocusRings.test.browser.ts)

**On phones:**

- The long-press menu doesn't need the band if it lifts the message over a blurred chat.

**Priority:** P1 for menus and jumps; P2 for the keyboard parts.

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-024 Jump to bottom: counter and "Back to where you were"

**What:** The jump to bottom button counts unread messages like the chat list and, after a jump, first returns to where it started.

**Behavior:**

- A 36px outlined circle (upstream 38px) with a 24px chevron, 24px from the timeline's end and bottom, filled while hovered and a step deeper while pressed.
- Its count is the chat list's counter, centered on the circle's bottom edge: white on the accent with or without mentions, gray only in a muted room without mentions, never red.
- After a jump from a reply's quote, a pinned message (banner or card), "View in timeline" or a search result, its label is "Back to where you were". A press returns to where the jump started (the replying message for a quote, else the reading position), highlighted as a jump (TL-TML-023). The next presses go to the previous places, then to the bottom, where the focus goes to the composer.
- It keeps the last 10 places. A jump whose start is its target or the last recorded place adds nothing, and a jump from the bottom of the timeline records no reading position. Scrolling to the bottom or pressing Escape clears them.

**Data and interop:** None. String `telement|timeline|jump_back`.

**Settings:** None.

**Desktop reference:**

- Code: [JumpToBottomButton.tsx](../apps/web/src/components/views/rooms/JumpToBottomButton.tsx), [\_JumpToBottomButton.pcss](../apps/web/res/css/views/rooms/_JumpToBottomButton.pcss), [TimelineReturns.ts](../apps/web/src/telement/room/TimelineReturns.ts), [RoomView.tsx](../apps/web/src/components/structures/RoomView.tsx) (`recordTimelineJump`, `onJumpToBottomClick`)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) > Jumping back, Unread mentions
- Tests: [JumpToBottomButton.test.tsx](../apps/web/src/components/views/rooms/JumpToBottomButton.test.tsx), [TimelineReturns.test.ts](../apps/web/src/telement/room/TimelineReturns.test.ts), [RoomView.test.tsx](../apps/web/src/components/structures/RoomView.test.tsx)

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-025 Unread mentions button

**What:** Telegram's @ button jumps through the unread messages that mention the user.

**Behavior:**

- A 36px outlined circle (1.3px border in the tertiary icon color, canvas fill, hover and pressed fills) with a 24px @, 24px from the timeline's end and bottom, or 8px above jump to bottom while that shows. The chat list's accent counter sits on its top end edge. It shows only while there is an unread mention.
- It counts messages in the loaded main timeline, after the user's read receipt and after the user's own last message, that aren't hidden, count as unread and are highlighted by the user's push rules, evaluated without the room's mute rule (as in TL-LST-012).
- Each press jumps to the next unread mention after the last one it jumped to, oldest first, wrapping after the newest, highlighted as a jump. A mention stops counting once read, and the button follows new, read, removed and decrypted messages live.
- Tooltip "Next unread mention"; accessible label "1 unread mention" or "N unread mentions".
- It replaces Element's "Jump to first unread message" bar; Shift+Page Up still does that.

**Data and interop:** Reads `m.receipt` and the push rules (`m.push_rules`); writes nothing. Strings `telement|timeline|next_unread_mention`, `telement|timeline|unread_mentions`.

**Settings:** None.

**Desktop reference:**

- Code: [UnreadMentionsButton.tsx](../apps/web/src/telement/room/UnreadMentionsButton.tsx), [findUnreadMentions.ts](../apps/web/src/telement/room/findUnreadMentions.ts), [countUnreadMessages.ts](../apps/web/src/telement/room-list/countUnreadMessages.ts) (`getUnreadMessages`, `createUnmutedPushProcessor`), [UnreadMentionsButtonViewModel.ts](../apps/web/src/viewmodels/telement/room/UnreadMentionsButtonViewModel.ts), [UnreadMentionsButtonView.tsx](../packages/shared-components/src/telement/room/timeline/UnreadMentionsButtonView/UnreadMentionsButtonView.tsx), [\_UnreadMentionsButton.pcss](../apps/web/res/css/telement/_UnreadMentionsButton.pcss)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) > Unread mentions
- Tests: [findUnreadMentions.test.ts](../apps/web/src/telement/room/findUnreadMentions.test.ts), [UnreadMentionsButtonViewModel.test.ts](../apps/web/src/viewmodels/telement/room/UnreadMentionsButtonViewModel.test.ts), [UnreadMentionsButtonView.test.tsx](../packages/shared-components/src/telement/room/timeline/UnreadMentionsButtonView/UnreadMentionsButtonView.test.tsx), [TimelineNavigation.test.browser.ts](../apps/web/src/telement/TimelineNavigation.test.browser.ts)

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-026 Unread line and read marker while watching

**What:** Messages that arrive while the user watches the chat draw no unread line, and an old line goes away on its own.

**Behavior:**

- A message from someone else that arrives at the bottom of a focused, visible window draws no unread line: the read marker moves past it.
- An existing line goes away without any input while the window stays focused and visible for the read marker's timeout: 3s while the marker is in view, 30s while it isn't. It fades out only where it was drawn. A timeline too short to scroll does this too.
- Only the marker moves. Read receipts and the fully read marker are still sent only once the user is active (mouse or keyboard input), as upstream; a marker moved while they only watched is sent when they next act.

**Data and interop:** `m.read` receipts (`m.read.private` when "Send read receipts" is off) and `m.fully_read` room account data, as upstream. Threads use threaded receipts and have no fully read marker.

**Settings:** Upstream's `readMarkerInViewThresholdMs` (device, default 3000) and `readMarkerOutOfViewThresholdMs` (device, default 30000), in Settings > Preferences > Advanced (TL-SET-019); `sendReadReceipts` (account, default `true`, Settings > Security & privacy).

**Desktop reference:**

- Code: [AppFocusTimer.ts](../apps/web/src/telement/timeline/AppFocusTimer.ts), [TimelinePanel.tsx](../apps/web/src/components/structures/TimelinePanel.tsx) (`isUserWatching`, `updateReadMarkerWhileAppFocused`, `updateReadMarker`), [MessagePanel.tsx](../apps/web/src/components/structures/MessagePanel.tsx)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) > Unread line
- Tests: [AppFocusTimer.test.ts](../apps/web/src/telement/timeline/AppFocusTimer.test.ts), [TimelinePanel.test.tsx](../apps/web/src/components/structures/TimelinePanel.test.tsx), [TimelineShell.test.browser.ts](../apps/web/src/telement/TimelineShell.test.browser.ts)

**On phones:**

- "Focused and visible" means the app in the foreground with the chat on screen; any touch or scroll is activity. On phones an open chat in the foreground counts as read without a touch, as it fills the screen ([open question 33](porting-guide.md#open-questions)); on Desktop it doesn't.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-027 Escape in a room

**What:** Escape closes what is open in the room in a fixed order before it marks the room read.

**Behavior:**

- First it closes the in-room search bar and returns focus to the composer.
- If the right panel is open and the timeline has nothing to dismiss (no unread line in view or above it, no highlighted message, no places to jump back to, not scrolled up), it closes the panel.
- Otherwise it clears the places to jump back to (TL-TML-024), dismisses the unread line (moves the fully read marker to the user's read receipt and sends both at once) and jumps to the live timeline, which reads the room.

**Data and interop:** Marking read sends the receipts and fully read marker of TL-TML-026.

**Settings:** None.

**Desktop reference:**

- Code: [RoomView.tsx](../apps/web/src/components/structures/RoomView.tsx) (`onReactKeyDown`, `hasTimelineToDismiss`)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) > Side panes, Search in a room
- Tests: [RoomView.test.tsx](../apps/web/src/components/structures/RoomView.test.tsx)

**Priority:** Desktop-only. Its phone counterpart, the back gesture closing the in-room search before it leaves the chat, is part of TL-TML-028.

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-TML-028 In-room message search bar

**What:** A bar over the timeline searches the open chat and steps through the results, as in Telegram.

**Behavior:**

- The room header's "Search messages" button opens and closes the bar. Ctrl+F (Cmd+F on macOS) always opens and focuses it, in a browser too; on a space's home, an invite or a room that can't be read it focuses the chat list's search instead. Room info has no search field.
- Typing searches this room only, 300ms after the last key, without Element's switch to all rooms. The chat list's search covers all chats (TL-LST-020).
- Results show as a list in the timeline's place. Opening one shows it in the timeline, highlighted, with the term marked, and records the reading position (TL-TML-024). "Older result" and "Newer result" (up and down chevrons) step through the results, loading more as needed, with "N of M" beside them; "Show results" returns to the list. Opening a result from the list, or going back to it, puts the focus in the search field.
- In a timeline too narrow for all of it, "N of M", the chevrons and × go on a line of their own under the field, at its end, so that the query stays readable.
- The bar's × ("Close search") and Escape close it and return focus to the composer. The field's own clear button only empties it, and an empty field shows the timeline again.
- A matched word is filled with the accent and written in white, with 4px corners, in results and in the timeline.
- The bar says "N results found for “term”", or shows a spinner while searching or the error if the search, or loading more results for "Older result", failed. Screen readers announce it, and "N of M" with each step.
- The messages around a match are faded to 40%. In the bubble layout the user's own filled bubbles are faded to 80%, so that their white text stays 4.5:1 or more; in the light theme, whose accent fill is 4.1:1 unfaded, it is 3:1.
- The results line up with the timeline's edges and end with "No more results", centered 13px secondary text, or with nothing when there are none.

**Data and interop:** Server search (`POST /_matrix/client/v3/search`, `room_events` filtered to the room), and the app's local index for encrypted rooms (Seshat on Desktop; none in a browser), as upstream. Strings `telement|search|*` (`search_messages`, `older_result`, `newer_result`, `result_position`, `show_results`, `close_search`), upstream's `room|search|summary`.

**Settings:** Removed `ctrlFForSearch` ("Use Ctrl + F to search timeline"); a stored value is ignored.

**Desktop reference:**

- Code: [RoomSearchAuxPanel.tsx](../apps/web/src/components/views/rooms/RoomSearchAuxPanel.tsx), [RoomView.tsx](../apps/web/src/components/structures/RoomView.tsx) (`onSearchChange`, `onCancelSearchClick`), [RoomSearchView.tsx](../apps/web/src/components/structures/RoomSearchView.tsx), [searchHits.ts](../apps/web/src/telement/room/searchHits.ts), [Searching.ts](../apps/web/src/Searching.ts)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) > Search in a room; [Next version](../TELEMENT.md#next-version)
- Tests: [RoomSearchAuxPanel.test.tsx](../apps/web/src/components/views/rooms/RoomSearchAuxPanel.test.tsx), [searchHits.test.ts](../apps/web/src/telement/room/searchHits.test.ts), [RoomView.test.tsx](../apps/web/src/components/structures/RoomView.test.tsx), [SearchHighlight.test.browser.ts](../apps/web/src/telement/SearchHighlight.test.browser.ts)

**On phones:**

- A search button in the chat header turns the header into a search field. The up and down arrows, "N of M" and the switch to the list sit in a bar at the bottom, as in Telegram.
- The system's back gesture closes the search first and only then leaves the chat. Closing the search neither jumps the timeline nor marks the room read.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-029 Open thread summary marked as selected

**What:** The thread summary of the thread open in the right panel looks selected.

**Behavior:**

- The summary is a 40px row with 8px corners and a 24px thread icon 8px from its start (upstream 12px).
- While its thread is open in the right panel it has a 2px accent border, without changing size, and its reply count and icon take the accent's step for gray.
- The preview text fades into the summary's own fill under its chevron.
- In bubbles the summary lines up with the edge of the bubble above it, at the end for the user's own messages.

**Data and interop:** None. Threads are upstream's `m.thread` relations.

**Settings:** None.

**Desktop reference:**

- Code: [ThreadSummary.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/ThreadSummary/ThreadSummary.module.css), [ThreadSummaryViewModel.ts](../apps/web/src/viewmodels/room/timeline/event-tile/ThreadSummaryViewModel.ts) (`computeIsOpen`)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing)
- Tests: [ThreadSummaryViewModel.test.ts](../apps/web/src/viewmodels/room/timeline/event-tile/ThreadSummaryViewModel.test.ts), [ThreadSummaryInsets.test.tsx](../packages/shared-components/src/room/timeline/event-tile/EventTileView/ThreadSummary/ThreadSummaryInsets.test.tsx)

**On phones:**

- The selected look applies only to tablets that show the thread beside the chat.

**Priority:** P2 (tablets only)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-030 Editing messages

**What:** Edits keep Element's format; on Desktop the edit-in-place composer fits the bubble.

**Behavior:**

- The edit composer sits on the bubble's own padding. The field has a 1px border, 8px corners, one line 36px tall with text 12px in, a darker border hovered and the focus color focused. Its buttons are 8px from it, and the link previews' bar 8px above it.
- Save is disabled until the text changes.
- The Up arrow in an empty composer edits the user's last message, skipping polls.
- "(edited)" stays after the text, in secondary text, polls included. The edit history dialog uses date pills.

**Data and interop:** Upstream's edits: an `m.room.message` with `{"m.relates_to": {"rel_type": "m.replace", "event_id": "$original"}, "m.new_content": {...}}` and a `body` starting `"* "`. `m.new_content` carries the edited message's full `m.mentions`; the edit event's own `m.mentions` lists only users (or `room`) the original didn't mention, so an edit notifies only the newly mentioned. URL preview bundles (MSC4095, TL-TML-035) go into the new content when enabled.

**Settings:** None.

**Desktop reference:**

- Code: [\_EditMessageComposer.pcss](../apps/web/res/css/views/rooms/_EditMessageComposer.pcss), [EventUtils.ts](../apps/web/src/utils/EventUtils.ts) (`findEditableEvent`), [messages.ts](../apps/web/src/utils/messages.ts) (`attachMentions`), [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css) (`.stateEditing`)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) > Keyboard
- Tests: [EventUtils.test.ts](../apps/web/src/utils/EventUtils.test.ts), [EditComposer.test.browser.ts](../apps/web/src/telement/EditComposer.test.browser.ts)

**On phones:**

- Edit in the composer, with an "Edit message" bar above it, as in Telegram, not inside the bubble.

**Priority:** P1 (the edit format is P0)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-031 Chat wallpaper: drawing and placement

**What:** Telegram's four-color gradient with a doodle pattern behind the timeline, which moves one step each time the user sends a message.

**Behavior:**

- It is behind the room's timeline, its search results and the thread panel only, in the bubble layout.
- The gradient blends four colors placed on every other one of eight places. The places, as fractions of the width and height from the top start corner, are P0 `(0.8, 0.9)`, P1 `(0.6, 0.8)`, P2 `(0.35, 0.75)`, P3 `(0.25, 0.4)`, P4 `(0.2, 0.1)`, P5 `(0.4, 0.2)`, P6 `(0.65, 0.25)`, P7 `(0.75, 0.6)`. At step `n`, color `i` (0 to 3, in the preset's order) sits on place `(n + 2i) mod 8`; between steps it moves in a straight line to the next place. It is painted as a 64x64 image and stretched to the timeline with smoothing. For each pixel:
    - `cx = x / 64 - 0.5`, `cy = y / 64 - 0.5`; `angle = (0.35 * hypot(cx, cy))^2 * 6.4` radians;
    - `sx = clamp(cx * cos(angle) - cy * sin(angle) + 0.5, 0, 1)`, `sy = clamp(cx * sin(angle) + cy * cos(angle) + 0.5, 0, 1)`;
    - each color weighs `max(0, 0.92 - hypot(sx - px, sy - py))^3` for its point `(px, py)`, and the pixel is the weighted average of the four colors, opaque.
- The pattern is Telegram Web A's doodle SVG, a mask tiled 760px tall from the timeline's center. It stays still while messages scroll. The layers, with the colors and strengths of TL-SET-015:
    - light: the average of the four colors (until the gradient is painted), the gradient, then the pattern in black at the preset's strength (0.5) blended with soft light;
    - dark: black, the gradient at the preset's strength (0.7; Meadow 0.5), then a cover in the canvas color (Meadow: black) with the doodles cut out, so the gradient shows only through them;
    - "Pattern only": the canvas with the doodles in black at 7% (light) or white at 5% (dark).
- When a message, sticker or poll the user sends in that timeline (room or thread) starts sending, the gradient moves one step over 500ms with an ease-out cubic (`1 - (1 - t)^3`). Reactions, edits and redactions don't move it, and nothing moves under reduced motion. Each timeline view starts at step 0, and a gradient chosen after "Pattern only" doesn't sweep through past steps.
- High contrast themes and forced colors draw no wallpaper. It is hidden from screen readers.
- Not built: wallpapers per chat, and behind the right panel's video room timeline and the labs timeline.

**Data and interop:** The pattern, `apps/web/res/img/telement/wallpaper/pattern.svg`, is GPL-3.0-or-later, from Ajaxy/telegram-tt at `f67802b364`, unmodified, with its `NOTICE.md`; every app that ships the pattern includes that notice with its licenses. Port the gradient from Telement's code or the formula above, not from Telegram's phone apps, whose code is GPL-2.0.

**Settings:** `ChatWallpaper.preset` (device, default `none`; `blue` | `meadow` | `lavender` | `peach` | `pattern` | `none`), Settings > Appearance > Chat wallpaper (TL-SET-015).

**Desktop reference:**

- Code: [gradient.ts](../packages/shared-components/src/telement/wallpaper/gradient.ts), [WallpaperLayer.module.css](../packages/shared-components/src/telement/wallpaper/WallpaperLayer/WallpaperLayer.module.css), [ChatWallpaperView.tsx](../packages/shared-components/src/telement/wallpaper/ChatWallpaperView/ChatWallpaperView.tsx), [ChatWallpaper.tsx](../apps/web/src/telement/wallpaper/ChatWallpaper.tsx), [ChatWallpaperViewModel.ts](../apps/web/src/viewmodels/telement/wallpaper/ChatWallpaperViewModel.ts), [\_ChatWallpaper.pcss](../apps/web/res/css/telement/_ChatWallpaper.pcss)
- TELEMENT.md: [Chat wallpapers](../TELEMENT.md#chat-wallpapers)
- Tests: [gradient.test.ts](../packages/shared-components/src/telement/wallpaper/gradient.test.ts), [ChatWallpaperViewModel.test.ts](../apps/web/src/viewmodels/telement/wallpaper/ChatWallpaperViewModel.test.ts), [ChatWallpaperView.test.tsx](../packages/shared-components/src/telement/wallpaper/ChatWallpaperView/ChatWallpaperView.test.tsx), [ChatWallpaper.test.browser.ts](../apps/web/src/telement/ChatWallpaper.test.browser.ts)

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-032 Wallpaper readability: frosted pills and white bubbles

**What:** On a colored wallpaper, what sits directly on it becomes a frosted pill, and other people's bubbles turn white in light themes.

**Behavior:**

- Frosted pills:
    - date pills, the typing notice and a video message's length;
    - informational rows: 24px tall, 4px apart, rounded by half their height, primary text, links underlined in the text's color;
    - times on the wallpaper (beside a video message, under a sticker or large emoji): 24px tall, 4px 8px padding, primary text;
    - an emote with its time: the line's padding grows by 4px above and below the text, its ends are round and it has no tail; a quote in it is inset as in a bubble (8px 12px), links are underlined in the text's color, and its reactions stay under it;
    - the name above a message without a bubble (a picture, sticker or video message, a map, large emoji): 24px tall, 2px over the message, in its username color;
    - the quote above such a message: a bubble's padding (8px 12px) and 12px corners, the name and line in the username color.
- The last three start on the bubble column, with their text where a bubble's is. A name or a quote inside a bubble has no pill.
- The pills' fill is the canvas color at 60% (55% in dark themes) over what is behind it, blurred by 12px and saturated to 160%. Times on the pills, and other secondary text such as a quote's or a Matrix ID, use `gray-1100`.
- In light themes the unread line (TL-TML-026) is accent 1000 (`#1470b5`) with a 1px edge of the canvas color, 5.2:1 against it. Dark themes keep the line's own accent.
- With Reduce transparency the wallpaper stays and the pills turn opaque (the canvas, or one level up in dark themes).
- Element Call's cards, of calls in progress and ended ones, have the canvas's color, here as on the plain page.
- In light themes other people's bubbles turn white and keep the page's accent (`#2481cc`) for their links.
- Text must keep at least 4.5:1 over each preset's darkest color under a doodle (its brightest in dark themes).
- A picture's time stays the dark badge over the picture. "Pattern only" keeps the plain page's look, without pills.
- Accepted gaps: dark pills are nearly the canvas's color, and the mention band is opaque over the wallpaper.

**Data and interop:** None.

**Settings:** As in TL-TML-031.

**Desktop reference:**

- Code: [tokens.css](../packages/shared-components/src/telement/tokens.css) (`--tl-color-bg-wallpaper-pill`, `--tl-wallpaper-pill-backdrop-filter`, `--tl-color-text-wallpaper-pill-secondary`), [TimelineSeparator.module.css](../packages/shared-components/src/room/timeline/TimelineSeparator/TimelineSeparator.module.css), [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css), [VideoNoteBodyView.module.css](../packages/shared-components/src/telement/room/timeline/VideoNoteBodyView/VideoNoteBodyView.module.css), [\_ChatWallpaper.pcss](../apps/web/res/css/telement/_ChatWallpaper.pcss)
- TELEMENT.md: [Chat wallpapers](../TELEMENT.md#chat-wallpapers) > Readability, Accessibility, Later
- Tests: [ChatWallpaper.test.browser.ts](../apps/web/src/telement/ChatWallpaper.test.browser.ts)

**On phones:**

- Where the system can't blur, or asks for less transparency, the pills are opaque.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-033 Other timeline styling

**What:** Smaller restyles of upstream timeline pieces.

**Behavior:**

- The Matrix ID after a name two members share (13px secondary text, upstream) is drawn as typed, without contextual alternates (TL-FND-028); the display name is not.
- In the modern and IRC layouts the hover and edit bands switch accent text to the accent's step for gray (TL-FND-023).
- Notices on gray ("Enable encryption in settings") and link preview cards use the accent's step for gray (`#1470b5` in light themes). Notices round with the layout's card radius, their icon centered on the title's first line.
- Pinned messages in the Pinned card sit 8px from their avatar.
- Hidden media's placeholder stays filled while hovered and uses 13px text.

**Data and interop:** None.

**Settings:** None.

**Desktop reference:**

- Code: [DisambiguatedProfile.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/DisambiguatedProfile/DisambiguatedProfile.module.css), [EventTileBubble.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileBubble/EventTileBubble.module.css), [MediaPreviewGroupView.module.css](../packages/shared-components/src/room/timeline/event-tile/MediaPreviewGroupView/MediaPreviewGroupView.module.css), [MediaPreviewTile.module.css](../packages/shared-components/src/room/timeline/event-tile/MediaPreviewGroupView/MediaPreviewTile/MediaPreviewTile.module.css)
- TELEMENT.md: [Colors, type and components](../TELEMENT.md#colors-type-and-components) > Accent on gray
- Tests: [DisambiguatedProfile.test.tsx](../packages/shared-components/src/room/timeline/event-tile/EventTileView/DisambiguatedProfile/DisambiguatedProfile.test.tsx), [EventTileBubbleInsets.test.tsx](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileBubble/EventTileBubbleInsets.test.tsx), [MessageAccents.test.browser.ts](../apps/web/src/telement/MessageAccents.test.browser.ts), [IRCLayout.test.browser.ts](../apps/web/src/telement/IRCLayout.test.browser.ts)

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-034 Reply quotes in messages

**What:** A reply quotes the message it answers above its text, and the quote jumps to the original.

**Behavior:**

- The quote shows its sender and up to two lines of the message in secondary text, 12px after a 2px pill-shaped line in the sender's username color along its whole height. In right-to-left text the line is on the right. Forced colors keep it. A loading quote's line takes the placeholder's color, and a quote that failed to load has none. Quotes in formatted text have the same 2px line.
- Media in a quote is a small thumbnail: Element's reply picture for pictures and stickers (video stickers play), the poster for a video, and a small round still with "Video message" for a round video message (TL-MED-018). Clicking a video's poster jumps instead of opening the video. The composer's reply preview is TL-CMP-003.
- The quote is one Tab stop, the link to the quoted message; the name in it isn't a button of its own. Clicking it jumps there, highlighted, and records the replying message as the place to come back to (TL-TML-024).
- Shift and a click expand or collapse a quote too long to show (upstream), as "Expand quotes" and "Collapse quotes" in the message menu do. The choice survives a switch to or from the IRC layout.

**Data and interop:**

- Replies are upstream's: `{"m.relates_to": {"m.in_reply_to": {"event_id": "$quoted"}}}`, with the quoted message's sender in `m.mentions.user_ids` unless that is the user. `m.mentions` is always present, `{}` when nobody is mentioned, which turns off the legacy body-matching push rules: on every message an app sends (text, emotes, edits, media, voice messages, video notes, stickers, GIFs and locations), not only replies. Polls, votes and poll ends carry none, as upstream. Where an SDK can't add it yet, as matrix-rust-sdk for static locations, the gap is accepted.
- No reply fallback is sent in `body` or `formatted_body` (MSC2781). Incoming fallbacks (`> <@alice:example.org> ...` lines and `<mx-reply>`) are stripped before display, from messages with an `m.in_reply_to`. An app that cannot see that relation, as matrix-rust-sdk does not give it for a chat's latest message or a quoted one, may strip where the first line starts with `> <@` or `> * <@`, and keeps the whole body if nothing would be left.
- A reply inside a thread adds `m.in_reply_to` to the `m.thread` relation and sets `is_falling_back` to `false`. A thread message whose `is_falling_back` is `true` carries `m.in_reply_to` only for older clients and shows no quote; neither does a removed message.
- Stickers, GIFs and video messages sent from the composer reply the same way (TL-CMP-004).

**Settings:** None.

**Desktop reference:**

- Code: [\_ReplyChain.pcss](../apps/web/res/css/views/elements/_ReplyChain.pcss), [\_common.pcss](../apps/web/res/css/_common.pcss) (`quoteLine`), [ReplyTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/ReplyTileView/ReplyTileView.module.css), [ReplyTileViewModel.ts](../apps/web/src/viewmodels/room/timeline/event-tile/ReplyTileViewModel.ts), [MImageReplyBody.tsx](../apps/web/src/components/views/messages/MImageReplyBody.tsx), [Reply.ts](../apps/web/src/utils/Reply.ts), [messages.ts](../apps/web/src/utils/messages.ts) (`attachMentions`)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) > Keyboard, Jumping back
- Tests: [ReplyChain.test.browser.ts](../apps/web/src/components/views/elements/ReplyChain.test.browser.ts), [ReplyChain.test.tsx](../apps/web/src/components/views/elements/ReplyChain.test.tsx), [ReplyTileViewModel.test.tsx](../apps/web/src/viewmodels/room/timeline/event-tile/ReplyTileViewModel.test.tsx), [ReplyTileView.test.tsx](../packages/shared-components/src/room/timeline/event-tile/EventTileView/ReplyTileView/ReplyTileView.test.tsx), [MImageReplyBody.test.tsx](../apps/web/src/components/views/messages/MImageReplyBody.test.tsx), [MarkdownQuote.test.browser.ts](../apps/web/src/telement/MarkdownQuote.test.browser.ts)

**Priority:** P0 for the format and stripping old fallbacks; P1 for the look.

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-035 Link previews in messages

**What:** Link previews are Telegram's cards inside the message's bubble.

**Behavior:**

- Cards sit inside the bubble's padding, under the message or caption, with 4px corners.
- The title is in the text's color (white in the user's own bubbles), underlined while hovered. Links in the description take the accent's step for gray.
- A preview of a file or media link shows Telegram's file icon: a 44px tile with 4px corners in the accent, with a 24px white glyph (translucent white in the user's own bubble; the glyph in the text color under forced colors).
- Two previews show at first (upstream); "Show N other previews", regular-weight accent text, reveals the rest. Hovered or pressed, it takes the accent's step for gray.
- "Show preview" in the message menu brings back a preview the user hid (upstream).

**Data and interop:** Upstream's: previews come from the homeserver (`GET /_matrix/client/v1/media/preview_url`) or from bundles on the event (MSC4095).

- Bundles: `m.url_previews`, an array of entries, each with `matrix:matched_url`, the `og:*` fields and, in encrypted rooms, the image as an encrypted file in `matrix:image:encrypted`. An empty array means the sender asked for no previews. The older unstable `com.beeper.linkpreviews` (entries with `matched_url` and `beeper:image:encryption`) is read, never sent; the stable field wins when an event has both.
- Bundles are sent from the composer's previews, only while the sender has previews on: a loaded preview in full, a link whose preview hasn't loaded as its URL alone, and nothing for a link whose preview the user removed. In an encrypted room the preview image is first uploaded encrypted, with the message shown as sending.
- Turning previews off account-wide writes account data `org.matrix.preview_urls` (`{"disable": true}`). A homeserver can disable previews through the `m.preview_url` capability (unstable `io.element.msc4452.preview_url`).

**Settings:** Upstream's: `urlPreviewsEnabled` (default `true`, unencrypted rooms), `urlPreviewsEnabled_e2ee` (device, default `false`) and `urlPreviewsEnabled_e2ee_bundled_only` (device, default `true`: encrypted rooms show only bundled previews, so no address goes to the homeserver), in Settings > Preferences > Link previews (TL-SET-019). The encrypted-room toggles are indented under the toggles they need (TL-SET-003).

**Desktop reference:**

- Code: [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css) (`mx_TextualBody_urlPreviews`), [MediaPreviewComponents.module.css](../packages/shared-components/src/room/timeline/event-tile/MediaPreviewGroupView/MediaPreviewComponents/MediaPreviewComponents.module.css), [MediaPreviewTile.module.css](../packages/shared-components/src/room/timeline/event-tile/MediaPreviewGroupView/MediaPreviewTile/MediaPreviewTile.module.css), [icons.tsx](../packages/shared-components/src/room/timeline/event-tile/MediaPreviewGroupView/icons.tsx), [UrlPreviewGroupViewModel.ts](../apps/web/src/viewmodels/message-body/UrlPreviewGroupViewModel.ts), [bundledUrlPreviews.ts](../apps/web/src/utils/bundledUrlPreviews.ts), [messages.ts](../apps/web/src/utils/messages.ts) (`attachUrlPreviews`)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing); [Colors, type and components](../TELEMENT.md#colors-type-and-components) > Accent on gray
- Tests: [Bubbles.test.browser.ts](../apps/web/src/telement/Bubbles.test.browser.ts), [MediaPreviewIcon.test.tsx](../packages/shared-components/src/room/timeline/event-tile/MediaPreviewGroupView/MediaPreviewComponents/MediaPreviewIcon.test.tsx), [MediaPreviewTile.test.tsx](../packages/shared-components/src/room/timeline/event-tile/MediaPreviewGroupView/MediaPreviewTile/MediaPreviewTile.test.tsx)

**On phones:**

- Use Telement's card, not the colored bar of Telegram's phone apps.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-036 Removed messages

**What:** Removed messages keep Element's placeholder and rules, with a few behaviors around them.

**Behavior:**

- A removed message shows Element's placeholder, its icon 8px from the text (upstream 6px), in a bubble like other text, or is hidden when the setting is off.
- A removed message never joins a run with one that isn't removed (TL-TML-002). It has no status checks, "Seen by", quick reactions or Copy text.
- Remove shows for people who may redact, and asks for confirmation and an optional reason (upstream).
- Known bug: after a restart a room can show the activity dot when a thread reply was removed while the user was in the room.

**Data and interop:** Upstream's `m.room.redaction`, `redacts` in the content for room versions 11 and later and at the top level before them, with an optional `reason`. An app must apply the redactions it receives and drop the removed content, or deleted messages would still show.

**Settings:** `showRedactions` (account, default `true`), "Show a placeholder for removed messages" in Settings > Preferences > Timeline.

**Desktop reference:**

- Code: [RedactedBodyView.module.css](../packages/shared-components/src/room/timeline/event-tile/body/RedactedBodyView/RedactedBodyView.module.css), [MessagePanel.tsx](../apps/web/src/components/structures/MessagePanel.tsx) (`shouldFormContinuation`), [messageStatus.ts](../apps/web/src/telement/timeline/messageStatus.ts), [MessageContextMenu.tsx](../apps/web/src/components/views/context_menus/MessageContextMenu.tsx) (`threadOfRemovedMessage`)
- TELEMENT.md: [Floating toolbar](../TELEMENT.md#floating-toolbar); [Open questions](../TELEMENT.md#open-questions)
- Tests: [messageStatus.test.ts](../apps/web/src/telement/timeline/messageStatus.test.ts), [MessageContextMenu.test.tsx](../apps/web/src/components/views/context_menus/MessageContextMenu.test.tsx), [pendingEvents.test.ts](../apps/web/src/telement/timeline/pendingEvents.test.ts)

**Priority:** P0 (applying and sending redactions)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TML-037 Polls in bubbles

**What:** The bubble is the poll's card, as in Telegram. The poll feature as a whole (creation dialog, limits, full event content) is TL-ROM-021.

**Behavior:**

- The question starts on the bubble's padding, its icon centered on its first line and lined up with the radios and bars.
- Options have no border or fill, hovered or pressed either. Pointing at an option, anywhere a click votes, deepens its radio's ring to 2px in the accent (white in the user's own bubble), without a dot; pressing also fills the ring with the accent's light tint (translucent white in the user's own bubble).
- Result bars sit on a translucent track (`alpha-gray-400`).
- The vote summary is the bubble's last line, with the time at its end. Options are as far from the bubble's end as from its start.
- Radios are 12px from their labels and from each other. In dark high contrast a checked radio, and an ended poll's winning check, are ringed in the accent's border color.
- Poll, voice, audio and file controls use the accent in other people's bubbles, white in the user's own.
- End poll is in the message menu (TL-TML-019); the poll history dialog is TL-ROM-016.

**Data and interop:** Upstream's MSC3381 polls, sent under the unstable names `org.matrix.msc3381.poll.start`, `org.matrix.msc3381.poll.response` and `org.matrix.msc3381.poll.end`; the stable `m.poll.*` names are read too. Every app must read both, count their votes together and send the unstable names, or votes split.

**Settings:** None. `MessageComposerInput.showPollsButton` governs only the composer's Poll item (TL-CMP-002).

**Desktop reference:**

- Code: [\_MPollBody.pcss](../apps/web/res/css/views/messages/_MPollBody.pcss), [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css) (`mx_MPollBody`), [EventRenderingUtils.ts](../apps/web/src/utils/EventRenderingUtils.ts)
- TELEMENT.md: [Radius and spacing](../TELEMENT.md#radius-and-spacing) > Cards and media
- Tests: [TimelinePieces.test.browser.ts](../apps/web/src/telement/TimelinePieces.test.browser.ts), [TimelineCards.test.browser.ts](../apps/web/src/telement/TimelineCards.test.browser.ts), [MessageAccents.test.browser.ts](../apps/web/src/telement/MessageAccents.test.browser.ts)

**Priority:** P1 (the poll event types are P0)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐
