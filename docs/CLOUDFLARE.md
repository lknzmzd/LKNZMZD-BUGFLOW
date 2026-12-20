# Deploy BugFlow to Cloudflare

BugFlow 1.1.0 uses Cloudflare Workers Static Assets. The homepage, editor, downloads and documentation run without a database or server-side GitHub token. The production source is [lknzmzd/LKNZMZD-BUGFLOW](https://github.com/lknzmzd/LKNZMZD-BUGFLOW) on the `main` branch.

## Connect the existing GitHub repository

1. Open [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) and select the Cloudflare account you want to use.
2. Choose **Create application**, then the option to import or connect an existing GitHub repository. If prompted, install Cloudflare’s GitHub integration only for **LKNZMZD-BUGFLOW**.
3. Select **lknzmzd/LKNZMZD-BUGFLOW** and use the settings below. If a Worker with this name already belongs to this project, open that Worker and connect its Git repository under Settings → Builds.
4. Save and deploy. Open the production URL from Cloudflare and check that the latest build shows your Git commit. Future pushes to `main` trigger production builds.

| Setting | Value |
| --- | --- |
| Worker name | `lknzmzd-bugflow` |
| Production branch | `main` |
| Project root | Repository root |
| Node.js | Set `NODE_VERSION` to `24` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Static assets | `site` as set in `wrangler.jsonc` |
| App secrets | None |

Use Cloudflare's Git connection for automatic builds. If you have enabled the optional GitHub Actions deployment described below, use only one production deployer.

## Check the website

- Open the assigned HTTPS address. Switch between **Screenshot** and **Issue preview**, then open **Edit sample**.
- Under **Connections**, choose a GitHub repository and start a report. Review the Markdown and test **Copy text & open GitHub**. Close the GitHub tab before submitting unless you intend to file an issue.
- Download the extension, extract it, and select the folder in Chrome's **Load unpacked** dialog. Reload the website, open the extension popup, verify the displayed origin and choose **Pair this website**.
- Try **Open extension**, **Extension drafts** and **Choose project**. They open extension views only. For Control Center run your local backend on port 8000 and the dashboard on port 5173. The web and extension draft lists are separate.
- Check **Privacy**, **Docs** and a missing URL. The last should display the custom 404 page. Never give a production deployment access to a test token or a personal token through a public build variable.

## Optional custom domain

This release supports `bugflow.lknzmzd.com` as a proposed hostname. It does not configure DNS. In the deployed Worker open **Settings → Domains & Routes → Add → Custom Domain**. Confirm that the zone belongs to your account and the name has no conflicting service. Add the hostname, wait for the certificate and verify HTTPS before pairing. Do not remove existing DNS records to make room.

Chrome pairing accepts only a production Worker named `lknzmzd-bugflow`, the BugFlow Pages host, or the proposed custom domain. The popup must first pair that exact HTTPS origin. Unpair to revoke launches. For a different hostname, update both `src/link.js` and `src/manifest.json`, rebuild, and reinstall. Drafts are stored per origin, so export them before changing hosts.

## Deploy using the CLI

From the repository root with Node.js 24 and npm installed, run

```sh
npm ci
npm run build
npm test
npx wrangler deploy --dry-run
npx wrangler login
npx wrangler deploy
```

Sign in on Cloudflare. Use the URL Wrangler prints. To roll back, open your Worker’s deployments and restore a previous working version, then revert the problematic change in GitHub before the next build.

## Optional GitHub Actions deployment

The verification workflow runs on pushes and pull requests. The deploy job runs after verification only on a push to main or a manual run on main. It checks for repository secrets named `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Without both, the job reports that deployment is skipped. Use a scoped Workers deployment token for the selected account. Store it only under **Settings → Secrets and variables → Actions**. The workflow never needs a GitHub issue token. Keep these secrets unset when using Cloudflare's native Git integration. If the GitHub app cannot install workflows, follow the primary Cloudflare instructions instead.

## Cloudflare Pages alternative

The prebuilt Cloudflare ZIP includes only public site files. Upload it through Pages Direct Upload with project name `lknzmzd-bugflow`, or import the existing repository as a new Pages Git project with build command `npm run build` and output folder `site`. Choose a Git project if you want ongoing automatic deployments. A Direct Upload project cannot later switch to Git integration in place.

## References

[Workers GitHub integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/) · [Static assets](https://developers.cloudflare.com/workers/static-assets/get-started/) · [Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)
