# Partner Center privacy answers: Sectionmark

For the **Privacy** page in Partner Center ([Microsoft's description, step 6](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension)). Every answer describes the next release, the first with **Look up on CourtListener**. `sectionmark-edge-0.2.0.zip`, built before it, has no network code at all: **don't submit these answers with that zip, or that zip's old answers with a newer one.** **OWEN** marks a choice only you can make.

**At the next release:** `extension/` now also reads a passage the user selected and the page numbers in the opinion, and injects src/selection.js as well as src/scrapers.js. The 0.2.0 zip doesn't. Add both to the answers below when you rebuild it; PRIVACY.md already says so.

## Read first: the Edge package has no Google Sheets

`tools/build-edge.js` leaves out `src/sheets.js`, the `identity` permission and the `oauth2` block with its `drive.file` scope. `extension/` still has them.

- `sheets.js` signs in with `chrome.identity.getAuthToken`, and [Edge doesn't support that call](https://learn.microsoft.com/en-us/microsoft-edge/extensions/developer-guide/api-support). It would fail in Edge even with a real client ID.
- The client ID is still a placeholder, so the feature is off anyway. Microsoft's step 6 says to remove permissions the extension doesn't need before continuing.

**OWEN:** if you want Sheets in Edge, it needs a different sign-in (`identity.launchWebAuthFlow`) and new answers; see the last section. Nothing here blocks adding it in a later version.

## Single purpose description

```
Sectionmark logs legal case citations. When the user opens it on a web page, it reads the case name, citation, court, date and docket number into an editable form, and saves the result to a list in the browser, tagged with the user's matter and section, to copy or export as CSV.
```

## Permission justification

Partner Center should show a box for each of these three. It may also ask about the optional site access; the answer is below them.

**activeTab**
```
Lets Sectionmark read the current tab only when the user clicks its button or presses its shortcut. It is used to get the page address and read the case details. The extension has no host permissions when installed, so it cannot read pages in the background.
```
In the code: `readPage()` in `popup.js` runs when the popup opens.

**scripting**
```
Runs the extension's own packaged file, src/scrapers.js, in the current tab after the user opens Sectionmark. The script reads the case name, citations, court, date and docket number from the page and returns them to the form. It does not change the page.
```
In the code: two `chrome.scripting.executeScript` calls in `readPage()`, `popup.js`.

**storage**
```
Saves the user's captured cases (up to 500) and their current matter and section on their own computer, so the list is still there after the browser restarts. If the user turns on Look up, their own CourtListener token is kept there too. Only local storage is used, not sync.
```
In the code: `chrome.storage.local`, with the keys `captures`, `matter`, `section` and `courtListenerToken`.

**Optional site access: https://www.courtlistener.com/***
```
Requested only when the user turns on Look up by pasting their own CourtListener API token. When they then click Look up, the extension sends the citation they typed (volume, reporter, page) to CourtListener's citation lookup API and shows which case is listed there. Turning the feature off removes the access and the token. The extension does not read or change courtlistener.com pages with it.
```
In the code: `src/lookup.js`.

## Are you using remote code?

**No, I am not using remote code.** All scripts are in the zip. It has no `eval`. The only network call is Look up's, which gets data (JSON), never code; `test/edge-build.test.js` checks that no other file has a network call or another site's address.

## Data usage: what user data do you plan to collect?

**OWEN: your call, because this is your public certification.** The facts:

- Nothing leaves the computer unless the user turns on Look up. Then each click on **Look up** sends to courtlistener.com the citation (volume, reporter and page) and the user's own API token, over HTTPS. Never the case name, the quote, the matter, the section, the page address or saved cases. Nothing goes to the developer, and there is no server.
- It does read page content when opened, and Save keeps each case's page address, name and time on the computer.
- The form asks what you "plan to collect from users now or in the future". The page we read doesn't say whether local-only storage counts. The form's **FAQ** link may; open it before you tick.

| Box | Suggested | Why |
| --- | --- | --- |
| Personally identifiable information | No | None requested. A user could type a client's name as the matter; it stays local |
| Health information | No | Not handled |
| Financial and payment information | No | Not handled |
| Authentication information | **Yes, to be cautious** | If the user turns on Look up, their CourtListener API token is kept on the computer and sent only to CourtListener |
| Personal communications | No | Not handled |
| Location | No | Not handled |
| Web history | **Yes, to be cautious** | A saved case includes the page address and time, which is close to the form's own example. Only pages the user saves |
| User activity | No | No click, scroll or key logging |
| Website content | **Yes, to be cautious** | It reads case details from the page |

With Look up on, the citation and the token go to CourtListener; the web history and website content behind the other two boxes never leave the computer. PRIVACY.md explains both. Ticking none is defensible if the FAQ says local-only data doesn't count. The boxes appear on the public listing.

## Certifications

**OWEN: you certify these.** The code supports all three, and Microsoft requires all three.

| Statement | What the code shows |
| --- | --- |
| I do not sell or transfer user data to third parties, outside of the approved use cases | The only transfer is Look up: the user's citation and token, to CourtListener, at the user's click |
| I do not use or transfer user data for purposes that are unrelated to my item's single purpose | Data is used only to show, copy and export the list, and to look up a citation when the user asks |
| I do not use or transfer user data to determine creditworthiness or for lending purposes | Not done |

## Privacy policy URL

```
https://github.com/owencorpening/citation-capture/blob/master/PRIVACY.md
```

**OWEN:** read [PRIVACY.md](../../../PRIVACY.md) before you submit. It was drafted for this listing from what the code does, and it is published in your name. It hasn't been reviewed by a lawyer.

## If Google Sheets is added to the Edge version later

Upload a new version and change these answers and PRIVACY.md first:

- **identity:** "Signs the user in to Google, only if they choose to save to a sheet."
- **Scope:** `https://www.googleapis.com/auth/drive.file` only, which limits the extension to files it created.
- **Data:** saved rows would go from the browser to the user's own Google Drive, still not to the developer. Revisit "Authentication information", because the extension would handle a Google access token.
- **Certification notes:** Microsoft's policy 1.3.1 asks for a test account, or a reason one can't be given.
