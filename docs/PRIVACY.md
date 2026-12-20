# Data handling in BugFlow 1.1.0

## What capture reads

Only a deliberate capture on a regular HTTP or HTTPS tab starts collection. Browser pages, private tabs and pages that block extension scripts are excluded. There is no background polling, persistent page script, analytics service or remote executable code.

The popup compares the active tab and page before and after the visible-area screenshot. A temporary page script measures the viewport and common form and frame rectangles. It returns the website origin, width, height, pixel ratio, load duration and aggregate resource counts. It does not read form values, storage contents, request bodies, request headers, cookies, console logs, stack traces or the names of individual resources. The popup uses the tab URL temporarily to check whether navigation occurred. The report retains the origin only. The browser family, major version and platform are derived locally.

Resource counts reflect the entries Chrome exposes. The slow count uses durations over one second. HTTP error counts use visible resource response codes from 400 to 599. Missing timing entries, cross-origin restrictions and ongoing loads can yield incomplete results. A zero count does not prove that the page is healthy.

## Image and text limits

Raw screenshot pixels may include sensitive information. The popup covers common visible text inputs, selects, text areas, editable elements, embedded objects and frames with solid rectangles before handing off the image. Moving elements, text rendered outside fields, shadow DOM, video, custom controls, content drawn on a canvas and imported images can expose private data. Always check the full image and manually cover sensitive regions. Images can be resized to fit the editor or temporary storage. Large captures can be converted to JPEG before editing.

Drafts keep original typed text. Exports and issue previews remove common token patterns, email addresses, long card-like digit sequences, authorization and cookie headers, and path or query components of recognized HTTP(S) or FTP addresses. These heuristics can miss secrets and can also remove useful information. They do not examine screenshot text. Hostnames, personal names, typed numbers and custom credentials can remain visible. Inspect the result before sharing.

## Where data goes

- The current edit lives in the tab. A masked capture is passed via Chrome session storage and removed on pickup. A handoff older than one minute is rejected. Orphans are cleaned on a later capture or when the extension session ends.
- Saving a draft explicitly writes its text, selected project, destination, capture details, and flattened image to this browser profile's IndexedDB. Storage is unencrypted by this app. If persistent storage is blocked, the editor warns that the draft lives in memory. Delete unwanted saved copies from **Drafts**. Downloads and external copies are independent.
- File downloads and the clipboard are user-initiated. The exported HTML is self-contained and has no script. JSON and Markdown omit pixels.
- Local Control Center requests are opt-in reads. No report content or GitHub credential is sent there. GitHub writes require a user-confirmed preview and a repository-scoped token. Closing the review clears the token field. GitHub's retention rules apply to the issue and any image commit. BugFlow cannot recall a shared report.
- Users can revoke optional site access through Chrome's extension management page.

## Chrome permissions

| Permission | Purpose |
| --- | --- |
| activeTab | Temporary access to the page the user chose and its visible screenshot |
| scripting | Run a one-time measurement in the main frame's isolated world |
| storage | Temporary capture handoff and paired origin |
| Optional api.github.com | Only for a user-confirmed issue or image commit |
| Optional localhost or 127.0.0.1 | Read project and repository inventory from Control Center |

The host permissions cover the selected hostname. The code only calls the fixed API paths described in the integration notes. Chrome may remember the permission grant. BugFlow does not remember the GitHub token.

## Website and pairing in 1.1.0

The website serves public files. Like any web host, Cloudflare handles page requests, which include request metadata such as an IP address. This release adds no analytics or report upload endpoint. The web editor keeps drafts in the browser's IndexedDB and remembers the selected GitHub destination and paired extension ID locally. Clear site data to remove those values. Website and extension storage are separate.

The website never asks for a GitHub token. By default the review button copies Markdown to your clipboard and opens a blank issue form. Opting into a prefilled URL sends its text to GitHub and can put it in your browser history. Images must be attached manually in GitHub. The installed extension retains its separate API submission option.

The extension stores one paired HTTPS origin in Chrome local storage. Its event-driven service worker accepts only fixed requests to open a local editor, draft list or Control Center picker from a foreground, top-level tab on that origin. It cannot share a report, submit an issue, read private data or start a capture in response. Unpair in the extension popup to revoke the connection. Public GitHub, help and local dashboard links open only when selected.
