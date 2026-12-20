# LKNZMZD BugFlow 1.1.0

A Manifest V3 extension for capturing a website bug, annotating the image, and preparing a GitHub issue. Captures start with a click. Drafts and exports work offline.

## Website and Cloudflare

[Open Cloudflare](https://dash.cloudflare.com/?to=/:account/workers-and-pages) · [Deployment guide](docs/CLOUDFLARE.md) · [Privacy](docs/PRIVACY.md)

Import this existing repository into Cloudflare Workers Builds. Use Worker name `lknzmzd-bugflow`, branch `main`, Node.js 24, build command `npm run build` and deploy command `npx wrangler deploy`. The assets folder is `site/`. The guide covers the optional Actions job, custom domains, Pages and rollback.

| Website button | What opens |
| --- | --- |
| New report or Open workspace | A browser editor for pasted or imported screenshots |
| Edit sample | An editable fictional report with annotations |
| Choose repository | A local destination for the next report |
| Review issue | A Markdown review with a clipboard handoff, or opt-in URL prefill, to GitHub |
| Open extension or Extension drafts | The paired extension's editor or draft list |
| Choose project | The extension's Control Center inventory picker |
| Local dashboard | The local frontend on port 5173 |

Pair by opening the installed extension on the production HTTPS site and choosing **Pair this website**. Verify the hostname in the popup. This saves one origin and allows the page to request opening three extension views. Unpair to revoke launches. Captures, extension drafts, submissions and credentials cannot be accessed through that connection. Web and extension drafts stay separate. The website does not accept a personal token. Review the copied text in GitHub and click its submission button to file the issue.

## Install on desktop Chrome

1. Extract the Chrome ZIP to a folder you can leave in place. If you have the source ZIP, use its `extension` folder instead.
2. Open `chrome://extensions` in Chrome 120 or later. Enable **Developer mode** and select **Load unpacked**.
3. Choose the folder that directly contains `manifest.json`. Pin **LKNZMZD BugFlow** in the extensions menu.
4. Open a regular HTTP or HTTPS site, reproduce a problem, open BugFlow, then choose **Capture this tab**. A new editor tab opens. For a saved draft or an image file choose **Open workspace**.

The demo HTML opens directly in a modern browser. It contains a fictional storefront, supports real annotations, local drafts and exports, and simulates both network integrations. It never requests credentials.

## Write a useful report

- Draw arrows, rectangles and pen strokes by dragging. Click to add text or numbered markers. Drag with **Redact** to cover personal details. Use the expand button for a larger workspace.
- Enter a concise title, severity, frequency and steps. Press Enter to insert a step, or Alt and an arrow key to move one. Explain what you expected and what actually happened.
- Open the sliders next to **Diagnostics** to exclude technical details or the website origin. **More details** shows aggregate resource timing data.
- Use **Save draft** or Ctrl/⌘ S to store a local copy. Draft text is retained as entered. A saved screenshot is flattened. You can undo while editing, but reopening a draft starts with the saved pixels.
- **Export → Full report** creates a single HTML file with the annotated image. JSON and Markdown contain filtered text and diagnostics. Download the PNG separately for another tracker.
- Imported screenshots replace any previous image, site origin and browser data. Check that the retained written steps still match.

## Send to GitHub from the extension

1. Enter a repository as `owner/repository`, or choose one through Control Center. Verify who can see it.
2. Choose **Review issue**. Check the title, outgoing Markdown and destination. Redact any remaining sensitive text or pixels before sending.
3. Create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) limited to that repository, with **Issues → Read and write**. Use a short expiry. Enter it only in the extension's review dialog.
4. The default action creates a text issue. To add the image without a commit, download the PNG, open the resulting issue and attach it in GitHub.
5. The optional **Include screenshot** checkbox commits the flattened PNG to the repository's default branch under `.bugflow/screenshots/`. It requires **Contents → Read and write** too. Check the displayed image and destination, then confirm **Commit PNG & create issue**. This can trigger automation. The file persists in Git history, even if the issue request fails. Do not select this option for confidential pixels or if the repository disallows direct commits.
6. Follow **Open issue** to inspect the result. The extension stores no GitHub token. The next submission requires a token again.

If the image succeeds and the issue fails, retry in the same dialog to reuse the existing image. Any timeout or ambiguous result should be checked on GitHub before another attempt. Image uploads are limited to 6 MiB. A protected branch, an organization policy, a disabled issue tracker or insufficient token permissions can block a write.

## Control Center

BugFlow reads the existing [LKNZMZD Control Center](https://github.com/lknzmzd/LKNZMZD-CONTROL-CENTER) v0.4.0 API. The project name goes into the report and the repository selection sets the GitHub target. No report is sent to Control Center.

Start the backend using its README. If you want its public GitHub inventory, set the environment variable `CONTROL_GITHUB_ENABLED=1` before starting the server. In PowerShell, from a configured Control Center checkout, run

```powershell
$env:CONTROL_GITHUB_ENABLED = "1"
.\.venv\Scripts\python.exe -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
```

Open **Control Center → Read local inventory** in BugFlow. Accept the optional local host permission. Select a project or a repository and apply. Stale and incomplete lists are indicated. If the inventory is disabled or your private repository is absent, type its name manually. See [integration notes](docs/INTEGRATION.md).

## Build and test

The source archive includes a ready-to-load extension. For development, use Node 24, npm and Python 3 for ZIP packaging.

```sh
npm ci
npm run build
npm test
npx playwright install chromium
npm run smoke
python scripts/package.py
```

Set `CHROMIUM_PATH` to an available Chromium executable to use that for the smoke tests. The build uses esbuild, locally bundled Inter and Lucide. No build dependencies run in Chrome. Generated distribution files go in `dist/`. The demo photograph was generated for this example and is excluded from the extension.

- [Privacy and permissions](docs/PRIVACY.md)
- [Validation and manual installation checklist](docs/TESTING.md)
- [Network contracts and failure cases](docs/INTEGRATION.md)
- [Font and icon license notices](extension/THIRD-PARTY-NOTICES.txt)
