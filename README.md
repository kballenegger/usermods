<p align="center"><img src="docs/banner.png" alt="usermods. Your web. Your rules. Vibe-code userscripts in place." width="100%"></p>

# usermods

**Vibe-code userscripts in place.** An open-source browser extension that lets you customize any website by chatting with the LLM of your choice.

<p align="center"><a href="https://chromewebstore.google.com/detail/usermods/dhmdjekbeinhhnfhcgnkgdpgdafpboic"><img src="docs/store-button.svg" alt="Add to Chrome: free on the Chrome Web Store" width="590"></a></p>

Open the side panel on any page, describe what you want changed, and usermods inspects the page, writes a userscript, tests it live, and hands it to you with *Try* and *Save* buttons. Saved mods run automatically on every matching page load. Export them as standard `.user.js` files, share them as a GitHub gist or on Greasy Fork from your own signed-in tab (usermods fills the form; you press the button), install ones from Greasy Fork or any page that offers one, or [migrate your whole Tampermonkey library in one file](docs/guide.md#migrating-from-tampermonkey).

Userscripts, userstyles, usermods.

https://github.com/user-attachments/assets/b2102d80-e0ff-447f-a1c9-9c62583c4786

<p align="center"><img src="docs/screenshots/hero-github.png" alt="usermods in the Chrome side panel next to a GitHub repository page, mid-conversation: a proposed mod that collapses the file list is saved and enabled, and the user is asking for a follow-up change." width="100%"></p>

## Why

- **Any backend.** Anthropic's API, OpenAI, OpenRouter, or anything OpenAI-compatible: Ollama, LM Studio, vLLM, mlx_lm. Your key, your machine, no account, no hosted service.
- **Use the subscription you already pay for.** Sign in with ChatGPT (Plus, Pro, Team) or SuperGrok / X Premium+ straight from Settings. No API key, no local proxy, no per-token bill. (From version 0.1.2 in the Chrome Web Store; 0.1.1 leaves it out.)
- **The model actually sees the page.** It reads a pruned DOM, lists elements, reads computed styles, takes screenshots, and runs scripts to test its work before proposing anything.
- **One-off tasks too.** "Scroll to the bottom, open every carousel, and give me download links for all the photos" runs as a script, no mod required.
- **Portable.** Mods are plain userscripts with a `==UserScript==` header. Nothing proprietary. **MIT.**

## Status

Early, and working end to end: chat, page inspection, live testing, propose, save, run on load, edit an installed mod in chat, import and export. Version 0.1.2 is live on the [Chrome Web Store](https://chromewebstore.google.com/detail/usermods/dhmdjekbeinhhnfhcgnkgdpgdafpboic); the Safari build runs on Mac, iPhone and iPad. For Firefox, see [temporary installation](#install-on-firefox). See [Roadmap](docs/roadmap.md).

## Screenshots

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/02-chat-refs.png" alt="The composer holding an @img.mw-file-element chip produced by the element picker.">
      <sub><b>Point at an element.</b> <b>+</b> → <i>Point at element</i>, then click one on the page: an <code>@reference</code> drops into your message, so you can say "this" and mean it.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/12-model-picker.png" alt="The model dropdown open from the chip in the chat bar: a filter field, the models of two connected providers grouped under their names, and a Thinking row.">
      <sub><b>Pick the model in the chat.</b> One chip holds every connected provider's models and the Thinking level. Change it mid-conversation and the next turn goes to the new one.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/03-mods.png" alt="The Mods view listing three saved mods, split into the ones matching this site and the rest.">
      <sub><b>Mods.</b> Saved scripts, split by whether they match the page you are on. Toggle, run, export or delete each one.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/05-install.png" alt="The install page previewing a script fetched from Greasy Fork, with its matches, GM permissions and required library.">
      <sub><b>Installing an outside script.</b> A <code>.user.js</code> link shows what it matches, what it is granted and what it loads, before anything is saved.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/07-dashboard.png" alt="The dashboard, showing the overview strip, chats grouped by host, and a transcript preview.">
      <sub><b>Dashboard.</b> Every chat and every mod across every site, in a full tab.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/01-chat-proposal-light.png" alt="The proposal conversation in the day theme: white panels on a cool blue-white page, a blue active tab and the hero card edged in magenta.">
      <sub><b>Light and dark.</b> The panel follows your OS, and day is its own design pass rather than night inverted.</sub>
    </td>
  </tr>
</table>

More, including every screen in both themes and the iPhone build: **[docs/screenshots.md](docs/screenshots.md)**.

## Features

- **Chat that inspects the page and writes a mod** — it reads the real DOM, tries things with `run_script`, tests the finished script the way the saved mod will run (on a fresh page load when that matters), and only then proposes something you can Try and Save. The proposal says how it was tested.
- **Any provider, including subscriptions** — Anthropic, OpenAI, xAI, OpenRouter, any OpenAI-compatible endpoint, ChatGPT and SuperGrok sign-in. Connect several; pick the model and its thinking level per chat, and switch mid-conversation.
- **Edit any installed mod in chat** — including ones you imported. *Update mod* writes back over the same mod, header and stored values intact.
- **Tampermonkey import and GM compatibility** — one backup file brings the whole library across, with the `GM_*` API, `@require`, `@resource` and `@connect` the scripts expect.
- **Images and screenshots** — paste or drop a mockup into the composer, and the model can capture the tab to check its own work. Text-only endpoints are detected and told to work structurally instead.
- **Drafts with versions** — each chat keeps one draft mod with a version strip, line diffs and an undoable roll back.
- **Dashboard** — every chat and every mod across every site in a full tab, with search, bulk actions and a source editor.
- **Safari** — the same extension on Mac, iPhone and iPad, subscription sign-in included.
- **Firefox** — the same extension on Firefox 153+: user scripts as an optional permission, the browser-level sidebar, and the `.xpi` package (see [Install on Firefox](#install-on-firefox)).

## Install from the Chrome Web Store

Requires Chrome 135+.

1. **[Add usermods to Chrome](https://chromewebstore.google.com/detail/usermods/dhmdjekbeinhhnfhcgnkgdpgdafpboic).**
2. Open `chrome://extensions`, click **Details** on usermods, and turn on **Allow User Scripts**. Chrome requires this toggle for any extension that runs user scripts, including Tampermonkey.
3. Click the usermods icon to open the side panel **on that tab**. Go to **Settings**, click a preset under **Add provider**, and paste a key (or a local server URL). It saves as you type. Back in **Chat**, the model is the chip in the chat bar.

Chrome Web Store version 0.1.2 includes ChatGPT and SuperGrok sign-in.

## Install (from source)

Requires Node 22+ and Chrome 135+.

```sh
npm install
npm run build
```

Then in Chrome:

1. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and pick `.output/chrome-mv3`.
2. Click **Details** on usermods and turn on **Allow User Scripts**. Chrome requires this toggle for any extension that runs user scripts, including Tampermonkey.
3. Click the usermods icon to open the side panel **on that tab**. Go to **Settings**, click a preset under **Add provider**, and paste a key (or a local server URL). It saves as you type. Back in **Chat**, the model is the chip in the chat bar.

### Install on Safari for Mac

[Download usermods for Mac](https://github.com/kballenegger/usermods/releases/latest/download/usermods.dmg) and open the disk image. Drag usermods to Applications, open it once, then turn it on in Safari > Settings > Extensions.

See [the Safari guide](docs/safari.md) for site permissions and instructions to build from source on Mac, iPhone and iPad.

### Install on Firefox

Requires Firefox 153+ and Node 22+.

```sh
npm install
npm run build:firefox
npm run zip:firefox
```

For a temporary install, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**
and select `.output/firefox-mv3/manifest.json`. In usermods Settings, click **Enable user scripts**
then select the permission in Firefox's prompt and click **Allow**. Revoke access in **about:addons → usermods → Permissions**.

`npm run zip:firefox` produces an unsigned `.output/usermods-<version>-firefox.xpi` for review.
A permanent installation on standard Firefox requires a Mozilla-signed build.

## Learn more

- **[docs/guide.md](docs/guide.md)** — using usermods: providers, picking the model and thinking level, subscriptions, editing a mod, importing and migrating, images, the dashboard, where the panel opens.
- **[docs/gm-api.md](docs/gm-api.md)** — the `GM_*` compatibility table, `@connect`, and the page world.
- **[docs/architecture.md](docs/architecture.md)** — how it works: the agent loop, drafts, compaction, storage, the test harness, security notes.
- **[docs/safari.md](docs/safari.md)** — the Safari build, its limitations and what has been seen running.
- **[docs/screenshots.md](docs/screenshots.md)** — the full gallery. **[docs/design.md](docs/design.md)** — the style guide.
- **[docs/roadmap.md](docs/roadmap.md)** — what is next. **[CHANGELOG.md](CHANGELOG.md)** — what changed.

## Privacy

usermods has no account. Chrome builds with usage reporting send counts by default. Turn off **Share usage counts** under **Settings → Advanced** to opt out. The developer can count panel opens, messages submitted, mods saved from chat and script installs. The reports contain no page or chat content. To change a page, the model has to see it, so when you send a message usermods sends — **directly from your browser to the provider you picked for that chat, and nowhere else** — your message, the page's address and title, a pruned copy of its HTML, details of elements it looks up or you point at, and a screenshot of the visible tab when the model asks for one. If the page is your mailbox or your bank, that content goes too; close the panel on pages you would rather not share. With a local model, your pages and messages stay on your machine.

Your API key, subscription tokens, saved mods, their `GM_setValue` stores and your chat history all live in extension local storage on your device. Keys and tokens are sent only to the endpoint they authenticate.

The panel explains what goes to your model provider before your first message, and the notice is always available again from Settings → *Review data notice*. The full policy is in [PRIVACY.md](PRIVACY.md); the Chrome Web Store submission material is in [docs/store/](docs/store/).

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) covers the setup, the npm
scripts, where everything lives, how to add a provider, and the one hard rule: every fix lands with a
regression test. The [Code of Conduct](CODE_OF_CONDUCT.md) sets out how this project is run and the
one line it draws.

## Author

Made by [Kenneth Ballenegger](https://github.com/kballenegger).

## License

MIT © Kenneth Ballenegger
