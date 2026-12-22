# Settings

This area covers the user, room and space settings dialogs and every tab Telement changed, the rows they are built from (grouped cards, value, action, info and slider rows, the profile header), settings search, and the settings Telement removed or whose defaults it changed. The main reference is Telegram for macOS's Settings: search above the sections, rounded cards on a gray pane, "label … value" rows, Log Out as a red text row, a Text Size slider, Chat Wallpaper, Stickers and Emoji, and notification Exceptions. A setting not named here keeps Element's behavior and storage. Account-level settings roam in the `im.vector.web.settings` account data event, shared with Element Web; device-level settings stay in local storage (`mx_local_settings`) (TL-DAT-012, TL-DAT-013). Related entries elsewhere: Encryption and Devices tabs (TL-SEC-005, TL-SEC-006), the client information toggle (TL-SEC-009), identity server rows (TL-SEC-010), sign-out wording (TL-SEC-004), the Keyboard tab and shortcuts (TL-FND-049), switches and radios (TL-FND-043), the search field (TL-FND-040), search normalization (TL-FND-041), reduced motion (TL-FND-053), the instant theme switch (TL-FND-046), how wallpapers are drawn (TL-TML-031, TL-TML-032), a room's own sticker packs (TL-STK-015) and the enabled packs account data (TL-DAT-002).

### TL-SET-001 User settings tab order

**What:** User settings keep Element's tabs in a new order that puts what people look for first, and gain a Stickers tab.

**Behavior:**

- Order, with each tab's id (`UserTab`) and when it shows:
    - Account (`USER_ACCOUNT_TAB`), the default tab.
    - Notifications (`USER_NOTIFICATIONS_TAB`).
    - Appearance (`USER_APPEARANCE_TAB`).
    - Stickers (`USER_STICKERS_TAB`), Telement's own (TL-SET-017).
    - Sidebar (`USER_SIDEBAR_TAB`).
    - Preferences (`USER_PREFERENCES_TAB`).
    - Voice & video (`USER_VOICE_TAB`), only while `UIFeature.Voip` is on.
    - Security & privacy (`USER_SECURITY_TAB`).
    - Encryption (`USER_ENCRYPTION_TAB`).
    - Devices (`USER_SESSION_MANAGER_TAB`).
    - Keyboard (`USER_KEYBOARD_TAB`).
    - Labs (`USER_LABS_TAB`), only when labs flags are shown or some feature is in beta.
    - Ignored users (`USER_MJOLNIR_TAB`), only with the `feature_mjolnir` lab.
    - Help & about (`USER_HELP_TAB`).
- Groups that moved: the privacy settings from Preferences to Security & privacy (TL-SET-021); the client information toggle from there to Devices (TL-SEC-009); the desktop app's toggles into one Preferences group (TL-SET-019).
- The Encryption tab keeps Element's red dot while recovery isn't set up (no `m.secret_storage.default_key`).
- Tab names are sentence case: "Voice & video", "Security & privacy", "Help & about".
- Labs: a beta's card has no Feedback button (TL-FND-017), a beta without a picture has no image column, and the Video rooms beta shows a dark version of its picture in dark themes.

**Data and interop:** None (local presentation only). The tab ids are used only inside the app.

**Desktop reference:**

- Code: [UserSettingsDialog.tsx](../apps/web/src/components/views/dialogs/UserSettingsDialog.tsx), [UserTab.ts](../apps/web/src/components/views/dialogs/UserTab.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Settings tabs.
- Tests: [UserSettingsDialog.test.tsx](../apps/web/src/components/views/dialogs/UserSettingsDialog.test.tsx).

**On phones:**

- The tabs are the rows of the Settings screen, in this order under the profile header (TL-SET-009), each opening its own screen. On tablets and unfolded foldables the list stays beside the open section.
- Left out: Keyboard, unless a hardware keyboard is attached; Sidebar, if the app has nothing it applies to (TL-SET-018); most of Voice & video (TL-SET-020).
- Telegram's phone apps order their settings differently; Telement keeps this order on every platform.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-002 Settings dialog titles and tab focus

**What:** Each settings dialog names the open tab in its title and opens with keyboard focus on that tab, drawn as the room list's selection plate.

**Behavior:**

- User settings title: "**Settings:** Account", with "Settings:" semibold and the tab's name regular, at 20px. Room and space settings: "**Studio:** General"; a space without a name is "Unnamed space", and when the dialog opens on a tab the room doesn't have, the title is the name alone.
- The dialog title is the only large heading: no tab repeats its name as a heading. Settings text uses only 11, 13, 15 and 20px, and bold text is semibold (600).
- Space settings: the Visibility tab, labelled "Security & privacy", has the lock icon the room and user tabs have (upstream: an eye); General has the outline settings icon (upstream: solid).
- Focus is on the selected tab as the dialog opens, so Escape closes it at once. The focus ring appears only once a key is pressed.
- Tabs are 36px pills with the icon 8px from their start, on the title's 24px edge, with the room list's hover and pressed fills. The selected tab is the room list's selection plate: #2481cc in light, #015d9c in light high contrast, #3d6a97 in dark, #2b5784 in dark high contrast, a step deeper hovered and pressed, with a white label and icon and a 2px white focus ring inset 4px from the plate's edge.
- Tabs that don't fit the dialog's height, as with a large font, scroll to its bottom edge, the last one ending 24px over it. In forced colors, which drop the plate, the ring marks the selected tab from the start.
- In windows up to 1024px wide the tabs are 36px circles holding only their icons, and only then does a tab show its name as a tooltip.
- The Encryption tab's alert dot is white on the selected plate and red elsewhere.

**Data and interop:** None (local presentation only). Strings `settings|<tab>|dialog_title` (`<strong>Settings:</strong> <tab>`), `telement|stickers|settings_dialog_title`, `telement|room_settings|dialog_title` (`<strong>%(roomName)s:</strong> %(tabName)s`).

**Desktop reference:**

- Code: [settingsDialogTitle.tsx](../apps/web/src/telement/settings/settingsDialogTitle.tsx), [TabbedView.tsx](../apps/web/src/components/structures/TabbedView.tsx), [\_TabbedView.pcss](../apps/web/res/css/structures/_TabbedView.pcss), [RoomSettingsDialog.tsx](../apps/web/src/components/views/dialogs/RoomSettingsDialog.tsx), [SpaceSettingsDialog.tsx](../apps/web/src/components/views/dialogs/SpaceSettingsDialog.tsx).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Dialogs with tabs, Room list rows (selection plate).
- Tests: [RoomSettingsDialog.test.tsx](../apps/web/src/components/views/dialogs/RoomSettingsDialog.test.tsx), [SpaceSettingsDialog.test.tsx](../apps/web/src/components/views/dialogs/SpaceSettingsDialog.test.tsx), [TabbedView.test.tsx](../apps/web/src/components/structures/TabbedView.test.tsx), [SettingsDialog.test.browser.ts](../apps/web/src/telement/SettingsDialog.test.browser.ts).

**On phones:**

- Each screen's title is its section's name; room settings also name the room, as a subtitle or in the back button.
- Beside an open section on a tablet, the list marks it with the selection plate, as the chat list marks the open chat (TL-LST-005).
- With a hardware keyboard, rows take focus and Escape goes back.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-003 Settings grouped like Telegram

**What:** Every tab draws its settings in Telegram's groups: a small gray label, rows on a rounded card and help under it, on a gray pane, with no separator lines between groups or under headings.

**Behavior:**

- Pane: gray, from the tabs' top to the dialog's end and bottom edges, its corner beside the tabs rounded 12px. Compound's gray-300 in light themes (#f0f2f5 in light); the page's background in dark themes (#101317 in dark), as in Telegram's night theme. Content starts 16px inside it and ends on the dialog's 24px edge, with no extra space under the last card.
- Card: the dialog's own surface color (#ffffff in light, #1d1f24 in dark), radius 12px, padding 12px top and bottom and 16px at the sides. Where a row is the card's first or last item the padding there is 4px, so the row's hover fill is 4px from every edge; where a text field is first it is 16px. In light and dark high contrast the card has a 1px inside outline (`border-interactive-secondary`), which forced colors show too. Fields and other controls take the card's color.
- Label: 13px regular secondary text, 8px above its card, on the card's 16px content edge. Help: the same style, 8px under the card, paragraphs 8px apart. A group with no content of its own, such as Help & about's FAQ, puts its text on the card in 15px.
- Accent text and links in help take the accent's step for gray: #1470b5 in light, 4.7:1 on #f0f2f5 (#2481cc is 3.7:1); inside a card they keep #2481cc. The other themes keep their accent (TL-FND-023).
- Spacing: groups 24px apart, items on a card 16px, fields one under another 16px; rows in a row list touch (TL-SET-004). Fields and dropdowns span their card.
- One label per group: a section's heading is hidden (but read by screen readers) when its first group has its own label. A section's subheading is help under its card.
- A toggle that only applies while the one above it is on is indented 24px under it and disabled while that one is off, keeping its value: "Show message in desktop notification" under "Enable desktop notifications for this device"; "Consider all new activity as an unread message" under "Show all activity in the room list (dots or number of unread messages)"; "Show all rooms" under Home (TL-SET-018); "Enable previews in encrypted rooms" under "Enable previews", with its bundled-previews option 48px in; the legacy calls' settings under "Enable legacy voice/video calls"; the same toggles in the labs notification settings.
- Bordered boxes on a card (theme pills, layout and image size cards) sit 16px from its edges. A card inside a card rounds to 4px, a bordered box to 8px.
- Disclosures, such as message search's Advanced, are semibold accent text buttons without a marker.

**Data and interop:** None (local presentation only).

**Settings:** Tokens: `--tl-color-bg-settings-pane`, `--tl-color-bg-settings-card`, `--tl-color-border-settings-card` (transparent except in high contrast).

**Desktop reference:**

- Code: [tokens.css](../packages/shared-components/src/telement/tokens.css), [\_common.pcss](../apps/web/res/css/_common.pcss) (`settingsGroup…`), [\_SettingsSubsection.pcss](../apps/web/res/css/components/views/settings/shared/_SettingsSubsection.pcss), [SettingsSection.tsx](../apps/web/src/components/views/settings/shared/SettingsSection.tsx).
- TELEMENT.md: [Colors, type and components](../TELEMENT.md#colors-type-and-components) › Settings; [Radius and spacing](../TELEMENT.md#radius-and-spacing).
- Tests: [SettingsSection.test.tsx](../apps/web/src/components/views/settings/shared/SettingsSection.test.tsx), [SettingsGroups.test.browser.ts](../apps/web/src/telement/SettingsGroups.test.browser.ts).

**On phones:**

- Keep the cards on both platforms, so they look alike, although Telegram for Android uses full-width sections.
- Outline the cards when the system asks for more contrast.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-004 Value rows and info rows

**What:** Each single-choice setting is a Telegram value row: its label at the start and its value at the end, opening a menu of the choices. Read-only details are info rows.

**Behavior:**

- Value row: at least 44px tall, the label 15px on the card's content edge, the value at the end in secondary text followed 4px later by a 16px down chevron. The value is cut short with an ellipsis before it takes more than half the row. An optional second line in 13px secondary text, such as a Matrix ID (drawn as typed, TL-FND-028), sits under the label.
- Person row: 52px and two lines, with a 36px avatar (hidden from screen readers) before the label.
- Rows one under another touch. A row's hover fill is 4px from the card's sides, with an 8px radius.
- A click, Enter or Space opens a menu aligned with the row's end. The chosen item has a 16px check at its end in the text color, with no radio.
- Choosing applies at once and shows immediately; if applying fails, the previous value comes back. The row never waits on the server.
- Long menus: with more than 20 options the menu starts with a search pill that keeps focus while the menu is open. Typing filters; the arrow keys and the pointer move one highlight; Enter chooses it; Escape empties the pill, then closes the menu but not the dialog; input-method composition is left alone. Every word of the query must appear in the label or in extra search terms, such as a language's name in the user's own language (normalization as in TL-FND-041, splitting words on anything but letters and digits). The list stays 8.5 rows tall and as wide as its longest option, opens with the current choice in its middle, and says "No results" when nothing matches.
- Custom value: an optional last item, "Custom…", checked while no option is. It replaces the value with a focused 108px numeric field (36px tall, text at its end). Enter or leaving the field applies, unless the number is unchanged; Escape cancels; after either key focus returns to the row. A value that isn't a number puts the previous one back.
- Disabled rows show the value without a chevron or a menu and take no fill.
- The secondary text is a floating surface's (TL-FND-025; light #656d77, dark #9199a4), 4.5:1 or more on the hover and focus fill too. On the pressed and menu-open fill it darkens to stay so (light #595e67, dark #a3aab4). The 2px keyboard ring, inside the fill, shows only while the keyboard is in use.
- Used for Language and Time zone (TL-SET-019), media devices (TL-SET-020), notification targets (TL-SET-011), room notification exceptions (TL-SET-012) and every power level in Roles & permissions (TL-SET-023).
- Info row: a value row without its menu. A copyable value (an identifier) is drawn as typed, cut short with the whole value in a tooltip, and followed by a 28px copy button ("Copy", then "Copied!"). Room Advanced uses it (TL-SET-023).
- Upstream used dropdowns labelled above, with an Apply button for power levels.

**Data and interop:** None (local presentation only). Each row writes the setting it shows as Element does. String `telement|power_level|custom` ("Custom…").

**Desktop reference:**

- Code: [ValueRowView.tsx](../packages/shared-components/src/telement/settings/ValueRowView/ValueRowView.tsx), [filterChoices.ts](../packages/shared-components/src/telement/settings/ValueRowView/filterChoices.ts), [SettingsRowList.tsx](../packages/shared-components/src/telement/settings/SettingsRowList.tsx), [ValueRowViewModel.ts](../apps/web/src/viewmodels/telement/settings/ValueRowViewModel.ts), [SettingsInfoRow.tsx](../apps/web/src/telement/settings/SettingsInfoRow.tsx), [PowerLevelRow.tsx](../apps/web/src/telement/settings/PowerLevelRow.tsx).
- TELEMENT.md: [Colors, type and components](../TELEMENT.md#colors-type-and-components) › Single-choice settings are value rows.
- Tests: [ValueRowView.test.tsx](../packages/shared-components/src/telement/settings/ValueRowView/ValueRowView.test.tsx), [filterChoices.test.ts](../packages/shared-components/src/telement/settings/ValueRowView/filterChoices.test.ts), [ValueRowViewModel.test.ts](../apps/web/src/viewmodels/telement/settings/ValueRowViewModel.test.ts), [SettingsRows.test.browser.ts](../apps/web/src/telement/SettingsRows.test.browser.ts).
- Stories: Telement/Settings/ValueRowView.

**On phones:**

- Long lists (language, time zone) open as a full-screen list with a search field and a check on the choice; short ones preferably stay menus, not dialogs of radios.
- The custom value uses the number keyboard, with Done to apply and Cancel in place of Escape.
- An identifier copies from its button and from a long press, then a short "Copied" toast (TL-FND-034).
- Screen readers read a value row as "label, value, button", and a disabled one as dimmed.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-005 Action rows and row buttons

**What:** One-off and destructive actions are text rows, like Telegram's Log Out, instead of drawn buttons; a row's own actions, such as Remove, are text buttons at its end.

**Behavior:**

- Action row: a 44px button on the card's content edge, its label at the start, with an optional 20px icon before it. Three kinds:
    - accent (the default): semibold in the accent, for one-off actions: Mark all as read, Check for update, Show advanced and Hide advanced, Create a pack, Add email address, Add phone number, Accept all invites, View older messages, Upgrade this room.
    - critical: semibold red with the menus' red hover and pressed fills (light: Compound red-300 and red-400; dark: red-900 at 12% and 20%), for actions that destroy something or can't be undone: Leave room, Leave space, Deactivate account, Sign out, Clear cache and reload, Reset (message search), Reject all invites, Reset digital identity, Reset to default settings (labs notifications), and the identity server's Disconnect (TL-SEC-010), with a spinner at its end while it works.
    - default: regular weight in the text color with a chevron, for rows that open something: a right chevron for a list or dialog (Rooms with their own setting), a down chevron turning up for a disclosure (Access token).
- An optional value sits at the row's end in secondary text, at most half the row, such as a count or an update's status.
- On the hover, focus and pressed fills an accent label takes the accent's step for gray (#1470b5 in light; the other themes keep their accent), at 4.5:1 hovered and 4.1:1 pressed. As on value rows, a value darkens on the pressed fill and the keyboard ring shows. Disabled rows are in the disabled text color without a hover or pressed fill. A row that is disabled while it works keeps the keyboard focus, with its ring and fill.
- No settings card has a filled or outlined red button.
- A row's own buttons are flat text buttons at its end, red when destructive. Their labels end on the card's 16px content edge, and their 36px hover pill is 8px from the card's side. Screen readers say which row each acts on. Examples: an email address's or phone number's Remove (red), an identity server address's Share or a red Revoke, Complete for a pending verification, an ignored user's Unignore, a banned user's Unban (red), a spell check language's Remove (red), a ban list rule's Remove (red), a ban list's View rules and Unsubscribe (red).
- Removing an email address, a phone number or a room address asks in a confirmation dialog (TL-SET-010, TL-SET-024); upstream asked "Are you sure?" in the row.

**Data and interop:** None (local presentation only).

**Desktop reference:**

- Code: [ActionRowView.tsx](../packages/shared-components/src/telement/settings/ActionRowView/ActionRowView.tsx), [SettingsRow.module.css](../packages/shared-components/src/telement/settings/SettingsRow.module.css).
- TELEMENT.md: [Colors, type and components](../TELEMENT.md#colors-type-and-components) › One-off and destructive buttons are text rows, A row's own buttons.
- Tests: [ActionRowView.test.tsx](../packages/shared-components/src/telement/settings/ActionRowView/ActionRowView.test.tsx), [SettingsRows.test.browser.ts](../apps/web/src/telement/SettingsRows.test.browser.ts), [SettingsGroups.test.browser.ts](../apps/web/src/telement/SettingsGroups.test.browser.ts).
- Stories: Telement/Settings/ActionRowView.

**On phones:**

- Rows are as tall as the platform's touch target (44pt on iOS, 48dp on Android).
- Swipe to delete may be added, but a row's Remove button stays visible.
- Confirmations are alerts with a red action (TL-FND-037).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-006 Settings search

**What:** A "Search settings" field above the user settings tabs finds tabs, groups and settings in the current language and opens the one chosen, flashing it, as Telegram's does. Element has no settings search.

**Behavior:**

- The field is the shared 36px search pill (TL-FND-040) above the tabs at their width, the tabs 16px under it. In windows up to 1024px wide it is a 36px round button with a "Search settings" tooltip; it opens a 220px field over what is beside it, and becomes the button again on Escape in the empty field, after a choice, or when focus leaves.
- What it finds: the name of every tab the dialog shows, then the entries of `SETTINGS_SEARCH_INDEX` on those tabs, each a tab with a group's label, a setting's label, or both, read through translations at the time of the search. The index has 95 entries, seven of them for what only the desktop app shows (spell check and the start-up and window settings) and found only there; Keyboard, Labs and Ignored users have none and are found only by their tab names.
- Matching: the query is normalized and split into words (TL-FND-041); a target matches when every query word starts a word of its path (Tab › Group › Setting). First come targets whose own label starts with the whole query, then those where every word starts a word of their own label, then the rest. Ties keep index order (tabs first). At most 50 results. Typing only spaces shows nothing; typing only punctuation shows "No results".
- Results: while the field has focus and text, a menu 4px under it with 12px corners and 32px rows, text 16px from its edges; at least the field's width, growing with the longest result to min(480px, 80vw) and cutting longer ones short; it scrolls after 8.5 rows. Each row reads "Tab › Group › Setting", the tab and group in secondary text. The arrow keys and the pointer move one highlight (wrapping around); Enter or a click opens it. "No results" shows in the menu's place and is announced to screen readers.
- Escape empties the field; in an empty field it closes the dialog, or in a narrow window first brings back the button and focuses it.
- Choosing a result opens its tab and focuses it in the list, so Escape closes the dialog at once. For a group or a setting it waits up to 3s for the setting to render, then scrolls the row to the middle of the tab (at once under reduced motion), focuses its control (for Display name, the pencil) and fills the row with an accent tint for 2s: #c1dbf4 in light, #a6cdf4 in light high contrast, #013f69 in dark, #034979 in dark high contrast, 4px from the card's sides with an 8px radius, or the whole card for a group found by its label. The row's secondary, accent and red text goes a step deeper to stay readable. The tint flashes twice and then fades; under reduced motion it holds without animating. Finding the same row again restarts the flash; finding another takes the first one's tint off. In forced colors the row is outlined instead.

**Data and interop:** None (local presentation only).

**Settings:** Strings `telement|settings_search|placeholder` ("Search settings"), `|results` ("Settings found", the list's name for screen readers), `|no_results` ("No results").

**Desktop reference:**

- Code: [settingsSearchIndex.ts](../apps/web/src/telement/settings/settingsSearchIndex.ts), [settingsSearchTargets.ts](../apps/web/src/telement/settings/settingsSearchTargets.ts), [revealSetting.ts](../apps/web/src/telement/settings/revealSetting.ts), [SettingsSearchViewModel.ts](../apps/web/src/viewmodels/telement/settings/SettingsSearchViewModel.ts), [SettingsSearchView.tsx](../packages/shared-components/src/telement/settings/SettingsSearchView/SettingsSearchView.tsx).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Settings search and exceptions.
- Tests: [settingsSearchIndex.test.tsx](../apps/web/src/telement/settings/settingsSearchIndex.test.tsx) (fails when an indexed label no longer shows on its tab), [revealSetting.test.ts](../apps/web/src/telement/settings/revealSetting.test.ts), [SettingsSearchViewModel.test.ts](../apps/web/src/viewmodels/telement/settings/SettingsSearchViewModel.test.ts), [SettingsSearchView.test.tsx](../packages/shared-components/src/telement/settings/SettingsSearchView/SettingsSearchView.test.tsx).
- Stories: Telement/Settings/SettingsSearchView.

**On phones:**

- The search is at the top of the Settings screen: a field on iOS, an action in the top bar on Android, as in Telegram's apps. A result opens its section's screen, scrolls to the row, tints it the same way and moves the screen reader to its control.
- The same query finds the same settings as on Desktop: same index, ranking, normalization and cap.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-007 Settings render without layout shift

**What:** Settings show what the client already knows at once, so nothing moves when the server answers.

**Behavior:**

- The Account tab opens with the cached profile (display name and avatar) and the cached server capabilities (`m.change_password`, `m.3pid_changes`, `m.set_displayname`, `m.set_avatar_url`), then refetches them; a missing capability means allowed, as the spec says.
- Email addresses, phone numbers and the account management page URL load as the client starts, and the URL again each time the tab opens. Guests and low-bandwidth mode skip the load at start; email and phone only load where `UIFeature.ThirdPartyID` is on. A reload keeps the previous list and URL while loading and when it fails; the error state shows only when there is nothing to show.
- Preferences shows the current language before the list of languages loads, and the desktop app's spell check state as it last was (on by default) until the desktop app answers; a change made meanwhile wins over the late answer.
- The message layout and font size previews show the user's own name and avatar from the start.
- Voice & video opens with the media devices the app already listed (TL-SET-020).
- An avatar's thumbnail is used from the first render, so a photo never replaces the letter avatar after a moment.

**Data and interop:** Local storage `mx_spell_check` (`{enabled, languages}`, desktop only). Server calls are Element's (`GET /account/3pid`, the auth metadata's `account_management_uri`, `GET /capabilities`), only made at different times.

**Desktop reference:**

- Code: [OwnAccount.ts](../apps/web/src/telement/settings/OwnAccount.ts), [useOwnProfile.ts](../apps/web/src/telement/settings/useOwnProfile.ts), [AccountUserSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/user/AccountUserSettingsTab.tsx), [PreferencesUserSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/user/PreferencesUserSettingsTab.tsx), [mediaDevices.ts](../apps/web/src/telement/media/mediaDevices.ts).
- TELEMENT.md: [Colors, type and components](../TELEMENT.md#colors-type-and-components) › Nothing moves once the server answers.
- Tests: [OwnAccount.test.ts](../apps/web/src/telement/settings/OwnAccount.test.ts), [AccountUserSettingsTab.test.tsx](../apps/web/src/components/views/settings/tabs/user/AccountUserSettingsTab.test.tsx), [PreferencesUserSettingsTab.test.tsx](../apps/web/src/components/views/settings/tabs/user/PreferencesUserSettingsTab.test.tsx).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-008 Settings button opens Settings; Quick settings removed

**What:** The gear at the bottom of the space panel opens Settings directly; Element's Quick settings popup is gone.

**Behavior:**

- The space panel's gear button, labelled "Settings" (beside its icon when the panel is expanded, as a tooltip when it is collapsed), opens Settings on its default tab.
- The popup held "All settings", "Developer tools" (in developer mode) and the theme switcher. Themes are in Settings › Appearance (TL-SET-013); developer tools stay reachable with the `/devtools` command.

**Data and interop:** None (local presentation only).

**Desktop reference:**

- Code: [QuickSettingsButton.tsx](../apps/web/src/components/views/spaces/QuickSettingsButton.tsx).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Settings button.
- Tests: [QuickSettingsButton.test.tsx](../apps/web/src/components/views/spaces/QuickSettingsButton.test.tsx).

**On phones:**

- Settings is one step from the app's root, with no quick settings sheet and no theme switcher outside Appearance.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-009 Account profile header

**What:** The Account tab opens with a header like Telegram's: the photo, the name with a pencil to edit it, the Matrix ID, and a red Sign out row.

**Behavior:**

- Layout: a 64px photo 16px from the card's top and start, then 16px after it the display name as a 20px semibold title on one line (cut short with an ellipsis; the Matrix ID when there is no name), over the Matrix ID in 13px secondary text 2px under it, both centered on the photo. The Matrix ID breaks anywhere rather than running past the card and is followed 4px later by a 28px copy button ("Copy", then "Copied!"); screen readers call the line "Username".
- The photo: round, with a 24px accent badge holding a 16px white camera in its corner (hovered: the accent's hovered step), ringed 2px in the card's color. The badge ("Open avatar menu") opens a "Set profile picture" menu with "Upload file" and, when there is a photo, "Remove". It is disabled when the server forbids avatar changes (`m.set_avatar_url`).
- The user's status (TL-SEC-011) sits 16px under the Matrix ID.
- A 36px pencil with a 20px icon ends the header, tooltip "Edit name"; there is none when the server forbids name changes (`m.set_displayname`).
- Editing: the pencil turns the name into a field labelled "Display name", with Save and Cancel buttons, focused with the caret at the end. Enter saves, or closes the field when nothing changed; Escape cancels without closing the dialog; leaving an unchanged field closes it. Focus goes back to the pencil, except when focus itself left the field. While saving it says "Updating...". If saving fails the field stays focused and says "Unable to set display name" under it. After a save the new name shows at once, before the server's echo.
- The name follows profile changes from other devices; a name being typed is kept.
- "Manage account" (Element's primary button with its pop-out icon) shows under the header only when the homeserver has an account management page. A red "Sign out" row with its 20px icon ends the card, 16px under what is above it (TL-SEC-004).
- Help under the card: "This is how you appear to others on the app.", or "Your account is managed separately by an identity provider and so some of your personal information can't be changed here." when the name or photo can't be changed.
- Right-to-left mirrors the header. In a narrow dialog the name stays beside the photo, cut short.

**Data and interop:** Element's: the display name through `PUT /_matrix/client/v3/profile/{userId}/displayname` and the photo through a media upload then `PUT …/profile/{userId}/avatar_url`. Other clients see a normal profile change.

**Settings:** Server capabilities `m.set_displayname` and `m.set_avatar_url`. String `telement|profile_header|edit_name` ("Edit name").

**Desktop reference:**

- Code: [ProfileHeaderView.tsx](../packages/shared-components/src/telement/settings/ProfileHeaderView/ProfileHeaderView.tsx), [ProfileHeaderViewModel.ts](../apps/web/src/viewmodels/telement/settings/ProfileHeaderViewModel.ts), [UserProfileSettings.tsx](../apps/web/src/components/views/settings/UserProfileSettings.tsx), [AvatarSetting.tsx](../apps/web/src/components/views/settings/AvatarSetting.tsx).
- TELEMENT.md: [Colors, type and components](../TELEMENT.md#colors-type-and-components) › The account's profile.
- Tests: [ProfileHeaderView.test.tsx](../packages/shared-components/src/telement/settings/ProfileHeaderView/ProfileHeaderView.test.tsx), [ProfileHeaderViewModel.test.ts](../apps/web/src/viewmodels/telement/settings/ProfileHeaderViewModel.test.ts), [UserProfileSettings.test.tsx](../apps/web/src/components/views/settings/UserProfileSettings.test.tsx), [account-user-settings-tab.spec.ts](../apps/web/playwright/e2e/settings/account-user-settings-tab.spec.ts).
- Stories: Telement/Settings/ProfileHeaderView.

**On phones:**

- The header tops the Settings screen. It may follow the platform's Telegram (a large centered photo on iOS, a collapsing header on Android) as long as the photo, its menu, the name, the Matrix ID with copy, and Sign out are there.
- The photo menu offers the camera, the photo library and Remove.
- The name is edited in place or on an Edit screen with Save and Cancel, by the same rules.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-010 Email addresses, phone numbers and account deletion

**What:** Email addresses and phone numbers are settings rows, added from a row that opens a form and removed after a confirmation; Deactivate account is a red row.

**Behavior:**

- Groups on the Account tab, under the profile: "Email addresses" and "Phone numbers" (only with `UIFeature.ThirdPartyID`, and hidden when the account has a management page and the server forbids changes); "Account" with the password change form and "Set a new account password…" as help (only while the server allows password changes, `m.change_password`); then Deactivate account (only with `UIFeature.Deactivate` and when the account has no management page).
- Each address is a 44px row: the address at the start (a phone number with a "+" added, as the server stores it without), a red Remove at its end. A long address breaks rather than running under the button. Buttons are disabled when the server forbids changes (`m.3pid_changes`).
- Adding: an accent row with a plus icon, "Add email address" or "Add phone number", opens the form with its field focused and Cancel (outline) and Add (primary) buttons 8px apart, 16px under the card's top and 12px over its bottom. It closes on Cancel and once the address is verified, and returns focus to the row. While verifying, the new address shows as a 52px row with "Unverified" under it, over Element's instructions ("We've sent you an email to verify your address…" with Cancel and Continue; for a phone, the code field with Cancel and Continue).
- Removing asks in a 400px confirmation dialog titled "Remove %(email)s?" or "Remove %(phone)s?", saying "This email address will no longer be linked to your account. You won't be able to use it to reset your password." or "This phone number will no longer be linked to your account.", with Cancel and a red Remove. An error opens Element's error dialog.
- The identity server's discovery lists (Security & privacy) use the same rows with Share in the accent or Revoke in red, and show nothing when empty (TL-SEC-010).
- Deactivate account: a red row alone on its card, with "Deactivating your account is a permanent action — be careful!" as help. The deactivation dialog's red action sits at its footer's end (TL-FND-037).

**Data and interop:** Element's: `GET /account/3pid`, `POST /account/3pid/add` (with user-interactive auth), `POST /account/3pid/delete`, the request-token endpoints, `POST /account/deactivate`; capability `m.3pid_changes`. Strings `telement|settings|remove_email_description`, `telement|settings|remove_msisdn_description`.

**Desktop reference:**

- Code: [AddRemoveThreepids.tsx](../apps/web/src/components/views/settings/AddRemoveThreepids.tsx), [UserPersonalInfoSettings.tsx](../apps/web/src/components/views/settings/UserPersonalInfoSettings.tsx), [AccountUserSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/user/AccountUserSettingsTab.tsx).
- TELEMENT.md: [Colors, type and components](../TELEMENT.md#colors-type-and-components) › A row's own buttons.
- Tests: [AddRemoveThreepids.test.tsx](../apps/web/src/components/views/settings/AddRemoveThreepids.test.tsx), [AccountUserSettingsTab.test.tsx](../apps/web/src/components/views/settings/tabs/user/AccountUserSettingsTab.test.tsx), [account-user-settings-tab.spec.ts](../apps/web/playwright/e2e/settings/account-user-settings-tab.spec.ts).

**On phones:**

- With next-generation auth (TL-SEC-001), "Manage account" opens the account page in a browser sheet inside the app.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-011 Notifications tab: Off, Silent, On

**What:** The notification grid's columns read Off, Silent and On, where On makes a sound; the rest of the tab is settings cards and rows.

**Behavior:**

- The columns are Element's push rule states relabeled: Off is `VectorState.Off`, Silent is `VectorState.On` (notify, no sound), On is `VectorState.Loud` (notify with sound). Upstream named them Off, On and Noisy.
- The grid's categories are group labels above their cards: "Global", "Mentions and keywords", "Other"; the column names are the card's first row and name each radio for screen readers. The keyword field sits 16px under the table, and the card ends 16px under the field or the keyword chips.
- Order on the tab: the toggles' card; "Rooms with their own setting" (TL-SET-012); the Global, Mentions and keywords and Other cards; Notification targets; the room list activity toggles; Mark all as read. While account notifications are off (the `.m.rule.master` rule enabled), the toggles' card holds only its first toggle, and the exceptions row, the three cards and the targets are hidden.
- Toggles: "Enable notifications for this account", "Enable notifications for this device", "Enable desktop notifications for this device", "Show message in desktop notification" (upstream let it change while desktop notifications are off), "Enable audible notifications for this device", and "Enable email notifications for <address>" per email address. On a card of their own: "Show all activity in the room list (dots or number of unread messages)", "Consider all new activity as an unread message" and "In the Other threads tab, only show notifications".
- "Notification targets": the devices and emails that get push notifications are disabled value rows: the device's name (or the app's, without one) with the app's name at the end. The group is hidden when there are none.
- "Mark all as read" is an accent text row alone on its card, disabled while it works, and shows only while some room has unread messages.
- The labs notification settings (`feature_notification_settings2`) follow the same rules, with a red "Reset to default settings" row after "Mark all as read"; the banner's link takes the accent's step for gray (TL-FND-023).

**Data and interop:** Push rules in the `m.push_rules` account data, written exactly as Element writes them; only the labels changed, so Element Web and other clients show the same choices under their own names. Every action list that notifies without highlighting ends in `{"set_tweak": "highlight", "value": false}`. A rule whose state has no actions is disabled (`enabled: false`); otherwise its actions are set and it is enabled. The same actions go to the rule's synced rules (`.m.rule.is_user_mention` with `.m.rule.contains_user_name`, `.m.rule.is_room_mention` with `.m.rule.roomnotif`, the poll rules with the message rules).

- Off: disabled for the mention rules, `.m.rule.invite_for_me`, `.m.rule.call` and `.m.rule.tombstone`; `["dont_notify"]` for `.m.rule.message`, `.m.rule.encrypted`, `.m.rule.room_one_to_one`, `.m.rule.encrypted_room_one_to_one` and `.m.rule.suppress_notices`.
- Silent (`VectorState.On`): `["notify", {"set_tweak": "highlight", "value": false}]`, except `.m.rule.suppress_notices`, which Silent disables.
- On (`VectorState.Loud`):
    - messages, encrypted messages, one-to-one rooms, invites and bot notices: `["notify", {"set_tweak": "sound", "value": "default"}, {"set_tweak": "highlight", "value": false}]`;
    - the user's display name and Matrix ID (`.m.rule.contains_display_name`, `.m.rule.contains_user_name`, `.m.rule.is_user_mention`): `["notify", {"set_tweak": "sound", "value": "default"}, {"set_tweak": "highlight"}]`;
    - `@room` (`.m.rule.roomnotif`, `.m.rule.is_room_mention`) and room upgrades (`.m.rule.tombstone`): `["notify", {"set_tweak": "highlight"}]`, with no sound;
    - calls (`.m.rule.call`): `["notify", {"set_tweak": "sound", "value": "ring"}, {"set_tweak": "highlight", "value": false}]`.
- Keywords are one `content` rule per keyword, changed together: Off disables them, Silent enables them with the actions above, On with the default sound and a highlight.

Device-level settings stay local: `deviceNotificationsEnabled`, `notificationsEnabled`, `notificationBodyEnabled`, `audioNotificationsEnabled`, `Notifications.showbold`, `Notifications.activityIsUnread`, `Notifications.tac_only_notifications`. Email notifications are `email` pushers (`POST /pushers/set`), as in Element.

**Settings:** `notificationBodyEnabled` is disabled while `notificationsEnabled` is off. String `telement|settings|notification_silent` ("Silent").

**Desktop reference:**

- Code: [Notifications.tsx](../apps/web/src/components/views/settings/Notifications.tsx), [NotificationSettings2.tsx](../apps/web/src/components/views/settings/notifications/NotificationSettings2.tsx), [NotificationTargets.tsx](../apps/web/src/telement/settings/NotificationTargets.tsx), [NotificationControllers.ts](../apps/web/src/settings/controllers/NotificationControllers.ts), [StandardActions.ts](../apps/web/src/notifications/StandardActions.ts) (upstream).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Settings tabs.
- Tests: [Notifications.test.tsx](../apps/web/src/components/views/settings/Notifications.test.tsx), [NotificationSettings2.test.tsx](../apps/web/src/components/views/settings/notifications/NotificationSettings2.test.tsx), [SettingsGroups.test.browser.ts](../apps/web/src/telement/SettingsGroups.test.browser.ts).

**On phones:**

- Whether a notification makes a sound follows the sound tweak in the rule's actions.
- A screen with defaults per kind of chat may replace the grid, as long as it writes the same rules.
- "Show message in desktop notification" becomes hiding the message's content in notifications.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-012 Rooms with their own notification setting

**What:** Telegram's notification Exceptions: a row on the Notifications tab lists the rooms whose notification level isn't the default, so a muted room can be found. Element has no such list.

**Behavior:**

- The row: "Rooms with their own setting" with the number of such rooms and a right chevron at its end, alone on its card. It shows only while account notifications are on and at least one chat has a level other than the default. Chats are the joined rooms the chat list can show: no spaces, sticker pack rooms (TL-LST-023) or old versions of an upgraded room the user has joined. It recounts when push rules change and when rooms are joined or left.
- It opens a 640px dialog with the same title, listing the rooms by name as person rows (TL-SET-004) with their level as the value. The level menu offers Default (`all_messages`), All messages (`all_messages_loud`), Mentions and keywords (`mentions_only`) and Mute (`mute`), as the room's settings and the room list's Notifications submenu do (TL-LST-014). A change applies at once.
- A room set back to Default stays in the list until the dialog closes, so the list doesn't move under the pointer.
- Unlike Telegram's phone apps, there is one list for every kind of chat and no "Add an exception" button: rooms get their level from their own menus.

**Data and interop:** Element's per-room push rules in `m.push_rules`: Mute is an `override` rule with id = room ID, an `event_match` condition on `room_id`, and `["dont_notify"]`; Mentions and keywords is a `room` rule with `["dont_notify"]`; All messages is a `room` rule with `["notify", {"set_tweak": "sound", "value": "default"}]`; Default removes them. Other clients see the same per-room settings.

**Settings:** String `telement|settings|notification_exceptions` ("Rooms with their own setting").

**Desktop reference:**

- Code: [RoomNotificationExceptionsRow.tsx](../apps/web/src/telement/settings/RoomNotificationExceptionsRow.tsx), [RoomNotificationExceptionsDialog.tsx](../apps/web/src/telement/settings/RoomNotificationExceptionsDialog.tsx), [RoomNotifs.ts](../apps/web/src/RoomNotifs.ts) (upstream).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Settings search and exceptions.
- Tests: [RoomNotificationExceptions.test.tsx](../apps/web/src/telement/settings/RoomNotificationExceptions.test.tsx).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-013 Appearance tab

**What:** Appearance holds the theme, the chat wallpaper, the message layout, the font size and the image size, its choices drawn as cards and pills.

**Behavior:**

- Groups in order: Theme; Chat wallpaper (TL-SET-015); Message layout; the font size slider (TL-SET-014), without a group label; "Show advanced" / "Hide advanced", an accent text row (only with `UIFeature.AdvancedSettings`) revealing "Use bundled emoji font", "Use a system font" and "System font name"; Image size in the timeline.
- Theme: "Match system theme" toggle (where the system has a theme), then pills for Light, Dark and High contrast (the light high contrast theme). Each pill is 44px with the 20px radio 12px from its top, bottom and start and the label 12px after it. Each is drawn in the colors of the theme it offers (upstream), and all are disabled while Match system theme is on.
- Message layout: three cards one under another, 16px apart, each spanning the group's card: Modern (group), Message bubbles (bubble) and IRC (experimental). Each has a 44px header (radio 12px from its top and start, then the name, a 1px line under it) over a preview message ("Hey you. You're the best!") with the user's own name and photo (from the first render), the user's own bubble at the end in the bubble layout. "Show compact text and messages" follows, disabled while another layout is chosen; its hint "Modern layout must be selected to use this feature." shows only then, in secondary text, 5.2:1 on the light card and 5.7:1 on the dark one.
- Image size in the timeline: two equal cards side by side (Default and Large), a 44px header over a drawing of the size.
- Pills and cards are clickable all over, with the rows' hover and pressed fills over their own, none while disabled; the keyboard ring goes around the whole card, 1px outside it. Unselected ones have a 1px `border-interactive-primary` outline, 3:1 or more against the card; the selected one has a 2px accent ring over its edge. Layout and image size cards are rounded 8px.
- Switching theme repaints in one frame (TL-FND-046).

**Data and interop:** Element's settings, at Element's levels. `theme` and `layout` are written to the device, but read from the account if another client set them there.

**Settings:** `theme` (device: light, dark, light-high-contrast; default light), `use_system_theme` (device, default true), `layout` (device; default bubble, TL-SET-026), `useCompactLayout` (device), `Images.size` (account: normal, large), `useBundledEmojiFont`, `useSystemFont`, `systemFont`.

**Desktop reference:**

- Code: [AppearanceUserSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/user/AppearanceUserSettingsTab.tsx), [ThemeChoicePanel.tsx](../apps/web/src/components/views/settings/ThemeChoicePanel.tsx), [LayoutSwitcher.tsx](../apps/web/src/components/views/settings/LayoutSwitcher.tsx), [ImageSizePanel.tsx](../apps/web/src/components/views/settings/ImageSizePanel.tsx).
- TELEMENT.md: [Colors, type and components](../TELEMENT.md#colors-type-and-components) › Choices in settings; [Radius and spacing](../TELEMENT.md#radius-and-spacing).
- Tests: [ThemeChoicePanel.test.tsx](../apps/web/src/components/views/settings/ThemeChoicePanel.test.tsx), [LayoutSwitcher.test.tsx](../apps/web/src/components/views/settings/LayoutSwitcher.test.tsx), [LayoutSwitcher.test.browser.ts](../apps/web/src/components/views/settings/LayoutSwitcher.test.browser.ts), [ImageSizePanel.test.tsx](../apps/web/src/components/views/settings/ImageSizePanel.test.tsx), [appearance-user-settings-tab.spec.ts](../apps/web/playwright/e2e/settings/appearance-user-settings-tab/appearance-user-settings-tab.spec.ts).

**On phones:**

- While the theme matches the system, the app also follows the system's high contrast setting.
- Bubbles are the default layout; whether to offer Modern and IRC is a product decision.
- Image size keeps its two cards, Default and Large, if the timeline supports both.
- The font options don't apply.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-014 Font size slider

**What:** The font size is Telegram's Text Size slider between a small and a large "A", over a preview message, applied when the slider is let go.

**Behavior:**

- The row: "Font size" at the start and the value at the end in secondary text with digits of one width, over a slider across the card between a small "A" (13px) and a large "A" (20px) in secondary text.
- Steps, in px: 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36 (19 steps). The browser's default size is labelled "%(fontSize)s (default)", such as "16 (default)".
- Dragging shows each step in the row's value and scales only the preview message; the app takes the size where the slider is let go, or after a key moves it (the arrow keys, Page Up, Page Down, Home and End). Letting go where it was applies nothing. If applying fails the slider returns to the applied size. A size set elsewhere moves the slider.
- A size that isn't a step, such as one an older version set, keeps its value and shows the slider at the nearest step until the user moves it.
- The track is 4px and pill-shaped: accent up to the 16px accent thumb (hovered: the accent's hovered step), the off-switch gray after it. Screen readers read the value's text.
- The preview is a message in the current layout with the user's name and photo, rounded 8px like the layout cards (TL-SET-013).

**Data and interop:** `fontSizeDelta` (device level) = chosen size − the browser's default size; never synced.

**Settings:** `fontSizeDelta` (device, default 0). Removed: `useCustomFontSize` ("Use custom size"), with Element's dropdown of sizes.

**Desktop reference:**

- Code: [FontSizeViewModel.ts](../apps/web/src/viewmodels/telement/settings/FontSizeViewModel.ts), [SliderRowView.tsx](../packages/shared-components/src/telement/settings/SliderRowView/SliderRowView.tsx), [FontScalingPanel.tsx](../apps/web/src/components/views/settings/FontScalingPanel.tsx), [FontWatcher.ts](../apps/web/src/settings/watchers/FontWatcher.ts).
- TELEMENT.md: [Colors, type and components](../TELEMENT.md#colors-type-and-components) › The font size.
- Tests: [FontSizeViewModel.test.ts](../apps/web/src/viewmodels/telement/settings/FontSizeViewModel.test.ts), [SliderRowView.test.tsx](../packages/shared-components/src/telement/settings/SliderRowView/SliderRowView.test.tsx), [FontScalingPanel.test.browser.ts](../apps/web/src/components/views/settings/FontScalingPanel.test.browser.ts).
- Stories: Telement/Settings/SliderRowView.

**On phones:**

- The app follows the system's text size first; the slider is a factor on top of it, kept per device, with the same number of steps around the system's size, or with 16px mapped to it.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-015 Chat wallpaper picker

**What:** Settings › Appearance offers six chat wallpapers as tiles previewing each in the current theme; None is the default, and the choice is kept per device.

**Behavior:**

- Group label "Chat wallpaper", help under the card: "Behind the messages in every chat, in the message bubbles layout. Each one has a light and a dark version. High contrast themes don't show them."
- Tiles, in order: Blue, Meadow, Lavender, Peach, Pattern only, None. Each is 84px wide: a 112px preview with 8px corners and the name 8px under it; tiles 12px apart in a row, rows 16px apart.
- The previews draw each wallpaper as the timeline would in the current theme, on the timeline's own color, with the pattern tile at 320px so several doodles show; a hairline keeps a pale preview apart from the card. None shows a 28px block icon in the tertiary icon color.
- It is one radio group named "Chat wallpaper", so the arrow keys move the choice. The chosen tile has a 2px accent outline 2px outside the preview and a 20px accent check ringed in white in its corner; the keyboard ring goes around the whole tile.
- Choosing applies at once (put back on failure) and follows changes made elsewhere on the device.
- Wallpapers show only in the message bubbles layout and never in high contrast or forced colors; how they are drawn, their motion and readability are TL-TML-031 and TL-TML-032.
- There are no per-chat wallpapers; they would need account data of Telement's own.

**Data and interop:** A device setting, not synced; other clients and devices don't see it. Preset colors (light: four gradient colors blended with the pattern at strength 0.5; dark: the pattern cut out of a fill so the doodles show the gradient at 0.7):

- Blue: light #d9e8f7, #9fc3ea, #c9def3, #b4cbe9; dark #1c3a5c, #2b5784, #12263d, #3d6a97 on the page color.
- Meadow (Telegram's default): light #dbddbb, #6ba587, #d5d88d, #88b884; dark #4f5bd5, #962fbf, #dd6cb9, #fec496 on #000000 at 0.5.
- Lavender: light #e6def6, #c4b3ec, #ddd2f3, #b9a6e8; dark #3a2d5c, #5a4390, #241b3d, #6d58a8 on the page color.
- Peach: light #fbe3d0, #f2bc9b, #f8d8c3, #eeaa86; dark #5c3a2d, #8f5a43, #3d241b, #a86d58 on the page color.
- Pattern only: the page color with the pattern in #000000 at 0.07 (light) or #ffffff at 0.05 (dark).

The pattern is Telegram Web A's `pattern.svg` under GPL-3.0-or-later with a notice (TL-TML-031).

**Settings:** `ChatWallpaper.preset` (device level only, default `none`; values `blue`, `meadow`, `lavender`, `peach`, `pattern`, `none`; any other stored value reads as `none`). Strings `telement|settings|chat_wallpaper`, `telement|settings|chat_wallpaper_description`, `telement|wallpaper|*`.

**Desktop reference:**

- Code: [presets.ts](../packages/shared-components/src/telement/wallpaper/presets.ts), [ChatWallpaperPickerView.tsx](../packages/shared-components/src/telement/wallpaper/ChatWallpaperPickerView/ChatWallpaperPickerView.tsx), [ChatWallpaperPanel.tsx](../apps/web/src/telement/settings/ChatWallpaperPanel.tsx), [ChatWallpaperPickerViewModel.ts](../apps/web/src/viewmodels/telement/settings/ChatWallpaperPickerViewModel.ts).
- TELEMENT.md: [Chat wallpapers](../TELEMENT.md#chat-wallpapers).
- Tests: [ChatWallpaperPickerView.test.tsx](../packages/shared-components/src/telement/wallpaper/ChatWallpaperPickerView/ChatWallpaperPickerView.test.tsx), [presets.test.ts](../packages/shared-components/src/telement/wallpaper/presets.test.ts), [ChatWallpaperPickerViewModel.test.ts](../apps/web/src/viewmodels/telement/settings/ChatWallpaperPickerViewModel.test.ts), [ChatWallpaper.test.browser.ts](../apps/web/src/telement/ChatWallpaper.test.browser.ts), [wallpapers.spec.ts](../apps/web/playwright/e2e/wallpapers/wallpapers.spec.ts).
- Stories: Telement/Settings/ChatWallpaperPickerView.

**On phones:**

- The picker is a "Chat wallpaper" row with the chosen name as its value, opening a grid of the six tiles, or the tiles in a row that scrolls sideways on the Appearance screen.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-016 Custom and legacy themes removed

**What:** Only the light, dark and light high contrast themes remain; Element's custom and legacy themes are gone.

**Behavior:**

- With the system asking for more contrast, light becomes light high contrast and dark becomes dark high contrast, as upstream.
- Removed: custom themes from config (`setting_defaults.custom_themes`), the developer tools' Custom themes page, and the `legacy-light` and `legacy-dark` themes.
- A `theme` that no longer exists (`custom-<name>`, `legacy-light`, `legacy-dark`) shows as light; the stored value isn't rewritten.

**Data and interop:** The `theme` setting may come from `im.vector.web.settings` if Element Web wrote it there; Element Web on the same account can still pick a custom theme. Telement never writes the removed values.

**Settings:** Removed `custom_themes`. `theme` values: `light`, `dark`, `light-high-contrast`; fallback `light`.

**Desktop reference:**

- Code: [theme.ts](../apps/web/src/theme.ts), [ThemeController.ts](../apps/web/src/settings/controllers/ThemeController.ts), [ThemeWatcher.ts](../apps/web/src/settings/watchers/ThemeWatcher.ts).
- TELEMENT.md: [Colors, type and components](../TELEMENT.md#colors-type-and-components) › Themes.
- Tests: [ThemeController.test.ts](../apps/web/src/settings/controllers/ThemeController.test.ts), [theme.test.ts](../apps/web/src/theme.test.ts).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-017 Settings › Stickers tab

**What:** A tab like Telegram's Stickers and Emoji settings: suggestion and looping switches, then the user's sticker packs, to create, import, remove and reorder.

**Behavior:**

- Groups: "Suggestions" with "Suggest stickers by emoji" and its help "Shows your matching stickers above the composer while you type emoji."; "Animation" with "Loop animated stickers", off and disabled under reduced motion with "Off while your system is set to reduce motion." (TL-FND-053); "Sticker packs" with the help "Drag a pack to change its place in the Stickers tab, or use Alt and the arrow keys."
- The pack list card starts with rows, one under another:
    - "Create a pack", an accent row with a plus icon, opening the pack editor (TL-STK-011).
    - "Import from your Telegram account" with "Sign in to import your stickers and saved GIFs." under it, only in the desktop app where the media helper and Telegram credentials make it available (TL-TGM-001).
    - "Import a zip from @stickerszipbot" with "Send a sticker to @stickerszipbot in Telegram, then import the zip it sends you.", the bot's name a link to https://t.me/stickerszipbot; the row picks a `.zip` (TL-TGM-005). Both import rows have accent labels and a download icon.
- Each pack is a 52px row with a 36px icon (round for a room's pack; a sticker placeholder when it can't be read), its name and a second line: "24 stickers", "16 stickers · Shared" for a pack the user made and shares, "10 stickers · From Ana" for a copy or a pack in another room, or "This pack is in a room you're not in." for one that can't be read. Clicking a pack opens its preview sheet (TL-STK-008), which for a pack the user made has Edit pack and a menu to share and delete it; an unreadable one doesn't open.
- The text button at a pack's end: Delete (red, the user's own packs, after a confirmation), Remove (others' packs, copies, unreadable packs; a toast, no confirmation), or "Move to Telement's packs" for the legacy pack (shown as "From other apps"; TL-STK-006). One action runs at a time, and every pack's button is disabled meanwhile. Screen readers hear the action and the pack's name.
- Reordering: drag a pack, move the focused pack with Alt and the up or down arrow, or choose Move up or Move down in its right-click menu (TL-FND-052). The new order shows at once; on failure the old order comes back with "Couldn't move the pack". The legacy pack doesn't move.
- The Stickers tab of the composer drawer shows the packs in this order (TL-STK-003).

**Data and interop:** Reordering writes MSC4377 order strings (`com.enovale.msc4377.order`, zero-padded indexes) into both enabled-pack lists, `m.image_pack.rooms` and `im.ponies.emote_rooms`, keeping other keys (TL-DAT-002, P0). The switches are account settings in `im.vector.web.settings`.

**Settings:** `Stickers.suggestByEmoji` (account, default true); `Stickers.loopAnimated` (account, default true, forced off under reduced motion).

**Desktop reference:**

- Code: [StickersUserSettingsTab.tsx](../apps/web/src/telement/settings/StickersUserSettingsTab.tsx), [StickerPacksSettingsViewModel.ts](../apps/web/src/viewmodels/telement/stickers/StickerPacksSettingsViewModel.ts), [StickerPackListView.tsx](../packages/shared-components/src/telement/stickers/StickerPackListView/StickerPackListView.tsx).
- TELEMENT.md: [Stickers pane](../TELEMENT.md#stickers-pane) › Settings › Stickers.
- Tests: [StickerPacksSettingsViewModel.test.ts](../apps/web/src/viewmodels/telement/stickers/StickerPacksSettingsViewModel.test.ts), [StickerPackListView.test.tsx](../packages/shared-components/src/telement/stickers/StickerPackListView/StickerPackListView.test.tsx), [stickers.spec.ts](../apps/web/playwright/e2e/stickers/stickers.spec.ts).
- Stories: Telement/Stickers/StickerPackListView.

**On phones:**

- Packs are reordered with drag handles, with Move up and Move down as screen reader actions in place of Alt and the arrows.
- The Telegram account import is Desktop's only; the zip import uses the system's file picker.
- Telegram's phone apps offer three values for sticker suggestions (all sets, my sets, none); Telement keeps one switch.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-018 Sidebar tab

**What:** The spaces to show in the space bar are switches (upstream: checkboxes), and "Show all rooms" lives only here.

**Behavior:**

- One group, "Spaces to show", with Element's help under the card ("Spaces are ways to group rooms and people. Alongside the spaces you're in, you can use some pre-built ones too.").
- Switches, each described under its label and starting with the space bar's icon (except "Show all rooms"):
    - Home: "Home is useful for getting an overview of everything." As upstream, it can't be turned off while on (shown disabled).
    - "Show all rooms", under Home (TL-SET-003): "Show all your rooms in Home, even if they're in a space."
    - "Rooms outside of a space": "Group all your rooms that aren't part of a space in one place."
    - "Video rooms and conferences", only with the `feature_video_rooms` lab.
- This Element release has no Favourites or People meta-spaces, so neither has a switch.

**Data and interop:** Element's account settings in `im.vector.web.settings`: `Spaces.enabledMetaSpaces` (`{"home-space": true, "orphans-space": …, "video-rooms-space": …}`, default `{"home-space": true}`) and `Spaces.allRoomsInHome` (default false). An app that doesn't show them leaves the stored values untouched.

**Settings:** `Spaces.enabledMetaSpaces`, `Spaces.allRoomsInHome` (account).

**Desktop reference:**

- Code: [SidebarUserSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/user/SidebarUserSettingsTab.tsx).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Sidebar, Preferences.
- Tests: [SidebarUserSettingsTab.test.tsx](../apps/web/src/components/views/settings/tabs/user/SidebarUserSettingsTab.test.tsx).

**On phones:**

- Phones have no space bar. "Show all rooms" decides whether the unfiltered chat list includes rooms that are in spaces, and "Rooms outside of a space" is a filter or an entry among the spaces. If neither fits the app's navigation, the screen is left out.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-019 Preferences tab

**What:** Preferences keeps Element's settings in tidier groups, without the privacy settings.

**Behavior:**

- Groups in order:
    - Language: "Application language", a value row listing each language in its own name, also found by its name in the user's language; "Allow spell check" and, except on macOS, the spell check languages as 44px rows with a red Remove (desktop only). Help: "The app will reload after selecting another language", which it does.
    - Start-up and window behavior (desktop only, shown when any of its settings can be set): "Open Telement when you log in to your computer" (a value row: Yes, No, Minimized), "Show tray icon and minimize window to it on close", "Enable hardware acceleration (restart Telement to take effect)", "Prevent the window contents from being captured by other apps", "Always show the window menu bar" (Windows and Linux), "Warn before quitting".
    - Keyboard shortcuts: Ctrl/Cmd+Enter to send (moved from Composer), with Element's link to the Keyboard tab as help.
    - Displaying time: "Time zone" (upstream "Set timezone"), a value row ("Browser default (<zone>)" first, stored as an empty `userTimezone`, then every IANA time zone by its id), then "Show timestamps in 12 hour format".
    - Composer, Code blocks, Link previews, Images, GIFs and videos ("Autoplay GIFs", "Autoplay video messages"), Timeline, Room directory: Element's settings, minus the removed ones.
    - Advanced (upstream "General"): "Prompt before sending invites to potentially invalid matrix IDs", the autocomplete delay and the two read marker lifetime fields.
- Moved out: Presence, Moderation and safety and "Publish time zone on public profile" to Security & privacy (TL-SET-021); "Show all rooms in Home", the only setting of Spaces, to Sidebar (TL-SET-018). Removed settings, the whole Room list group among them: TL-SET-026.

**Data and interop:** Element's settings and levels, unchanged. `language` (device), `userTimezone` (device); desktop toggles at the platform level (stored by Telement Desktop, not in the web app).

**Settings:** Desktop: `Electron.autoLaunch` (`enabled`, `minimised`, `disabled`; default `disabled`), `Electron.showTrayIcon` (true), `Electron.enableHardwareAcceleration` (true), `Electron.enableContentProtection` (false), `Electron.alwaysShowMenuBar` (false), `Electron.warnBeforeExit` (true), all `SettingLevel.PLATFORM`.

**Desktop reference:**

- Code: [PreferencesUserSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/user/PreferencesUserSettingsTab.tsx), [SpellCheckSettings.tsx](../apps/web/src/components/views/settings/SpellCheckSettings.tsx), [settings.ts](../apps/desktop/src/settings.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Preferences.
- Tests: [PreferencesUserSettingsTab.test.tsx](../apps/web/src/components/views/settings/tabs/user/PreferencesUserSettingsTab.test.tsx), [SpellCheckSettings.test.tsx](../apps/web/src/components/views/settings/SpellCheckSettings.test.tsx), [preferences-user-settings-tab.spec.ts](../apps/web/playwright/e2e/settings/preferences-user-settings-tab.spec.ts).

**On phones:**

- Recommended: language follows the system's per-app language setting. If the app picks it instead, it is a searchable list with each language in its own name.
- "Browser default" becomes the device's time zone.
- Of the desktop toggles only content protection applies: hiding the app's content from screen captures and the app switcher. Spell check is the keyboard's.
- Of Element's other groups, the app shows the settings its timeline and composer support.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-020 Voice & video tab

**What:** Voice & video is grouped by device (microphone, speaker, camera) and calls, each device a value row.

**Behavior:**

- Groups in order:
    - Microphone: the "Device" value row, "Automatically adjust the microphone volume", "Noise suppression", "Echo cancellation"; help "The microphone chosen here is used for voice messages, video messages and legacy calls."
    - Speaker: the "Device" value row; help "The speaker chosen here is used for legacy calls."
    - Camera: the "Device" value row and "Mirror local video feed"; help "The camera chosen here is used for video messages and legacy calls."
    - Calls: "Enable legacy voice/video calls" (only when Element Call is on), then "Allow peer-to-peer for 1:1 calls" and, when it is there, the fallback call assist server option, both indented.
- While legacy calls are off, the speaker row, "Mirror local video feed" and the calls' options stay in place but disabled. Where config allows only Element Call (`element_call.use_exclusively`), only Microphone and the camera's row show.
- Device rows are always there and as tall, showing at once the devices the app already listed (it lists them as Settings opens). An empty kind says "No microphones detected", "No speakers detected" or "No cameras detected". While the browser hides device names the row says "Default device" and an info alert "Allow microphone and camera access" offers Request; a browser that hides the names again keeps the last names.

**Data and interop:** None beyond Element's device settings (chosen device ids and the audio processing switches in local storage), unchanged.

**Settings:** Strings `telement|settings|speaker_description`, `telement|settings|camera_description`; English overrides for the device wording.

**Desktop reference:**

- Code: [VoiceUserSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/user/VoiceUserSettingsTab.tsx), [mediaDevices.ts](../apps/web/src/telement/media/mediaDevices.ts).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Settings tabs, English text.
- Tests: [VoiceUserSettingsTab.test.tsx](../apps/web/src/components/views/settings/tabs/user/VoiceUserSettingsTab.test.tsx), [SettingsRows.test.browser.ts](../apps/web/src/telement/SettingsRows.test.browser.ts).

**On phones:**

- The system picks microphones, speakers and cameras, so the device rows mostly don't apply. The microphone's processing switches stay only if the app's recorder honors them.
- Permissions are asked for at first use (TL-MED-015).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-021 Security & privacy tab

**What:** Every privacy setting is on Security & privacy, first, before message search, advanced options and the integration manager.

**Behavior:**

- Order: Privacy, Message search (upstream: under Encryption), Advanced, Manage integrations (upstream: first).
- Privacy:
    - Presence (moved from Preferences), help "Share your activity and status with others.": "Send read receipts", "Send typing notifications", "Publish time zone on public profile".
    - Moderation and safety (moved from Preferences): "Hide avatars of room and inviter" and the invite rules.
    - Show media in timeline, its own group with its help: Element's media preview choices (TL-MED-009).
    - Discovery: the identity server and the addresses shared with it (TL-SEC-010).
- Message search: Element's event index panel. When the index failed to start (desktop app only), its "Advanced" is an accent disclosure showing the error, and Reset is a red row ending it.
- Advanced: "Ignored users" as 44px rows, the Matrix ID then an accent Unignore (empty: "You have no ignored users."); "Bulk options" with "Accept all %(invitedRooms)s invites" (accent row) and "Reject all %(invitedRooms)s invites" (red row), both disabled while one runs, with a spinner at the end of the running one.
- Manage integrations: its toggle on a card, its texts as help.
- The Ignored users lab tab (`feature_mjolnir`) draws rules as rows with a red Remove, and lists with "View rules" in the accent and a red Unsubscribe.

**Data and interop:** Media previews and invite avatars (`mediaPreviewConfig`): account data `m.media_preview_config`, else `io.element.msc4278.media_preview_config` (TL-MED-009). Element's, unchanged: read receipts and typing (`sendReadReceipts`, `sendTypingNotifications`, account); time zone publishing (`userTimezonePublish`, device; while on, the app writes the chosen or the system's time zone to the profile fields `m.tz` and `us.cloke.msc4175.tz`, and deletes both when turned off); invite rules (`inviteRules`, account data `org.matrix.msc4155.invite_permission_config`); ignored users (`m.ignored_user_list` account data).

**Desktop reference:**

- Code: [SecurityUserSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/user/SecurityUserSettingsTab.tsx), [MediaPreviewAccountSettings.tsx](../apps/web/src/components/views/settings/tabs/user/MediaPreviewAccountSettings.tsx), [EventIndexPanel.tsx](../apps/web/src/components/views/settings/EventIndexPanel.tsx), [MjolnirUserSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/user/MjolnirUserSettingsTab.tsx), [SetIntegrationManager.tsx](../apps/web/src/components/views/settings/SetIntegrationManager.tsx).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Settings tabs.
- Tests: [SecurityUserSettingsTab.test.tsx](../apps/web/src/components/views/settings/tabs/user/SecurityUserSettingsTab.test.tsx), [MediaPreviewAccountSettings.test.tsx](../apps/web/src/components/views/settings/tabs/user/MediaPreviewAccountSettings.test.tsx), [EventIndexPanel.test.tsx](../apps/web/src/components/views/settings/EventIndexPanel.test.tsx), [security-user-settings-tab.spec.ts](../apps/web/playwright/e2e/settings/security-user-settings-tab.spec.ts), [media-preview-settings.spec.ts](../apps/web/playwright/e2e/timeline/media-preview-settings.spec.ts).

**On phones:**

- One "Privacy and security" screen, as in Telegram's phone apps, with the ignored users on a screen of their own.
- Message search shows the state of the app's local index and a reset, if the app has one.
- Integrations and the ban list lab show only if the app has widgets.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-022 Help & about tab

**What:** Help & about has no bug reporting (TL-FND-017), shows Telement's version, credits diff-dom as its license requires, and draws its actions as rows.

**Behavior:**

- Versions: "Telement version: <version>" in Telement's numbering, such as 1.12.37-1 (TL-FND-012), then the crypto version.
- "Check for update" (desktop app only) is an accent row 16px under the versions, its status at the row's end; a ready update's status, which holds a link to install it, and an error, which may be long, go under the row instead (TL-NTF-004).
- Credits add: "The diff-dom library is © Johannes Wilm and other contributors used under the terms of LGPL 3.0. Its license texts are in THIRD-PARTY-LICENSES, and those of other libraries, fonts and data in THIRD-PARTY-NOTICES.txt, in the app's resources folder.", each name a link (TL-FND-013).
- Advanced ends with two rows: "Access token", a disclosure that shows the warning "Your access token gives full access to your account. Do not share it with anyone." and the token in a copyable field (wrapping within the card, selectable), and "Clear cache and reload" as a red row.

**Data and interop:** None (local presentation only).

**Settings:** String `telement|credits|diff_dom`.

**Desktop reference:**

- Code: [HelpUserSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/user/HelpUserSettingsTab.tsx), [UpdateCheckButton.tsx](../apps/web/src/components/views/settings/UpdateCheckButton.tsx).
- TELEMENT.md: [Versions and release tags](../TELEMENT.md#versions-and-release-tags); [Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home).
- Tests: [HelpUserSettingsTab.test.tsx](../apps/web/src/components/views/settings/tabs/user/HelpUserSettingsTab.test.tsx), [SettingsContent.test.browser.ts](../apps/web/src/telement/SettingsContent.test.browser.ts), [help-user-settings-tab.spec.ts](../apps/web/playwright/e2e/settings/help-user-settings-tab.spec.ts).

**On phones:**

- The credits and licenses are those of the app's own dependencies.
- App stores deliver updates, so there is no "Check for update".
- The access token stays behind its disclosure and warning, or moves to a developer screen. "Clear cache and reload" stays a red row if the app can clear its caches.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-023 Room settings tabs

**What:** Room settings put the member's own settings first, then the room's setup, and use value rows and person rows for roles.

**Behavior:**

- Tabs in order: General; Notifications; Security & privacy; People (only with `feature_ask_to_join` on a knock room); Roles & permissions; Stickers (group rooms only, not DMs or spaces; TL-STK-015); Voice & video (unless Element Call is disabled); Bridges (`feature_bridge_state` lab); Advanced (`UIFeature.AdvancedSettings`).
- Upstream's Polls tab is removed; room info's Polls opens the same history (TL-ROM-016).
- General: the room's profile with its photo at the card's start (fields beside it, wrapping under it in a narrow dialog, 16px apart, buttons 16px under them), then "Leave room" as a red row alone on its card when the user is in the room. The addresses moved to Security & privacy (TL-SET-024).
- Notifications: Element's options between separators on a card, the sound's name in regular secondary text with the prompt as a 15px label 8px over "Browse…" (outline button), then the room's "Show media in timeline" (moved from General).
- Security & privacy: Encryption (the "can't be disabled" warning as the toggle's own description), Access (who can join), Room addresses, then "Who can read history?". "Show advanced" is an accent row.
- Roles & permissions:
    - Privileged and muted users are person rows (name over the Matrix ID) with their role as a value. A change applies as soon as it is chosen, after the member info's warnings (demoting oneself; promoting someone to one's own level), and is put back if it fails.
    - Banned users are person rows with "Banned by <name> · Reason: <reason>" on one line under the Matrix ID and a red Unban.
    - Every permission is a value row (roles up to the user's own level, plus "Custom…" for a number; TL-SET-004).
    - Group rooms add "Change sticker packs", which shows the level of `m.room.image_pack` (the room's state default, Moderator unless the room changed it, while unset) and sets the level of both `m.room.image_pack` and `im.ponies.room_emotes` (TL-STK-015). `im.ponies.room_emotes` has no row of its own.
- People, Voice & video and Bridges keep Element's content.
- Advanced: one card, "Room information" ("Space information" in a space): "Internal room ID" (copyable info row), "Room version" (info row), then accent rows "View older messages in <room>" or "View older version of <space>" (no trailing period) and "Upgrade this room to the recommended room version"; the federation note and upgrade warning are help under the card.

**Data and interop:** Element's room state, unchanged (`m.room.power_levels`, `m.room.join_rules`, `m.room.history_visibility`, `m.room.encryption`, `m.room.name`, `m.room.avatar`, `m.room.topic`), plus the sticker packs' power level set under both event names in one `m.room.power_levels` change.

**Desktop reference:**

- Code: [RoomSettingsDialog.tsx](../apps/web/src/components/views/dialogs/RoomSettingsDialog.tsx), [GeneralRoomSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/room/GeneralRoomSettingsTab.tsx), [NotificationSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/room/NotificationSettingsTab.tsx), [SecurityRoomSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/room/SecurityRoomSettingsTab.tsx), [RolesRoomSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/room/RolesRoomSettingsTab.tsx), [AdvancedRoomSettingsTab.tsx](../apps/web/src/components/views/settings/tabs/room/AdvancedRoomSettingsTab.tsx), [PowerLevelSelector.tsx](../apps/web/src/components/views/settings/PowerLevelSelector.tsx), [RoomProfileSettings.tsx](../apps/web/src/components/views/room_settings/RoomProfileSettings.tsx).
- TELEMENT.md: [Behavior changes](../TELEMENT.md#behavior-changes) › Settings tabs; [Colors, type and components](../TELEMENT.md#colors-type-and-components) › People.
- Tests: [RoomSettingsDialog.test.tsx](../apps/web/src/components/views/dialogs/RoomSettingsDialog.test.tsx), [RolesRoomSettingsTab.test.tsx](../apps/web/src/components/views/settings/tabs/room/RolesRoomSettingsTab.test.tsx), [AdvancedRoomSettingsTab.test.tsx](../apps/web/src/components/views/settings/tabs/room/AdvancedRoomSettingsTab.test.tsx), [SettingsGroups.test.browser.ts](../apps/web/src/telement/SettingsGroups.test.browser.ts), [roles-permissions-room-settings-tab.spec.ts](../apps/web/playwright/e2e/settings/room-settings/roles-permissions-room-settings-tab.spec.ts), [room-security-tab.spec.ts](../apps/web/playwright/e2e/settings/room-settings/room-security-tab.spec.ts).

**On phones:**

- The tabs are sections of the room's details screen in the same order, each opening its own screen, with Leave room as a red row at the end.

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-024 Room addresses

**What:** A room's addresses are settings rows on the Security & privacy tab, and removing one asks in a confirmation that says what it does.

**Behavior:**

- "Room addresses" sits after Access, so making a room public takes one tab. Upstream had it on General.
- Published and local addresses are rows with a red Remove at their end (TL-SET-005).
- Removing asks in a 400px confirmation dialog titled "Remove %(item)s?" with a red Remove. A local address says "This address will be deleted from %(server)s, and people won't be able to join with it anymore."; a published one says "This address won't be published anymore. It isn't deleted from its server."
- Publishing the room to the directory becomes possible as soon as the join rule stops being invite-only, without reopening the settings.
- Space settings have the same in an "Address" group at the end of their Visibility tab, shown, as upstream, only while the space is public.

**Data and interop:** Element's: local addresses through the room directory API (`PUT/DELETE /directory/room/{alias}`), published addresses in `m.room.canonical_alias` (`alias`, `alt_aliases`), the directory listing through `PUT /directory/list/room/{roomId}`. Strings `telement|settings|remove_item_prompt`, `telement|room_settings|remove_local_address_description`, `telement|room_settings|remove_published_address_description`.

**Desktop reference:**

- Code: [AliasSettings.tsx](../apps/web/src/components/views/room_settings/AliasSettings.tsx), [EditableItemList.tsx](../apps/web/src/components/views/elements/EditableItemList.tsx), [RoomPublishSetting.tsx](../apps/web/src/components/views/room_settings/RoomPublishSetting.tsx).
- TELEMENT.md: [Colors, type and components](../TELEMENT.md#colors-type-and-components) › A row's own buttons.
- Tests: [AliasSettings.test.tsx](../apps/web/src/components/views/room_settings/AliasSettings.test.tsx), [general-room-settings-tab.spec.ts](../apps/web/playwright/e2e/settings/general-room-settings-tab.spec.ts).

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-025 Space settings

**What:** Space settings keep their tabs but look and behave like room settings.

**Behavior:**

- Tabs: General, Visibility (labelled "Security & privacy", lock icon), Roles & permissions, Advanced (with `UIFeature.AdvancedSettings`). The dialog always opens on General. Titles follow TL-SET-002; General has no intro line.
- General: the space's square avatar (as the space bar draws it) at the card's start, then "Name" and "Description" fields, then Cancel (outline) and "Save changes" (primary), both off until something changed and off again once the change arrives by sync; a new avatar shows once it arrives. Then "Leave space" as a red row alone on its card.
- Visibility: Access (who can join) with, for a public space, "Show advanced" as an accent row revealing "Enable guest access"; then a "Preview" group (Telement's label) with "Preview space", its recommendation part of the switch's description (upstream: a bold paragraph under it); then the "Address" group (TL-SET-024).
- Roles & permissions: as rooms', without "Change sticker packs".
- Radios: the label 12px after the radio, rows 12px apart.

**Data and interop:** Element's room state for the space, unchanged. String `telement|space_settings|preview` ("Preview").

**Desktop reference:**

- Code: [SpaceSettingsDialog.tsx](../apps/web/src/components/views/dialogs/SpaceSettingsDialog.tsx), [SpaceSettingsGeneralTab.tsx](../apps/web/src/components/views/spaces/SpaceSettingsGeneralTab.tsx), [SpaceSettingsVisibilityTab.tsx](../apps/web/src/components/views/spaces/SpaceSettingsVisibilityTab.tsx).
- Tests: [SpaceSettingsDialog.test.tsx](../apps/web/src/components/views/dialogs/SpaceSettingsDialog.test.tsx), [SpaceSettingsGeneralTab.test.tsx](../apps/web/src/components/views/spaces/SpaceSettingsGeneralTab.test.tsx), [SpaceSettingsVisibilityTab.test.tsx](../apps/web/src/components/views/spaces/SpaceSettingsVisibilityTab.test.tsx), [spaces.spec.ts](../apps/web/playwright/e2e/spaces/spaces.spec.ts).

**On phones:**

- Save and Cancel are in the top bar, Save enabled only while something changed. Leave space is a red row at the end.

**Priority:** P2

**Parity:** Desktop ✓ · Android ☐ · iOS ☐

### TL-SET-026 Removed settings and changed defaults

**What:** The settings Telement removed from Element's Settings and the defaults it changed, so a port neither shows removed switches nor writes Element's defaults.

**Behavior:**

- Removed from Settings, with the behavior fixed as noted:
    - Preferences › Room list: "Show message previews" (`RoomList.showMessagePreview`), "Show sections" (`RoomList.showSections`), "Show People as a section" (`RoomList.showPeopleSection`): previews are always shown and there are no sections (TL-LST-001, TL-LST-006).
    - Preferences › Displaying time: "Always show message timestamps" (`alwaysShowTimestamps`): always shown (TL-TML-005).
    - Preferences › Keyboard shortcuts: "Use Ctrl + F to search timeline" / "Use Command + F to search timeline" (`ctrlFForSearch`): Ctrl/Cmd+F always searches the open chat (TL-FND-049).
    - Preferences › Composer: "Show stickers button" (`MessageComposerInput.showStickersButton`), with the integration-manager sticker picker (TL-STK-001).
    - Appearance: "Use custom size" (`useCustomFontSize`; TL-SET-014) and custom themes (`custom_themes`; TL-SET-016).
    - Security & privacy › Analytics: "Send analytics data" (`pseudonymousAnalyticsOptIn`) (TL-FND-015).
    - Help & about › Bug reporting, and the Feedback button on Labs' beta cards (TL-FND-017).
    - The Quick settings popup (TL-SET-008).
- Setting keys deleted that Settings never showed: `RoomList.CustomSectionData`, `RoomList.OrderedCustomSections`, `RoomList.SectionExpansionState`, the legacy `analyticsOptIn`, `UIFeature.Feedback`, and the config-level `Performance.addSendMessageTimingMetadata` (TL-DAT-015).
- Changed defaults, applied only when no value is stored at any level:
    - `layout`: `bubble` (Element: `group`, "Modern") (TL-TML-001).
    - `autoplayGifs`: true (Element: false) (TL-MED-010).
    - `autoplayVideo`: true (Element: false), labelled "Autoplay video messages" (Element: "Autoplay videos") and affecting only round video messages, as regular videos never play in the timeline (TL-MED-018).
- Reduced motion: `autoplayGifs`, `autoplayVideo`, `showChatEffects` and `Stickers.loopAnimated` show their switch off and disabled while the system asks for reduced motion, with "Off while your system is set to reduce motion." under its label. The stored value is kept and applies again once reduced motion is off (TL-FND-053). Element forced only `showChatEffects` off, without a reason.
- New settings shown in Settings: `ChatWallpaper.preset` (TL-SET-015), `Stickers.suggestByEmoji` and `Stickers.loopAnimated` (TL-SET-017). The other new keys have no row (TL-DAT-012).
- Stored values of removed settings are ignored and left alone.

**Data and interop:** Account-level values live in `im.vector.web.settings`, shared with Element Web; a changed default applies only while the key is absent, so Element Web on the same account keeps its own defaults. Telement writes a key only when the user changes that setting, never to store a default. `layout` is written at the device level, so choosing a layout on one device doesn't move others. Keep unknown and removed keys when writing the event (TL-DAT-013). String `telement|settings|off_for_reduced_motion`.

**Settings:** See above; full table in TL-DAT-012.

**Desktop reference:**

- Code: [Settings.tsx](../apps/web/src/settings/Settings.tsx); diff against upstream: `git diff v1.12.37-rc.1 main -- apps/web/src/settings/Settings.tsx`.
- TELEMENT.md: [Changing upstream code](../TELEMENT.md#changing-upstream-code) rules 1 and 2; [Behavior changes](../TELEMENT.md#behavior-changes) › Room list, Timestamps, Defaults, Stickers; [Analytics and phoning home](../TELEMENT.md#analytics-and-phoning-home).
- Tests: [PreferencesUserSettingsTab.test.tsx](../apps/web/src/components/views/settings/tabs/user/PreferencesUserSettingsTab.test.tsx).

**Priority:** P1

**Parity:** Desktop ✓ · Android ☐ · iOS ☐
