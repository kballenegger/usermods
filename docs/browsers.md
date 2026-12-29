# Browser support: Firefox and Safari

usermods ships on Chrome (manifest requires **Chrome 135+**, for the "Allow User Scripts" toggle
`chrome.userScripts` needs), has a Safari build for iOS and macOS, and runs on **Firefox 153+**.
This is a from-primary-sources look at what shipping on each of them takes, API by API, plus effort
estimates and a verdict for each.

See [Safari](safari.md) for the app build and [Firefox installation](../README.md#install-on-firefox)
for temporary loading and packaging. Standard Firefox requires a signed XPI for permanent installation.

Method: `grep -rn 'chrome\.' entrypoints/ lib/` for the exact call sites, then each API's support,
minimum version and behavioral differences checked against MDN's webextensions browser-compat-data
(the same data that feeds the MDN compatibility tables), the Chrome/Firefox API reference docs, the
Firefox Add-on Policies, and Apple's Safari Web Extension and App Review docs.

## APIs usermods calls

Full `chrome.*` surface as of this check (`entrypoints/` + `lib/`):

| API | Call sites |
|---|---|
| `userScripts.{configureWorld,register,update,unregister,getScripts,execute}` | `entrypoints/background.ts`, `lib/gm.ts` |
| `runtime.onUserScriptMessage` / port from the user-script world | `entrypoints/background.ts` (listener), `lib/gm.ts` (`chrome.runtime.sendMessage`/`connect` called *from inside* registered mod code) |
| `sidePanel.setPanelBehavior` | `entrypoints/background.ts` |
| `declarativeNetRequest.updateDynamicRules` (redirect, `regexSubstitution`) | `entrypoints/background.ts` |
| `scripting.executeScript` (with `files`) | `entrypoints/background.ts` (content-script fallback injection) |
| `storage.local` | `entrypoints/background.ts`, `lib/chats.ts`, `lib/consent.ts`, `lib/oauth.ts` |
| `storage.session` | **Not actually called.** An old README line, "Chat history is kept per tab in `chrome.storage.session`", did not match the code — `lib/chats.ts` persists chats, messages and items in `chrome.storage.local` (see below). |
| `tabs.captureVisibleTab` | `entrypoints/background.ts` (screenshot tool) |
| `tabs.{query,get,create,remove,getCurrent,sendMessage,onActivated,onUpdated}` | `entrypoints/background.ts`, `entrypoints/sidepanel/App.tsx`, `entrypoints/install/main.tsx` |
| `runtime.{onInstalled,onStartup,onMessage,onConnect,connect,sendMessage,getURL}` | `entrypoints/background.ts`, `entrypoints/content.ts`, `entrypoints/sidepanel/Chat.tsx`, `lib/gm.ts` |
| `identity` | Not used (confirmed by grep — OAuth device-code flows in `lib/oauth.ts` use plain `fetch`, not `chrome.identity`) |

**Doc bug found in passing:** the README's *How it works* (since moved to [architecture.md](architecture.md)) said chat history lives in
`chrome.storage.session`. The code (`lib/chats.ts`) uses `chrome.storage.local` for the chat index,
message history and panel transcript. Worth a one-line fix — flagged here, not changed, since
this pass owns only `docs/browsers.md`.

---

## Per-API support: Chrome vs. Firefox vs. Safari

Versions below are `version_added` from MDN's `browser-compat-data` (`webextensions/api/*.json`),
cross-checked against the MDN and Chrome API reference pages. "false" means never shipped.

### `userScripts` (register/update/execute, worlds, `configureWorld`)

| | Chrome | Firefox | Safari |
|---|---|---|---|
| `userScripts` API at all | 120 (MV3 only) | **136** (MV3 only; desktop), **138** (Android) | **Not supported** |
| [`userScripts.execute`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/userScripts/execute) | 135 | 153 | — |
| `ExecutionWorld` (`USER_SCRIPT`/`MAIN`) | 120 | 136 | — |
| `RegisteredUserScript.worldId` (per-script world isolation) | 133 | 136 | — |

- [MDN: `userScripts`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/userScripts) · [Chrome: `chrome.userScripts`](https://developer.chrome.com/docs/extensions/reference/api/userScripts)

Firefox's `userScripts` (shipped Firefox 136, March 2025) is close to a drop-in replacement:
`register`/`update`/`unregister`/`getScripts`/`execute`/`configureWorld` all exist with matching
shapes, and it adds `getWorldConfigurations`/`resetWorldConfiguration` Chrome doesn't have. Two real
differences:

1. **Permission model.** Chrome requires the `userScripts` manifest permission *and* a manual
   "Allow User Scripts" toggle in `chrome://extensions` (or Developer Mode pre-138) — a user gesture
   usermods currently detects and messages around (`userScriptsStatus()` in `background.ts`).
   Firefox instead uses `optional_permissions` + runtime `permissions.request({permissions:
   ['userScripts']})` — no separate browser-chrome toggle, but the request has to happen from a user
   gesture in the extension UI, which usermods' first-run / settings flow would need to trigger.
2. **Policy, not code.** Firefox's Add-on Policies restrict `userScripts` to "user script managers"
   — extensions "that allow users to manage website-specific scripts" — and state the API "cannot be
   used to extend or modify the functionality of the user script manager itself," with a requirement
   that installing a script be an explicit user action and that installed scripts be visible/removable
   ([Add-on Policies](https://extensionworkshop.com/documentation/publish/add-on-policies/)). usermods'
   *saved mods* flow (LLM proposes → user clicks Save → registered) fits this cleanly. The *Try* flow
   (`chrome.userScripts.execute` running a draft the user hasn't saved yet, `executeInTab()` in
   `background.ts`) is closer to "run arbitrary code the model wrote" than "manage installed scripts" —
   worth an explicit read from AMO reviewers before submitting, not a blocker on the API itself.

Safari has **no `userScripts` API, legacy or MV3** — confirmed absent from MDN's compat data
(`version_added: false` on every sub-interface) and from how the existing Safari userscript
managers work: [quoid/userscripts](https://github.com/quoid/userscripts), the most complete Safari
userscript manager, injects via its own content-script/native-messaging machinery rather than a
`browser.userScripts` primitive, and documents that Safari content scripts cannot bypass a page's
CSP the way `userScripts`' isolated world can elsewhere. There is nothing to port to; this is a
rewrite of the entire execution layer (see [Safari verdict](#safari-verdict)).

### `runtime.onUserScriptMessage` / ports from the user-script world

| | Chrome | Firefox | Safari |
|---|---|---|---|
| `runtime.onUserScriptMessage` | 120 | **136** (requires `userScripts` permission) | Not supported |
| `runtime.onUserScriptConnect` (ports) | 120 | 136 | Not supported |

- [MDN: `runtime.onUserScriptMessage`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/runtime/onUserScriptMessage)

Same shape on Firefox: registered code calls `chrome.runtime.sendMessage`/`chrome.runtime.connect`
from inside the `USER_SCRIPT` world (as `lib/gm.ts`'s generated wrapper does today), and the
background listens on the dedicated `onUserScriptMessage`/`onUserScriptConnect` handlers instead of
generic `onMessage`/`onConnect`, exactly matching Chrome's separation. No shim needed beyond the
`browser.*` vs `chrome.*` namespace (webextension-polyfill or WXT's built-in browser global handles
that). Ports specifically (`lib/gm.ts`'s `chrome.runtime.connect({name: 'gm:' + id})` for live
cross-tab `GM_addValueChangeListener` pushes) work the same way via `onUserScriptConnect`.

### `sidePanel` vs. Firefox's `sidebar_action` / Safari's absence

| | Chrome | Firefox | Safari |
|---|---|---|---|
| `sidePanel.*` | 114 (`open`/`setOptions` 116) | **Not supported** | **Not supported** |
| Equivalent | — | `sidebarAction` (`sidebar_action` manifest key), Firefox 54+, stable well before MV3 | No sidebar/side-panel surface for extensions |

- [MDN: `sidePanel`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/sidePanel) (Firefox: `version_added: false` on every member) · [MDN: `sidebarAction`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/sidebarAction)

Not a version gap, an entirely different API: different manifest key (`sidebar_action` vs.
`side_panel`), different lifecycle (Firefox's sidebar is per-window and opened with
`sidebarAction.open()` from a user gesture — no `setPanelBehavior({openPanelOnActionClick: true})`
equivalent, so the action-click-opens-panel behavior `background.ts` sets up needs to become an
explicit `action.onClicked` → `sidebarAction.open()` handler), different methods (`open`, `close`,
`toggle`, `setPanel`, `setIcon`, `setTitle` vs. Chrome's `setOptions`/`getOptions`). The panel UI
itself (React tree in `entrypoints/sidepanel/`) is portable; the host chrome around it — the entry
point's manifest wiring and open/close triggering — is not, and needs a Firefox-specific code path.
Safari has neither API; a Safari build would need the toolbar-popup pattern instead (see
[Safari verdict](#safari-verdict)).

### `declarativeNetRequest` (dynamic rules, `regexSubstitution` redirect)

| | Chrome | Firefox | Safari |
|---|---|---|---|
| `declarativeNetRequest` (base) | 84 | 113 | **15** |
| `updateDynamicRules` | 84 | 113 | **15.4** |
| `RuleAction` (redirect actions, incl. `regexSubstitution`) | 84 | 113 | **15** |

- [MDN: `declarativeNetRequest`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/declarativeNetRequest) · [MDN: `declarativeNetRequest.updateDynamicRules`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/declarativeNetRequest/updateDynamicRules)

usermods' one rule (`installUserJsRedirect()` in `background.ts`: redirect `*.user.js` navigations to
`install.html#<url>` via `regexFilter` + `action.redirect.regexSubstitution`) works as-is in Chrome and
Firefox. Safari accepts and stores the rule but iOS 17.5 did not apply it in the simulator. Safari builds
therefore also register `watchUserJsNavigations()`, which watches the tabs API and sends the same
navigation to the install page after it starts. The fallback is covered by the simulator evidence in
[docs/safari.md](safari.md).

### `scripting.executeScript` (with `files`)

| | Chrome | Firefox | Safari |
|---|---|---|---|
| `scripting.executeScript` | 88 | 102 | **15.4** |
| `world: 'MAIN'` | 95 | 128 | 15.4 |
| `injectImmediately` | 102 | 102 | 15.4 (partial — Safari always injects immediately) |

- [MDN: `scripting.executeScript`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/scripting/executeScript)

usermods' only use (`sendToContent()`'s fallback: inject `content-scripts/content.js` by file path
when `tabs.sendMessage` fails because the content script isn't there yet) is supported everywhere,
including Safari, at versions far below any other floor this list sets. No porting work.

### `storage.local` and `storage.session`

| | Chrome | Firefox | Safari |
|---|---|---|---|
| `storage.local` | long-standing | long-standing | long-standing |
| `storage.session` | 102 | **115** | **16.4** |

- [MDN: `storage.session`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/storage/session)

Moot for the actual port: as noted above, usermods doesn't call `storage.session` anywhere in
`entrypoints/` or `lib/` — only `storage.local`, which is universally supported. If that old
description is ever made true (moving chat history to `storage.session`), that would still be safe
on Firefox 115+/Safari 16.4+, both well under every other floor here.

### `tabs.captureVisibleTab`

| | Chrome | Firefox | Safari |
|---|---|---|---|
| `tabs.captureVisibleTab` | 5 | **47** (`<all_urls>` only through FF125; `<all_urls>` *or* `activeTab` from FF126) | **14** |

- [MDN: `tabs.captureVisibleTab`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/tabs/captureVisibleTab)

Supported everywhere at versions far below the `userScripts` floor. usermods requests
`host_permissions: ['<all_urls>']` already (no `activeTab`), which satisfies every version on every
browser here — no permission changes needed for the screenshot tool specifically.

### `sidePanel` vs. `sidebar_action`, `declarativeNetRequest`, `scripting`, `storage.session`, `tabs.captureVisibleTab`, `identity`

Summarized in the tables above; `identity` isn't called anywhere (`lib/oauth.ts` does its device-code
flows with plain `fetch`, no `chrome.identity`), so there's nothing to port for it.

---

## Firefox desktop

The [original port by mhay10](https://github.com/kballenegger/usermods/pull/37) uses the Firefox
sidebar. The toolbar and dashboard open it for the window. The minimum version is 153 because
one-off runs use `userScripts.execute`. The registration API alone has been available since 136.

The extension starts without the optional `userScripts` permission. In Settings, choose
**Enable user scripts**, select the permission in Firefox's prompt and click **Allow**.
On grant, the background connects the GM message and port listeners, configures messaging and
registers saved mods. Revoking permission in about:addons stops new runs. Firefox invalidates
its event objects before notifying the extension, so the adapter drops its ports and attaches
new listeners on the next grant. Reload pages to start a new copy of a mod.

The manifest declares website activity, website content, authentication information and personal
communications as required for provider requests. Firefox builds omit Chrome usage reporting.

### Verification before signing

On 2026-12-22 the unsigned XPI passed this check in a fresh Firefox 162.0.2 profile.

1. Save an enabled mod before granting permission. Confirm that the panel still shows setup.
2. Grant permission in Settings. Confirm the saved mod runs once on each of two matching tabs.
3. Call `GM_setValue` in one tab. Its `GM_addValueChangeListener` receives one local event.
   The other tab receives one remote event. Check a one-off run with `userScripts.execute`.
4. Remove the permission. Confirm the setup button returns and a fresh matching page stays unchanged.
5. Grant again and repeat with a new value. Check that `GM_getValue` starts with the previous
   value and both listeners fire once. Revoke again.

`npm run zip:firefox` leaves the source ZIP intact for Mozilla review and renames only the
current Firefox extension archive. See the [AMO draft](store/firefox-DRAFT.md) for listing copy,
reviewer steps and source rebuild instructions. Signing and submission are separate steps.

## Safari verdict

**Updated after the port.** This section originally read "not feasible without rearchitecting the
mod-execution layer". The first half of that was right and the rearchitecture has since been done:
usermods has a Safari build that runs mods in Mobile Safari, verified on the iOS 17.5 simulator and
not yet on a physical device. The same app and extension build for macOS from the same sources. [docs/safari.md](safari.md) documents the build, the isolation
guarantees, the limitations and exactly what was observed. The API research below is unchanged and still accurate,
because none of it was wrong. What changed is the conclusion drawn from it.

Two separate problems were identified. The first is solved. The second is still open, and it is a
distribution question rather than an engineering one.

**1. No `userScripts` API. Solved by writing a second execution engine.** The finding stands: Safari
Web Extensions have never shipped `browser.userScripts` in any form, so there was nothing to port to
and the entire mod lifecycle had to be rebuilt on Safari's own primitives. That is what `lib/exec/`
is. One content script declared on `<all_urls>` at `document_start` in all frames asks the background
which mods belong to its document, and the background answers with code built and bound to that
frame; the runner honours each mod's `@run-at` itself, because Safari always injects immediately.
`scripting.executeScript` turned out to be the wrong primitive for this, not the right one: it takes
`files` or a serialized `func` and never a code string, so it cannot run source a model just wrote.

Two consequences were predicted here and both are real. The isolated-world CSP bypass that
`userScripts` gives elsewhere is gone, so a `@grant none` mod fails on CSP-strict sites and usermods
reports it blocked rather than rewriting the site's CSP. And the GM bridge had to be rebuilt, because
GM traffic now shares `runtime.onMessage` with every other extension surface; a self-declared `modId`
on that channel would be a forgeable claim, so identity moved to a capability token the background
mints per mod per frame (`lib/exec/grants.ts`). The `sidePanel` gap was the UI-shell swap this section
predicted: the popup is the whole of usermods on iOS, which turned out to be a genuine mobile UI
project rather than a swap.

**2. App Store review: guideline 2.5.2 still applies, and nothing here tests it.** Apple's guideline
2.5.2 blocks apps and their extensions from downloading, installing or executing code that
"introduces or changes features or functionality", with a narrow carve-out for educational
code-execution apps that keep all such code viewable and editable by the user
([App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)). A model writing
a script that the extension then runs is close to the case that guideline exists to catch, and the
educational framing probably does not apply: usermods writes code for the user rather than teaching
them to write it. This is independent of which API runs the code, so the rewrite above does not touch
it.

What that means in practice: the simulator build and install path is documented and was exercised on an
iPhone 15 simulator. No physical-device build or install was run for this task, and App Store
distribution has not been attempted. A physical-device build still needs a team and signing setup, then
real-device validation before anyone can claim it works there. Apple's format is close to Chrome's (a
WebExtension bundled as an `.appex` inside a host app) and the repository carries a hand-written Xcode
project that builds it.

**3. The Mac has the same signing problem in a smaller shape.** macOS will run an ad-hoc signed app,
so `node scripts/safari-xcode.mjs mac` produces a sandboxed, hardened, launchable `usermods.app` with
the extension inside it. Safari will not *list* that extension until two Safari-wide developer
settings are on: **Settings > Advanced > Show features for web developers**, then **Develop > Allow
unsigned extensions**, which resets when Safari quits. That is a person's decision about their whole
browser, not something a build script should make for them, so the Mac evidence stops at build,
signature, launch and popup layout. A Developer ID signature removes the requirement; App Store
distribution runs into guideline 2.5.2 above, which is the same wall on both platforms.

---

## Sources

- [MDN: `userScripts`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/userScripts) · [`userScripts.register()`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/userScripts/register) · [`runtime.onUserScriptMessage`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/runtime/onUserScriptMessage) · [`sidePanel`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/sidePanel) · [`sidebarAction`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/sidebarAction) · [`declarativeNetRequest`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/declarativeNetRequest) · [`scripting.executeScript`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/scripting/executeScript) · [`storage.session`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/storage/session) · [`tabs.captureVisibleTab`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/tabs/captureVisibleTab)
- [mdn/browser-compat-data](https://github.com/mdn/browser-compat-data) — `webextensions/api/{userScripts,runtime,sidePanel,declarativeNetRequest,scripting,storage,tabs}.json`, the machine-readable source for every version number above
- [Chrome for Developers: `chrome.userScripts`](https://developer.chrome.com/docs/extensions/reference/api/userScripts)
- [Firefox Extension Workshop: Add-on Policies](https://extensionworkshop.com/documentation/publish/add-on-policies/) — `userScripts`-for-user-script-managers-only rule, remote-code prohibition, reviewable-source requirement
- [Apple: App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) — Guideline 2.5.2
- [quoid/userscripts](https://github.com/quoid/userscripts) — reference for how Safari userscript managers work today in the absence of a `userScripts` API
