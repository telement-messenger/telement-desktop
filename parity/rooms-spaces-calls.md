# Rooms, spaces, threads and calls

Everything around a chat: the room header and the right-hand pane (room info, people, threads, pinned messages, files), spaces, the search, forward, invite and report dialogs, creating and leaving rooms and spaces, polls, location, calls and widgets, presence and custom status. Related entries: room and space settings (TL-SET-023 to TL-SET-025), in-room message search (TL-TML-028), the attachment menu (TL-CMP-002) and the docked composer drawer (TL-CMP-009). The Telegram for macOS references are its chat header and info column, pinned message bar and list, folder sidebar ("Tabs on the left") for spaces, ⌘K quick switcher and Forward picker; on phones, the info page opened by tapping the chat header, folder tabs over the chat list and the same pinned message bar.

### TL-ROM-001 Right panel shows one pane at a time

**What:** The right panel shows one pane at a time (Room info, Threads or People), each opened and closed by its own room header button, like Telegram for macOS's info column. No pane has a back or close button.

**Behavior:**

- Panes, and the pages that replace them:
    - Room info: Files, Pinned messages, Extensions, a widget.
    - Threads (the thread list): one thread.
    - People (the member list): a person's profile, an email invite, verifying someone.
    - In a DM, whose header has no People button, Room info has a People row, and the people list and profiles are its pages.
    - The Notifications pane (labs `feature_notifications`), the chat of a video room or maximized call, and the docked composer drawer (TL-CMP-009) also take the panel's place. Documents open in the full-window viewer (TL-MED-004), not in a page.
- A pane's header button closes the panel while the pane shows, goes back to the pane from one of its pages, and otherwise opens the pane in place of any other. It stays marked open on every page of its pane: an accent glyph without a fill (TL-ROM-005), announced as expanded.
- The member count in the room's info line and the people face pile on a space's home toggle the People pane the same way.
- Escape:
    - Inside the panel, an unmodified Escape that nothing inside took (a field clearing itself, a menu closing, text composition ending) closes the panel and returns the focus to the header button that opened it.
    - During a pending verification, Escape inside the panel cancels the verification; the panel stays to show it was canceled.
    - Elsewhere in the app, Escape closes the panel only if nothing else took it, no dialog is open and no verification is pending.
    - Closing a profile opened without a room goes to the home page.
- When a page replaces a pane that had the focus, the focus moves to the new card's title, without scrolling, unless the page took it, as a thread's composer does.
- Room info has no message search field (the header's Search messages button opens TL-TML-028), no Threads row, and a People row only in DMs. Its Favourite toggle reads "Pin to top" with the pin icon (TL-LST-011).
- Room info's order, with a separator between groups: the summary (avatar, name, badges, topic); Pin to top (a switch) and Invite; People (DMs only), Pinned messages with its count, Files and Extensions (these three not in video rooms); Copy link, Polls and Export chat (these two not in video rooms) and Settings; Report room and Leave room in red.
- The rows are one Tab stop: Up and Down move between them, Home and End jump to the first and last, and disabled rows (Invite without permission) are skipped.
- Each room reopens with the pane it last showed (upstream).

**Data and interop:** None (local presentation only). The last pane is kept in upstream's device settings `RightPanel.phases` (per room) and `RightPanel.phasesGlobal`, never synced.

**Settings:** None.

**Desktop reference:**

- [panes.ts](../apps/web/src/telement/right-panel/panes.ts), [RovingMenu.tsx](../apps/web/src/telement/right-panel/RovingMenu.tsx), [RightPanel.tsx](../apps/web/src/components/structures/RightPanel.tsx), [RightPanelStore.ts](../apps/web/src/stores/right-panel/RightPanelStore.ts), [BaseCard.tsx](../apps/web/src/components/views/right_panel/BaseCard.tsx), [RoomSummaryCardView.tsx](../apps/web/src/components/views/right_panel/RoomSummaryCardView.tsx), [RoomHeader.tsx](../apps/web/src/components/views/rooms/RoomHeader/RoomHeader.tsx)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Side panes, Keyboard).
- Tests: [RightPanel.test.tsx](../apps/web/src/components/structures/RightPanel.test.tsx), [RoomSummaryCardView.test.tsx](../apps/web/src/components/views/right_panel/RoomSummaryCardView.test.tsx), [RightPanelStore.test.ts](../apps/web/src/stores/right-panel/RightPanelStore.test.ts), [right-panel.spec.ts](../apps/web/playwright/e2e/right-panel/right-panel.spec.ts).

**On phones:**

- Each pane is a full screen pushed from the chat header, and its pages push on top of it. The system's back gesture replaces Escape and the header button, and the screen reader's focus moves to the new screen's title.
- Recommended: Room info opens from a tap on the chat's title or avatar, as in Telegram, and Threads and Search keep their buttons where they fit (TL-ROM-005).
- Tablets in landscape can keep the desktop pane beside the chat, with Escape on a hardware keyboard.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-002 Right panel cards

**What:** Every right panel card shares one look: a header as tall as the room header with a title like the room's name, a second header for list controls, a 12px content edge and Telegram-like rows without dividers.

**Behavior:**

- Card header: 64px tall, 12px from the panel's sides. The title is 17px semibold in the primary text color, on one line with an ellipsis, like the room's name in the room header.
- Card header buttons (a thread's and a widget's "…") are 36px filled circles (`bg-subtle-secondary`) around 24px icons, `bg-subtle-primary` on hover and press.
- Second header, under the card's header and over what scrolls: the People pane's search field and Invite button (TL-ROM-003), the Threads pane's filter chips and Mark all as read (TL-ROM-004). At least 64px tall, growing only where chips wrap; 8px top and bottom and 12px side padding; 12px between controls; a full-width divider under it like the one under the title.
- Content edge: 12px everywhere. Menu rows (room info, a profile) highlight 4px from the panel's edges with an 8px radius, their icons on the 12px edge; a row focused with the keyboard gets the hover fill and a focus ring inside it.
- Room info's summary: "Add topic" and the topic's "Edit" are accent text buttons without an underline (TL-FND-023). The green "Encrypted" badge keeps its place but stays invisible until both the room's encryption state and its members' verification are known, so it never shows "Not trusted" or "Not encrypted" for a moment first.
- Files: media has no download button under it (Save as… is in the message menu, TL-MED-006); voice message players span the card; the empty state is centered on the card.
- Empty states (Files, Pinned messages, Threads, Extensions, Notifications) are the panel-size empty state (TL-FND-038) over a radial glow in the accent at 12%.
- Destructive rows (Report room, Leave room, a member's Ban or Remove) are red, with the menus' red hover and pressed fills.
- A member's profile draws the Matrix ID as typed (TL-FND-028) and Verify as an accent text button.
- Thread and notification lists inset their rows 4px from the card's edges. A thread in the bubble layout keeps the room's 12px inset and shows the chat wallpaper (TL-TML-031).

**Data and interop:** None (local presentation only).

**Settings:** None.

**Desktop reference:**

- [_BaseCard.pcss](../apps/web/res/css/views/right_panel/_BaseCard.pcss), [_RoomSummaryCard.pcss](../apps/web/res/css/views/right_panel/_RoomSummaryCard.pcss), [_UserInfo.pcss](../apps/web/res/css/views/right_panel/_UserInfo.pcss), [_FilePanel.pcss](../apps/web/res/css/structures/_FilePanel.pcss), [_EmptyState.pcss](../apps/web/res/css/views/right_panel/_EmptyState.pcss), [RoomSummaryCardViewModel.ts](../apps/web/src/components/viewmodels/right_panel/RoomSummaryCardViewModel.ts)
- TELEMENT.md [Radius and spacing](../TELEMENT.md#radius-and-spacing) (Right panel, Headers and viewers), [Colors, type and components](../TELEMENT.md#colors-type-and-components).
- Tests: [RightPanel.test.browser.ts](../apps/web/src/telement/RightPanel.test.browser.ts), [Headers.test.browser.ts](../apps/web/src/telement/Headers.test.browser.ts), [RoomSummaryCardView.test.tsx](../apps/web/src/components/views/right_panel/RoomSummaryCardView.test.tsx), [file-panel.spec.ts](../apps/web/playwright/e2e/right-panel/file-panel.spec.ts).

**On phones:**

- The cards are full screens with grouped lists, as in Telegram's info pages. The second header stays pinned over the list, and pressed rows keep the inset highlight.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-003 People pane

**What:** The member list is titled "People (N)" with a stable count, has no group titles or dividers, and keeps its search field and Invite button in a second header over the scrolling list.

**Behavior:**

- Title: "People (%(total)s)", with N in full in the locale's grouping ("People (1,204)"). N counts joined and invited members plus pending email invites (`m.room.third_party_invite` without a member yet). It is known before the list loads and doesn't change while searching.
- Search field (TL-FND-040): placeholder "Search room members", shown when N is 20 or more, and for as long as it filters. The list stays filtered as people join, leave or change. Escape empties it and keeps the panel open; Escape in the empty field closes the panel.
- Invite button: beside the search field, or spanning the second header without one; disabled, with a tooltip saying why, when the user can't invite.
- List: joined members, then a 2px line (`bg-subtle-primary`) drawn over the top of the first invitee's row, then invited people and email invites.
- Rows: 56px, inset 4px from the panel's edges, 8px radius, content 8px inside, the avatar 12px from the top and bottom; fills and focus as room info's rows (TL-ROM-002).
- A spinner while loading. A search that finds nobody says "No matches" in centered 13px secondary text, announced to screen readers.
- The list is one Tab stop; member names aren't Tab stops of their own (TL-FND-048). Pressing the scrollbar neither moves the focus nor scrolls back to the focused row, which Tab still reaches when it is scrolled out of view.
- Presence: online, unavailable and busy members show their icon; offline and unknown show none (TL-FND-045, TL-ROM-019).

**Data and interop:** Upstream data only: room members and `m.room.third_party_invite` state events. New string `telement|right_panel|people_count`.

**Settings:** None.

**Desktop reference:**

- [MemberListViewModel.ts](../apps/web/src/components/viewmodels/memberlist/MemberListViewModel.ts), [MemberListView.tsx](../apps/web/src/components/views/rooms/MemberList/MemberListView.tsx), [MemberListHeaderView.tsx](../apps/web/src/components/views/rooms/MemberList/MemberListHeaderView.tsx), [_MemberListView.pcss](../apps/web/res/css/views/rooms/_MemberListView.pcss), [_MemberTileView.pcss](../apps/web/res/css/views/rooms/_MemberTileView.pcss)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (People, Keyboard).
- Tests: [MemberListHeaderView.test.ts](../apps/web/src/components/views/rooms/MemberList/MemberListHeaderView.test.ts), [MemberListView.test.ts](../apps/web/src/components/views/rooms/MemberList/MemberListView.test.ts), [MemberListScroll.test.browser.tsx](../apps/web/src/telement/right-panel/MemberListScroll.test.browser.tsx), [memberlist.spec.ts](../apps/web/playwright/e2e/right-panel/memberlist.spec.ts).

**On phones:**

- People may be part of the info screen under the heading "People (N)", as Telegram's group info lists its members, with "Add members" first.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-004 Threads pane and popup

**What:** Threads keep Element's thread list and thread view, with Telegram-style filter chips, a right-click menu on threads in the list, and help text that points to the message menu.

**Behavior:**

- Threads are on for everyone, on every platform; without them, users miss the replies other clients send in threads.
- Filter: "All threads" and "My threads" as 28px chips, 8px apart, the selected one filled (a radio group named "Threads"), in the second header, with Mark all as read (a 24px icon in a 36px button) at its end. The controls show only when the room has threads.
- Empty: title "Threads help keep your conversations on-topic and easy to track.", description "Right-click a message and choose “Reply in thread”.".
- A thread in the list opens its own right-click menu, "View in room" and "Copy link to thread" (when a link can be made). Its hover toolbar shows only on keyboard focus.
- A thread's message takes the focus when right-clicked, so closing its menu doesn't draw a focus ring around the whole room.
- Thread view: bubbles and the chat wallpaper in the bubble layout, and the room composer's record button switch (TL-FND-049). The open thread's summary in the timeline looks selected (TL-TML-029). Polls can't be started in a thread (TL-CMP-002).
- Each thread keeps its own unsent text and reply, also when another thread opens in its place. A link to a thread's message scrolls to it each time it is opened, and going back to the thread from a profile does so again.
- Threads popup (the space panel's Threads button, "Threads activity", with the outline threads icon):
    - Tabs "My threads" and "Other threads" are the same chips, labels centered, 16px inside the menu. Left and Right switch them only without modifiers, and the menu stays open.
    - Rows are inset 4px, avatars 12px inside, starting 12px under the tabs; the last row stays 4px from the bottom.
    - Empty: the popup keeps its height and shows a 56px tile with the outline threads icon over "You don't have unread threads you've participated in." or "No unread threads from other people.".
    - Sticker pack rooms are left out (TL-LST-023).

**Data and interop:** Upstream threads: `m.thread` relations, the server's thread list and per-thread read receipts. New string `telement|threads|empty_description`.

**Settings:** None.

**Desktop reference:**

- [ThreadPanel.tsx](../apps/web/src/components/structures/ThreadPanel.tsx), [ThreadView.tsx](../apps/web/src/components/structures/ThreadView.tsx), [ThreadsActivityCentre.tsx](../apps/web/src/components/views/spaces/threads-activity-centre/ThreadsActivityCentre.tsx), [ThreadListTileContextMenu.tsx](../apps/web/src/telement/message-context-menu/ThreadListTileContextMenu.tsx), [_FilterTabGroup.pcss](../apps/web/res/css/components/views/elements/_FilterTabGroup.pcss)
- TELEMENT.md [Floating toolbar](../TELEMENT.md#floating-toolbar), [Radius and spacing](../TELEMENT.md#radius-and-spacing).
- Tests: [ThreadPanel.test.tsx](../apps/web/src/components/structures/ThreadPanel.test.tsx), [ThreadsActivityCentre.test.tsx](../apps/web/src/components/views/spaces/threads-activity-centre/ThreadsActivityCentre.test.tsx), [ThreadListTileContextMenu.test.tsx](../apps/web/src/telement/message-context-menu/ThreadListTileContextMenu.test.tsx), [ThreadsMenus.test.browser.ts](../apps/web/src/telement/ThreadsMenus.test.browser.ts), [threads.spec.ts](../apps/web/playwright/e2e/threads/threads.spec.ts).

**On phones:**

- The empty text reads "Long-press a message and choose “Reply in thread”." (iOS may say "Touch and hold"), and the thread list's menu opens on long press.
- Telegram has no threads in ordinary groups. A thread is drawn as a chat of its own, with the room's message layout, wallpaper and composer, like Telegram's comments view.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-005 Room header buttons

**What:** The room header holds Search messages, Threads, Room info and People buttons beside the call buttons, all as 36px buttons with outline icons; an open pane's button shows an accent glyph.

**Behavior:**

- Layout: 64px tall, 12px from both ends; the avatar 12px from the start, top and bottom; 12px between items. The room's name runs up to the gap before the first button. Only the buttons react to hover, not the header.
- Button order: module buttons; the call's guest link while viewing a call; the call buttons, or Join while a call is on that the user hasn't joined; a video room's chat toggle; Search messages; Threads; Notifications (labs `feature_notifications`); Room info; the People face pile (not in DMs).
- Buttons are 36px with 24px outline icons (video-call, voice-call, search, threads, info, notifications, chat). A button whose pane, call or menu is open draws its glyph in the accent without a fill, also on the gray hover fill; in forced colors it gets an outline.
- Search messages: tooltip "Search messages"; toggles the in-room search bar (TL-TML-028) and is announced as expanded while it is open.
- Threads: tooltip "Threads", with upstream's unread dot:
    - in the accent when any of the room's threads has unread notifications or mentions, by the server's count for each thread;
    - else in `--cpd-color-icon-primary` when a thread the app has loaded ends in unread messages that don't notify. The user's own messages, deleted and hidden ones, edits, reactions and events without a message of their own (membership, call answers and hang-ups, addresses, server rules, live location updates) don't count;
    - none in a muted chat.
- Room info: tooltip "Room info", or "Space info" in a space (TL-ROM-009). The name area also opens it; its focus ring is row-shaped, 8px from the header's top and bottom, 8px past the sides, 8px radius.
- People face pile: a 36px pill with up to three 20px avatars 8px from its top, bottom and start, then the compact member count, labeled "N members"; the count turns accent semibold while the People pane is open.
- Calls:
    - "Video call" and "Voice call" are each named by their tooltip, or by the button's own reason when the call can't start. Tooltips keep clear of the hover circle.
    - With several ways to call (Element Call, Jitsi, legacy), each button opens a menu, "Video call using" or "Voice call using" (upstream).
    - In a connected call the video button minimizes or maximizes the call, or pops it out to picture-in-picture where available, and the voice button is hidden. In a call's lobby the button closes the lobby.
    - Video rooms have no call buttons; their chat toggle opens the room's chat as a pane.

**Data and interop:** None (local presentation only). New string `telement|search|search_messages`.

**Settings:** None.

**Desktop reference:**

- [RoomHeader.tsx](../apps/web/src/components/views/rooms/RoomHeader/RoomHeader.tsx), [VideoRoomChatButton.tsx](../apps/web/src/components/views/rooms/RoomHeader/VideoRoomChatButton.tsx), [ToggleableIcon.tsx](../apps/web/src/components/views/rooms/RoomHeader/toggle/ToggleableIcon.tsx), [_RoomHeader.pcss](../apps/web/res/css/views/rooms/_RoomHeader.pcss)
- TELEMENT.md [Radius and spacing](../TELEMENT.md#radius-and-spacing) (Headers and viewers).
- Tests: [RoomHeader.test.tsx](../apps/web/src/components/views/rooms/RoomHeader/RoomHeader.test.tsx), [Headers.test.browser.ts](../apps/web/src/telement/Headers.test.browser.ts), [room-header.spec.ts](../apps/web/playwright/e2e/room/room-header.spec.ts).

**On phones:**

- The bar fits two or three actions. Decided (open question 44): the title and avatar open Room info; the bar shows the call button and an overflow menu with Search, Threads and People. Telegram for iOS shows the name in the middle and the avatar at the end, with calls and search in the info page and its "…" menu; Telegram for Android shows a call button and a "⋮" menu.
- Recommended: calls use the system's picture-in-picture.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-006 Room header encryption status

**What:** Because Telement's composer shows no encryption indicators (TL-CMP-001), the room header shows them all: a gray lock for unencrypted rooms and, in encrypted group rooms, whether the members are verified.

**Behavior:**

- After the room's name, in this order:
    - DMs: the person's custom status text (TL-ROM-019), then upstream's verified shield or untrusted warning.
    - Public group rooms: a globe.
    - Encrypted rooms with shared history: a 16px history icon, tooltip from `room|header|shared_history_tooltip`; world-readable ones: a 16px solid user-profile icon, tooltip from `room|header|world_readable_history_tooltip`.
    - Any unencrypted room: a 16px "lock off" icon, tooltip "Messages in this room are not end-to-end encrypted".
    - Encrypted group rooms whose members are all verified: a 16px green verified shield, tooltip "Verified"; with an unverified identity: a 16px solid error icon in the warning color, tooltip "Untrusted".
    - Nothing while the encryption state is unknown, nor for an encrypted group room in the normal state.
- Screen readers read the name and these icons' labels as the description of the header's "Room info" button, which holds them.
- Status icons that aren't actions are gray (`icon-secondary`), the globe and history icons included.
- In an encrypted room, the user's own message that is queued, encrypting, sending, failed or cancelled carries no encryption shield, as it is encrypted only when its turn to send comes.

**Data and interop:** None (local presentation only).

**Settings:** None.

**Desktop reference:**

- [RoomEncryptionStatusIcon.tsx](../apps/web/src/telement/room/RoomEncryptionStatusIcon.tsx), [RoomHeader.tsx](../apps/web/src/components/views/rooms/RoomHeader/RoomHeader.tsx), [EventTileE2eState.ts](../apps/web/src/viewmodels/room/timeline/event-tile/EventTileE2eState.ts)
- TELEMENT.md [One emoji / stickers / GIF drawer and the composer](../TELEMENT.md#one-emoji--stickers--gif-drawer-and-the-composer) (Layout).
- Tests: [RoomEncryptionStatusIcon.test.tsx](../apps/web/src/telement/room/RoomEncryptionStatusIcon.test.tsx), [RoomHeader.test.tsx](../apps/web/src/components/views/rooms/RoomHeader/RoomHeader.test.tsx).

**On phones:**

- The icons sit after the title in the top bar. A tap or long press on one can show its tooltip's text.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-007 Pinned messages banner and card

**What:** Pinned messages keep Element's banner and list, restyled after Telegram: a banner on the header's edge with a tilted pin, and a list whose "Unpin all messages" is a row docked at its bottom.

**Behavior:**

- "Pin" and "Unpin" are in the message menu (TL-TML-019); a pinned message in bubbles shows the tilted pin before its time (TL-TML-010).
- Banner, under the room header and the message player pane (TL-MED-023):
    - 12px side padding, so its accent position line sits under the header's avatar.
    - The pin is 16px, tilted 45° (−45° right to left), in a 20px box.
    - Hovering the message it shows fills the banner with the rows' hover gray, a step deeper while pressed; its accent title then takes the accent's step for gray.
    - A click jumps to the pinned message, highlighted, and records the jump, so jump to bottom first offers "Back to where you were" (TL-TML-024); the banner then moves on to the next pin.
    - Its end button, "View all" or "Close list", opens or closes the Pinned messages page of Room info.
- Pinned messages card:
    - Title "1 pinned message", "N pinned messages" or, with none, "Pinned messages".
    - Each pin: the sender's 32px avatar, the name 8px after it, and a "…" menu as a 24px icon in a 36px button that hangs 6px above and below the sender's line, so it doesn't move the text. "View in timeline" jumps as the banner does.
    - Pictures and round video messages are at most 150px (TL-MED-018).
    - Empty: title "Pin important messages so that they can be easily discovered", description "Right-click a message and choose “Pin” to add it here.".
    - "Unpin all messages", for people who may unpin: a full-width row docked at the bottom under the scrolling list, as tall as the one-line composer beside it (51px at the default font size, growing with it), with a 1px line above it and an accent 15px semibold label. It fills gray on hover and press, its label then in the accent's step for gray, with its focus ring inside.
    - Its confirmation is a 400px dialog, "Unpin all messages?", "Make sure that you really want to remove all pinned messages. This action can’t be undone.", ending in Cancel, then Continue in red (TL-FND-037).

**Data and interop:** Upstream: the room state event `m.room.pinned_events` with `{"pinned": ["$eventId", …]}`, which needs the power level to send it. Unpin all writes an empty `pinned` list. New string `telement|right_panel|pinned_messages|empty_description`; `right_panel|pinned_messages|header` is overridden.

**Settings:** None.

**Desktop reference:**

- [PinnedMessageBanner.tsx](../apps/web/src/components/views/rooms/PinnedMessageBanner.tsx), [PinnedMessagesCard.tsx](../apps/web/src/components/views/right_panel/PinnedMessagesCard.tsx), [PinnedEventTile.tsx](../apps/web/src/components/views/rooms/PinnedEventTile.tsx), [UnpinAllDialog.tsx](../apps/web/src/components/views/dialogs/UnpinAllDialog.tsx), [_PinnedMessageBanner.pcss](../apps/web/res/css/views/rooms/_PinnedMessageBanner.pcss), [_PinnedMessagesCard.pcss](../apps/web/res/css/views/right_panel/_PinnedMessagesCard.pcss)
- TELEMENT.md [Radius and spacing](../TELEMENT.md#radius-and-spacing) (Right panel), [Video messages](../TELEMENT.md#video-messages-round-video-notes).
- Tests: [PinnedMessageBanner.test.tsx](../apps/web/src/components/views/rooms/PinnedMessageBanner.test.tsx), [PinnedMessagesCard.test.tsx](../apps/web/src/components/views/right_panel/PinnedMessagesCard.test.tsx), [UnpinAll.test.browser.ts](../apps/web/src/telement/right-panel/UnpinAll.test.browser.ts), [PinnedBanner.test.browser.ts](../apps/web/src/telement/PinnedBanner.test.browser.ts), [pinned-messages.spec.ts](../apps/web/playwright/e2e/pinned-messages/pinned-messages.spec.ts).

**On phones:**

- The empty text says "Long-press a message and choose “Pin” to add it here.".
- Recommended: the Unpin all row is as tall as the composer bar and clears the bottom safe area, and its confirmation is a system alert with Cancel and a red "Unpin all" (Desktop's button says "Continue").
- Telegram's phone apps have the same model (not checked in their current versions): the bar, whose tap jumps to the pin and moves on to the previous one, a button that lists all pins, and "Unpin All Messages" at the bottom of that list.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-008 Space panel

**What:** The space panel (the column of spaces at the far start) takes the chat list's selection plate, after Telegram's folder sidebar, and a user menu that keeps clear of the space badges.

**Behavior:**

- Hovering a space, or opening its "…" menu, fills it in the chat list's hover gray; pressing fills it a step deeper. Pressing its "…" presses only that.
- The selected space is the selected chat's solid plate (TL-LST-005), its name and icons white. Its unread badge is inverted: white with digits in the plate's color, ringed in the plate's color in light themes and in the panel's color in dark themes.
- Home, the other meta spaces and "+" (Create a space) draw 24px icons in 32px tiles. The "+" is in the secondary icon gray, darkening on hover.
- Counters are the chat list's 20px badges with 11px digits and a 2px ring in the panel's color cut out of the avatar, 2px inside its corner. Unlike the chat list's, they don't grow with the font size, as the tiles don't.
- The user avatar (36px) is centered in the 68px collapsed panel, 16px from its edge, with a 40px circle in the hover gray on hover and while its menu is open (the pressed fill while pressed); its focus ring goes around the avatar.
- The user menu opens at the collapsed panel's edge, clear of the space badges, and hides the display name it would cover. The name, status (TL-ROM-019) and Matrix ID sit 4px apart, the ID drawn as typed; its rows are the app's 32px menu rows with 16px icons. It has no Feedback item (TL-FND-017).
- The Threads and Settings rows under the spaces end where the spaces' highlights end; collapsed, their circles stay centered. Settings opens Settings directly (TL-SET-008).
- The first space's focus ring and badge aren't clipped, and a space scrolled into view by the keyboard stays 16px clear of the fades.
- A space opens as the primary mouse button goes down (TL-LST-017); buttons with their own action, such as "+", act on click.
- The context menus use the app's menu geometry (TL-FND-035).

**Data and interop:** None (local presentation only).

**Settings:** Upstream's Sidebar settings (which spaces to show, "Show all rooms" in Home), as switches (TL-SET-018).

**Desktop reference:**

- [_SpacePanel.pcss](../apps/web/res/css/structures/_SpacePanel.pcss), [SpacePanel.tsx](../apps/web/src/components/views/spaces/SpacePanel.tsx), [SpaceTreeLevel.tsx](../apps/web/src/components/views/spaces/SpaceTreeLevel.tsx), [UserMenu.tsx](../packages/shared-components/src/menus/UserMenu/UserMenu.tsx), [tokens.css](../packages/shared-components/src/telement/tokens.css)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Room list rows, Opening chats, Settings button), [Radius and spacing](../TELEMENT.md#radius-and-spacing) (Space panel).
- Tests: [SpacePanel.test.browser.ts](../apps/web/src/components/views/spaces/SpacePanel.test.browser.ts), [SpacePanel.test.tsx](../apps/web/src/components/views/spaces/SpacePanel.test.tsx), [UserMenuInsets.test.tsx](../packages/shared-components/src/menus/UserMenu/UserMenuInsets.test.tsx), [spaces.spec.ts](../apps/web/playwright/e2e/spaces/spaces.spec.ts).

**On phones:**

- Decided (open question 17): spaces are a horizontal tab strip over the chat list, as Telegram's phone apps show folders, the selected tab in the selection color with an inverted badge. Counters on the tabs should keep a fixed size at large text sizes, or the strip overflows.
- A space opens on tap, and its menu on long press.
- Tablets can keep a narrow space column.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-009 Space info

**What:** "Space info" in a space's menus and on its home shows the space's own room info (topic, settings, Report room) beside the space's home, from any room.

**Behavior:**

- "Space info" (info icon) sits right under "Space home" in the space panel's context menu and the chat list header's space menu. It opens the space's home with Room info for the space beside it, replacing the space's People pane or keeping Room info open.
- The space's home has a Space info button (24px info icon, 36px) between Invite and Settings, which opens and closes the pane, reads whether it is open and shows an accent icon while it is. Escape in the pane returns the focus to it.
- The pane shows the space's avatar, name, address, badges and topic, then Invite; Copy link and Settings; Report room and Leave room. It has none of Room info's items about messages (Pinned messages, Files, Extensions, Polls, Export chat), no Pin to top, as spaces aren't in the chat list, and no encryption badge.
- For a space, the pane and its header buttons are titled "Space info" instead of "Room info". Settings opens the space's own settings (TL-SET-025) and shows only to someone who may change them. Leave room asks which of the space's rooms to leave with it (TL-ROM-017).
- The chat list header's space menu: Space home, Space info, Invite, Preferences, Space settings. The space's name is its accessible name, not a title row.
- The space panel's context menu: Space home, Space info, Invite, Explore rooms (or "Manage & explore rooms"), Preferences, developer tools when enabled, Settings, Leave space; then, under a separator, a group titled "Add" (a 32px row in 13px semibold secondary text) with Room, Video room (where video rooms are on) and Space.

**Data and interop:** None (local presentation only). New strings `telement|space_menu|space_info`, `telement|right_panel|space_info`.

**Settings:** None.

**Desktop reference:**

- [showSpaceInfo.ts](../apps/web/src/telement/spaces/showSpaceInfo.ts), [SpaceContextMenu.tsx](../apps/web/src/components/views/context_menus/SpaceContextMenu.tsx), [SpaceMenuView.tsx](../packages/shared-components/src/room-list/RoomListHeaderView/menu/SpaceMenuView.tsx), [getRoomInfoTitle.ts](../apps/web/src/telement/right-panel/getRoomInfoTitle.ts), [SpaceRoomView.tsx](../apps/web/src/components/structures/SpaceRoomView.tsx) (the button), [RoomSummaryCardView.tsx](../apps/web/src/components/views/right_panel/RoomSummaryCardView.tsx) (the pane)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Side panes).
- Tests: [SpaceContextMenu.test.tsx](../apps/web/src/components/views/context_menus/SpaceContextMenu.test.tsx), [SpaceMenuView.test.tsx](../packages/shared-components/src/room-list/RoomListHeaderView/menu/SpaceMenuView.test.tsx), [SpaceRoomView.test.tsx](../apps/web/src/components/structures/SpaceRoomView.test.tsx), [RoomSummaryCardView.test.tsx](../apps/web/src/components/views/right_panel/RoomSummaryCardView.test.tsx).

**On phones:**

- Space info is the space's own screen, reached from its long-press menu or a tap on its header.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-010 Empty space home

**What:** A space with no rooms shows the shared empty state instead of an empty list, offering to add or create rooms to people who may.

**Behavior:**

- Shown under the space home's header when the space has no rooms besides itself, there is no search text, nothing more can be loaded and there is no error.
- The panel-size empty state (TL-FND-038), centered, its tile 44px below the header's buttons: the room icon in a 56px tile, the title "No rooms yet", then:
    - for people who may add rooms: "Add an existing room or create a new one." with two secondary 36px buttons stacked at the text's width, "Add existing room" (plus icon) and "New room" (room icon, only where creating rooms is allowed);
    - for others: "Rooms added to this space will appear here.", without buttons.
- The bulk buttons (Remove, Mark as suggested) are hidden while the list has no rooms to select. A search that finds nothing says "No results", also without them.
- New room creates the room in the space and refreshes the list.

**Data and interop:** Upstream's space hierarchy (`m.space.child`, `m.space.parent`). New strings `telement|space_home|empty_title`, `empty_description`, `empty_description_no_rights`.

**Settings:** None.

**Desktop reference:**

- [SpaceHomeEmptyState.tsx](../apps/web/src/telement/spaces/SpaceHomeEmptyState.tsx), [SpaceHierarchy.tsx](../apps/web/src/components/structures/SpaceHierarchy.tsx)
- TELEMENT.md [Radius and spacing](../TELEMENT.md#radius-and-spacing) (Empty states).
- Tests: [SpaceHierarchy.test.tsx](../apps/web/src/components/structures/SpaceHierarchy.test.tsx), [SpaceHome.test.browser.ts](../apps/web/src/telement/SpaceHome.test.browser.ts).

**On phones:**

- The buttons span the screen's width.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-011 Create a space as a popover

**What:** "Create a space" opens as a popover beside the space panel's "+" button rather than a dimming modal, laid out like a dialog.

**Behavior:**

- 480px wide, or less in a narrow window; 4px from the panel's end, level with the "+", moved up as far as needed to stay 8px from the window's edges, scrolling inside when the window is too short. It follows the button as the window resizes.
- It dims nothing, and the macOS title bar still drags the window.
- Escape or a click outside closes it at either step; it has no close button. While it is open the "+" is labeled "Cancel" (upstream).
- 24px content edges, a 20px semibold title 16px from the top, corners of 8px plus 24px.
- Step 1, "Create a space": an explainer, two option cards as wide as the content, "Public" and "Private" (15px semibold titles, outlined in the field border color), then "Search for public spaces" where the server supports it.
- Step 2: a back chevron 16px from the top and start, the title 8px after it ("Your public space" or "Your private space"), the form (avatar, name, address for public spaces, topic) and "Create" as a primary button at the end.

**Data and interop:** Upstream space creation (`m.room.create` with `type: "m.space"`, and the join rule and visibility chosen).

**Settings:** None.

**Desktop reference:**

- [SpaceCreateMenu.tsx](../apps/web/src/components/views/spaces/SpaceCreateMenu.tsx), [usePlacementBesideSpacePanel.ts](../apps/web/src/telement/spaces/usePlacementBesideSpacePanel.ts), [_SpaceCreateMenu.pcss](../apps/web/res/css/views/spaces/_SpaceCreateMenu.pcss)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Create a space).
- Tests: [SpaceCreateMenu.test.tsx](../apps/web/src/components/views/spaces/SpaceCreateMenu.test.tsx), [SpaceCreateMenu.test.browser.ts](../apps/web/src/components/views/spaces/SpaceCreateMenu.test.browser.ts).

**On phones:**

- The two steps are a sheet, or a full-screen dialog on Android. Swiping the sheet down or going back closes it.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-012 Explore rooms

**What:** Explore rooms (the search dialog's public rooms filter) lists public rooms as Telegram-style two-line rows and never shows a raw room ID.

**Behavior:**

- Each public room or space is a 52px row: a 36px avatar 8px from the row's edges, the name over the room's canonical alias. A room without an alias shows no second line, rather than its `!roomId:server`, also to screen readers.
- The "Suggestions" title above the public rooms is hidden while the search finds none without an error, but still names the group for assistive technologies; the server picker stays at the end of the line.
- Results share the search dialog's selection (TL-ROM-013).

**Data and interop:** Upstream room directory (`/publicRooms`) on the servers in the server picker; Desktop's config lists `matrix.org` and `gitter.im` (`room_directory.servers`).

**Settings:** None.

**Desktop reference:**

- [PublicRoomResultDetails.tsx](../apps/web/src/components/views/dialogs/spotlight/PublicRoomResultDetails.tsx), [SpotlightDialog.tsx](../apps/web/src/components/views/dialogs/spotlight/SpotlightDialog.tsx), [config.json](../apps/desktop/telement/release/config.json)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Explore rooms).
- Tests: [PublicRoomResultDetails.test.tsx](../apps/web/src/components/views/dialogs/spotlight/PublicRoomResultDetails.test.tsx), [SpotlightDialog.test.browser.ts](../apps/web/src/components/views/dialogs/spotlight/SpotlightDialog.test.browser.ts), [room-directory.spec.ts](../apps/web/playwright/e2e/room-directory/room-directory.spec.ts).

**On phones:**

- A full-screen search with the same rows as the chat list search's public rooms (TL-LST-020); the server picker can be a menu in the top bar.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-013 Search dialog (Ctrl/Cmd+K)

**What:** Element's search dialog stays on Ctrl/Cmd+K as Telegram's quick switcher, with the chat list's room menu, one shared highlight for the pointer and the keyboard, and a recently viewed strip that scrolls sideways.

**Behavior:**

- Ctrl+K (Cmd+K on macOS) opens it; the chat list's own search field is separate (TL-LST-019).
- A room result's "…" opens the chat list's room menu, Notifications submenu included (TL-LST-014), without opening the room; the result has no bell of its own. A space result keeps the space menu (TL-ROM-009).
- Moving the pointer over an option selects it, so only the selected option is filled, Enter opens the option under the pointer, and the arrow keys continue from there.
- Public rooms: TL-ROM-012.
- Recently viewed: the rooms viewed lately other than the open one, as 58px tiles in one row without a scrollbar. A trackpad or the mouse wheel scrolls it sideways, until it reaches its end; Shift and Ctrl keep their browser meaning. The arrow keys move through it; it isn't a Tab stop. The section is left out when empty.
- Avatars show no offline notch (TL-FND-045). Sticker pack rooms are never results (TL-LST-023).
- The keyboard hint draws the arrow keys as icons in square keys.
- Size: 60vw, at most 704px, with a 16px inset and corners concentric with its options.

**Data and interop:** Upstream data, shared with the chat list search (TL-LST-020):

- Recently viewed is upstream's breadcrumbs (the `breadcrumb_rooms` setting): global account data `im.vector.setting.breadcrumbs` with `{"recent_rooms": ["!roomId", …]}`, read from the legacy `im.vector.riot.breadcrumb_rooms` (`{"rooms": […]}`) when the new type is missing.
- Recent searches are `SpotlightSearch.recentSearches`.

**Settings:** None.

**Desktop reference:**

- [SpotlightDialog.tsx](../apps/web/src/components/views/dialogs/spotlight/SpotlightDialog.tsx), [RoomResultContextMenus.tsx](../apps/web/src/components/views/dialogs/spotlight/RoomResultContextMenus.tsx), [scrollSidewaysOnWheel.ts](../packages/shared-components/src/telement/core/scrollSidewaysOnWheel.ts), [_SpotlightDialog.pcss](../apps/web/res/css/views/dialogs/_SpotlightDialog.pcss)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Chat list search, Keyboard).
- Tests: [SpotlightDialog.test.tsx](../apps/web/src/components/views/dialogs/spotlight/SpotlightDialog.test.tsx), [RoomResultContextMenus.test.tsx](../apps/web/src/components/views/dialogs/spotlight/RoomResultContextMenus.test.tsx), [scrollSidewaysOnWheel.test.ts](../packages/shared-components/src/telement/core/scrollSidewaysOnWheel.test.ts), [spotlight.spec.ts](../apps/web/playwright/e2e/spotlight/spotlight.spec.ts).

**On phones:**

- There is no quick switcher: the chat list search covers it (TL-LST-019, TL-LST-020), with its recent chats strip on top, like Telegram's row of frequent chats. Its room results open the room menu on long press.
- With a hardware keyboard, Cmd/Ctrl+K focuses the chat list search.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-014 Forward and New message dialogs

**What:** The Forward dialog, the New message (start chat) and invite dialogs and Add existing rooms share Telegram-like 52px two-line rows with 36px avatars; Forward sends with a paper plane on the selected row.

**Behavior:**

- Forward (640px list dialog, 24px content edge):
    - Rows: 52px, the 36px avatar 8px from the row's start, top and bottom, the room's name (15px) over its details, such as its space (13px secondary), the highlight reaching 8px outside the content edge.
    - The pointer and the arrow keys move one selection, as in the search dialog (TL-ROM-013), and the keyboard focus goes with it. Only the selected row is filled (the pressed fill); Enter sends to it.
    - The send button is a 36px circle around a 24px accent paper plane (mirrored right to left), named "Send". With a pointer it shows only on the selected or focused row; keyboard and screen reader users always have it. After sending, the row's state ("Sent", or the failure) takes its place and stays.
    - The message preview above the list can't be focused or acted on, and is drawn in the timeline's layout.
    - It lists only joined rooms that aren't spaces or sticker pack rooms (TL-LST-023).
- New message (Element's Start chat, from the compose menu, TL-LST-018):
    - Titled "New message". 640px wide; as tall as its content up to 600px, fixed at 600px while it lists suggestions or shows the invites' progress.
    - Suggestions are the same rows, without dividers; section headers 13px semibold secondary; addresses drawn as typed. The Go button stays beside the editor's first row as the picked people wrap.
    - Inviting people to a room uses the same rows.
- Add existing rooms (to a space): the same rows under a 19.5px heading line, ending in the shared footer (TL-FND-037) with its prompt at the start and "Add" as a text button, disabled until a room is chosen. A click anywhere on a row, or on one of Leave space's (TL-ROM-017), ticks or unticks its checkbox. Sticker pack rooms are left out.

**Data and interop:** Upstream: forwarding sends the message's content again as a new event in the chosen room, without `m.relates_to` and with `m.mentions` computed again from its text, so without the forwarding user or a quoted sender. Telement also leaves out `com.beeper.per_message_profile` and `m.per_message_profile`, which would show the original sender's name and picture, and `fi.mau.double_puppet_source`, by which a mautrix bridge drops a message as its own; the sharer's own location, static or a live one's position, becomes an `m.pin` without its description; New message creates a DM (`m.direct` account data) or reuses one; invites are `m.room.member` with `membership: "invite"`.

**Settings:** None.

**Desktop reference:**

- [ForwardDialog.tsx](../apps/web/src/components/views/dialogs/ForwardDialog.tsx), [_ForwardDialog.pcss](../apps/web/res/css/views/dialogs/_ForwardDialog.pcss), [InviteDialog.tsx](../apps/web/src/components/views/dialogs/InviteDialog.tsx), [_InviteDialog.pcss](../apps/web/res/css/views/dialogs/_InviteDialog.pcss), [AddExistingToSpaceDialog.tsx](../apps/web/src/components/views/dialogs/AddExistingToSpaceDialog.tsx)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Keyboard, English text).
- Tests: [ForwardDialog.test.tsx](../apps/web/src/components/views/dialogs/ForwardDialog.test.tsx), [InviteDialog.test.tsx](../apps/web/src/components/views/dialogs/InviteDialog.test.tsx), [AddExistingToSpaceDialog.test.tsx](../apps/web/src/components/views/dialogs/AddExistingToSpaceDialog.test.tsx), [Dialogs.test.browser.ts](../apps/web/src/telement/Dialogs.test.browser.ts), [invite-dialog.spec.ts](../apps/web/playwright/e2e/invite/invite-dialog.spec.ts).

**On phones:**

- Forward is a sheet with a search field: a tap selects a chat, then a paper plane button sends, as in Telegram, which also lets the user pick several chats.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-015 Report dialogs

**What:** Report message and Report room share one form: the reason in the shared field (TL-FND-039), help under it, and the extra option as a switch row.

**Behavior:**

- Report message: a multi-line field labeled "Reason" on its top border, then a switch row "Ignore user", off by default, with the help "Hide all current and future messages from this user.".
- Report room: a field labeled "Describe the reason", the help "Report this chat to your account provider. If the messages are encrypted, your account provider will not be able to read them." 4px under it in 13px secondary text, then the switch row "Leave room".
- Each part sits 16px under the one before; an error sits 4px under the field or help.
- Both end in the shared footer with Cancel and "Send report".
- Declining an invitation shares the field: under the switches "Ignore user" and "Report room", it is disabled until "Report room" is on.

**Data and interop:** Upstream: Report message calls `POST /rooms/{roomId}/report/{eventId}` (score −100, the reason) and, with the switch on, adds the sender to `m.ignored_user_list`; Report room calls `POST /rooms/{roomId}/report` with the reason (MSC4151) and, with the switch on, leaves the room.

**Settings:** None.

**Desktop reference:**

- [ReportEventDialog.tsx](../apps/web/src/components/views/dialogs/ReportEventDialog.tsx), [ReportRoomDialog.tsx](../apps/web/src/components/views/dialogs/ReportRoomDialog.tsx), [_ReportRoomDialog.pcss](../apps/web/res/css/views/dialogs/_ReportRoomDialog.pcss)
- Tests: [ReportEventDialog.test.tsx](../apps/web/src/components/views/dialogs/ReportEventDialog.test.tsx), [ReportRoomDialog.test.tsx](../apps/web/src/components/views/dialogs/ReportRoomDialog.test.tsx).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-016 Poll history dialog

**What:** Room info's Polls opens the poll history dialog, which replaces the room settings' Polls tab (TL-SET-023) and filters with the chat list's chips.

**Behavior:**

- A 640px list dialog (TL-FND-036) titled "Polls", the list starting 16px under the title.
- Filter: "Active polls" and "Past polls" as 28px chips (outlined, 8px apart, the selected one filled), 20px above the polls.
- Each poll is marked with a 16px poll icon in the secondary icon gray.
- Opening a poll shows its detail with a heading and the way back to the list (upstream).

**Data and interop:** Upstream: reads `m.poll.start` (`org.matrix.msc3381.poll.start`) events and their responses and ends from the room's timeline (TL-ROM-021).

**Settings:** None.

**Desktop reference:**

- [PollHistoryDialog.tsx](../apps/web/src/components/views/dialogs/PollHistoryDialog.tsx), [PollHistory.tsx](../apps/web/src/components/views/polls/pollHistory/PollHistory.tsx), [_PollListItem.pcss](../apps/web/res/css/components/views/dialogs/polls/_PollListItem.pcss)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Settings tabs).
- Tests: [PollHistory.test.tsx](../apps/web/src/components/views/polls/pollHistory/PollHistory.test.tsx), [Dialogs.test.browser.ts](../apps/web/src/telement/Dialogs.test.browser.ts), [polls.spec.ts](../apps/web/playwright/e2e/polls/polls.spec.ts).

**On phones:**

- A screen pushed from Room info instead of a dialog.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-017 Leave dialogs

**What:** Leaving a room or a space asks "Leave <name>?" without quotes, and Leave room and Leave space are red rows wherever they appear.

**Behavior:**

- The confirmations are titled "Leave %(roomName)s?" and "Leave %(spaceName)s?", as is the space leave dialog.
- The room confirmation keeps upstream's warnings (the last person here, the only administrator or moderator, a private or restricted room that can't be rejoined without an invite) and its "Leave" button, red when there is a warning, in the shared footer (TL-FND-037).
- The space leave dialog is a 480px form as tall as its content: its list of rooms to leave too scrolls between the title and the footer, and neither it nor "Leave all rooms" includes sticker pack rooms (TL-LST-023); its notes are 13px with the icon on the first line; its primary button is red.
- Leave room and Leave space are red text rows alone on their card in room and space settings (TL-SET-005, TL-SET-023, TL-SET-025), red rows in Room info (TL-ROM-002), and the last, red item of the chat list's menus (TL-LST-014).

**Data and interop:** Upstream leaving (`m.room.member` with `membership: "leave"`). Overridden strings: `leave_room_dialog|leave_room_title`, `leave_room_dialog|leave_space_title`, `space|leave_dialog_title`.

**Settings:** None.

**Desktop reference:**

- [overrides.en.json](../apps/web/src/telement/i18n/overrides.en.json), [MatrixChat.tsx](../apps/web/src/components/structures/MatrixChat.tsx) (the room confirmation), [LeaveSpaceDialog.tsx](../apps/web/src/components/views/dialogs/LeaveSpaceDialog.tsx), [_LeaveSpaceDialog.pcss](../apps/web/res/css/views/dialogs/_LeaveSpaceDialog.pcss)
- TELEMENT.md [Changing upstream code](../TELEMENT.md#changing-upstream-code) (Strings).
- Tests: [englishOverrides.test.ts](../apps/web/src/telement/i18n/englishOverrides.test.ts), [LeaveSpaceDialog.test.tsx](../apps/web/src/components/views/dialogs/LeaveSpaceDialog.test.tsx).

**On phones:**

- The room confirmation is the system's destructive alert, with Element's wording and warnings rather than Telegram's "Leave group" and "Delete and leave".

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-018 Widgets and Element Call

**What:** Element Call and widgets work as in Element, minus everything that reports to Element: no analytics, crash reporting or bug report settings reach Element Call, and its bug report capability is refused without asking.

**Behavior:**

- Element Call is embedded in the app (Desktop: `@element-hq/element-call-embedded`, brand "Element Call"). It is passed none of `posthogUserId`, `posthogApiHost`, `posthogApiKey`, `sentryDsn`, `sentryEnvironment` and `rageshakeSubmitUrl`, on any platform (TL-DAT-019).
- Element Call still asks for the capability to exchange bug report requests. Telement refuses it without a permission prompt, which would otherwise hold up every call.
- Beside a call or a maximized widget the room's chat is a pane. A link, a search result or the player's title opens it at the message, highlighted (TL-TML-023). When it is closed and opened again, it is at the bottom, with the composer's text and reply as they were.
- `io.element.performance_metric` events are not sent into rooms (TL-DAT-015).
- Widget permission prompt: the "Remember my selection for this widget" switch on its own line, above the shared footer with "Decline all" and "Approve" (TL-FND-037).
- A widget's own dialog and the screen sharing picker are 640px wide.
- Element's integration-manager sticker picker widget (`m.stickerpicker`) is gone, with its automatic approvals and its "open the integration manager" action (TL-STK-001). Room widgets granted the capability to send `m.sticker` still can.
- Jitsi: preferred domain `meet.element.io` (upstream's default, kept for now). It is told only "light" or "dark" as the theme, and its logs aren't collected.
- Video rooms and Element Call video rooms are enabled in Desktop's config (`feature_video_rooms`, `feature_element_call_video_rooms`), as in Element's.
- An incoming call shows its toast in the chat list (TL-LST-016) and rings, unless this device is silenced (TL-NTF-001): then it only shows the toast.
- Being connected to an Element Call or Jitsi call sets the status "On a call" (TL-ROM-019).

**Data and interop:** Refused capabilities: `org.matrix.msc2762.send.event:org.matrix.rageshake_request` and `org.matrix.msc2762.receive.event:org.matrix.rageshake_request`. Element Call is upstream MatrixRTC (call member state events) and interoperates with other Element Call clients, but not with Element Classic's Jitsi calls. Config: Desktop sets neither `jitsi` nor `element_call`, so upstream's defaults apply (`jitsi.preferred_domain` `meet.element.io`, `element_call.brand` "Element Call").

**Settings:** None. Calls follow Settings › Voice & video (TL-SET-020).

**Desktop reference:**

- [ElementWidgetDriver.ts](../apps/web/src/stores/widgets/ElementWidgetDriver.ts) (`BUG_REPORT_CAPABILITIES`), [Call.ts](../apps/web/src/models/Call.ts), [WidgetMessaging.ts](../apps/web/src/stores/widgets/WidgetMessaging.ts), [TimelineCard.tsx](../apps/web/src/components/views/right_panel/TimelineCard.tsx) (the chat beside a call), [WidgetCapabilitiesPromptView.tsx](../packages/shared-components/src/widgets/WidgetCapabilitiesPromptView/WidgetCapabilitiesPromptView.tsx), [jitsi/index.ts](../apps/web/src/vector/jitsi/index.ts), [SdkConfig.ts](../apps/web/src/SdkConfig.ts), [config.json](../apps/desktop/telement/release/config.json)
- TELEMENT.md [Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home) (Element Call and timing metrics).
- Tests: [ElementWidgetDriver.test.ts](../apps/web/src/stores/widgets/ElementWidgetDriver.test.ts), [Call.test.ts](../apps/web/src/models/Call.test.ts), [WidgetCapabilitiesPromptView.test.tsx](../packages/shared-components/src/widgets/WidgetCapabilitiesPromptView/WidgetCapabilitiesPromptView.test.tsx), [element-call.spec.ts](../apps/web/playwright/e2e/voip/element-call.spec.ts).

**On phones:**

- Recommended: ringing and calls in progress use the system's call screen. A silenced device shows the call without ringing (TL-NTF-001).
- Room widgets and their permission prompt are Desktop-only until a port adds them. Jitsi conferences stay Desktop-only.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-019 Presence and custom status

**What:** People's presence and custom status show as in Element, with Telegram's rule that offline people have no presence mark. Every app reads and writes the custom status (MSC4426) in the same profile fields.

**Behavior:**

- Presence (TL-FND-045): only people who are online, away (`unavailable`) or busy get a dot or notch (the member list also marks Element's `io.element.unreachable`), in the chat list, DM avatars, the room header, the member list, the search dialog and other dialogs. Offline and unknown presence show nothing. Coming online doesn't reload a DM's avatar.
- Custom status (upstream, labs `feature_user_status`, on by default where the server supports MSC4429):
    - An emoji and a text, both required. The form starts on 😄, trims the text and stops typing at 30 graphemes or 256 UTF-8 bytes, whichever comes first, keeping whole graphemes.
    - Reading another client's status: an empty or missing emoji or text counts as no status; the emoji is cut to its first grapheme; text over 256 bytes is cut to its first 256 UTF-16 code units followed by "…".
    - Shown after a DM's name in the room header (TL-ROM-006) and in the chat list; beside senders' names in the timeline and in reply quotes; as the emoji in user pills; in member tiles, profiles, room info and the user menu (TL-ROM-008).
    - While someone is in a call, their status shows "On a call" with 🎧 (from `org.matrix.msc4426.call` with a positive `call_joined_ts`), unless they set a custom status. The app sets and clears its own user's field as it connects to and leaves an Element Call or Jitsi call; legacy 1:1 calls don't set it.
    - Set from the user menu. The form's emoji picker opens with the keyboard focus on its selected category, not its search field; Up reaches the search field. The emoji button keeps its hovered border while the picker is open.
    - The status's emoji goes into the emoji history, which feeds the quick reactions (TL-TML-020).
- Presence is off for matrix.org in Desktop's config (`enable_presence_by_hs_url`), as in Element's.

**Data and interop:** Extended profile fields (MSC4133): `org.matrix.msc4426.status` with `{"emoji": "🌴", "text": "On holiday"}`, and `org.matrix.msc4426.call` with `{"call_joined_ts": 1765900000}` (cleared by deleting the field). Both are synced through MSC4429, which needs the server to advertise `org.matrix.msc4429` or `org.matrix.msc4429.stable` in `/versions`. Presence is upstream `m.presence`; busy is MSC3026's `org.matrix.msc3026.busy` (or `busy`).

**Settings:** Labs "User status" (`feature_user_status`, device, default on, needs MSC4429).

**Desktop reference:**

- [userStatus.ts](../apps/web/src/utils/userStatus.ts), [userStatus.ts (shared)](../packages/shared-components/src/core/userStatus.ts), [SetStatusViewModel.ts](../apps/web/src/viewmodels/status/SetStatusViewModel.ts), [CustomStatusView.tsx](../packages/shared-components/src/status/CustomStatusView.tsx), [CallStatusListener.ts](../apps/web/src/CallStatusListener.ts), [MatrixClientPeg.ts](../apps/web/src/MatrixClientPeg.ts), [PresenceIconView.tsx](../apps/web/src/components/views/rooms/MemberList/tiles/common/PresenceIconView.tsx), [DecoratedRoomAvatarView.tsx](../apps/web/src/components/views/avatars/DecoratedRoomAvatarView.tsx)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Presence, Message menu).
- Tests: [PresenceIconView.test.tsx](../apps/web/src/components/views/rooms/MemberList/tiles/common/PresenceIconView.test.tsx), [CustomStatusView.test.tsx](../packages/shared-components/src/status/CustomStatusView.test.tsx), [presence.spec.ts](../apps/web/playwright/e2e/presence/presence.spec.ts).

**On phones:**

- Telegram's phone apps show "online" or "last seen" under a chat's title and, for Premium users, an emoji status next to the name; Telement shows the custom status after the name and no "last seen", as on Desktop.
- Recommended: the form's emoji picker is the composer's (TL-CMP-007), so the two share their history.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-020 Room creation dialogs

**What:** Creating a room or a subspace uses Element's dialogs, sized and finished like Telement's other dialogs, and a new room's intro lines up with the bubbles.

**Behavior:**

- Create room (from the chat list's compose menu, a space's Add group, or a space home's New room): a 480px form dialog ending in Cancel and Create room. "Show advanced" is an accent disclosure without an underline, with a 20px chevron after its label that turns over (0.1s) while open. Help text is 13px secondary, as wide as the fields.
- Create a subspace: the footer has the prompt "Want to add an existing space instead?" with its "Add existing space" link at the start, then Cancel and Add (TL-FND-037).
- New room intro, at the start of a new room's timeline:
    - The room's avatar is 48px. A topic reads "Topic: <topic>" followed by an "Edit" link.
    - In an unencrypted room the warning card ends with "Enable encryption in settings.", its words a link and its period after the link.
    - The card is centered like the date separators; in the bubble layout the intro starts where message text does, and its card rounds like the bubbles' cards.
- A DM started with an email address that hasn't joined yet says "Waiting for users to join Matrix" and "Once invited users have joined Matrix, you will be able to chat and the room will be end-to-end encrypted", naming Matrix rather than the app.

**Data and interop:** Upstream room creation (presets, join rules, `m.room.encryption` by default for private rooms, the space's `m.space.child`). Strings `telement|room|enable_encryption_prompt`, `telement|room|waiting_for_join_title`, `telement|room|waiting_for_join_subtitle`.

**Settings:** None.

**Desktop reference:**

- [CreateRoomDialog.tsx](../apps/web/src/components/views/dialogs/CreateRoomDialog.tsx), [_CreateRoomDialog.pcss](../apps/web/res/css/views/dialogs/_CreateRoomDialog.pcss), [CreateSubspaceDialog.tsx](../apps/web/src/components/views/dialogs/CreateSubspaceDialog.tsx), [NewRoomIntro.tsx](../apps/web/src/components/views/rooms/NewRoomIntro.tsx), [WaitingForThirdPartyRoomView.tsx](../apps/web/src/components/structures/WaitingForThirdPartyRoomView.tsx), [createRoom.ts](../apps/web/src/createRoom.ts)
- TELEMENT.md [Colors, type and components](../TELEMENT.md#colors-type-and-components) (Dialogs).
- Tests: [CreateRoomDialog.test.tsx](../apps/web/src/components/views/dialogs/CreateRoomDialog.test.tsx), [CreateSubspaceDialog.test.tsx](../apps/web/src/components/views/dialogs/CreateSubspaceDialog.test.tsx), [NewRoomIntro.test.tsx](../apps/web/src/components/views/rooms/NewRoomIntro.test.tsx), [create-room.spec.ts](../apps/web/playwright/e2e/room/create-room.spec.ts).

**On phones:**

- Decided (open question 45): creating a room is a form screen in Element's order (name, topic, privacy, then invites). Telegram's New Group asks for members first, then the name and photo.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-021 Polls

**What:** Polls are Element's MSC3381 polls: started from the paperclip menu, drawn in a bubble with accent controls, and listed in the poll history dialog (TL-ROM-016).

**Behavior:**

- Starting: "Poll" in the paperclip menu (TL-CMP-002) opens the poll creation dialog. It isn't offered in threads; without permission to send poll start events it shows "Permission required" with the reason.
- Creation dialog: ends in Cancel and "Create poll", 8px apart and 24px under the last line of content. An option's remove button fades when disabled; "Add option" keeps the standard disabled look. Upstream's limits: an open (disclosed) or closed (undisclosed) poll, 2 options to start and at most 20, a question and options of at most 340 characters each, sent without spaces at their start and end and without empty options, one answer per vote (`max_selections` 1).
- In the timeline (TL-TML-011, TL-TML-006):
    - The poll is a bubble with the options inside it. The question starts at the bubble's padding, its icon on its first line.
    - Each option: a 20px radio centered on the label's first line, the label, the vote count ending where the bar ends, and an accent bar on a translucent track. The user's choice keeps the radio's accent fill with a white check.
    - Pointing at an option the user may still vote for never fills it: its radio's ring turns 2px in the accent (white in the user's own bubbles) and, while pressed, fills with the accent's light tint (translucent white in own bubbles).
    - The vote summary is the bubble's last line, with the time and checks at its end.
    - An ended poll's winning check and result bars stay in the accent. "(edited)" is secondary text.
    - In the user's own (accent) bubbles the check, bars and counts are white. In dark high contrast a checked radio is ringed in the accent's border color.
- "End poll" ends a poll the user may end. The ending's text, for apps without polls, is "The poll has ended. Top answer: <answer>", with up to three answers that lead, or "The poll has ended. No votes were cast.". An app that can't load all votes sends "The poll has ended." alone. The Up arrow that edits the last message skips polls (TL-TML-030).

**Data and interop:** Upstream MSC3381: write the unstable names, read both. A poll starts with an `org.matrix.msc3381.poll.start` event (an undisclosed poll has the `kind` `org.matrix.msc3381.poll.undisclosed`):

```json
{
    "org.matrix.msc3381.poll.start": {
        "question": { "org.matrix.msc1767.text": "Lunch?" },
        "kind": "org.matrix.msc3381.poll.disclosed",
        "max_selections": 1,
        "answers": [{ "id": "a1", "org.matrix.msc1767.text": "Pizza" }]
    },
    "org.matrix.msc1767.text": "Lunch?\n1. Pizza"
}
```

A vote is an `org.matrix.msc3381.poll.response` event:

```json
{
    "m.relates_to": { "rel_type": "m.reference", "event_id": "$pollStart" },
    "org.matrix.msc3381.poll.response": { "answers": ["a1"] }
}
```

- Ending: an `org.matrix.msc3381.poll.end` event related to the start by `m.reference`. Who may end a poll is upstream's rule. Its text, in `body` and `org.matrix.msc1767.text` with `msgtype` `m.text`, is "The poll has ended. Top answer: <answer>" (tied answers joined as a list; Desktop names three and then "and N others", an app may name them all) or "The poll has ended. No votes were cast.", in the sender's language.
- Votes: one answer per vote, on every app, whatever another client's `max_selections` says; a new vote replaces the last. Other people's votes with several answers count up to the poll's `max_selections`. The user's own such vote, from another client, marks its first answer on Desktop; an app whose SDK doesn't give the order may mark all of them until the user votes again.
- The stable names are `m.poll.start`, `m.poll.response`, `m.poll.end` and `m.text`. Accepted gaps of matrix-rust-sdk: it reads only the unstable names, which every client writes today, and its poll ends carry only `org.matrix.msc1767.text`, without `body` and `msgtype`.

**Settings:** `MessageComposerInput.showPollsButton` (account, default true, not shown in Settings) hides "Poll" when off.

**Desktop reference:**

- [AttachButton.tsx](../apps/web/src/telement/composer/AttachButton.tsx), [PollCreateDialog.tsx](../apps/web/src/components/views/elements/PollCreateDialog.tsx), [_MPollBody.pcss](../apps/web/res/css/views/messages/_MPollBody.pcss), [_PollOption.pcss](../apps/web/res/css/components/views/polls/_PollOption.pcss)
- TELEMENT.md [Radius and spacing](../TELEMENT.md#radius-and-spacing) (Cards and media, Timeline pieces), [Colors, type and components](../TELEMENT.md#colors-type-and-components).
- Tests: [AttachButton.test.tsx](../apps/web/src/telement/composer/AttachButton.test.tsx), [AttachMenuViewModel.test.ts](../apps/web/src/viewmodels/telement/composer/AttachMenuViewModel.test.ts), [TimelinePieces.test.browser.ts](../apps/web/src/telement/TimelinePieces.test.browser.ts), [OwnBubbles.test.browser.ts](../apps/web/src/telement/OwnBubbles.test.browser.ts), [polls.spec.ts](../apps/web/playwright/e2e/polls/polls.spec.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-022 Location and live location

**What:** Location sharing is Element's: a static location or pin from the paperclip menu, and live location behind a Labs switch, drawn in bubbles, with Element's live location viewer. Maps come from the homeserver's tile server, else OpenFreeMap, which needs no key.

**Behavior:**

- "Location" in the paperclip menu (TL-CMP-002) offers "My current location", "My live location" and "Drop a pin". It shows only where location sharing is available and the user is a member. Like Element, the desktop app hides it, so only Telement in a browser shares locations.
- A static location replies to what the composer replies to and goes into its thread. A live location can't have a relation: it isn't offered in a thread's composer, and one started while replying isn't sent as a reply.
- Live location is upstream's Labs feature "Live location sharing"; while it is off, the live option offers to turn it on. A share lasts 15 minutes (the default), 1 hour or 8 hours.
- Maps: the style is the homeserver's `.well-known` `m.tile_server` (`org.matrix.msc3488.tile_server`) `map_style_url`, else the config's `map_style_url`, OpenFreeMap's `https://tiles.openfreemap.org/styles/liberty` in Desktop's and the web sample config. Without either, maps show upstream's error. MapLibre shows OpenFreeMap's attribution, which its terms require.
- In the timeline, a map in a bubble carries the time badge like media, and its zoom buttons are round. Maps and the live list's rows use the arrow cursor. Reply previews say "Reply to <name>" for locations too (TL-CMP-003).
- Live location viewer: clicking an active live location in the timeline opens a dialog with every live share in the room on one map, a "View list" button, and the user's own sharing status while they share in that room. If the map fails to load, the list opens by itself; with no live shares left, the map gives way to "No live locations" and Close.
- Live location list: a 265px panel over the map's left edge, headed "View list", with a close button ("Close sidebar"). Each share is a row: the sharer's avatar; the name in semibold with "Live until <time>"; a link that opens the latest position in OpenStreetMap and a button that copies it as `lat,lon`; then "Updated <relative time>" in 11px secondary text. Clicking the rest of a row centers the map on that share. Empty: "No live locations".
- Own sharing status: a 300px card centered 32px above the dialog's bottom edge, with the user's avatar, "Live location enabled", the time left ("3h left", ticking every second in the last minute) and Stop. If publishing a position or stopping fails, it turns to an error and offers Retry.
- Avatars in the list and the own status:
    - A share of the sharer's own position (asset `m.self`) shows their avatar at 32px with a 2px ring in the live purple: #7a47f1 in light, #5c56f5 in dark and dark high contrast, #571cc4 in light high contrast. Letter avatars (TL-FND-044) keep the ring too. A photo fills the inside of the ring: 28px, centered.
    - A dropped pin (`m.pin`) shows a 32px purple circle with a white pin, 8px from the sharer's name in the list.
    - Long text never squeezes either below 32px.

**Data and interop:** Upstream: write the unstable names, read both.

- Static location: `m.room.message` with `msgtype: "m.location"`, `body` and `geo_uri` (`geo:51.5,-0.12;u=35`), plus `org.matrix.msc3488.location` `{"uri", "description"}`, `org.matrix.msc3488.asset` `{"type": "m.self"}` (or `m.pin`), `org.matrix.msc3488.ts` and `org.matrix.msc1767.text`. Without an asset it is the sender's own position; any other asset type than `m.self` is drawn as a plain pin, never with the sender's avatar.
- Live location (MSC3672): a state event `org.matrix.msc3672.beacon_info` whose state key is the sharer's own Matrix ID, with `{"description", "timeout", "live": true, "org.matrix.msc3488.ts", "org.matrix.msc3488.asset"}` (`timeout` in milliseconds: 900000, 3600000 or 28800000), and position events `org.matrix.msc3672.beacon` with `org.matrix.msc3488.location`, `org.matrix.msc3488.ts` and an `m.reference` relation to the beacon info. Stop sends a new `beacon_info` with `live: false`.
- The stable names are `m.location`, `m.asset`, `m.ts`, `m.beacon_info` and `m.beacon`; matrix-rust-sdk doesn't read the last two, an accepted gap.
- The viewer's name is the sharer's room member name, else the beacon info's `description`, else the sharer's Matrix ID. "Live until" and the time left are its `org.matrix.msc3488.ts` plus `timeout`; "Updated" is the latest position's `org.matrix.msc3488.ts`.
- Read: a static location without `org.matrix.msc3488.ts` takes the event's time, and a live share without `description` the sharer's member name, as matrix-rust-sdk clients send neither; Desktop does. Ports send them where their SDK lets them.

**Settings:** Labs `feature_location_share_live` (device, default off). `UIFeature.LocationSharing` (default on).

**Desktop reference:**

- [AttachButton.tsx](../apps/web/src/telement/composer/AttachButton.tsx), [MessageComposer.tsx](../apps/web/src/components/views/rooms/MessageComposer.tsx) (hides it in the desktop app), [LocationShareMenu.tsx](../apps/web/src/components/views/location/LocationShareMenu.tsx), [findMapStyleUrl.ts](../apps/web/src/utils/location/findMapStyleUrl.ts), [MBeaconBody.tsx](../apps/web/src/components/views/messages/MBeaconBody.tsx), [_MLocationBody.pcss](../apps/web/res/css/views/messages/_MLocationBody.pcss)
- Viewer: [BeaconViewDialog.tsx](../apps/web/src/components/views/beacon/BeaconViewDialog.tsx), [BeaconListItem.tsx](../apps/web/src/components/views/beacon/BeaconListItem.tsx), [DialogOwnBeaconStatus.tsx](../apps/web/src/components/views/beacon/DialogOwnBeaconStatus.tsx), [_BeaconListItem.pcss](../apps/web/res/css/components/views/beacon/_BeaconListItem.pcss), [_DialogOwnBeaconStatus.pcss](../apps/web/res/css/components/views/beacon/_DialogOwnBeaconStatus.pcss)
- TELEMENT.md [What makes it Telement](../TELEMENT.md#what-makes-it-telement) (maps from OpenFreeMap), [Open questions](../TELEMENT.md#open-questions) (the map in reply quotes), [Colors, type and components](../TELEMENT.md#colors-type-and-components) (Letter avatars).
- Tests: [AttachMenuViewModel.test.ts](../apps/web/src/viewmodels/telement/composer/AttachMenuViewModel.test.ts), [LiveLocationAvatars.test.browser.ts](../apps/web/src/components/views/beacon/LiveLocationAvatars.test.browser.ts), [BeaconListItem.test.tsx](../apps/web/src/components/views/beacon/BeaconListItem.test.tsx), [BeaconViewDialog.test.tsx](../apps/web/src/components/views/beacon/BeaconViewDialog.test.tsx), [location.spec.ts](../apps/web/playwright/e2e/location/location.spec.ts).

**On phones:**

- The apps do offer Location, in the attachment sheet, with the system's location permission. Recommended: a live share keeps updating while the app is in the background.
- Maps use the homeserver's advertised tile server, else OpenFreeMap, as on Desktop (TL-FND-009).
- The viewer has the same parts. Recommended: a full-screen map with the list of sharers in a sheet over it, much as in Telegram's phone apps (not checked in their current versions), and the user's own status with Stop.

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-023 Legacy calls and call cards

**What:** Element's legacy one-to-one calls and their timeline cards stay, restyled: call cards stack inside bubbles, call controls use the 36px icon buttons, and the incoming call toast fits the chat list.

**Behavior:**

- Call cards in the timeline: the timeline's card radius (12px in bubbles, 8px in the modern and IRC layouts), 12px padding, a column kept free for the time in bubbles.
- In bubbles a card is stacked: the call's state on one row (after a failure's warning), then the actions on the next (Call back, or Decline and Accept for a ringing call), the card only as wide as the wider of the two. The card shows the caller's avatar and name, as a call's row has none of its own; in the IRC layout, whose row shows them, the card hides them.
- Call view: its header buttons are 36px circles around 20px icons ending on the header's edge; its call controls are 36px with 20px icons.
- Incoming call toast, docked in the chat list: TL-LST-016. It doesn't ring on a silenced device (TL-NTF-001).
- English: devices are the microphone, the speaker and the camera ("Unable to access camera / microphone", never "webcam"); titles are in sentence case ("Call failed", "User busy", "Too many calls").

**Data and interop:** Upstream legacy VoIP (`m.call.invite`, `m.call.answer`, `m.call.candidates`, `m.call.hangup`, `m.call.reject`, `m.call.select_answer`, `m.call.negotiate`).

**Settings:** Upstream "Allow peer-to-peer for 1:1 calls" and the call settings in Settings › Voice & video, grouped as microphone, speaker, camera and calls (TL-SET-020).

**Desktop reference:**

- [LegacyCallEvent.tsx](../apps/web/src/components/views/messages/LegacyCallEvent.tsx), [_LegacyCallEvent.pcss](../apps/web/res/css/views/messages/_LegacyCallEvent.pcss), [_LegacyCallViewHeader.pcss](../apps/web/res/css/views/voip/_LegacyCallViewHeader.pcss), [_LegacyCallViewButtons.pcss](../apps/web/res/css/views/voip/LegacyCallView/_LegacyCallViewButtons.pcss), [overrides.en.json](../apps/web/src/telement/i18n/overrides.en.json)
- TELEMENT.md [Radius and spacing](../TELEMENT.md#radius-and-spacing).
- Tests: [LegacyCallEvent.test.tsx](../apps/web/src/components/views/messages/LegacyCallEvent.test.tsx), [Headers.test.browser.ts](../apps/web/src/telement/Headers.test.browser.ts).

**On phones:**

- Recommended: no legacy calls. Their events show as read-only cards, with "Call back" starting an Element Call or hidden.
- Element Call rings through the system's call screen, not a toast.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-ROM-024 Share and invite warning dialogs

**What:** The Share dialog (for a room, space, person or message link) and the warning about inviting unknown Matrix IDs end in the shared dialog footer (TL-FND-037).

**Behavior:**

- Share dialog: upstream's link, QR code, social links and the "Link to most recent message" or "Link to selected message" checkbox stay. "Copy link" is the footer's action, a text button reading "Link copied" for 2 seconds after a click.
- It opens from Room info's Copy link, a profile's share action, the message menu's Share and, while viewing a call, the room header's guest link button (titled "Conference invite link").
- Inviting or messaging someone the user has no chat with yet is confirmed on a screen of the invite dialog, titled in 20px: "Invite new contacts to this chat?" ends in the footer with Remove and Invite, "Start a chat with this new contact?" with Cancel and Continue.
- "The following users may not exist" (inviting Matrix IDs whose profiles can't be found): the footer reads Close, "Invite anyway and never warn me again" and "Invite anyway" (focused), as text buttons.

**Data and interop:** Upstream: share links are matrix.to permalinks (with `via` servers); invites as in TL-ROM-014.

**Settings:** Upstream's "never warn" choice (`promptBeforeInviteUnknownUsers`, account, default true).

**Desktop reference:**

- [ShareDialog.tsx](../apps/web/src/components/views/dialogs/ShareDialog.tsx), [_ShareDialog.pcss](../apps/web/res/css/views/dialogs/_ShareDialog.pcss), [AskInviteAnywayDialog.tsx](../apps/web/src/components/views/dialogs/AskInviteAnywayDialog.tsx)
- TELEMENT.md [Colors, type and components](../TELEMENT.md#colors-type-and-components) (Dialogs).
- Tests: [ShareDialog.test.tsx](../apps/web/src/components/views/dialogs/ShareDialog.test.tsx), [share-dialog.spec.ts](../apps/web/playwright/e2e/share-dialog/share-dialog.spec.ts).

**On phones:**

- Links are shared through the system's share sheet, with Copy link as one of its actions, plus the QR code where the app can show one.
- The invite warning is a system alert with the same three choices.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐
