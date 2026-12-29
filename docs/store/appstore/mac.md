# Mac App Store listing

Version 0.1.3, build 1 uses the full Safari extension. Run `node scripts/safari-xcode.mjs stage` before archiving for macOS. The Settings screenshot and review instructions include both subscription sign-ins.

## Promotional text

Tell your AI model what you want to change on a website. Try the script in Safari, review the code and save it for your next visit.

## Description

Make a wide article easier to read, hide a sidebar, or give a favorite site a dark theme. Open usermods in the Safari toolbar and describe what you want to change. Your AI model can inspect the page, write a userscript and try it on the spot. Read the code before you save it. Once enabled, the script runs when you return to that site.

Manage your scripts in Safari

Open Mods to see what runs on the current site. Switch scripts on or off, install a script from a file or link, or import a Tampermonkey backup. Preview each script's permissions and matching sites before you install it. Export your work as a .user.js file.

Choose a model

Use your own API key, connect to a model running on your Mac, or sign in with an existing ChatGPT or SuperGrok subscription. You can manage scripts without connecting a model. No usermods account is required.

What your model sees

When you use chat, the provider you choose receives your messages and page information, including the address, title, content and results of tests on the page. It can also receive images you attach and screenshots it requests. Your keys and saved scripts stay on your Mac.

Get started

Open usermods once, enable it in Safari Settings under Extensions, and grant website access. Visit a page and click usermods in the toolbar.

Source code is available under the MIT license at https://github.com/kballenegger/usermods

## Keywords

safari,extension,customize,website,ai,llm,agent,chatbot,javascript,css,tweak,web,dark mode,hide,mod

## Links

- [Support](https://github.com/kballenegger/usermods/issues)
- [Marketing](https://github.com/kballenegger/usermods)

## Screenshots

The three 2560 × 1600 images pair the Mac popup with a caption. Playwright WebKit rendered the built popup at 420 × 560 points with a fine pointer and the dark theme. The sample Wikipedia conversation uses the App Store fixture in [safari-preview.mjs](../../../scripts/safari-preview.mjs) with a shorter desktop reply.

1. [Review a proposed script](screenshots/mac-01.png)
2. [Manage scripts for a site](screenshots/mac-02.png)
3. [Choose a model provider](screenshots/mac-03.png)
