import { readFileSync, lstatSync, readdirSync } from "node:fs";
import { unzipSync, strFromU8 } from "fflate";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { strict as assert } from "node:assert";

const site = fileURLToPath(new URL("../site", import.meta.url));
export const release = "1.2.0";

const read = (file) => readFileSync(join(site, file), "utf8");

function checkTree(dir) {
  assert(
    lstatSync(dir).isDirectory(),
    "Expected a regular directory for " + dir,
  );
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const info = lstatSync(path);
    assert(
      !/^(?:\.|node_modules$|src$|tests?$|scripts$|package(-lock)?\.json$|wrangler\.|_worker\.js$)|\.(?:map|pem)$/i.test(
        name,
      ),
      "Unexpected source or configuration in public output: " + path,
    );
    if (info.isDirectory()) checkTree(path);
    else assert(info.isFile() && info.size > 0, "Invalid public file: " + path);
  }
}

function checkLinks(page, markup) {
  const pattern = /\b(?:href|src)="(\/(?!\/)[^"]*)"/g;
  for (const [, url] of markup.matchAll(pattern)) {
    const path = new URL(url, "https://bugflow.lknzmzd.com").pathname;
    const target = path.endsWith("/") ? path + "index.html" : path;
    assert(
      lstatSync(join(site, target)).isFile(),
      "Broken link in " + page + ": " + path,
    );
  }
}

export function verify(extension) {
  checkTree(site);
  const home = read("index.html");
  assert(
    home.includes('name="bugflow-hub"') && home.includes('src="/home.js"'),
    "Expected the BugFlow home at site/index.html",
  );
  assert(
    read("app/index.html").includes('src="/app/editor.js"'),
    "Expected the BugFlow editor",
  );
  assert(
    read("_headers").includes("connect-src 'none'"),
    "Check the privacy policy in site/_headers",
  );
  for (const path of [
    "hub.css",
    "styles.css",
    "assets/inter.woff2",
    "THIRD-PARTY-NOTICES.txt",
  ]) {
    assert(lstatSync(join(site, path)).isFile(), "Missing " + path);
  }
  for (const page of [
    "index.html",
    "app/index.html",
    "guide/index.html",
    "privacy/index.html",
    "404.html",
  ]) {
    checkLinks(page, read(page));
  }
  const link = home.match(
    /href="\/(downloads\/LKNZMZD-BugFlow-(\d+\.\d+\.\d+)-Chrome\.zip)"/,
  );
  assert(link, "The Chrome download link is missing");

  const archive = unzipSync(readFileSync(join(site, link[1])), {
    filter: ({ name }) => name === "manifest.json",
  });
  const manifest = JSON.parse(strFromU8(archive["manifest.json"]));
  assert.equal(manifest.version, extension, "Chrome manifest version mismatch");
  assert.equal(link[2], extension, "Chrome link version mismatch");
  const health = JSON.parse(read("health.json"));
  assert.equal(health.web, release);
  assert.equal(health.chrome, extension);
  console.log(
    "Verified BugFlow Web " + release + " in site/ and Chrome " + extension,
  );
}

export function buildRecord(extension) {
  const sha = process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || "";
  const revision = /^[0-9a-f]{40}$/i.test(sha) ? sha.slice(0, 12) : null;
  return (
    JSON.stringify(
      { product: "BugFlow", web: release, chrome: extension, revision },
      null,
      2,
    ) + "\n"
  );
}

export const guide = `<h1>Publish BugFlow on Cloudflare Pages</h1>
<p>Use the Git connection on <strong>lknzmzd-bugflow</strong>. Under Settings → Build, edit Build configuration and save the output folder. Automatic deployment publishes the contents of that folder after a successful build.</p>
<table><thead><tr><th>Setting</th><th>Value</th></tr></thead><tbody>
<tr><td>Repository</td><td><a href="https://github.com/lknzmzd/LKNZMZD-BUGFLOW">lknzmzd/LKNZMZD-BUGFLOW</a></td></tr>
<tr><td>Production branch</td><td><code>main</code> with automatic deployments enabled</td></tr>
<tr><td>Framework</td><td>None</td></tr>
<tr><td>Root directory</td><td>Leave blank for the repository root</td></tr>
<tr><td>Build command</td><td><code>npm run build</code></td></tr>
<tr><td>Build output directory</td><td><code>site</code></td></tr>
<tr><td>Build variable</td><td><code>NODE_VERSION</code> set to <code>24</code></td></tr>
<tr><td>Deploy command</td><td>None. Pages handles the upload.</td></tr>
<tr><td>Custom domain</td><td><code>bugflow.lknzmzd.com</code></td></tr>
</tbody></table>
<h2>Check the deployment</h2>
<ol>
<li>Push to <code>main</code>. The build creates and checks <code>site/index.html</code>, the editor and the Chrome download before packaging the website.</li>
<li>Open Deployments and check the latest production build. If you only changed settings, retry the latest deployment on <code>main</code>.</li>
<li>Open the production address shown on the project. Verify that <a href="/">the homepage</a>, <a href="/app/">the editor</a> and <a href="/privacy/">privacy information</a> load. The <a href="/health.json">build record</a> identifies this release and the Git revision when available.</li>
<li>Check that <strong>Custom domains</strong> lists <code>bugflow.lknzmzd.com</code> as Active on this project. Compare the build record on both addresses.</li>
</ol>
<h2>If the homepage returns 404</h2>
<p>If both addresses fail, check that the latest production build succeeded and that the output folder is <code>site</code>. Pages should serve <code>site/index.html</code> at <code>/</code>. If only the custom domain fails, check the domain association and certificate before editing DNS.</p>
<h2>Connect Chrome</h2>
<p>Open the <a href="/#install">installation steps</a> on the address you intend to use. Pair that exact origin in the extension. Drafts stay on the origin where you created them. Export important drafts before changing addresses.</p>
<p>The site requires no GitHub token or database. A missing page offers a local Markdown report you can review before sharing.</p>
<p><a href="https://developers.cloudflare.com/pages/configuration/build-configuration/">Cloudflare build settings</a> · <a href="https://developers.cloudflare.com/pages/configuration/custom-domains/">Custom domains</a></p>
`;

export const missing = `<main class="missing lim">
<section class="explain">
  <span class="code">HTTP 404</span>
  <h1>Page not found</h1>
  <p>This link may be out of date. Go back to BugFlow or copy a report to share with your team.</p>
  <div class="row"><a class="btn dark" href="/">Return to BugFlow</a><a class="btn" href="/app/">Open workspace</a></div>
</section>
<section class="report" aria-labelledby="report-title">
  <h2 id="report-title">Broken link report</h2>
  <noscript>Enable JavaScript to prepare a report on this device.</noscript>
  <div id="report-tools" hidden>
    <label for="report">Review the text before sharing</label>
    <textarea id="report" rows="8" spellcheck="false" autocomplete="off"></textarea>
    <label class="choice"><input type="checkbox" id="path"> Include the path, which may contain private details</label>
    <button class="btn lime" type="button" id="copy">Copy Markdown</button>
    <p id="feedback" role="status">No query or fragment is included. Nothing is sent.</p>
  </div>
</section>
<script src="/missing.js" defer></script></main>`;

export const missingStyles = `
.missing{display:grid;grid-template-columns:1fr 1fr;gap:clamp(34px,6vw,104px);max-width:1120px;align-items:center;padding:clamp(50px,10vh,125px) 0}
.missing .code{display:inline-block;font-size:12px;font-weight:720;letter-spacing:.1em;background:var(--green);padding:4px 11px;border-radius:7px}
.missing h1{font-size:clamp(41px,5vw,68px);line-height:1.04;margin:20px 0}
.explain p{max-width:440px;color:var(--sub);font-size:17px}
.missing .row{margin-top:28px;flex-wrap:wrap;gap:10px}
.report{padding:clamp(18px,3vw,34px);background:#f5f7f8;border-radius:20px;border:1px solid var(--line);min-width:0}
.report h2{font-size:24px;margin:0 0 14px}
.report label,.report p{display:block;color:var(--sub);font-size:13px;letter-spacing:normal}
.report textarea{width:100%;resize:vertical;min-height:145px;border:1px solid #ccd3d9;border-radius:10px;background:white;padding:13px;font:13px/1.5 monospace;color:var(--ink);margin:7px 0}
.report textarea:focus-visible{outline:3px solid #639320}
.report .choice{display:flex;align-items:flex-start;gap:9px;margin:5px 0 18px;cursor:pointer}
.report input{accent-color:#345c12;margin:3px 0;width:15px;height:15px;flex-shrink:0}
.report p{margin:12px 0 0}
@media(max-width:850px){.missing{grid-template-columns:100%;max-width:570px;gap:35px;padding:45px 0}}
@media(max-width:450px){.missing .btn{width:100%}}
`;

// Serve external JavaScript to preserve the original Content Security Policy.
export function reportTools() {
  const box = document.getElementById("report");
  const include = document.getElementById("path");
  const feedback = document.getElementById("feedback");
  const defaultFeedback = feedback.textContent;
  const safePath = location.pathname.replaceAll("`", "%60");
  const line = (path) =>
    "URL: `" +
    location.origin +
    (path ? safePath : "/") +
    "`" +
    (path ? "" : " (path omitted)");
  include.checked = false;
  box.value = [
    "## Broken link in BugFlow",
    "",
    line(false),
    "",
    "Expected: The requested page opens.",
    "Actual: HTTP 404. Page not found.",
    "",
    "Steps: Open the link.",
  ].join("\n");

  include.addEventListener("change", () => {
    const current = line(!include.checked);
    const lines = box.value.split("\n");
    const index = lines.indexOf(current);
    if (index < 0) {
      include.checked = !include.checked;
      feedback.textContent = "You edited the URL. Review that line manually.";
      return;
    }
    lines[index] = line(include.checked);
    box.value = lines.join("\n");
    feedback.textContent = defaultFeedback;
  });
  box.addEventListener("input", () => {
    feedback.textContent = "Review your edits before sharing.";
  });
  document.getElementById("copy").addEventListener("click", async () => {
    if (!box.value.trim()) {
      feedback.textContent = "Enter some report text first.";
      return;
    }
    try {
      await navigator.clipboard.writeText(box.value);
      feedback.textContent = "Report copied to your clipboard.";
    } catch {
      box.focus();
      box.select();
      feedback.textContent =
        "Text selected. Press Ctrl+C or Command+C to copy.";
    }
  });
  document.getElementById("report-tools").hidden = false;
}
