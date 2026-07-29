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
