# Validation record

## Automated coverage

The packaged UI was exercised in headless Chromium 141. The Node suite covers 16 cases across origin reduction, sensitive-string removal, browser data allowlisting, optional omissions, repository validation, Control Center v0.4.0 states, GitHub payloads, error handling, capture restrictions, active-tab changes the release manifest, website permissions and separation of the tokenless web bundle.

The Playwright smoke suite opens the offline demo, checks horizontal layout at six widths between 360 and 1440 pixels, uses the six annotation tools, and exercises undo, redo, steps, saved masks, diagnostics, draft deletion, four downloads and a simulated issue. It then loads the production popup and editor with Chrome API test doubles. The inspector runs against a separate fixture page with a visible input and an actual browser screenshot. Tests check masked pixels, handoff cleanup, public repository selection, issue-only mode and recovery after an image commit followed by a failed issue request.

The local smoke suite used headless Chromium and mocked extension APIs. The [GitHub Actions verification job](https://github.com/lknzmzd/LKNZMZD-BUGFLOW/actions/runs/50668452295/job/156346808137) also passed the full Chromium profile test on Ubuntu 24.04. It installed the unpacked package and exercised the service worker, popup, editor, IndexedDB drafts and real external messaging. A test fixture set the paired origin in extension storage. The messaging checks rejected an unpaired request and a capture request, then opened the draft list for the paired website.

Live toolbar tab capture, the pairing click, host permission prompts and authenticated writes still need a user-profile check. GitHub issue and Control Center API responses were simulated. No live issue or image commit was created. Cloudflare’s dry run verifies configuration only. A green run can include a skipped deployment if the two deployment secrets are missing. Check the production deployment step before sharing a site address.

## Manual release checks

1. Load the unpacked extension in a clean Chrome profile. Check the manifest for errors. Record the Chrome version and platform.
2. Open a test page containing non-sensitive sample inputs and an iframe. Capture the visible area and verify that the input and frame pixels are covered, including after scrolling and at 125% zoom.
3. Check that private and browser-internal tabs do not produce a capture. Try switching tabs during a capture. Check how a wide 4K screen and an incomplete page load are handled.
4. Draw a mask, save, reopen and export the HTML file. Verify hidden pixels are opaque and no unflattened original is present. Use the diagnostics controls to remove both site and environment.
5. Read a local Control Center with GitHub intelligence disabled, then enabled. Check fresh and stale states. Decline the optional permission and verify manual entry still works.
6. Only in an authorized test repository, verify a text-only issue with an Issues-write token. Separately verify an opt-in PNG commit with Contents write if that workflow is needed. Inspect any branch protections and workflow triggers before the test.
7. Test a revoked token and a denied host permission. Verify the input clears, the report remains editable, and no duplicate request occurs automatically.

## Website checks for 1.1.0

A second Playwright suite serves the generated assets with the production security headers using request interception. It checks five viewport widths, the editable sample, repository validation, clipboard and explicit URL handoff, project assignment, guide and privacy pages. All external destinations are intercepted. Wrangler checks the deployment configuration with a dry run. These checks do not establish that a production Worker is running or that a user has paired the extension in a real profile.
