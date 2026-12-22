# Telegram integration

What Telement does with Telegram itself: importing saved GIFs, favorite stickers and sticker sets from the user's Telegram account, importing a sticker set from the zip @stickerszipbot sends, updating imported packs, and showing stickers and round videos bridged by mautrix. Upstream Element has none of this. Telegram references: Telegram Desktop's QR login, the phone number, code and password sign-in of Telegram's apps, an account's saved GIFs, favorite stickers and sticker sets, and `t.me/addstickers` links. Related entries: build-time keys (TL-FND-011), the native media helper (TL-NTF-009), Settings › Stickers (TL-SET-017), the sticker pack room (TL-STK-004), adding packs (TL-STK-005), recent and favorite stickers (TL-STK-007), the pack preview (TL-STK-008), the pack editor (TL-STK-011), sticker files and conversions (TL-STK-012 to TL-STK-014), the user's GIFs (TL-STK-020), GIF re-encoding (TL-MED-012), and the data formats (TL-DAT-001, TL-DAT-003, TL-DAT-006, TL-DAT-009, TL-DAT-011, TL-DAT-016).

### TL-TGM-001 Import from a Telegram account: entry and sign-in

**What:** Settings › Stickers offers "Import from your Telegram account": a dialog that signs in to the user's own Telegram account, by QR code or phone number, only to read their stickers and saved GIFs. Choosing and importing is TL-TGM-008.

**Behavior:**

- The entry is a row in Settings › Stickers, under "Create a pack" and above the zip row (TL-SET-017): the accent label "Import from your Telegram account", the button, with a download icon, over "Sign in to import your stickers and saved GIFs." It shows only in Telement Desktop with its media helper and valid Telegram API credentials (TL-TGM-010).
- It opens the dialog "Import from Telegram", 560px wide, named by its own title. Every opening starts a new Telegram session; starting one ends any other.
- When the session can't start, the dialog says why, with Close: "Importing from a Telegram account needs the Telement desktop app." (no helper), "This build of Telement can't sign in to Telegram." (no credentials) or "Something went wrong with Telegram. Try again." (anything else).
- The steps, each with Cancel at the end of its footer:
    - "Connecting to Telegram…" with a spinner.
    - The QR code, first:
        - a 184px white tile (white in both themes, 12px padding, 12px corners) holding the code (error correction level M, no quiet zone);
        - until Telegram gives the first token, a spinner labeled "Getting a QR code from Telegram"; the image's text is "QR code to sign in to Telegram";
        - beside the tile, numbered: "Open Telegram on your phone", "Go to Settings › Devices › Link Desktop Device", "Point your phone at this code";
        - a new code replaces the old one as each token ends, after about 30 seconds; the step ends when Telegram reports the scan, or goes to the password step for an account that has one;
        - "Sign in with phone number" at the start of the footer.
    - Phone number:
        - the lead "Telegram sends a code to your Telegram app.";
        - an 88px "Country code" field, starting as the calling code of the region of the system's language, not Telement's language setting ("+49" for de-DE or de, "+1" for en), else "+";
        - the "Phone number" field, focused; the two are joined and everything but digits and "+" is dropped before sending;
        - "Sign in with a QR code" at the start of the footer, which asks Telegram for a new code.
    - Code:
        - the lead says how Telegram sent it: "Telegram sent a code to your Telegram app." (app); "Telegram sent a code by SMS." (SMS, Firebase SMS, and Telegram's word and phrase SMS); "Telegram is calling you with the code." (call, flash call, missed call); "Telegram sent a code to your email." (email); else "Enter the code Telegram sent you." (Fragment and unknown ways);
        - one numeric field, "Code", at most as long as Telegram says the code is (else 16), trimmed before sending;
        - "Change phone number" at the start of the footer goes back. There is no resend.
    - Password (two-step verification): the lead "Your account is protected with a password." and one password field, its placeholder "Password (hint: <hint>)" when the account has a hint, else "Password". There is no way back.
    - Signed in: "Reading your stickers and saved GIFs…" with a spinner, then the checklist (TL-TGM-008).
- Enter in any field submits the step as Next does. While Telegram checks it, Next shows a spinner and is marked disabled, and another submit is ignored.
- Known gap: Next stays enabled for an empty field. An empty code or password, or an empty phone number with the country code cleared too, is refused (TL-TGM-010) and ends the import with "Something went wrong with Telegram. Try again." and Close. A port should keep Next disabled while the step's field is empty.
- Under the fields of every sign-in step: the error, when there is one, then "Telement signs in only to read your stickers and saved GIFs. The session stays in memory and ends when the import does."
- Errors, one line on the step they belong to, cleared by the next submit (the error code of TL-TGM-002 and Telegram's error names in brackets):
    - "That phone number isn't valid." (`invalidPhone`: `PHONE_NUMBER_INVALID`, `PHONE_NUMBER_UNOCCUPIED`)
    - "Telegram has banned this phone number." (`phoneBanned`: `PHONE_NUMBER_BANNED`)
    - "This phone number has no Telegram account." (`signUpRequired`: Telegram answers the code with sign-up required)
    - "That code isn't right." (`codeInvalid`: `PHONE_CODE_INVALID`, `PHONE_CODE_EMPTY`)
    - "That code expired. Change the phone number to get a new one." (`codeExpired`: `PHONE_CODE_EXPIRED`)
    - "That password isn't right." (`passwordInvalid`: `PASSWORD_HASH_INVALID`; it can be tried again)
    - "Too many attempts. Try again later." (`tooManyAttempts`: `PHONE_NUMBER_FLOOD`, `PHONE_PASSWORD_FLOOD`)
    - "Too many attempts. Try again in N seconds.", or from 120 seconds "Try again in N minutes." rounded up (`floodWait`: `FLOOD_WAIT`, `FLOOD_PREMIUM_WAIT`, `SLOWMODE_WAIT`)
    - "Can't reach Telegram. Check your connection." (`network`)
    - "This build of Telement can't sign in to Telegram." (`notConfigured`: `API_ID_INVALID`, `API_ID_PUBLISHED_FLOOD`)
    - "Something went wrong with Telegram. Try again." (anything else). When the session itself stops, the dialog shows this alone, with Close.
- Closing the dialog at any step, by Cancel, its ×, Escape or Done, ends the import and signs out (TL-TGM-010). Another dialog opened over it doesn't end it.
- Accessibility: errors are alerts; "Connecting…", "Reading…", the progress line and the summary are status messages; the progress bar is a progressbar from 0 to 100 named by its line; the fields have labels, the input mode `tel` (country code and phone number) or `numeric` (code), and the autocomplete hints `tel-country-code`, `tel-national`, `one-time-code` and `current-password`.

**Data and interop:** Nothing on Matrix. On Telegram's side (MTProto): `auth.sendCode` with every code setting off (no flash call, missed call, app hash, Firebase or current number), `auth.signIn`, `account.getPassword` and the SRP password check, and `auth.exportLoginToken` with `auth.importLoginToken` in the account's data center and the `updateLoginToken` update. The QR code encodes `tg://login?token=<token as base64url without padding>`. Strings: `telement|telegram_import|*`, `telement|stickers|import_from_account` and `telement|stickers|import_from_account_description`.

**Settings:** None. The row depends on the build's credentials (TL-TGM-010).

**Desktop reference:**

- Code: [TelegramImportDialog.tsx](../apps/web/src/telement/telegram-import/TelegramImportDialog.tsx), [TelegramImport.ts](../apps/web/src/telement/telegram-import/TelegramImport.ts), [TelegramImportState.ts](../apps/web/src/telement/telegram-import/TelegramImportState.ts), [TelegramImportViewModel.ts](../apps/web/src/viewmodels/telement/telegram-import/TelegramImportViewModel.ts), [TelegramImportView.tsx](../packages/shared-components/src/telement/telegram-import/TelegramImportView/TelegramImportView.tsx), [StickerPacksSettingsViewModel.ts](../apps/web/src/viewmodels/telement/stickers/StickerPacksSettingsViewModel.ts), [StickerPackListView.tsx](../packages/shared-components/src/telement/stickers/StickerPackListView/StickerPackListView.tsx).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs) ("Importing from a Telegram account").
- Tests: [TelegramImport.test.ts](../apps/web/src/telement/telegram-import/TelegramImport.test.ts), [TelegramImportDialog.test.ts](../apps/web/src/telement/telegram-import/TelegramImportDialog.test.ts), [TelegramImportViewModel.test.ts](../apps/web/src/viewmodels/telement/telegram-import/TelegramImportViewModel.test.ts), [TelegramImportView.test.tsx](../packages/shared-components/src/telement/telegram-import/TelegramImportView/TelegramImportView.test.tsx); stories [TelegramImportView.stories.tsx](../packages/shared-components/src/telement/telegram-import/TelegramImportView/TelegramImportView.stories.tsx). No Playwright spec: the import needs a real Telegram account.

**On phones:**

- The phone number comes first, as in Telegram's phone apps, and the QR code second, as it needs another device signed in to Telegram. Whether Telegram's apps accept the `tg://login?token=…` link on the same device is unconfirmed.
- The code usually arrives in the Telegram app on the same phone, so the session outlives a short stay in the background (TL-TGM-002). A code of the length Telegram gives can submit itself, as in Telegram's apps.
- The import is a full-screen modal. Swiping it away and the back gesture close it and sign out, as Cancel does.

**Priority:** P2 (packs and GIFs imported on Desktop already reach the phones through sync).

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TGM-002 Telegram session in the media helper

**What:** The Telegram client runs in Desktop's native helper, `telement-media telegram`, one session at a time, driven by Desktop's main process over JSON lines. The web app never talks to Telegram itself.

**Behavior:**

- Starting: Desktop makes a folder `telement-telegram-XXXXXX` in the system's temp folder, runs the helper and sends `start` with the API ID and hash, the folder, the app version and the system's language (the part before "-", else "en").
- The client (grammers-client 0.12) keeps the session's keys in memory only. Nothing goes to Telegram until the first call, which is the QR token. It tells Telegram the device model "Telement Desktop", the app version and the language code.
- `start` answers `ready`, or the error `notConfigured` when the API ID isn't positive, the hash is empty or the folder doesn't exist. A command before `start` gets `notStarted`, a second `start` `alreadyStarted`, a line that isn't a command `badCommand`.
- One command runs at a time; another meanwhile gets `busy`, which the web app ignores. `thumbs` never waits (TL-TGM-003). `cancel` aborts the running command, deletes the files it was writing and answers `cancelled`.
- Data centers: when `auth.sendCode` is answered with error 303, the client makes the named data center its home and sends the code again; when a QR token must move (`MigrateTo`), it makes that data center its home and imports the token there, in this order, so that a logout before the answer goes where the login is.
- QR sign-in loop: export a token and send `qr {url}`; wait until `updateLoginToken` says it was scanned, at most 3 seconds; export again, which gives the same token until it ends (no new `qr` then), a new one, or the result. The wait never goes by the end Telegram gives with the token, as that is by Telegram's own clock. `AUTH_TOKEN_EXPIRED` asks for a new token; success sends `signedIn`; `SESSION_PASSWORD_NEEDED` fetches the password's settings and sends `passwordNeeded {hint}`.
- Flood waits: while listing and downloading, previews included, a wait of up to 60 seconds is sat out, telling `waiting {seconds}`, up to 3 times for one call; a longer wait, or a fourth, ends the step with `floodWait` and its seconds. Each part of a file first sits out one such wait in place, without telling, as the file would start over. Sign-in calls never wait by themselves.
- Ending: on `logout`, when stdin closes (also when Desktop crashes), and on Ctrl-C or, on macOS and Linux, SIGTERM or SIGHUP, the helper aborts its work, deletes partial files, calls `auth.logOut` with a 10-second limit, sends `loggedOut` and exits. It does so without knowing of a login too, as Telegram may have accepted a sign-in stopped before its answer. Desktop stops it 12 seconds after asking, then deletes the folder. As the app quits, in any way, Desktop deletes the folder at once and the helper logs out by itself.
- A helper that stops by itself, or can't start, reaches the web app as `exited {code, signal}`.

**Data and interop:** JSON lines over the helper's stdin and stdout. Telegram's 64-bit IDs travel as strings. A sign-in by phone number:

```text
{"cmd":"start","apiId":12345,"apiHash":"0123456789abcdef0123456789abcdef","dir":"/tmp/telement-telegram-Ab12Cd","appVersion":"1.12.37-1","langCode":"de"}
{"event":"ready"}
{"cmd":"phone","phone":"+4915112344417"}
{"event":"codeSent","via":"app","length":5}
{"cmd":"code","code":"12345"}
{"event":"passwordNeeded","hint":"cat"}
{"cmd":"password","password":"…"}
{"event":"signedIn","phone":"4915112344417"}
{"cmd":"logout"}
{"event":"loggedOut"}
```

- Commands (`cmd`): `start {apiId, apiHash, dir, appVersion, langCode}`, `phone {phone}`, `code {code}`, `password {password}`, `qr`, `library`, `thumbs {ids}`, `download {ids}`, `cancel`, `logout`. Only Desktop sends `start` and `logout`; what the web app may send is in TL-TGM-010.
- Events (`event`): `ready`; `codeSent {via, length?}`, `via` one of `app`, `sms`, `call`, `flashCall`, `missedCall`, `email`, `fragment`, `other`; `passwordNeeded {hint?}`; `qr {url}`; `signedIn {phone?}`, digits only; `library`, `set`, `libraryDone`, `thumb`, `progress`, `file`, `fileFailed`, `downloaded` (TL-TGM-003); `waiting {seconds}`; `cancelled`; `loggedOut`; `error {code, seconds?, detail?}`; and from Desktop, `exited {code, signal}`.
- Error codes: those in TL-TGM-001, plus `notSignedIn` (`AUTH_KEY_UNREGISTERED`, `SESSION_REVOKED`, `SESSION_EXPIRED`, `USER_DEACTIVATED`), `fileExpired` (`FILE_REFERENCE_EXPIRED`, `FILE_REFERENCE_INVALID`), `qrExpired` (`AUTH_TOKEN_EXPIRED`), `unknown` (with `detail`, Telegram's error name), `badCommand`, `notStarted`, `alreadyStarted` and `busy`. `network` covers connection, transport and authentication failures.
- MTProto methods: `auth.sendCode`, `auth.signIn`, `account.getPassword`, `auth.checkPassword` (SRP), `auth.exportLoginToken`, `auth.importLoginToken`, `messages.getSavedGifs`, `messages.getAllStickers`, `messages.getFavedStickers`, `messages.getStickerSet`, `messages.getEmojiStickers`, `upload.getFile`, `auth.logOut`, and what any client sends to connect: `initConnection`, and `auth.exportAuthorization` with `auth.importAuthorization` before a download from another data center.

**Settings:** None (credentials in TL-TGM-010).

**Desktop reference:**

- Code: [mod.rs](../apps/desktop/native/telement-media/src/telegram/mod.rs), [protocol.rs](../apps/desktop/native/telement-media/src/telegram/protocol.rs), [api.rs](../apps/desktop/native/telement-media/src/telegram/api.rs), [session.rs](../apps/desktop/native/telement-media/src/telegram/session.rs), [grammers_api.rs](../apps/desktop/native/telement-media/src/telegram/grammers_api.rs), [telegramSession.ts](../apps/desktop/src/telement/telegramSession.ts), [ipcCalls.ts](../apps/desktop/src/telement/ipcCalls.ts), [mediaHelper.ts](../apps/desktop/src/telement/mediaHelper.ts) (`makeTempDir`), [ElectronPlatform.tsx](../apps/web/src/vector/platform/ElectronPlatform.tsx) (`startTelegramImport`).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs) ("Importing from a Telegram account"), [Media helper](../TELEMENT.md#media-helper).
- Tests: the Rust tests in session.rs (against a fake Telegram), grammers_api.rs and protocol.rs, run with `cargo test` in `apps/desktop/native/telement-media`; [telegramSession.test.ts](../apps/desktop/src/telement/telegramSession.test.ts), [ElectronPlatform.test.ts](../apps/web/src/vector/platform/ElectronPlatform.test.ts).

**On phones:**

- The client runs inside the app, with the same session rules. It names the device "Telement Android" or "Telement iOS", so the user can tell the login apart in Telegram's Devices list.
- The session is kept while the user leaves to read the code, and the import keeps running in the background as far as the system allows. It logs out when the import ends or its screen closes.

**Priority:** P2 for the session's rules, with TL-TGM-001. The helper process, its JSON lines and the IPC are Desktop-only.

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TGM-003 Telegram library listing and downloads

**What:** Once signed in, the session lists what the account has to import, downloads small previews for the checklist, and downloads the files chosen.

**Behavior:**

- Listing (`library`), in this order: saved GIFs (`messages.getSavedGifs`), installed sticker sets (`messages.getAllStickers`), favorite stickers, newest first (`messages.getFavedStickers`), and installed custom emoji sets (`messages.getEmojiStickers`), each with hash 0, so Telegram always sends the whole list. When the favorites fail, for any reason but a flood wait, or the emoji sets for any reason, they are empty and the rest goes on.
- The `library` event comes at once with the GIFs and favorites, each with its file's details, and the sets as summaries. Then each set's contents (`messages.getStickerSet`), three asked at once, each sent as a `set` event with its stickers, kind and cover. A set that fails, for any reason but a flood wait, stays without stickers: the checklist shows Telegram's count for it, and ticking it counts it as failed (TL-TGM-008). `libraryDone` ends the listing; the checklist's Import button waits for it.
- A flood wait too long to sit out ends the listing with `floodWait`: before the `library` event the dialog shows only the wait's line with Close; after it, the line shows under the checklist and Import stays disabled with its spinner, so the user can only close.
- A file's details: Telegram's document ID, mimetype, size, width and height, emoji (stickers), and `hasThumb`, true when the document has a Telegram preview or is at most 1 MB.
- A sticker's emoji are those its set's emoji packs (or the favorites') list for it, in their order, else the one on the sticker itself, stored as TL-DAT-006 says.
- A set's kind is `animated` when all its stickers are `application/x-tgsticker`, `video` when all are `video/webm`, `static` when none is either (normally `image/webp`; also a set without stickers), else `mixed`; its cover is its first sticker.
- Custom emoji sets are listed for a later feature and never shown or imported.
- Previews (`thumbs` with IDs): the first saved GIF's and the newest favorite's, when they have one, and each set's cover once the set is known.
    - Up to 4 download at once, beside any command; each ID once per session.
    - Which preview: the smallest of Telegram's preview sizes at least 96px on its longer side, else the largest of them; for a document with none, the cached preview's bytes, else its stripped preview rebuilt into a JPEG with Telegram's shared header; when that fails or there is none and the document is at most 1 MB, the document itself.
    - The type is read from the file's first bytes (JPEG, PNG, GIF, WebP, MP4, WebM, or gzip for TGS) and sent as `thumb {id, mimetype}`.
    - A video preview shows its first frame, at most 96px on its longer side, giving up after 5 seconds. An image shows as it is; a TGS shows nothing.
- Downloads (`download` with IDs), of documents known from the listing (an unknown ID gets `fileFailed` with `unknown`):
    - each data center's first file goes alone, as it may need the session's authorization copied there; the rest go five at a time;
    - each file is written to `<id>.<ext>` in the session's folder (`mp4`, `gif`, `webp`, `png`, `jpg`, `webm`, `tgs`, else `bin`) and sent as `file {id, mimetype, size}`;
    - progress `{done, total, bytes, totalBytes}` goes at the start, every 256 KB, after each file but the last, and at the end; a file counts its whole size once done or failed, and a retried file counts once;
    - on an expired file reference, the file's source (the saved GIFs, the favorites or its set) is listed again and the file tried once more;
    - any other failure but a long flood wait sends `fileFailed {id, error}` and the rest go on; a flood wait too long to sit out stops the download with its error;
    - `downloaded` ends it.
- Handing over: the web app takes each file or preview once, by ID, without its path, and Desktop deletes it as it is read. `cancel` deletes the command's partial files; previews being downloaded go on.

**Data and interop:** None on Matrix. A `library` event and a `set` event:

```json
{
    "event": "library",
    "gifs": [
        {
            "id": "5440583725812613133",
            "mimetype": "video/mp4",
            "size": 402113,
            "width": 320,
            "height": 240,
            "hasThumb": true
        }
    ],
    "favorites": [
        {
            "id": "5368324170671202286",
            "mimetype": "image/webp",
            "size": 30212,
            "width": 512,
            "height": 512,
            "emoji": ["🐸"],
            "hasThumb": true
        }
    ],
    "stickerSets": [{ "id": "773947703670341676", "title": "Trail days", "shortName": "TrailDays", "count": 130 }],
    "emojiSets": []
}
```

```json
{
    "event": "set",
    "set": {
        "id": "773947703670341676",
        "title": "Trail days",
        "shortName": "TrailDays",
        "count": 130,
        "kind": "animated",
        "cover": "5368324170671202001",
        "stickers": [
            {
                "id": "5368324170671202001",
                "mimetype": "application/x-tgsticker",
                "size": 21877,
                "width": 512,
                "height": 512,
                "emoji": ["🥾"],
                "hasThumb": true
            }
        ]
    }
}
```

**Settings:** None.

**Desktop reference:**

- Code: [session.rs](../apps/desktop/native/telement-media/src/telegram/session.rs), [grammers_api.rs](../apps/desktop/native/telement-media/src/telegram/grammers_api.rs), [protocol.rs](../apps/desktop/native/telement-media/src/telegram/protocol.rs), [stripped.rs](../apps/desktop/native/telement-media/src/telegram/stripped.rs), [telegramSession.ts](../apps/desktop/src/telement/telegramSession.ts), [TelegramImport.ts](../apps/web/src/telement/telegram-import/TelegramImport.ts), [videoStill.ts](../apps/web/src/telement/telegram-import/videoStill.ts), [loadFirstFrame.ts](../apps/web/src/telement/media/loadFirstFrame.ts).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs) ("Importing from a Telegram account").
- Tests: the Rust tests in session.rs, stripped.rs and protocol.rs; [telegramSession.test.ts](../apps/desktop/src/telement/telegramSession.test.ts), [TelegramImport.test.ts](../apps/web/src/telement/telegram-import/TelegramImport.test.ts), [videoStill.test.browser.ts](../apps/web/src/telement/telegram-import/videoStill.test.browser.ts).

**On phones:** The listing, limits and retries are the same. Downloads stay in memory or the app's private cache, each deleted once used and all when the import ends. An app that can render TGS (TL-STK-014) may show TGS covers.

**Priority:** P2, with TL-TGM-001. The file hand-over between processes is Desktop-only.

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TGM-004 GIFs made from Telegram's MP4s

**What:** Telegram keeps saved GIFs as silent H.264 MP4s, while the user's GIFs in Telement are `image/gif` (TL-STK-020), which Matrix clients show animated inline. So the import makes a GIF of each one before uploading it.

**Behavior:**

- A saved GIF that is already `image/gif` (some old ones) is re-encoded (TL-MED-012) and the smaller of the two is kept. When the original is kept and Telegram gave no width or height, the GIF fails.
- An MP4:
    - Read only when it is a flat MP4 whose `moov` lists every sample, H.264 (`avc1` or `avc3`), at most 20,000 samples, every box and table checked against the file's bounds.
    - Scaled to fit 480px on the longer side keeping its shape (never larger). A video whose frames would be more than 160 × 1024 × 1024 decoded pixels together is refused, about 40 seconds of 480 × 270 at 30 frames a second, counting every sample at the scaled size before any is dropped.
    - At most 30 frames a second are kept: a frame less than 1/30 s minus 0.5 ms after the last one kept is dropped. Each kept frame shows until the next kept one, the last until the video ends (0.1 s when the video doesn't say).
    - Encoded with gifski (quality 80, lossy 60, motion 60), looping forever.
- Desktop's web app decodes the video (at most 8 frames waiting in the queue and 8 in the decoder) and sends the frames to the media helper in parts of about 16 MiB, each part whole records. Desktop writes them to one raw frames file: width and height from 1 to 4096, at most 640 MiB in all. A session not fed for 120 seconds is dropped, and encoding may take 180 seconds.
- Upload: unencrypted, as account data can't hold encrypted media; type `image/gif`, no file name. The entry in the user's GIFs: the URL, body "GIF", `info` with `mimetype`, `w`, `h` and `size` (no thumbnail or animated flags), and `source` "telegram:" with the document's ID.
- Only the account's newest 400 GIFs are considered, as the user's GIFs hold no more and Telegram lists the newest first (it keeps 200, or 400 with Premium). Older ones are neither downloaded nor uploaded, and the summary counts them (TL-TGM-008).
- One GIF at a time, in Telegram's order. GIFs whose source is already among the user's GIFs (the whole stored list, not only the 400 shown) are left out before downloading and again before their file is taken; a GIF that fails anywhere is counted as failed and left out.
- The new ones go first among the user's GIFs in one write (TL-DAT-011), each replacing any copy of the same GIF (the same URL, or the same type, size, width and height); past 400 the oldest drop off (TL-STK-020). A failed write stops the import with an error (TL-TGM-008).
- The bot's zips (TL-TGM-005) bring in no GIFs; only the account import does.

**Data and interop:** A saved GIF entry in `dev.hloth.telement.saved_gifs` (TL-STK-020):

```json
{
    "url": "mxc://example.org/AbCdEfGhIjKl",
    "body": "GIF",
    "info": { "mimetype": "image/gif", "w": 480, "h": 270, "size": 402113 },
    "source": "telegram:5440583725812613133"
}
```

- Raw frames file (Desktop only): the magic `TMF1`, the width and height as little-endian u32, then per frame its duration in seconds as a little-endian f64 and width × height × 4 straight-alpha RGBA bytes, row by row.
- Other clients see an ordinary `image/gif` when the GIF is sent (TL-STK-019); the entry itself is Telement's alone.

**Settings:** None.

**Desktop reference:**

- Code: [importGifs.ts](../apps/web/src/telement/gifs/importGifs.ts), [decodeMp4Frames.ts](../apps/web/src/telement/gifs/decodeMp4Frames.ts), [mp4Samples.ts](../apps/web/src/telement/gifs/mp4Samples.ts), [gifFrameRecords.ts](../apps/web/src/telement/media/gifFrameRecords.ts), [mediaHelper.ts](../apps/desktop/src/telement/mediaHelper.ts) (`FrameSessions`), [frames.rs](../apps/desktop/native/telement-media/src/frames.rs), [animation.rs](../apps/desktop/native/telement-media/src/animation.rs), [savedGifs.ts](../apps/web/src/telement/gifs/savedGifs.ts).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs) ("Importing from a Telegram account", "Saved GIFs"), [Media helper](../TELEMENT.md#media-helper).
- Tests: [importGifs.test.ts](../apps/web/src/telement/gifs/importGifs.test.ts), [mp4Samples.test.ts](../apps/web/src/telement/gifs/mp4Samples.test.ts), [gifFrameRecords.test.ts](../apps/web/src/telement/media/gifFrameRecords.test.ts), [mediaHelper.test.ts](../apps/desktop/src/telement/mediaHelper.test.ts), [decodeMp4Frames.test.browser.ts](../apps/web/src/telement/gifs/decodeMp4Frames.test.browser.ts) with the fixture [telegram-gif.mp4](../apps/web/test/unit-tests/gifs/telegram-gif.mp4), and the Rust tests in frames.rs.

**On phones:** The size, frame rate and pixel limits and the encoder settings are the same, so a GIF comes out alike on every device.

**Priority:** P2, with TL-TGM-001. The frames IPC and raw frames file are Desktop-only.

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TGM-005 Sticker zip import from @stickerszipbot

**What:** In every build, the user can import a Telegram sticker set from the zip that @stickerszipbot sends them, review it in the pack editor and save it as their own pack.

**Behavior:**

- The only entry is the Settings › Stickers row "Import a zip from @stickerszipbot" (accent label, download icon), over "Send a sticker to @stickerszipbot in Telegram, then import the zip it sends you.", whose bot name links to https://t.me/stickerszipbot. The whole row but the link picks a file (`.zip`, `application/zip`).
- The bot, Telement's own, sends Telegram's original files, named by a counter and stored with their sizes and CRC-32 in the local headers (no data descriptors), plus `manifest.json`. It leaves out stickers over Telegram's size limits, so a zip can hold fewer stickers than the set, and never converts media: Telement does.
- The whole zip is checked before anything is extracted:
    - the file at most 64 MiB; at most 256 entries; each entry at most 1 MiB both compressed and extracted; all entries together at most 64 MiB extracted;
    - only the bot's names: `manifest.json`, a three-digit counter with `.webp`, `.tgs` or `.webm`, and `icon` with one of those; each name once, so folders, `../` paths and repeats refuse the zip;
    - only stored or deflated entries, and a stored entry's two sizes must agree.
- Files the manifest doesn't name are never extracted.
- The manifest must be a UTF-8 JSON object with `format` "telegram-stickers-zip", `version` 1 (checked before anything else a later version may change), `source` "telegram", a `name` matching `^[A-Za-z][A-Za-z0-9_]{0,63}$`, a string `title` and a `stickers` array of at most 256. Unknown fields are ignored.
- A sticker is read when its `file` is a counter name whose extension matches its `kind` (`still` .webp, `animated` .tgs, `video` .webm), it has an `emoji` array and positive whole `width` and `height`, the zip has the file, and no other sticker names it. Once extracted, its size must match and its first bytes must be its kind's (WebP `RIFF`…`WEBP`, TGS gzip `1F 8B`, WebM EBML `1A 45 DF A3`). Other stickers are left out and counted. Emoji are stored as TL-DAT-006 says.
- The icon is the entry the manifest's `icon` names, only when that is `icon.webp`, `icon.tgs` or `icon.webm`, checked the same way. An icon that fails is dropped without a word; without one, the pack shows its first sticker.
- In the title, control characters and direction overrides (U+202A to U+202E, U+2066 to U+2069) become spaces, runs of white space become one space, the ends are trimmed, and it is cut to 64 code points; an empty title becomes the set's short name.
- A zip that can't be imported is refused in a toast, and nothing is imported:
    - "This file isn't a zip, or it's damaged."
    - "This zip isn't a sticker set from @stickerszipbot." (no manifest, another format or another source)
    - "This sticker zip is damaged and can't be imported." (a manifest that isn't valid, an odd or repeated entry, an unknown compression)
    - "This zip needs a newer version of Telement." (another version)
    - "This zip is too large to be a sticker set."
    - "None of this set's stickers can be read."
    - "Couldn't import the stickers" (anything else)
- A set imported before first asks "Update <name>?" (TL-TGM-006).
- Review: the pack editor (TL-STK-011) opens at once on the set, titled "Import a pack", with the set's title as the name, its icon and its stickers with their emoji, and without Delete pack. Each tile shows its own upload ring, three uploading at a time. When stickers were left out, the first pack notes "N stickers couldn't be read and were left out." A sticker whose conversion or upload fails shows as a failed tile, which Done leaves out; stickers without emoji keep Done disabled. Done saves the pack in the user's pack room (TL-STK-004), enabled, with the toast "<name> has been added to your stickers." (the name as saved).
- Files: still stickers are kept or re-encoded as WebP, animated TGS ones converted to WebM, video ones checked (TL-STK-012 to TL-STK-014). Imports never scale a sticker up, so a custom emoji set's 100px images stay 100px; chats still show them in the 208px box.
- Mask sets come in as regular stickers, and custom emoji sets as a sticker pack.
- Splitting: a set over 120 stickers, or over 60,000 bytes of pack content as estimated before any upload (32-character media IDs, seven-digit sizes), is split in order into "Title (1)", "Title (2)" and so on. The first part has the icon and the note; each part opens in its own editor once the one before is saved, and closing one without saving stops the import there.

**Data and interop:** The manifest, as the parser reads it (format spec `FORMAT.md` in the bot's repository, https://git.hloth.dev/telement/telegram-stickers-zip):

```json
{
    "format": "telegram-stickers-zip",
    "version": 1,
    "source": "telegram",
    "name": "TrailDays",
    "title": "Trail days",
    "icon": "icon.webp",
    "stickers": [
        { "file": "001.webp", "kind": "still", "emoji": ["🥾"], "width": 512, "height": 512 },
        { "file": "002.tgs", "kind": "animated", "emoji": ["⛰️", "🏕️"], "width": 512, "height": 512 },
        { "file": "003.webm", "kind": "video", "emoji": ["🔥"], "width": 512, "height": 288 }
    ]
}
```

The saved pack is an ordinary image pack other clients read (TL-DAT-001); its provenance field is TL-DAT-003. Strings `telement|stickers|import_*`.

**Settings:** None.

**Desktop reference:**

- Code: [importStickerZip.tsx](../apps/web/src/telement/stickers/importStickerZip.tsx), [parseStickerZip.ts](../apps/web/src/telement/stickers/parseStickerZip.ts), [importStickerPack.ts](../apps/web/src/telement/stickers/importStickerPack.ts) (`planStickerPackImport`), [openPackEditor.ts](../apps/web/src/telement/stickers/openPackEditor.ts), [StickerPackEditorViewModel.ts](../apps/web/src/viewmodels/telement/stickers/StickerPackEditorViewModel.ts), [StickerPackListView.tsx](../packages/shared-components/src/telement/stickers/StickerPackListView/StickerPackListView.tsx).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Telegram import").
- Tests: [parseStickerZip.test.ts](../apps/web/src/telement/stickers/parseStickerZip.test.ts), [importStickerZip.test.ts](../apps/web/src/telement/stickers/importStickerZip.test.ts), [importStickerPack.test.ts](../apps/web/src/telement/stickers/importStickerPack.test.ts), [importStickerPack.test.browser.ts](../apps/web/src/telement/stickers/importStickerPack.test.browser.ts) with the fixture [Telement_fixture.zip](../apps/web/test/unit-tests/stickers/Telement_fixture.zip), made by the bot's own code, and [stickers.spec.ts](../apps/web/playwright/e2e/stickers/stickers.spec.ts).

**On phones:** The zip arrives in the Telegram app on the same phone, so Telement also takes it from the system's share and open actions. The bot's link opens the Telegram app.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TGM-006 Imported pack provenance and re-import Update

**What:** Every pack made from a Telegram set records the set and the import that made it, so importing the set again can update the old packs in place instead of adding duplicates.

**Behavior:**

- Both the zip import and the account import (TL-TGM-008) write the record, `dev.hloth.telement.imported_from` in the pack's `pack` part (TL-DAT-003).
- Earlier imports of a set are found among the user's own packs (those in image pack rooms they created and are in, TL-STK-004) whose record names "telegram" and the same short name, both lowercased. They are grouped by import ID, each pack without an ID a group of its own, parts in order (by part number, else by name, numerically). The latest import is the group with the newest `origin_server_ts` of its packs' state events, so an edit in the editor counts as a write.
- The account checklist marks a set "Imported" when any such pack exists, whichever route made it; the account import never updates a set.
- Importing a set's zip again asks "Update <name>?": the pack's own name when the latest import is one pack, else the set's title. The text: "You imported this pack from Telegram before. Update replaces its stickers with the N in this zip. Stickers you already sent stay in their chats." (N is the zip's readable stickers; "with the one in this zip" for one). When the set now fills fewer packs, it adds "<names> is no longer part of the set and will be deleted." ("are" for several), such as "Trail days (2) is no longer part of the set and will be deleted." Buttons: Cancel, Import as new, Update. Cancel and the × import nothing.
- Import as new: a new import with a new ID, its packs beside the old ones.
- Update writes over the latest import:
    - part n replaces that import's pack n in place: its name, icon and stickers become the part's as saved from the editor (none of the old stickers are kept), in the same room and state key, at the same place in the list, the other fields of its `pack` part kept, and enabled again if it was disabled, with the toast "<name> has been updated.";
    - parts past the old ones are created as new packs with the same import ID;
    - each part is still reviewed in the editor (TL-TGM-005).
- Once every part is saved, Update deletes the import's packs past the new parts. Each is read again right before and deleted only while it is still one of the user's own packs and still carries that import's ID, so a pack changed meanwhile on another device is kept. Deleting writes empty content under both event types and disables the pack. A failure shows "Couldn't remove the pack". Closing any part without saving stops there: the parts after it aren't offered, and nothing is deleted.
- A pack recorded without an import ID is an import of its own: Update writes over it, giving it an ID, and never deletes it.
- Uploads of imported stickers, from a zip or the account, are retried once after 2 seconds, or after the wait a rate-limiting server asks for, at most 30 seconds. A file that can't become a sticker isn't retried, and cancelling stops the wait.

**Data and interop:** The `pack` part of the second pack of an import:

```json
{
    "display_name": "Trail days (2)",
    "usage": ["sticker"],
    "dev.hloth.telement.imported_from": {
        "source": "telegram",
        "name": "TrailDays",
        "import": "q3Yb0dXnKkWl8f2mV9tH1A",
        "part": 2,
        "parts": 2
    }
}
```

Other clients ignore the field. If one drops it, the next import of the set adds a new pack. Pack state isn't encrypted: the homeserver sees which Telegram sets the user imported. Strings `telement|stickers|import_again_*`.

**Settings:** None.

**Desktop reference:**

- Code: [importStickerPack.ts](../apps/web/src/telement/stickers/importStickerPack.ts), [importStickerZip.tsx](../apps/web/src/telement/stickers/importStickerZip.tsx) (`askToImportAgain`), [ImagePackWriter.ts](../apps/web/src/telement/stickers/ImagePackWriter.ts) (`replacePack`, `deletePack`), [saveImportedSet.ts](../apps/web/src/telement/stickers/saveImportedSet.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Data formats", "Telegram import").
- Tests: [importStickerZip.test.ts](../apps/web/src/telement/stickers/importStickerZip.test.ts), [importStickerPack.test.ts](../apps/web/src/telement/stickers/importStickerPack.test.ts), [ImagePackWriter.test.ts](../apps/web/src/telement/stickers/ImagePackWriter.test.ts).

**Priority:** P1 (keeping the record on every pack write); the Update question is P2, with TL-TGM-005.

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TGM-007 Bridged Telegram stickers

**What:** Stickers that the mautrix Telegram bridge brings into Matrix keep their emoji and a link to their pack in Telegram, and Telegram round videos it bridges stay ordinary videos. Element ignores the bridge's fields.

**Behavior:**

- Without Telement's own list, a sticker's emoji come from the bridge's `info["fi.mau.bridged_sticker"].emoji` or maunium's `net.maunium.telegram.sticker.emoticons`, qualified and matched as TL-DAT-006 says (👁 becomes 👁️; a pictograph with the text selector U+FE0E isn't an emoji). So a bridged sticker shows "🐸 Sticker" in the chat list, its emoji in the pack preview, and matches emoji suggestions (TL-LST-006, TL-CMP-014).
- A sticker's pack is found as TL-DAT-007 says; when none is found, the fallback is the bridge's link, `info["fi.mau.bridged_sticker"].pack_url`, only when it parses as a URL whose scheme is `https` or `http`. A sticker naming a pack in a room the user isn't in shows that reason instead and never reaches the link.
- With a link, the sticker's preview (TL-STK-008) shows the title "Sticker", the sticker alone with its first emoji, "This sticker comes from a pack outside Matrix.", "Open the pack" as an accent text link that opens the link in the browser without a referrer, and Add to favorites or Remove from favorites. Without one, it says the pack isn't shared (naming the sender when someone else sent it) or is in a room the user isn't in.
- Round videos: mautrix-telegram's `info["fi.mau.telegram.round_message"]: true` is ignored. A video is a circle only with MSC4546's flag (TL-DAT-009).

**Data and interop:** A bridged sticker:

```json
{
    "type": "m.sticker",
    "content": {
        "body": "🐸",
        "url": "mxc://example.org/frog",
        "info": {
            "w": 256,
            "h": 256,
            "mimetype": "image/webp",
            "fi.mau.bridged_sticker": {
                "network": "telegram",
                "id": "5368324170671202286",
                "emoji": "🐸",
                "pack_url": "https://t.me/addstickers/frogs"
            }
        }
    }
}
```

Telement only reads the bridge's fields. Strings `telement|stickers|open_pack_elsewhere`, `telement|stickers|pack_elsewhere`.

**Settings:** None.

**Desktop reference:**

- Code: [ImagePackStore.ts](../apps/web/src/telement/stickers/ImagePackStore.ts) (`readPackLink`), [stickerEmoji.ts](../apps/web/src/telement/stickers/stickerEmoji.ts), [StickerPackSheetViewModel.ts](../apps/web/src/viewmodels/telement/stickers/StickerPackSheetViewModel.ts), [StickerPackSheetView.tsx](../packages/shared-components/src/telement/stickers/StickerPackSheetView/StickerPackSheetView.tsx), [isVideoNote.ts](../apps/web/src/telement/video-notes/isVideoNote.ts).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) ("Reading packs", "The pack preview"), [Video messages](../TELEMENT.md#video-messages-round-video-notes).
- Tests: [ImagePackStore.test.ts](../apps/web/src/telement/stickers/ImagePackStore.test.ts), [stickerEmoji.test.ts](../apps/web/src/telement/stickers/stickerEmoji.test.ts), [isVideoNote.test.ts](../apps/web/src/telement/video-notes/isVideoNote.test.ts); stories [StickerPackSheetView.stories.tsx](../packages/shared-components/src/telement/stickers/StickerPackSheetView/StickerPackSheetView.stories.tsx) (`PackElsewhere`).

**On phones:** "Open the pack" goes through the system rather than an in-app browser, so the Telegram app, when installed, opens on the pack.

**Priority:** P1 (the emoji and the round-video rule); Open the pack is P2.

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TGM-008 Account import: choosing and importing

**What:** Once signed in, the dialog lists the account's saved GIFs, favorite stickers and sticker sets as a checklist, imports what the user ticks, signs out and says how it went.

**Behavior:**

- The lead: "Signed in as +49 151 •••• 4417. Choose what to import." The number is masked: the calling code, the first three digits after it when the rest has 8 digits or more, "••••" and the last four. It is the account's number as Telegram gives it, else the number typed; without either, "Choose what to import."
- The items, in this order:
    - "Saved GIFs", "N GIFs", when the account has any; its thumbnail is the first GIF's preview, cropped to fill the 40px box with rounded corners, with a "GIF" badge at its bottom left;
    - "Favorite stickers", "N stickers", when it has any; its thumbnail is the newest favorite's preview;
    - each installed sticker set, in Telegram's order: its title (else its short name), "N stickers" (the stickers listed once known, else Telegram's count), with " · Animated" or " · Video" for a set all TGS or all WebM; its thumbnail is its cover, fitted into the 40px box.
- Previews fill in as they come (TL-TGM-003); a missing one leaves the box empty.
- Rows are at least 56px; the whole row toggles its item, and each checkbox is named by the item's title. The list, named "What to import", scrolls past 360px.
- Imported before: the saved GIFs, when every one of the newest 400 has its `telegram:` source already among the user's GIFs; the favorites, when every one's `telegram:` origin is already among the user's favorites; a set, when any of the user's packs records it (TL-TGM-006).
- An item imported before has no checkbox, can't be ticked and says "Imported" at its end; every other item starts ticked. "Select all" shows when two or more items can be ticked, and turns into "Deselect all" once all are.
- The footer: Cancel and "Import N" for N ticked items, disabled with nothing ticked, and disabled with a spinner until every set's stickers are listed. An account with nothing to import says "Your Telegram account has no stickers or saved GIFs." with Close only. When everything was imported before, "Import 0" stays disabled.
- Importing:
    - Downloading: the saved GIFs not imported before, every sticker of the ticked sets, and the favorites that need a file of their own (TL-TGM-009), all at once. "Downloading from Telegram… X of Y" over a 4px bar that follows the bytes.
    - Importing: "Importing… X of Y", counting GIFs, the sets' stickers and favorites uploaded on their own, the bar following the count.
    - Saved GIFs first (TL-TGM-004).
    - Then each ticked set, saved at once as new packs, without the pack editor: title cleaned, named and split as a zip's set is (TL-TGM-005), its stickers made ready as the editor does and never scaled up, three uploading at a time, each retried once (TL-TGM-006), into the user's pack room, enabled, with a new import ID and no icon.
        - A sticker that isn't WebP, TGS or WebM by Telegram's mimetype, whose file doesn't start as that type does, that wasn't downloaded or that fails to convert or upload is left out without a word; a pack none of whose stickers uploaded isn't written.
        - The set counts as imported only when every one of its packs was written; otherwise it counts as failed, even when some of its packs were saved.
    - Favorite stickers last (TL-TGM-009).
    - Then it signs out and shows the summary.
- The summary, one line each, only those that apply: "N GIFs added to your GIFs.", "N stickers added to your favorites.", "N sticker sets imported.", "N GIFs didn't fit: Telement keeps 400.", "N favorite stickers didn't fit: Telement keeps 20.", "N items couldn't be imported." (failed GIFs, failed favorites and sets that couldn't be read or saved), else "Nothing new to import."; and always "Telement signed out of Telegram." Done closes the dialog.
- Failures:
    - a download that stops with an error (a flood wait too long to sit out, which says how long to wait, or the session revoked meanwhile, which says "Something went wrong with Telegram. Try again.") goes back to the checklist with its error line, the ticks kept, so Import can be pressed again;
    - a single file that fails to download is only left out;
    - the helper stopping during sign-in, the listing or the download shows the error alone with Close; once the download is done the import no longer needs the helper;
    - anything that throws while importing, such as a failed write of the user's GIFs, signs out and shows "Something went wrong with Telegram. Try again." with Close.
- Cancel closes the dialog. Closing stops the import before the next set or the favorites, and a set still being read isn't saved; what was saved stays, and GIFs already made are still added.

**Data and interop:** What the import writes, none of it end-to-end encrypted: saved GIF entries with `source` (TL-TGM-004) and favorites with `origin` (TL-TGM-009) in Telement's own account data, and packs with `dev.hloth.telement.imported_from` (TL-TGM-006). Strings `telement|telegram_import|*`.

**Settings:** None.

**Desktop reference:**

- Code: [TelegramImport.ts](../apps/web/src/telement/telegram-import/TelegramImport.ts) (`importChosen`), [TelegramImportViewModel.ts](../apps/web/src/viewmodels/telement/telegram-import/TelegramImportViewModel.ts), [TelegramImportView.tsx](../packages/shared-components/src/telement/telegram-import/TelegramImportView/TelegramImportView.tsx), [telegramStickerSet.ts](../apps/web/src/telement/telegram-import/telegramStickerSet.ts), [saveImportedSet.ts](../apps/web/src/telement/stickers/saveImportedSet.ts).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs) ("Importing from a Telegram account").
- Tests: [TelegramImport.test.ts](../apps/web/src/telement/telegram-import/TelegramImport.test.ts), [TelegramImportViewModel.test.ts](../apps/web/src/viewmodels/telement/telegram-import/TelegramImportViewModel.test.ts), [TelegramImportView.test.tsx](../packages/shared-components/src/telement/telegram-import/TelegramImportView/TelegramImportView.test.tsx), [telegramStickerSet.test.ts](../apps/web/src/telement/telegram-import/telegramStickerSet.test.ts), [saveImportedSet.test.ts](../apps/web/src/telement/stickers/saveImportedSet.test.ts); stories [TelegramImportView.stories.tsx](../packages/shared-components/src/telement/telegram-import/TelegramImportView/TelegramImportView.stories.tsx).

**On phones:** Imports can take minutes, so the screen stays awake while one runs (TL-TGM-002 covers the background).

**Priority:** P2, with TL-TGM-001.

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TGM-009 Favorite stickers from Telegram

**What:** The account import brings over the user's favorite Telegram stickers, reusing the stickers of imported sets, without pushing out the user's own favorites.

**Behavior:**

- New favorites are those whose `telegram:` origin isn't already among the user's favorites. For each, newest first, before anything is downloaded:
    - of a set ticked now: it becomes a favorite of the sticker that set's pack gets (when that sticker isn't saved, the favorite counts as failed);
    - else of an installed set imported before: found by its position in the set, in the packs of the set's latest import (TL-TGM-006), only while those packs' stickers, all parts in order, have exactly the set's emoji lists in the same order. Compare the lists as stored (TL-DAT-006), or a set imported on another device won't match;
    - else, or when the packs changed: downloaded and uploaded as a sticker of its own, made ready as the editor does (TL-STK-012 to TL-STK-014) and never scaled up, with its emoji and no pack.
- They come last in the import and keep Telegram's order.
- Each entry keeps its origin, `telegram:` and the document's ID, so a later import skips it. An entry of a pack keeps its pack as `source`; an entry on its own has none, and its body is its first emoji (empty without emoji).
- One write, from the list read right before it, adds them after the user's own favorites, which keep their places. What doesn't fit in the 20 favorites is left out and reported (TL-TGM-008). A favorite whose image is already one of the user's favorites only gets the origin.
- A favorite that can't be read or uploaded is counted as failed; when the write fails, all of them are.

**Data and interop:** Favorites in `dev.hloth.telement.favorite_stickers` (TL-STK-007): the user's own first, then one from an imported set, then one on its own:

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
            "url": "mxc://example.org/boot",
            "body": "🥾",
            "info": { "w": 256, "h": 256, "mimetype": "image/webp", "dev.hloth.telement.emoji": ["🥾"] },
            "source": { "room_id": "!packs:example.org", "state_key": "trail-days-q8n3vb", "shortcode": "hiking_boot" },
            "origin": "telegram:5368324170671202001"
        },
        {
            "url": "mxc://example.org/fire",
            "body": "🔥",
            "info": { "w": 256, "h": 256, "mimetype": "image/webp", "dev.hloth.telement.emoji": ["🔥"] },
            "origin": "telegram:5368324170671202287"
        }
    ]
}
```

`origin` is never sent in an `m.sticker`, and a favorite added from a sticker in a chat never takes one from the event's content: only an import says where a favorite is from.

**Settings:** None.

**Desktop reference:**

- Code: [telegramFavorites.ts](../apps/web/src/telement/telegram-import/telegramFavorites.ts), [stickerCollections.ts](../apps/web/src/telement/stickers/stickerCollections.ts) (`importFavoriteStickers`, `stickerEntryFromContent`), [saveImportedSet.ts](../apps/web/src/telement/stickers/saveImportedSet.ts).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs) ("Favorite stickers").
- Tests: [telegramFavorites.test.ts](../apps/web/src/telement/telegram-import/telegramFavorites.test.ts), [TelegramImport.test.ts](../apps/web/src/telement/telegram-import/TelegramImport.test.ts), [stickerCollections.test.ts](../apps/web/src/telement/stickers/stickerCollections.test.ts), [saveImportedSet.test.ts](../apps/web/src/telement/stickers/saveImportedSet.test.ts).

**Priority:** P2, with TL-TGM-001. Keeping `origin` when rewriting the favorites is part of TL-STK-007 (P0).

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-TGM-010 Privacy of Telegram credentials and the session

**What:** The rules that keep the import from exposing the user's Telegram account, and how the app's own Telegram API credentials are handled.

**Behavior:**

- Scope: the session reads only saved GIFs, favorite stickers, installed sticker sets and the list of custom emoji sets (TL-TGM-002 lists every call). It reads no chats, contacts or messages, and handles no update but the QR login's.
- The session's keys and the login are never written to disk; a client library that keeps a database must have it deleted at every logout. Downloads go to a temp folder of the session's own, each file deleted as it is used and the folder when the session ends.
- It always logs out (`auth.logOut`): when the import is done or fails while importing, when the dialog closes in any way, and when Desktop quits or crashes (TL-TGM-002). The summary always ends "Telement signed out of Telegram."
- Telegram shows the user a new login from "Telement Desktop", which ends with the import.
- Phone numbers, codes, passwords, QR tokens and file contents are never logged. The password is checked with Telegram's SRP exchange, so it never goes to Telegram as text.
- What reaches the web app from the session: the events without file paths; the account's phone number (digits only), which the dialog shows masked; the QR token inside the code's URL; and for an unknown error Telegram's error name, which the dialog doesn't show.
- What the web app may send: only `phone` (a string of 1 to 32 characters), `code` (1 to 16), `password` (1 to 1024), `qr`, `library`, `cancel`, `thumbs` and `download` (IDs, each matching `^-?\d{1,20}$`), checked field by field and passed on with those fields only. `start` and `logout` are Desktop's own, so the web app never handles the API credentials or the folder. Desktop ignores files reported outside the session's folder. A refused command gets `false`, which ends the import on its error screen (the empty-field gap in TL-TGM-001).
- The app's credentials: Telement's own API ID and hash from my.telegram.org, never in git. A build takes them from `telegram_api_id` and `telegram_api_hash` in the untracked `apps/desktop/telement/release/config.local.json`, or from `TELEMENT_TELEGRAM_API_ID` and `TELEMENT_TELEGRAM_API_HASH`, which count only together and win over the file (TL-FND-011). They are packed into the app's `config.json`, which anyone with the app can read. A user's own `config.json` can set them too (TL-NTF-011).
- The ID must be a positive safe integer (a string that converts to one counts) and the hash 32 hexadecimal characters, either case; anything else counts as none, which hides the Settings row. The build says whether it has them, without printing them.
- On Matrix: the imported GIFs and stickers are unencrypted uploads, and the user's GIFs, favorites and pack state aren't end-to-end encrypted, so the homeserver can see Telegram document IDs in `source` and `origin` and the short names of the sets imported.
- Known gap: when the logout can't reach Telegram, as without a network or in its 10 seconds, or the process that holds the session (on Desktop, the helper) crashed or was killed, the login stays in the user's Telegram Devices list until they end it there. The key is gone with the memory, so nobody can use it, and the summary still says Telement signed out.

**Data and interop:** The config keys, environment variables and command limits above.

**Settings:** None for the user. Build configuration as above.

**Desktop reference:**

- Code: [telegramCredentials.ts](../apps/desktop/src/telement/telegramCredentials.ts), [telegramSession.ts](../apps/desktop/src/telement/telegramSession.ts), [webapp.ts](../apps/desktop/telement/webapp.ts) (`buildConfig`), [mod.rs](../apps/desktop/native/telement-media/src/telegram/mod.rs), [grammers_api.rs](../apps/desktop/native/telement-media/src/telegram/grammers_api.rs), [TelegramImportViewModel.ts](../apps/web/src/viewmodels/telement/telegram-import/TelegramImportViewModel.ts) (`maskPhone`).
- TELEMENT.md: [GIFs](../TELEMENT.md#gifs) ("Importing from a Telegram account").
- Tests: [telegramSession.test.ts](../apps/desktop/src/telement/telegramSession.test.ts), [telegramCredentials.test.ts](../apps/desktop/src/telement/telegramCredentials.test.ts), [webapp.test.ts](../apps/desktop/src/telement/webapp.test.ts), [TelegramImport.test.ts](../apps/web/src/telement/telegram-import/TelegramImport.test.ts), [TelegramImportViewModel.test.ts](../apps/web/src/viewmodels/telement/telegram-import/TelegramImportViewModel.test.ts).

**On phones:**

- Logging out also covers swiping the screen away, the back gesture and the app leaving for good; a killed app leaves the login listed, as the known gap says.
- The code and password fields never offer to save what is typed as Telement's password.
- Whether one Telement API ID may serve all three platforms is unconfirmed.

**Priority:** P1 wherever TL-TGM-001 ships: a port must not ship the import without these rules.

**Parity:** Desktop ✓ · Android ☐ · iOS ☐
