# usermods Privacy Policy

**Last updated: 22 December 2026**

usermods is an open-source browser extension that lets you customize websites by chatting with a
large language model of your choosing. It is published by Kenneth Ballenegger as a personal,
non-commercial project under the MIT license.

usermods has no account. **Chrome reports usage by default** on new installs and updates
that include this feature. To stop reporting, open **Settings → Advanced** and turn off
**Share usage counts**. The first panel open can be reported before you change this setting.
The published Chrome versions through 0.1.2 and the Firefox and Safari builds have no usage reporting.

The canonical address of this policy — the one given to the Chrome Web Store — is
<https://github.com/kballenegger/usermods/blob/main/PRIVACY.md>. The source code for every claim on
this page is public at <https://github.com/kballenegger/usermods>.

**Which build has the subscription sign-in.** ChatGPT and SuperGrok subscription sign-in is in the
build on GitHub, the Safari build for iPhone and iPad, and the Chrome Web Store build
from version 0.1.2. Version 0.1.1 on the Chrome Web Store omits it and contacts no vendor
authentication endpoint. Signing in is always optional. The same policy covers all of these builds.

---

## 1. Data stored on your device

usermods stores the following in your browser's extension storage (`chrome.storage.local` and
`chrome.storage.session`). This storage is local to your computer and to this extension. usermods
never uploads it anywhere.

| What | Where | Why |
|---|---|---|
| **Provider settings** — each provider you connected: its name, base URL, the list of model names it offered, and which model each chat uses | `chrome.storage.local` | So usermods knows which endpoints exist and which one a chat talks to. |
| **Your API keys**, if you use any | `chrome.storage.local` | Each is sent only to the provider it belongs to, as the authentication header for your own requests. Removing a provider deletes its key. |
| **Subscription tokens** *(if you sign in)* — OAuth access and refresh tokens for ChatGPT or xAI sign-in, and the account identifier and label (typically your email address and plan name) read out of those tokens | `chrome.storage.local` | Sent only to that vendor, to authenticate your own requests, and refreshed automatically. Removed when you sign out. |
| **Saved mods** — the full userscript text, its header metadata, its enabled state, and any `@require` libraries and `@resource` files downloaded at install time | `chrome.storage.local` | So your mods can run on matching pages. |
| **Mod values** — data your scripts save with `GM_setValue`, including values imported from a Tampermonkey backup | `chrome.storage.local` | The storage that userscripts expect. It belongs to the script, not to usermods. |
| **Chat history** — your messages, the model's replies, the tool calls made and their results, and the page address and title of the tab a chat belongs to | `chrome.storage.local` | So a conversation survives closing the panel. Capped at 200 chats, oldest dropped. Screenshots are stripped from stored history. |
| **Images you attach** — the pictures you paste, drop or pick in the composer, stored as a small thumbnail in the transcript and one full-size copy per chat | `chrome.storage.local` | So a reopened panel still shows what you sent. Deleted with the chat they belong to. |
| **The first-run data notice acknowledgement** | `chrome.storage.local` | So you are asked once rather than every time. |

You can delete any of it: remove a chat or a mod from the panel, sign out to erase subscription
tokens, clear the API key field, or uninstall the extension, which deletes the extension's storage
entirely.

## 2. Data sent to the model provider you pick

usermods is useless unless the model can see the page you want changed. When you send a message, the
extension sends the following **directly from your browser to the one provider that chat is using**
— the model named in the chat bar, on a provider you connected in Settings. If you have
connected several, the others receive nothing from that message. If you change the model in the
middle of a conversation, the conversation so far is sent to the newly picked provider with your
next message, because a model cannot continue a conversation it has not been shown:

- **Your messages**, and the conversation so far.
- **The address (URL) and title of the page** in the active tab.
- **A pruned copy of the page's HTML, or its readable text,** when the model calls the `get_page`
  tool: visible text, element structure and a limited set of attributes (ids, classes, roles, labels,
  and short `data-*` values that are not tokens or contact details). Scripts, stylesheets and hidden
  elements are removed. In text mode the model can read the page's whole visible text, in parts.
  Form field values are never sent: not what you typed into a text, password or card field, not
  hidden fields, and not the contents of a text area.
- **Element details** when the model calls `find_elements` or `get_styles`, or when you point at an
  element with the picker: its selector, position and size, a preview of its text, its computed CSS,
  a short description of its ancestors, and for overlays a preview of the text of fixed or pop-up
  layers.
- **A screenshot of the visible area of the tab**, but only when the model calls the `screenshot`
  tool.
- **The output of scripts the model runs** with `run_script` on the page, including anything they
  log to the console.
- **Any images you attach** to a message, downscaled and re-encoded in the panel first — which also
  strips their EXIF metadata, so location and device information in a phone screenshot is not sent.

Three consequences are worth stating plainly:

1. **Page content includes whatever is on the page.** If you open the panel on your webmail, your
   bank, a medical portal or a private document, the content of that page — which may include
   personal information, message text, or text you have typed into an editable area such as a
   message draft (form field values themselves are not sent) — is part of what is sent to the model. Close the panel on pages you do not want to share. usermods shows this
   notice before your first message for exactly this reason.
2. **Your API key or subscription token is sent to that endpoint**, as the authentication header of
   your own request. It is not sent anywhere else.
3. **The provider's own policies apply to that data once it arrives.** usermods is not a party to
   that relationship. Read the privacy policy and data-retention terms of whichever provider you
   configure — Anthropic, OpenAI, xAI, OpenRouter, or your own server. If you point usermods at a
   model running on your own machine (Ollama, LM Studio, vLLM, mlx_lm), nothing from your chats or
   the pages you open leaves your computer.

**Consent.** Before the first message is ever sent, usermods shows a notice describing the above and
requires you to acknowledge it. You can re-read it at any time from Settings → *Review data notice*.

**The update safety review.** When you press *Check with the agent first* on an update, usermods
sends the script's installed source, its new source and a summary of how its header changed to the
model provider you last chose, and to no one else. Nothing from any page you visit and nothing from
your chats is included. It happens only when you press that button.

## 3. Other network requests

Besides the model endpoint, usermods makes the requests described below. Update checks and
Chrome usage reports run automatically. You can turn each off in Settings.

- **Listing a provider's models.** *Fetch models* in Settings, and opening the model picker, ask
  the provider you connected for its list of models, authenticated with your key.
- **Installing an outside userscript.** When you install from a URL or click a `.user.js` link,
  usermods requests that URL. `@require` libraries and `@resource` files named in a
  script's header are downloaded at install time from the addresses the script names, and stored
  with the mod.
- **Checking installed scripts for updates.** At most once a day per script (and only while
  *Check installed mods for updates* is on in Settings, which it is by default), usermods requests
  the `@updateURL` or `@downloadURL` that script's own header names, to see whether a newer version
  exists. The request carries no cookies and nothing about you or your browsing; the host sees that
  a copy of its script asked for an update, as it would from any userscript manager. Nothing is
  installed by a check.
- **Signing in to a subscription** *(if you sign in)*. The ChatGPT and xAI device-code sign-in flows contact those
  vendors' own authentication servers.
- **`GM_xmlhttpRequest` from a userscript.** Scripts you installed can make cross-origin requests,
  restricted to the hosts their `@connect` header declares. These are requests made by *that script*
  to hosts *it* names, shown to you in the install preview before you save it. usermods neither
  inspects nor records their contents.

**Sharing a mod to GitHub Gist or Greasy Fork** is not a request usermods makes. When you choose
*Share as Gist* or *Publish on Greasy Fork*, usermods opens that site's own page in a tab of your
browser, where you are signed in as yourself, and fills in its form with the mod's source. Nothing is
sent until you press the site's own save button, and then it is your browser submitting the site's
form, as if you had typed it. usermods holds no GitHub or Greasy Fork credentials. Afterwards it
stores, on your device, the address of the gist or script page and the gist's raw link. The install
banner, which offers to install a userscript a page shows, reads only that page and makes no request.

**Usage counts on Chrome.** Your choice stays on this device. Unless you turn off
*Share usage counts* in *Settings → Advanced*, usermods sends an event to
the developer's Umami server at `analytics.elusic.com` when you open the panel, submit a
message, save a mod from chat or install a new script. This tells the developer which
features people use. Turning it off stops future reports.

Each report contains the action and fixed values identifying the extension dashboard.
It includes no visited URLs, page content, messages, script names or source, account details,
cookies or installation ID. The server sees the request time, IP address and browser headers.
Umami uses network and browser information to estimate visitors and their region.

## 4. What usermods does not do

- No crash reporting.
- No advertising, no advertising identifiers, no retargeting.
- No sale of user data.
- No collection of browsing history. usermods does not log, aggregate or transmit the sites you
  visit. A page's address is sent to your chosen model only as part of a conversation you started,
  and is stored locally with that conversation.
- No remote configuration and no remotely hosted code in the extension itself. The extension ships
  with all of its own code, as Manifest V3 requires.

## 5. Permissions

Each permission usermods requests exists for a feature described on its store listing. A detailed,
per-permission justification is published alongside this policy at
[docs/store/permissions.md](docs/store/permissions.md).

In short: broad host access (`<all_urls>`) exists because usermods works on whatever site you are
looking at, and cannot know in advance which sites those are — the same access a userscript manager
has always needed. It is used to read the page you are on while the panel is open, to run the mods
you saved on the sites their headers match, and to reach the model endpoints you connected.

## 6. Children

usermods is not directed at children.

## 7. Chrome Web Store Limited Use affirmation

usermods' use of information received from Google APIs will adhere to the
[Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq),
including the [Limited Use](https://developer.chrome.com/docs/webstore/program-policies/limited-use)
requirements.

usermods uses page and chat content only to build and run userscripts at your direction.
The Chrome usage reports described in section 3 contain none of that content.
usermods sells no data and uses none for advertising or creditworthiness.

## 8. Changes to this policy

Material changes will be published in this file, and the version history is public in the git
repository. The first-run notice covers what goes to your model provider. If that content or
its destination changes materially, usermods will show the notice again.

## 9. Contact

Kenneth Ballenegger — <https://github.com/kballenegger/usermods/issues>
