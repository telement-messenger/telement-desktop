# Media

How Telement shows, opens, saves and sends media, and plays voice and video messages. The main reference is Telegram for macOS: its media viewer, download ring, player pane under the chat header and round video messages. Two things follow Telegram's mobile apps instead: dragging left to cancel a recording, and a round video message that grows while it plays with sound (Telegram for iOS).

Related entries: animated flags (TL-DAT-008), the round video message format, MSC4546 (TL-DAT-009), the voice message format (TL-DAT-010), the record button, its gestures and voice messages (TL-CMP-010, TL-CMP-011, TL-CMP-013), the upload dialog's Compress images (TL-CMP-015), the media helper and the Desktop bridge (TL-NTF-009, TL-NTF-010), the focus ring (TL-FND-047), reduced motion (TL-FND-053), media bubbles and the time badge (TL-TML-011), the message menu (TL-TML-019), chat wallpapers (TL-TML-031, TL-TML-032, TL-SET-015), sending and saving GIFs (TL-STK-019, TL-STK-020).

### TL-MED-001 Regular videos never play inline

**What:** A video message shows in the chat as a still poster with a play button and its length. Clicking it opens the video viewer (TL-MED-002); only round video messages play in the chat.

**Behavior:**

- Poster: the video's thumbnail, its blurhash while that loads, or with neither a dark `#1c1c1e` box in every theme.
- Size: `info.w` × `info.h`, scaled by Element's image size setting; without a size, 1920px wide and shaped like the thumbnail (`thumbnail_info.w` / `h`), or 16:9. The box is reserved before anything loads. Corners are 12px in bubbles, 8px in the modern and IRC layouts.
- Play button: a 48px disc in the media overlay color (TL-MED-008) with a 28px white solid play glyph, 3px right of center. The whole poster is one button.
- Length: `info.duration` as `0:05`, `12:34` or `1:02:03`, whole seconds rounded down, tabular digits, in the media badge at the top start corner. No badge when the duration is missing, 0 or not a number.
- The poster is named `Play video: %(name)s` with the message's `body`, and its length is its description for screen readers. Focus returns to it when the viewer closes; its focus ring is drawn inside it, over the picture (TL-FND-047).
- Hidden media shows the placeholder `Show video` with an eye (TL-MED-009). A thumbnail that can't be loaded leaves the blurhash or the dark box, and the video still opens.
- A video quoted in a reply shows the same poster, but a click jumps to the quoted message. Round video messages have their own quote (TL-MED-019).
- In a chat exported to HTML the poster links to the saved file.
- Differs from upstream: Element plays an `m.video` inline with controls, and autoplays it when `autoplayVideo` is on.

**Data and interop:** Reads upstream `m.video` content: `info.w`, `info.h`, `info.duration` (ms), `info.thumbnail_url` or `info.thumbnail_file`, `info.thumbnail_info` and `info["xyz.amorgan.blurhash"]`. Sending is unchanged from Element, which makes a JPEG thumbnail from the first frame. Element's check stays: a picture or video shows as a file tile when its file name (`filename`, else `body`) has no picture or video extension, when its `info.mimetype` is of the other kind than the extension, or when its `info.thumbnail_info.mimetype` isn't `image/*` (round video messages skip the name check, TL-DAT-009).

**Settings:** `Images.size` (upstream, account) sizes the poster. `autoplayVideo` only affects round video messages (TL-MED-018).

**Desktop reference:**

- Code: [VideoBodyViewModel.ts](../apps/web/src/viewmodels/message-body/VideoBodyViewModel.ts), [VideoBodyView.tsx](../packages/shared-components/src/room/timeline/event-tile/body/MVideoBodyView/VideoBodyView.tsx), [MBodyFactory.tsx](../apps/web/src/components/views/messages/MBodyFactory.tsx).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Videos.
- Tests: `VideoBodyView.test.tsx`, `VideoBodyViewModel.test.ts`, `formatVideoTime.test.ts`.

**On phones:** A tap opens the viewer and a long press the message menu. There is no muted autoplay of videos in the chat and no setting for it.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-002 Full-window video viewer

**What:** A video opens in a dark full-window viewer with the sender, Save as…, Forward, the message menu and Close at the top, and a floating control bar with seeking, volume, speed and full screen.

**Behavior:**

- Look: the dark theme (dark high contrast when the app uses a high contrast theme) whatever the app's theme, over a black backdrop (95% opacity in light themes, 85% in dark ones). A modal dialog named `Video view`.
- Top bar: at least 68px tall, 16px side padding, no fill. The sender header (TL-MED-003) at the start; at the end, 12px apart, 36px buttons with 24px icons in the primary icon color and tooltips below them: Save as… (absent when saving isn't allowed, disabled while saving), Forward (when the message can be forwarded), Options `…` (the message menu, 28px glyph) and Close.
- Video: plays at once, centered inside 16px side padding and a 24px bottom inset. A click on it plays or pauses, a double-click toggles full screen, and a click on the empty stage closes the viewer.
- Control bar: a pill floating centered 24px above the bottom, as wide as the window less 32px and at most 640px, 4px padding, dark subtle gray at 90% opacity. In order: Play/Pause, the current time, the seek bar, the length, Mute/Unmute, the volume slider, the speed button and Full screen/Exit full screen (where possible). The icon buttons are the top bar's.
    - Times: 13px medium, tabular digits, at least 4 characters wide, `0:05` or `1:02:03`.
    - Sliders: a 4px track filled up to the value in the primary icon color over alpha gray 600, with a 12px round thumb, which takes the focus ring, mirrored in right-to-left layouts. In forced colors the track is outlined and the thumb takes the highlight color. The seek bar is at least 96px and takes the free width; it is disabled (50% opacity) while the length is unknown, and its value reads `%(currentTime)s of %(duration)s`. The volume slider is 80px, 0 to 1 in steps of 0.05; volume 0 mutes, and unmuting at volume 0 sets it to 1.
    - Speed: a button showing `1x` (13px semibold, at least 48px wide), named `Playback speed: 1x`. Its menu, 8px above the bar, lined up with the button's end and at least 120px wide, has rows 0.5x, 1x, 1.25x, 1.5x and 2x, the current one with a check at its end. That row takes the focus, Up and Down move through the rows, and choosing one closes the menu. Each video starts at 1x; the choice isn't kept.
    - Under 560px the seek bar takes a row of its own above the buttons, Play at the start and the rest at the end; under 320px the volume slider hides.
- Hiding: after 3 idle seconds of playing, both bars fade out over 0.2s (no fade with reduced motion) and the mouse pointer hides. They stay while a menu is open, while the mouse is over a bar's controls, while a control has keyboard focus, and while the video is paused, ended, buffering or failed. Any pointer move, touch or key shows them again; a touch or pen press while they are hidden only shows them. Hidden bars still reach screen readers.
- Loading: the message's thumbnail as the poster. While an encrypted video downloads and decrypts, the large download ring (TL-MED-007) is over it, whose × cancels the download and closes the viewer. When playing has waited for data for 0.5s, a 32px spinner shows on a 56px disc in the media overlay color.
- Errors: `Error downloading video` for an encrypted file that can't be downloaded, `Error decrypting video` for one that can't be decrypted; `This video can't be played here. Save it to watch it in another app.` for one the platform can't play or stream. None shows the control bar; Save as… stays.
- Length: the player's own duration, else `info.duration` (as for WebM recorded in a browser), else 0.
- Keyboard: focus starts on Play. Space plays or pauses (except in the speed menu and on a button reached with the keyboard), Left and Right seek 5 seconds (not on the volume slider), M mutes, F toggles full screen, Ctrl+S or Cmd+S saves. Escape closes the speed menu, else leaves full screen, else closes the viewer. Key presses with Alt are ignored.
- Forward opens the Forward dialog over the viewer and pauses the video. Menus and dialogs also show over full screen, which closing the viewer leaves.
- When the video starts, voice messages, audio files and a round video message playing with sound pause.

**Data and interop:** None (local presentation only).

**Settings:** None.

**Desktop reference:**

- Code: [VideoLightboxView.tsx](../packages/shared-components/src/telement/media/VideoLightboxView/VideoLightboxView.tsx), [VideoLightboxViewModel.ts](../apps/web/src/viewmodels/telement/media/VideoLightboxViewModel.ts), [VideoLightboxDialog.tsx](../apps/web/src/telement/media/VideoLightboxDialog.tsx).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Videos.
- Tests: `VideoLightboxView.test.tsx`, `VideoLightboxViewModel.test.ts`, `VideoLightboxDialog.test.tsx`.

**On phones:**

- The viewer already fills the screen: the Full screen button turns the video to landscape or is dropped.
- As is usual on phones, a tap may show or hide the bars, with play and pause only on the bar's button, and a swipe down may close the viewer.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-003 Picture viewer

**What:** Element's picture viewer, always dark, with an opaque top bar, Save as… in place of Download, and the sender header that the video and document viewers share.

**Behavior:**

- Kept from Element: zoom, rotation, dragging, moving to the previous and next picture of the room or thread, the file name in the bar's middle and the `…` message menu.
- Theme: as in TL-MED-002, over the black backdrop.
- Top bar: 68px, opaque dark canvas, 36px buttons with 24px icons (the `…` glyph 28px), filled with the subtle gray on hover and press, 16px from the end. Close has no disc of its own.
- Save as… replaces Download (TL-MED-006): hidden when a module forbids saving, disabled while saving; Ctrl+S or Cmd+S saves too.
- `Rotate left` and `Rotate right` in sentence case.
- Sender header, 16px from the bar's start:
    - a 32px avatar (the letter avatar without a photo, TL-FND-044), a button that opens the sender's profile, named `Profile picture`, with the Matrix ID as its tooltip. In the video and document viewers it is named `View profile`, closes the viewer, and is a plain picture when the room doesn't know the sender;
    - 12px after it, the sender's display name (or Matrix ID) in 15px semibold, one line with an ellipsis, over the send date in 13px secondary text, such as `Thu, Nov 12, 2026, 10:42 AM`;
    - the date links to the message's permalink (`matrix.to` unless the config sets another prefix), underlined on hover or focus; a plain click shows the message highlighted in its room and closes the viewer.

**Data and interop:** None (local presentation only).

**Settings:** `showTwelveHourTimestamps` (upstream) formats the date.

**Desktop reference:**

- Code: [ImageView.tsx](../apps/web/src/components/views/elements/ImageView.tsx), [ViewerSender.tsx](../packages/shared-components/src/telement/media/ViewerSender/ViewerSender.tsx), [lightboxMessage.ts](../apps/web/src/telement/media/lightboxMessage.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Saving files.
- Tests: `ImageView.test.tsx`, `ViewerSender.test.tsx`; Playwright `timeline/lightbox-navigation.spec.ts`.

**On phones:** Pinch or double-tap to zoom, swipe sideways between the room's pictures, swipe down to close.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-004 Full-window document viewer (PDF and Markdown)

**What:** PDF and Markdown files, and files a module previews, open in a full-window dark viewer shaped like the picture viewer. Element's document page in the right panel is gone.

**Behavior:**

- Opens from a file's `Open PDF` or `Open Markdown` action. PDF: mimetype `application/pdf`. Markdown: mimetype `text/markdown` or `text/x-markdown` (parameters ignored) or, when the mimetype is missing, `text/plain` or `application/octet-stream`, a file name (`filename`, else `body`) ending in `.md` or `.markdown`. A module opens a file without a message through `DocumentPreviewApi.getPreviewOpener`.
- Top bar: 68px, opaque dark canvas, fading in over 300ms (no fade with reduced motion), in three equal parts, 16px from the edges. In a narrow window the end keeps the room it needs, and the start and the middle share the rest:
    - start: the sender header (TL-MED-003), empty for a module's file;
    - middle: the file's name with its size, such as `report.pdf (1.2 MB)`, 13px, centered, at most two lines, breaking anywhere, which names the dialog. A module's file shows its name, or `Document`;
    - end, 12px apart: for a PDF, once laid out, the page field, Zoom out and Zoom in; Save as…; Options `…` (message files only, 28px glyph); Close.
- Page field: a 36px tall pill input, 4 characters wide plus 8px at each side, 13px medium, followed by `|` and the page count in secondary text. The group is named `Page %(page)s of %(total)s` and the input `Page number`. It follows the page at the top of the view. Enter, or leaving the field, goes to a typed whole number from 1 to the page count; anything else returns to the current page. Escape abandons the typed page without closing the viewer.
- PDF: files up to 256 MiB, with a `%PDF` header check, rendered in a sandbox (upstream). Opens fitted to the window, where Element restored the saved zoom, at the reader's last page and scroll position. The area around the pages is dark; the pages stay white.
- Markdown: a centered column up to 720px wide, 24px padding above and below and at least 16px at the sides, scrolling at the window's edge.
- Keyboard: focus starts on the viewer's first control. Escape closes it, also from inside the PDF; Ctrl+S or Cmd+S saves.
- A message redacted while its file is open, a file that can't be fetched and one no viewer can open show the viewer's error state.

**Data and interop:** Device setting `pdfViewerState` (upstream) in local storage: `{ [mxcUri]: { page, scale, left, top, updatedAt } }` for at most 100 PDFs, saved after 1s of quiet (at most every 5s). Telement ignores the saved `scale` when opening. Module API `DocumentPreviewApi` (alpha) in `packages/module-api`. Nothing on the wire.

**Settings:** None.

**Desktop reference:**

- Code: [DocumentLightboxView.tsx](../packages/shared-components/src/telement/media/DocumentLightboxView/DocumentLightboxView.tsx), [DocumentLightboxDialog.tsx](../apps/web/src/telement/media/DocumentLightboxDialog.tsx), [documentViewer.ts](../apps/web/src/utils/documentViewer.ts), [PdfViewer.tsx](../apps/web/src/components/views/right_panel/PdfViewer.tsx), [document-preview.ts](../packages/module-api/src/api/document-preview.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Documents.
- Tests: `DocumentLightboxView.test.tsx`, `DocumentLightboxViewModel.test.ts`, `DocumentLightboxDialog.test.tsx`, `PdfViewer.test.tsx`.

**On phones:** The page field opens a numeric keyboard. There is no module API.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-005 Viewers keep keyboard focus after a click

**What:** In the picture, video and document viewers, a click on plain text or on the video keeps keyboard focus in the viewer, so Escape and the viewer's other keys keep working.

**Behavior:**

- A click where no control is focuses the viewer rather than the page, and draws no focus ring around the whole window at the next key press. Controls inside keep their focus ring.
- Scroll areas outside the tab order, such as the timeline, also draw no ring after a click.

**Data and interop:** None (local presentation only).

**Settings:** None.

**Desktop reference:**

- Code: [VideoLightboxView.module.css](../packages/shared-components/src/telement/media/VideoLightboxView/VideoLightboxView.module.css), [\_ImageView.pcss](../apps/web/res/css/views/elements/_ImageView.pcss), [AutoHideScrollbar.module.css](../packages/shared-components/src/core/utils/Scrollbar/AutoHideScrollbar.module.css).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Focus after a click.
- Tests: `VideoLightbox.test.browser.tsx`, `DocumentLightbox.test.browser.ts`.

**On phones:** With a hardware keyboard, Escape should still close a viewer after a tap on its content.

**Priority:** Desktop-only

**Parity:** Desktop ✓ · Android n/a · iOS n/a

### TL-MED-006 Save as… for every file

**What:** Every message with a file can be saved with Save as…, which asks where to put the file where the platform allows it. Element's download buttons are gone.

**Behavior:**

- Where: the message menu's `Save as…` (download glyph) on any sent message with a file (`m.image`, `m.video`, `m.audio` including voice messages, `m.file`, `m.sticker`); file tiles in the timeline and in the Files card; the action bar that keyboard focus shows; and the viewers (button, Ctrl+S or Cmd+S).
- The action bar's action is named `Save as…`, then `Downloading` or `Decrypting` with a spinner, and is disabled meanwhile, as the viewers' buttons are.
- In Telement Desktop and Chromium the system's save dialog opens first with the suggested name, before the file is downloaded and decrypted. Cancelling does nothing, and neither does asking again while the dialog is open. If the dialog can't open, and in other browsers, the file downloads the usual way. A failed write discards the partial file.
- Name: the message's `filename`, else `body`, else `download`. A picture, video or sound whose name has no known extension (voice messages, stickers) gets one from `info.mimetype`: `audio/mpeg` → `mp3`, `audio/ogg` → `ogg`, `video/quicktime` → `mov`, else the type's first extension.
- Failure: an error dialog `Couldn't save the file`, `An error occurred while saving this file.` and the error's text.
- A module's `allowDownloadingMedia` hint can forbid saving a message's file: the menu item and the viewer buttons are hidden while the answer is pending, when it is no and when the check fails.
- An avatar opened in the picture viewer saves under the person's or room's name, else `Image`.
- Removed from upstream: the download buttons under media and Electron's own picture context menu.

**Data and interop:** None (local presentation only). Reads `filename` or `body`, `info.mimetype`, and `url` or `file`.

**Settings:** None.

**Desktop reference:**

- Code: [saveFileAs.ts](../apps/web/src/telement/media/saveFileAs.ts), [saveMediaAs.ts](../apps/web/src/telement/media/saveMediaAs.ts), [MessageContextMenu.tsx](../apps/web/src/components/views/context_menus/MessageContextMenu.tsx).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Saving files.
- Tests: `saveFileAs.test.ts`, `saveMediaAs.test.ts`; Playwright `right-panel/file-panel.spec.ts`.

**On phones:**

- The file is downloaded and decrypted first, with progress shown, then the system's file picker asks where to put it.
- Pictures and videos can also be saved to the photo library, and every file shared with the system's share sheet.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-007 Download progress ring

**What:** Telegram's ring shows how far a picture, voice message, audio file or encrypted video in the viewer (TL-MED-002) has downloaded, with an × that cancels the download and an arrow that starts it again.

**Behavior:**

- Ring: 2px, round-capped, filling clockwise from the top as bytes arrive (rounded down to the percent), easing 0.2s linear between updates. While the size is unknown it is a quarter arc turning once a second, or once every 4 seconds with reduced motion. A `progressbar` named `Downloading`, with the percent when known.
- Center: an × named `Cancel download` while downloading; after a cancel, a download arrow named `Download`.
- Large, over pictures: a 48px disc in the media overlay color (TL-MED-008) with a white ring 4px inside its edge and a 24px white glyph, centered over the picture's blurred preview or gray loading box. While it shows, clicking the picture doesn't open the viewer.
- Small, in players: a 32px disc in the play button's colors and place, with the ring 3px inside its edge and a 20px glyph. The player keeps its full size meanwhile: a voice message shows the waveform and duration its content carries, an audio file its player.
- Counting: the file's `Content-Length`, else `info.size` for a part that hasn't started. An encrypted picture counts its file and its encrypted thumbnail together; an unencrypted thumbnail isn't counted. If any part's size is unknown, the ring turns instead.
- Cancel stops every download of that file, in every view. Each ring stays with its arrow, and the file is fetched from the start when the arrow is pressed or the message shows again. No view shows an error.
- When a file downloads twice at once (the timeline and Save as…), the first download's progress shows.
- Focus ring: 2px, 1px outside the disc. In forced colors the disc takes the canvas color, with the ring, the glyph and a 1px border in the text color.

**Data and interop:** None (local presentation only). Uses `Content-Length`, `info.size` and `info.thumbnail_info.size`.

**Settings:** None. Media downloads whenever it shows; there are no auto-download settings.

**Desktop reference:**

- Code: [MediaDownloadProgressView.tsx](../packages/shared-components/src/telement/media/MediaDownloadProgressView/MediaDownloadProgressView.tsx), [mediaDownloads.ts](../apps/web/src/telement/media/mediaDownloads.ts), [getMediaDownloadParts.ts](../apps/web/src/telement/media/getMediaDownloadParts.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Media downloads.
- Tests: `MediaDownloadProgressView.test.tsx`, `MediaDownloadProgressViewModel.test.ts`, `mediaDownloads.test.ts`, `getMediaDownloadParts.test.ts`.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-008 Play buttons, file icons and media badges

**What:** Media controls take Telegram's colors: accent fills with white glyphs on the page and in other people's bubbles, white discs in the user's own bubbles, and fixed dark badges over pictures and videos.

**Behavior:**

- Color roles (the accent's steps are in TL-FND-022):
    - file icon: accent fill, white glyph;
    - play button: the same, with the accent's hovered and pressed steps;
    - played part of a voice waveform and of an audio seek bar, and the seek bar's thumb: the accent's icon color (`icon-accent-primary`);
    - in the user's own bubbles: the play button is a white disc with the bubble's blue as its glyph, 90% white when hovered and the bubble's secondary white when pressed; the file icon is a translucent white fill with a white glyph and the bubble's separator as its border; the played part is the bubble's secondary white.
- Play button of voice and audio players: a 32px circle with a 20px glyph. Disabled, it fades to 50%. In forced colors the glyph takes the button text color.
- Voice message player in the timeline: a 48px row, its play button 8px from the top, bottom and start (the 1px border counted). Only here do played waveform bars take the played color, as the composer's live recording marks every bar played.
- Audio seek bar: a gray track, filled from the right in right-to-left layouts.
- Media overlay, the same in every theme: `rgb(0 0 0 / 55%)` (hovered 65%, pressed 75%) with `#ffffff`. Used by the video poster's play disc, the download ring, the time badge over media (TL-TML-011) and the media badge.
- Media badge: a pill 8px inside the top start corner of a picture or video, 20px tall with 8px side padding, overlay fill, white 11px medium text, ignoring the pointer. It holds the `GIF` label (TL-MED-010) or a video's length (TL-MED-001).
- Differs from upstream: Element's play buttons are gray, and its GIF badge was a bordered square.

**Data and interop:** None (local presentation only).

**Settings:** None.

**Desktop reference:**

- Code: [tokens.css](../packages/shared-components/src/telement/tokens.css), [PlayPauseButton.module.css](../packages/shared-components/src/audio/PlayPauseButton/PlayPauseButton.module.css), [SeekBar.module.css](../packages/shared-components/src/audio/SeekBar/SeekBar.module.css), [EventTileView.module.css](../packages/shared-components/src/room/timeline/event-tile/EventTileView/EventTileView.module.css) (own bubbles), [MediaBadge.module.css](../packages/shared-components/src/telement/media/MediaBadge.module.css).
- TELEMENT.md: [Colors, type and components](../TELEMENT.md#colors-type-and-components), [Radius and spacing](../TELEMENT.md#radius-and-spacing) › Timeline pieces.
- Tests: `OwnBubbles.test.browser.ts`, `Bubbles.test.browser.ts`; Playwright `audio-player/audio-player.spec.ts`.

**On phones:** The 32px button and the small download ring keep the platform's full touch target around them. The colors are these, not Telegram's chat themes.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-009 Hidden media and Show media per room

**What:** Element's "Show media in timeline" choices still decide which media show. Telement moves where they are set, adds Hide to the message menu, restyles the placeholder, and makes its own features obey the choice.

**Behavior:**

- Rules (upstream), first that applies: a choice made for one message on this device; the user's own media always show; the room's choice; the account's: `Always hide`, `In private rooms` (join rule `invite`, `knock`, `restricted` or `knock_restricted`; an unknown join rule isn't private) or `Always show`, the default. Hidden media show a placeholder (`Show image`, `Show video` and so on); clicking it shows that message's media on this device.
- Account choice: Settings › Security & privacy, a group titled `Show media in timeline` with the help `Hidden media can always be shown by selecting it` and three radios, under `Moderation and safety`, which keeps `Hide avatars of room and inviter`.
- Room choice: room settings › Notifications, after Sounds, as the same group with `Same as account (<the account's choice>)`, such as `Same as account (In private rooms)`, `Always hide` and `Always show`; gone from the room's General tab. The first is selected while the room has no valid choice of its own, and choosing it removes the room's. The Notifications tab's own radio group has no section heading any more.
- Message menu: `Hide` (eye with a slash) on a picture or video message whose media shows, stored for that message on this device.
- Placeholder: fills the media's box in gray (`bg-subtle-secondary`), without the blurhash, which gives away the picture's colors, also in quotes, with a 13px medium label in the accent's step for gray (TL-FND-023) and its icon 8px before it. Hover and keyboard focus switch the fill to the page color and the label to the page's accent. The focus ring is drawn inside.
- Telement's features obey it: the picture viewer's previous and next skip hidden pictures; the player skips hidden round video messages (TL-MED-023); a hidden one neither loops nor plays, and one hidden while it plays stops; its reply quote is a plain circle (TL-MED-019); the user's own note shows while it uploads; a sticker opens its pack only once its media may show; a picture reaction (an `mxc://` key, a Labs feature on Desktop) loads its picture only where media show, or once the user has reacted with it too. Desktop shows its shortcode instead, or "Custom reaction".

**Data and interop:**

- Account data `m.media_preview_config` (MSC4278's stable type), else `io.element.msc4278.media_preview_config`, global and, for a room's choice, as room account data of the same types. The stable event wins as a whole when it exists, as in matrix-rust-sdk. An empty stable event counts as absent, as servers with MSC3391 delete account data set to `{}`. Writes go to the unstable type, the only one Element Web and Desktop read (Element X reads the stable one first, and writes only the unstable one), and also to the stable one where it exists, so that it doesn't override the change. Default when absent: `media_previews` `on`, `invite_avatars` `on`.

    ```json
    { "media_previews": "private", "invite_avatars": "off" }
    ```

    `media_previews` is `on`, `private` or `off`; `invite_avatars` is `on` or `off`. A room's account data lacking a key takes it from the global one, then from the default. The room setting writes `{"media_previews": "on"}` or `"off"`, and `{}` to follow the account again, as account data can't be deleted. Desktop before 2026-12-21 copied `invite_avatars` into the room's.

- Device setting `showMediaEventIds` (upstream) in local storage: `{ [eventId]: boolean }`, the per-message choices. Never synced.
- Other MSC4278 clients read the same account data, so a choice made in Telement applies there too.

**Settings:** Settings › Security & privacy › Show media in timeline (account); room settings › Notifications › Show media in timeline (room); `Hide avatars of room and inviter` in Moderation and safety.

**Desktop reference:**

- Code: [MediaPreviewAccountSettings.tsx](../apps/web/src/components/views/settings/tabs/user/MediaPreviewAccountSettings.tsx), [NotificationSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/room/NotificationSettingsTab.tsx), [mediaVisibility.ts](../apps/web/src/utils/media/mediaVisibility.ts), [media_preview.ts](../apps/web/src/@types/media_preview.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Settings tabs, Player.
- Tests: `MediaPreviewAccountSettings.test.tsx`, `NotificationSettingsTab.test.tsx`, `HiddenMediaPlaceholder.test.tsx`.

**On phones:**

- While a room's choice isn't known yet, as before its account data has loaded on a new or offline device, its media are hidden unless the message is the user's own; the last known choice is kept on the device.
- The first tap, also a screen reader's, shows hidden media, and the next opens them. A screen reader doesn't describe them before.
- Media and files show a hidden picture or video as a cell with an eye and load nothing for it.
- In a room that hides media, the viewer pages past pictures and videos sent as files, unless one was opened on purpose.
- A hidden picture reaction is an icon with the count.

**Priority:** P0 (the user's choice to hide media must hold on every device)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-010 GIFs autoplay by default

**What:** Animated pictures loop in chats unless the user turns `Autoplay GIFs` off. Element's default is off.

**Behavior:**

- On (default): animated pictures loop in the timeline. The same setting animates custom emoji and custom reactions (upstream).
- Off, or forced off by reduced motion: an animated picture shows a still (its thumbnail when that is a still, else its first frame) with the `GIF` media badge (TL-MED-008), and plays while hovered or keyboard focused, hiding the badge meanwhile.
- Under reduced motion the switch is disabled with `Off while your system is set to reduce motion.` (TL-FND-053).
- Animated means `info["org.matrix.msc4230.is_animated"]` is true or, without that flag, the mimetype may be animated (`image/gif`, `image/webp`, `image/png`, `image/apng`, `image/avif`) and the file turns out to be.
- Stickers follow `Loop animated stickers` and get no badge, in reply quotes neither (TL-STK-010).

**Data and interop:** Account setting `autoplayGifs` in `im.vector.web.settings`, shared with Element Web. Animated flags: TL-DAT-008.

**Settings:** Settings › Preferences › `Images, GIFs and videos` › `Autoplay GIFs` (account, default true).

**Desktop reference:**

- Code: [Settings.tsx](../apps/web/src/settings/Settings.tsx), [ImageBodyViewModel.ts](../apps/web/src/viewmodels/message-body/ImageBodyViewModel.ts), [animationMode.ts](../apps/web/src/telement/media/animationMode.ts), [ReducedMotionController.ts](../apps/web/src/settings/controllers/ReducedMotionController.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Defaults.
- Tests: `ImageBodyViewModel.test.ts`, `ImageBodyViewGifBadge.test.tsx`, `animationMode.test.ts`.

**On phones:** With autoplay off, the first tap plays the GIF in place and the next opens the viewer ([open question 37](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-011 Picture compression before sending

**What:** Telement Desktop shrinks the still pictures the user sends, as Telegram does, and sends whichever of the original and the copy is smaller.

**Behavior:**

- Which files: every file picked, pasted or dropped of type `image/jpeg`, `image/png`, `image/webp`, `image/bmp` or `image/tiff` that isn't animated, while `Media.compress` is on (the upload dialog's `Compress images`, TL-CMP-015). Others go as they are. The browser build never compresses.
- Rules:
    - Turn the picture as its EXIF orientation says, then scale it down (never up) so its longer side is at most 2560px, with Lanczos3, rounding each side and keeping at least 1px.
    - Keep its ICC color profile and drop all other metadata (EXIF including location, XMP and so on).
    - Opaque (no alpha channel, or one that is opaque everywhere): a progressive JPEG at quality 85 with optimized Huffman tables and the profile embedded.
    - Transparent: a PNG with the best compression and adaptive filtering, with the profile where it can be embedded.
- The copy is sent only when it is strictly smaller. It is renamed for its type when the name had an extension (`Screenshot.png` becomes `Screenshot.jpg`; `image/jpeg` → `jpg`, `image/png` → `png`, `image/gif` → `gif`) and keeps the file's modification time.
- Files over 200 MiB and empty files aren't compressed; compressing gives up after 60 seconds (120 for GIFs); any failure sends the original. A file still being compressed after Upload is in the upload bar as "Compressing…", with no size or progress, and its × cancels it.
- The size, thumbnail and blurhash come from the file that is sent. Element's labs option `feature_strip_upload_metadata` (`Remove location and other metadata from uploads`, with a per-file choice in the upload dialog) still applies.

**Data and interop:** An ordinary upstream `m.image`. The file name in `body` gets the new extension (Element's uploads set no `filename`), and `info.mimetype` (`image/jpeg` or `image/png`), `info.size`, `info.w` and `info.h` are the copy's. The rules are shared by every app; the bytes needn't match.

**Settings:** Device setting `Media.compress` (local storage, default true), set only by the upload dialog's checkbox.

**Desktop reference:**

- Code: [still.rs](../apps/desktop/native/telement-media/src/still.rs), [mediaHelper.ts](../apps/desktop/src/telement/mediaHelper.ts), [compressForSending.ts](../apps/web/src/telement/media/compressForSending.ts), [ContentMessages.ts](../apps/web/src/ContentMessages.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Compressed pictures and GIFs, [Media helper](../TELEMENT.md#media-helper).
- Tests: unit tests in `still.rs`, `compressForSending.test.ts`, `mediaHelper.test.ts`.

**On phones:**

- Camera photos in HEIC or HEIF are converted to JPEG under the same rules, as most other clients can't show them.
- Telegram's choice of sending compressed or as a file is the upload sheet's `Media.compress` switch.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-012 GIF re-encoding with gifski

**What:** Telement Desktop re-encodes the GIFs the user sends with gifski, which usually shrinks them a lot, and sends the smaller file.

**Behavior:**

- Which files: `image/gif` files from the upload flow and GIFs from GIPHY (TL-STK-019), while `Media.compress` is on. The user's GIFs sent again reuse the copy already uploaded (TL-STK-020).
- gifski settings: quality 80, lossy quality 60, motion quality 60 (about 60% smaller than GIPHY's originals), `fast` off, with gifsicle's optimizations. The dimensions aren't changed.
- Timing: each frame keeps its delay; a delay of 0 or 1 hundredth becomes 10 hundredths, as browsers show it, and no frame is shorter than 0.02s. The loop count is kept.
- Limits, failures and keeping the smaller file: TL-MED-011.

**Data and interop:** An ordinary `m.image` with `info.mimetype` `image/gif`; GIFs sent from the GIFs tab carry the animated flags (TL-STK-019, TL-DAT-008).

**Settings:** `Media.compress` (device, default true).

**Desktop reference:**

- Code: [animation.rs](../apps/desktop/native/telement-media/src/animation.rs), [compressForSending.ts](../apps/web/src/telement/media/compressForSending.ts).
- TELEMENT.md: [Media helper](../TELEMENT.md#media-helper) › What it does, Keep the smaller, Licenses.
- Tests: unit tests in `animation.rs`, `compressForSending.test.ts`.

**On phones:** A first version may send GIFs as they are.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-013 Video message recording stage

**What:** While a round video message records, the camera shows as a large circle over the dimmed chat, with a ring that fills over the one-minute limit.

**Behavior:**

- Starts by holding the record button in video mode (TL-CMP-010, TL-CMP-011), after the access check (TL-MED-015). Without a camera or a microphone, `Connect a camera and a microphone` shows instead.
- Devices: the camera and microphone chosen in Settings › Voice & video, 512 × 512 at 30fps, with the user's automatic gain, echo cancellation and noise suppression settings.
- Warm-up: cameras send dark first frames, so recording (and the timer) starts after 10 frames, or after 1 second.
- Stage: a 264px circle (shadow `0 6px 24px rgb(0 0 0 / 22%)`, gray (`bg-subtle-secondary`) until the picture arrives), centered on the chat's timeline above the composer. A 4px accent ring with round caps, 4.5px outside the circle, fills clockwise from the top over 60 seconds (hidden at 0). The live picture is mirrored; the recording isn't. The stage is an image named `Camera preview`.
- Everything behind it but the composer, and a call in the room, is dimmed with the dialog backdrop color, fading in over 0.2s (no fade with reduced motion). Dialogs show over the camera.
- Limit: at 60 seconds the recording stops and waits as if locked: the ring is full, the circle shows the first recorded frame, and the round button is Send. Nothing is sent by itself.
- Locked: the live picture stays, with no playback before sending, as in Telegram for macOS. The hint reads `Click outside of circle to cancel`; a click elsewhere asks `Discard this video message?`; Escape cancels and Enter sends.
- A recording shorter than 0.5 seconds is thrown away with the `Hold longer to record` toast (TL-CMP-011).
- A device that goes away, a recorder error, or an encoder that doesn't stop within 5 seconds discards the recording and shows `Unable to start the camera`.

**Data and interop:** None by itself; the file is TL-MED-014.

**Settings:** The camera and microphone in Settings › Voice & video (upstream).

**Desktop reference:**

- Code: [VideoNoteRecorder.ts](../apps/web/src/telement/video-notes/VideoNoteRecorder.ts), [VideoNoteCameraView.tsx](../packages/shared-components/src/telement/room/composer/VideoNoteCameraView/VideoNoteCameraView.tsx), [ComposerRecorderViewModel.ts](../apps/web/src/viewmodels/telement/composer/ComposerRecorderViewModel.ts).
- TELEMENT.md: [Video messages](../TELEMENT.md#video-messages-round-video-notes) › The record button, While recording.
- Tests: `VideoNoteRecorder.test.ts`, `VideoNoteCameraView.test.tsx`, `ComposerRecorderViewModel.test.ts`; Playwright `video-notes/video-notes.spec.ts`.

**On phones:** Recording starts on the front camera, with a flip button, and a locked recording can be reviewed before sending, as in Telegram's phone apps ([open question 38](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-014 Video message encoding

**What:** A round video message is a 512 × 512 MP4 that holds only the circle, so every client can play it and nothing outside the circle leaves the device.

**Behavior:**

- Picture: each camera frame is cropped to its centered square, scaled to 512 × 512 and clipped to the circle (radius 256) on black, before encoding, so neither the video nor the thumbnail holds what was around the circle.
- Video: H.264 Constrained Baseline, level 3.0 (`avc1.42E01E`), up to 1,000,000 bit/s, 30fps, a key frame every second.
- Audio: AAC-LC (`mp4a.40.2`) at 64,000 bit/s. Desktop falls back to Opus in MP4 only where there is no AAC encoder (Linux).
- Container: MP4, never WebM, which Apple's players can't play. The file is flat: `ftyp`, then a `moov` that lists every sample, then one `mdat`. Fragmented MP4 isn't allowed: some players take the first fragment's length for the video's and can't seek. Desktop rewrites Chromium's fragmented recordings without re-encoding.
- Length: from the file's samples (the longest track), in milliseconds, for `info.duration`.
- Thumbnail: the first recorded frame (after the warm-up), the whole 512 × 512 square with its black corners, as a JPEG at quality 0.8.
- Blurhash: from a 32 × 32 copy of the thumbnail whose pixels outside the circle are painted the circle's average color, so the black corners don't darken it; 4 × 4 components.

**Data and interop:** The file and thumbnail behind TL-DAT-009's content: `info.mimetype` `video/mp4` (no codecs parameter), `info.w` and `info.h` 512, `info.duration` in milliseconds, `info.size`, `info.thumbnail_info` `{ mimetype: "image/jpeg", size, w: 512, h: 512 }` and `info["xyz.amorgan.blurhash"]`. Clients without MSC4546 show an ordinary square video. Every app's files follow these rules; the bytes needn't match Desktop's.

**Settings:** None.

**Desktop reference:**

- Code: [VideoNoteRecorder.ts](../apps/web/src/telement/video-notes/VideoNoteRecorder.ts), [flattenMp4.ts](../apps/web/src/telement/video-notes/flattenMp4.ts).
- TELEMENT.md: [Video messages](../TELEMENT.md#video-messages-round-video-notes) › The file.
- Tests: `VideoNoteRecorder.test.browser.ts`, `flattenMp4.test.ts`, `flattenMp4.test.browser.ts`.

**Priority:** P0 (other clients must be able to play the file)

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-015 Camera and microphone permission first

**What:** Before recording, Telement checks whether it may use the camera and microphone without opening them, asks when needed, and explains a refusal with where to allow them, so the recording stage never opens onto an error.

**Behavior:**

- When: switching the record button to either mode (TL-CMP-010), and pressing it to record. Video needs the camera and the microphone; voice the microphone. The mode switches only once its devices can be used.
- The check asks the system first, then the browser; where neither can tell, or the browser would ask, a device of that kind with a visible name counts as allowed.
- All allowed: recording goes ahead. Any refused: the reason is explained, without the recording stage. Otherwise the devices are opened briefly so the system asks, closed again at once, and recording starts only at the next press, because the system's question interrupts the hold.
- Explanations for video messages (title `Allow the camera and microphone` unless noted):
    - Restricted by device management: `This device doesn't let %(brand)s use the camera or the microphone. Ask whoever manages it to allow them.`
    - Refused, in Telement for macOS: a question with an `Open System Settings` button, saying `%(brand)s needs your camera and microphone to record video messages. Allow %(brand)s in System Settings › Privacy & Security › Camera and Microphone, then try again.` The button opens `x-apple.systempreferences:com.apple.preference.security?Privacy_Camera`, or `?Privacy_Microphone` when only the microphone is refused. macOS asks only once.
    - Refused, on Windows: `… Allow desktop apps to use them in Settings › Privacy & security › Camera and Microphone, then try again.`; in other desktop builds: `… Allow %(brand)s to use them, then try again.`; in a browser: `… Allow this site to use them in your browser's site settings, then try again.`
    - No device: `Connect a camera and a microphone`, `%(brand)s needs a camera and a microphone to record video messages. Connect them, or choose them in Settings › Voice & video, then try again.`
    - Busy or failed: `Unable to start the camera`, `Another app may be using the camera or the microphone. Close it, then try again.`
    - Can't record MP4: `Video messages can't be recorded here`, `This browser can't record video as MP4. Record video messages in %(brand)s Desktop or a Chromium-based browser.`
- Voice messages keep Element's microphone dialogs.
- Not yet checked by hand in a signed macOS build.

**Data and interop:** None on the wire. Desktop IPC: `getMediaAccessStatus(camera | microphone)` returns `not-determined`, `granted`, `denied`, `restricted` or `unknown` (Linux); `openMediaPrivacySettings(kind)` (macOS only). Strings `telement|video_note|access_*`, `no_device_*`, `failed_*`, `unsupported_*`, `open_system_settings`.

**Settings:** None.

**Desktop reference:**

- Code: [recordingAccess.ts](../apps/web/src/telement/video-notes/recordingAccess.ts), [showRecorderError.tsx](../apps/web/src/telement/video-notes/showRecorderError.tsx), [ipcCalls.ts](../apps/desktop/src/telement/ipcCalls.ts).
- TELEMENT.md: [Video messages](../TELEMENT.md#video-messages-round-video-notes) › Permission first.
- Tests: `recordingAccess.test.ts`, `showRecorderError.test.ts`.

**On phones:**

- The same order: check, ask, record at the next press.
- After a refusal, the explanation has a button that opens the app's page in the system's settings. Its wording needs new strings, as it names Settings › Telement rather than System Settings.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-016 Camera and microphone usage strings

**What:** When macOS asks the user to allow the camera and microphone, it shows Telement's own words instead of Electron's generic ones.

**Behavior:**

- Camera: `Telement uses the camera for video messages and calls.`
- Microphone: `Telement uses the microphone for voice and video messages and calls.`

**Data and interop:** macOS `Info.plist` keys `NSCameraUsageDescription` and `NSMicrophoneUsageDescription`.

**Settings:** None.

**Desktop reference:**

- Code: [packaging.ts](../apps/desktop/telement/packaging.ts) (`extendInfo`).
- TELEMENT.md: [What makes it Telement](../TELEMENT.md#what-makes-it-telement).
- Tests: [variant.test.ts](../apps/desktop/src/telement/variant.test.ts).

**On phones:** The same words, in the system's question or, where that can't hold them, in a rationale shown before it. Saving to the photo library (TL-MED-006) may need a text of its own.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-017 Sending a video message

**What:** A recorded note shows in the chat at once, playing from memory while it uploads, and is sent as an MSC4546 `m.video` once both of its files are up.

**Behavior:**

- Echo: the note shows as a pending message in the room or thread, its circle playing the recording from memory, even when the user hides media.
- Upload: the video and the thumbnail upload together, encrypted in encrypted rooms. Progress is the bytes sent of both over both sizes, shown in the middle of the circle by the large ring of downloads (TL-MED-007), a `progressbar` named `Uploading`. Its ×, named `Cancel sending`, stops both uploads and removes the message, as Cancel in the message menu does.
- Failure: if one upload fails, the other stops and the message is marked unsent (Element's failed mark, with Resend and Delete). Resend uploads both files again, then sends; if only sending failed, it reuses the uploaded files.
- After a restart, an unsent note has lost its recording: its circle shows `Error decrypting video` and Resend removes it.
- Replies and threads: the content carries the reply relation and `m.mentions` for the replied-to author, or the thread relation, as any message.
- A direct message not created yet shows no echo: once the room exists both files upload and the note is sent; a failure there is only logged.
- Until it is sent the note has no Save as….

**Data and interop:** Normative format in TL-DAT-009. As sent in an unencrypted room:

```json
{
    "msgtype": "m.video",
    "body": "Video message.mp4",
    "url": "mxc://example.org/video",
    "info": {
        "mimetype": "video/mp4",
        "size": 482113,
        "w": 512,
        "h": 512,
        "duration": 7420,
        "thumbnail_url": "mxc://example.org/thumbnail",
        "thumbnail_info": { "mimetype": "image/jpeg", "size": 23011, "w": 512, "h": 512 },
        "xyz.amorgan.blurhash": "LKO2?U%2Tw=w]~RBVZRi};RPxuwH"
    },
    "m.mentions": {},
    "org.interferolog.circle": true
}
```

In encrypted rooms `file` (an `EncryptedFile`) replaces `url`, and `info.thumbnail_file` replaces `info.thumbnail_url`. `"m.mentions"` is always there, empty unless the note replies to someone else. A reply adds `"m.relates_to": { "m.in_reply_to": { "event_id": "$event" } }` and puts the replied-to author in `m.mentions.user_ids`. The body is a file name because Element shows a video only when its name's extension matches its mimetype; Telement itself shows `Video message`.

**Settings:** None.

**Desktop reference:**

- Code: [sendVideoNote.ts](../apps/web/src/telement/video-notes/sendVideoNote.ts), [VideoNoteUpload.ts](../apps/web/src/telement/video-notes/VideoNoteUpload.ts), [createVideoNoteContent.ts](../apps/web/src/telement/video-notes/createVideoNoteContent.ts).
- TELEMENT.md: [Video messages](../TELEMENT.md#video-messages-round-video-notes) › Sending.
- Tests: `sendVideoNote.test.ts`, `createVideoNoteContent.test.ts`, `VideoNoteBodyViewModel.test.ts`.

**Priority:** P0

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-018 Video messages in the timeline

**What:** A round video message is a 280px circle without a bubble that loops silently while it is on screen, and plays with sound, growing to 360px, when clicked.

**Behavior:**

- Which messages: an `m.video` whose `org.interferolog.circle` or `m.circle` is exactly `true` (TL-DAT-009). Its `info.mimetype` is trusted when it is `video/*` (and the thumbnail's when it is `image/*`), skipping Element's file name check.
- Size: 280px in every layout and whatever the image size setting; narrower timelines shrink it. Where pictures are capped, as in the pinned messages card (150px), the circle is too; under 200px the muted mark is 24px, 6px from the top, with a 14px glyph, and the length sits 4px from the corner.
- No bubble in any layout. The time and checks sit beside it, as frosted pills on a colored wallpaper (TL-TML-032).
- The video fills the circle, scaled 1.02 so the dark edge that compression leaves at the rim doesn't show, on a gray fill (`bg-subtle-secondary`).
- States: loading (only while an encrypted note decrypts to play), a spinner in the gray circle; hidden, a 24px eye over `Show video` (13px medium), the whole circle being the button, its focus ring inside; error, a file error icon and, once the user plays the note, `Error downloading video` or `Error decrypting video` for an encrypted one, or `This video can't be played here. Save it to watch it in another app.` for one that can't be loaded or played. A thumbnail or silent loop that can't be loaded leaves the gray circle until the silent loop next starts, as the note comes into view or, without autoplay, under the pointer; the note still plays.
- Silent loop: with `Autoplay video messages` on (the default), the note loops muted at 1× while any part of it is in view and the window isn't hidden. With the setting off, or under reduced motion, it shows its thumbnail and loops only while hovered or focused. An encrypted note decrypts its thumbnail at once and its video only once it has to loop or play.
- Marks while looping silently: a 30px `rgb(0 0 0 / 45%)` disc with a 16px white muted glyph, centered 10px from the top; the note's length (`info.duration`, else the file's) in a media badge 8px from the bottom start corner.
- Playing with sound: a click (button `Play video message`) plays it from the start, with sound, at the shared speed (TL-MED-022). The circle grows to 360px (0.2s ease, none with reduced motion), capped where pictures are. A 3px `rgb(255 255 255 / 80%)` round-capped ring fills clockwise from the top with the time played, and the badge shows the time played in whole seconds. A click pauses it (`Pause video message`), showing a 48px white play glyph with a soft shadow in the middle; another click plays on.
- At its end it returns to the 280px silent loop, and the player plays the next message (TL-MED-023).
- It pauses voice messages, audio files and another note as it starts, and any of them, or a video in the viewer, pauses it.
- Scrolled away or left for another chat while it plays with sound, it floats (TL-MED-025) and goes back to its place, without restarting, when the message shows again. Its button keeps the keyboard's focus as the note starts, moves and ends.
- Where interaction is off (reply previews, the Forward dialog) and in exports it never plays; an export links the file.
- Hidden media: TL-MED-009. Element shows every `m.video` as an inline video player, flag or not.

**Data and interop:** Reads TL-DAT-009's content.

**Settings:** `autoplayVideo` (account, in `im.vector.web.settings`), default true where Element's is false, labeled `Autoplay video messages`, in Settings › Preferences › `Images, GIFs and videos`, forced off under reduced motion.

**Desktop reference:**

- Code: [VideoNoteBodyView.tsx](../packages/shared-components/src/telement/room/timeline/VideoNoteBodyView/VideoNoteBodyView.tsx), [VideoNoteBodyViewModel.ts](../apps/web/src/viewmodels/telement/message-body/VideoNoteBodyViewModel.ts), [videoNotePlayback.ts](../apps/web/src/telement/video-notes/videoNotePlayback.ts), [validateMediaMimetype.ts](../apps/web/src/telement/media/validateMediaMimetype.ts).
- TELEMENT.md: [Video messages](../TELEMENT.md#video-messages-round-video-notes) › In the chat.
- Tests: `VideoNoteBodyView.test.tsx`, `VideoNoteBodyViewFocus.test.tsx`, `VideoNoteBodyViewModel.test.ts`, `isVideoNote.test.ts`; Playwright `video-notes/video-notes.spec.ts`.

**On phones:** With autoplay off a note shows its thumbnail, and a tap plays it with sound.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-019 Video messages outside the timeline

**What:** Everywhere a message is summarized, a round video message reads `Video message`, and a reply quotes it with a small round still.

**Behavior:**

- Text: the room list's preview, notifications (push included, TL-NTF-001), thread summaries, the pinned message banner and the threads activity say `Video message` instead of the body, with no `Video:` prefix before it.
- Reply quote, in the timeline and in the composer's reply preview: a 30px round still, then, 8px after it, `Video message` in the quote's own font and color, on one line with an ellipsis. The still is hidden from screen readers. Without one (loading, hidden, or none) it is a plain 30px gray disc (`bg-subtle-primary`), so the quote keeps its height. In forced colors it has a 1px border in the text color, inside its 30px.
- An encrypted note's still is decrypted for the quote only when its media may show.
- Search results and the Forward dialog's preview show the whole circle, which doesn't play there.
- Chat export keeps the attachment, as for any video.

**Data and interop:** Reads the flags (TL-DAT-009). String `telement|video_note|preview` (`Video message`).

**Settings:** None.

**Desktop reference:**

- Code: [VideoNoteQuoteView.tsx](../packages/shared-components/src/telement/room/timeline/VideoNoteQuoteView/VideoNoteQuoteView.tsx), [Notifier.ts](../apps/web/src/Notifier.ts), [MessageEventPreview.ts](../apps/web/src/stores/message-preview/previews/MessageEventPreview.ts).
- TELEMENT.md: [Video messages](../TELEMENT.md#video-messages-round-video-notes) › Elsewhere.
- Tests: `VideoNoteQuoteView.test.tsx`, `VideoNoteQuoteViewModel.test.ts`, `Notifier.test.ts`, `MessagePreviewStore.test.ts`.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-020 Voice and audio keep their pitch at any speed

**What:** Voice messages and audio files sound right when played faster or slower: the speed changes, the pitch doesn't. Element's playback raised it.

**Behavior:**

- Every voice message, audio file and round video message with sound keeps its pitch at any speed.
- Files up to 5 MiB are decoded for their real waveform and length; larger ones keep the waveform the message carries and take their length from the player.
- The clock, the progress and the seek bar follow the playback, so at 2× the clock runs twice as fast. Seeking works at any speed, and at the end the clip stops at its start.
- Checked in Chromium only, not yet by hand in Firefox or Safari.

**Data and interop:** None (local presentation only).

**Settings:** None.

**Desktop reference:**

- Code: [Playback.ts](../apps/web/src/audio/Playback.ts), [PlaybackClock.ts](../apps/web/src/audio/PlaybackClock.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Voice messages keep their pitch at any speed.
- Tests: `Playback.test.ts`, `Playback.test.browser.ts`.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-021 Replying doesn't interrupt a playing voice message

**What:** Replying to, quoting or opening the thread of a playing voice message no longer pauses it and starts the next one.

**Behavior:**

- Every view of a voice message or audio file (its timeline tile, a reply quote, a thread root, the pinned messages card) shares one playback per event: all show the same progress and control the same clip, which ends when the last view and the player have let go.
- A playback counts as ended only when it stops after playing, so a view appearing doesn't start the next message.
- A voice message resumes where the user stopped in it (upstream), also when the player starts it. Autoplay of the next message is the player's (TL-MED-023).
- Fixes Element's bug [element-web#22911](https://github.com/element-hq/element-web/issues/22911), proposed upstream as [element-web#36188](https://github.com/element-hq/element-web/pull/36188).

**Data and interop:** Local storage `mx_voice_message_clocks_<roomId>` (upstream): a JSON array of `[eventId, seconds]` pairs, removed for a message that played to its end. Never synced.

**Settings:** None.

**Desktop reference:**

- Code: [PlaybackManager.ts](../apps/web/src/audio/PlaybackManager.ts), [PlaybackQueue.ts](../apps/web/src/audio/PlaybackQueue.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Replying doesn't interrupt a voice message.
- Tests: `PlaybackManager.test.ts`, `PlaybackQueue.test.ts`; Playwright `voice-messages/voice-messages.spec.ts`.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-022 One playback speed for voice and video messages

**What:** One speed applies to all voice messages and to round video messages playing with sound, kept per device and set in the player's speed menu.

**Behavior:**

- Range: 0.2× to 2.5× in steps of 0.1. A stored value is clamped to the range and rounded to a tenth; anything that isn't a finite number reads as 1×.
- Set only from the player's speed menu (TL-MED-023), and applied at once to what plays.
- Not affected: audio files (`m.audio` without the voice flag), the composer's review of a recorded voice message and a note's silent loop, all at 1×, and the video viewer, which has its own speeds (TL-MED-002).

**Data and interop:** Device setting `VoiceMessages.playbackSpeed` (number, default 1) in local storage (`mx_local_settings`). Never synced.

**Settings:** No Settings row; the player's speed menu sets it.

**Desktop reference:**

- Code: [playbackSpeed.ts](../apps/web/src/telement/media/playbackSpeed.ts), [MessagePlayer.ts](../apps/web/src/telement/player/MessagePlayer.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Playback speed, [Next version](../TELEMENT.md#next-version).
- Tests: `playbackSpeed.test.ts`, `MessagePlayer.test.ts`.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-023 Message player pane

**What:** Telegram's player: while a voice message, or a round video message with sound, plays or is paused, a 64px pane shows under the chat's header with previous, play or pause, next, who and what, the speed menu and close. The message keeps playing in other chats, screens and spaces.

**Behavior:**

- Tracks: a voice message (content key `org.matrix.msc3245.voice`, or the legacy `org.matrix.msc2516.voice`) becomes the track as soon as it plays, from any view; a round video message only while it plays with sound. Audio files and silent loops never do.
- Placement: in a room, under the room header and above the pinned message banner, the maximized widget or the call; on other screens, a space's home included, at the top of the main area. It closes when Close is pressed, when the last message ends with nothing after it, when its message is deleted or a video the user started can't be played, and on logout.
- Look: at least 64px tall, more with large text, including a 1px gray (`gray-400`) bottom border, 12px side padding, 8px gaps, the canvas color and the pinned banner's shadow (`0 8px 24px -8px rgb(27 29 34 / 10%)`). A region named `Player`.
- From start to end:
    - `Previous message`, Play or Pause, `Next message`: 36px buttons with 24px icons, Previous and Next disabled when there is no voice or video message that way. While the message before or after downloads, both are disabled and a spinner, named `Loading…`, takes Play's place. Both hide in a pane too narrow to give the sender's name 8rem beside them, under about 360px at the default text size.
    - The message: a button taking the middle, with the sender's display name (15px semibold, one line, ellipsis) over `Voice message` or `Video message` (ellipsis) and, 8px later, the time played in whole seconds (`0:07`, `1:00`), 13px secondary text with tabular digits. Hovering it fills the whole pane with the hover fill, pressing it with the selected fill; clicking it shows the message in its chat, highlighted.
    - Speed: a 36px pill showing at most one decimal and a lowercase `x` (`1x`, `1.5x`, `0.2x`), 13px semibold, gray at 1x and the accent otherwise; named `Playback speed: 1.5x`. It opens a 220px menu named `Playback speed` 4px under it, lined up with its end: the value (15px semibold, at least 3 characters wide), a focused slider from 0.2 to 2.5 in steps of 0.1 (its value reads `1.5x`), and `Set to default`, which sets 1x and closes (disabled at 1x). Escape, a press outside or Tab leaving it also closes it; after a press outside or Tab, the focus goes where that takes it, else back to the button.
    - `Close player`: stops the track and closes the pane. The focus then goes to the composer.
    - Progress: a 2px accent line along the bottom edge, over the border. It is a slider (`Position`, its value text the time played) that grows to 4px on hover, while dragged and with keyboard focus; dragging seeks, and the arrow keys skip 5 seconds. In forced colors the played part takes the highlight color.
- A call that rings, placed ones included, or connects, Element Call's or a legacy one, pauses what plays, audio files too, and keeps a message still downloading from starting. Nothing plays on by itself afterward; during the call the user can play messages.
- No volume control, and no unplayed or listened mark: nothing records that a message was heard.
- Next: when a track ends, the next voice message or round video message (with media shown) after it in the same timeline plays at the same speed: the thread's when the message is in a thread, else the room's. Other events, redacted messages, messages that can't be decrypted and those without a file are skipped. It goes up to the newest loaded message, then the player closes. Previous and Next use the same list, which new messages update.
- A next voice message that no view has downloaded is downloaded by the player. A message that can't be downloaded, decrypted or played is passed over for the one after it, or before it for Previous; if none that way loads, the current track stays. An unencrypted round video message fails only once it is the track, so without another one to play the player then closes. A next round video message plays in its place when the timeline shows it, else floating (TL-MED-025).

**Data and interop:** None sent.

**Settings:** `VoiceMessages.playbackSpeed` (TL-MED-022).

**Desktop reference:**

- Code: [MessagePlayer.ts](../apps/web/src/telement/player/MessagePlayer.ts), [usePauseForCalls.ts](../apps/web/src/telement/player/usePauseForCalls.ts), [MessagePlayerPane.tsx](../apps/web/src/telement/player/MessagePlayerPane.tsx), [MessagePlayerViewModel.ts](../apps/web/src/viewmodels/telement/player/MessagePlayerViewModel.ts), [MessagePlayerView.tsx](../packages/shared-components/src/telement/player/MessagePlayerView/MessagePlayerView.tsx).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Player, [Next version](../TELEMENT.md#next-version).
- Tests: `MessagePlayer.test.ts`, `MessagePlayerViewModel.test.ts`, `MessagePlayerView.test.tsx`, `MessagePlayerViewKeys.test.tsx`; Playwright `player/player.spec.ts`.

**On phones:**

- The pane sits under the chat's top bar, and at the top of the chat list and the other tabs.
- Voice messages keep playing while the app is in the background. A round video message keeps playing its sound there too ([open question 39](porting-guide.md#open-questions)).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-024 System media controls for the player

**What:** While the player has a track, the system's media keys and Now Playing control it.

**Behavior:**

- With a track: Now Playing shows the sender's display name as the title and the room's name as the artist (no artwork), the playing or paused state, and the duration, position and rate once the length is known. Play, pause, previous track, next track, seek to a position and stop (which closes the player) work.
- While the track is paused, pause is left to the browser, so it pauses the audio file or video that paused the track.
- Without a track the browser handles the keys for audio files and videos itself.

**Data and interop:** Media Session API actions `play`, `pause`, `previoustrack`, `nexttrack`, `seekto`, `stop`; `MediaMetadata` `{ title, artist }`; `setPositionState({ duration, playbackRate, position })`.

**Settings:** None.

**Desktop reference:**

- Code: [MessagePlayer.ts](../apps/web/src/telement/player/MessagePlayer.ts) (`listenToMediaKeys`, `describeToSystem`).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Player.
- Tests: `MessagePlayer.test.ts`.

**On phones:** The same title, artist and actions on the lock screen, in the system's media controls and on headsets. The sender's avatar as artwork is optional.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-MED-025 Floating video message

**What:** A round video message playing with sound keeps playing in a 200px circle floating in a corner when its message scrolls out of view, or when the user opens another chat or screen.

**Behavior:**

- When: the note plays with sound or is paused, and its place isn't in view. When the message shows again, the circle goes back to its place without restarting.
- Where: a corner of the message's timeline; when that isn't shown, of the open chat's timeline, else of the main area under the player pane. 16px from the edges, top right by default, following the area as the layout changes. Menus, dialogs and viewers cover it.
- Look: a 200px circle with the shadow `0 4px 24px rgb(0 0 0 / 24%)`, with the progress ring and the pause glyph as in the timeline and no length badge.
- Dragging: a press that moves more than 4px drags the circle; on release it slides to the nearest corner over 0.2s (no slide with reduced motion). The corner is kept until the app reloads. A press that doesn't move plays or pauses it.
- Stop: a 28px `rgb(0 0 0 / 50%)` disc with a 16px white ×, named `Stop video message`, 28px in from the circle's top and right, shown while the circle is hovered or the × has keyboard focus. It stops the note (back to its silent loop) and closes the player.
- A next note that no timeline shows plays floating from its start.

**Data and interop:** None (local presentation only).

**Settings:** None.

**Desktop reference:**

- Code: [VideoNoteBodyView.tsx](../packages/shared-components/src/telement/room/timeline/VideoNoteBodyView/VideoNoteBodyView.tsx), [PlayingVideoNote.tsx](../apps/web/src/telement/player/PlayingVideoNote.tsx), [playDetachedVideoNote.ts](../apps/web/src/telement/player/playDetachedVideoNote.ts).
- TELEMENT.md: [Video messages](../TELEMENT.md#video-messages-round-video-notes) › In the chat, [Behavior changes](../TELEMENT.md#behavior-changes) › Player.
- Tests: `VideoNoteBodyViewModel.test.ts`, `VideoNoteBodyView.test.tsx`, `VideoNoteBodyFactory.test.tsx`, `playDetachedVideoNote.test.ts`; Playwright `player/player.spec.ts`.

**On phones:**

- It floats over the whole app, clear of the safe areas, the top bar and the player pane, and a fling snaps it to the nearest corner.
- The system's picture in picture outside the app isn't required.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐
