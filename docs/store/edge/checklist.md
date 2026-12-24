# Submitting Sectionmark to Edge Add-ons: checklist for Owen

Steps are from Microsoft's [Publish a Microsoft Edge extension](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension), read 2026-12-23. Partner Center itself wasn't opened, so a label may differ slightly.

## Files

| What | File |
| --- | --- |
| Package to upload | `docs/store/edge/sectionmark-edge-0.2.0.zip` (manifest version 0.2.0) |
| Logo | `docs/store/edge-logo-300.png` |
| Screenshots | `docs/store/edge/screenshot-1-capture.png`, `screenshot-2-state-case.png`, `screenshot-3-saved-list.png` |
| Listing text | [listing.md](listing.md) |
| Privacy answers | [privacy-answers.md](privacy-answers.md) |

To rebuild the zip after a code change: raise `version` in `extension/manifest.json`, run `node tools/build-edge.js`, delete the old zip, then run `npm test`. A test fails if the zip doesn't match the code.

**The zip is behind the code (Dec 24, 2026).** `extension/` now has the full list page (edit, delete, filter, Copy list) and the warning at 500 captures; the 0.2.0 zip doesn't. When you rebuild it for the next release:

- Take the `todo` off the zip test in `test/edge-build.test.js`.
- In listing.md, change "Keeps up to 500 cases and shows the latest 20" and add the full list.
- In privacy-answers.md, say storage is used in `src/saved.js` too.
- Retake all three screenshots: none shows the Docket number box or the link to the full list.

## Decide first

- [ ] **No Google Sheets in the Edge version.** OK? Edge doesn't support the sign-in it uses ([why](privacy-answers.md)).
- [ ] **Submit now or wait?** Microsoft's policies don't allow experimental or test-only builds. The README and listing now describe a finished 0.2.0 that supports CourtListener only. SPEC.md's definition of done still has open boxes; they cover other sites, Google Sheets, the Chrome Web Store and a week with real users, and none is part of this package's listing. The one gap that matters here is the next section: it hasn't been run in Edge.
- [ ] **Data usage boxes**, **support contact** and **website link:** marked OWEN in the two files above.
- [ ] **Read [PRIVACY.md](../../../PRIVACY.md)** and confirm you're happy to publish it in your name.

## Try it in Edge

This package has been run in Chrome for Testing 151, not in Edge.

1. [ ] Unzip the package into a folder.
2. [ ] In Edge, open `edge://extensions`, turn on **Developer mode**, click **Load unpacked** and choose that folder.
3. [ ] Open <https://www.courtlistener.com/opinion/107252/miranda-v-arizona/> and click Sectionmark. The preview should read `Miranda v. Arizona, 384 U.S. 436 (1966).`
4. [ ] Close it and press **Alt+Shift+C**. It should open again. The test browser had the shortcut registered, but simulated key presses didn't trigger it, so this is unconfirmed.
5. [ ] Save, Copy citation, Export CSV, then Clear list.

## In Partner Center

1. [ ] **Account.** Sign in at <https://partner.microsoft.com/dashboard/microsoftedge/public/login?ref=dd>. If you aren't registered for the Edge program, [register first](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/create-dev-account). There is no fee. It needs a personal Microsoft account, and you can make one from your GitHub account.
2. [ ] **Create new extension**, then upload the zip. Check it shows Sectionmark 0.2.0, then **Continue**.
3. [ ] **Availability.** Visibility **Public**, all markets (both are the defaults). Choose **Hidden** if you want a link-only trial first. **Save & Continue**.
4. [ ] **Properties.** Category, website and support contact from listing.md. Leave **Mature content** unticked. **Save & Continue**.
5. [ ] **Privacy.** Paste from privacy-answers.md. You should see three permissions: activeTab, scripting, storage, and from the version with Look up, an optional one for courtlistener.com. If you see `identity`, the wrong zip was uploaded. **Save & Continue**.
6. [ ] **Store listings.** On the English row click **Edit details**. Paste the description, upload the logo and the three screenshots, add the seven search terms, then **Save draft**. Name and short description come from the zip.
7. [ ] Check the language row says **Complete**, then click **Publish**. This opens the notes page; it doesn't submit yet.
8. [ ] Paste the notes below into **Notes for certification**, then click **Publish** again. That submits it.
9. [ ] Wait. Microsoft says certification can take up to seven business days. The status then changes to **In the Store**.

## Notes for certification

```
No account or sign-in is needed.

To test:
1. Open https://www.courtlistener.com/opinion/107252/miranda-v-arizona/
2. Click the Sectionmark button in the toolbar. The form fills in with the case name, citation 384 U.S. 436, court and date.
3. Type a matter (for example, Smith v. Jones) and a section, then click Save. The case appears under Recent.
4. Click Copy citation to copy it, or Export CSV to download the list.
5. Click Clear list twice to remove the saved cases.

On a page that is not a supported case page, Sectionmark fills in the page title and link and the user types the citation. The extension stores its data only in local extension storage. It makes no network requests unless the user turns on Look up with their own CourtListener API token; then a click on Look up sends one citation to courtlistener.com. Everything else works without it.
```

## After it's live

- [ ] Add the store link to the README and the Sectionmark page.
