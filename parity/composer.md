# Composer and input

Everything below a chat's timeline: the composer's layout and text field, the reply bar, the attachment menu, the emoji, stickers and GIFs drawer, the autocomplete, recording from the record button, sticker suggestions, the upload dialog's compression choice, formatting and the composer's keys. The main reference is Telegram for macOS. Telegram Desktop supplies Ctrl+Up and Ctrl+Down and the docked drawer; Telegram's phone apps supply slide to cancel. What the drawer's tabs hold and what a recording turns into are in the stickers-gifs, media and data-protocol areas, linked by ID.

### TL-CMP-001 Telegram composer layout

**What:** One layout, Telegram for macOS's: a paperclip before the text field, the emoji button at its end, then a record button while the field is empty or Send once there is something to send.

**Behavior:**

- This is the only layout; no setting brings Element's back.
- The row, from the start: paperclip (TL-CMP-002), text field (TL-CMP-016), the rich text lab's "Show formatting" button when that lab is on (TL-CMP-017), emoji button (TL-CMP-007), send slot.
- The send slot holds the first of these that applies:
    - the record button while a recording runs;
    - Send while there is text, or a stopped voice recording under review;
    - the record button (TL-CMP-010) while the field is empty, the user may post and the room isn't replaced, unless the composer is narrow: the room is 500px wide or less, or the card of a thread, or of the chat beside a call or a maximized widget, 400px or less. The right panel opens 320px wide, so a thread shows no record button until the panel is widened; beside a call or a maximized widget it opens 420px wide, so the chat there shows one;
    - nothing.
- Every button is 36px with a 20px glyph and a round gray hover fill, one gray step darker while pressed. Buttons stay beside the last line of text as it wraps, centered on the one-line height (7px above the bottom in the plain composer).
- While its menu or drawer is open, the paperclip's or emoji button's glyph is in the accent, with no fill unless hovered.
- The placeholder is always "Write a message…", also in replies, threads and encrypted rooms.
- The composer has no encryption indicator. The room header shows the room's encryption (TL-ROM-006).
- The bar looks the same in rooms, threads and the right panel's timeline card: 1px top border, 8px side padding, 8px between the field and the buttons on either side, 6px between the buttons after it.
- Menus opened from the composer (the paperclip menu, the drawer, the location menu) open 8px above its top border, as the autocomplete does.
- Kept from Element: the "You do not have permission to post to this room" row, the replaced-room notice with its link, the identity warning and the URL preview above the row. The composer is a region named "Message composer".
- Removed from Element: the "+" overflow menu, the integration manager's sticker button (TL-STK-001), and the rich text composer's own emoji button and lock.

**Data and interop:** None. String `telement|composer|placeholder`.

**Settings:** None. Removed `MessageComposerInput.showStickersButton` ("Show stickers button").

**Desktop reference:**

- Code: [MessageComposer.tsx](../apps/web/src/components/views/rooms/MessageComposer.tsx) (`showsRecordButton`, `render`), [TelegramComposerActions.tsx](../apps/web/src/telement/composer/TelegramComposerActions.tsx), [\_TelegramComposer.pcss](../apps/web/res/css/telement/_TelegramComposer.pcss), [\_MessageComposer.pcss](../apps/web/res/css/views/rooms/_MessageComposer.pcss), [Measured.ts](../apps/web/src/components/views/elements/Measured.ts), [ThreadView.tsx](../apps/web/src/components/structures/ThreadView.tsx) and [TimelineCard.tsx](../apps/web/src/components/views/right_panel/TimelineCard.tsx) (the narrow widths)
- TELEMENT.md: [One drawer](../TELEMENT.md#one-emoji--stickers--gif-drawer-and-the-composer); [upstream merge log](../TELEMENT.md#upstream-merge-log) `v1.12.37-rc.1` ("Stays deleted")
- Tests: [TelegramComposerLayout.test.tsx](../apps/web/src/telement/composer/TelegramComposerLayout.test.tsx), [TelegramComposer.test.browser.ts](../apps/web/src/telement/composer/TelegramComposer.test.browser.ts), [CIDER.spec.ts](../apps/web/playwright/e2e/composer/CIDER.spec.ts), [RTE.spec.ts](../apps/web/playwright/e2e/composer/RTE.spec.ts)

**On phones:**

- The narrow rule doesn't apply: the record button always shows.
- The emoji button opens the drawer in every state. Telegram for iOS turns its stickers button into an emoji button while typing.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-002 Attachment menu

**What:** The paperclip opens a menu of what can be attached: photos and videos, files, options that modules add, a poll and a location.

**Behavior:**

- The paperclip's tooltip and its menu's hidden title are "Attachment". The menu opens upward, lined up with the paperclip's start.
- Items, in order, each with a 16px Compound icon:
    - "Photo or video" (image icon): the system file picker limited to `image/*,video/*`, several files at once.
    - "File" (document icon): any file type. Element called it "Attachment".
    - Upload options that modules add.
    - "Poll" (polls icon): not in threads, and only while `MessageComposerInput.showPollsButton` is on. It opens Element's poll dialog, or the error "Permission required" / "You do not have permission to start polls in this room."
    - "Location" (location pin icon): only in a browser, as Element hides it in its desktop app, with `UIFeature.LocationSharing` on and for members of the room. It opens Element's location menu. The location replies to the message the composer replies to and goes to the composer's thread.
- Several picked files are sent as one message each, in the order they were picked. When the composer is replying, all of them are replies, and the composer stops replying. Desktop sends no captions: text in the composer stays there as a draft. An app that can show a received gallery (MSC4274) does, with one placeholder (TL-MED-009) and one Hide for the whole gallery.
- Picked files take the same path as pasted and dropped ones: Element's upload confirmation dialog (with TL-CMP-015's compression choice), the upload bar, encryption in encrypted rooms.
- The paperclip isn't shown when the user can't send messages.
- Ctrl+click on the paperclip skips the menu and runs "Photo or video".
- Location maps come from the homeserver's tile server, else OpenFreeMap (TL-FND-009).

**Data and interop:** Element's unchanged events: media messages, MSC3381 poll starts, static and live locations. The poll item checks that the user may send poll start events. Strings `telement|composer|photo_or_video`, `telement|composer|file`, Element's `composer|poll_button`, `common|location`, `common|attachment`.

**Settings:** `MessageComposerInput.showPollsButton` (account, default `true`; Element's, with no row in Settings). `UIFeature.LocationSharing` (config, Element's).

**Desktop reference:**

- Code: [AttachButton.tsx](../apps/web/src/telement/composer/AttachButton.tsx), [AttachMenuViewModel.ts](../apps/web/src/viewmodels/telement/composer/AttachMenuViewModel.ts), [UploadButton.tsx](../packages/shared-components/src/room/composer/UploadButton/UploadButton.tsx)
- TELEMENT.md: [One drawer](../TELEMENT.md#one-emoji--stickers--gif-drawer-and-the-composer); [What makes it Telement](../TELEMENT.md#what-makes-it-telement) (no map tile key)
- Tests: [AttachButton.test.tsx](../apps/web/src/telement/composer/AttachButton.test.tsx), [AttachMenuViewModel.test.ts](../apps/web/src/viewmodels/telement/composer/AttachMenuViewModel.test.ts), [TelegramComposerLayout.test.tsx](../apps/web/src/telement/composer/TelegramComposerLayout.test.tsx)

**On phones:**

- The menu is a bottom sheet with the same items in the same order, and no sticker item: stickers come from the drawer.
- "Photo or video" opens the system's photo picker, "File" its file picker.
- "Location" is offered, unlike in Telement Desktop (map service: TL-FND-009).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-003 Reply preview `Reply to <name>`

**What:** While replying, a flat bar above the text field says `Reply to <name>` in the sender's color, with a one-line excerpt of the message, as in Telegram.

**Behavior:**

- Title: `Reply to <name>`, 15px semibold in the sender's name color, on one line with an ellipsis. The name is the display name (isolated for right-to-left text), else the user ID. If another member has the same name, their Matrix ID follows in 13px regular secondary text, drawn as typed.
- Excerpt: one line, with no second sender row.
    - Media show a 44px-high thumbnail (a video without its length), and a location or live location a 66 × 44px one without map controls or live status.
    - A video message shows a 30px round still and "Video message", or a plain disc while there is no still (TL-MED-019).
    - A voice message that is playing keeps playing in the quote, with the message's player (TL-MED-021).
    - A message that can't be drawn shows the timeline's error there; the title and the × stay.
- A 2px quote line in the sender's color runs along title and excerpt, 12px from the title and in line with the paperclip's glyph (13px from the bar's start). Forced colors keep it. In right-to-left text it is on the right and the cancel button on the left.
- Cancel: a 20px × in a round 28px target at the title row's end, labeled "Cancel reply"; gray, primary with the gray fill on hover and focus. Escape in the composer cancels the reply too (TL-CMP-018).
- The bar is at most half the window's height, then scrolls.
- Screen readers hear `Reply to <name>` whenever another message is chosen, and "Reply canceled" when the walk ends the reply (TL-CMP-005), which both happen with the focus in the composer. Sending the reply or canceling it another way says nothing.

**Data and interop:** None. The reply itself is `m.relates_to.m.in_reply_to` on the message sent (TL-TML-034). Strings `telement|composer|reply_to` ("Reply to %(name)s"), `telement|composer|cancel_reply`, `telement|composer|reply_canceled`.

**Settings:** None.

**Desktop reference:**

- Code: [ReplyPreview.tsx](../apps/web/src/components/views/rooms/ReplyPreview.tsx), [\_ReplyPreview.pcss](../apps/web/res/css/views/rooms/_ReplyPreview.pcss), [ReplyTileViewModel.ts](../apps/web/src/viewmodels/room/timeline/event-tile/ReplyTileViewModel.ts)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) ("Reply preview")
- Tests: [ReplyPreview.test.tsx](../apps/web/src/components/views/rooms/ReplyPreview.test.tsx), [ReplyPreview.test.browser.ts](../apps/web/src/components/views/rooms/ReplyPreview.test.browser.ts), [TelegramComposer.test.browser.ts](../apps/web/src/telement/composer/TelegramComposer.test.browser.ts)

**On phones:**

- Swiping a message (TL-TML-022) or the message menu starts a reply. The × cancels it, and so does the system's back gesture where there is one.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-004 Things sent beside the composer reply like the composer

**What:** Stickers, GIFs and video messages go where a typed message would: the composer's room or thread, as a reply to the message the composer replies to.

**Behavior:**

- Applies to stickers and GIFs from the drawer, popover or docked, stickers from the suggestions (TL-CMP-014) and from a pack's preview sheet (TL-STK-008), and video messages. Voice messages go to the same place and reply the same way.
- Each room's and thread's composer keeps its own reply, which every sender in that chat can read.
- A reply mentions the replied-to sender in `m.mentions`, never the user themselves. Without a reply `m.mentions` is `{}`.
- Inside a thread, a reply is a real reply within the thread. Without one, everything sent there (typed messages, stickers, GIFs, files, locations, voice and video messages) carries the thread's fallback reply, to the thread's latest sent message or, when it has none, its root.
- Sending clears the composer's reply. A sticker, GIF or video message also makes its timeline jump to the bottom if `scrollToBottomOnMessageSent` is on, as typed messages do; a voice message doesn't. The timeline is the one above the composer: the room's, a thread's, or that of the chat beside a call or a maximized widget.
- In a direct message that doesn't exist yet, the sticker, GIF or video message is sent once the room is created; nothing shows before.
- Guests sending a GIF are asked to register instead.

**Data and interop:** Standard relations. A sticker sent as a reply, abridged (TL-DAT-007 has the full `info`):

```json
{
    "type": "m.sticker",
    "content": {
        "body": "😄",
        "url": "mxc://example.org/abc",
        "info": { "w": 256, "h": 256, "mimetype": "image/webp", "size": 18234 },
        "m.mentions": { "user_ids": ["@alice:example.org"] },
        "m.relates_to": { "m.in_reply_to": { "event_id": "$replied" } }
    }
}
```

In a thread the relation is `{"rel_type": "m.thread", "event_id": "$root", "is_falling_back": false, "m.in_reply_to": {"event_id": "$replied"}}`. Without a reply, `is_falling_back` is `true` and `m.in_reply_to` names the thread's latest sent message, or `$root` when there is none. The contents themselves are in TL-DAT-007, TL-STK-019 and TL-DAT-009.

**Settings:** `scrollToBottomOnMessageSent` (account, default `true`), Element's "Jump to the bottom of the timeline when you send a message" in Settings > Preferences.

**Desktop reference:**

- Code: [composerReplies.ts](../apps/web/src/telement/composer/composerReplies.ts), [clearReplyAndScroll.ts](../apps/web/src/telement/composer/clearReplyAndScroll.ts), [useComposerTarget.ts](../apps/web/src/telement/composer/useComposerTarget.ts), [sendSticker.ts](../apps/web/src/telement/stickers/sendSticker.ts), [sendGif.ts](../apps/web/src/telement/gifs/sendGif.ts) (`threadRelation`), [sendVideoNote.ts](../apps/web/src/telement/video-notes/sendVideoNote.ts), [messages.ts](../apps/web/src/utils/messages.ts) (`attachMentions`)
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Sending")
- Tests: [composerReplies.test.ts](../apps/web/src/telement/composer/composerReplies.test.ts), [sendSticker.test.ts](../apps/web/src/telement/stickers/sendSticker.test.ts), [sendGif.test.ts](../apps/web/src/telement/gifs/sendGif.test.ts), [sendVideoNote.test.ts](../apps/web/src/telement/video-notes/sendVideoNote.test.ts)

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-005 Choose the reply target with Ctrl/Cmd+Up and Down

**What:** From the room's empty composer, Ctrl+Up and Ctrl+Down (Cmd on macOS, where Ctrl+Up and Down are Mission Control's) step the reply target through the timeline, as in Telegram Desktop.

**Behavior:**

- Only in the room's own plain composer (not a thread's or the rich text lab's), and only while it is empty or still has a target chosen with these keys. Otherwise the keys move the caret. The other platform's modifier is left alone.
- Candidates are the loaded timeline's visible messages that can be acted on. Edits, poll ends and other hidden events, and removed messages, are skipped.
- Up starts at the newest message when there is no reply, or when the replied message isn't loaded, then moves to older ones and stops at the oldest loaded. Down moves to newer ones; past the newest it stops replying, and screen readers hear "Reply canceled". Down with no reply does nothing.
- The chosen message becomes the composer's reply (TL-CMP-003), scrolls into view if needed and shows the selection band (TL-TML-023). Focus stays in the composer.
- The walk ends when the reply is sent, cancelled or replaced another way.
- Settings > Keyboard lists them under Composer as "Reply to the previous message" (Ctrl+↑, ⌘↑ on macOS) and "Reply to the next message" (Ctrl+↓, ⌘↓).

**Data and interop:** None. Key binding IDs `KeyBinding.telementReplyToPreviousMessage`, `KeyBinding.telementReplyToNextMessage`; strings `telement|keyboard|reply_to_previous_message`, `telement|keyboard|reply_to_next_message`.

**Settings:** None (shown in Settings > Keyboard, not configurable).

**Desktop reference:**

- Code: [replyWalk.ts](../apps/web/src/telement/room/replyWalk.ts), [SendMessageComposer.tsx](../apps/web/src/components/views/rooms/SendMessageComposer.tsx) (`canWalkReplyTargets`), [RoomView.tsx](../apps/web/src/components/structures/RoomView.tsx) (`walkReplyTarget`), [KeyboardShortcuts.ts](../apps/web/src/accessibility/KeyboardShortcuts.ts)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) ("Replying")
- Tests: [replyWalk.test.ts](../apps/web/src/telement/room/replyWalk.test.ts), [SendMessageComposer.test.tsx](../apps/web/src/components/views/rooms/SendMessageComposer.test.tsx), [RoomView.test.tsx](../apps/web/src/components/structures/RoomView.test.tsx)

**On phones:**

- Hardware keyboards only: Cmd on iOS, Ctrl on Android.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-006 Floating autocomplete

**What:** Suggestions for mentions, rooms, commands and emoji float above the composer as a menu with dense rows, instead of Element's attached panel.

**Behavior:**

- Element's triggers are unchanged: `@` people and @room, `#` rooms, `/` commands, `:` emoji.
- It spans the text field's width, in a right panel card's composer to the end of the send slot, 8px above the composer's top border (above the rich text field's border in that lab), with a 1px border, the menus' 12px corners and the floating shadow, one gray step lighter than the page in dark themes.
- Rows are at least 32px, 4px inset from the menu's edge, with an 8px radius, 4px 12px padding and 15px text. The avatar or emoji sits 16px in, the name 10px after it. A user ID or room address ends at the row's end, in 13px secondary text drawn as typed. Command arguments and descriptions are 13px secondary, not italic.
- Hover takes the secondary hover fill; the row chosen with the arrow keys and a pressed row take the darker pressed fill.
- Sections are separated like menu groups (1px line, 2px from the rows). Their titles are 13px semibold secondary, padded 8px 12px, without Element's emoji: "Commands", "Emoji", "Room notification".
- `#` leaves out rooms that hold sticker packs (MSC4476 room types, TL-LST-023).
- Tab in an empty composer moves the focus on (Element opened name completion). Once something is typed, Tab completes names as before.
- It never shows together with sticker suggestions (TL-CMP-014).
- Accessible names are sentence case: "User autocomplete", "Room autocomplete", "Emoji autocomplete" and so on.

**Data and interop:** None. Mentions are Element's pills and `m.mentions`.

**Settings:** Element's, unchanged, in Settings > Preferences > Composer: "Enable emoji suggestions while typing" (`MessageComposerInput.suggestEmoji`) and "Insert a trailing colon after user mentions at the start of a message" (`MessageComposerInput.insertTrailingColon`).

**Desktop reference:**

- Code: [\_Autocomplete.pcss](../apps/web/res/css/views/rooms/_Autocomplete.pcss), [CommandProvider.tsx](../apps/web/src/autocomplete/CommandProvider.tsx), [EmojiProvider.tsx](../apps/web/src/autocomplete/EmojiProvider.tsx), [NotifProvider.tsx](../apps/web/src/autocomplete/NotifProvider.tsx), [RoomProvider.tsx](../apps/web/src/autocomplete/RoomProvider.tsx) (`getRooms`), [BasicMessageComposer.tsx](../apps/web/src/components/views/rooms/BasicMessageComposer.tsx) (Tab)
- TELEMENT.md: [Colors, type and components](../TELEMENT.md#colors-type-and-components) ("Menus"); [Behavior changes](../TELEMENT.md#behavior-changes) ("Keyboard", "Stickers")
- Tests: [Autocomplete.test.browser.ts](../apps/web/src/telement/Autocomplete.test.browser.ts), [ProviderNames.test.ts](../apps/web/src/autocomplete/ProviderNames.test.ts), [RoomProvider.test.ts](../apps/web/src/autocomplete/RoomProvider.test.ts), [BasicMessageComposer.test.tsx](../apps/web/src/components/views/rooms/BasicMessageComposer.test.tsx)

**On phones:**

- The same list with rows tall enough to touch; a tap completes.
- Phones offer no `/` commands ([open question 25](porting-guide.md#open-questions)).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-007 Emoji, stickers and GIFs drawer

**What:** One drawer for emoji, stickers and GIFs, opened from the emoji button and switched with tabs along its bottom, as in Telegram for macOS.

**Behavior:**

- The emoji button opens it as a popover 8px above the composer, its end on the button's end. It doesn't move when Send appears after the first emoji.
- Tabs: "Emoji" and "Stickers" always, then "GIFs" only when the build has a GIPHY key, all in threads too. It opens on the tab used last in this session, Emoji at first.
- It is 340px wide, with every tab's picker `min(450px, 80vh)` tall, so switching tabs never resizes it.
- Corners are concentric with the pills inside: 26px at the top (36px pills 8px in), 24px at the bottom (32px tabs 8px in), 1px more on the outer menu for its border. Only search fields have selectable text.
- The tab bar sits under a 1px separator, with 8px padding and 4px gaps. Tabs share the width, at least 32px tall, 13px semibold; the selected one has a subtle secondary fill and primary text, and an outline in forced colors, the others secondary text and a gray hover fill. Left and Right move between tabs, wrapping around, and a character typed on them goes into the open tab's search, if it has one, as in the picker itself (TL-CMP-008). In the room's composer "Keep on the side" follows the tabs (TL-CMP-009).
- Emoji tab: Element's emoji picker (TL-CMP-008) without its quick reactions bar and preview strip. A click inserts the emoji at the caret and leaves the drawer open; Enter inserts it and closes the drawer.
- Stickers tab: TL-STK-002. GIFs tab: TL-STK-018. Sending a sticker or GIF closes the drawer.
- Escape or a click outside closes it. Closing returns focus to the emoji button.
- On open, focus goes to the emoji picker's selected category or the content's own choice, else the selected drawer tab, never the search field. A sticker's or GIF's menu opened from the drawer can take the focus.
- Screen readers: the button, "Emoji", says it opens a dialog, which has the same name, and whether it is open; the tabs are a tab list.

**Data and interop:** Picked emoji go into the emoji history, `m.recent_emoji` (TL-TML-020). "Frequently used" shows the 24 with the highest `total`, newer first among equals. Config `giphy.api_key` (TL-DAT-014). Strings `common|emoji`, `telement|composer|stickers`, `telement|composer|gifs`.

**Settings:** None.

**Desktop reference:**

- Code: [ComposerDrawerButton.tsx](../apps/web/src/telement/composer/ComposerDrawerButton.tsx), [ComposerDrawer.tsx](../apps/web/src/telement/composer/ComposerDrawer.tsx), [ComposerDrawerViewModel.ts](../apps/web/src/viewmodels/telement/composer/ComposerDrawerViewModel.ts), [ComposerDrawerView.tsx](../packages/shared-components/src/telement/room/composer/ComposerDrawerView/ComposerDrawerView.tsx), [Picker.module.css](../packages/shared-components/src/telement/core/Picker.module.css), [\_ComposerDrawer.pcss](../apps/web/res/css/telement/_ComposerDrawer.pcss), [EmojiPickerWithRecents.tsx](../apps/web/src/emojipicker/EmojiPickerWithRecents.tsx), [recent.ts](../apps/web/src/emojipicker/recent.ts)
- TELEMENT.md: [One drawer](../TELEMENT.md#one-emoji--stickers--gif-drawer-and-the-composer) ("Focus")
- Tests: [ComposerDrawerButton.test.tsx](../apps/web/src/telement/composer/ComposerDrawerButton.test.tsx), [ComposerDrawerViewModel.test.ts](../apps/web/src/viewmodels/telement/composer/ComposerDrawerViewModel.test.ts), [ComposerDrawerView.test.tsx](../packages/shared-components/src/telement/room/composer/ComposerDrawerView/ComposerDrawerView.test.tsx), [EmojiPickerMenus.test.browser.ts](../apps/web/src/telement/EmojiPickerMenus.test.browser.ts)

**On phones:**

- Recommended: the drawer takes the keyboard's place, at the keyboard's height, so switching between them doesn't move the composer, and a sideways swipe moves between the tabs, as in Telegram for macOS.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-008 Picker tabs, search and keys

**What:** The emoji, sticker and GIF pickers and the reaction picker share Telegram's anatomy: a strip of tabs at the top, a search pill that scrolls away with the content, then the grid, with one set of keys.

**Behavior:**

- Tab strip (stickers and GIFs): 36px tabs, 8px from the top and sides and 4px from the strip's bottom border. It scrolls sideways without a scrollbar, with a mouse wheel too, keeping the selected tab in view. Glyph tabs (24px outline icons in the secondary icon color, primary on hover) mix with image tabs such as pack icons. A tab's label is its accessible name and tooltip (no tooltip on the GIF emoji tabs). An end button ("Create a pack") stays in view while the tabs scroll.
- Emoji category bar: nine categories share the width in 36px tabs. "Frequently used" is a 24px outline clock in the secondary icon color; the others are 😀 🐕 🍎 ⚽️ 🚗 💡 ⁉️ 🏁. A category without matches for the search fades to 30%. The grid is 8 columns of 38px cells with 4px corners, 8px from the edges like the bar and the search.
- The selected tab or category has a 2px accent line with round ends, 8px in from each side of the tab, on the strip's border; forced colors keep it. Hover is a round gray fill.
- Search: a 36px filled pill (TL-FND-040), 8px from the sides, that scrolls away with the content. In the emoji picker a new query scrolls to the top, and the selected category follows what shows under the bar.
- A search that finds nothing shows a magnifier in a 56px tile over a 13px line, in the middle of what the search field leaves, which screen readers hear: "No emoji found", "No stickers found" or "No GIFs found on GIPHY".
- A notice can sit above the search, once per account (stickers: not end-to-end encrypted; GIFs: GIPHY privacy): a 16px icon, 13px secondary text, 12px corners, subtle fill, 8px from the sides, and a 24px button with a 16px × ("Dismiss"). It is a note for screen readers.
- Opening focuses the selected tab or category, never the search field.
- Keys:
    - Any character typed without Ctrl or Meta (Alt types some, such as ą on a Mac), outside an input method composition, goes into the search, which takes the focus with the caret at the end; so does Backspace while there is a query, and a dead key moves the focus there. The search keeps these keys from what is around the picker, such as the room beside the docked drawer (TL-CMP-009), which would type them into the message. Space stays with the focused tab or item.
    - Left, Right, Home and End move between strip tabs, wrapping around; the emoji bar keeps Element's own keys.
    - Down from a tab enters the grid: in the emoji picker at that category's emoji (the one left there if still in view, else the first in view), in the others at the item last marked, else the first. Up from a tab goes to the search field; in the emoji picker Tab and Shift+Tab reach it too.
    - In the search field the arrows move a marked item, which screen readers hear, without taking the focus; the first arrow marks the first item. Enter sends or inserts the marked item, or runs the picker's own submit when none is marked.
    - In the sticker and GIF grids, moving to another row scrolls it to the middle of the view.
- Clearing the search with the pointer hands the focus to the strip (in the emoji picker, to its first enabled category); from the keyboard the field keeps it.

**Data and interop:** None beyond the settings below.

**Settings:** `Stickers.encryptionNoticeDismissed` and `Gifs.privacyNoticeDismissed` (account, default `false`; no row in Settings, set by the notice's ×).

**Desktop reference:**

- Code: [PickerTabStrip.tsx](../packages/shared-components/src/telement/core/PickerTabStrip/PickerTabStrip.tsx), [PickerNotice.tsx](../packages/shared-components/src/telement/core/PickerNotice/PickerNotice.tsx), [PickerSearchField.tsx](../packages/shared-components/src/telement/core/PickerSearchField.tsx), [pickerSearch.ts](../packages/shared-components/src/telement/core/pickerSearch.ts), [usePickerGrid.ts](../packages/shared-components/src/telement/core/usePickerGrid.ts), [EmojiPicker.tsx](../packages/shared-components/src/core/EmojiPicker/EmojiPicker.tsx), [EmojiPicker.module.css](../packages/shared-components/src/core/EmojiPicker/EmojiPicker.module.css)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) ("Search fields")
- Tests: [EmojiPicker.test.tsx](../packages/shared-components/src/core/EmojiPicker/EmojiPicker.test.tsx), [PickerTabStrip.test.tsx](../packages/shared-components/src/telement/core/PickerTabStrip/PickerTabStrip.test.tsx), [PickerNotice.test.tsx](../packages/shared-components/src/telement/core/PickerNotice/PickerNotice.test.tsx)

**On phones:**

- Grids fit the screen's width: emoji cells of about 40pt, as many columns as fit.
- Tapping the search field brings up the keyboard. The keys above apply to hardware keyboards only.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-009 Docked drawer in the side pane

**What:** The drawer can be docked in the right panel, like Telegram Desktop's sidebar, where it stays open while the user sends and moves from chat to chat.

**Behavior:**

- "Keep on the side" (a 32px button with a 20px sidebar icon and that tooltip, after the drawer's tabs) docks it and opens it in the right panel. Only the room's composer offers it; each device remembers the choice.
- Docked, the emoji button opens and closes the drawer as a side pane in place of Room info, Threads or People, and they replace it in turn (TL-ROM-001). Screen readers hear that the button controls the panel.
- The pane has the standard card header, titled after the open tab ("Emoji", "Stickers", "GIFs"), with a "Show above the composer" button (pop-out icon) that closes the pane and undocks, leaving the focus on the emoji button. The drawer fills the pane, square-cornered, its tabs along the bottom.
- Emoji go to the room composer's caret; stickers and GIFs go to the room as TL-CMP-004 says. The drawer stays open after sending.
- What is typed in the drawer goes into its search (TL-CMP-008), also after a click on a sticker, GIF or tab, never into the message. Only a Stickers tab without stickers, which has no search, leaves it to the message.
- Open or closed carries from chat to chat, and is remembered across the home page, spaces' pages, video rooms and rooms the user may only read, which don't show it. A thread or a verification opened from another chat takes its place.
- It closes only from the emoji button, Escape in the pane, another pane, or undocking. Once undocked, it is closed in every room.
- The composer of a thread, or of the chat beside a call or a maximized widget, always opens the drawer above itself, without the dock button.

**Data and interop:** None. Right panel phase `"ComposerDrawer"`, kept in Element's per-room right panel state. Strings `telement|composer|dock`, `telement|composer|undock_drawer`.

**Settings:** `ComposerDrawer.docked` (device, default `false`; no row in Settings, set by the dock and undock buttons).

**Desktop reference:**

- Code: [ComposerDrawerCard.tsx](../apps/web/src/telement/composer/ComposerDrawerCard.tsx), [composerDrawerPane.ts](../apps/web/src/telement/composer/composerDrawerPane.ts), [ComposerDrawerButton.tsx](../apps/web/src/telement/composer/ComposerDrawerButton.tsx), [RightPanelStore.ts](../apps/web/src/stores/right-panel/RightPanelStore.ts) (`handleViewedRoomChange`, `isComposerDrawerOpen`)
- TELEMENT.md: [One drawer](../TELEMENT.md#one-emoji--stickers--gif-drawer-and-the-composer) ("Docked")
- Tests: [ComposerDrawerCard.test.tsx](../apps/web/src/telement/composer/ComposerDrawerCard.test.tsx), [ComposerDrawerButton.test.tsx](../apps/web/src/telement/composer/ComposerDrawerButton.test.tsx), [RightPanelStore.test.ts](../apps/web/src/stores/right-panel/RightPanelStore.test.ts), [stickers.spec.ts](../apps/web/playwright/e2e/stickers/stickers.spec.ts)

**On phones:**

- None: phones have no side panel to dock it in (TL-CMP-007). Tablets with a side panel may offer it later, with the same setting.

**Priority:** Desktop-only

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-CMP-010 Record button and voice/video mode

**What:** While the field is empty, Telegram's record button takes the send slot. A click switches it between voice and video messages; holding it records (TL-CMP-011).

**Behavior:**

- Voice is the default mode; each device remembers the last one. The glyph is a microphone or a video camera, the accessible name and tooltip "Voice message" or "Video message".
- A click (released within 350ms without moving more than 4px) switches the mode and shows a hint for 3 seconds: "Hold to record voice. Click to switch to video." or "Hold to record video. Click to switch to voice." Screen readers aren't told.
- On the focused button any arrow key switches the mode, and so does a click from assistive technology. The hint is then "Press Enter to record voice. Press an arrow key to switch to video." (or the video version), and screen readers hear it.
- Ctrl+Alt+V (Cmd+Option+V on macOS) switches the mode from anywhere in the room or thread, for that timeline's composer, only while its record button shows and nothing is pressed or recording. The tooltip shows the mode's name, and screen readers hear "Switched to video messages" or "Switched to voice messages". Where AltGr+V types a character (Hungarian, Czech or Slovak layouts on Windows), the character wins. On macOS the letter is matched by key position.
- Switching first checks, without opening the devices, that the new mode may use them: the microphone for voice, the camera and microphone for video. If the user hasn't been asked, they are asked then. A refusal keeps the old mode and explains (TL-MED-015 for video; Element's "Unable to access your microphone" and "No microphone found" dialogs for voice).
- The button has no browser context menu.

**Data and interop:** None. Key binding `KeyBinding.telementSwitchRecordMode`. Strings `telement|composer|record_*`, `telement|composer|switched_to_voice`, `telement|composer|switched_to_video`, `telement|keyboard|switch_voice_video_messages` ("Switch between voice and video messages").

**Settings:** `VideoNotes.recordVideo` (device, default `false`, meaning voice; no row in Settings). The shortcut is listed in Settings > Keyboard under Room.

**Desktop reference:**

- Code: [ComposerRecorderViewModel.ts](../apps/web/src/viewmodels/telement/composer/ComposerRecorderViewModel.ts) (`toggleMode`, `checkAccess`, `onSwitchShortcut`), [ComposerRecorder.tsx](../apps/web/src/telement/composer/ComposerRecorder.tsx), [switchRecordMode.ts](../apps/web/src/telement/composer/switchRecordMode.ts), [RecordButtonView.tsx](../packages/shared-components/src/telement/room/composer/RecordButtonView/RecordButtonView.tsx), [KeyboardShortcuts.ts](../apps/web/src/accessibility/KeyboardShortcuts.ts)
- TELEMENT.md: [Video messages](../TELEMENT.md#video-messages-round-video-notes) ("The record button")
- Tests: [ComposerRecorderViewModel.test.ts](../apps/web/src/viewmodels/telement/composer/ComposerRecorderViewModel.test.ts), [RecordButtonView.test.tsx](../packages/shared-components/src/telement/room/composer/RecordButtonView/RecordButtonView.test.tsx), [KeyBindingsManager.test.ts](../apps/web/src/KeyBindingsManager.test.ts), [video-notes.spec.ts](../apps/web/playwright/e2e/video-notes/video-notes.spec.ts)

**On phones:**

- A tap switches the mode, and the hints say "Tap" instead of "Click".

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-011 Hold-to-record gestures: release, slide to cancel, lock

**What:** Hold the record button to record; let go to send, drag left to cancel, drag up to lock the recording so it goes on hands-free.

**Behavior:**

- A press starts only while nothing records and no access check runs. Held for 350ms, it records. Moving more than 4px before that forgets the press; letting go earlier is a click (TL-CMP-010).
- At 350ms the access check runs (TL-CMP-010). If the user was asked just now, nothing records: the hint explains how, and the next press records. If the button was let go during the check, nothing records and "Hold longer to record" shows.
- Starting pauses what is playing.
- While holding:
    - an 80px accent disc with the white 32px mode glyph (solid microphone or video camera) and a soft shadow (0 2px 8px, black at 16%) covers the button's corner in a 120px area, its center 18px up and left of the button's. It springs in over 0.4s, from 10% of its size and with an overshoot (`cubic-bezier(0.34, 1.56, 0.64, 1)`), or at once under reduced motion;
    - behind it a ring of the accent at 20% opacity grows with the microphone level from 80px to 120px, following it over 0.1s;
    - the disc follows the pointer leftward;
    - a lock capsule stands above the disc, its bottom 135px above the disc's center: 32px wide, 56px tall, canvas color, 1px gray border, light shadow (0 1px 4px, black at 12%). It holds a 20px accent lock 6px from its top and a 16px gray up chevron. Dragging up raises the lock with the pointer while the capsule closes from below to 32px and the chevron fades out by halfway.
- Releasing sends. Dragging 120px left cancels (Telegram for macOS cancels by releasing outside the button). Dragging 100px up locks. Escape cancels at any point, and so does losing the pointer.
- Locked: the round button becomes Send ("Send voice message" or "Send video message", 32px glyph). A click anywhere else asks "Discard this voice message?" or "Discard this video message?" with a red "Discard". Escape cancels and Enter sends, wherever the focus is, except while that question is open. A locked voice recording also has Stop (TL-CMP-013), where Enter stops it for review.
- A call's buttons, in the toast of an incoming call and in a legacy call's view, take their own click and Enter while a recording is locked, without the question. Answering then keeps a voice recording for review and throws a video message away.
- Enter or Space on the focused button starts a locked recording at once; Enter sends it only when pressed again, not while it is still held.
- A held recording let go before anything was recorded, or under 0.5s, sends nothing and shows one toast, "Hold longer to record", for 3s; pressing again extends it. A locked recording under 0.5s sends nothing, silently.
- Video messages stop at 60 seconds and wait, as if locked, for Send or a discard (TL-MED-013). A locked video has no preview.
- If the camera fails, the recording ends with an explanation. A video recording is thrown away when its composer goes away; a voice recording is kept for review when the user returns.

**Data and interop:** Sends the video message format (TL-DAT-009) or Element's voice message (TL-DAT-010). Strings `telement|composer|hold_longer`, `slide_to_cancel`, `discard_voice_message`, `discard_video_message`, `discard`, `send_video_message`; Element's `composer|send_voice_message`.

**Settings:** None.

**Desktop reference:**

- Code: [ComposerRecorderViewModel.ts](../apps/web/src/viewmodels/telement/composer/ComposerRecorderViewModel.ts) (`HOLD_MS`, `HOLD_SLOP_PX`, `CANCEL_DRAG_PX`, `LOCK_DRAG_PX`), [ComposerRecorder.tsx](../apps/web/src/telement/composer/ComposerRecorder.tsx), [RecordButtonView.tsx](../packages/shared-components/src/telement/room/composer/RecordButtonView/RecordButtonView.tsx), [RecordButtonView.module.css](../packages/shared-components/src/telement/room/composer/RecordButtonView/RecordButtonView.module.css), [VideoNoteRecorder.ts](../apps/web/src/telement/video-notes/VideoNoteRecorder.ts) (`MIN_RECORDING_SECONDS`)
- TELEMENT.md: [Video messages](../TELEMENT.md#video-messages-round-video-notes) ("The record button")
- Tests: [ComposerRecorderViewModel.test.ts](../apps/web/src/viewmodels/telement/composer/ComposerRecorderViewModel.test.ts), [ComposerRecorder.test.tsx](../apps/web/src/telement/composer/ComposerRecorder.test.tsx), [RecordButtonView.test.tsx](../packages/shared-components/src/telement/room/composer/RecordButtonView/RecordButtonView.test.tsx), [video-notes.spec.ts](../apps/web/playwright/e2e/video-notes/video-notes.spec.ts)

**On phones:**

- The same gestures and distances by touch. A tap outside the round button, or the system's back gesture where there is one, asks to discard a locked recording.
- The system's own touch slop instead of 4px, and haptics on start, lock and cancel ([open question 26](porting-guide.md#open-questions)).
- Telegram's phone apps also pause and continue a recording, trim it, and preview a locked video; Telement doesn't.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-012 Recording row

**What:** While recording, Telegram's recording row replaces the composer's row: a pulsing dot, the length, and how to cancel.

**Behavior:**

- The row covers the composer's row edge to edge on the canvas color, under the round button: 16px side padding, 12px gaps, 17px text, not selectable. The controls under it take no focus, and screen readers don't read them.
- A 14px accent dot pulses between full and 30% opacity, 1.5s each way (ease-in-out). It stops when a video message reached its limit, and under reduced motion.
- The length is `m:ss,hh`, minutes, seconds and hundredths ("0:05,42"), in tabular digits, updated about 30 times a second.
- Centered in the row: "Slide to cancel" after a 20px left chevron, in the secondary color, while holding, moving left with the pointer and fading as it nears the cancel distance; "Click outside of circle to cancel", without the chevron, once locked or stopped. In a row too narrow for that it sits between the length and the round button, ending in an ellipsis if it doesn't fit there.
- Screen readers hear "Recording a voice message, 0:00" (or "a video message"), then the same every 10 seconds, and at a video message's limit "Recording stopped at 1:00". The dot and the length are hidden from them.
- The video stage over the timeline is TL-MED-013.

**Data and interop:** None. Strings `telement|composer|recording_voice`, `recording_video`, `recording_stopped`, `slide_to_cancel`, `click_outside_to_cancel`.

**Settings:** None.

**Desktop reference:**

- Code: [RecordingRowView.tsx](../packages/shared-components/src/telement/room/composer/RecordingRowView/RecordingRowView.tsx), [RecordingRowView.module.css](../packages/shared-components/src/telement/room/composer/RecordingRowView/RecordingRowView.module.css), [ComposerRecorderViewModel.ts](../apps/web/src/viewmodels/telement/composer/ComposerRecorderViewModel.ts) (`formatRecordingTime`, `announcement`)
- TELEMENT.md: [Video messages](../TELEMENT.md#video-messages-round-video-notes)
- Tests: [RecordingRowView.test.tsx](../packages/shared-components/src/telement/room/composer/RecordingRowView/RecordingRowView.test.tsx), [ComposerRecorderViewModel.test.ts](../apps/web/src/viewmodels/telement/composer/ComposerRecorderViewModel.test.ts)

**On phones:**

- "Click outside of circle to cancel" needs a touch wording.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-013 Voice messages through the record button

**What:** Voice messages use the same button, gestures, row and lock as video messages. A locked one can be stopped for review before sending.

**Behavior:**

- Element's recorder, uploader and sender are unchanged; Element's click to start and stop, and its live waveform and clock, are gone.
- A locked voice recording shows a round 36px Stop button ("Stop recording", 20px glyph) where the lock capsule was, settling into place over 0.25s. Stop hands the recording to Element's voice tile in the composer: waveform playback, a 24px Delete, and Send ("Send voice message") in the send slot.
- At Element's 15-minute limit (900s) the recording stops and goes to review.
- While a recording waits for review, the text field is disabled. One left in a room is still there when the user comes back.
- The composer keeps its height while a voice message records, plays back and sends: the review player is 46px tall (a 32px play button 6px inside a 1px border), with no margin above or below.
- Errors keep Element's dialogs ("No microphone found", "Unable to access your microphone").
- The review plays at the recording's own speed, not the shared voice speed (TL-MED-022). It and other audio pause each other, and it pauses when its composer goes away.

**Data and interop:** Element's voice message, unchanged (TL-DAT-010): `m.room.message` with `msgtype` `m.audio`, `org.matrix.msc3245.voice: {}` and `org.matrix.msc1767.audio: {duration, waveform}`. The file is Ogg Opus (`audio/ogg`) at 48 kHz. Strings Element's `composer|stop_voice_message`, `composer|send_voice_message`.

**Settings:** Element's microphone choice in Settings > Voice & video.

**Desktop reference:**

- Code: [VoiceRecordComposerTile.tsx](../apps/web/src/components/views/rooms/VoiceRecordComposerTile.tsx), [\_VoiceRecordComposerTile.pcss](../apps/web/res/css/views/rooms/_VoiceRecordComposerTile.pcss), [ComposerRecorderViewModel.ts](../apps/web/src/viewmodels/telement/composer/ComposerRecorderViewModel.ts) (`startVoice`, `onStop`, `onVoiceEnded`), [VoiceRecording.ts](../apps/web/src/audio/VoiceRecording.ts) (`TARGET_MAX_LENGTH`)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) ("Voice messages"); [Video messages](../TELEMENT.md#video-messages-round-video-notes) ("Voice messages")
- Tests: [VoiceRecordComposerTile.test.tsx](../apps/web/src/components/views/rooms/VoiceRecordComposerTile.test.tsx), [TelegramComposer.test.browser.ts](../apps/web/src/telement/composer/TelegramComposer.test.browser.ts), [RecordButtonView.test.tsx](../packages/shared-components/src/telement/room/composer/RecordButtonView/RecordButtonView.test.tsx), [voice-messages.spec.ts](../apps/web/playwright/e2e/voice-messages/voice-messages.spec.ts)

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-014 Sticker suggestions while typing emoji

**What:** When the message being typed is only emoji, a panel above the composer offers the user's stickers that carry those emoji; picking one sends it in place of the text.

**Behavior:**

- Shows when the message is one or more emoji and nothing else. Spaces between emoji (zero-width ones too) are ignored. Other text, a pill (user, room, @room) or formatting other than paragraphs and line breaks shows nothing.
- Skin tones, presentation selectors and ZWJ sequences belong to their emoji. Matching ignores skin tones and presentation selectors (👍🏽 matches 👍, ❤️ matches ❤).
- Candidates, each image (URL) once, in the Stickers tab's order: favorites, recent stickers, then the packs (TL-STK-003): this room's and its spaces', then those enabled for every room (the user's own among them) in the user's order, then the legacy personal pack until it is moved (TL-STK-006). A room pack the user has also enabled counts among the enabled ones. Stickers carrying more of the distinct typed emoji come first; ties keep that order.
- The panel docks on the composer's top line, across its full width, over the timeline and its floating buttons, leaving the reply bar visible: canvas background, 1px top separator, 8px 12px padding. Cells are squares of at least 80px filling the row, with 8px corners and the sticker 4px inside. Hover and the picked sticker take the gray fill; a pressed sticker shrinks to 95% (0.1s, none under reduced motion). The panel is at most half the timeline's height, then scrolls.
- Animated stickers follow "Loop animated stickers", and play while hovered or picked when looping is off.
- Nothing is preselected: focus stays in the text field, after a click on the panel too, and Enter sends the emoji as text.
- Unmodified keys typed in the field go to the panel first, except during an input method composition:
    - Up with nothing picked picks the first sticker of the last row; Down picks the very first.
    - Once one is picked, Up and Down move a row (Up stays on the first), Left and Right move one sticker (stopping at the ends), and Down from the last row returns to typing. Left and Right with nothing picked move the caret. The picked sticker scrolls into view.
    - Enter sends the picked sticker; a click sends any sticker.
    - Escape hides the panel until the message changes; a second Escape then cancels the reply.
- Sending sends the sticker as TL-CMP-004 says and clears the composer.
- Works in the room's and threads' composers, plain and rich text. Hidden while a voice or video message records or a voice message waits for review, and never shows together with the autocomplete, which opens only for text such as `:`, `@` or `#`.
- Screen readers: a listbox "Suggested stickers" of options named by their emoji (else body, else "Sticker"), the picked one selected. As the focus stays in the text field, each pick is announced with its place, such as "😂, 2 of 14". Options send on Enter or Space.

**Data and interop:**

- A sticker's emoji come from the first of these that has any, at most 20: `info["dev.hloth.telement.emoji"]` (list), `info["fi.mau.bridged_sticker"].emoji`, `info["net.maunium.telegram.sticker"].emoticons`, `body` when it is emoji alone. A `net.maunium.telegram.sticker` at the content's top level isn't read here.
- Favorites and recents are account data `dev.hloth.telement.favorite_stickers` and `dev.hloth.telement.recent_stickers` (TL-STK-007). Sending an `m.sticker` (TL-DAT-007) puts it first among the recents.
- Strings `telement|stickers|suggestions` and `telement|stickers|suggestion_position` ("%(sticker)s, %(number)s of %(total)s").

**Settings:** `Stickers.suggestByEmoji` (account, in `im.vector.web.settings`, default `true`): Settings > Stickers > Suggestions, "Suggest stickers by emoji", described "Shows your matching stickers above the composer while you type emoji."

**Desktop reference:**

- Code: [StickerSuggestions.tsx](../apps/web/src/telement/composer/StickerSuggestions.tsx), [StickerSuggestionsPanel.tsx](../apps/web/src/telement/composer/StickerSuggestionsPanel.tsx), [StickerSuggestionsViewModel.ts](../apps/web/src/viewmodels/telement/stickers/StickerSuggestionsViewModel.ts), [stickerItem.ts](../apps/web/src/viewmodels/telement/stickers/stickerItem.ts) (`packsInStripOrder`), [messageEmoji.ts](../apps/web/src/telement/stickers/messageEmoji.ts), [stickerEmoji.ts](../apps/web/src/telement/stickers/stickerEmoji.ts), [StickerSuggestionsView.tsx](../packages/shared-components/src/telement/stickers/StickerSuggestionsView/StickerSuggestionsView.tsx), [MessageComposer.tsx](../apps/web/src/components/views/rooms/MessageComposer.tsx) (`onKeyDownCapture`)
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Suggestions while typing"); [One drawer](../TELEMENT.md#one-emoji--stickers--gif-drawer-and-the-composer)
- Tests: [StickerSuggestionsViewModel.test.ts](../apps/web/src/viewmodels/telement/stickers/StickerSuggestionsViewModel.test.ts), [StickerSuggestionsView.test.tsx](../packages/shared-components/src/telement/stickers/StickerSuggestionsView/StickerSuggestionsView.test.tsx), [StickerSuggestionsPanel.test.browser.tsx](../apps/web/src/telement/composer/StickerSuggestionsPanel.test.browser.tsx), [stickerEmoji.test.ts](../apps/web/src/telement/stickers/stickerEmoji.test.ts), [stickers.spec.ts](../apps/web/playwright/e2e/stickers/stickers.spec.ts)

**On phones:**

- The panel takes at most half of the timeline that shows above the keyboard, which stays up. A tap sends.
- Telegram's phone apps suggest stickers only for a single emoji; Telement suggests for several too.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-015 Compress images option in the upload dialog

**What:** In Telement Desktop, Element's upload confirmation dialog has a ticked "Compress images" checkbox for still pictures and GIFs, showing the size the upload will have.

**Behavior:**

- Offered only where compression exists (Telement Desktop's media helper, not a browser) and only for a GIF or a still JPEG, PNG, WebP, BMP or TIFF. Animated PNG and WebP, video and other files don't have it.
- It sits at the start of the dialog's footer, before the buttons. The device remembers the last choice.
- While ticked, the file is compressed once, as soon as the dialog shows it, and its size line then reads "4.82 MB → 412 KB". If the copy isn't smaller, the original goes and only its size shows. Unticking shows the original's size and keeps the copy for ticking again.
- Upload sends the copy without compressing it again or, unticked, the original as it is. When the copy isn't ready yet, the dialog closes and the room's (or thread's) upload bar says "Compressing…" until it is, with a × that cancels the upload.
- Picked, pasted and dropped files all go through this dialog, one at a time. Files after "Upload all" skip it and follow the setting (TL-MED-011), and so do GIFs from the GIFs tab (TL-STK-019).
- "Upload all" is a footer text button.

**Data and interop:** The uploaded file is a smaller JPEG or PNG, renamed for its type (`Screenshot.png` to `Screenshot.jpg`), or a re-encoded GIF, sent as an ordinary image. Strings `telement|upload|compress_images`, `telement|upload|compressed_size` ("%(original)s → %(compressed)s"), `telement|upload|compressing`.

**Settings:** `Media.compress` (device, default `true`; set from the dialog only).

**Desktop reference:**

- Code: [useUploadCompression.ts](../apps/web/src/telement/media/useUploadCompression.ts), [compressForSending.ts](../apps/web/src/telement/media/compressForSending.ts), [UploadConfirmDialog.tsx](../apps/web/src/components/views/dialogs/UploadConfirmDialog.tsx), [ContentMessages.ts](../apps/web/src/ContentMessages.ts)
- TELEMENT.md: [Media helper](../TELEMENT.md#media-helper) ("Compress images"); [Behavior changes](../TELEMENT.md#behavior-changes) ("Compressed pictures and GIFs")
- Tests: [UploadConfirmDialog.test.tsx](../apps/web/src/components/views/dialogs/UploadConfirmDialog.test.tsx), [compressForSending.test.ts](../apps/web/src/telement/media/compressForSending.test.ts), [image-upload.spec.ts](../apps/web/playwright/e2e/file-upload/image-upload.spec.ts)

**On phones:**

- The send sheet can offer the same choice and size line, with the same setting and TL-MED-011's rules.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-016 Text field and Send button

**What:** The text field grows with Telegram's even spacing and fades long text at its edges, and Send is a bare accent paper plane.

**Behavior:**

- Plain composer (the default): 15px text on an 18px line, with 16px above and below whatever the line count, so one line is 50px.
- Its text grows to 140px (the field to 172px), then scrolls, fading out over the 16px at the top and bottom. The caret stays out of the fade.
- The rich text lab's field is a pill as tall as the buttons (36px) around one line (1px border, 6px 12px padding, 22px lines), and keeps its 18px corners as it grows. The row has 8px above and below it.
- Text left in a composer is Element's saved draft, which the chat list shows (TL-LST-008).
- Send (TL-CMP-001) is the paper-plane glyph in the accent without a fill, on the other buttons' round gray hover fill, mirrored in right-to-left text. Its label and tooltip are "Send message", or "Send voice message" while a voice recording is under review.
- Enter sends and Shift+Enter starts a new line, or Ctrl+Enter (Cmd+Enter on macOS) sends when the setting asks for it.

**Data and interop:** None.

**Settings:** Element's "Use Ctrl + Enter to send a message" (`MessageComposerInput.ctrlEnterToSend`, account, default `false`), moved from Preferences > Composer to Preferences > Keyboard shortcuts.

**Desktop reference:**

- Code: [\_SendMessageComposer.pcss](../apps/web/res/css/views/rooms/_SendMessageComposer.pcss), [\_MessageComposer.pcss](../apps/web/res/css/views/rooms/_MessageComposer.pcss), [\_SendWysiwygComposer.pcss](../apps/web/res/css/views/rooms/wysiwyg_composer/_SendWysiwygComposer.pcss), [MessageComposer.tsx](../apps/web/src/components/views/rooms/MessageComposer.tsx) (`SendButton`), [PreferencesUserSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/user/PreferencesUserSettingsTab.tsx) (`KEYBINDINGS_SETTINGS`)
- TELEMENT.md: [One drawer](../TELEMENT.md#one-emoji--stickers--gif-drawer-and-the-composer) ("Layout")
- Tests: [ComposerField.test.browser.ts](../apps/web/src/telement/composer/ComposerField.test.browser.ts), [MessageComposer.test.browser.ts](../apps/web/src/components/views/rooms/MessageComposer.test.browser.ts), [CIDER.spec.ts](../apps/web/playwright/e2e/composer/CIDER.spec.ts)

**On phones:**

- The on-screen keyboard's return key inserts a new line. A hardware keyboard's Enter follows the setting.
- The field's maximum height suits the screen: a few lines, then it scrolls.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-017 Formatting: rich text lab and the format bar

**What:** Element's formatting tools, restyled: the plain composer's markdown and its format bar on a selection, and the rich text composer lab with its formatting row.

**Behavior:**

- Plain composer (default): Element's markdown and the floating format bar over selected text behave as before. The bar is a pill, and its buttons stay round on hover and keyboard focus.
- Rich text lab (Element's, off by default):
    - "Show formatting" / "Hide formatting" (a 24px glyph on a 36px target) sits before the emoji button;
    - the row of formatting buttons starts in line with the field's start edge and wraps, so the composer's own buttons stay in view in narrow rooms;
    - active and hovered formatting buttons are 28px circles;
    - a quote in the field has the timeline's quote line (2px pill), its text 12px in;
    - a code block looks as it will once sent: 4px corners, a gray fill, the text 12px inside its edge;
    - the link dialog's "Remove" is a red text button at the footer's start, before Cancel and Save.
- Formatting shortcuts are Element's: Ctrl/Cmd+B bold, Ctrl/Cmd+I italics, Ctrl/Cmd+Shift+> quote, Ctrl/Cmd+E code, Ctrl/Cmd+Shift+L link. Their names in Settings > Keyboard are in sentence case ("Toggle bold").

**Data and interop:** Element's messages: `body` with markdown, or `format: org.matrix.custom.html` and `formatted_body`. Strings Element's `composer|mode_rich_text`, `composer|mode_plain`.

**Settings:** Element's `MessageComposerInput.useMarkdown` (account, default `true`) and `MessageComposerInput.surroundWith` in Settings > Preferences > Composer; Element's lab `feature_wysiwyg_composer` (off by default).

**Desktop reference:**

- Code: [TelegramComposerActions.tsx](../apps/web/src/telement/composer/TelegramComposerActions.tsx), [SendWysiwygComposer.tsx](../apps/web/src/components/views/rooms/wysiwyg_composer/SendWysiwygComposer.tsx), [LinkModal.tsx](../apps/web/src/components/views/rooms/wysiwyg_composer/components/LinkModal.tsx), [\_FormattingButtons.pcss](../apps/web/res/css/views/rooms/wysiwyg_composer/components/_FormattingButtons.pcss), [\_Editor.pcss](../apps/web/res/css/views/rooms/wysiwyg_composer/components/_Editor.pcss), [\_MessageComposerFormatBar.pcss](../apps/web/res/css/views/rooms/_MessageComposerFormatBar.pcss)
- TELEMENT.md: [One drawer](../TELEMENT.md#one-emoji--stickers--gif-drawer-and-the-composer) ("Deleted, to stay deleted")
- Tests: [FormattingButtons.test.browser.ts](../apps/web/src/components/views/rooms/wysiwyg_composer/components/FormattingButtons.test.browser.ts), [ComposerField.test.browser.ts](../apps/web/src/telement/composer/ComposerField.test.browser.ts), [MessageComposerFormatBar.test.browser.ts](../apps/web/src/components/views/rooms/MessageComposerFormatBar.test.browser.ts), [RTE.spec.ts](../apps/web/playwright/e2e/composer/RTE.spec.ts)

**On phones:**

- Formatting is in the system's text selection menu or a toolbar above the keyboard. Plain text keeps markdown, so messages read the same on every client.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-CMP-018 Composer keys and their order

**What:** Which key goes where while typing, with recording, the autocomplete and sticker suggestions all wanting Escape, Enter and the arrows.

**Behavior:**

- A key is offered, first to last, to:
    1. a running recording, wherever the focus is: Escape cancels, Enter sends a locked or stopped one, except on Stop and a call's buttons (TL-CMP-011);
    2. Element's autocomplete while it is open: its own arrows, Tab, Enter and Escape;
    3. sticker suggestions while they show and the focus is in the text field: arrows, Enter and Escape (TL-CMP-014);
    4. the composer:
        - Enter and Shift+Enter (TL-CMP-016);
        - Escape cancels the reply, or goes on to the room's own Escape (TL-TML-027);
        - Up with the caret at the start edits the last own message (TL-TML-030);
        - Ctrl/Cmd+Up and Down choose the reply target (TL-CMP-005);
        - Ctrl+Alt+Up and Down (Ctrl+Option on macOS) step through the send history (Element's);
        - Tab in an empty composer moves the focus on (TL-CMP-006);
    5. the room or thread: Ctrl+Alt+V (Cmd+Option+V) switches the record mode (TL-CMP-010).
- Removed: Element's Ctrl/Cmd+; sticker picker shortcut and its "Send a sticker" row.
- In Settings > Keyboard the two reply shortcuts come after "Cancel replying to a message" under Composer, and "Switch between voice and video messages" after "Upload a file" under Room.
- Known gap, an Element bug: Ctrl/Cmd+Shift+U "Upload a file" is listed under Room but does nothing. It is to be fixed upstream; ports don't list it until then ([open question 35](porting-guide.md#open-questions)).

**Data and interop:** None. Key binding IDs as in TL-FND-049.

**Settings:** `MessageComposerInput.ctrlEnterToSend` (TL-CMP-016); on macOS its label says "Command + Enter".

**Desktop reference:**

- Code: [ComposerRecorder.tsx](../apps/web/src/telement/composer/ComposerRecorder.tsx), [MessageComposer.tsx](../apps/web/src/components/views/rooms/MessageComposer.tsx) (`onKeyDownCapture`), [SendMessageComposer.tsx](../apps/web/src/components/views/rooms/SendMessageComposer.tsx) (`onKeyDown`), [BasicMessageComposer.tsx](../apps/web/src/components/views/rooms/BasicMessageComposer.tsx), [KeyboardShortcuts.ts](../apps/web/src/accessibility/KeyboardShortcuts.ts), [KeyBindingsDefaults.ts](../apps/web/src/KeyBindingsDefaults.ts), [RoomView.tsx](../apps/web/src/components/structures/RoomView.tsx) (the unhandled `upload_file`)
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) ("Keyboard", "Replying"); [Video messages](../TELEMENT.md#video-messages-round-video-notes) ("The record button")
- Tests: [ComposerRecorder.test.tsx](../apps/web/src/telement/composer/ComposerRecorder.test.tsx), [MessageComposer.test.tsx](../apps/web/src/components/views/rooms/MessageComposer.test.tsx), [KeyboardShortcutUtils.test.ts](../apps/web/src/accessibility/KeyboardShortcutUtils.test.ts), [BasicMessageComposer.test.tsx](../apps/web/src/components/views/rooms/BasicMessageComposer.test.tsx)

**On phones:**

- Hardware keyboards keep this order, and the system's shortcut overlay lists the shortcuts.
- Where the system has a back gesture, it takes Escape's place in the same order: recording (asking before it discards a locked one, TL-CMP-011), suggestions, reply.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐
