# Raven — Client Customizations

This document tracks every change made to Raven for the client fork, in plain English.
Each entry explains **what** changed, **why**, and **what to watch out for**.

---

## Task 1 — Channel names now appear in Title Case

**Requirement:** "Group/channel names were only showing in lowercase (e.g. `test-group`).
Client wanted them to look proper — like `Test Group`."

### What changed
When a user creates or renames a channel, the name now displays in **Title Case**
(e.g. `Test Group`, `Project Alpha`) instead of being forced to lowercase with hyphens
(e.g. `test-group`).

### Why was it lowercase before?
Every Raven channel name has **two jobs**:
1. **Display name** — what people see in the header, sidebar, and search.
2. **Web link / mention** — used in the URL (`/raven/project-alpha`) and when someone
   types `#project-alpha` to mention it.

Web links must be lowercase with hyphens (that is how all internet links work —
GitHub, Reddit, Slack, etc.). Because the original version used **one name for both jobs**,
the display name ended up looking like a web link too.

### What we changed
- The **display name** is now Title Case.
- The **web link and mentions** still use the lowercase-hyphen version, so all existing
  links and `#mentions` keep working.

| Typed by user | Shown as (display) | Web link / mention |
|---|---|---|
| `test group` | `Test Group` | `test-group` |
| `PROJECT ALPHA` | `Project Alpha` | `project-alpha` |
| `hello world` | `Hello World` | `hello-world` |

### Important notes for the client
- **Existing channels keep their current lowercase name** until someone renames them.
  Title Case only applies to newly created or renamed channels.
- **Web links and `#mentions` are not affected** — they still use lowercase-hyphen,
  so nothing breaks.
- **DM (direct message) names are not affected** — only channel/group names.

### How to test
1. Create a new channel by typing `test group` (with a space).
2. The name should save and display as **`Test Group`**.
3. The web link should still be lowercase (e.g. `.../test-group`).
4. Rename a channel — the new name should also become Title Case.

### Technical details (for developers)
**Branch:** `feat/channel-name-titlecase`
**Commit:** `feat: title-case channel names instead of lowercase-hyphenated`

**Files changed (4):**
- `raven/raven_channel_management/doctype/raven_channel/raven_channel.py`
  — line 219: `.strip().lower().replace(" ", "-")` → `.strip().title()`.
  (Line 254, the routing `self.name` slug, is left unchanged — it re-lowercases
  the display name into a clean slug automatically.)
- `frontend/src/components/feature/channels/CreateChannelModal.tsx`
  — removed live `.toLowerCase().replace(' ', '-')` on input; allowed spaces in the
  validation regex.
- `frontend/src/components/feature/channel-details/rename-channel/ChannelRenameModal.tsx`
  — same changes as above (for the rename flow).
- `apps/mobile/components/features/channels/CreateChannel/CreateChannelForm.tsx`
  — same changes as above (for the mobile app).

**Known limitation:** Python's `.title()` is English-centric and treats apostrophes
as word boundaries (e.g. `"don't stop"` → `"Don'T Stop"`). This is rarely an issue for
channel names but is worth knowing for edge cases.

**Deploy steps:** `bench restart` (so the Python change takes effect) + `yarn build`
in `frontend/` if serving the production bundle.

---

## Task 2 — Pin individual users (Direct Messages) — WEB ONLY

**Requirement:** "Unable to PIN the individual users."
**Status:** Web complete. Mobile pending (will be done separately).

### What changed
You can now right-click a direct message (a person) and pin it to the top,
exactly like channels. Pinned DMs appear in the "Pinned" section and are
removed from the main DM list so they don't appear twice.

### Why was this missing before?
Not a limitation - the backend always supported it (a DM is just a channel).
The pin button was simply never added to the DM list in the UI.

### Important notes for the client
- **Web only for now.** The mobile app pin button will be added separately.
- Pinned items now always stay at the top even with unread messages
  (WhatsApp-style), showing the unread count badge next to them.
  (Previously, pinned items with unread messages dropped back to the main
  list - this is a behaviour change that now applies to channels too.)

### How to test (web)
1. Right-click a direct message -> click "Pin".
2. The DM moves to the "Pinned" section at the top.
3. It is no longer shown in the "Members" list (no duplication).
4. Right-click it in Pinned -> "Remove Pin" -> it returns to Members.
5. Repeat with a channel - same behaviour.

### Technical details (for developers)
**Branch:** `feat/pin-dm-users`

**Files changed (2):**
- `frontend/src/components/feature/direct-messages/DirectMessageList.tsx`
  - Added `PinButton` + context menu wrapper on DM rows.
  - Filter pinned DMs out of `DirectMessageItemList`.
- `frontend/src/components/layout/Sidebar/PinnedChannels.tsx`
  - Pull `dm_channels` from context; combine with channels for the pinned set.
  - Branch renderer on `is_direct_message` (NOT `'peer_user_id' in channel` -
    `get_all_channels` attaches `peer_user_id:null` to every channel, which
    breaks the key-presence check).
  - Removed the `unread_count===0` filter (WhatsApp-style always-on-top).

**Deploy steps:** `yarn build` in `frontend/` if serving the production bundle.

---

## Task 3 — Read state sync across devices (web ↔ app)

**Requirement:** "If we read message in web, it is not getting updated in the APP,
it is taking time to load / update."
**Status:** Fix committed (PR pending review). Not yet tested end-to-end locally
(socket/realtime environment issue deferred).

### What changed
When a user reads a channel on web, the unread badge now clears on all their
other devices (mobile app) instantly instead of only on manual refresh.

### Why was it broken before?
The capability already existed in Raven's core - `track_channel_visit()` already
has a `publish_event_for_user` flag that broadcasts the
`raven:unread_channel_count_updated` realtime event. But the `track_visit` API
(the endpoint the apps call when you read a channel) never passed
`publish_event_for_user=True`, so the event was never published on read. The
fix was applied elsewhere (chat_stream scroll-to-bottom) but missing on this
endpoint. Both web and mobile already listen for the event - they just never
received it on the read action.

### Important notes for the client
- This is a **bug fix**, not a new feature - the sync should have worked.
- **Not yet verified end-to-end locally** due to a local socket/realtime setup
  issue. The fix is proven by code analysis. Will be verified once realtime is
  working in the dev environment.

### How to test
1. Log in as the same user on web AND mobile.
2. Have another user send you a message -> unread badge shows on both.
3. Open the channel on web -> read it.
4. Check mobile -> the badge should clear **instantly** (within ~1 second).

### Technical details
**Branch:** fix/read-sync-web-to-mobile
**File:** raven/api/raven_channel_member.py (line 26)
**Change:** `track_channel_visit(..., commit=True)` ->
`track_channel_visit(..., commit=True, publish_event_for_user=True)`
**Deploy:** `bench restart`

---

## Task 5 — Channel mute (quick toggle + indicator) — WEB ONLY

**Requirement:** "Channel mute like whatsapp."
**Status:** Web (channels) complete. DM mute + mobile deferred — see notes.

### What changed
You can now right-click a channel and quickly mute/unmute notifications
from the context menu. A small bell-off icon appears next to muted
channels. No need to dig into channel settings.

### Why was this hidden before?
The mute capability already existed in the backend (the allow_notifications
field + the toggle API). It was just buried in the channel settings page.
This exposes it as a quick action.

### Important notes for the client (MUST READ)
1. **Channels only for now.** Muting works for group channels.
   Muting individual DMs is **not possible** yet — Raven's core
   intentionally bypasses the mute setting for direct messages
   (notification.py line 75: `if is_dm_or_dm_thread or allow_notifications == 1`).
   Making DMs mute-able requires a deeper core change. Flagged for discussion.

2. **Push notifications must be enabled.** The mute API throws an error
   if the site has no push service configured. In Raven Settings, set
   "Push Notification Service" to "Raven" (one-time admin config).
   Without this, muting does not work.

3. **No duration yet (WhatsApp-style "8 hours / 1 week").** This is
   on/off only. Timed mute needs a new muted_until field + scheduler.
   Deferred — can be enhanced later if required.

4. **Cross-device sync not yet wired.** Muting on web does not instantly
   reflect on mobile (no realtime event published on mute change yet).

5. **Mobile app** — mute button not yet added. Deferred.

### Known issues flagged for later
- **FCM vapidKey error** when clicking "Enable Notifications" near the
  logo — this is the half-built browser web push (frontend/src/firebase.ts).
  Unrelated to mute. Needs a proper VAPID key + getToken config.

### How to test (web)
1. Raven Settings -> set "Push Notification Service" to "Raven" -> Save.
2. Right-click a channel -> "Mute Notifications".
3. A bell-off icon appears next to the channel name.
4. Menu now shows "Unmute Notifications".
5. Messages still arrive in the channel (only the push notification is muted).

### Technical details
**Branch:** feat/channel-mute-toggle-ui
**Files changed (3):**
- raven/api/raven_channel.py — added allow_notifications to get_channel_list SELECT
- frontend/src/utils/channel/ChannelListProvider.tsx — added allow_notifications to type
- frontend/src/components/feature/channels/ChannelList.tsx — MuteButton + indicator

**Deploy:** `bench restart` (Python change) + `yarn build` in frontend/.
**Prerequisite:** Raven Settings → Push Notification Service = "Raven".

---

## Task A — Mobile runtime permissions (camera, mic, gallery)

**Requirement:** "Run time permission - we need to get."
**Status:** Config done. On-device testing pending (mobile build).

### What changed
The mobile app now properly declares camera, microphone, and photo library
permissions on both iOS and Android. When a user taps the camera, gallery,
or voice recorder for the first time, the OS permission dialog will appear
with a clear explanation of why the app needs access.

### Why was this missing before?
- The `expo-image-picker` plugin was not listed in `app.json`, so camera
  and gallery could not request permissions on native builds.
- iOS usage strings (e.g. `NSCameraUsageDescription`) were missing. iOS
  **crashes** when a permission is triggered without these strings.
- Android permissions were not explicitly declared in the config.

The permission-request logic already existed in the code (CameraButton,
ImagePickerButton, useVoiceRecorder) and handled denials gracefully — it
just had no native config to back it up.

### Important notes for the client
- **Mobile only.** This does not affect the web app (browsers handle
  permissions themselves).
- **On-device testing pending.** This needs a real mobile build to verify
  the permission dialogs appear. Config has been reviewed for correctness.
- **Requires a rebuild.** These changes only take effect when the app is
  rebuilt (`expo prebuild` / EAS build). Existing installed builds are not
  affected until rebuilt.

### How to test (on device, later)
1. Build the app and install on a real device.
2. Open a chat -> tap the camera icon -> the OS should ask for camera
   permission with the message "Raven needs camera access to capture
   photos and videos to share in chats."
3. Repeat for gallery (photo picker) and voice recorder (microphone).

### Technical details
**Branch:** feat/mobile-runtime-permissions
**File:** apps/mobile/app.json
- Added `NSCameraUsageDescription`, `NSMicrophoneUsageDescription`,
  `NSPhotoLibraryUsageDescription`, `NSPhotoLibraryAddUsageDescription`
  to `ios.infoPlist`.
- Added Android permissions array (CAMERA, RECORD_AUDIO, READ_MEDIA_*,
  READ/WRITE_EXTERNAL_STORAGE).
- Added `expo-image-picker` to the plugins array.

---

## Task D (Mobile) — Last seen status on mobile app

**Requirement:** "Last seen active status like '1 hour before'... show mobile or system."
**Status:** Mobile complete & tested on device.

### What changed
The mobile DM header now shows the last-seen status below the peer's name:
- Online right now → "Active now"
- Offline → "last seen Xm ago" / "Xh ago" / date

### Why was this missing before?
Same as the web version (Task D) — Raven tracked presence only in Redis
cache (no persisted timestamp). This mobile change reuses the backend
last_seen field + API built for the web version.

### Important notes for the client
- **Requires the backend last_seen changes** (Task D web) to be deployed.
- **Date format** currently shows absolute date for activity older than a
  day (can be refined later).

### How to test (on device)
1. User A logs out (writes last_seen).
2. User B opens the DM with User A on the mobile app.
3. Header shows "Active now" (online) or "last seen X..." (offline).

### Technical details
**Branch:** feat/mobile-last-seen
**Files changed:**
- packages/types/common/UserFields.ts — add last_seen to shared type
- apps/mobile/components/features/chat/ChatHeader/DMChannelHeader.tsx —
  getLastSeenText helper + subtitle below peer name
- apps/mobile/app.json — fix compileSdkVersion 34 → 35 (android build fix)
- apps/mobile/android/gradle.properties — increase daemon memory + ignore
  SDK XML version warning

**Deploy:** Requires a mobile rebuild (app.json/gradle changes).

---

## Task E (Web) — Delivered & Read Receipts (DM)

**Requirement:** "Delivered & read message not available."
**Status:** Web complete. Mobile pending.

### What changed
Direct Messages now show WhatsApp-style read receipts.
- **Single tick (✓):** Message sent/delivered.
- **Double blue tick (✓✓):** Message read by the peer.

### Why was this missing before?
Raven tracked "read" state per channel (using a `last_visit` timestamp), 
not per message. It knew *you* had unread messages, but didn't tell 
*the sender* that *you* read their message.

### How it works (The Optimized Way)
Instead of creating a massive new database table to track every single 
message, we reused the existing `last_visit` timestamp.
- When you send a message, the UI compares your message time to the 
  peer's `last_visit`. If your message is newer, it shows (✓).
- When the peer opens the chat, their `last_visit` updates and a realtime 
  event fires. Your UI flips the message to (✓✓).

### How to test (Web)
1. User A sends a DM to User B. User A sees a single gray tick (✓).
2. User B opens the chat.
3. User A's tick instantly turns to a blue double tick (✓✓).

### Technical details
**Branch:** feat/dm-read-receipts
**Files changed:**
- `raven/api/chat_stream.py` — Expose peer_last_visit in message stream
- `raven/utils.py` — Include last_visit in realtime event
- `frontend/src/.../useChatStream.ts` — Store and sync peerLastVisit state
- `frontend/src/.../MessageItem.tsx` — Draw ticks (✓ / ✓✓) next to message

---

## Task E (Mobile) — Delivered & Read Receipts (DM)

**Requirement:** "Delivered & read message not available."
**Status:** Mobile complete & tested on device.

### What changed
Direct Messages on the mobile app now show WhatsApp-style read receipts.
- **Single tick (✓):** Message sent/delivered.
- **Double blue tick (✓✓):** Message read by the peer.

### Why was this missing before?
Same as web — Raven tracked read state per channel, not per message. This
mobile change reuses the backend `peer_last_visit` field + realtime event
built for the web version.

### Important notes for the client
- **Requires the backend changes** (from Task E Web) to be deployed.
- **Only shows in DMs**, not group channels (for now).
- Works in real-time — ticks flip instantly when the peer opens the chat.

### How to test (on device)
1. User A sends a DM to User B on mobile. User A sees a single tick (✓).
2. User B opens the chat.
3. User A's tick instantly turns to a blue double tick (✓✓).

### Technical details
**Branch:** feat/dm-read-receipts
**Files changed:**
- packages/types/common/ChatStream.ts — add peer_last_visit to shared type
- apps/mobile/hooks/useChatStream.ts — capture peerLastVisit + realtime event
- apps/mobile/components/features/chat-stream/ChatStream.tsx — pass prop via MessageContentRenderer
- apps/mobile/components/features/chat-stream/MessageItem.tsx — render ticks (✓ / ✓✓)