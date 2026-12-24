# Data and protocol contract

The wire contract: every event type, content field, account data key, setting key, config key and external service Telement uses beyond upstream Element, the upstream formats it depends on, and the data flows it removed. Telegram's sticker sets, recent and favorite stickers, saved GIFs, `t.me/addstickers/<set>` links and round videos map onto Matrix image packs (MSC2545, spec v1.19), account data, `matrix.to` links and MSC4546 circles. Limits follow Telegram's: 120 stickers a pack, 1 to 20 emoji a sticker, 20 recent stickers and 400 saved GIFs (Telegram's count with Premium). The 20 favorites are Telement's own number (Telegram keeps 5 without Premium). Related entries: stickers and GIFs (TL-STK-001 to TL-STK-021), video and voice messages (TL-MED-013 to TL-MED-025), settings (TL-SET-001 to TL-SET-026), Telegram import (TL-TGM-001 to TL-TGM-010), the removed analytics (TL-FND-015 to TL-FND-017).

Conventions: "both names" means a type's stable and unstable names, written with the same content. Examples use `example.org`. Lengths are UTF-8 bytes of the JSON as sent, compact unless stated; an encoder that writes `/` as `\/` makes it longer. Whoever rewrites an event keeps the keys it doesn't know, unless the entry says otherwise, so read content into a generic JSON tree, not into fixed types.

### TL-DAT-001 Image pack state events under both names (MSC2545, spec v1.19)

**What:** Every sticker pack is one room state event, kept under the spec's name and MSC2545's unstable name, so Telement, Cinny, FluffyChat and Nheko show each other's packs. Element Web has no image pack support.

**Behavior:**

- Types: `m.room.image_pack` (spec v1.19) and `im.ponies.room_emotes` (MSC2545, the only name Cinny, FluffyChat and Nheko read and write). The state key is the pack ID, the same under both types.
- Reading:
    - The newer copy (by `origin_server_ts`) counts, as another client may edit only one. A tie goes to the stable copy. Telement's next write makes both equal again.
    - Content without an `images` object (other clients delete with `{}`) and a redacted event are a deleted pack.
    - An image whose `url` isn't a string starting with `mxc://` is skipped. Malformed shortcodes (outside `^[A-Za-z0-9_-]{1,100}$`) are kept and shown.
    - Unknown keys in the content, the `pack` part, each image and its `info` are kept when Telement rewrites the pack.
    - Usage: an image's own `usage` list (MSC2545's per-image field, which only unstable copies carry) overrides the pack's when it isn't empty; an empty or missing pack list means every usage. An image is a sticker when the usage that applies is empty or includes `sticker`. Packs without stickers aren't shown.
    - Images sort by MSC4389's `fi.mau.msc4389.order` (an integer; missing or non-finite counts as 0), then by shortcode in code-unit order.
    - Emoji come from TL-DAT-006; where packs come from (enabled, this room, its spaces, legacy) is TL-STK-003.
- Writing:
    - Both names: the stable copy first, then the unstable one, tried once more if it fails. If the first write fails, nothing more is sent and the write fails. If only the second fails, the new content still reads, as the newer copy counts.
    - A copy whose type the user may not send is skipped; with neither allowed the write is refused. Both types need the room's `state_default` (50, Moderator) unless `events` in `m.room.power_levels` names them.
    - The content's JSON is at most 60,000 bytes, as an event may carry 64 KiB with its envelope, checked before sending and again after the snapshot reference is added (TL-DAT-004). The editor refuses a larger pack and imports split one (TL-STK-011, TL-TGM-005).
    - Edits start from the newest copy, read right before writing, and renumber every image `0..n-1` in its current order. Images Telement can't parse stay as they are.
    - The pack editor saves a three-way merge by shortcode against the pack as it opened:
        - stickers it removed go; stickers whose emoji it changed get them, and come back if another device removed them meanwhile; new stickers get new shortcodes;
        - its order comes first, then stickers another device added meanwhile, in their order;
        - the name and icon change only if the editor changed them; taking the icon away deletes `avatar_url`.
    - Deleting a pack writes `{}` under both names, then disables it (TL-DAT-002).
- A new pack:
    - State key: the name made safe, `-`, and 6 random lowercase letters and digits. Safe means NFKD, combining marks (`\p{Mn}`) removed, lowercased, every run of characters outside `a-z0-9` turned into one `-`, `-` trimmed from both ends, cut to 40 characters (a cut can leave a trailing `-`), else `pack`. "Café Cats!" gives `cafe-cats-k3x9qa`.
    - `pack`: `display_name`, `avatar_url` only when it has an icon, and `usage: ["sticker"]`. Other `pack` fields given at creation (import provenance, TL-DAT-003) are kept but never override those three.
- A new sticker's shortcode, never typed by the user: its first emoji's first emojibase shortcode (looked up as given, then without skin tone and U+FE0F), every run of characters outside `[A-Za-z0-9_-]` turned into `_`, cut to 90 characters; `_2`, `_3`… are added while taken (`smiley_cat_2`). Without emoji or a valid name it is `sticker_` and 6 random lowercase letters and digits, drawn again while taken.
- Adding someone's pack (TL-STK-005) writes a copy: only its stickers, numbered again, each image whole except its per-image `usage`. The `pack` part keeps every field except five written fresh: `display_name`, `avatar_url` (only when the icon isn't just the first sticker), `usage` (`["sticker"]`), `dev.hloth.telement.source` and `dev.hloth.telement.snapshot` (TL-DAT-003).
- Image `info` as Telement uploads it (TL-STK-012): `w` and `h` the display size (half the file's, at most 256 on the longest side), `mimetype`, `size`, both animated flags (TL-DAT-008), `thumbnail_url` and `thumbnail_info`, and the emoji list (TL-DAT-006). A still sticker is its own thumbnail, at the display size; an animated or video one has a separately uploaded still of its first frame, at most 256 on its longest side, WebP (PNG where the platform can't encode WebP).
- Nothing here is end-to-end encrypted: pack events are state, and their images must show in every room. Images are uploaded without a file name.

**Data and interop:** A pack as Telement writes it, under both types with state key `cats-k3x9qa`:

```json
{
    "images": {
        "smiley_cat": {
            "url": "mxc://example.org/cat",
            "body": "😺",
            "info": {
                "w": 256,
                "h": 256,
                "mimetype": "image/webp",
                "size": 48400,
                "is_animated": false,
                "org.matrix.msc4230.is_animated": false,
                "thumbnail_url": "mxc://example.org/cat",
                "thumbnail_info": { "w": 256, "h": 256, "mimetype": "image/webp", "size": 48400 },
                "dev.hloth.telement.emoji": ["😺", "😸"]
            },
            "fi.mau.msc4389.order": 0
        }
    },
    "pack": {
        "display_name": "Cats",
        "avatar_url": "mxc://example.org/cats-icon",
        "usage": ["sticker"]
    }
}
```

- Cinny, FluffyChat and Nheko read and edit the unstable copy; clients that follow the spec (Element X iOS, SchildiChat Revenge) read the stable one. They show `body` as the sticker's text and ignore the `dev.hloth.telement.*` fields; Cinny's editor keeps `info` whole.
- The Roles & permissions row "Change sticker packs" (TL-STK-015) sets both types to one level in one `m.room.power_levels` write, for example `"events": {"m.room.image_pack": 50, "im.ponies.room_emotes": 50}`. Spaces and direct messages don't offer it.

**Settings:** None. The room's power levels decide who may change its packs.

**Desktop reference:**

- Code: [imagePackEvents.ts](../apps/web/src/telement/stickers/imagePackEvents.ts), [parseImagePack.ts](../apps/web/src/telement/stickers/parseImagePack.ts), [ImagePackWriter.ts](../apps/web/src/telement/stickers/ImagePackWriter.ts), [packEdits.ts](../apps/web/src/telement/stickers/packEdits.ts), [uploadStickerImage.ts](../apps/web/src/telement/stickers/uploadStickerImage.ts), [RolesRoomSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/room/RolesRoomSettingsTab.tsx).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Data formats", "Reading packs", "Writing packs").
- Tests: [parseImagePack.test.ts](../apps/web/src/telement/stickers/parseImagePack.test.ts), [ImagePackWriter.test.ts](../apps/web/src/telement/stickers/ImagePackWriter.test.ts), [packEdits.test.ts](../apps/web/src/telement/stickers/packEdits.test.ts), [stickers.spec.ts](../apps/web/playwright/e2e/stickers/stickers.spec.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-002 Enabled packs account data with MSC4377 order

**What:** The packs a user turned on for every room (their own, copies they added, packs another client enabled) are one ordered list in account data under both names, the same on every device and client.

**Behavior:**

- Types: `m.image_pack.rooms` (spec) and `im.ponies.emote_rooms` (MSC2545, Cinny's). Content: room ID → pack state key → an entry object the spec reserves for clients.
- Reading: the union of both lists. Where both name a pack, the entries are merged and the stable entry's keys win. An entry that isn't an object reads as `{}`. A room listed with no packs enables none (the spec dropped MSC2545's "every pack of the room").
- Writing (enable, disable, reorder): read both events as last synced, right before writing, apply the change to the merged list, then write `{...that event's other keys, "rooms": merged}` under each name at the same time, skipping a name whose `rooms` already equals the result. Each entry's other fields stay.
    - Enable adds `{}`, keeping an entry the pack already had. Creating a pack in the user's pack room, copying one, importing one and updating an import enable it; a room's own packs (TL-STK-015) are never enabled.
    - Disable deletes the pack's entry, and the room's key once it has no pack left (`"rooms": {}` can remain). A pack not enabled writes nothing.
    - Reorder writes MSC4377's `com.enovale.msc4377.order` as the pack's index, zero-padded to the number of digits of the count of packs: 3 packs give `"0"`, `"1"`, `"2"`; 12 give `"00"` to `"11"`. Only entries whose order changes are rewritten; nothing is written when none does.
    - Writes are queued as TL-DAT-011's are, both names as one write, so each starts from the last one's synced result.
- Order shown in the Stickers tab and Settings › Stickers: packs with an order first, by code-unit comparison of the order string, readable or not; then readable packs by name (locale compare), then by room and state key; then packs Telement can't read (rooms the user isn't in), by room and state key. Packs with the same order fall back to the same rule.
- Sharing a pack moves its entry, order included, to the new room (TL-STK-016). Removing a pack another client enabled disables it (TL-STK-005).

**Data and interop:**

```json
{
    "rooms": {
        "!packs:example.org": {
            "cats-k3x9qa": { "com.enovale.msc4377.order": "0" },
            "dogs-p2m7vz": { "com.enovale.msc4377.order": "1" }
        },
        "!cinnypacks:example.org": {
            "frogs": {}
        }
    }
}
```

Clients that read only one name see the same packs. Clients without MSC4377 ignore the order.

**Settings:** The order is set by dragging packs, or Alt and the arrow keys, in Settings › Stickers (TL-SET-017).

**Desktop reference:**

- Code: [enabledPacks.ts](../apps/web/src/telement/stickers/enabledPacks.ts), [ImagePackWriter.ts](../apps/web/src/telement/stickers/ImagePackWriter.ts), [ImagePackStore.ts](../apps/web/src/telement/stickers/ImagePackStore.ts) (`compareEnabledPacks`).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Data formats", "Reading packs", "Writing packs").
- Tests: [enabledPacks.test.ts](../apps/web/src/telement/stickers/enabledPacks.test.ts), [ImagePackWriter.test.ts](../apps/web/src/telement/stickers/ImagePackWriter.test.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-003 Pack provenance fields

**What:** A pack records where it came from inside its `pack` part, for copied packs, shared packs and packs imported from Telegram.

**Behavior:**

- `dev.hloth.telement.source`, on a copy (TL-STK-005): `{room_id, state_key}` of the pack it was copied from, plus:
    - `via` (servers to join the original's room through) and, when the original names a snapshot, `dev.hloth.telement.snapshot` (that snapshot's `mxc://` URL), if the copy was made from a snapshot (TL-DAT-004), or if the user is in the original's room and its join rule is `public`, `knock` or `knock_restricted`. `via` comes from the snapshot, else from the room as Element's permalinks choose it (at most 3 servers).
    - Neither, for a copy of a pack in a private room. A copy of the legacy personal pack, which has no room, gets no `source`.
    - Read only when `room_id` and `state_key` are strings; the snapshot only when it is an `mxc://` URL.
    - Effects: the original shows as added and its copy is offered once, in its place, among the user's packs; a sticker sent from a copy whose source has `via` names the original (TL-DAT-007).
- `dev.hloth.telement.snapshot`, on a shared pack: `{url, via}`, its latest snapshot and the servers to join its room through (TL-DAT-004). Removed when sharing stops.
- `dev.hloth.telement.imported_from`, on a pack imported from Telegram: `{source, name, import, part, parts}`.
    - `source` is `telegram`; `name` the set's short name (matched without case, as Telegram does); `import` 16 secure random bytes as base64url without padding (22 characters), the same on every part of one import; `part` counts from 1; `parts` is the total. A set that fits one pack has `1` and `1`.
    - A pack without `import`, `part` and `parts` counts as an import of its own (none were released).
    - Updating an import writes over its packs, keeps their state keys, and deletes that import's parts the set no longer fills (TL-TGM-006).
- A copy keeps the original's other `pack` fields, `imported_from` included. Known gap (untested): copies live in the user's pack room too, so importing a Telegram set the user earlier added as a copy of someone else's import may offer to update that copy and write over it. Ports match Desktop, and copies keep `imported_from` ([open question 43](porting-guide.md#open-questions)).

**Data and interop:**

```json
{
    "pack": {
        "display_name": "Moods",
        "usage": ["sticker"],
        "dev.hloth.telement.source": {
            "room_id": "!moods:example.org",
            "state_key": "moods-a1b2c3",
            "via": ["example.org", "other.org"],
            "dev.hloth.telement.snapshot": "mxc://example.org/snapshot-7"
        },
        "dev.hloth.telement.imported_from": {
            "source": "telegram",
            "name": "TrailDays",
            "import": "q8Zx3VbN0pLk2mWc7RtY1g",
            "part": 2,
            "parts": 2
        }
    }
}
```

A shared pack's own `pack` part instead has `"dev.hloth.telement.snapshot": {"url": "mxc://example.org/snapshot-7", "via": ["example.org"]}`. Other clients don't read these fields but must keep them when they rewrite a pack, as MSC2545 and the spec ask.

**Settings:** None.

**Desktop reference:**

- Code: [imagePackEvents.ts](../apps/web/src/telement/stickers/imagePackEvents.ts), [parseImagePack.ts](../apps/web/src/telement/stickers/parseImagePack.ts), [ImagePackWriter.ts](../apps/web/src/telement/stickers/ImagePackWriter.ts) (`copyPack`), [importStickerPack.ts](../apps/web/src/telement/stickers/importStickerPack.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Data formats", "Telegram import").
- Tests: [parseImagePack.test.ts](../apps/web/src/telement/stickers/parseImagePack.test.ts), [ImagePackWriter.test.ts](../apps/web/src/telement/stickers/ImagePackWriter.test.ts), [importStickerPack.test.ts](../apps/web/src/telement/stickers/importStickerPack.test.ts).

**Priority:** P1 (keeping the fields when rewriting a pack is part of TL-DAT-001's P0)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-004 Shared pack snapshots in the media repository

**What:** Telement uploads a JSON copy of a shared pack to the media repository and names it in the pack, in stickers sent from it and in its links, so anyone can preview and copy the pack without joining its room.

**Behavior:**

- Written only for a pack in a room Telement made to share it (creation content `dev.hloth.telement.shared_pack: true`, TL-STK-016), on sharing and on every later write while its room is public or knockable. A deleted pack (`{}`) gets none; stopping sharing removes the reference.
- Upload: the JSON below, `Content-Type: application/json`, unencrypted, without a file name. Its `content` is the pack's content minus `pack["dev.hloth.telement.snapshot"]`. `via` is the room's servers (at most 3), else the user's own server name. The pack with the reference added must still fit 60,000 bytes.
- Reading a snapshot named by a sticker (TL-DAT-007), a copy's source (TL-DAT-003) or a link (TL-DAT-005):
    - Fetched through the user's own homeserver's media API; never by joining the pack's room, which would show the room's members who added the pack.
    - At most 128 KiB: refused when `Content-Length` says more, and cancelled while downloading once it passes 128 KiB.
    - Valid only when it parses as JSON, `type` is `dev.hloth.telement.image_pack_snapshot`, `version` is exactly `1`, `room_id` and `state_key` are strings, and `content` has `images`. `via` keeps only strings.
    - It must be of the pack that named it: the same room ID, and the same state key when the reference names one (a link names only the room).
    - Each URL is fetched once per signed-in session and kept in memory; a failed fetch is tried again next time.
- A sticker or link that names an older snapshot shows the pack as it was then.

**Data and interop:** A snapshot file:

```json
{
    "type": "dev.hloth.telement.image_pack_snapshot",
    "version": 1,
    "room_id": "!moods:example.org",
    "state_key": "moods-a1b2c3",
    "via": ["example.org", "other.org"],
    "content": {
        "images": {
            "grin": {
                "url": "mxc://example.org/grin",
                "body": "😁",
                "info": { "w": 256, "h": 256, "mimetype": "image/webp", "dev.hloth.telement.emoji": ["😁"] },
                "fi.mau.msc4389.order": 0
            }
        },
        "pack": { "display_name": "Moods", "usage": ["sticker"] }
    }
}
```

Other clients never fetch it; they see an ordinary public room and its pack state.

**Settings:** None.

**Desktop reference:**

- Code: [packSnapshot.ts](../apps/web/src/telement/stickers/packSnapshot.ts), [ImagePackWriter.ts](../apps/web/src/telement/stickers/ImagePackWriter.ts), [ImagePackStore.ts](../apps/web/src/telement/stickers/ImagePackStore.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Data formats", "Sharing packs").
- Tests: [packSnapshot.test.ts](../apps/web/src/telement/stickers/packSnapshot.test.ts), [ImagePackWriter.test.ts](../apps/web/src/telement/stickers/ImagePackWriter.test.ts), [stickers.spec.ts](../apps/web/playwright/e2e/stickers/stickers.spec.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-005 Sticker pack links

**What:** Copy link on a shared pack gives an ordinary `matrix.to` room link with one extra query parameter. Telement opens the pack's preview from it; any other client opens the room.

**Behavior:**

- Built as `matrix.to`'s room link with the room ID and a `via` for each server to join through, then `dev.hloth.telement.snapshot=` (after `&`, or after `?` when there are no servers) and the snapshot's URL-encoded `mxc://` URL.
- Recognized only as a `matrix.to/#/` link (with `https://`, `http://` or no scheme) to a room ID (`!…`), never an alias or an event link, whose parameter is one `mxc://` URL. Any other value, or a parameter repeated in the app's own route, is ignored.
- Telement opens the pack's sheet from the snapshot (TL-DAT-004), without joining or opening the room, from a link in a message and from its own URL (`#/room/!id?…&dev.hloth.telement.snapshot=…`).
- A pack link in a message is never drawn as a room pill, which would show the room ID.
- Telegram's equivalent is `t.me/addstickers/<set>`; a sticker bridged from Telegram keeps that link (TL-TGM-007).

**Data and interop:**

```text
https://matrix.to/#/!moods:example.org?via=example.org&via=other.org&dev.hloth.telement.snapshot=mxc%3A%2F%2Fexample.org%2Fsnapshot-7
```

Other clients ignore the parameter and offer to join the room, which is public, so the pack can still be added from its state there.

**Settings:** None.

**Desktop reference:**

- Code: [packLink.ts](../apps/web/src/telement/stickers/packLink.ts), [Permalinks.ts](../apps/web/src/utils/permalinks/Permalinks.ts), [MatrixChat.tsx](../apps/web/src/components/structures/MatrixChat.tsx), [pill.tsx](../apps/web/src/renderer/pill.tsx).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Data formats", "Sharing packs").
- Tests: [packLink.test.ts](../apps/web/src/telement/stickers/packLink.test.ts), [stickers.spec.ts](../apps/web/playwright/e2e/stickers/stickers.spec.ts).

**On phones:** The link can also go out through the system's share sheet, as Telegram's phone apps share a set's link.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-006 Sticker emoji stored in image info

**What:** Each sticker carries 1 to 20 emoji, as in Telegram, for suggestions, search and the chat list's "😺 Sticker"; other clients show the first as the sticker's text. Element has no sticker emoji.

**Behavior:**

- Field: `info["dev.hloth.telement.emoji"]`, a list of strings, each one emoji (no spec or MSC has such a field). It travels in every `m.sticker` sent (TL-DAT-007).
- Writing:
    - Keeps only emoji, without repeats, at most 20.
    - Each emoji is stored fully qualified: U+FE0F is added after a pictograph that defaults to text presentation (✌ becomes ✌️, unless a U+FE0E, U+FE0F or skin tone follows) and after a keycap's base (1⃣ becomes 1️⃣), as Telegram sends some sticker emoji without it.
    - The first emoji also becomes the image's `body`. With no emoji left, the list is removed and the body kept.
    - The pack editor won't save until every sticker has at least one emoji (TL-STK-011).
- Reading, from the first source that has any:
    1. Telement's list, taking the emoji found in each string;
    2. `info["fi.mau.bridged_sticker"].emoji`, a string, from mautrix bridges;
    3. `["net.maunium.telegram.sticker"].emoticons`, a list, from maunium's Telegram sticker importer, at the top of the image (or event content) or inside `info`;
    4. the `body`, when it is made of emoji alone (spaces allowed).
- The result is deduplicated and cut to 20. Find emoji by grapheme cluster with the platform's Unicode data, not a hand-made pattern.
- Matching a typed or searched emoji ignores skin tones (U+1F3FB to U+1F3FF) and U+FE0F on both sides, so 👍🏽 finds a 👍 sticker and ❤ finds ❤️.

**Data and interop:**

```json
{
    "url": "mxc://example.org/thumbs",
    "body": "👍",
    "info": {
        "w": 256,
        "h": 256,
        "mimetype": "image/webp",
        "dev.hloth.telement.emoji": ["👍", "✌️", "1️⃣"]
    }
}
```

Read only, from bridges: `"info": {"fi.mau.bridged_sticker": {"network": "telegram", "id": "…", "emoji": "👍", "pack_url": "https://t.me/addstickers/Cats"}}` and `"net.maunium.telegram.sticker": {"emoticons": ["👍"]}`.

**Settings:** None. "Suggest stickers by emoji" (`Stickers.suggestByEmoji`, TL-DAT-012) turns the suggestions off, not the data.

**Desktop reference:**

- Code: [stickerEmoji.ts](../apps/web/src/telement/stickers/stickerEmoji.ts), [imagePackEvents.ts](../apps/web/src/telement/stickers/imagePackEvents.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Data formats", "Reading packs", "Limits").
- Tests: [stickerEmoji.test.ts](../apps/web/src/telement/stickers/stickerEmoji.test.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-007 Sticker message content (m.sticker)

**What:** A sticker is a plain spec `m.sticker` that every Matrix client shows, with its reply and thread, the replied-to sender's mention, and, for a pack anyone may join, a reference to that pack. Element's stickers, from the integration manager's widget (deleted, TL-STK-001), had no replies or mentions.

**Behavior:**

- `body`: the image's `body`, else its shortcode, else `""`.
- `url`: the pack image's `mxc://` URL. Sticker media is never encrypted, as `m.sticker` has no field for it; the event is, in an encrypted room.
- `info`: the pack image's `info`, kept whole (emoji and unknown keys included), with:
    - a missing `w` or `h` filled in from the image as loaded, at the display size (half, at most 256 on the longest side), since Element would assume 500×500;
    - both animated flags (TL-DAT-008) whenever either is known: a video sticker (`mimetype` starting `video/`) is always animated; otherwise the stable flag, else the unstable one. With neither known nothing is added;
    - for a sticker not known to move, without `thumbnail_url` or `thumbnail_file`, itself as its thumbnail: `thumbnail_url` = `url`, and `thumbnail_info` with the `w`, `h`, `mimetype` and `size` it has. An animated or video sticker never becomes its own thumbnail.
- `m.mentions`: always present: `{}`, or `{"user_ids": [<replied-to sender>]}` when it replies (never the user's own ID).
- Reply and thread: it goes where the composer would send a message (TL-STK-002). A reply adds `m.relates_to.m.in_reply_to`; in a thread the relation is `m.thread` with the thread root, and either `is_falling_back: true` with the thread's latest reply (else its root) as `m.in_reply_to`, or `is_falling_back: false` with the real reply.
- A direct message not created yet gets the sticker once it exists.
- MSC4459 pack reference, written only under the unstable name `com.beeper.msc4459.image_source_packs`, keyed by the sticker's `url`:
    - Named only for a pack in a room the user is in whose join rule is `public`, `knock` or `knock_restricted`, never for a private room, such as the user's pack room.
    - Fields: `room_id`, `via` (at most 3 servers), `state_key`, `shortcode`, plus `dev.hloth.telement.snapshot` when the pack is shared (TL-DAT-004).
    - A sticker from the user's copy names the original instead when the copy's source has `via` (TL-DAT-003), with that `via` and the snapshot the copy recorded, if any. It names nothing when the user is in the original's room and that room is no longer public or knockable; when the user isn't in it, the recorded reference is used as is. A copy without `via` names nothing.
    - A sticker sent from someone's pack in its preview without adding it, when the pack shows from its snapshot and the user isn't in its room, names no pack.
- Video stickers (TL-STK-013) are the same `m.sticker` whose file is the WebM: `info.mimetype` `video/webm`, both flags `true`, and a WebP still as `thumbnail_url` and `thumbnail_info`.
- After sending, the sticker goes first among the recent stickers (TL-STK-007).
- Reading stickers in the timeline:
    - Shown when `info.mimetype`, if any, is `image/*` or `video/*`, and `thumbnail_info.mimetype`, if any, is `image/*`. Element Web accepts only images and shows a video sticker as a file to download.
    - Its pack is the one its MSC4459 reference names (the stable `m.image_source_packs` first, then the unstable name; `room_id` and `state_key` must be strings). When the user isn't in that room, the pack is unreadable and only its snapshot, if named, can show it (TL-DAT-004); nothing else is searched.
    - When the user is in the room but the named pack lacks the image, or there is no reference: the first readable pack that has the same image URL (this room's sources in TL-STK-003's order, then the user's own packs, then the packs of every room the user is in), else the Telegram link of a bridged sticker (`fi.mau.bridged_sticker.pack_url`, `http` or `https` only).

**Data and interop:** A still sticker replying in a room, from a shared pack:

```json
{
    "type": "m.sticker",
    "content": {
        "body": "😁",
        "url": "mxc://example.org/grin",
        "info": {
            "w": 256,
            "h": 256,
            "mimetype": "image/webp",
            "size": 31234,
            "is_animated": false,
            "org.matrix.msc4230.is_animated": false,
            "thumbnail_url": "mxc://example.org/grin",
            "thumbnail_info": { "w": 256, "h": 256, "mimetype": "image/webp", "size": 31234 },
            "dev.hloth.telement.emoji": ["😁"]
        },
        "m.mentions": { "user_ids": ["@alice:example.org"] },
        "m.relates_to": { "m.in_reply_to": { "event_id": "$message" } },
        "com.beeper.msc4459.image_source_packs": {
            "mxc://example.org/grin": {
                "room_id": "!moods:example.org",
                "via": ["example.org", "other.org"],
                "state_key": "moods-a1b2c3",
                "shortcode": "grin",
                "dev.hloth.telement.snapshot": "mxc://example.org/snapshot-7"
            }
        }
    }
}
```

Clients with MSC4459 (Beeper's) can offer the pack.

**Settings:** None.

**Desktop reference:**

- Code: [sendSticker.ts](../apps/web/src/telement/stickers/sendSticker.ts), [imagePackRoom.ts](../apps/web/src/telement/stickers/imagePackRoom.ts), [ImagePackStore.ts](../apps/web/src/telement/stickers/ImagePackStore.ts), [validateMediaMimetype.ts](../apps/web/src/telement/media/validateMediaMimetype.ts), [stickerSize.ts](../apps/web/src/telement/stickers/stickerSize.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Sending", "Sharing packs", "Video stickers").
- Tests: [sendSticker.test.ts](../apps/web/src/telement/stickers/sendSticker.test.ts), [validateMediaMimetype.test.ts](../apps/web/src/telement/media/validateMediaMimetype.test.ts), [ImagePackStore.test.ts](../apps/web/src/telement/stickers/ImagePackStore.test.ts), [stickers.spec.ts](../apps/web/playwright/e2e/stickers/stickers.spec.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-008 Animated flags (MSC4230)

**What:** Every sticker and GIF Telement sends says whether it moves under both the stable and the unstable flag, as Element reads only the unstable one and mautrix, gomuks and Ruma only the stable one.

**Behavior:**

- Writing: `info.is_animated` (spec v1.18) and `info["org.matrix.msc4230.is_animated"]`, always the same boolean, on every pack image Telement uploads (TL-DAT-001), every `m.sticker` whose flags are known (TL-DAT-007) and every GIF sent, from GIPHY or the user's GIFs (TL-STK-019), where both are `true`.
- Ordinary pictures sent through the upload dialog keep Element's behavior: only the unstable flag, when Element can tell from the file.
- Reading (sticker animation, "Save GIF"): the stable flag, else the unstable one, else undefined. A video sticker (`video/*`) moves whatever its flags say. Undefined falls back to the mimetype: a sticker of `image/gif`, `image/webp`, `image/png`, `image/apng` or `image/avif` may move; an `m.image` is a GIF when it is `image/gif`. Element's image body, which Telement keeps, reads only the unstable flag.

**Data and interop:**

```json
{ "info": { "mimetype": "image/gif", "is_animated": true, "org.matrix.msc4230.is_animated": true } }
```

**Settings:** None. Whether animations play is TL-DAT-012's `autoplayGifs` and `Stickers.loopAnimated`.

**Desktop reference:**

- Code: [animatedFlags.ts](../apps/web/src/telement/media/animatedFlags.ts), [sendSticker.ts](../apps/web/src/telement/stickers/sendSticker.ts), [uploadStickerImage.ts](../apps/web/src/telement/stickers/uploadStickerImage.ts), [sendGif.ts](../apps/web/src/telement/gifs/sendGif.ts), [ContentMessages.ts](../apps/web/src/ContentMessages.ts), [stickerAnimation.ts](../apps/web/src/telement/stickers/stickerAnimation.ts), [gifLibrary.ts](../apps/web/src/telement/gifs/gifLibrary.ts).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs) ("What is sent"), [Stickers pane](../TELEMENT.md#stickers-pane) ("Sending").
- Tests: [animatedFlags.test.ts](../apps/web/src/telement/media/animatedFlags.test.ts), [sendSticker.test.ts](../apps/web/src/telement/stickers/sendSticker.test.ts), [gifLibrary.test.ts](../apps/web/src/telement/gifs/gifLibrary.test.ts), [sendGif.test.ts](../apps/web/src/telement/gifs/sendGif.test.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-009 Round video message format (MSC4546)

**What:** A video message (Telegram's round video note) is an ordinary `m.video` with MSC4546's circle flag, so every client can play it and Telement draws it as a circle.

**Behavior:**

- Sending: `msgtype` `m.video`, `body` `Video message.mp4` (a file name, as Element shows a video only when the name's extension matches the mimetype), `org.interferolog.circle: true` (the unstable key only), and `info`:
    - `mimetype` `video/mp4`, `size`, `w` and `h` 512, `duration` in milliseconds (60 seconds at most, TL-MED-013);
    - `thumbnail_info` (`image/jpeg`, size, 512×512) and `thumbnail_url`, or `thumbnail_file` in encrypted rooms;
    - `xyz.amorgan.blurhash` (MSC2448) when one was made.
- The file is `url` in unencrypted rooms and `file` (encrypted attachment) in encrypted ones. It is H.264 with AAC (Opus only where the platform has no AAC encoder), never WebM, which Apple's players can't play. The MP4 is not fragmented, so players that read only the first fragment's length can seek (TL-MED-014).
- The note's local echo has the content without files until the uploads finish.
- Reading: a circle when `msgtype` is `m.video` and either `org.interferolog.circle` or the future stable `m.circle` is exactly `true` (not `"true"`), whatever the body says. For such a note, `info.mimetype` is trusted when it is `video/*` and the thumbnail's when it is `image/*`, skipping Element's check that the body's file extension matches (other clients may send "Video message" as the body).
- Ignored: mautrix-telegram's `info["fi.mau.telegram.round_message"]: true`, so bridged round videos stay ordinary videos.
- An edited video note is judged by its `m.new_content`, as the timeline and chat list show the edit; a notification judges the event as it arrived.

**Data and interop:**

```json
{
    "msgtype": "m.video",
    "body": "Video message.mp4",
    "url": "mxc://example.org/note",
    "info": {
        "mimetype": "video/mp4",
        "size": 1834000,
        "w": 512,
        "h": 512,
        "duration": 14320,
        "thumbnail_url": "mxc://example.org/note-thumb",
        "thumbnail_info": { "mimetype": "image/jpeg", "size": 24100, "w": 512, "h": 512 },
        "xyz.amorgan.blurhash": "LEHV6nWB2yk8pyo0adR*.7kCMdnj"
    },
    "org.interferolog.circle": true
}
```

No other shipping client reads or sends either key: Element X, Cinny, FluffyChat and gomuks show a note as an ordinary video (playback in Element X and FluffyChat hasn't been checked by hand), and the Telegram bridge sends it to Telegram as one.

**Settings:** None for the format. Recording mode, autoplay and speed are TL-DAT-012 (`VideoNotes.recordVideo`, `autoplayVideo`, `VoiceMessages.playbackSpeed`).

**Desktop reference:**

- Code: [isVideoNote.ts](../apps/web/src/telement/video-notes/isVideoNote.ts), [createVideoNoteContent.ts](../apps/web/src/telement/video-notes/createVideoNoteContent.ts), [VideoNoteRecorder.ts](../apps/web/src/telement/video-notes/VideoNoteRecorder.ts), [flattenMp4.ts](../apps/web/src/telement/video-notes/flattenMp4.ts), [validateMediaMimetype.ts](../apps/web/src/telement/media/validateMediaMimetype.ts), [MediaEventHelper.ts](../apps/web/src/utils/MediaEventHelper.ts).
- TELEMENT.md: [Video messages](../TELEMENT.md#video-messages-round-video-notes) ("Format", "The file", "Sending").
- Tests: [isVideoNote.test.ts](../apps/web/src/telement/video-notes/isVideoNote.test.ts), [createVideoNoteContent.test.ts](../apps/web/src/telement/video-notes/createVideoNoteContent.test.ts), [validateMediaMimetype.test.ts](../apps/web/src/telement/media/validateMediaMimetype.test.ts), [flattenMp4.test.ts](../apps/web/src/telement/video-notes/flattenMp4.test.ts), [video-notes.spec.ts](../apps/web/playwright/e2e/video-notes/video-notes.spec.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-010 Voice messages keep Element's format

**What:** Voice messages have exactly Element's content, so every Element client plays them with their waveform.

**Behavior:**

- Sent content: `msgtype` `m.audio`, `body` `Voice message.ogg`, Opus in Ogg (`audio/ogg`), `info` with `duration` (ms), `mimetype` and `size`; MSC1767's `org.matrix.msc1767.text`, `org.matrix.msc1767.file` and `org.matrix.msc1767.audio` (`duration` and `waveform`); and MSC3245's `org.matrix.msc3245.voice: {}`, the rendering hint. `url`, or `file` in encrypted rooms, in both places.
- Read: a voice message without `org.matrix.msc1767.file`, as every matrix-rust-sdk client sends it, plays from its `url` or `file`; Desktop does. Ports send the field where their SDK lets them.
- The waveform is integers from 0 to 1024; Telement's player divides each by 1024.
- A message is a voice message when it has `org.matrix.msc3245.voice`, or the legacy `org.matrix.msc2516.voice`.
- Telement changes how recording starts and stops (TL-CMP-011) and how playback works (TL-MED-020 to TL-MED-024), but nothing in the event. No "listened" or "played" event or receipt is sent, and there is no unplayed mark.

**Data and interop:**

```json
{
    "msgtype": "m.audio",
    "body": "Voice message.ogg",
    "url": "mxc://example.org/voice",
    "info": { "duration": 5230, "mimetype": "audio/ogg", "size": 41234 },
    "org.matrix.msc1767.text": "Voice message",
    "org.matrix.msc1767.file": {
        "url": "mxc://example.org/voice",
        "name": "Voice message.ogg",
        "mimetype": "audio/ogg",
        "size": 41234
    },
    "org.matrix.msc1767.audio": { "duration": 5230, "waveform": [0, 112, 524, 1024, 380] },
    "org.matrix.msc3245.voice": {}
}
```

**Settings:** `VoiceMessages.playbackSpeed` (TL-DAT-012), which changes only how this device plays them.

**Desktop reference:**

- Code: [createVoiceMessageContent.ts](../apps/web/src/utils/createVoiceMessageContent.ts) (upstream), [VoiceRecording.ts](../apps/web/src/audio/VoiceRecording.ts), [VoiceRecordComposerTile.tsx](../apps/web/src/components/views/rooms/VoiceRecordComposerTile.tsx), [clipPlayback.ts](../apps/web/src/telement/player/clipPlayback.ts), [EventUtils.ts](../apps/web/src/utils/EventUtils.ts) (`isVoiceMessage`).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) ("Voice messages", "Playback speed", "Player"), [Video messages](../TELEMENT.md#video-messages-round-video-notes) ("Voice messages").
- Tests: [createVoiceMessageContent.test.ts](../apps/web/src/utils/createVoiceMessageContent.test.ts), [MessagePlayer.test.ts](../apps/web/src/telement/player/MessagePlayer.test.ts), [voice-messages.spec.ts](../apps/web/playwright/e2e/voice-messages/voice-messages.spec.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-011 Account data list writes

**What:** The lists in account data (saved GIFs, recent and favorite stickers) never lose a change made in quick succession or on another device.

**Behavior:**

- Lists and their keys:
    - `dev.hloth.telement.saved_gifs`, items under `gifs` (TL-STK-020);
    - `dev.hloth.telement.recent_stickers` and `dev.hloth.telement.favorite_stickers`, items under `stickers` (TL-STK-007).
- Every write reads the newest synced copy of its event, applies the change to the list read from it, and writes `{...the event's other top-level keys, <key>: newList}`.
- Writes of one type are queued: each waits until the previous write of that type has come back in sync, so two GIFs saved in a row both stay. (Where a write returns before its sync, the next one may start from the content just written instead.) A failed write doesn't stop the next one; its own caller is told.
- Reading keeps only items that are objects with an `mxc://` `url`. Each is read as `url`, `body` (a string, else `""`) and `info` (an object, else `{}`), plus `source` and `origin` where the list has them. A rewrite drops other per-item keys and unreadable items.
- Limits apply on read and when adding: 20 recent stickers, 20 favorites, 400 saved GIFs; newest first.

**Data and interop:** An item, as in all three lists:

```json
{ "url": "mxc://example.org/gif", "body": "GIF", "info": { "mimetype": "image/gif", "w": 480, "h": 270 } }
```

Sticker items may add `source` (`{room_id, state_key, shortcode}`) and `origin` (`telegram:<document id>`); GIF items may add `source` (`telegram:<document id>`). Other clients don't read these types.

**Settings:** None.

**Desktop reference:**

- Code: [accountDataList.ts](../apps/web/src/telement/accountData/accountDataList.ts), [stickerCollections.ts](../apps/web/src/telement/stickers/stickerCollections.ts), [savedGifs.ts](../apps/web/src/telement/gifs/savedGifs.ts).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs) ("The user's GIFs"), [Stickers pane](../TELEMENT.md#stickers-pane) ("Data formats").
- Tests: [savedGifs.test.ts](../apps/web/src/telement/gifs/savedGifs.test.ts), [stickerCollections.test.ts](../apps/web/src/telement/stickers/stickerCollections.test.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-012 Settings added, changed and removed

**What:** The setting keys Telement adds, re-defaults or drops, with their levels and defaults. Every app uses the same key and level.

**Behavior:**

- Levels, as in Element: device settings stay on the device (Desktop: local storage `mx_local_settings`, one JSON object); account settings are keys of the `im.vector.web.settings` account data event (TL-DAT-013); config settings come from `setting_defaults` in `config.json`. For keys with all three, the device's value wins over the account's, then the config's, then the default. Telement's Settings writes these at the account level.
- Added, device only:
    - `VideoNotes.recordVideo`, default `false`: whether the record button records video messages (`true`) or voice (`false`) (TL-CMP-010).
    - `VoiceMessages.playbackSpeed`, default `1`: one speed for voice and video messages, 0.2 to 2.5 in steps of 0.1, clamped and rounded to the step on read and write (TL-MED-022).
    - `ComposerDrawer.docked`, default `false`: the emoji, stickers and GIFs drawer docked in the side pane (TL-CMP-009).
    - `ChatWallpaper.preset`, default `none`: one of `blue`, `meadow`, `lavender`, `peach`, `pattern`, `none`; Settings › Appearance (TL-SET-015).
    - `Media.compress`, default `true`: the upload dialog's "Compress images" (TL-CMP-015, TL-MED-011). Telegram's phone apps also compress photos unless they go as files.
- Added, account level (device, account, config):
    - `Stickers.suggestByEmoji`, default `true`: "Suggest stickers by emoji" in Settings › Stickers (TL-CMP-014).
    - `Stickers.loopAnimated`, default `true`: "Loop animated stickers" in Settings › Stickers (TL-STK-010).
- Added, account only (records, not switches):
    - `Stickers.encryptionNoticeDismissed`, default `false`: the Stickers tab's encryption notice was closed.
    - `Stickers.legacyPackMoved`, default `false`: the legacy `im.ponies.user_emotes` pack was moved (TL-STK-006).
    - `Gifs.privacyNoticeDismissed`, default `false`: the GIFs tab's GIPHY notice was closed (TL-STK-018).
- Upstream keys with new defaults (device, account, config), which apply only while the key is absent; nothing is written until the user changes it:
    - `layout`: `bubble` (Element: `group`), Settings › Appearance (TL-TML-001).
    - `autoplayGifs`: `true` (Element: `false`), "Autoplay GIFs" in Preferences.
    - `autoplayVideo`: `true` (Element: `false`), labeled "Autoplay video messages", as it affects only round video messages; regular videos never play in the timeline (TL-MED-001).
- Reduced motion: `autoplayGifs`, `autoplayVideo`, `showChatEffects` and `Stickers.loopAnimated` read `false` while the system asks for reduced motion, without changing what is stored; their switches are disabled with "Off while your system is set to reduce motion." (TL-FND-053).
- Upstream keys Telement uses its own way:
    - `fontSizeDelta` (device): the font size slider writes the chosen size minus the browser's default, which always applies (TL-SET-014).
    - `SpotlightSearch.recentSearches` (account): room IDs, newest first, shared by Element's search dialog and the chat list search, which keeps 10 (TL-LST-020).
    - `RoomList.activeFilter` (device): `unread`, `people`, `rooms`, `mentions`, `invites` or `low_priority` (TL-LST-002); any other value, such as Element's `favourite`, reads as no filter.
    - `theme` (account): a custom (`custom-…`) or other unknown theme reads as `light`.
    - `deviceClientInformationOptIn` (account, default `false`) and `recent_emoji`: TL-DAT-017.
- Removed: `alwaysShowTimestamps`, `ctrlFForSearch`, `MessageComposerInput.showStickersButton`, `useCustomFontSize`, `custom_themes`, `RoomList.showMessagePreview`, `RoomList.showSections`, `RoomList.showPeopleSection`, `RoomList.CustomSectionData`, `RoomList.OrderedCustomSections`, `RoomList.SectionExpansionState`, `analyticsOptIn`, `pseudonymousAnalyticsOptIn`, `Performance.addSendMessageTimingMetadata` and `UIFeature.feedback` (set through `setting_defaults`), plus the setting property `shouldExportToRageshake`. Stored values are ignored and left in place, so Element Web on the same account keeps them.
- Phones follow the account's `sendReadReceipts` and `sendTypingNotifications` in `im.vector.web.settings`, so a choice made on Desktop holds on the phone (decided 2026-12-21; Android in milestone 7).

**Data and interop:** Device: `localStorage["mx_local_settings"]`, for example `{"VoiceMessages.playbackSpeed": 1.5, "ChatWallpaper.preset": "blue", "VideoNotes.recordVideo": true}`. Account: keys of `im.vector.web.settings`, for example `{"layout": "bubble", "Stickers.suggestByEmoji": false}`. Element Web ignores the `Stickers.*` and `Gifs.*` keys.

**Settings:** As listed. Settings search finds the switches (TL-SET-006).

**Desktop reference:**

- Code: [Settings.tsx](../apps/web/src/settings/Settings.tsx), [DeviceSettingsHandler.ts](../apps/web/src/settings/handlers/DeviceSettingsHandler.ts), [AccountSettingsHandler.ts](../apps/web/src/settings/handlers/AccountSettingsHandler.ts), [ReducedMotionController.ts](../apps/web/src/settings/controllers/ReducedMotionController.ts), [playbackSpeed.ts](../apps/web/src/telement/media/playbackSpeed.ts), [presets.ts](../packages/shared-components/src/telement/wallpaper/presets.ts).
- TELEMENT.md: [Changing upstream code](../TELEMENT.md#changing-upstream-code) (rule 2), [Behavior changes](../TELEMENT.md#behavior-changes) ("Defaults", "Playback speed", "Room list"), [Stickers pane](../TELEMENT.md#stickers-pane) ("Data formats").
- Tests: [ReducedMotionController.test.ts](../apps/web/src/settings/controllers/ReducedMotionController.test.ts), [playbackSpeed.test.ts](../apps/web/src/telement/media/playbackSpeed.test.ts), [voice-messages.spec.ts](../apps/web/playwright/e2e/voice-messages/voice-messages.spec.ts), [wallpapers.spec.ts](../apps/web/playwright/e2e/wallpapers/wallpapers.spec.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-013 im.vector.web.settings is shared with Element Web

**What:** Telement's account-level settings live in the same account data event as Element Web's, so both apps share them and neither wipes the other's.

**Behavior:**

- Event: global account data `im.vector.web.settings`, a flat object of setting name → value.
- A write starts from the newest content the app has, changes one key and writes the whole object back, keeping every key it doesn't know. Desktop takes its synced copy, which its running sync keeps current; an app whose sync can be behind, such as a phone's opened from the background, fetches the content from the homeserver first. A write is done once the homeserver has it, or, as on Desktop (upstream), once it comes back in sync. Write only keys the user changed, never a set of defaults. One exception, upstream's: reading `MessageComposerInput.insertTrailingColon` while it is absent writes `true` into `im.vector.web.settings` (`AccountSettingsHandler`).
- A key either app writes applies to both. Defaults are per app and apply only while a key is absent.
- Keys Element Web writes for settings Telement removed (TL-DAT-012) are ignored and kept. A `theme` naming a custom theme reads as `light` and is not rewritten.
- Some account settings have events of their own, as in Element: `m.recent_emoji` (`recent_emoji`, TL-DAT-017), `im.vector.setting.breadcrumbs` (`breadcrumb_rooms`), `im.vector.setting.integration_provisioning`, `org.matrix.preview_urls` (`urlPreviewsEnabled`) and `m.media_preview_config`, else `io.element.msc4278.media_preview_config` (TL-MED-009).
- No longer read or written: `im.vector.analytics` (TL-DAT-019).

**Data and interop:**

```json
{
    "type": "im.vector.web.settings",
    "content": {
        "layout": "bubble",
        "autoplayGifs": true,
        "Stickers.suggestByEmoji": false,
        "Stickers.encryptionNoticeDismissed": true,
        "Gifs.privacyNoticeDismissed": true,
        "SpotlightSearch.recentSearches": ["!abc:example.org"],
        "alwaysShowTimestamps": true
    }
}
```

Here `alwaysShowTimestamps` came from Element Web: Telement ignores it and keeps it.

**Settings:** None of its own; it stores TL-DAT-012's account settings.

**Desktop reference:**

- Code: [AccountSettingsHandler.ts](../apps/web/src/settings/handlers/AccountSettingsHandler.ts), [Settings.tsx](../apps/web/src/settings/Settings.tsx), [ThemeController.ts](../apps/web/src/settings/controllers/ThemeController.ts), [ImagePackStore.ts](../apps/web/src/telement/stickers/ImagePackStore.ts) (watches it for `Stickers.legacyPackMoved`).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) ("Defaults"), [Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home).
- Tests: [AccountSettingsHandler.test.ts](../apps/web/src/settings/handlers/AccountSettingsHandler.test.ts).

**Priority:** P0 (a careless write wipes the user's Element Web and Desktop settings)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-014 Config keys added, changed and removed

**What:** The config keys that differ from Element's: GIF search and Telegram credentials added, analytics and bug-report keys gone, Telement's names and links as defaults. Every app's build config mirrors these.

**Behavior:**

- Added:
    - `giphy.api_key`: GIF search (TL-STK-017). Trimmed; missing or blank means no GIFs tab. It isn't secret, and all users of a build share its rate limit (100 calls an hour on a new key). GIPHY wants a separate key on each platform.
    - Desktop only, read by the main process: `telegram_api_id` and `telegram_api_hash`, Telement's credentials from my.telegram.org (formats in TL-TGM-010). Without them there is no Telegram account import (TL-TGM-001).
    - Desktop's are in `apps/desktop/telement/release/config.json` (TL-FND-011).
- Removed, and ignored if a deployment still sets them:
    - `posthog` (`project_api_key`, `api_host`), `analytics_owner`, `sentry` (`dsn`, `environment`), `bug_report_endpoint_url` (and its `local` value), `UIFeature.feedback` and `Performance.addSendMessageTimingMetadata`;
    - `mobile_guide_app_variant` (`element`, `element-classic` or `element-pro`): the mobile guide always offers Element X and signs in through `https://mobile.element.io/element`, with `?account_provider=<server name>` when the server is known (TL-FND-007);
    - `feedback` (`existing_issues_url`, `new_issue_url`, Element's GitHub issues). The room preview's error for a room or space that can't be opened (any error but `M_NOT_FOUND`) now shows only `telement|room|inaccessible_errcode` ("%(errcode)s was returned while trying to access the room or space.", in English until translated), with no link. No app has an issue tracker URL until TELEMENT.md names Telement's own (TL-DAT-019).

- Changed defaults:
    - `brand`: `Telement`; `branding.logo_link_url`: `https://telement.hloth.dev`. `branding.auth_header_logo_url` keeps Element's default, which Desktop's shipped config overrides.
    - `desktop_builds`: available, logo `vector-icons/1024.png`, and every URL (`url`, `url_macos`, `url_win64`, `url_win64arm`, `url_linux`) `https://git.hloth.dev/telement/telement-desktop/releases`. `desktopBuilds` (`available`, `logo`, `url`): the same logo and URL.
    - `mobile_builds`: Element X (`https://apps.apple.com/app/element-x-secure-chat-call/id1631335820`, `https://play.google.com/store/apps/details?id=io.element.android.x`, `https://f-droid.org/packages/io.element.android.x`). Telement's mobile apps would replace these.
- Desktop's shipped config (`apps/desktop/telement/release/config.json`) against Element Desktop's:
    - changed: `brand` `Telement`; `update_base_url` `https://git.hloth.dev/api/v1/repos/telement/telement-desktop/releases/latest`, Forgejo's latest-release API instead of Element's package server (TL-NTF-004);
    - added: `web_base_url` `https://telement.hloth.dev/`, `branding` (`auth_header_logo_url` `vector-icons/1024.png`, `logo_link_url` `https://telement.hloth.dev`) and `oidc_metadata` (`client_uri` `https://telement.hloth.dev`, `logo_uri` `https://telement.hloth.dev/logo.png`);
    - dropped: `bug_report_endpoint_url`, `posthog` and `uisi_autorageshake_app` (which Element Web no longer read), plus `terms_and_conditions_links`, `privacy_policy_url`, `show_labs_settings` and `setting_defaults`, which are still read when a deployment sets them; `map_style_url` is OpenFreeMap's (TL-FND-009).
- OAuth client registration takes `policy_uri` from `oidc_metadata.policy_uri`, else `privacy_policy_url`, and `tos_uri` from `oidc_metadata.tos_uri`, else the first terms link; Telement ships none, so it registers neither (TL-SEC-001).
- Unchanged on purpose: `help_url` and the other help links, `integrations_ui_url` and `integrations_rest_url` (Scalar), `jitsi.preferred_domain` `meet.element.io`, `element_call.brand` `Element Call`, and the default homeserver and identity server (TL-FND-009).

**Data and interop:**

```json
{
    "brand": "Telement",
    "giphy": { "api_key": "<GIPHY key for this platform>" },
    "oidc_metadata": {
        "client_uri": "https://telement.hloth.dev",
        "logo_uri": "https://telement.hloth.dev/logo.png"
    }
}
```

Desktop merges the user's own `config.json` in its profile folder over the shipped one (TL-NTF-011).

**Settings:** None in the app.

**Desktop reference:**

- Code: [config.json.d.ts](../packages/shared-types/lib/config.json.d.ts) (`WebConfigJson`), [SdkConfig.ts](../apps/web/src/SdkConfig.ts) (`DEFAULTS`), [config.sample.json](../apps/web/config.sample.json), [giphyConfig.ts](../apps/web/src/telement/gifs/giphyConfig.ts), [telegramCredentials.ts](../apps/desktop/src/telement/telegramCredentials.ts), [config.json](../apps/desktop/telement/release/config.json), [BasePlatform.ts](../apps/web/src/BasePlatform.ts) (`getOAuthClientMetadata`), [RoomPreviewBar.tsx](../apps/web/src/components/views/rooms/RoomPreviewBar.tsx), [mobile_guide/index.ts](../apps/web/src/vector/mobile_guide/index.ts); [docs/config.md](../docs/config.md) ("GIF search").
- TELEMENT.md: [Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home) ("Config keys"), [What makes it Telement](../TELEMENT.md#what-makes-it-telement), [GIFs](../TELEMENT.md#gifs) ("The key"), [Branding](../TELEMENT.md#branding).
- Tests: [giphyConfig.test.ts](../apps/web/src/telement/gifs/giphyConfig.test.ts), [telegramCredentials.test.ts](../apps/desktop/src/telement/telegramCredentials.test.ts), [variant.test.ts](../apps/desktop/src/telement/variant.test.ts), [SdkConfig.test.ts](../apps/web/src/SdkConfig.test.ts), [RoomPreviewBar.test.tsx](../apps/web/src/components/views/rooms/RoomPreviewBar.test.tsx), [mobile_guide/index.test.ts](../apps/web/src/vector/mobile_guide/index.test.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-DAT-015 Send-time performance events removed

**What:** Telement sends no timing data in messages and no timing events into rooms.

**Behavior:**

- With the config setting `Performance.addSendMessageTimingMetadata` on (default off), Element added `io.element.performance_metrics: {"sendStartTs": <ms>}` to messages and uploads, then sent a second room event, `io.element.performance_metric`, naming the first.
- No Telement app sends either, even behind a setting (TL-FND-002).

**Data and interop:** Never sent:

```json
{
    "type": "io.element.performance_metric",
    "content": {
        "io.element.performance_metrics": { "forEventId": "$sent", "responseTs": 1765980000000, "kind": "send_time" }
    }
}
```

nor the `io.element.performance_metrics` key inside a message's content.

**Settings:** Removed: `Performance.addSendMessageTimingMetadata` (config level).

**Desktop reference:**

- Code: deleted `apps/web/src/sendTimePerformanceMetrics.ts`; [matrix-js-sdk.d.ts](../apps/web/src/@types/matrix-js-sdk.d.ts), [ContentMessages.ts](../apps/web/src/ContentMessages.ts), [Settings.tsx](../apps/web/src/settings/Settings.tsx).
- TELEMENT.md: [Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home) ("Element Call and timing metrics"), [Changing upstream code](../TELEMENT.md#changing-upstream-code) (rule 1).

**Priority:** P1 (nothing to build; must never ship)

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-DAT-016 Telement wire keys index

**What:** Every name Telement reads or writes on the wire beyond upstream Element, in one list.

**Behavior:**

- Room state:
    - `m.room.image_pack` and `im.ponies.room_emotes`, state key = pack ID (TL-DAT-001).
    - `m.room.power_levels`: `events` levels for both pack types, set together (TL-STK-015). Telement's own pack rooms are created with `events_default`, `state_default` and `invite` at 100 (TL-STK-004).
    - `m.room.create` `content.type`: `com.beeper.image_pack` written, `m.image_pack` also read; a shared pack's room adds `"dev.hloth.telement.shared_pack": true` (TL-STK-004, TL-STK-016, TL-LST-023).
    - `m.room.join_rules` toggled between `public` and `invite` on a shared pack's room (TL-STK-016).
- Global account data:
    - `m.image_pack.rooms` and `im.ponies.emote_rooms`, entries with `com.enovale.msc4377.order` (TL-DAT-002).
    - `im.ponies.user_emotes`, read only (TL-STK-006).
    - `dev.hloth.telement.recent_stickers`, `dev.hloth.telement.favorite_stickers` and `dev.hloth.telement.saved_gifs` (TL-STK-007, TL-STK-020, TL-DAT-011).
    - `im.vector.web.settings` with Telement's keys (TL-DAT-012, TL-DAT-013).
    - `m.recent_emoji`, with `io.element.recent_emoji` read as legacy (TL-DAT-017).
- Room account data: tags `m.lowpriority` (pack rooms, TL-STK-004) and `m.favourite` without `order` (TL-DAT-017).
- Event content:
    - `m.sticker` with `com.beeper.msc4459.image_source_packs` (`m.image_source_packs` also read) (TL-DAT-007).
    - `m.video` with `org.interferolog.circle` (`m.circle` also read) (TL-DAT-009).
    - `m.image` GIFs: body `GIF`, `image/gif`, no `filename`, no `fi.mau.gif` (TL-STK-019).
    - In `info`: `is_animated` and `org.matrix.msc4230.is_animated` (TL-DAT-008), `dev.hloth.telement.emoji` (TL-DAT-006).
    - In pack images: `fi.mau.msc4389.order` (TL-DAT-001).
    - In a pack's `pack` part: `dev.hloth.telement.source`, `dev.hloth.telement.snapshot`, `dev.hloth.telement.imported_from` (TL-DAT-003).
- Media repository: snapshot files of type `dev.hloth.telement.image_pack_snapshot`, version 1 (TL-DAT-004). Pack images, sticker files and the copies behind saved GIFs are uploaded unencrypted and without file names.
- Links: the `matrix.to` query parameter `dev.hloth.telement.snapshot` (TL-DAT-005).
- Read from bridges and importers, never written: `fi.mau.bridged_sticker` (`network`, `id`, `emoji`, `pack_url`), `net.maunium.telegram.sticker` (`emoticons`); ignored on purpose: `fi.mau.telegram.round_message` (TL-TGM-007).
- Markers inside Telement's own lists: `telegram:<document id>` as a saved GIF's `source` and a favorite sticker's `origin` (TL-TGM-004, TL-TGM-009).
- Device storage: Telement's keys in `mx_local_settings` (TL-DAT-012).
- Config: `giphy.api_key`; Desktop's `telegram_api_id` and `telegram_api_hash` (TL-DAT-014).
- Pushers: Telement's `app_id` per platform, with the device's push key in `data` (TL-NTF-016).
- OAuth client registration: `client_name` `Telement`, `client_uri` and `logo_uri` on `telement.hloth.dev`, and the redirect on the scheme `dev.hloth.telement` (TL-SEC-001), which SSO and CAS returns use too (TL-SEC-002).
- Never sent: `io.element.performance_metric` and the `io.element.performance_metrics` content key (TL-DAT-015); `im.vector.analytics` (TL-DAT-019).
- `dev.hloth.telement.*` is Telement's namespace, the reverse of `telement.hloth.dev`. Every app uses exactly these names; a new one belongs in this list before it ships.

**Data and interop:** MSCs in use: MSC2545 (image packs, stable in spec v1.19), MSC4377 (enabled pack order), MSC4389 (image order), MSC4459 (image source packs), MSC4476 (image pack room type), MSC4230 (animated flag, stable in v1.18), MSC4546 (circles), MSC3245 and MSC1767 (voice messages), MSC2448 (blurhash), MSC4278 (media preview config). For those not marked stable, Telement writes the unstable names above. The JSON in the unit tests of TL-DAT-001 to TL-DAT-011 can serve as shared test fixtures.

**Settings:** None.

**Desktop reference:**

- Code: [imagePackEvents.ts](../apps/web/src/telement/stickers/imagePackEvents.ts), [imagePackRoom.ts](../apps/web/src/telement/stickers/imagePackRoom.ts), [stickerCollections.ts](../apps/web/src/telement/stickers/stickerCollections.ts), [packSnapshot.ts](../apps/web/src/telement/stickers/packSnapshot.ts), [packLink.ts](../apps/web/src/telement/stickers/packLink.ts), [savedGifs.ts](../apps/web/src/telement/gifs/savedGifs.ts), [isVideoNote.ts](../apps/web/src/telement/video-notes/isVideoNote.ts), [animatedFlags.ts](../apps/web/src/telement/media/animatedFlags.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Data formats"), [GIFs](../TELEMENT.md#gifs), [Video messages](../TELEMENT.md#video-messages-round-video-notes) ("Format").

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-017 Upstream data Telement relies on

**What:** Upstream Element formats Telement builds on. Read and write them as Element does, or Telement's features break or disagree between devices.

**Behavior:**

- `m.recent_emoji` (spec v1.18): `{"recent_emoji": [{"emoji", "total"}]}`, most recent first.
    - Choosing an emoji in Element's emoji picker (for a reaction, the composer or a custom status) or in the message menu's quick reaction row moves it to the front and adds 1 to its total; removing one's own reaction doesn't, nor does clicking a reaction already under a message. 100 entries are kept.
    - Emoji are compared without U+FE0F, which some apps send and others don't: `❤` and `❤️` are one entry, with both totals when the list has both, and the user's own `❤` reaction marks, and is removed by, the `❤️` of the quick reactions and the picker. What is sent and stored has the picker's form, also for an emoji typed after `+` in the composer; an emoji the picker lacks stays as typed. Clicking a reaction under a message sends that reaction's exact key. Reactions under a message are still grouped by their exact key, as in Element.
    - The legacy `io.element.recent_emoji` (`[[emoji, count]]`) is merged on read, the higher total winning, and never written.
    - Quick reactions are the 6 emoji with the highest totals (ties in the list's order), filled up with 👍 ❤️ 🔥 🥰 👏 😁 in that order, skipping repeats (TL-TML-020), all in the picker's form (👍 with U+FE0F too), so that they join other people's reactions. The sticker editor's emoji picker shows the same history and doesn't add to it.
- Room tags: pinned chats are `m.favourite`, written with empty content (no `order`), and any `order` on read is ignored, as pinned chats follow the list's sort. Pinned and `m.lowpriority` replace each other in one change. Element's custom section tags (`element.io.section.*`) are no longer read or cleared (TL-LST-011). Pack rooms are tagged `m.lowpriority` (TL-STK-004).
- `m.direct` tells direct messages from group rooms: a DM's chat list preview has no sender prefix (TL-LST-006), and only group rooms offer packs of their own (TL-STK-015).
- Read receipts: an own message shows two checks once any other member's `m.read` receipt is at or after it, one once the server has it, a clock while sending (TL-LST-009, TL-TML-007). `m.fully_read` and receipt timing are Element's (TL-TML-026).
- `m.push_rules`: unchanged. Telement's per-rule columns are Off, Silent (notify, no `sound` tweak) and On (notify with the `sound` tweak, Element's "Noisy") (TL-SET-011). Muted chats' gray counters evaluate the user's push rules on the device without the room's mute override rule (TL-LST-012).
- `m.media_preview_config`, else `io.element.msc4278.media_preview_config`, global and room account data: `{"media_previews": "on" | "private" | "off", "invite_avatars": "on" | "off"}`. Telement's player skips video messages whose media is hidden, and a sticker opens its pack only once its media may show (TL-MED-009).
- `im.vector.setting.breadcrumbs` (`recent_rooms`): the chat list search's recent chats (TL-LST-020).
- `io.element.matrix_client_information.<device_id>`: `{name, version, url}`, written only when the user turns on the Devices tab's toggle (`deviceClientInformationOptIn`, default off); `name` is the brand, `Telement`, and Desktop writes no `url` (TL-SEC-009).
- Replies, threads and mentions as Element sends them: `m.relates_to.m.in_reply_to`; `rel_type: "m.thread"` with `is_falling_back`; `m.mentions` on every message, Telement's stickers and GIFs included (TL-DAT-007).
- Drafts are device-local and never sync (Desktop: `mx_cider_state_<roomId>` and `mx_wysiwyg_state_<roomId>` in local storage, a thread's with `_<thread root ID>` added). The chat list's "Draft:" reads the main timeline's (TL-LST-008).

**Data and interop:**

```json
{
    "type": "m.recent_emoji",
    "content": {
        "recent_emoji": [
            { "emoji": "👍️", "total": 42 },
            { "emoji": "😂", "total": 17 }
        ]
    }
}
```

A pin: `PUT /_matrix/client/v3/user/{userId}/rooms/{roomId}/tags/m.favourite` with body `{}`.

**Settings:** `deviceClientInformationOptIn` (Settings › Devices); the push rule columns (Settings › Notifications); "Show media in timeline" (Settings › Security & privacy and the room's Notifications tab).

**Desktop reference:**

- Code: [recent.ts](../apps/web/src/emojipicker/recent.ts), [AccountSettingsHandler.ts](../apps/web/src/settings/handlers/AccountSettingsHandler.ts) (the legacy merge), [getQuickReactions.ts](../apps/web/src/telement/message-context-menu/getQuickReactions.ts), [tagRoom.ts](../apps/web/src/utils/room/tagRoom.ts), [RoomListActions.ts](../apps/web/src/actions/RoomListActions.ts), [clientInformation.ts](../apps/web/src/utils/device/clientInformation.ts), [media_preview.ts](../apps/web/src/@types/media_preview.ts), [roomDrafts.ts](../apps/web/src/telement/room-list/roomDrafts.ts), [ChatListSearchViewModel.ts](../apps/web/src/viewmodels/telement/room-list/ChatListSearchViewModel.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) ("Message menu", "Pinned chats", "Muted chats", "Drafts and read checks in the room list", "Settings tabs"), [Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home) ("Kept").
- Tests: [recent.test.ts](../apps/web/src/emojipicker/recent.test.ts), [AccountSettingsHandler.test.ts](../apps/web/src/settings/handlers/AccountSettingsHandler.test.ts).

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-DAT-018 External services and network endpoints

**What:** Every service Telement talks to besides the user's homeserver, and when. Every Telement app contacts these and no others.

**Behavior:**

- The homeserver: the client-server API, its media repository (attachments, pack images, snapshots, saved GIF copies), URL previews, and OAuth through its issuer (TL-SEC-001). Default homeserver: matrix.org (TL-FND-009).
- Added by Telement:
    - GIPHY, only while the GIFs tab is used (TL-STK-017):
        - `GET https://api.giphy.com/v1/gifs/trending` and `/v1/gifs/search`, both with `api_key`, `limit=50`, `offset`, `rating=r` and `fields`; search adds `q` and, when GIPHY has the app's language, `lang`. Paging, caching, rate limits and errors are in TL-STK-017.
        - No cookies, referrer, HTTP cache, custom headers, analytics pingbacks, `random_id` or `customer_id`. GIPHY sees the user's IP address and queries, nothing that names their Matrix account.
        - Media is downloaded only from `https` URLs on `giphy.com` or `*.giphy.com`.
    - Telegram, only during an account import, logged out when it ends (TL-TGM-002).
    - Telement's Forgejo, Desktop only: `https://git.hloth.dev/api/v1/repos/telement/telement-desktop/releases/latest`, 30 seconds after start, then hourly, with minisign-checked downloads (TL-NTF-004).
    - OpenFreeMap (`tiles.openfreemap.org`), only while a map shows, where the homeserver advertises no tile server: no key, account or cookies; its access logs keep no IP addresses (TL-FND-009).
    - Phones only: Telement's own push gateway, with Apple's and Google's push services or the user's UnifiedPush distributor behind it (TL-NTF-016).
- Kept from Element on purpose, to revisit (TL-FND-010): the identity server `https://vector.im`, the Scalar integration manager (`scalar.vector.im`), Jitsi at `meet.element.io`, Element Call (the embedded package unless `Developer.elementCallUrl` is set), Element's help pages, and the mobile guide's sign-in through `mobile.element.io`. An app without widgets needs neither Scalar nor Jitsi.
- Opened in the browser, never fetched by the app: `t.me` links (a bridged sticker's pack, `t.me/stickerszipbot`), `matrix.to` links (Telement routes them itself, TL-DAT-005), Telement's site and releases page.
- Removed; no Telement app should contact them:
    - Element's update feed (`packages.element.io`) and the "What's new" changelog fetched from `https://riot.im/github/repos/<repo>/compare/<old>...<new>`;
    - rageshake upload (`rageshakes.element.io`), PostHog (`posthog.element.io`, `posthog.element.dev`) and Sentry (`sentry.tools.element.io`) (TL-DAT-019);
    - Element's push gateway (`https://matrix.org/_matrix/push/v1/notify`) and Firebase project, which Telement's own replace on phones (TL-NTF-016);
    - Element Pro's probe of `<server>/.well-known/element/element.json` (TL-FND-018);
    - Element's MapTiler key. The homeserver's `.well-known` tile server (`m.tile_server`, else the unstable `org.matrix.msc3488.tile_server`) wins over the config's `map_style_url`, OpenFreeMap.
- Also removed: the web app's `apple-app-site-association` and `.well-known/assetlinks.json`, which tied its domain to Element's mobile apps, and Element's apps in its web manifest (TL-FND-007). Verified links or an https OAuth redirect for Telement's phone apps would need files of their own on `telement.hloth.dev` (TL-SEC-001).

**Data and interop:** A GIPHY search as sent:

```text
GET https://api.giphy.com/v1/gifs/search?api_key=<key>&q=cat&lang=en&limit=50&offset=0&rating=r&fields=id,title,alt_text,images.<renditions>
```

**Settings:** None. GIF search is always on where the build has a key.

**Desktop reference:**

- Code: [GiphyClient.ts](../apps/web/src/telement/gifs/GiphyClient.ts), [parseGiphyResponse.ts](../apps/web/src/telement/gifs/parseGiphyResponse.ts), [SdkConfig.ts](../apps/web/src/SdkConfig.ts), [config.json](../apps/desktop/telement/release/config.json), [forgejoUpdater.ts](../apps/desktop/src/telement/forgejoUpdater.ts), [telegramSession.ts](../apps/desktop/src/telement/telegramSession.ts).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs) ("Why GIPHY", "GIPHY's limits", "Requests to GIPHY"), [Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home) ("Still contacting Element by design"), [Branding](../TELEMENT.md#branding), [What makes it Telement](../TELEMENT.md#what-makes-it-telement), [Open questions](../TELEMENT.md#open-questions).
- Tests: [GiphyClient.test.ts](../apps/web/src/telement/gifs/GiphyClient.test.ts), [parseGiphyResponse.test.ts](../apps/web/src/telement/gifs/parseGiphyResponse.test.ts), [variant.test.ts](../apps/desktop/src/telement/variant.test.ts), [elementApps.test.ts](../apps/web/src/telement/elementApps.test.ts), [webapp.test.ts](../apps/desktop/src/telement/webapp.test.ts), [gifs.spec.ts](../apps/web/playwright/e2e/gifs/gifs.spec.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ✓ · iOS ☐

### TL-DAT-019 Analytics, crash and bug-report data flows removed

**What:** No Telement app sends analytics, crash reports or bug reports anywhere, not even as an option. This entry lists, at the wire level, what Element sends that Telement deletes.

**Behavior:**

- PostHog analytics (TL-FND-015): event capture, super properties, the opt-in toast and settings, decryption failure events, and the `metricsTrigger` fields on actions. The opt-in lived in account data `im.vector.analytics` (`{id, pseudonymousAnalyticsOptIn}`); Telement neither reads nor writes it and leaves an existing one in place.
- Sentry crash reporting (TL-FND-016), in the app and in the build.
- Rageshake bug reports (TL-FND-017): log capture, uploads to `bug_report_endpoint_url` (Element's `https://rageshakes.element.io/api/submit`) carrying the user and device IDs, homeserver, crypto status, device keys, settings and logs; `/rageshake`; `window.mxSendRageshake`; Jitsi's and Desktop's main-process logs in reports.
- Links to Element's issue tracker, from the feedback dialog, the bug report dialog, the crash screen and the room preview's error for a room that can't be opened. An error that can't be explained names the server's error code and links nowhere (TL-DAT-014).
- Element Call (TL-ROM-018): no `posthogUserId`, `posthogApiHost`, `posthogApiKey`, `sentryDsn`, `sentryEnvironment` or `rageshakeSubmitUrl` URL parameters, and no `posthog`, `sentry` or `rageshake` options for the embedded component. Element Call still asks for the widget capabilities `org.matrix.msc2762.send.event:org.matrix.rageshake_request` and `org.matrix.msc2762.receive.event:org.matrix.rageshake_request`; Telement refuses both without asking the user.
- Timing metrics in rooms (TL-DAT-015) and the changelog fetched from riot.im (TL-NTF-006).
- Kept on purpose: Desktop's main-process log, which nothing uploads (TL-NTF-012); the opt-in client information in the user's own account data (TL-DAT-017).
- Rule (TL-FND-002): delete such code and its dependencies rather than hide them behind a setting or blank a config key.

**Data and interop:** Never written: account data `im.vector.analytics`. Never sent: anything above. Refused: `org.matrix.rageshake_request` in both directions.

**Settings:** Removed: `analyticsOptIn`, `pseudonymousAnalyticsOptIn`, `UIFeature.feedback`, `Performance.addSendMessageTimingMetadata`; config keys in TL-DAT-014.

**Desktop reference:**

- Code: deleted `apps/web/src/PosthogAnalytics.ts`, `PosthogTrackers.ts`, `DecryptionFailureTracker.ts`, `apps/web/src/rageshake/`, `apps/web/src/vector/rageshakesetup.ts`, `apps/web/src/sentry.ts`; [Call.ts](../apps/web/src/models/Call.ts), [ElementWidgetDriver.ts](../apps/web/src/stores/widgets/ElementWidgetDriver.ts) (`BUG_REPORT_CAPABILITIES`), [AccountSettingsHandler.ts](../apps/web/src/settings/handlers/AccountSettingsHandler.ts), [ErrorBoundary.tsx](../apps/web/src/components/views/elements/ErrorBoundary.tsx), [RoomPreviewBar.tsx](../apps/web/src/components/views/rooms/RoomPreviewBar.tsx).
- TELEMENT.md: [Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home) ("Bug reports and feedback", "Config keys"), [Changing upstream code](../TELEMENT.md#changing-upstream-code) (rule 1).
- Tests: [ElementWidgetDriver.test.ts](../apps/web/src/stores/widgets/ElementWidgetDriver.test.ts), [Call.test.ts](../apps/web/src/models/Call.test.ts), [variant.test.ts](../apps/desktop/src/telement/variant.test.ts), [SdkConfig.test.ts](../apps/web/src/SdkConfig.test.ts), [RoomPreviewBar.test.tsx](../apps/web/src/components/views/rooms/RoomPreviewBar.test.tsx).

**Priority:** P0 (nothing to build; a fork of an Element app ships all of this by default)

**Parity:** Desktop ✓ · Android ✓ · iOS ☐
