# App Store submission: iPhone and iPad

The runbook for the Safari build's first App Store submission, 0.1.1 (1), and the state of each step.
Companion files in this folder: [listing.md](listing.md) for every text field,
[reviewer-notes.md](reviewer-notes.md) for the App Review notes, `screenshots/` for the images and
how they were made. How the build itself is produced and checked is in
[docs/safari.md](../../safari.md#distribution).

As of 2026-12-22, App Store Connect lists iOS 0.1.1 build 2 as rejected under guideline
3.1.1. The submission has unresolved issues. macOS 1.0 is still in Prepare for Submission.
The steps below describe the original submission.

## The record

| | |
|---|---|
| App Store Connect | [usermods, Apple ID 6820909625](https://appstoreconnect.apple.com/apps/6820909625/distribution/info) |
| Team | 2TK86C98Z5 (Apple Developer Program, renews 2027-07-15) |
| Bundle IDs | `com.kballenegger.usermods`, `com.kballenegger.usermods.extension`, both registered as explicit App IDs |
| Platforms on the record | iOS (iPhone and iPad) and macOS, one record. **Only iOS is being submitted.** The macOS version stays in *Prepare for Submission*. |
| SKU, language | `usermods`, English (U.S.) |
| Price, availability | Free, all 175 territories |
| Categories | Developer Tools, then Utilities |
| Subtitle | `Vibe-code userscripts` (Apple's limit is 30 characters) |
| Age rating | 4+ |
| App privacy | Published: Data Not Collected (matches [PRIVACY.md](../../../PRIVACY.md); Safari sends no usage reports) |
| URLs | privacy policy, support and marketing already set, see [listing.md](listing.md) |
| Export compliance | answered by `ITSAppUsesNonExemptEncryption = false` in the app's Info.plist, so the build is not held |

The record was created on 2026-10-09 with everything above already filled in. What is left is the
build, the images, the text, and the Submit button.

## Which build

The one **with** the ChatGPT and SuperGrok subscription sign-ins: `npm run build:safari`, staged
without `--store`. Decided 2026-10-09. This is the opposite of the Chrome Web Store package, so the
review notes explain the sign-ins rather than saying they are absent, and the screenshots may show
them.

```
node scripts/safari-xcode.mjs archive --team 2TK86C98Z5
```

builds, archives, exports `.output/safari-archive/export/usermods.ipa` and checks it, without
uploading. Done on 2026-10-11 for 0.1.1 (1): the archive log confirmed 39 staged files in the
`.appex`, versions 0.1.1 across app, extension and manifest, and an export signed *Apple
Distribution* with App Store profiles for both bundles.

`archive` starts with `launch-check`: the Release build has to start and draw on an iPhone and an iPad
simulator on the newest runtime installed, and that runtime has to be at least as new as the SDK, or
nothing is archived. It exists because 0.1.1 (1) was rejected for crashing on launch on iPadOS 27.2
beta while passing every check here and a test on an iPhone; see
[docs/safari.md](../../safari.md#scene-lifecycle). App Review runs current betas, so before a
submission install the newest runtime Apple offers:

```
curl -s https://devimages-cdn.apple.com/downloads/xcode/simulators/index2.dvtdownloadableindex | plutil -p - | grep -E '"name" => "iOS 27'
xcodebuild -downloadPlatform iOS -buildVersion <build>
```

An App Store Connect build number can be used once, so a new upload of 0.1.1 needs `--build 2`.

## Steps

1. **Upload the build.** Same archive, no rebuild:

   ```
   node scripts/safari-xcode.mjs archive --no-build --no-stage --team 2TK86C98Z5 --upload
   ```

   This goes through the Apple account signed in to Xcode on this Mac. Processing takes a few
   minutes; the build then appears under **TestFlight → iOS builds**. If it asks for export
   compliance anyway, answer *No* to non-exempt encryption (standard HTTPS only).
2. **TestFlight on a real device.** Done on Kenneth's iPhone on 2026-10-13 (sign-in, a mod, a run surviving the popup's dismissal). That did not catch the launch crash, because a device on an older iOS than the SDK does not show it, so the device's iOS version counts: note it here, and use one on at least the SDK's major version if there is one. For a later build: install it from TestFlight on an iPhone, enable the
   extension (Settings → Apps → Safari → Extensions → usermods, allow on all websites), connect a
   provider, write one mod and reload the page. Check that a subscription sign-in completes and
   that a run survives the popup being dismissed; the simulator cannot prove either (see
   [docs/safari.md](../../safari.md#what-only-a-device-can-prove)). Take the device screenshots
   while you are there if the simulator ones in `screenshots/` are not wanted.
3. **App Store → iOS App → 0.1.1.** The record was created with version **1.0**; change the
   version string to **0.1.1** so it matches the build. Then:
   - **Build** → select 0.1.1 (1).
   - **Screenshots** → iPhone 6.9" and iPad 13" sets from `screenshots/`, in the order the
     README there gives. Apple derives the smaller sizes from these.
   - **Promotional text, Description, Keywords, What's New** → paste the blocks from
     [listing.md](listing.md).
   - **Support URL, Marketing URL, Copyright** → already set; confirm.
4. **App Review Information.** *Sign-in required* stays unticked (the app has no account).
   Contact: name, phone, email. **Notes** → paste the block from
   [reviewer-notes.md](reviewer-notes.md). It needs the reviewer endpoint and key: the existing
   reviewer key was extended on 2026-10-13 to a month past 2026-10-17, so it outlives a review; put
   its base URL and key in the two placeholders. Never commit them.
5. **Version release** → *Manually release this version*, so approval does not publish before the
   announcement post is ready.
6. **Add for Review → Submit.** iOS only; leave the macOS version alone.

Before pressing Submit:

- [ ] The archive that was uploaded passed `launch-check` on the newest runtime Apple offers, not just
      the newest one that happened to be installed.
- [ ] The uploaded build is 0.1.1 (1) and its status is *Ready to Submit* (not *Missing
      Compliance*).
- [ ] The version string on the record reads 0.1.1.
- [ ] The reviewer key works: `curl -s -H "Authorization: Bearer $KEY" "$BASE_URL/models"` lists
      the model the notes name, and the notes carry the real URL and key, not the placeholders.
- [ ] Every screenshot is the exact pixel size Apple asks for (`sips -g pixelWidth -g pixelHeight`).
- [ ] `PRIVACY.md` on `main` is the one the record links to.

After submitting, watch the developer mailbox: App Review writes there, and a rejection is a
message, not a dashboard alert. Resolution Center replies go through the record's page. When it is
approved, release it manually, tag the release, and post the "now on iPhone" note from the launch
plan.

## What the Chrome runbook has that this one does not

No permission justifications (Safari has no equivalent form; what the extension can do is in the
manifest and the review notes), no remote-code question (answered in the notes instead), and no
listing checker yet: `scripts/listing-check.mjs` counts the Chrome description, and the App Store
description in [listing.md](listing.md) states its own counts.
