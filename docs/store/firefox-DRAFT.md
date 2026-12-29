# Firefox Add-ons submission draft for usermods 0.1.3

## Listing

| Field | Value |
| --- | --- |
| Name | usermods |
| Distribution | Listed on addons.mozilla.org, Firefox desktop 153.0 and later |
| Category | Web Development |
| License | MIT |
| Homepage | https://github.com/kballenegger/usermods |
| Support | https://github.com/kballenegger/usermods/issues |
| Privacy policy | https://github.com/kballenegger/usermods/blob/main/PRIVACY.md |
| Source required | Yes. WXT bundles TypeScript and React. Attach the source ZIP separately. |
| Payment | Free extension. A third-party model provider may charge for chat. |

### Summary

Write userscripts in the Firefox sidebar with a model you choose, or import your own. Try changes on the page and save the ones you want.

### Description

Want a wider Wikipedia article? Open the sidebar and describe what to change. The model can inspect the page and run a draft on it during the conversation. Review the code, edit it or run it again. Choose Save & enable to apply it on future visits.

You can also use usermods without a model. Import a .user.js file, install a script from a URL or bring over a Tampermonkey backup. See which scripts match the current site, switch them off or export them. Review updates before installing them.

To run scripts, open Settings and choose Enable user scripts. Firefox asks for this permission separately.

Chat requires a provider you connect, such as an OpenAI-compatible server. Your messages, page address and title go directly to that provider. The model can request page text, screenshots and script results. Use chat only on pages you want to share with that provider. Firefox builds send no usage reports.

### Release notes

The first Firefox release adds a window sidebar and optional permission to run userscripts. Saved scripts resume when you grant access again.

### Listing artwork

Use the [128 px icon](../../public/icon/128.png) and these existing captures of the shared panel. They show the extension UI without browser controls.

1. [Try a proposed change](../screenshots/01-chat-proposal.png). Review the script and decide whether to save it.
2. [Compare revisions](../screenshots/10-artifact-diff.png). See which lines changed after a follow-up request.
3. [Manage installed scripts](../screenshots/03-mods.png). Import a file or switch a script off for the current site.

## Data disclosure

Select data transmission. Match the four required categories in the Firefox manifest. There are no optional data categories. Firefox's separate optional `userScripts` permission controls execution.

| Category | What goes where |
| --- | --- |
| Website activity | Chat sends the current URL and page title to the selected provider. |
| Website content | Tools can return page text or structure, element details, screenshots and script output. An update review sends both script versions to the provider on request. |
| Authentication information | Provider requests use the configured API key or subscription token. Optional sign-in and token refresh contact the vendor. |
| Personal communications | Messages, conversation history and attached images go to the provider. Switching providers sends the conversation to the new one on the next message. |

Settings, credentials, chats and mods live in local extension storage. The first chat requires acknowledgement of the data notice. Model discovery contacts the configured provider. Script installs fetch the selected source and declared resources. Update checks are on by default, at most daily per script, and can be disabled. Checks do not install updates. Installed scripts can make requests to hosts allowed by their `@connect` declarations. See the [privacy policy](../../PRIVACY.md) for details.

## Reviewer notes

usermods is a userscript manager. No account or model key is needed for this test. Save the following as `review.user.js`.

```js
// ==UserScript==
// @name         Firefox review
// @version      1.0
// @match        https://example.com/*
// @grant        none
// ==/UserScript==
document.querySelector('h1').textContent = 'usermods is running';
```

1. Open https://example.com/ and click the toolbar button. In Mods, choose Import file, select the file, review it and click Install. Make sure the mod is on.
2. In Settings choose Enable user scripts. Select the permission in Firefox's prompt and click Allow. Reload the page. Its heading should read "usermods is running".
3. In about:addons open usermods, then Permissions. Revoke user scripts and reload the page. The original heading returns. Grant again and reload to restore the change. Delete the mod in Mods.
4. To test chat with a configured provider, acknowledge the notice, add the provider in Settings and pick a model in Chat. Ask it to turn the heading blue on example.com. A draft can run before saving. Inspect the proposal and choose Save & enable, then reload.

The extension uses storage for local state, tabs for page context and chat handoff, scripting for page tools and declarativeNetRequest for .user.js navigation to the install preview. Site access lets users choose the sites their scripts run on and connect to their own providers. The optional userScripts API runs one-off drafts and saved scripts. Imported scripts can include @require libraries. The extension bundles its own UI and runtime.

### Local validation

Mozilla addons-linter 10.18.0 reported zero errors and 12 warnings. Eight flag Chrome sidePanel calls behind runtime checks. Firefox opens sidebarAction instead. Two flag React DOM's innerHTML implementation. The other two come from Markdown dependencies that decode character references and feed text into the Markdown tokenizer. The tokenizer's document().write is a parser call. See [the Markdown renderer](../../entrypoints/sidepanel/Markdown.tsx).

This local check used patched parser dependencies in an isolated install with the domhandler isTag export restored for css-select. AMO runs its own validation.

## Rebuild from the source attachment

Use Node.js 24.22.2 and npm 11.19.1. Extract `usermods-0.1.3-sources.zip` into an empty directory. Run these commands from the directory containing package-lock.json with USERMODS_TEST_BUILD and USERMODS_STORE unset.

```sh
npm ci
npm run build:firefox
unzip -q /path/to/usermods-0.1.3-firefox.xpi -d reference
diff -qr reference .output/firefox-mv3
```

An empty diff means every unpacked file matches the unsigned submission. To produce both attachments from the release checkout, run `npm run zip:firefox`. Use the Firefox XPI and the matching sources ZIP in .output. The source archive name is shared across browser targets, so keep the pair together.

## Before submission

Confirm access to the [AMO developer hub](https://addons.mozilla.org/developers/) and the account's agreement status. Check whether the account already owns `usermods@kballenegger.com`. A public lookup cannot establish ownership. If reviewers need hosted chat access, arrange a working test endpoint and key in the private review form. Keep credentials out of the listing and source ZIP.
