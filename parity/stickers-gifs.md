# Stickers, GIFs and custom emoji

Sticker packs, GIF search on GIPHY, saved GIFs and custom emoji (emoticon) packs. The references are Telegram for macOS's sticker panel, pack sheet and GIF panel, and Telegram's limits: 120 stickers a pack, 20 emoji a sticker, 200 saved GIFs (400 with Premium), 512px stickers, video stickers of 3 seconds and 256 KB.

Related entries: the drawer and its tabs (TL-CMP-007, TL-CMP-008, TL-CMP-009), sticker suggestions while typing (TL-CMP-014), Settings › Stickers (TL-SET-017), pack rooms kept out of the chat list (TL-LST-023), sticker text in the chat list and notifications (TL-LST-006, TL-NTF-001), the message menu (TL-TML-019), GIF autoplay and compression (TL-MED-010, TL-MED-012), the Telegram imports (TL-TGM-001 to TL-TGM-007) and the wire formats (TL-DAT-001 to TL-DAT-008, TL-DAT-011).

### TL-STK-001 Integration-manager sticker picker removed

**What:** Element's sticker widget from the integration manager is gone; Telement's own packs replace it.

**Behavior:**

- Deleted, to stay deleted: the widget picker, the composer's sticker button, the Ctrl/Cmd+; shortcut and the "Show stickers button" setting. The drawer's Stickers tab (TL-STK-002) is the only picker.
- The `m.stickerpicker` account widget no longer gets its automatic grants (sending `m.sticker`, the legacy sticker-sending capability, `visibility`) or its "open integration manager" action.
- Kept: a room widget the user granted sticker sending still sends stickers into its room and thread (the widget API's `SendSticker`).

**Data and interop:** An `m.stickerpicker` widget in the user's `m.widgets` account data is left as it is and never shown, so other clients keep it. Stickers that room widgets send are ordinary `m.sticker` events.

**Settings:** Removed: `MessageComposerInput.showStickersButton` ("Show stickers button") and the key binding `KeyBinding.showStickerPicker`.

**Desktop reference:**

- Code: [ElementWidgetDriver.ts](../apps/web/src/stores/widgets/ElementWidgetDriver.ts), [WidgetMessaging.ts](../apps/web/src/stores/widgets/WidgetMessaging.ts), [AppTile.tsx](../apps/web/src/components/views/elements/AppTile.tsx).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Deleted from Element, to stay deleted").
- Tests: [WidgetMessaging.test.ts](../apps/web/src/stores/widgets/WidgetMessaging.test.ts).

**Priority:** P2 (nothing to build).

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-002 Stickers tab in the drawer

**What:** The composer drawer's Stickers tab: the user's favorite and recent stickers and every pack they can use in the chat, searchable and sent with one click.

**Behavior:**

- Layout, in the drawer's 340px × min(450px, 80vh) panel (TL-CMP-007): the pack strip (TL-CMP-008's 36px tabs), an optional notice, the search pill (placeholder "Search") and the grid. The notice and the search scroll away.
- The strip, in order:
    - Favorites (star) and Recent (clock), each only when it has stickers;
    - this room's packs and its spaces' packs, the user's own packs and the packs they enabled, then the legacy pack (TL-STK-006), each group in TL-STK-003's order;
    - "+" ("Create a pack"), always in view at the end, which opens the pack editor (TL-STK-011).
- Pack tabs show the pack's icon at 28px, uncropped, or a round room avatar, with the pack's name as tooltip and accessible name.
- Picking a tab clears any search, scrolls its section to the top and keeps it selected until the user scrolls; otherwise the selected tab follows the topmost section in view.
- The grid: sections with a 16px semibold header ("Favorites", "Recent", the pack's name), five 64px cells a row (narrower in the 320px side pane) spread across the width at the search's 8px inset, stickers 60px and uncropped. Hover fills the cell (8px radius); a pressed sticker shrinks to 95% (0.1s ease-out, none under reduced motion). A sticker can be in Favorites, Recent and its pack at once.
- Recent's header ends with an × (24px box, 16px glyph, "Clear recent stickers"), which clears the recent stickers on every device without asking: "Recent stickers cleared" or "Couldn't clear your recent stickers".
- Sending: a click, Enter or Space sends the sticker at once, as the composer would send a message: to its room and thread, with its reply (TL-DAT-007), which it clears, scrolling to the bottom (upstream's "Jump to the bottom of the timeline when you send a message", on by default). A chat not created yet gets it once it exists. The drawer then closes, unless docked (TL-CMP-009).
- The sticker menu (right-click, the context menu key or Shift+F10, macOS included): "View pack", "Add to favorites" or "Remove from favorites", and in Recent "Remove from recent" (no toast). Right-clicking elsewhere opens nothing.
- View pack closes the drawer and opens the pack's sheet (TL-STK-008), which shows the sticker alone when its pack can't be read.
- Search (typing anywhere in the tab goes into it, TL-CMP-008):
    - a query with emoji finds the stickers carrying any of them, ignoring skin tones and U+FE0F;
    - any other query finds the stickers carrying any of the 40 emoji the emoji picker's search ranks best for it, and those whose body or shortcode contains it, ignoring case;
    - the stickers found, once each by image URL, show without a header, followed by each pack whose name contains the query, whole and under its header;
    - nothing found: "No stickers found" (TL-CMP-008).
- In a room with an `m.room.encryption` state event, until dismissed once per account, a notice (lock-off icon, 13px secondary text): "Stickers aren't end-to-end encrypted. Your server can see which ones you send." with a "Dismiss" ×.
- With nothing to show: a sticker glyph, "No sticker packs yet", "Create a pack from your own pictures, or click a sticker in a chat to add its pack." and a primary "Create a pack" button.
- Accessibility: a region named "Stickers" with a tab list named "Sticker packs" and a grid; each sticker is a button named by its emoji (space-separated), else its body, else "Sticker". Arrow keys move through the grid, and focus follows the pointer.

**Data and interop:**

- Sends an `m.sticker` as TL-DAT-007 says, for example:

```json
{
    "body": "😺",
    "url": "mxc://example.org/cat",
    "info": {
        "w": 256,
        "h": 256,
        "mimetype": "image/webp",
        "size": 31234,
        "is_animated": false,
        "org.matrix.msc4230.is_animated": false,
        "thumbnail_url": "mxc://example.org/cat",
        "thumbnail_info": { "w": 256, "h": 256, "mimetype": "image/webp", "size": 31234 },
        "dev.hloth.telement.emoji": ["😺", "😸"]
    },
    "m.mentions": {}
}
```

- `m.mentions` is always there (TL-DAT-007). A sticker whose pack gives no animated flag (another client's) is sent without either, unless it is a video.
- The dismissed notice is `Stickers.encryptionNoticeDismissed: true` in the `im.vector.web.settings` account data, which Element Web shares (TL-DAT-013).

**Settings:** `Stickers.encryptionNoticeDismissed` (account, default false, not shown in Settings).

**Desktop reference:**

- Code: [StickersTab.tsx](../apps/web/src/telement/composer/StickersTab.tsx), [StickerPickerViewModel.ts](../apps/web/src/viewmodels/telement/stickers/StickerPickerViewModel.ts), [StickerPickerView.tsx](../packages/shared-components/src/telement/stickers/StickerPickerView/StickerPickerView.tsx), [sendSticker.ts](../apps/web/src/telement/stickers/sendSticker.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("The Stickers tab").
- Tests: [StickerPickerViewModel.test.ts](../apps/web/src/viewmodels/telement/stickers/StickerPickerViewModel.test.ts), [StickerPickerView.test.tsx](../packages/shared-components/src/telement/stickers/StickerPickerView/StickerPickerView.test.tsx), [sendSticker.test.ts](../apps/web/src/telement/stickers/sendSticker.test.ts), [stickers.spec.ts](../apps/web/playwright/e2e/stickers/stickers.spec.ts) (Playwright).

**On phones:**

- Telegram's phone apps open emoji, stickers and GIFs in one panel from the smiley beside the field, in place of the keyboard.
- A long press opens the sticker menu. Recommended: show the sticker large with it, as Telegram's phone apps seem to (unchecked).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-003 Reading image packs: sources and order

**What:** Which packs Telement offers in a chat, in which order, and how it reads them.

**Behavior:**

- Sources, in the spec's order (the Stickers tab puts room and space packs first, TL-STK-002):
    1. Packs enabled for every room under either account data name, merged, sorted by MSC4377's order (compared as text, packs with an order first), then by name (locale compare), unreadable packs last.
    2. The packs of the room being viewed, by name.
    3. The packs of the room's canonical space chain, by name within each space. A canonical parent is an `m.space.parent` event with `canonical: true` and a non-empty `via`; of several, the lowest room ID the user is joined to wins. The chain goes up at most 3 levels, each space once, and only through spaces the user is joined to.
    4. The legacy personal pack, until the user moves it (TL-STK-006).
- Each pack shows once, by room ID and state key. A pack the user has a copy of shows only as that copy (TL-STK-005).
- Packs without stickers aren't offered. An image is a sticker when its own `usage` (only unstable copies have one), else the pack's `usage`, is missing, empty or includes `sticker` (emoticons: TL-STK-021).
- A pack without `pack.display_name` takes its room's name; one without `pack.avatar_url` takes its room's avatar, else its first sticker's image (for a video sticker, its still, or no icon).
- Reading one pack (TL-DAT-001): of its stable and unstable copies the newer by `origin_server_ts` counts, the stable one on a tie. Content without an `images` object, or a redacted event, is a deleted pack, which isn't listed even while it is enabled. Images whose `url` isn't `mxc://` are skipped; malformed shortcodes are kept. Images sort by `fi.mau.msc4389.order` (missing is 0), then by shortcode. Emoji are read as TL-DAT-006 says.
- Packs in rooms the user isn't joined to are unreadable: an enabled one shows only in Settings › Stickers, with "This pack is in a room you're not in.", named after its room, else "Unavailable pack", until the user rejoins.
- The user's own packs are those in image pack rooms (MSC4476, room type `m.image_pack` or `com.beeper.image_pack`) that the user created and is joined to, oldest room first, shared packs' rooms included.
- Everything updates live, also when spaces, memberships, or the names and avatars of rooms holding packs change.

**Data and interop:**

- Room state `m.room.image_pack` and `im.ponies.room_emotes` (state key = pack ID), account data `m.image_pack.rooms` and `im.ponies.emote_rooms`, legacy account data `im.ponies.user_emotes`, `m.space.parent`, and the `type` in `m.room.create`. Formats: TL-DAT-001, TL-DAT-002, TL-DAT-006.
- An enabled-packs list as Telement reads it, the union of both names, the stable entry's keys winning:

```json
{
    "rooms": {
        "!packs:example.org": {
            "cats-x7k2qa": { "com.enovale.msc4377.order": "0" },
            "dogs-p3m9zt": { "com.enovale.msc4377.order": "1" }
        },
        "!cinny-room:example.org": { "blobs": {} }
    }
}
```

- A room listed without packs enables none, as the spec dropped MSC2545's "every pack of the room".
- Cinny, FluffyChat and Nheko read and write only the unstable names; Telement reads and writes both, so each shows the other's packs.

**Settings:** None.

**Desktop reference:**

- Code: [ImagePackStore.ts](../apps/web/src/telement/stickers/ImagePackStore.ts), [parseImagePack.ts](../apps/web/src/telement/stickers/parseImagePack.ts), [enabledPacks.ts](../apps/web/src/telement/stickers/enabledPacks.ts), [imagePackRoom.ts](../apps/web/src/telement/stickers/imagePackRoom.ts), [stickerEmoji.ts](../apps/web/src/telement/stickers/stickerEmoji.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Spec and other clients", "Reading packs").
- Tests: [ImagePackStore.test.ts](../apps/web/src/telement/stickers/ImagePackStore.test.ts), [parseImagePack.test.ts](../apps/web/src/telement/stickers/parseImagePack.test.ts), [enabledPacks.test.ts](../apps/web/src/telement/stickers/enabledPacks.test.ts), [stickerEmoji.test.ts](../apps/web/src/telement/stickers/stickerEmoji.test.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-004 Private sticker pack room

**What:** The user's packs live as state events in one hidden room, so they sync to every device and to every client that reads image packs.

**Behavior:**

- Created with the first pack the user makes, adds, moves or imports, never at login. Simultaneous requests share one creation, and writes wait for the room to arrive in sync.
- Every app reuses the same room: create one only once a full sync shows none.
- Created by the request below: invite only, not in the directory, its name and topic always in English, with MSC4476's unstable room type (a room's type can't change later) and power levels that let only its creator send anything. No encryption setting (the server's default), no creator level (room version 12 doesn't list creators), no avatar and no invites.
- Found again as the oldest (by `m.room.create` time) invite-only image pack room the user created and is joined to that isn't a shared pack room (TL-STK-016). If two devices each made one, new packs go to the oldest, and the packs in both are the user's own.
- Packs created in it are enabled for every room (TL-DAT-002).
- Telement hides the room (TL-LST-023); other clients list it as a chat. Leaving it loses the packs, as an invite-only room can't be joined again.

**Data and interop:** The `createRoom` request:

```json
{
    "name": "Telement stickers",
    "topic": "Your sticker packs from Telement. Leaving this room deletes them.",
    "preset": "private_chat",
    "visibility": "private",
    "creation_content": { "type": "com.beeper.image_pack" },
    "initial_state": [
        { "type": "m.room.guest_access", "state_key": "", "content": { "guest_access": "forbidden" } },
        { "type": "m.room.history_visibility", "state_key": "", "content": { "history_visibility": "joined" } }
    ],
    "power_level_content_override": { "events_default": 100, "state_default": 100, "invite": 100 }
}
```

Then `PUT /user/{userId}/rooms/{roomId}/tags/m.lowpriority` with `{}`; a failure is only logged. Telement also recognizes the stable room type `m.image_pack`. A room whose `m.room.create` content has `dev.hloth.telement.shared_pack: true` is never taken for the private room.

**Settings:** None.

**Desktop reference:**

- Code: [ImagePackWriter.ts](../apps/web/src/telement/stickers/ImagePackWriter.ts), [imagePackRoom.ts](../apps/web/src/telement/stickers/imagePackRoom.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Where the library lives", "The pack room").
- Tests: [ImagePackWriter.test.ts](../apps/web/src/telement/stickers/ImagePackWriter.test.ts), [ImagePackStore.test.ts](../apps/web/src/telement/stickers/ImagePackStore.test.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-005 Adding and removing sticker packs

**What:** Adding someone else's pack saves a copy among the user's packs; removing a pack does what its status calls for.

**Behavior:**

- A pack's status for the user:
    - Created: in the user's pack room, made by them;
    - Copy: in the user's pack room, copied from elsewhere (it names its source);
    - Added: a pack elsewhere that the user has a copy of;
    - Enabled: a pack elsewhere enabled for every room, as other clients enable packs;
    - Available: a pack the user can read and hasn't added;
    - Legacy: the legacy personal pack (TL-STK-006).
- Add (the sheet's "Add N stickers", Room settings › Stickers' "Add to my stickers") writes a copy into the user's pack room (TL-STK-004) under a new state key, then enables it. The copy has:
    - the sticker images, without per-image `usage`, renumbered 0 to n (MSC4389);
    - the original's other `pack` keys and its `attribution`, its name as `display_name`, `usage: ["sticker"]`, and `avatar_url` when the pack had its own icon or showed its room's avatar (not its first sticker);
    - `dev.hloth.telement.source` naming the original, with its servers and snapshot when the original is shared (TL-STK-016).
- A copy over 60,000 bytes is refused, though a first add has created the pack room by then: "This pack is too large to add". Other failures: "Couldn't add the pack". Success: "<name> has been added to your stickers.".
- The owner's later changes don't reach the copy, which survives the owner deleting theirs.
- Remove, without asking, with the toast "<name> is no longer in your stickers." ("Couldn't remove the pack" on failure): a Copy is deleted; an Added pack loses the user's copy; an Enabled pack's entry leaves both enabled lists, and its room with it when no pack of it is left.
- A Created pack is deleted only after a question: "Delete <name>?", "This deletes the pack and its N stickers on all your devices. Stickers you already sent stay in their chats." and a red "Delete pack", with the toast "<name> has been deleted." (on failure Remove's). There is no archive.
- Deleting writes `{}` under both names and disables the pack (TL-DAT-001, TL-DAT-002).
- One action runs at a time: every button of a list, or of the sheet, is disabled meanwhile.

**Data and interop:** The `pack` part of a copy of a room's pack (the stickers keep their `info`, including `dev.hloth.telement.emoji`):

```json
{
    "display_name": "Party time",
    "attribution": "Drawn by Ana",
    "usage": ["sticker"],
    "avatar_url": "mxc://example.org/icon",
    "dev.hloth.telement.source": { "room_id": "!friends:example.org", "state_key": "party-4hd8qe" }
}
```

Other clients ignore the source field (TL-DAT-003).

**Settings:** None.

**Desktop reference:**

- Code: [stickerPackActions.ts](../apps/web/src/telement/stickers/stickerPackActions.ts), [ImagePackWriter.ts](../apps/web/src/telement/stickers/ImagePackWriter.ts), [ImagePackStore.ts](../apps/web/src/telement/stickers/ImagePackStore.ts), [confirmPackDeletion.ts](../apps/web/src/telement/stickers/confirmPackDeletion.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Adding and removing packs").
- Tests: [stickerPackActions.test.ts](../apps/web/src/telement/stickers/stickerPackActions.test.ts), [ImagePackWriter.test.ts](../apps/web/src/telement/stickers/ImagePackWriter.test.ts), [ImagePackStore.test.ts](../apps/web/src/telement/stickers/ImagePackStore.test.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-006 Legacy personal pack migration

**What:** A personal pack that older MSC2545 apps kept in account data can be moved, once, into Telement's packs.

**Behavior:**

- Offered last among the sources while it has stickers and `Stickers.legacyPackMoved` is off. Named by its `display_name`, else "From other apps"; its icon is never round.
- "Move to Telement's packs" is a text button in its Stickers tab header, an accent pill in its sheet, and a button on its row in Settings › Stickers (the last, not draggable).
- Moving adds a copy (TL-STK-005, without a source field) named by its `display_name`, else "My stickers", then turns `Stickers.legacyPackMoved` on, which hides the legacy pack in every app. Toasts: "Stickers moved to Telement's packs" or "Couldn't move the stickers".

**Data and interop:** Account data `im.ponies.user_emotes`, with a pack event's content. Never written or deleted, so the apps that use it keep it. For example:

```json
{
    "images": { "blob": { "url": "mxc://example.org/blob", "body": "blob" } },
    "pack": { "display_name": "Mine" }
}
```

`Stickers.legacyPackMoved: true` goes in `im.vector.web.settings`.

**Settings:** `Stickers.legacyPackMoved` (account, default false, not shown in Settings).

**Desktop reference:**

- Code: [ImagePackStore.ts](../apps/web/src/telement/stickers/ImagePackStore.ts), [stickerPackActions.ts](../apps/web/src/telement/stickers/stickerPackActions.ts), [StickerPacksSettingsViewModel.ts](../apps/web/src/viewmodels/telement/stickers/StickerPacksSettingsViewModel.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Adding and removing packs").
- Tests: [ImagePackStore.test.ts](../apps/web/src/telement/stickers/ImagePackStore.test.ts), [StickerPacksSettingsViewModel.test.ts](../apps/web/src/viewmodels/telement/stickers/StickerPacksSettingsViewModel.test.ts).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-007 Recent and favorite stickers

**What:** The stickers the user sent last and their favorites, synced across devices and usable even after their pack is gone.

**Behavior:**

- Recent: every sticker sent (from the Stickers tab, a sheet or the suggestions) goes first, once by image URL, keeping the 20 newest. Removing one or all: TL-STK-002.
- Favorites, newest first, 20 at most (Telegram keeps 5, or 10 with Premium):
    - added or removed from a sticker's message menu (TL-TML-019), the Stickers tab's menu or a lone sticker's sheet; the item toggles, by image URL;
    - toasts: "Sticker added to favorites", "Sticker removed from favorites", "Couldn't change your favorite stickers";
    - a 21st drops the oldest: "Sticker added to favorites in place of the oldest one".
- Each entry keeps the whole image (URL, text and `info`), and its source when picked from a pack rather than a chat.
- Favorites imported from Telegram keep their origin (`telegram:` and the document ID), go after the user's own, never push them out, and are left out past 20 (TL-TGM-001).
- Sharing a pack points its recent and favorite stickers at its new room (TL-STK-016).
- Writes follow TL-DAT-011: each starts from the newest synced list, keeps the event's other keys, and waits for the previous write of the same type to sync back. Entries without an `mxc://` URL are dropped when read.

**Data and interop:** Account data `dev.hloth.telement.recent_stickers` and `dev.hloth.telement.favorite_stickers`, both `{"stickers": [...]}`, newest first. Other clients don't read them, and stickers stay out of `m.recent_emoji`.

```json
{
    "stickers": [
        {
            "url": "mxc://example.org/cat",
            "body": "😺",
            "info": { "w": 256, "h": 256, "mimetype": "image/webp", "dev.hloth.telement.emoji": ["😺"] },
            "source": { "room_id": "!packs:example.org", "state_key": "cats-x7k2qa", "shortcode": "smiley_cat" }
        },
        {
            "url": "mxc://example.org/dog",
            "body": "🐶",
            "info": { "w": 256, "h": 256, "mimetype": "image/webp" },
            "origin": "telegram:5368324170671202286"
        }
    ]
}
```

**Settings:** None.

**Desktop reference:**

- Code: [stickerCollections.ts](../apps/web/src/telement/stickers/stickerCollections.ts), [toggleFavoriteSticker.ts](../apps/web/src/telement/stickers/toggleFavoriteSticker.ts), [accountDataList.ts](../apps/web/src/telement/accountData/accountDataList.ts), [StickerMenuOptions.tsx](../apps/web/src/telement/message-context-menu/StickerMenuOptions.tsx).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Data formats", "Limits").
- Tests: [stickerCollections.test.ts](../apps/web/src/telement/stickers/stickerCollections.test.ts), [toggleFavoriteSticker.test.ts](../apps/web/src/telement/stickers/toggleFavoriteSticker.test.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-008 Sticker pack preview sheet

**What:** Telegram's sticker pack sheet: a pack's stickers and actions, or a lone sticker with why its pack can't be shown.

**Behavior:**

- Opens from a sticker in a chat, View pack, Room settings › Stickers, Settings › Stickers and pack links (TL-DAT-005). Escape, × or a click beside it closes it.
- Geometry: 352px wide (at most the window), at most min(600px, 85vh) tall, corners 26px at the top and 34px at the bottom.
- Header (8px padding, a separator under it): a 36px × ("Close") at the start, the title centered (17px semibold, at most 2 lines), and a 36px "…" menu ("Pack options") at the end when it has items.
- Body: five 64px columns of 60px stickers, 8px/16px/12px padding; no sticker count. While a shared pack's snapshot loads: the title "Sticker pack" and a spinner ("Loading…"), at least 200px tall.
- Footer, under a 12px fade where the stickers scroll away, by status (TL-STK-005):
    - Available: an accent pill "Add N stickers" ("Add 1 sticker"), with a 13px note above it: "Saved to your own packs. Later changes in <room> won't reach your copy." or, for a pack seen from its snapshot, "Saved to your own packs. Later changes to the pack won't reach your copy.";
    - Copy, Added or Enabled: a red text button "Remove N stickers";
    - Legacy: an accent pill "Move to Telement's packs";
    - Created: an accent text button "Edit pack", which opens the editor instead.
- The "…" menu of a pack the user made: "Share pack" (not yet shared), or "Copy link" and "Stop sharing" (shared), and a red "Delete pack" (asks first, TL-STK-005). Anyone's shared pack with a snapshot offers "Copy link" (toast "Link copied").
- Add, Remove and Move show a toast and close the sheet; Share and Stop sharing keep it open (TL-STK-016). The main button, Edit pack and the "…" menu are disabled meanwhile.
- Clicking a sticker sends it to the chat and thread the sheet was opened from, with its composer's reply, and closes the sheet. From a pack link, stickers go to the chat being viewed, if any. From Settings or Room settings, and to a chat the user may not write in, they can't be sent.
- A sticker whose pack can't be shown appears alone: title "Sticker", the sticker at 160px, its first emoji (28px) under it, "Add to favorites" or "Remove from favorites" as a text button at the bottom, and the reason in secondary text:
    - "This pack is in a room you're not in." (and no snapshot loaded);
    - "This sticker comes from a pack outside Matrix." (bridged from Telegram), with an "Open the pack" link to its `pack_url`;
    - "This pack isn't shared. Ask <sender> to share it." (someone else's sticker), else "This pack isn't shared.".
- A pack link whose snapshot can't be loaded shows only "This pack couldn't be loaded." under the title "Sticker pack".
- The sheet follows the pack as it changes; a pack deleted meanwhile stays until the sheet closes. A question asked over the sheet hides it until answered.
- Accessibility: sendable stickers are buttons, others images, named as in the Stickers tab. The buttons are one Tab stop (TL-FND-048), moved through with the arrow keys, Home and End, up and down by a row.

**Data and interop:** Reads the pack (TL-STK-003) or the snapshot (TL-DAT-004) that the sticker or link names (TL-STK-009).

**Settings:** None.

**Desktop reference:**

- Code: [StickerPackSheet.tsx](../apps/web/src/telement/stickers/StickerPackSheet.tsx), [StickerPackSheetViewModel.ts](../apps/web/src/viewmodels/telement/stickers/StickerPackSheetViewModel.ts), [StickerPackSheetView.tsx](../packages/shared-components/src/telement/stickers/StickerPackSheetView/StickerPackSheetView.tsx).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("The pack preview").
- Tests: [StickerPackSheetViewModel.test.ts](../apps/web/src/viewmodels/telement/stickers/StickerPackSheetViewModel.test.ts), [StickerPackSheetView.test.tsx](../packages/shared-components/src/telement/stickers/StickerPackSheetView/StickerPackSheetView.test.tsx), [stickers.spec.ts](../apps/web/playwright/e2e/stickers/stickers.spec.ts) (Playwright).

**On phones:**

- A bottom sheet: the grid scrolls, the main action stays pinned at the bottom, with × at the start and "…" at the end.
- Telegram for iOS redesigned its pack preview on 2026-02-09; take touch spacing from it, not from the macOS sheet.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-009 Stickers in the timeline

**What:** Stickers show at Telegram's size without a bubble, open their pack on a click, and work in replies.

**Behavior:**

- Size: fitted into Telegram's 208px box (longest side 208px, scaled up or down from `info.w/h`, else the loaded size), at least 40px on the shortest side, never stretched, cropped or rounded. Element's 12px of padding above and below stay. No tooltip.
- Before it loads: its blurhash, else Element's 80px sticker placeholder.
- Accepts `image/*`, `video/*` or no mimetype, as long as a thumbnail, if any, is an image; upstream shows a file tile for anything but `image/*`.
- Clicking a sticker opens its pack's sheet (TL-STK-008). While the media visibility setting hides it, the first click shows it. Not in exports.
- The pack a sticker opens, in this order:
    1. the pack it names (MSC4459, under the stable or the unstable name, keyed by the sticker's URL); in a room the user isn't in, from the snapshot the reference names, else the lone sticker says why;
    2. the first readable pack holding the same image URL: the chat's sources, the user's own packs, then the packs of every room the user is in;
    3. for a sticker bridged from Telegram, its `t.me` pack link (`http` or `https` only);
    4. the sticker alone, "This pack isn't shared".
- The sticker's message menu has "View pack" and "Add to favorites" or "Remove from favorites" after the reply items (TL-TML-019); Copy image skips a video sticker's still.
- In a reply's quote a sticker, video or not, is 44px tall; how it moves there is in TL-STK-010. A sticker that replies keeps the quote above it.
- On a chat wallpaper, the sticker's time sits on a frosted pill (TL-TML-032). Chat list and notifications: "<first emoji> Sticker" (TL-LST-006, TL-NTF-001).
- Accessibility: the sticker is a button named by its body, which names its image or video in a reply's quote too.

**Data and interop:**

- Reads `m.sticker` (TL-DAT-007): `url`, `info.w/h`, `info.mimetype`, `info.thumbnail_url` (the still, when it isn't the sticker itself), the animated flags (TL-DAT-008), and MSC4459's `m.image_source_packs` or `com.beeper.msc4459.image_source_packs`:

```json
{
    "com.beeper.msc4459.image_source_packs": {
        "mxc://example.org/cat": {
            "room_id": "!shared:example.org",
            "via": ["example.org"],
            "state_key": "cats-x7k2qa",
            "shortcode": "smiley_cat",
            "dev.hloth.telement.snapshot": "mxc://example.org/snapshot"
        }
    }
}
```

- A sticker bridged by mautrix has `info.fi.mau.bridged_sticker.pack_url` (TL-TGM-007).

**Settings:** Upstream's media visibility setting ("Show media") hides stickers too; `Stickers.loopAnimated` (TL-STK-010).

**Desktop reference:**

- Code: [MStickerBody.tsx](../apps/web/src/components/views/messages/MStickerBody.tsx), [MImageReplyBody.tsx](../apps/web/src/components/views/messages/MImageReplyBody.tsx), [stickerSize.ts](../apps/web/src/telement/stickers/stickerSize.ts), [validateMediaMimetype.ts](../apps/web/src/telement/media/validateMediaMimetype.ts), [ImagePackStore.ts](../apps/web/src/telement/stickers/ImagePackStore.ts) (`findPackForSticker`).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("In chats").
- Tests: [MStickerBody.test.tsx](../apps/web/src/components/views/messages/MStickerBody.test.tsx), [MImageReplyBody.test.tsx](../apps/web/src/components/views/messages/MImageReplyBody.test.tsx), [stickerSize.test.ts](../apps/web/src/telement/stickers/stickerSize.test.ts), [validateMediaMimetype.test.ts](../apps/web/src/telement/media/validateMediaMimetype.test.ts).

**On phones:**

- A tap opens the pack's sheet and a long press the message menu, as in Telegram's phone apps.
- The 208px box may shrink on a narrow phone.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-010 Animated sticker looping

**What:** Animated and video stickers loop, play only when the user points at them, or stay still under the system's reduced motion.

**Behavior:**

- Three modes, wherever a sticker shows, reply quotes included:
    - loop: "Loop animated stickers" is on (the default) and the system doesn't ask for reduced motion;
    - hover: the switch is off; stickers show their first frame and play while hovered or focused, and in a reply's quote only while hovered;
    - still: the system asks for reduced motion; first frame, hovered or not.
- The first frame is the still a sticker carries as its thumbnail, as Telement's own always do (TL-STK-012). Without one, an animated image shows the server's 128×128 thumbnail in the pickers and sheets and a frame drawn from the image in chats; a video sticker pauses on its first frame.
- Video stickers pause while off screen and resume where they were; when they stop playing (the pointer leaves in the hover mode) they go back to their first frame. In chats they load ahead of coming on screen; in the pickers, sheets, editor and suggestions only once on screen.
- Animated stickers get no "GIF" badge, in reply quotes neither; a quoted sticker shows the still it carries like any other ([open question 40](porting-guide.md#open-questions)).
- Under reduced motion the switch is disabled and treated as off, with "Off while your system is set to reduce motion." under its label. Changes apply at once.

**Data and interop:** `Stickers.loopAnimated` in `im.vector.web.settings`.

**Settings:** `Stickers.loopAnimated`, Settings › Stickers › Animation › "Loop animated stickers", account, default true.

**Desktop reference:**

- Code: [animationMode.ts](../apps/web/src/telement/media/animationMode.ts), [stickerAnimation.ts](../apps/web/src/telement/stickers/stickerAnimation.ts), [StickerImage.tsx](../packages/shared-components/src/telement/stickers/StickerImage/StickerImage.tsx), [MImageReplyBody.tsx](../apps/web/src/components/views/messages/MImageReplyBody.tsx) (quotes).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("In chats"), [GIFs](../TELEMENT.md#gifs) (reduced motion).
- Tests: [animationMode.test.ts](../apps/web/src/telement/media/animationMode.test.ts), [stickerAnimation.test.ts](../apps/web/src/telement/stickers/stickerAnimation.test.ts), [StickerImage.test.tsx](../packages/shared-components/src/telement/stickers/StickerImage/StickerImage.test.tsx), [ReducedMotionController.test.ts](../apps/web/src/settings/controllers/ReducedMotionController.test.ts).

**On phones:** In the hover mode a sticker plays while it is pressed or shown large.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-011 Sticker pack editor

**What:** One dialog to create a pack, edit one or review an imported one.

**Behavior:**

- A 640px dialog titled "Create a pack", "Edit pack", or "Import a pack" for an imported set to review (TL-TGM-005). Opened from the Stickers tab, Settings › Stickers, the sheet's "Edit pack" and Room settings › Stickers.
- Header:
    - a 64px round icon with a 24px accent pencil badge: the pack's icon, else its first sticker, else a sticker glyph. Its menu ("Change the pack's icon") has "Change icon" (PNG, WebP or GIF) and "Use first sticker", which drops a custom icon (disabled without one, or while an icon uploads);
    - a picked icon is made still and small (TL-STK-012) and uploads at once, the last one picked winning; a failure is a toast with TL-STK-012's reason, else "Couldn't change the icon";
    - a floating-label "Name" field, at most 64 characters.
- An optional notice above the grid, such as how many stickers an import left out.
- The grid, five square tiles a row, 8px apart, 12px corners:
    - an Add tile first (dashed border, accent plus and "Add"): picks PNG, WebP, GIF, WebM and TGS files, several at once, or dropped anywhere on the editor (the tile lights up). Disabled at 120 stickers, and files beyond are ignored;
    - the stickers at 70% of the tile, with their first emoji in a 24px badge at the corner, or a red mark and a red border while a sticker has none;
    - an uploading tile shows the sticker at 50% opacity under a 32px progress ring (accent on a gray track); a TGS file shows only the ring until it is converted;
    - a failed tile shows a short reason in red (such as "Unsupported file", with the whole reason as its tooltip) and an × ("Remove"), and is left out of the pack.
- Files upload as soon as they are added, three at a time (TL-STK-012).
- Tiles move by dragging (a 2px accent line marks where they land), with Alt+arrows, or with Move left and Move right in their right-click menu (TL-FND-052), which takes an open popover's place; arrows alone move the focus, up and down by a row. The grid is one Tab stop (TL-FND-048), and deleting a sticker moves the focus to the next one.
- Clicking a tile opens a 340px popover 8px after it, or before it where the window has no room: the sticker at 52px, its emoji as chips with an × each ("Remove <emoji>"), "N of 20 emoji" or "Pick up to 20 emoji this sticker stands for", a 36px red trash button ("Delete sticker", at once, without asking, stopping its upload), and the emoji picker (focused, the user's recent emoji first, no quick reactions). Clicking an emoji adds or removes it; at 20 the others are disabled. Escape or a click outside closes the popover; a click on another tile opens that one's.
- The note under the grid (15px, announced politely), first that applies:
    - red "The pack is too large to save. Remove some stickers." over 60,000 bytes;
    - "Give every sticker an emoji to save the pack." when one has none and nothing uploads;
    - "120 of 120 stickers" when full;
    - "N stickers. The pack is nearly full, with room for only a few more." past 90% of 60,000 bytes;
    - "Add PNG, WebP, GIF, WebM or TGS files, or drop them here." when empty;
    - "Name the pack to save it." when unnamed and nothing uploads;
    - else "N of 120 stickers. Drop images or animations here. Drag a sticker to move it, or use Alt and the arrow keys."
- Footer: "Done" at the end and, for an existing pack but not an import under review, a red "Delete pack" at the start (TL-STK-005). For a room's pack its question says "This deletes the pack and its N stickers for everyone in this room. Stickers already sent stay in their chats." and the toast "<name> has been deleted.".
- The note and the footer stay at the dialog's bottom, on its color, while the rest scrolls and fades out over the 16px above them. A tile the keys reach or move scrolls clear of them.
- Done is disabled until the pack has a name and a sticker, every sticker has an emoji, nothing (icon included) uploads, and the content fits. An emptied pack can't be saved, only deleted.
- Done writes the pack once, as a three-way merge onto the pack as another device may have left it (TL-DAT-001): what the editor removed goes; emoji it changed win (bringing back a sticker removed elsewhere); new stickers get new shortcodes; its order comes first, stickers added elsewhere after. Only a changed name or icon is written, and an unchanged pack not at all.
- A mixed pack's emoticon-only images (TL-STK-021) aren't shown, count toward the size, and are kept, numbered after the stickers.
- Done's toasts:
    - a new pack of the user's: "<name> has been added to your stickers."; an import written over an older one: "<name> has been updated."; an edit, or a room's new pack: none;
    - an edit or update that wrote only one copy: "Saved, but some apps won't see the change: you may change only one of the pack's two copies.";
    - failures: "The pack is too large to save. Remove some stickers.", "You can't change this room's packs" or "Couldn't save the pack".
- Closing while Done saves asks nothing: the save goes on, and its toasts still show, a failure's among them. Otherwise, closing with changes, an icon still uploading among them, asks "Discard your changes?", "Your changes to this pack haven't been saved." with a red "Discard". A question asked over the editor hides it until answered, its changes kept and its uploads going on.
- Accessibility: a tile is a button named by its emoji, described as "Uploading" while it uploads or "Needs an emoji" without one; the ring itself is hidden from screen readers.

**Data and interop:** Writes the pack state event under both names (TL-DAT-001), with each sticker's emoji in `info.dev.hloth.telement.emoji` (TL-DAT-006), its first emoji as its `body`, and its order in `fi.mau.msc4389.order`. A new pack gets `usage: ["sticker"]`, a state key from its name plus six random characters, and shortcodes from each sticker's first emoji (`smiley_cat`, `smiley_cat_2`).

**Settings:** None.

**Desktop reference:**

- Code: [StickerPackEditorViewModel.ts](../apps/web/src/viewmodels/telement/stickers/StickerPackEditorViewModel.ts), [packEdits.ts](../apps/web/src/telement/stickers/packEdits.ts), [StickerPackEditorView.tsx](../packages/shared-components/src/telement/stickers/StickerPackEditorView/StickerPackEditorView.tsx), [StickerEmojiPopover.tsx](../packages/shared-components/src/telement/stickers/StickerPackEditorView/StickerEmojiPopover.tsx), [ImagePackWriter.ts](../apps/web/src/telement/stickers/ImagePackWriter.ts) (`stickerShortcode`, `packStateKey`).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("The pack editor", "Limits").
- Tests: [StickerPackEditorViewModel.test.ts](../apps/web/src/viewmodels/telement/stickers/StickerPackEditorViewModel.test.ts), [StickerPackEditorView.test.tsx](../packages/shared-components/src/telement/stickers/StickerPackEditorView/StickerPackEditorView.test.tsx), [packEdits.test.ts](../apps/web/src/telement/stickers/packEdits.test.ts), [stickers.spec.ts](../apps/web/playwright/e2e/stickers/stickers.spec.ts) (Playwright).

**On phones:**

- Recommended: a full-screen editor with Cancel and Done in its top bar, and a bottom sheet in place of the popover.
- A long press starts dragging a tile.
- Pictures come from the photo picker, WebM and TGS from the file picker.

**Priority:** P1 (the write rules it follows, TL-DAT-001 and TL-DAT-006, are P0)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-012 Sticker files: formats, scaling and upload

**What:** Which files become stickers, and how they are scaled, re-encoded and uploaded.

**Behavior:**

- Accepted: PNG (APNG too), WebP, GIF, WebM and TGS, told apart by their first bytes: PNG `89 50 4E 47`, GIF `GIF87a`/`GIF89a`, WebP `RIFF....WEBP`, WebM any EBML file (`1A 45 DF A3`, then TL-STK-013's checks), TGS any gzip (`1F 8B`, then TL-STK-014's). Anything else: "Not a PNG, WebP, GIF, WebM or TGS file".
- A still image is scaled, up or down, to 512px on its longest side and re-encoded as WebP at quality 0.9, or as PNG where the platform can't encode WebP. A WebP already at that size is kept as it is. Unreadable: "This image can't be read".
- An animated image (more than one decoded frame, so a single-frame GIF is still) is kept as it is: at most 1024px on its longest side ("Too big: animated stickers can be 1024px at most") and 1 MiB ("Too large to upload"). Its first frame becomes a still of at most 256px.
- Imports never scale up, so a custom emoji set's 100px images stay 100px.
- Pack icons: at most 128px on the longest side, WebP (else PNG), from the first frame. The editor's icon picker takes PNG, WebP and GIF; an imported set's WebM or TGS icon becomes its first frame.
- Uploads are never encrypted, as pack images must show in every room; they carry no file name and are refused above the server's upload limit ("Too large to upload").
- `info`: `w`/`h` at half the file's size, at most 256px on the longest side, both animated flags, `mimetype`, `size`, and a thumbnail: the sticker itself when still, the uploaded first frame when animated.

**Data and interop:** Uploaded content types `image/webp`, `image/png`, `image/gif` and `video/webm`. A still sticker's image `info`:

```json
{
    "w": 256,
    "h": 256,
    "mimetype": "image/webp",
    "size": 31234,
    "is_animated": false,
    "org.matrix.msc4230.is_animated": false,
    "thumbnail_url": "mxc://example.org/cat",
    "thumbnail_info": { "w": 256, "h": 256, "mimetype": "image/webp", "size": 31234 }
}
```

**Settings:** None.

**Desktop reference:**

- Code: [prepareStickerImage.ts](../apps/web/src/telement/stickers/prepareStickerImage.ts), [stickerSize.ts](../apps/web/src/telement/stickers/stickerSize.ts), [uploadStickerImage.ts](../apps/web/src/telement/stickers/uploadStickerImage.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Sticker files").
- Tests: [prepareStickerImage.test.ts](../apps/web/src/telement/stickers/prepareStickerImage.test.ts), [prepareStickerImage.test.browser.ts](../apps/web/src/telement/stickers/prepareStickerImage.test.browser.ts), [uploadStickerImage.test.ts](../apps/web/src/telement/stickers/uploadStickerImage.test.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-013 Video (WebM) stickers

**What:** Telegram's video stickers (WebM, VP9, often with transparency), sent as `m.sticker` and played muted and looping.

**Behavior:**

- Never converted, re-encoded or scaled.
- Refused:
    - above 512 KiB, twice Telegram's 256 KB ("Too large: video stickers can be 512 KB at most");
    - above 512px on its longest side ("Too big: video stickers can be 512px at most");
    - longer than 3 seconds plus 0.05s of slack ("Too long: video stickers can be 3 seconds at most"); without a duration in its header, the file is sought to its end to find one;
    - when its EBML header's DocType isn't `webm`, such as Matroska's, with the message for any unsupported file (TL-STK-012);
    - when it doesn't play within 10 seconds ("This video can't be played").
- Its first frame becomes a WebP still of at most 256px, uploaded as its thumbnail. A pack's icon is never a video: a pack without one takes its first sticker's still.
- One received may be of any size, and plays only up to these limits; above them it stays on its still, else its first frame:
    - 1 MiB, by `info.size`, and by the file's real size once it is known. Desktop goes by `info.size` alone, as a browser doesn't tell the size of a video it plays;
    - 1024px on its longest side, as the file has it;
    - 600 frames. Desktop can't count them without decoding the file, so it goes by the length, at most 20 seconds, which is 600 frames at 30 a second. A file without a duration in its header counts as longer.
- Plays muted and looping (TL-STK-010), without controls, picture-in-picture or remote playback, wherever a sticker shows.

**Data and interop:**

- Sent as `m.sticker` with both animated flags true, even when the pack flags it as still:

```json
{
    "body": "🎉",
    "url": "mxc://example.org/party-webm",
    "info": {
        "w": 256,
        "h": 256,
        "mimetype": "video/webm",
        "size": 201833,
        "is_animated": true,
        "org.matrix.msc4230.is_animated": true,
        "thumbnail_url": "mxc://example.org/party-still",
        "thumbnail_info": { "w": 256, "h": 256, "mimetype": "image/webp", "size": 9120 },
        "dev.hloth.telement.emoji": ["🎉"]
    }
}
```

- A client that treats every `m.sticker` as an image shows these broken. Accepted cost: Element Web shows a file tile to download, and other apps (Cinny, FluffyChat, Nheko, unchecked) may show a broken or empty image.
- Transparency is a second VP9 stream in each block's `BlockAdditional` (TL-STK-014).

**Settings:** `Stickers.loopAnimated` (TL-STK-010).

**Desktop reference:**

- Code: [loadStickerVideo.ts](../apps/web/src/telement/stickers/loadStickerVideo.ts), [loadFirstFrame.ts](../apps/web/src/telement/media/loadFirstFrame.ts), [prepareStickerImage.ts](../apps/web/src/telement/stickers/prepareStickerImage.ts), [StickerVideo.tsx](../packages/shared-components/src/telement/stickers/StickerImage/StickerVideo.tsx) and [stickerAnimation.ts](../apps/web/src/telement/stickers/stickerAnimation.ts) (what plays), [sendSticker.ts](../apps/web/src/telement/stickers/sendSticker.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Video stickers").
- Tests: [loadStickerVideo.test.ts](../apps/web/src/telement/stickers/loadStickerVideo.test.ts), [prepareStickerImage.test.browser.ts](../apps/web/src/telement/stickers/prepareStickerImage.test.browser.ts), [sendSticker.test.ts](../apps/web/src/telement/stickers/sendSticker.test.ts), fixture [ball.webm](../apps/web/test/unit-tests/stickers/ball.webm).

**Priority:** P0 (showing them; adding WebM files in the editor is P1)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-014 Animated TGS stickers converted to video

**What:** Telegram's animated stickers (TGS, gzipped Lottie) are converted inside Telement to WebM with transparency, then treated exactly like video stickers.

**Behavior:**

- Every input is treated as hostile:
    - at most 128 KiB of gzip (twice Telegram's 64 KB), unzipped in 1 KB steps and stopped past 2 MiB of JSON;
    - strict UTF-8 JSON nested at most 64 levels, checked without recursion;
    - integer `w`/`h` at most 512, `fr` at most 60, at most 3 seconds plus one frame (`op - ip`);
    - layers only of types 0 (composition), 1 (solid), 3 (empty parent) and 4 (shapes); assets only compositions, so nothing is fetched; `fonts`, `chars`, `segments` and every expression (`x` strings) are dropped.
- Rendered without an expression engine, at 512px on the longest side (its own size when smaller and not scaled up, as in imports), even sides.
- Encoded as VP9 profile 0 level 3.1 (`vp09.00.31.08`), at most 30 frames a second, as long as the animation, 3 seconds at most.
- Transparency: the picture and the alpha (as luma) are encoded separately, and the alpha is written as a second VP9 frame in each block's `BlockAdditional` (`AlphaMode` 1, `BlockAddID` 1). Key frames must match in both streams: where one encoder adds a key frame of its own, the animation is encoded again with those frames forced, up to 4 passes.
- Bitrates (picture/alpha, bit/s): 500k/600k, then 350k/420k, then 250k/320k, until the file is at most 256 KiB; else the last one is kept. A smaller animation gets a share of these by its area against 512×512, at least 25%. The alpha gets more because fewer bits leave trails in the transparent background.
- The WebM has no unknown sizes, cues or seek head, a cluster per key frame, and "Telement" as its muxing and writing app. It then goes through TL-STK-013's checks.
- One conversion at a time, each 20 seconds at most. Failures: "This animation can't be converted"; "Too big…"/"Too long…" as for videos; without a VP9 encoder: "This browser can't convert animated stickers".

**Data and interop:** Input `application/x-tgsticker`; output as TL-STK-013. No Matrix client renders TGS, so it is never sent.

**Settings:** None.

**Desktop reference:**

- Code: [convertTgs.ts](../apps/web/src/telement/stickers/convertTgs.ts), [tgs.ts](../apps/web/src/telement/stickers/tgs.ts), [webmWriter.ts](../apps/web/src/telement/stickers/webmWriter.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Animated TGS stickers").
- Tests: [tgs.test.ts](../apps/web/src/telement/stickers/tgs.test.ts), [webmWriter.test.ts](../apps/web/src/telement/stickers/webmWriter.test.ts), [convertTgs.test.browser.ts](../apps/web/src/telement/stickers/convertTgs.test.browser.ts), fixture [Telement_fixture.zip](../apps/web/test/unit-tests/stickers/Telement_fixture.zip) (a real TGS and WebM).

**On phones:** TGS files arrive only through imports and picked files. An app that can't convert them yet refuses them with "This animation can't be converted".

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-015 A room's own sticker packs

**What:** Group rooms can hold their own packs, which every member sees in their Stickers tab while in the room.

**Behavior:**

- Group rooms only: Room settings has a "Stickers" tab after Roles & permissions; direct messages and spaces have none. Packs another app put in a direct message still show in that chat's Stickers tab.
- The tab: a section "Packs in this room" whose description says who may change them ("Admins can change this room's packs." at 100, "Moderators can change this room's packs." at 50, else "People with power level N or more can change this room's packs."; the lower of the two event names' levels), then, for whoever may change them, "Set who can in Roles & permissions. People here see these packs in their Stickers tab while they're in this room.", else "Add one to use it in your other chats too.".
- The list, in TL-SET-017's rows:
    - whoever may send the pack event under either name gets "Create a pack for this room" at the top and "Edit" on every pack, empty ones included but not emoticon-only ones (TL-STK-021), both opening the editor (TL-STK-011);
    - everyone else sees the packs with stickers, with "Add to my stickers" (TL-STK-005), or "Remove" once added; "This room has no sticker packs." when none;
    - clicking a pack with stickers opens its sheet.
- No account data enables a room's packs. Deleting one deletes it for everyone in the room (the editor asks first).
- Roles & permissions has one "Change sticker packs" row, Moderator (`state_default`) by default, which sets the level of both event names in one power levels change. Spaces and direct messages don't show it.
- The rights follow the room's power levels live.

**Data and interop:** A room pack is an ordinary pack state event in the room (TL-DAT-001), created without enabling. The permission row merges this into the room's `m.room.power_levels`:

```json
{
    "events": {
        "m.room.image_pack": 50,
        "im.ponies.room_emotes": 50
    }
}
```

**Settings:** Room settings › Stickers; Roles & permissions › "Change sticker packs".

**Desktop reference:**

- Code: [RoomStickersSettingsTab.tsx](../apps/web/src/telement/settings/RoomStickersSettingsTab.tsx), [RoomStickerPacksViewModel.ts](../apps/web/src/viewmodels/telement/stickers/RoomStickerPacksViewModel.ts), [offersRoomPacks.ts](../apps/web/src/telement/stickers/offersRoomPacks.ts), [RolesRoomSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/room/RolesRoomSettingsTab.tsx), [StickerPackListView.tsx](../packages/shared-components/src/telement/stickers/StickerPackListView/StickerPackListView.tsx).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("A room's own packs").
- Tests: [RoomStickerPacksViewModel.test.ts](../apps/web/src/viewmodels/telement/stickers/RoomStickerPacksViewModel.test.ts), [RoomStickersSettingsTab.test.tsx](../apps/web/src/telement/settings/RoomStickersSettingsTab.test.tsx), [RolesRoomSettingsTab.test.tsx](../apps/web/src/components/views/settings/tabs/room/RolesRoomSettingsTab.test.tsx).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-016 Sharing sticker packs

**What:** A shared pack moves into a public room of its own, and anyone who sees one of its stickers or gets its link can preview and add it without joining that room.

**Behavior:**

- "Share pack" asks first: "Share <name>?", "Anyone who gets its link or sees a sticker sent from it can add it. The pack moves into a public room that only you can change, so the pack and your Matrix ID, <user ID>, become public." and "Share".
- Sharing then:
    - creates a room: preset `public_chat` (public to join, guests forbidden), visibility `private` (not in the directory), creation content `type: com.beeper.image_pack` and `dev.hloth.telement.shared_pack: true`, named after the pack, with the pack's own icon as avatar and the fixed English topic "A sticker pack shared from Telement.", only its creator able to send (as TL-STK-004), tagged `m.lowpriority`;
    - writes the pack there under the same state key, with a new snapshot;
    - moves its entry, MSC4377 order included, in both enabled lists to the new room;
    - points the recent and favorite stickers from it at the new room;
    - deletes the old copy (`{}` under both names).
- The sheet stays open on the pack in its new room and says "<name> is shared. Copy its link from the … menu." Failure: "Couldn't share the pack"; when the pack couldn't be written in its new room, that room is made invite-only and left, and the pack stays where it was.
- Stop sharing, without asking, makes the room invite-only and rewrites the pack without its snapshot: "<name> is no longer shared." ("Couldn't stop sharing the pack"). Sharing again reuses the room: a new snapshot, then the join rule back to public, so a failure leaves it unshared.
- Deleting a shared pack also makes its room invite-only and leaves it.
- A snapshot of the pack is uploaded, unencrypted and without a file name, on sharing and on every change while shared.
- Someone else's shared pack is shown and copied from the snapshot that a sticker's MSC4459 reference or a link names (through the user's own server), without joining its room, which would show its members who added the pack. The snapshot must be at most 128 KiB (the download stops there), of version 1, and of the pack named (room ID and, when known, state key); each is fetched once per session. An older snapshot shows the pack as it was then. If the user is in the pack's room, the room's pack shows instead.
- Stickers sent from a copy of a shared pack name the original while it is shared (checked when the user is in its room). One sent from someone's pack in the sheet without adding it names no pack.
- A pack link opens the sheet instead of the room, wherever it is opened, and never shows as a room pill. Other clients ignore its snapshot and join the room, where the pack is an ordinary room pack.

**Data and interop:**

- The pack part of a shared pack: `"dev.hloth.telement.snapshot": {"url": "mxc://…", "via": ["example.org"]}` (TL-DAT-003).
- The snapshot file (TL-DAT-004), `Content-Type: application/json`; `via` comes from the room's servers, else the user's own:

```json
{
    "type": "dev.hloth.telement.image_pack_snapshot",
    "version": 1,
    "room_id": "!shared:example.org",
    "state_key": "cats-x7k2qa",
    "via": ["example.org"],
    "content": { "images": {}, "pack": { "display_name": "Cats", "usage": ["sticker"] } }
}
```

- The link (TL-DAT-005), with the snapshot's `mxc://` URL encoded:

```text
https://matrix.to/#/!shared:example.org?via=example.org&dev.hloth.telement.snapshot=mxc%3A%2F%2Fexample.org%2Fsnapshot
```

**Settings:** None.

**Desktop reference:**

- Code: [ImagePackWriter.ts](../apps/web/src/telement/stickers/ImagePackWriter.ts), [confirmPackSharing.ts](../apps/web/src/telement/stickers/confirmPackSharing.ts), [packSnapshot.ts](../apps/web/src/telement/stickers/packSnapshot.ts), [packLink.ts](../apps/web/src/telement/stickers/packLink.ts), [sendSticker.ts](../apps/web/src/telement/stickers/sendSticker.ts) (`packReference`), [Permalinks.ts](../apps/web/src/utils/permalinks/Permalinks.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Sharing packs"), [Next version](../TELEMENT.md#next-version).
- Tests: [ImagePackWriter.test.ts](../apps/web/src/telement/stickers/ImagePackWriter.test.ts), [packSnapshot.test.ts](../apps/web/src/telement/stickers/packSnapshot.test.ts), [packLink.test.ts](../apps/web/src/telement/stickers/packLink.test.ts), [stickers.spec.ts](../apps/web/playwright/e2e/stickers/stickers.spec.ts) (Playwright).

**On phones:** The system's share sheet is offered beside Copy link.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-017 GIF search via GIPHY

**What:** GIF search and trending GIFs from GIPHY, with a shared, rate-limited key.

**Behavior:**

- Always on where the build has a GIPHY key; a build without one has no GIFs tab. Not Tenor, whose public API Google shut down, nor Klipy, nor Telegram, whose search needs its own API.
- The key is the maintainer's; users can't enter their own. It isn't secret but stays out of git, so forks don't use up its quota. GIPHY asks for a separate key on each platform.
- Every search sends the user's IP address and query to GIPHY. A beta key allows 100 calls an hour shared by every user of a build, hence the pause before searching (TL-STK-018).
- Requests: plain GETs to the API, not GIPHY's SDKs, with no custom headers (GIPHY fails a CORS preflight), cookies, referrer or anything naming the user, and cache `no-store`. `rating=r` is always sent (everything up to R). 50 a page; the next page's offset is the response's offset plus its count while below `total_count`, at most 499 for trending and 4999 for search.
- `lang` (search only) is the app's language when GIPHY has it: en es pt id fr ar tr th vi de it ja ru ko pl nl ro hu sv cs hi bn da fa tl fi he ms no uk, Chinese as `zh-TW` (Hant, TW, HK, MO) or `zh-CN`; aliases nb/nn → no, fil → tl, iw → he, in → id.
- Caching: the first pages of Trending and of the last search stay in memory for 60 seconds, also while requests wait for a cooldown. Nothing else is kept, as GIPHY's terms forbid caching. Nothing goes to the homeserver until a GIF is sent (TL-STK-019).
- Errors:
    - a 429 stops requests for 60 seconds; a 429 after a cooldown doubles it, up to 15 minutes; one during a cooldown doesn't count; a successful answer resets the doubling;
    - a request failing without an answer is "offline" when the device is; after 5 or more requests in the last 60 seconds it counts as a 429 (a 429 may come without CORS headers);
    - 401 or 403 stops every request until the app reloads (only the status is logged, as the URL holds the key);
    - the `meta.status` in GIPHY's error bodies counts as the answer's status, even in a 200;
    - any other error status or failed request, a 200 with an empty `meta.response_id` (GIPHY's outage stand-in) or a body that isn't JSON is "unavailable".
- Responses: only media URLs on `https` and `giphy.com` or its subdomains are loaded, kept exactly as given; GIFs without a `fixed_height`, `fixed_width` or `original` rendition are dropped; GIPHY's order is kept (its terms forbid reordering or filtering).
- No analytics pingbacks, no `customer_id` and no "Powered By GIPHY" logo, though GIPHY's rules ask for it; only the empty and error states and the privacy line name GIPHY.

**Data and interop:**

- `GET https://api.giphy.com/v1/gifs/search?api_key=…&q=…&lang=…&limit=50&offset=0&rating=r&fields=…`
- `GET https://api.giphy.com/v1/gifs/trending?api_key=…&limit=50&offset=0&rating=r&fields=…`
- `fields` is `id,title,alt_text` and, for each rendition, `images.<name>`: `fixed_height`, `fixed_height_still`, `fixed_width`, `fixed_width_still`, `original`, `original_still`, `downsized_medium`, `downsized` (comma-separated, in that order).
- Desktop's config: `{"giphy": {"api_key": "<key>"}}` in `config.json`; release builds add it from `config.local.json` or `TELEMENT_GIPHY_API_KEY` (TL-FND-011), and a user's own `config.json` in the profile folder overrides it.

**Settings:** No user setting. Config `giphy.api_key`.

**Desktop reference:**

- Code: [GiphyClient.ts](../apps/web/src/telement/gifs/GiphyClient.ts), [parseGiphyResponse.ts](../apps/web/src/telement/gifs/parseGiphyResponse.ts), [giphyConfig.ts](../apps/web/src/telement/gifs/giphyConfig.ts), [config.md](../docs/config.md#gif-search).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs) ("Why GIPHY", "GIPHY's limits", "Requests to GIPHY", "The key").
- Tests: [GiphyClient.test.ts](../apps/web/src/telement/gifs/GiphyClient.test.ts), [parseGiphyResponse.test.ts](../apps/web/src/telement/gifs/parseGiphyResponse.test.ts), [giphyConfig.test.ts](../apps/web/src/telement/gifs/giphyConfig.test.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-018 GIFs tab

**What:** The drawer's GIFs tab: the user's GIFs, Trending and eight emoji lists in Telegram's three-column grid.

**Behavior:**

- Layout as the Stickers tab (TL-STK-002), in thread composers too.
- The strip ("GIF lists"): "Your GIFs" (clock), only once the user has some; "Trending" (trending glyph); then eight emoji (24px) that each search GIPHY for an English word: 😂 laugh, 😍 love, 👍 thumbs up, 😭 cry, 🥳 party, 🔥 fire, 🙏 thank you, 😮 wow. Emoji tabs have no tooltip; the word is their accessible name.
- Opens on Your GIFs when the user has some, else Trending; if Your GIFs empties while shown, it moves to Trending.
- Search: placeholder "Search GIFs", at most 50 characters; searches after a 450ms pause, or at once on Enter (which also retries a failed search) and for a query already loaded. No tab is selected during a search; picking one clears the search and scrolls to the top.
- The grid: three equal columns (about 107px in the 340px panel) of 100px rows, 2px apart both ways, on the search's 8px inset. Each GIF is cropped to fill its cell, square corners, gray until it loads.
- A cell shows GIPHY's `fixed_height` (200px tall), or `fixed_width` (200px wide) for a GIF narrower than its cell, as an animated WebP when GIPHY has one, else the GIF; its still is the matching `*_still`. The user's GIFs show from the homeserver, the still being their `thumbnail_url`, else the server's 214×200 crop.
- Each GIF is named by GIPHY's `alt_text`, else its title, else "GIF" (the user's GIFs by their body).
- Animation follows "Autoplay GIFs" (TL-MED-010): when off, first frames that play while hovered or focused; under reduced motion, first frames.
- Loading: 12 gray cells (a status named "Loading…"). More loads when the grid's end comes into view: a gray row while it loads, "Retry" if a page fails. Lists stay loaded while the drawer is open, one first page loads at a time, and closing the drawer stops every request. A click on its tab tries a list that failed again, and lists that failed offline load again once the device is back online.
- States, each a compact line with an icon, which screen readers hear: "No GIFs found on GIPHY"; "Too many GIF searches right now. Try again in a few minutes."; "You're offline." with Retry; "GIPHY isn't responding." with Retry; "GIF search isn't available right now." (key rejected).
- Sending: a click, Enter or Space sends at once (TL-STK-019) and closes the drawer unless docked.
- GIPHY's GIFs have no menu or tooltip (GIFs are saved from chats only). The user's GIFs have a menu ("GIF options": right-click, the context menu key or Shift+F10, macOS included) with "Remove from GIFs" (toast "GIF removed" or "Couldn't remove the GIF"); the grid doesn't change under it while it is open.
- Once per account, a gray line at the top: "GIFs come from GIPHY, which sees what you search for and your IP address." (eye icon, "Dismiss" ×).
- Accessibility: a region named "GIFs", with the grid, keys and typing of the other pickers (TL-CMP-008).

**Data and interop:** GIPHY requests (TL-STK-017), the user's GIFs (TL-STK-020) and `Gifs.privacyNoticeDismissed: true` in `im.vector.web.settings` once dismissed.

**Settings:** `Gifs.privacyNoticeDismissed` (account, default false, not shown); "Autoplay GIFs" (`autoplayGifs`, TL-MED-010).

**Desktop reference:**

- Code: [GifsTab.tsx](../apps/web/src/telement/composer/GifsTab.tsx), [GifPickerViewModel.ts](../apps/web/src/viewmodels/telement/gifs/GifPickerViewModel.ts), [GifPickerView.tsx](../packages/shared-components/src/telement/gifs/GifPickerView/GifPickerView.tsx).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs).
- Tests: [GifPickerViewModel.test.ts](../apps/web/src/viewmodels/telement/gifs/GifPickerViewModel.test.ts), [GifPickerView.test.tsx](../packages/shared-components/src/telement/gifs/GifPickerView/GifPickerView.test.tsx), [GifsTab.test.browser.tsx](../apps/web/src/telement/composer/GifsTab.test.browser.tsx), [gifs.spec.ts](../apps/web/playwright/e2e/gifs/gifs.spec.ts) (Playwright).

**On phones:** A long press on one of the user's GIFs opens its menu, not a caption field as in Telegram's phone apps.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-019 Sending a GIF

**What:** A GIF from GIPHY is downloaded and uploaded to the homeserver like any picture, without Element's upload confirmation. It stays a GIF, where Telegram sends silent MP4s, so every Matrix client shows it.

**Behavior:**

- Renditions tried in order `original`, `downsized_medium`, `downsized`, each once by URL, skipping those GIPHY says are over 5 MiB or over the server's upload limit. A download, without cookies or referrer, must be `image/gif`, not empty, and within the limit (by `Content-Length`, then by the file). Only a larger one falls through to the next; anything else, or none small enough, stops the send.
- While it downloads, the room's (or thread's) upload bar says "Preparing GIF…" with no progress, and its × stops it; then it shows the upload as usual. Telement's bar drops the upload that ended, where Element's dropped the first one listed.
- Desktop re-encodes the GIF first (TL-MED-012).
- Sent as `m.image`, encrypted in an encrypted room, with Element's PNG thumbnail and blurhash, plus both animated flags. The file's name and the body are "GIF", with no `filename`, so no caption.
- Replies, threads (with a fallback reply to the thread's latest reply), chats not created yet and scrolling: as for a sticker (TL-STK-002).
- Guests are asked to register instead.
- A failed download says "Couldn't send the GIF."; a failed upload shows Element's own dialog.
- The sent GIF goes first among the user's GIFs (TL-STK-020): sent unencrypted, its own upload; sent encrypted, the user's existing copy (matched by type, size and dimensions), else a new unencrypted upload of the same file.
- One of the user's GIFs sent again: into an unencrypted room the same `mxc://` is sent at once, without another upload; into an encrypted room it is downloaded from the homeserver ("Preparing GIF…") and uploaded encrypted. It then moves first among the user's GIFs.

**Data and interop:**

```json
{
    "msgtype": "m.image",
    "body": "GIF",
    "url": "mxc://example.org/gif",
    "info": {
        "mimetype": "image/gif",
        "size": 1834221,
        "w": 480,
        "h": 270,
        "org.matrix.msc4230.is_animated": true,
        "is_animated": true,
        "thumbnail_url": "mxc://example.org/gif-thumb",
        "thumbnail_info": { "w": 480, "h": 270, "mimetype": "image/png", "size": 81234 },
        "xyz.amorgan.blurhash": "LEHV6nWB2yk8pyo0adR*.7kCMdnj"
    },
    "m.mentions": {}
}
```

- In an encrypted room `url` and `thumbnail_url` become `file` and `thumbnail_file`.
- The thumbnail is uploaded and included only when the GIF is over 32 KB and the thumbnail is smaller by more than 1 MiB or more than 10% (upstream's rule); otherwise `thumbnail_url`, `thumbnail_file` and `thumbnail_info` are left out, and the blurhash, made from the thumbnail, stays.
- Both flags, as Element reads only the unstable one and mautrix, gomuks and ruma only the stable one (TL-DAT-008). No `fi.mau.gif`.

**Settings:** "Compress images" in the upload dialog (`Media.compress`) also governs GIF compression (TL-CMP-015).

**Desktop reference:**

- Code: [sendGif.ts](../apps/web/src/telement/gifs/sendGif.ts), [downloadGifFile.ts](../apps/web/src/telement/gifs/downloadGifFile.ts), [gifLibrary.ts](../apps/web/src/telement/gifs/gifLibrary.ts), [ContentMessages.ts](../apps/web/src/ContentMessages.ts).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs) ("What is sent", "Upstream files changed").
- Tests: [sendGif.test.ts](../apps/web/src/telement/gifs/sendGif.test.ts), [downloadGifFile.test.ts](../apps/web/src/telement/gifs/downloadGifFile.test.ts), [gifLibrary.test.ts](../apps/web/src/telement/gifs/gifLibrary.test.ts), [gifs.spec.ts](../apps/web/playwright/e2e/gifs/gifs.spec.ts) (Playwright).

**On phones:** An app that shows uploads on the message instead of in a bar shows "Preparing GIF…" there while the GIF downloads, with a way to cancel.

**Priority:** P1 (the message content must match the example's keys and values, thumbnail rule included)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-020 Saved GIFs (the user's GIFs)

**What:** The user's own GIFs, sent or saved, synced across devices as homeserver copies and shown first in the GIFs tab.

**Behavior:**

- Newest first, at most 400; the oldest drops off, with "GIF saved in place of the oldest one" when saving from a chat.
- A GIF in a chat is an `m.image` (not redacted, with `url` or `file`) whose animated flag says so, else whose mimetype is `image/gif`. Its message menu has "Save GIF" or "Remove from GIFs" first among its items (TL-TML-019), with the toasts "GIF saved", "GIF removed", "Couldn't save the GIF", "Couldn't remove the GIF". Clicking the GIF still opens the picture viewer.
- No GIPHY URL is ever stored (GIPHY's terms).
- Every entry is an unencrypted upload, as account data isn't encrypted: a GIF from an unencrypted chat keeps its `url` and `info`, thumbnail included; one from an encrypted chat is uploaded again, unencrypted and without a file name, its `info` without the encrypted thumbnail.
- Two entries are the same GIF when their URLs match, or their mimetype, size, width and height all match. Adding puts the GIF first in place of any copy; removing removes every copy.
- GIFs sent go first (TL-STK-019). GIFs imported from Telegram record their source and are added first, in one write (TL-TGM-001, TL-TGM-004).
- Writes and unusable entries follow the same rules as stickers (TL-STK-007, TL-DAT-011).

**Data and interop:** Account data `dev.hloth.telement.saved_gifs`, about 300 bytes a GIF (about 120 KB at 400). Other clients don't read it.

```json
{
    "gifs": [
        {
            "url": "mxc://example.org/gif",
            "body": "GIF",
            "info": { "mimetype": "image/gif", "size": 1834221, "w": 480, "h": 270, "is_animated": true }
        },
        {
            "url": "mxc://example.org/imported",
            "body": "GIF",
            "info": { "mimetype": "image/gif", "size": 402113, "w": 320, "h": 240 },
            "source": "telegram:5440583725812613133"
        }
    ]
}
```

**Settings:** None.

**Desktop reference:**

- Code: [savedGifs.ts](../apps/web/src/telement/gifs/savedGifs.ts), [gifLibrary.ts](../apps/web/src/telement/gifs/gifLibrary.ts), [toggleSavedGif.ts](../apps/web/src/telement/gifs/toggleSavedGif.ts), [GifMenuOption.tsx](../apps/web/src/telement/message-context-menu/GifMenuOption.tsx).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs) ("The user's GIFs").
- Tests: [savedGifs.test.ts](../apps/web/src/telement/gifs/savedGifs.test.ts), [gifLibrary.test.ts](../apps/web/src/telement/gifs/gifLibrary.test.ts), [toggleSavedGif.test.ts](../apps/web/src/telement/gifs/toggleSavedGif.test.ts), [gifs.spec.ts](../apps/web/playwright/e2e/gifs/gifs.spec.ts) (Playwright).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-STK-021 Custom emoji (emoticon packs)

**What:** Telement offers no emoticon packs and sends no inline emoticons or image reactions (left for a later feature), but shows those that other clients send, as upstream does.

**Behavior:**

- Pack images whose usage is only `emoticon` are never offered in the Stickers tab, the suggestions or a pack's sheet. An emoticon-only pack doesn't show in Settings › Stickers either, so Telement can't disable one another client enabled. The editor keeps a mixed pack's emoticons (TL-STK-011).
- Room settings › Stickers leaves out a room pack of emoticons only, which Telement can't show or edit and whose "Delete pack" would delete them for every client in the room; a pack without any images still shows to whoever may change it, to fill or delete it (TL-STK-015, [open question 41](porting-guide.md#open-questions)).
- Every pack Telement creates, copies or imports has `usage: ["sticker"]`. Editing another app's pack keeps its `pack.usage`.
- Inline emoticons in a message's `formatted_body` render through the server's thumbnail at the size the tag asks (at most 800×600), animated when "Autoplay GIFs" is on (the default); with it off, they play while hovered.
- Image reactions (an `mxc://` URL as the reaction key) show only with upstream's Labs flag "Render custom images in reactions", off by default. Copy image skips custom reactions (TL-TML-019).
- Telegram custom emoji sets: the zip import brings one in as an ordinary sticker pack, its 100px images kept at that size and shown at 208px in chats (TL-TGM-005); the account import lists them but doesn't import them (TL-TGM-001).
- Where an app's upstream offers a room's custom emoticons in the reaction picker, as Element's iOS app does, is settled with iOS ([open question 42](porting-guide.md#open-questions)).

**Data and interop:** `pack.usage` and `images.<shortcode>.usage` values `emoticon` and `sticker` (TL-DAT-001). Inline emoticons in `formatted_body` as MSC2545 clients such as Cinny and FluffyChat send them, for example `<img data-mx-emoticon src="mxc://example.org/blob" alt=":blob:" title=":blob:" height="32">`. Showing them is the part to match: without it those messages show `:blob:` text.

**Settings:** "Autoplay GIFs" (`autoplayGifs`, TL-MED-010) animates inline emoticons; `feature_render_reaction_images` (Labs, default off).

**Desktop reference:**

- Code: [parseImagePack.ts](../apps/web/src/telement/stickers/parseImagePack.ts) (`isStickerImage`), [packEdits.ts](../apps/web/src/telement/stickers/packEdits.ts), [RoomStickerPacksViewModel.ts](../apps/web/src/viewmodels/telement/stickers/RoomStickerPacksViewModel.ts), and upstream's [Linkify.ts](../apps/web/src/Linkify.ts) and [emoticon.tsx](../apps/web/src/renderer/emoticon.tsx).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Telegram import"), [GIFs](../TELEMENT.md#gifs).
- Tests: [parseImagePack.test.ts](../apps/web/src/telement/stickers/parseImagePack.test.ts), [Linkify.test.ts](../apps/web/src/Linkify.test.ts), [emoticon.test.tsx](../apps/web/src/renderer/emoticon.test.tsx).

**Priority:** P1 (showing inline emoticons; sending them isn't in Telement)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐
