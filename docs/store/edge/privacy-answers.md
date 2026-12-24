# Partner Center privacy answers: Sectionmark

For the **Privacy** page in Partner Center ([Microsoft's description, step 6](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension)). Every answer describes `sectionmark-edge-0.2.0.zip`. **OWEN** marks a choice only you can make.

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

Partner Center should show a box for each of these three, and no others.

**activeTab**
```
Lets Sectionmark read the current tab only when the user clicks its button or presses its shortcut. It is used to get the page address and read the case details. The extension requests no host permissions, so it cannot read pages in the background.
```
In the code: `readPage()` in `popup.js` runs when the popup opens.

**scripting**
```
Runs the extension's own packaged file, src/scrapers.js, in the current tab after the user opens Sectionmark. The script reads the case name, citations, court, date and docket number from the page and returns them to the form. It does not change the page.
```
In the code: two `chrome.scripting.executeScript` calls in `readPage()`, `popup.js`.

**storage**
```
Saves the user's captured cases (up to 500) and their current matter and section on their own computer, so the list is still there after the browser restarts. Only local storage is used, not sync.
```
In the code: `chrome.storage.local` in `popup.js`, with the keys `captures`, `matter` and `section`.

## Are you using remote code?

**No, I am not using remote code.** All scripts are in the zip. It has no `fetch`, no `eval` and no web addresses; `test/edge-build.test.js` checks for network calls and addresses.

## Data usage: what user data do you plan to collect?

**OWEN: your call, because this is your public certification.** The facts:

- Nothing leaves the computer: the package has no network code and there is no server.
- It does read page content when opened, and Save keeps each case's page address, name and time on the computer.
- The form asks what you "plan to collect from users now or in the future". The page we read doesn't say whether local-only storage counts. The form's **FAQ** link may; open it before you tick.

| Box | Suggested | Why |
| --- | --- | --- |
| Personally identifiable information | No | None requested. A user could type a client's name as the matter; it stays local |
| Health information | No | Not handled |
| Financial and payment information | No | Not handled |
| Authentication information | No | No sign-in in this package |
| Personal communications | No | Not handled |
| Location | No | Not handled |
| Web history | **Yes, to be cautious** | A saved case includes the page address and time, which is close to the form's own example. Only pages the user saves |
| User activity | No | No click, scroll or key logging |
| Website content | **Yes, to be cautious** | It reads case details from the page |

Ticking the two boxes discloses more than strictly leaves the computer, which is nothing, and PRIVACY.md explains that. Ticking none is defensible if the FAQ says local-only data doesn't count. The boxes appear on the public listing.

## Certifications

**OWEN: you certify these.** The code supports all three, and Microsoft requires all three.

| Statement | What the code shows |
| --- | --- |
| I do not sell or transfer user data to third parties, outside of the approved use cases | No network code |
| I do not use or transfer user data for purposes that are unrelated to my item's single purpose | Data is used only to show, copy and export the list |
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
