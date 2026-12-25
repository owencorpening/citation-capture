# Sectionmark for Firefox

Built and tried 2026-12-25, on the code after 0.2.0. **It works in Firefox and is ready for Owen to try and submit.** Nothing was submitted and no Mozilla account was made.

| Command | What it does |
| --- | --- |
| `npm run package:firefox` | Makes `dist/sectionmark-firefox-<version>.zip` |
| `npm run lint:firefox` | Mozilla's checks, `web-ext` 10.10.0. Run the first command before it |
| `npm run test:firefox` | Makes the package and tries it in a headless Firefox with a temporary profile. `FIREFOX_PATH` picks another Firefox |

GitHub makes and lints the package on every pull request. It doesn't start Firefox, so run the third command before each upload.

## What works

Checked in Firefox 162 and in 140, the oldest version allowed. The extension was really installed and opened from its toolbar button, on the pages in `test/fixtures` served under the real sites' addresses:

- Reads a CourtListener case, a Google Scholar case and a Cornell LII statute
- Fills in a selected passage and its page
- Saves, and remembers the matter and section
- Copies the citation, the short form and the whole list, with case names in italics
- Exports the CSV from the popup and from the full list
- Opens the full list from the popup
- Look up: Firefox's own permission question refused, then allowed, one lookup answered by a stand-in for CourtListener, then turned off

## What differs from the Chrome and Edge versions

The package is the Edge one (no Google Sheets, because Firefox doesn't have that sign-in either) with two changes, both made by `tools/build-firefox.js`. The Chrome files and the Edge zip don't change.

1. **The manifest** has a Firefox block: the add-on's ID, the oldest version, and what data it sends.
2. **Look up asks one more thing.** Mozilla wants [consent for data an add-on sends](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/). Look up sends the user's CourtListener token (Mozilla's "authentication information", which always needs a clear yes) and a citation that may come from the page ("website content"). Firefox asks about both in the same question as access to courtlistener.com, when the user turns Look up on. Nothing is asked at install.

No difference was found in the clipboard or in reading pages, so nothing was changed there. The popup stays open while Firefox asks its question.

## Oldest version: 140

Firefox 140 is the first with that data question on a computer. Everything else the extension uses is older. Phones are left out: nobody has looked at how the popup works there.

## Lint

**0 errors, 1 warning:** `KEY_FIREFOX_ANDROID_UNSUPPORTED_BY_MIN_VERSION`. Firefox for Android has the data question only from version 142, and the package says 140. It doesn't matter if the listing is for computers only, and it doesn't block an upload.

## Not checked

- Any live site. The pages were the test fixtures.
- The **Alt+Shift+C** shortcut as a key press. The test opens the popup with the same code.
- A lookup on the real CourtListener. In the test, the popup's request went out through the extension's full list page, because the test tools can't answer for the popup itself.
- Firefox on Windows and on a Mac.

## Owen's steps

1. **Try it.** Run `npm run package:firefox`. In Firefox, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and pick the zip. On a CourtListener case, press **Alt+Shift+C**, save, copy into a document, and export. If you have a CourtListener token, turn on Look up and look one case up. The add-on goes away when Firefox closes.
2. **Decide on the ID:** `sectionmark@owensappliedthinking.com`, in `tools/build-firefox.js`. It looks like an email address but needn't be one. It can never change after the first upload.
3. **Fix the privacy policy first.** [PRIVACY.md](../PRIVACY.md) speaks only of Microsoft Edge. Add Firefox where it names Edge.
4. **Release first,** with `bin/release`, so Firefox gets the same version as Edge. Then run `npm run test:firefox`, which also makes the zip.
5. **Upload.** Sign in to the [Developer Hub](https://addons.mozilla.org/developers/) with a Mozilla account. Choose **Submit a New Add-on**, then **On this site**, and pick the zip. Expect the one warning. ([Mozilla's guide](https://extensionworkshop.com/documentation/publish/submitting-an-add-on/))
6. **Platforms:** Firefox for computers, not Android.
7. **Source code:** answer No. Nothing is minified or built from other code.
8. **Listing:** take the text from [store/edge/listing.md](store/edge/listing.md). Take new screenshots in Firefox. License: All Rights Reserved, unless you decide otherwise.
9. **Notes for reviewers:** "No account needed. Open any case on courtlistener.com and click the button. Look up is optional and needs a free CourtListener token."
