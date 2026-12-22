# Navigation and chat list

The left side of Telement: the chat list panel, its rows, badges and unread states, pinned chats and sorting, filters, the chat list search, the header's sync states and the room menus. Related entries: the space panel (TL-ROM-008), Space info (TL-ROM-009), the Ctrl/Cmd+K search dialog (TL-ROM-013), the New message dialog (TL-ROM-014), the Sidebar settings (TL-SET-018) and the app badge (TL-NTF-002). The main reference is Telegram for macOS's chat list, with Telegram Desktop's time format; on phones, Telegram for iOS and Android (long press, swipe actions, folder tabs, search at the top of the list).

### TL-LST-001 Flat chat list without sections

**What:** One flat list of chats with message previews always on. Element's custom sections, section headers and their settings are gone.

**Behavior:**

- Pinned chats first, then all others, each group in the active sort (TL-LST-011, TL-LST-025).
- Removed from upstream: custom sections and their dialogs, "Move to section", sticky headers, dragging, the "Chat moved" and "Section created" toasts, the "Introducing Sections" announcement (`room_list_section`), and the Favourites and People sections. People and Low priority remain as filters (TL-LST-002).
- Rooms in Element's custom sections show like any other room. Pinning or marking low priority changes only `m.favourite` and `m.lowpriority` (TL-LST-011), never a custom section tag, which Element would replace.

**Data and interop:**

- Never read or write the removed settings, and leave them in place: account level `RoomList.showSections`, `RoomList.showPeopleSection`, `RoomList.CustomSectionData`, `RoomList.OrderedCustomSections` (keys of `im.vector.web.settings`, shared with Element Web, TL-DAT-013); device level `RoomList.showMessagePreview`, `RoomList.SectionExpansionState`.
- Leave `element.io.section.<uuid>` tags in `m.tag` untouched, so Element Web keeps its sections.

**Settings:** None. Removed: "Show message previews", "Show sections" and the People section toggle.

**Desktop reference:**

- [RoomListStoreV3.ts](../apps/web/src/stores/room-list-v3/RoomListStoreV3.ts), [tagRoom.ts](../apps/web/src/utils/room/tagRoom.ts), [RoomListView.tsx](../packages/shared-components/src/room-list/RoomListView/RoomListView.tsx)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Room list).
- Tests: [RoomListViewModel.test.ts](../apps/web/src/viewmodels/room-list/RoomListViewModel.test.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-002 Primary filters

**What:** Single-choice filter chips above the list: Unread, People, Rooms, Mentions, Invites and Low priority.

**Behavior:**

- In that order. At most one is active; choosing it again turns it off. There is no Favourites or Pinned filter, as pinned chats always sit at the top.
- Each filter applies within the active space. What matches (upstream):
    - Unread: a room marked as unread, the open room, or a room with an unread count; with "Consider all new activity as an unread message" on, any notification or activity. Invitations and rooms with an unsent message match too. A muted room's gray count (TL-LST-012) doesn't; a muted room marked as unread does.
    - People: rooms in `m.direct`. Rooms: all others.
    - Mentions: rooms with a server highlight count. A muted room's accent @ (TL-LST-012) doesn't count.
    - Invites: rooms the user is invited to. Low priority: rooms tagged `m.lowpriority`.
- The active filter is kept per device and restored on launch. A stored id Telement lacks, such as Element's `favourite`, is ignored.
- Look: 28px chips, 8px apart, labels centered by their cap height, on the 12px content edge, with 20px below the row. The selected chip is filled with the primary action color; hover and pressed fills are a step apart. Four chips fit at the panel's default width.
- When the chips don't fit on one line, only the first line shows, and a 28px outlined chevron button (20px icon) after them expands the rest, turning 180°. While collapsed, an active chip that would be hidden moves to the front. The chevron is named "Expand filter list" or "Collapse filter list".
- Accessibility: a listbox named "Room list filters" with one selected option. The chips are one Tab stop, moved through with Left, Right, Home and End; the chevron is the next. When collapsing hides the chip holding the Tab stop, the first visible chip takes it.

**Data and interop:**

- Device setting `RoomList.activeFilter`: `"unread"`, `"people"`, `"rooms"`, `"mentions"`, `"invites"`, `"low_priority"` or `null`.
- Reads `m.direct`, room tags (`m.lowpriority`) and room account data `m.marked_unread` (also the unstable `com.famedly.marked_unread`).

**Settings:** In Settings › Notifications (upstream):

- `Notifications.showbold` (device, default on), "Show all activity in the room list (dots or number of unread messages)". It is stored inverted as the device setting `feature_hidebold` (default `false`).
- `Notifications.activityIsUnread` (device, default off), "Consider all new activity as an unread message", indented under it and disabled while it is off.

**Desktop reference:**

- [RoomListPrimaryFilters.tsx](../packages/shared-components/src/room-list/RoomListPrimaryFilters/RoomListPrimaryFilters.tsx), [useCollapseFilters.ts](../packages/shared-components/src/room-list/RoomListPrimaryFilters/useCollapseFilters.ts), [filters/index.ts](../apps/web/src/stores/room-list-v3/skip-list/filters/index.ts), [RoomListViewModel.ts](../apps/web/src/viewmodels/room-list/RoomListViewModel.ts)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Room list, Keyboard), [Radius and spacing](../TELEMENT.md#radius-and-spacing) (Controls are 36px).
- Tests: [RoomListPrimaryFilters.test.tsx](../packages/shared-components/src/room-list/RoomListPrimaryFilters/RoomListPrimaryFilters.test.tsx), [RoomListViewModel.test.ts](../apps/web/src/viewmodels/room-list/RoomListViewModel.test.ts), [room-list-filter-sort.spec.ts](../apps/web/playwright/e2e/left-panel/room-list-panel/room-list-filter-sort.spec.ts).

**On phones:**

- One row of chips that scrolls sideways, without the chevron.
- Decided (open question 18): the filters stay chips, under the space tabs. Telegram's phone apps show the user's own folders as tabs there, and these filters are fixed.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-003 Empty filter offers Clear filters

**What:** An empty list or filter shows the shared empty state. An empty filter always offers "Clear filters", so it is never a dead end.

**Behavior:**

- Empty list without a filter: chat icon, "No chats yet", and by what the user may do: "Get started by messaging someone or by creating a room", "Get started by messaging someone" (can't create rooms), "Get started by creating a room" (can't start chats), or none. Outline buttons "New message" (chat icon) and "New room" (room icon), each only when allowed.
- Empty filter:
    - People: user icon, "You don’t have direct chats with anyone yet", "You can deselect filters in order to see your other chats".
    - Rooms: room icon, "You’re not in any room yet", with the same description.
    - Unread: mark-as-unread icon, "Congrats! You don’t have any unread messages".
    - Invites: envelope icon, "You don't have any unread invites".
    - Mentions: @ icon, "You don't have any unread mentions".
    - Low priority: arrow-down icon, "No low priority chats", with the same description as People and Rooms.
- Every empty filter has an outline "Clear filters" button with a filter icon, which turns the filter off.
- The panel size of the shared empty state (TL-FND-038): 56px icon tile, 20px semibold title, 15px secondary description, buttons stacked at the text's width, centered both ways in the list.

**Data and interop:** None (local presentation only). Strings: `telement|room_list|clear_filters`, `telement|room_list|no_low_priority`.

**Settings:** None.

**Desktop reference:**

- [RoomListEmptyStateView.tsx](../packages/shared-components/src/room-list/RoomListView/RoomListEmptyStateView.tsx), [EmptyStateView](../packages/shared-components/src/telement/core/EmptyStateView)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Room list status, toasts and filters), [Radius and spacing](../TELEMENT.md#radius-and-spacing) (Empty states).
- Tests: [room-list-filter-sort.spec.ts](../apps/web/playwright/e2e/left-panel/room-list-panel/room-list-filter-sort.spec.ts).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-004 Chat row layout (Telegram for macOS)

**What:** Each chat is a Telegram for macOS row: a 48px avatar, the name and time on the first line, two lines of preview under it, and the badges at the end of the preview.

**Behavior:**

- Geometry: a 72px row holding a 64px plate inset 4px on every side, with an 8px radius and 6px × 8px padding. The 48px avatar sits 8px from the plate's start, top and bottom, on the 12px content edge; the text starts 12px after it.
- The name line (15px) and two preview lines (13px), all at line height 1.25, are always reserved, so names line up with or without a preview. Avatar and text are centered in the plate. With a larger font the plate grows rather than clipping.
- Name: 15px medium (500), primary text color, one line with an ellipsis and the full name as tooltip. It never turns bold or gray; only the badges show what is unread.
- After the name: a DM partner's status emoji (TL-ROM-019), then for a muted chat a 16px bell-off icon in the tertiary icon color, which stays visible when the name truncates.
- At the end of the name line, at least 8px from the name: the time (13px, secondary), with the check of the user's own last message before it (TL-LST-009, TL-LST-010). A panel narrower than 110px plus 6.5 times the base font size, such as 214px at the default size, leaves both out so that the name keeps its room.
- Preview: 13px secondary text, at most two lines with an ellipsis, breaking long links and IDs anywhere; full text as tooltip. The sender is in the primary text color (TL-LST-006). Typing (TL-LST-007) or the draft (TL-LST-008) takes its place.
- Badges (TL-LST-013) sit at the end of the preview, centered on its second line, 6px after the text; both preview lines end before them. Without badges both lines run to the plate's padding, and a pinned chat shows its pin there (TL-LST-011).
- Hover, keyboard focus and an open menu fill the plate in the gray hover fill (`--cpd-color-bg-action-tertiary-hovered`); pressed is a step deeper (`--cpd-color-bg-action-secondary-pressed`). Pressing the "…" button presses only that button. "typing…" then takes the accent's step for gray (TL-FND-023). The selected row: TL-LST-005.
- On hover, keyboard focus or an open menu, the 24px "…" button takes the time's place (TL-LST-014) without moving the name, which keeps clear of it where the time is left out too; the badges stay.
- Keyboard focus draws a 2px ring 2px inside the plate, not while one of the row's menus is open.
- Accessible name (upstream), the first that applies: "Open room `name` with an unsent message.", "… invitation.", "… with 3 unread mentions." (a mention with a count; the number is the room's whole count), "… with 3 unread messages.", "…, voice call in progress.", "…, video call in progress.", else "Open room `name`". A muted chat's gray count and @ are announced the same way. The row's description names what applies of "Pinned", "Muted" and "Draft", such as "Pinned, Muted"; the draft only while another room is open (TL-LST-008), and never its text. Badges, the pin and the bell are hidden from assistive technologies; the preview and the time aren't announced.
- While the list loads, a skeleton repeats 72px items (avatar, name, two preview lines). Rows and skeleton are mirrored right to left.

**Data and interop:** None (local presentation only).

**Settings:** None. The font size setting (TL-SET-014) scales the row.

**Desktop reference:**

- [RoomListItemView.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemView.tsx), [RoomListItemContent.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemContent.tsx), [RoomListItemView.module.css](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemView.module.css), [RoomListItemViewModel.ts](../apps/web/src/viewmodels/room-list/RoomListItemViewModel.ts), [RoomListLoadingSkeleton.module.css](../packages/shared-components/src/room-list/RoomListView/RoomListLoadingSkeleton.module.css)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Room list rows).
- Tests: [RoomListItemLayout.test.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemLayout.test.tsx), [RoomListItemView.test.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemView.test.tsx), [room-list.spec.ts](../apps/web/playwright/e2e/left-panel/room-list-panel/room-list.spec.ts).

**On phones:**

- A chat opens full screen, so rows have pressed and focused states but no lasting selection.
- Phones shade a pressed row across its full width, without the inset plate, and keep the 72 and 48 sizes and two preview lines; tablets keep the selection plate for the open chat ([open question 19](porting-guide.md#open-questions)).
- The row's menu actions are also accessibility actions, as there is no hover button.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-005 Selected chat as a solid plate

**What:** The open chat is a solid plate in the selection color with everything on it in white, as in Telegram's day themes, replacing Element's marker at the panel's edge.

**Behavior:**

- Plate colors (rest / hovered / pressed):
    - Light: #2481cc / #1470b5 / #045f9f (accent steps 900, 1000, 1100).
    - Light high contrast: #015d9c / #05538a / #034474 (the same steps).
    - Dark: #3d6a97 / #46739f / #4f7ca7, Telegram's night selection blue.
    - Dark high contrast: #2b5784 / #33608c / #3b6994.
- Everything on the plate is white: name, sender, typing, time, checks, preview, the bell, the pin, the activity dot and the icons on the avatar (TL-LST-026).
- Badges are inverted: a white fill with digits or icon in the plate's color, a muted chat's counter included.
- The keyboard focus ring is white, 2px, drawn 4px inside the plate's edge; it hides while one of the row's menus is open.
- The "…" button keeps white dots: transparent at rest, white at 16% hovered, 24% pressed or while its menu is open.
- White on #2481cc is 4.1:1, an accepted exception (TL-FND-026). In forced colors the plate gets an outline.
- The same plate marks the selected space (TL-ROM-008) and the selected tab of every settings dialog.

**Data and interop:** None (local presentation only).

**Settings:** None. Follows the theme (Settings › Appearance).

**Desktop reference:**

- [tokens.css](../packages/shared-components/src/telement/tokens.css) (`--tl-color-bg-selection*`, `--tl-color-on-selection`), [RoomListItemView.module.css](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemView.module.css), [\_SpacePanel.pcss](../apps/web/res/css/structures/_SpacePanel.pcss), [\_TabbedView.pcss](../apps/web/res/css/structures/_TabbedView.pcss)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Room list rows), [Colors, type and components](../TELEMENT.md#colors-type-and-components) (Accent).
- Tests: [RoomListItemLayout.test.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemLayout.test.tsx), [SpacePanel.test.browser.ts](../apps/web/src/components/views/spaces/SpacePanel.test.browser.ts), [SettingsDialog.test.browser.ts](../apps/web/src/telement/SettingsDialog.test.browser.ts).

**On phones:**

- The plate marks the open chat only where the list and the chat show side by side (tablets, foldables).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-006 Chat list preview text

**What:** Two lines of the latest message, with the sender before it in group chats, as Telegram writes it. Stickers, round video messages and verification requests get Telegram's short names instead of their fallback text.

**Behavior:**

- The previewed event is upstream's choice: edits show the edited text (`m.new_content`), replies drop their quoted fallback, HTML is turned into text, and an undecryptable message reads "Unable to decrypt message".
- Sender: in group chats the preview starts with "Alice:" in the primary text color, or "You:" for the user's own message, for `m.room.message` (except emotes), `m.sticker` and poll starts (`m.poll.start`, `org.matrix.msc3381.poll.start`).
- A one-to-one chat (a room in `m.direct` with exactly two joined members) shows only the text. A direct chat with more joined members counts as a group.
- Emotes, calls, reactions, membership changes and other sentences keep Element's whole sentence, which already names who did it ("\* Alice waves").
- Telement's names:
    - Sticker: its first emoji and "Sticker" ("🥶 Sticker"), or "Sticker" alone without emoji; never its body. In a group: "Alice: 😄 Sticker". The emoji come from the first place that has any: `info["dev.hloth.telement.emoji"]`, `info["fi.mau.bridged_sticker"].emoji`, `["net.maunium.telegram.sticker"].emoticons` (top level or in `info`), then the body when it is only emoji.
    - Round video message (`m.video` with `org.interferolog.circle` or `m.circle` set to `true`): "Video message" rather than its body. The flag on another msgtype, or set to `false`, keeps the body.
    - Verification request (msgtype `m.key.verification.request`): "Verification request".
- Pictures, files, voice messages and GIFs keep Element's preview: their body, usually the file name ("GIF" for GIFs Telement sends, TL-STK-019).

**Data and interop:**

- Reads only. Previews as "Video message":

    ```json
    { "msgtype": "m.video", "body": "Video message.mp4", "url": "mxc://example.org/a", "org.interferolog.circle": true }
    ```

- Previews as "😺 Sticker":

    ```json
    { "body": "a waving cat", "url": "mxc://example.org/def", "info": { "dev.hloth.telement.emoji": ["😺", "👋"] } }
    ```

- Strings: `telement|room_list|you` ("You"), `telement|room_list|message_preview` (`<sender>%(senderName)s:</sender> %(message)s`), `telement|stickers|sticker` ("Sticker"), `telement|video_note|preview` ("Video message"), `telement|room_list|verification_request_preview`.

**Settings:** None.

**Desktop reference:**

- [MessageEventPreview.ts](../apps/web/src/stores/message-preview/previews/MessageEventPreview.ts), [StickerEventPreview.ts](../apps/web/src/stores/message-preview/previews/StickerEventPreview.ts), [splitMessagePreview.ts](../apps/web/src/telement/room-list/splitMessagePreview.ts), [stickerEmoji.ts](../apps/web/src/telement/stickers/stickerEmoji.ts), [isVideoNote.ts](../apps/web/src/telement/video-notes/isVideoNote.ts)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Room list rows), [Stickers pane](../TELEMENT.md#stickers-pane) (In chats), [Video messages](../TELEMENT.md#video-messages-round-video-notes) (Elsewhere).
- Tests: [splitMessagePreview.test.ts](../apps/web/src/telement/room-list/splitMessagePreview.test.ts), [MessageEventPreview.test.ts](../apps/web/src/stores/message-preview/previews/MessageEventPreview.test.ts), [StickerEventPreview.test.ts](../apps/web/src/stores/message-preview/previews/StickerEventPreview.test.ts).

**On phones:**

- The sender stays inline ("Alice: …") on both platforms, as in Telegram for macOS and Android. Telegram for iOS puts it on its own line above the text.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-007 Typing shown in chat rows

**What:** While people type in a chat, its row says who, in the accent color, in place of the preview.

**Behavior:**

- Element's typing sentence with at most two names: "Alice is typing…", "Alice and Bob are typing…", "Alice and 2 others are typing…". The user and ignored users are left out.
- Accent text; the accent's step for gray on the hovered plate, white on the selected plate. No tooltip.
- It outranks the draft (TL-LST-008) and the preview, and disappears when typing stops.
- One-to-one chats also show the name, where Telegram writes only "typing…".

**Data and interop:** Reads the `m.typing` ephemeral event's `user_ids`. English overrides `timeline|typing_indicator|*` drop upstream's space before the ellipsis.

**Settings:** None. Upstream's "Send typing notifications" affects only what the user sends.

**Desktop reference:**

- [RoomListItemViewModel.ts](../apps/web/src/viewmodels/room-list/RoomListItemViewModel.ts) (`getTyping`), [WhoIsTyping.ts](../apps/web/src/WhoIsTyping.ts)
- TELEMENT.md [Open questions](../TELEMENT.md#open-questions).
- Tests: [RoomListItemViewModel.test.ts](../apps/web/src/viewmodels/room-list/RoomListItemViewModel.test.ts).

**On phones:**

- Telegram's phone apps animate the indicator; an animation is optional and stops under reduced motion (TL-FND-053).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-008 Drafts shown in the chat list

**What:** A message left unsent in a chat's composer shows in its row as a red "Draft:" with the draft's text, as in Telegram.

**Behavior:**

- Rooms other than the open one show "Draft:" in the critical text color, then the draft's text, in the preview's place and as its tooltip. Runs of whitespace collapse to single spaces. The open room shows its normal preview. Typing (TL-LST-007) outranks the draft.
- What counts: the main timeline's draft, with text. A draft that only holds a reply, thread drafts and unreadable drafts don't count. Formatted drafts show as plain text.
- The row updates when the composer saves or clears the draft, also from another browser tab.
- Drafts stay on the device; Matrix has no standard for syncing them.

**Data and interop:**

- Desktop's local storage, written by the upstream composers: `mx_cider_state_<roomId>` holds `{"parts": [{"type": "plain", "text": "See you"}], "replyEventId": "$event"}`; `mx_wysiwyg_state_<roomId>` holds `{"content": "<p>See you</p>", "isRichText": true}` (Markdown when `isRichText` is false). Thread drafts append `_<threadRootId>` to the key. The first key is read first.
- Strings: `telement|room_list|draft_preview` (`<label>Draft:</label> %(draft)s`), `telement|room_list|a11y|draft`.

**Settings:** None.

**Desktop reference:**

- [roomDrafts.ts](../apps/web/src/telement/room-list/roomDrafts.ts), called from [SendMessageComposer.tsx](../apps/web/src/components/views/rooms/SendMessageComposer.tsx) and [MessageComposer.tsx](../apps/web/src/components/views/rooms/MessageComposer.tsx)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Drafts and read checks in the room list).
- Tests: [roomDrafts.test.ts](../apps/web/src/telement/room-list/roomDrafts.test.ts), [RoomListItemViewModel.test.ts](../apps/web/src/viewmodels/room-list/RoomListItemViewModel.test.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-009 Sent and read checks on the user's last message

**What:** When a chat's last message is the user's own, a mark before the time shows its state, as in Telegram: a clock while sending, one check once sent, two once someone else has read it.

**Behavior:**

- Only when the user sent the previewed event (TL-LST-006).
- Sending (encrypting, queued or sending): a 12px clock in a 16px slot, in the tertiary icon color.
- Sent (confirmed by the server, read by nobody else): one 16px check in the accent.
- Read (any other member's read receipt is at or after it): two 16px checks in the accent. Members who send only private read receipts never count.
- Nothing for someone else's message, nor for one that failed to send or was cancelled, which has the red unsent badge (TL-LST-013).
- 2px before the time, centered on its line; hidden with the time when the "…" button takes its place; white on the selected plate.
- Updates with new read receipts and send states.

**Data and interop:** Reads `m.receipt` (public `m.read` of other members) and the local send state. No writes.

**Settings:** None.

**Desktop reference:**

- [getLastMessageState.ts](../apps/web/src/telement/room-list/getLastMessageState.ts), [RoomListItemContent.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemContent.tsx), [DoubleCheckIcon.tsx](../packages/shared-components/src/telement/core/icons/DoubleCheckIcon.tsx) (shared with the bubbles, TL-TML-007)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Drafts and read checks).
- Tests: [getLastMessageState.test.ts](../apps/web/src/telement/room-list/getLastMessageState.test.ts), [RoomListItemViewModel.test.ts](../apps/web/src/viewmodels/room-list/RoomListItemViewModel.test.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-010 Chat list time format

**What:** The time of a chat's last activity at the end of its name line, in Telegram Desktop's format.

**Behavior:**

- The time the recency sort uses (upstream): the server's bump stamp (MSC4186) when it sends one, so that the server's rules decide which events move a chat; for a room not joined, the user's membership event; otherwise the newest main-timeline event that the user sent (not display name and avatar changes) or that counts as unread, else the oldest loaded event; or the newest thread reply or thread root, if later.
- Format, in the user's time zone and language:
    - Today, or less than 20 hours ago: the time of day, numeric hour and two-digit minutes, in 12 or 24 hours as set ("14:05", "2:05 PM").
    - Otherwise, when the calendar day is less than 7 days back: the short weekday ("Tue").
    - Otherwise: the locale's short date ("12/3/26" in US English).
- Tooltip: the full date and time with seconds ("Thu, Dec 17, 2026, 14:05:09").
- The times in view are reformatted at the next local midnight (also across a daylight saving change), when a time from yesterday reaches 20 hours, and at once when the 12-hour setting or the time zone changes.
- A row's time updates with live events, not with older events loaded by scrolling back.

**Data and interop:** None (local presentation only).

**Settings:** In Settings › Preferences:

- `showTwelveHourTimestamps` (account, in `im.vector.web.settings`, default off), "Show timestamps in 12 hour format (e.g. 2:30pm)", under Displaying time.
- `userTimezone` (device, default the system's), "Time zone".

**Desktop reference:**

- [formatChatListTimestamp.ts](../apps/web/src/telement/room-list/formatChatListTimestamp.ts), [RoomListViewModel.ts](../apps/web/src/viewmodels/room-list/RoomListViewModel.ts) (`scheduleTimestampRefresh`), [getLastTimestamp.ts](../apps/web/src/stores/room-list-v3/skip-list/sorters/utils/getLastTimestamp.ts)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Room list rows).
- Tests: [formatChatListTimestamp.test.ts](../apps/web/src/telement/room-list/formatChatListTimestamp.test.ts), [RoomListViewModel.test.ts](../apps/web/src/viewmodels/room-list/RoomListViewModel.test.ts), [RoomListItemViewModel.test.ts](../apps/web/src/viewmodels/room-list/RoomListItemViewModel.test.ts).

**On phones:**

- The 12 or 24 hours follow the account's `showTwelveHourTimestamps` when set, else the system's setting (open question 20).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-011 Pinned chats (Element favourites renamed)

**What:** Element's favourites are Telegram's pinned chats: they always sit at the top of the list.

**Behavior:**

- Naming: room menus say "Pin" and "Unpin" (actions with pin and unpin icons); room info says "Pin to top"; errors read "Failed to pin room" and "Failed to unpin room".
- Pinned chats come first in every sort, space and filter, ordered among themselves by the active sort (TL-LST-025), so a muted pinned chat sorts below the other pinned chats but above all unpinned ones. The user can't reorder them, unlike in Telegram.
- A pinned row without any badge, activity or call shows a 16px pin tilted 45° (−45° right to left) in a 20px box where badges go, in the tertiary icon color.
- The open room, when it isn't in the list (one being previewed or that the user left), is listed just below the pinned chats. Spaces aren't listed this way, nor a joined room that the filter or space hides.
- Element keeps the open room at its index when the list reorders. Telement does so only while that index stays within its own group; pinning moves it up, unpinning moves it down.
- Pinning and low priority replace each other. A room with a pending invitation has neither item in its menus.
- The jump to the next unread room and the next and previous room shortcuts follow the same order.

**Data and interop:**

- Room tag `m.favourite` means pinned. Telement writes it without an order: `PUT /_matrix/client/v3/user/{userId}/rooms/{roomId}/tags/m.favourite` with body `{}`, and `DELETE …/tags/m.lowpriority` in the same action when present. An `order` written by other clients is ignored.
- Element and other clients see pins as favourites, and their favourites show as pinned in Telement.
- Strings: `telement|right_panel|pin_to_top`, `telement|room_list|failed_pin`, `telement|room_list|failed_unpin`, `telement|room_list|a11y|pinned`.

**Settings:** None.

**Desktop reference:**

- [PinnedFirstSorter.ts](../apps/web/src/telement/room-list/PinnedFirstSorter.ts), [RoomListStoreV3.ts](../apps/web/src/stores/room-list-v3/RoomListStoreV3.ts), [RoomListViewModel.ts](../apps/web/src/viewmodels/room-list/RoomListViewModel.ts) (`withPreviewRoom`, `applyStickyRoom`), [tagRoom.ts](../apps/web/src/utils/room/tagRoom.ts)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Pinned chats).
- Tests: [PinnedFirstSorter.test.ts](../apps/web/src/telement/room-list/PinnedFirstSorter.test.ts), [RoomListViewModel.test.ts](../apps/web/src/viewmodels/room-list/RoomListViewModel.test.ts), [room-list.spec.ts](../apps/web/playwright/e2e/left-panel/room-list-panel/room-list.spec.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-012 Muted chats keep a gray unread counter

**What:** A muted chat still shows how many messages are unread, in a gray counter, with the accent @ when one of them mentions the user, as in Telegram.

**Behavior:**

- Applies to joined rooms whose own notification setting is Mute and that have no unsent message. The server gives them no count, so the app counts.
- Count: the main timeline from the newest event back to the event of the user's read receipt or the user's own last message. Skip events hidden by the user's timeline settings and events that don't count as unread: the user's own; membership, third-party invites, call answers and hangups, canonical alias, server ACL, beacons; redacted events; events the app can't render.
- Gray counter: fill `--cpd-color-icon-secondary`, digits in `--cpd-color-text-on-solid-primary`. A muted room marked as unread with nothing counted shows an empty gray circle.
- @: when any counted event would be highlighted by the user's push rules without the room's mute rule, the accent @ badge shows before the counter. With all notifications off (the master rule), nothing highlights.
- Mark as read is offered while the count is above zero or the room is marked unread.
- Muted counts don't feed the Unread filter (a muted room marked as unread does match it), the Mentions filter, the space badges, the app badge (TL-NTF-002), the "Unread messages" pill (TL-LST-024) or sorting (TL-LST-025).
- The row recounts on new events, redactions, receipts, room account data, decryption and push rule changes. Only the loaded part of the timeline counts.

**Data and interop:**

- Reads `m.push_rules`. A room's mute rule, as Element writes it: an override rule with `rule_id` equal to the room ID, `"conditions": [{"kind": "event_match", "key": "room_id", "pattern": "!room:example.org"}]` and `"actions": ["dont_notify"]`; an empty `actions` array means the same.
- Reads `m.receipt` and the timeline. No writes.
- String: `telement|room_list|a11y|muted`.

**Settings:** None of its own. The room's level comes from the Notifications submenu (TL-LST-014) or Settings › Notifications (TL-SET-011, TL-SET-012).

**Desktop reference:**

- [countUnreadMessages.ts](../apps/web/src/telement/room-list/countUnreadMessages.ts), [RoomListItemViewModel.ts](../apps/web/src/viewmodels/room-list/RoomListItemViewModel.ts), [Unread.ts](../apps/web/src/Unread.ts) (`eventTriggersUnreadCount`), [RoomNotifs.ts](../apps/web/src/RoomNotifs.ts)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Muted chats).
- Tests: [countUnreadMessages.test.ts](../apps/web/src/telement/room-list/countUnreadMessages.test.ts), [RoomListItemViewModel.test.ts](../apps/web/src/viewmodels/room-list/RoomListItemViewModel.test.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-013 Unread badges and counters

**What:** Telegram's badges at the end of a row's preview: an accent counter, an accent @ for mentions, gray for muted chats and red only for messages that failed to send.

**Behavior:**

- What a row can show, in this order: a red error icon for an unsent message (20px, critical); a voice or video call icon (20px, accent) while a call in the room has participants; an envelope (20px, accent) for an invitation; the @ badge for a mention; the counter for notifications, also after the @ when the mention has a count; an 8px gray activity dot (`--cpd-color-icon-secondary`, in a 20px box) for unread messages that don't notify.
- Counter: 20px tall, growing with the font size. Digits are 11px semibold, trimmed to their cap height and padded evenly on every side (6px by default), so one digit makes a circle and more make a pill. White digits on the accent fill: #2481cc light, #015d9c light high contrast, #0183d3 dark, #015d97 dark high contrast.
- @: a badge of the counter's size, shape and color around a 14px @ icon, padded 3px.
- Muted chats have a gray counter (TL-LST-012). Placement: TL-LST-004; inverted on the selected plate (TL-LST-005).
- Elsewhere counters look the same: the jump to bottom count (TL-TML-024), the unread mentions button (TL-TML-025), and the space panel's and threads' badges. Their dots are 8px: accent for unread messages and mentions, `--cpd-color-icon-primary` for activity only. An unsent message's badge stays red. The space panel's badges have a fixed size (TL-ROM-008).
- In forced colors the badges keep their shape with an outline.

**Data and interop:** None (local presentation only). Counts are the server's unread notification counts (upstream), apart from muted chats.

**Settings:** `Notifications.showbold` (TL-LST-002). Turned off, it hides the activity dots, here and on the other badges.

**Desktop reference:**

- [NotificationDecoration.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/NotificationDecoration.tsx), [NotificationDecoration.module.css](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/NotificationDecoration.module.css), [NotificationBadgeView.module.css](../packages/shared-components/src/notifications/NotificationBadgeView/NotificationBadgeView.module.css)
- TELEMENT.md [Colors, type and components](../TELEMENT.md#colors-type-and-components) (Color roles), [Radius and spacing](../TELEMENT.md#radius-and-spacing) (Space panel).
- Tests: [NotificationDecoration.test.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/NotificationDecoration.test.tsx), [RoomListItemLayout.test.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemLayout.test.tsx), [room-list.spec.ts](../apps/web/playwright/e2e/left-panel/room-list-panel/room-list.spec.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-014 Room row menus and Notifications submenu

**What:** One room menu, opened from the row's "…" button or by right-clicking the row, holding the read state, pin, low priority, notification level, invite, link and leave actions.

**Behavior:**

- Hovering a row, or focusing it from the keyboard, shows only the "…" button: 24px with a 20px icon, named "More options", in the time's place, as far from the plate's end as from its top. Element's hover bell button is gone.
- The menu, in order:
    - "Mark as read" (`mark-as-read`, an open envelope) when the room has anything unread, a muted chat's count included; otherwise "Mark as unread" (`mark-as-unread`, an envelope with a dot), not for rooms the user left.
    - "Pin" or "Unpin" (TL-LST-011) and the "Low priority" switch (arrow-down icon), both hidden for invitations.
    - "Notifications" (bell icon, bell-off when muted) with a chevron, opening a submenu; hidden for guests and rooms the user left.
    - A separator, then "Invite" (user-add icon) when the user may invite, and "Copy link" (link icon), both not in DMs.
    - A second separator, only when one of these two shows, then "Leave room" in red (leave icon); for a room the user already left, it forgets it.
- Submenu: "Match default settings", "All messages", "Mentions and keywords", "Mute room", the current one with a trailing 16px check in the text color. Right arrow or Enter opens it; Left arrow or Escape closes only the submenu and returns the focus to "Notifications".
- Geometry is the shared menu's (TL-FND-035), at least 146px wide. The "…" menu opens aligned to the button's start.
- While pressed or while its menu is open, the "…" button is filled with the accent's tint (#dceaf9 in light) with accent dots; on the selected plate, TL-LST-005.
- Choosing an item doesn't open the room under the menu. The search dialog's rooms use the same menu (TL-ROM-013).
- A room the user knocked on, or whose knock was denied, has no "…" button (upstream), nor does any room when a module hides it (`UIComponent.RoomOptionsMenu`). Right-click still opens the menu on them.

**Data and interop:**

- Mark as unread writes room account data `m.marked_unread` `{"unread": true}` (MSC2867; also reads `com.famedly.marked_unread`). Mark as read clears it (`{"unread": false}` when it was set), sends an unthreaded read receipt on the last live event (`m.read`, or `m.read.private` when the user turned off sending read receipts, `sendReadReceipts`), sends another with `thread_id` `main` on the main timeline's last event when that last event is in a thread, as matrix-rust-sdk with threads skips the first one for the chat's count, and zeroes the room's and its threads' local counts at once.
- Notification levels write push rules in `global`, as Element does. Every level but Mute first deletes the room's mute override:
    - Match default settings: delete the room rule (kind `room`, `rule_id` the room ID).
    - All messages: room rule `{"actions": ["notify", {"set_tweak": "sound", "value": "default"}]}`.
    - Mentions and keywords: room rule `{"actions": ["dont_notify"]}`.
    - Mute room: delete the room rule; add the override shown in TL-LST-012.
- Reading the level back: an enabled override that mutes the room means Mute; else no enabled room rule means Match default settings, a room rule with `dont_notify` (or no actions) means Mentions and keywords, and one with a sound tweak means All messages. Any other room rule shows as Match default settings.
- Pin and Low priority write room tags (TL-LST-011). Copy link copies the room's permalink; Leave room opens TL-ROM-017.
- String: `telement|room_list|more_options|notifications`.

**Settings:** None. The same levels appear in Settings › Notifications › Rooms with their own setting (TL-SET-012).

**Desktop reference:**

- [RoomListItemMoreOptionsMenu.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemMoreOptionsMenu.tsx), [RoomListItemNotificationMenu.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemNotificationMenu.tsx), [RoomListItemViewModel.ts](../apps/web/src/viewmodels/room-list/RoomListItemViewModel.ts), [notifications.ts](../apps/web/src/utils/notifications.ts), [RoomNotifs.ts](../apps/web/src/RoomNotifs.ts)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Room menus).
- Tests: [RoomListItemMoreOptionsMenu.test.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemMoreOptionsMenu.test.tsx), [RoomListItemNotificationMenu.test.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemNotificationMenu.test.tsx), [room-list.spec.ts](../apps/web/playwright/e2e/left-panel/room-list-panel/room-list.spec.ts).

**On phones:**

- Long press opens the same actions in the same order. Telegram for iOS shows a preview of the chat above its menu; Telegram for Android instead selects the chat and shows actions in the toolbar. Android follows Telegram for Android: long press selects chats, with actions for all selected chats in the top bar (open question 21).
- The notification levels are a nested menu or a second sheet, with a check on the current one.
- On Android, swiping left runs one action the user picks in Settings: Mute, Pin or Mark as read (open question 21). Telegram's usual swipe archives, which Telement doesn't have; Telegram for Android lets the user choose among Pin, Read, Archive, Mute, Delete and Change Folder.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-015 Connection status in the chat list title

**What:** While the chat list may be out of date, the header says "Updating…" or "Waiting for network…" in place of its title, as Telegram does.

**Behavior:**

- "Updating…": the rooms come from the last session's cache before the first sync finishes, or the app is checking whether the server is reachable after a failed sync, or is catching up once it is (sync states `Prepared`, `Reconnecting`, `Catchup`).
- "Waiting for network…": syncs keep failing (`Error`). Any other state shows the title.
- A 16px spinner and the label in 15px regular secondary text, truncated with an ellipsis, on the title's line and content edge; the space menu's chevron and the header's buttons don't move. The status is announced to screen readers, which can still read the title.
- The timeline has no spinner of its own while syncing.
- The splash shown before the first sync says the same words under its spinner while syncing fails (TL-SEC-003).

**Data and interop:** None (local presentation only). Strings: `telement|room_list|sync_status|updating`, `telement|room_list|sync_status|waiting_for_network`.

**Settings:** None.

**Desktop reference:**

- [getRoomListSyncStatus.ts](../apps/web/src/telement/room-list/getRoomListSyncStatus.ts), [RoomListHeaderViewModel.ts](../apps/web/src/viewmodels/room-list/RoomListHeaderViewModel.ts), [RoomListSyncStatusView.tsx](../packages/shared-components/src/telement/room-list/RoomListSyncStatusView/RoomListSyncStatusView.tsx)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Room list status, toasts and filters).
- Tests: [RoomListHeaderViewModel.test.ts](../apps/web/src/viewmodels/room-list/RoomListHeaderViewModel.test.ts), [RoomListSyncStatusLabel.test.tsx](../packages/shared-components/src/telement/room-list/RoomListSyncStatusView/RoomListSyncStatusLabel.test.tsx).

**On phones:**

- The status takes the place of the top bar's title, as in Telegram. Telegram's separate "Connecting…" is part of "Updating…" here.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-016 Toasts dock inside the chat list

**What:** Element's toasts (incoming calls, verification and backup prompts, updates) sit flat between the filters and the first chat, like Telegram's chat list suggestions, instead of floating over the search field.

**Behavior:**

- Docked: on the list's 12px content edge, 12px corners, no shadow, padded 12px × 16px (border included), the description spanning the card. A toast stacked behind is outlined, with the same corners.
- At the narrowest panel width the action button wraps under the other button. An incoming call toast's Decline and Join share the width equally (each grows from 131px), and Join wraps under Decline when both don't fit. So do a legacy call's Decline and Accept, across the whole card with 12px between them.
- While the search's results cover the list (TL-LST-019), the toasts dock at the top of the results instead, 12px under the search row.
- Toasts float only beside a module's full-screen view, where the chat list isn't shown.
- While the chat list panel is collapsed, its toasts are hidden with it, an incoming call's included (read from the code, untested; open question 22).

**Data and interop:** None (local presentation only).

**Settings:** None.

**Desktop reference:**

- [\_ToastContainer.pcss](../apps/web/res/css/structures/_ToastContainer.pcss), [\_IncomingCallToast.pcss](../apps/web/res/css/views/toasts/_IncomingCallToast.pcss), [RoomListView.tsx](../apps/web/src/components/views/rooms/RoomListPanel/RoomListView.tsx), [LoggedInView.tsx](../apps/web/src/components/structures/LoggedInView.tsx)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Room list status, toasts and filters).
- Tests: [ToastContainer.test.browser.ts](../apps/web/src/components/structures/ToastContainer.test.browser.ts).

**On phones:**

- Verification, backup and similar prompts are cards at the top of the chat list, where Telegram's phone apps show their suggestions.
- Incoming calls use the system's call screen, with the card as a fallback; other toasts show only at the top of the chat list (open question 22). There are no update toasts (TL-NTF-006).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-017 Chats open on pointer down

**What:** A chat or a space opens as the mouse button goes down, as in Telegram, so switching feels instant.

**Behavior:**

- A plain press of the primary mouse button on the row or space button opens it and shows the selection; the click that follows is skipped.
- Still opening on click: other buttons, presses with modifier keys, touch and pen (so a swipe scrolls), and the keyboard.
- Buttons inside the row act on click: the "…" button, badges, a space's collapse toggle, and space panel buttons with their own action, such as "+".

**Data and interop:** None (local presentation only).

**Settings:** None.

**Desktop reference:**

- [useOpenOnPress.ts](../packages/shared-components/src/telement/core/useOpenOnPress.ts), [SpaceTreeLevel.tsx](../apps/web/src/components/views/spaces/SpaceTreeLevel.tsx)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Opening chats).
- Tests: [RoomListItemView.test.tsx](../packages/shared-components/src/room-list/VirtualizedRoomListView/RoomListItemWrapper/RoomListItemView/RoomListItemView.test.tsx), [SpaceTreeLevel.test.tsx](../apps/web/src/components/views/spaces/SpaceTreeLevel.test.tsx).

**On phones:**

- A tap opens on release, so a touch that starts a scroll doesn't open the chat. On tablets with a mouse or trackpad, opening on press can follow Desktop.

**Priority:** Desktop-only

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-LST-018 Chat list header: New message, sort and compose

**What:** The header above the filters: the title with the space menu, a sort menu, and a compose menu whose first item is Telegram's "New message".

**Behavior:**

- At least 60px tall, 12px side padding, its content 12px above the filters. The title is the space's name or the meta space's ("Home", or "All chats" when Show all rooms in Home is on; "Other rooms"; "Conferences" for video rooms), one line with an ellipsis.
- In a space, a chevron after the title, "Open space menu", lists Space home, Space info (TL-ROM-009), Invite (when allowed), Preferences and Space settings (when allowed).
- At the end, two 36px buttons with 24px icons, transparent until hovered: "Room options" ("…") opens the sort menu; compose ("New") opens New message (chat icon), New room and New video room, each when allowed. When only starting chats is allowed, compose is one button with the tooltip "New message".
- Sort menu: a 32px title row "Sort", then "Latest activity", "Unread first" and "A-Z" with a trailing check on the current one (TL-LST-025).
- Both menus open aligned to their button's end. While one is open its button's glyph turns accent, without a fill.
- Starting a chat is called "New message" everywhere, also in the empty list and the dialog's title (TL-ROM-014).
- The search row above the header holds the search field (TL-LST-019), then Dial pad (only when the server supports phone calls) and Explore rooms (only in Home), plain 36px icon buttons with 24px icons.

**Data and interop:** None (local presentation only). English overrides: `action|start_chat` "New message", `common|all_chats` "All chats", `room_list|room_options` "Room options", `room_list|room|more_options` "More options".

**Settings:** `RoomList.preferredSorting` (TL-LST-025).

**Desktop reference:**

- [RoomListHeaderView.tsx](../packages/shared-components/src/room-list/RoomListHeaderView/RoomListHeaderView.tsx), [OptionMenuView.tsx](../packages/shared-components/src/room-list/RoomListHeaderView/menu/OptionMenuView.tsx), [ComposeMenuView.tsx](../packages/shared-components/src/room-list/RoomListHeaderView/menu/ComposeMenuView.tsx), [RoomListSearchView.tsx](../packages/shared-components/src/room-list/RoomListSearchView/RoomListSearchView.tsx), [overrides.en.json](../apps/web/src/telement/i18n/overrides.en.json)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (English text).
- Tests: [RoomListHeaderView.test.tsx](../packages/shared-components/src/room-list/RoomListHeaderView/RoomListHeaderView.test.tsx), [ComposeMenuView.test.tsx](../packages/shared-components/src/room-list/RoomListHeaderView/menu/ComposeMenuView.test.tsx), [room-list-header.spec.ts](../apps/web/playwright/e2e/left-panel/room-list-panel/room-list-header.spec.ts).

**On phones:**

- The header is the top bar, with the title or sync status, the sort menu and compose. Telegram for iOS has compose at the bar's end, Telegram for Android a floating pencil button, which Android follows.
- On Android, a floating pencil button opens a "New message" screen, as in Telegram for Android: New room, Explore rooms and Dial pad (only when the server supports calls) sit above the recent people there, not in the top bar ([open question 23](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-019 Chat list search: field and entry points

**What:** The chat list's search is a real field, as in Telegram, whose results cover the chat list. Upstream's opened the search dialog.

**Behavior:**

- Telegram's search pill (TL-FND-040), placeholder and accessible name "Search (⇧⌘F)" on macOS, "Search (Ctrl+Shift+F)" elsewhere: a combobox controlling the results, in a search landmark.
- Opens the results: a click on the field; Ctrl/Cmd+Shift+F; Edit › Search All Chats (TL-NTF-003); Ctrl/Cmd+F when no room is open; a character typed while the chat list has focus (TL-LST-021); typing or an arrow key in the field. Focus alone doesn't open them. The keys and the menu item expand the chat list panel first when it is collapsed.
- Keys in the field: Up and Down move through the results (the first press picks the first or last). In an empty field Left and Right move along the "Recent chats" strip as it is drawn, mirrored right to left, and Up and Down take the strip as one stop. The pointer moves the same active result, so only one is highlighted. Enter opens it: the first result until the arrows or the pointer pick another, which typing undoes (before anything is typed, Enter waits for one of them). Escape clears the text; Escape in an empty field closes the search and leaves the field. Keys with a modifier keep their other meaning, such as Alt+Down for the next chat (TL-LST-024).
- An empty search (or only spaces) closes once the focus leaves the chat list panel, so Tab reaches the results' buttons, and when the pointer clears the field, wherever the focus is; with text, the results stay. Clicking a result or a toast over them keeps the focus in the field, and "Clear", "Show more" and "Retry", which go away once pressed, give it back.
- Opening a chat, person or public room closes the search, and the list scrolls to the opened chat. Opening a message leaves the results open for the next one.
- Ctrl/Cmd+K opens the search dialog (TL-ROM-013). Ctrl/Cmd+F in a room searches only that room (TL-TML-028).

**Data and interop:**

- Dispatcher action `telement_focus_chat_list_search` with an optional `initialText`. Desktop IPC `search_all_chats` (TL-NTF-003). Key binding `KeyBinding.telementSearchAllChats` (TL-FND-049).
- String: `telement|room_list|search_with_shortcut` ("Search (%(shortcut)s)").

**Settings:** None. Settings › Keyboard lists "Search all chats".

**Desktop reference:**

- [RoomListSearchView.tsx](../packages/shared-components/src/room-list/RoomListSearchView/RoomListSearchView.tsx), [RoomListSearchViewModel.ts](../apps/web/src/viewmodels/room-list/RoomListSearchViewModel.ts), [ChatListSearchViewModel.ts](../apps/web/src/viewmodels/telement/room-list/ChatListSearchViewModel.ts), [RoomListPanel.tsx](../apps/web/src/components/views/rooms/RoomListPanel/RoomListPanel.tsx), [LoggedInView.tsx](../apps/web/src/components/structures/LoggedInView.tsx)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Chat list search), [Next version](../TELEMENT.md#next-version).
- Tests: [RoomListSearchViewModel.test.ts](../apps/web/src/viewmodels/room-list/RoomListSearchViewModel.test.ts), [ChatListSearchViewModel.test.ts](../apps/web/src/viewmodels/telement/room-list/ChatListSearchViewModel.test.ts), [room-list-search.spec.ts](../apps/web/playwright/e2e/left-panel/room-list-panel/room-list-search.spec.ts).

**On phones:**

- The field is at the top of the chat list. Telegram for iOS keeps it under the title, revealed by pulling the list down; Telegram for Android opens it from a magnifier in the top bar.
- The keyboard's Search key opens the first result; Back or Cancel closes the search.
- With a hardware keyboard, Cmd/Ctrl+Shift+F, and Cmd/Ctrl+F with no chat open, focus the field.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-020 Chat list search: results and sources

**What:** Telegram's search results in the chat list's place: recent chats and searches before typing, then the user's chats, people and public rooms from the server, and messages of all chats.

**Behavior:**

- The results cover everything under the search row; the list behind can't be reached and keeps its scroll position. The region is named "Search results", each section by its heading.
- Before anything is typed:
    - "Recent chats": a sideways strip of the 8 chats opened most recently (48px avatars in 64px cells, names in 11px, no scrollbar), which a mouse wheel scrolls too.
    - "Recent": up to 10 chats picked from earlier searches, newest first, with an accent "Clear" text button.
    - With neither: the hint "Search your chats, people and messages.".
- With a query:
    - "Chats", at once, the 50 with the latest activity, latest first: the user's joined or invited rooms and DMs whose normalized name contains the query (lower case; accents, hidden characters, spaces and punctuation removed), whose address contains it, or, for a DM, whose other member's name or Matrix ID contains it. Subtitle: the DM partner's Matrix ID, or "N members".
    - "Global search", after a pause: people from the server's user directory and public rooms from the user's own server's directory, 20 of each asked for, people first, 5 shown until "Show more" (an accent text button at the end of the heading). It leaves out the user, people with a DM the user is in or invited to (by `m.direct`, so a DM the user left doesn't count), and rooms the user is in or invited to. People show their Matrix ID; rooms "N members". A failed directory search shows nothing for it.
    - "Messages", after the same pause: messages and stickers of all chats, newest first, more loading when the end of the list comes into view. Room names and topics the server also matches are left out. Each shows the chat's name, the date in the chat list format (TL-LST-010) and "Sender: text".
    - "Couldn't search messages" with an accent "Retry" text button, at the end of "Messages" and in place of its notice (TL-LST-022), when the search or a further page fails, as offline. The messages found stay, and nothing is asked for again until Retry.
    - "No results" when nothing matches, nothing is loading or failed and the server has no more pages of messages.
- Server searches start 350ms after the last key; their sections show a spinner from the first key, so "No results" doesn't flash. An answer to an older query is dropped.
- Rows: 40px avatar, 15px semibold name with a 13px date at the end, 13px secondary line, 8px corners, on the chat list's edges: content 12px from the panel's edge, highlights 4px. Headings are 13px semibold secondary text on the same 12px edge. Only the active result is filled, in the pressed fill. In a panel narrower than 84px plus 6.5 times the base font size, dates are left out so that names keep their room.
- Opening: a chat opens it; a person starts a DM that is created with the first message; a public room opens a preview through the user's server; a message opens its chat at it. A chat chosen from "Chats" or "Recent" moves to the front of the recent searches; one from the strip doesn't.
- Never listed: unsent DMs and sticker pack rooms (TL-LST-023).
- No media tabs, unlike Telegram, as Matrix search can't filter by type.

**Data and interop:**

- People: `POST /_matrix/client/v3/user_directory/search` `{"search_term": "ann", "limit": 20}`.
- Public rooms: `POST /_matrix/client/v3/publicRooms` `{"limit": 20, "filter": {"generic_search_term": "ann"}}`.
- Messages: `POST /_matrix/client/v3/search` with `room_events` (`search_term`, `filter.limit` 10, `order_by` `recent`, `event_context` with one event before and after and profiles); pages through `next_batch`. Results other than `m.room.message` and `m.sticker` are dropped. The local index's results are merged in (TL-LST-022).
- Recent searches: account setting `SpotlightSearch.recentSearches` (room IDs, newest first, at most 10) in `im.vector.web.settings`, shared with the search dialog and Element Web. "Clear" writes `[]`. Keep the object's other keys when writing (TL-DAT-013).
- Recent chats: Element's breadcrumbs, account data `im.vector.setting.breadcrumbs` `{"recent_rooms": [...]}`.
- Strings: `telement|chat_search|*`.

**Settings:** None.

**Desktop reference:**

- [ChatListSearchViewModel.ts](../apps/web/src/viewmodels/telement/room-list/ChatListSearchViewModel.ts), [ChatListSearchResults.tsx](../apps/web/src/telement/room-list/ChatListSearchResults.tsx), [ChatListSearchView.tsx](../packages/shared-components/src/telement/room-list/ChatListSearchView/ChatListSearchView.tsx), [ChatListSearchView.module.css](../packages/shared-components/src/telement/room-list/ChatListSearchView/ChatListSearchView.module.css), [Searching.ts](../apps/web/src/Searching.ts)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Chat list search).
- Tests: [ChatListSearchViewModel.test.ts](../apps/web/src/viewmodels/telement/room-list/ChatListSearchViewModel.test.ts), [ChatListSearchView.test.tsx](../packages/shared-components/src/telement/room-list/ChatListSearchView/ChatListSearchView.test.tsx), [room-list-search.spec.ts](../apps/web/playwright/e2e/left-panel/room-list-panel/room-list-search.spec.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-021 Type to search from the chat list

**What:** A character typed while the chat list has keyboard focus goes into its search field, as in Telegram. Element sent it to the composer.

**Behavior:**

- Applies when a room row or the list itself has focus, not a button inside a row such as "…", and no dialog is open.
- Only printable characters: Space, Enter, the arrows, Home and End keep their list meaning; Ctrl and Cmd shortcuts are left alone; Alt is allowed, as it types accented letters on some keyboards; keys during text composition (IME) are ignored.
- The search opens with that character as its text and the field focused, before the next key arrives.

**Data and interop:** None (local presentation only).

**Settings:** None.

**Desktop reference:**

- [openSearchOnTyping.ts](../apps/web/src/telement/room-list/openSearchOnTyping.ts)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Chat list search).
- Tests: [openSearchOnTyping.test.tsx](../apps/web/src/telement/room-list/openSearchOnTyping.test.tsx).

**On phones:**

- Only with a hardware keyboard.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-022 Encrypted-chat message search needs a local index

**What:** Message search finds encrypted messages only where a local index exists; elsewhere it says so.

**Behavior:**

- Telement Desktop merges the server's results (unencrypted chats) with its index of decrypted events (encrypted chats), as Element Desktop does.
- Without an index, the Messages section ends with a notice when any of the user's chats is encrypted: in a browser "Messages of encrypted chats can be searched only in Telement Desktop."; in Telement Desktop, with the setting off or an index that failed to open, "Messages in encrypted chats can't be searched. Check Message search in Settings › Security & privacy.".
- Desktop's index is Seshat; the Windows build ships Microsoft's `VCRUNTIME140.dll` for it, and a Mac build keeps only its own architecture's.

**Data and interop:**

- The index is local and encrypted on disk.
- Strings: `telement|chat_search|encrypted_notice`, `telement|chat_search|encrypted_notice_desktop`.

**Settings:** `enableEventIndexing` (device, default on; upstream), Settings › Security & privacy › Message search, "Enable message search in encrypted rooms" (Desktop only).

**Desktop reference:**

- [ChatListSearchViewModel.ts](../apps/web/src/viewmodels/telement/room-list/ChatListSearchViewModel.ts) (`messagesNotice`), [EventIndexPeg.ts](../apps/web/src/indexing/EventIndexPeg.ts), [Searching.ts](../apps/web/src/Searching.ts), [seshat.ts](../apps/desktop/src/seshat.ts)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Chat list search).
- Tests: [ChatListSearchViewModel.test.ts](../apps/web/src/viewmodels/telement/room-list/ChatListSearchViewModel.test.ts).

**On phones:**

- The notice gets wording of its own (open question 24): "Encrypted messages are found from the time this device started indexing them."
- The server's results for unencrypted chats are merged in as on Desktop.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-023 Sticker pack rooms are not chats

**What:** Rooms that hold sticker packs, such as the user's private pack room, never show as chats and never notify.

**Behavior:**

- A room whose create event has an image pack room type (MSC4476) is left out of: the chat list, its row badges and the app badge's count, the threads popup, the search dialog, the chat list search, the Forward dialog, `#` room autocomplete, a space's Add existing rooms, and any other room picker an app has, such as a share sheet's; also a space's room list and suggested rooms, the room directory and public room search (by the `room_type` the server gives), and message search's results; recently viewed rooms and recent searches; and the rooms offered to leave with a space (TL-ROM-017), as leaving the user's private pack room deletes their packs.
- Nothing in such a room notifies, plays a sound or counts toward a badge, whatever the push rules say. On phones a push for one is dropped.
- Accepted: a space's room count is the server's number, which includes them, and an app whose SDK gives no room type for directory results hides only the pack rooms it knows. Telement publishes none in the directory (TL-STK-016).
- This covers the user's private pack room (TL-STK-004) and public shared-pack rooms joined later (TL-STK-016).
- The private pack room is named "Telement stickers" with the topic "Your sticker packs from Telement. Leaving this room deletes them.", has no avatar and is tagged `m.lowpriority`, so clients that list it show it at the bottom with a warning.

**Data and interop:**

- `m.room.create` content `type` `"m.image_pack"` or `"com.beeper.image_pack"`, for example `{"type": "com.beeper.image_pack"}`.
- Other Matrix clients show these rooms as chats. Leaving the private pack room loses the user's packs.

**Settings:** None.

**Desktop reference:**

- [imagePackRoom.ts](../apps/web/src/telement/stickers/imagePackRoom.ts), [isRoomVisible.ts](../apps/web/src/stores/room-list-v3/isRoomVisible.ts)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Stickers), [Stickers pane](../TELEMENT.md#stickers-pane) (The pack room).
- Tests: [isRoomVisible.test.ts](../apps/web/src/stores/room-list-v3/isRoomVisible.test.ts), [stickers.spec.ts](../apps/web/playwright/e2e/stickers/stickers.spec.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-024 Chat list panel layout and order

**What:** The order of the chat list panel from top to bottom.

**Behavior:**

- Top to bottom, all on the 12px content edge: the search row (at least 64px tall, a divider under it); the header (TL-LST-018); the filter chips (TL-LST-002); docked toasts (TL-LST-016); the list.
- The list: a loading skeleton until the rooms have loaded, the empty states (TL-LST-003), or the rows (TL-LST-004).
- Upstream's "Unread messages" pill (arrow-down icon) floats at the list's bottom while a chat with a server count, a mention, an invitation or an unsent message is below the visible part (not one with only an activity dot or a muted chat's gray count). Clicking it scrolls the first such chat into view without opening it.
- The panel sits between the space panel (TL-ROM-008) and the room. Its width is upstream's: 200px to 370px, 370px by default, collapsible, kept per device.
- Keyboard (upstream): the list is one Tab stop (TL-FND-048); Up, Down, Home, End, Page Up and Page Down move through rows; Alt+Up and Alt+Down (Option on macOS) open the previous or next chat, and with Shift the previous or next unread one, in the displayed order.

**Data and interop:** None (local presentation only). Upstream device settings `RoomList.panelSize` and `RoomList.isPanelCollapsed`.

**Settings:** None.

**Desktop reference:**

- [RoomListPanel.tsx](../apps/web/src/components/views/rooms/RoomListPanel/RoomListPanel.tsx), [\_RoomListPanel.pcss](../apps/web/res/css/views/rooms/RoomListPanel/_RoomListPanel.pcss), [RoomListView.tsx](../packages/shared-components/src/room-list/RoomListView/RoomListView.tsx)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Room list status, toasts and filters, Chat list search, Keyboard).
- Tests: [RoomListPanelEdge.test.tsx](../packages/shared-components/src/room-list/RoomListPanelEdge.test.tsx), [room-list-panel.spec.ts](../apps/web/playwright/e2e/left-panel/room-list-panel/room-list-panel.spec.ts), [room-list-unread-toast.spec.ts](../apps/web/playwright/e2e/left-panel/room-list-panel/room-list-unread-toast.spec.ts), [room-list-collapse.spec.ts](../apps/web/playwright/e2e/left-panel/room-list-panel/room-list-collapse.spec.ts).

**On phones:**

- The chat list is the app's root screen, in the same order. The spaces are a strip of tabs over it, "All chats" first (open question 17, TL-ROM-008).
- Tablets in landscape can keep spaces, chat list and chat side by side.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-025 Sort orders

**What:** The three sorts of the header's sort menu, from upstream, with pinned chats always first.

**Behavior:**

- "Latest activity" (default): newest activity first (the time of TL-LST-010), except that low priority chats sink below the rest, low priority and muted ones below those, and muted chats to the very bottom.
- "Unread first": each chat takes the first group that applies: invitations, chats with a call (not video rooms), mentions, chats with an unread count or marked as unread, chats with an activity dot, the rest, low priority, muted; newest activity first within each. So a low priority chat with a mention sorts with the mentions, and a chat both low priority and muted with the low priority ones. A muted chat stays in the muted group even with its gray count (TL-LST-012), but one marked as unread joins the unread group.
- "A-Z": by name, in the system's default collation.
- Pinned chats come first in each sort, both groups in that sort (TL-LST-011).
- The choice is kept per device and applies to every space and filter.

**Data and interop:** Device setting `RoomList.preferredSorting`: `"Recency"` (default), `"Unread"` or `"Alphabetic"`.

**Settings:** `RoomList.preferredSorting`, set only from the sort menu (TL-LST-018).

**Desktop reference:**

- [RecencySorter.ts](../apps/web/src/stores/room-list-v3/skip-list/sorters/RecencySorter.ts), [UnreadSorter.ts](../apps/web/src/stores/room-list-v3/skip-list/sorters/UnreadSorter.ts), [AlphabeticSorter.ts](../apps/web/src/stores/room-list-v3/skip-list/sorters/AlphabeticSorter.ts), [PinnedFirstSorter.ts](../apps/web/src/telement/room-list/PinnedFirstSorter.ts)
- Tests: [UnreadSorter.test.ts](../apps/web/src/stores/room-list-v3/skip-list/sorters/UnreadSorter.test.ts), [PinnedFirstSorter.test.ts](../apps/web/src/telement/room-list/PinnedFirstSorter.test.ts), [room-list-filter-sort.spec.ts](../apps/web/playwright/e2e/left-panel/room-list-panel/room-list-filter-sort.spec.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-LST-026 Avatar decorations on chat rows

**What:** The 48px row avatar carries at most one small mark at its bottom end: low priority, video room, public room, or a DM partner's presence.

**Behavior:**

- The first that applies: low priority (16px arrow-down, tertiary gray), video room (16px video icon, tertiary gray), public room (16px globe in the accent), the DM partner's presence: an 8px dot, accent when online, light gray (quaternary) when away, a struck-through dot (tertiary) when busy. Offline or unknown presence shows nothing (TL-FND-045).
- Placement: on the avatar's circle at 45° toward the bottom end, centered at (41px, 41px) of the 48px avatar, which is cut out with a 2px gap around the mark (a 20px circle for icons, 12px for the dot).
- On the selected plate the icons turn white (TL-LST-005).
- Each mark has a tooltip and accessible label: "This is a low priority room", "This room is a video room", "This room is public", "Online", "Away", "Busy".
- Letter avatars are Telegram's gradients (TL-FND-044).

**Data and interop:** None (local presentation only). Reads `m.lowpriority`, the room type, join rules and `m.presence` (upstream); many servers turn presence off.

**Settings:** None.

**Desktop reference:**

- [\_RoomAvatarView.pcss](../apps/web/res/css/views/avatars/_RoomAvatarView.pcss), [DecoratedRoomAvatarView.tsx](../apps/web/src/components/views/avatars/DecoratedRoomAvatarView.tsx), [RoomAvatarViewModel.ts](../apps/web/src/components/viewmodels/avatars/RoomAvatarViewModel.ts)
- TELEMENT.md [Behavior changes](../TELEMENT.md#behavior-changes) (Presence).
- Tests: [RoomAvatarDecorations.test.browser.ts](../apps/web/src/telement/room-list/RoomAvatarDecorations.test.browser.ts), [room-list.spec.ts](../apps/web/playwright/e2e/left-panel/room-list-panel/room-list.spec.ts).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐
