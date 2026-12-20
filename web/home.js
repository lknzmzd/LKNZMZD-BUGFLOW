import { brand, githubMark, icon as i } from "../src/icons.js";
import { SRC } from "../src/link.js";
const zip = "/downloads/LKNZMZD-BugFlow-1.1.0-Chrome.zip";
const github = githubMark;
export const top = `<header><div class="lim top"><a class="word" href="/" aria-label="BugFlow home">${brand}</a>
<nav aria-label="Main"><a href="/#connections">Connections</a><a href="/#install">Install</a><a href="/guide/">Docs</a></nav>
<a class="github" href="${SRC}" aria-label="GitHub repository" target="_blank" rel="noopener noreferrer">${github}<span>GitHub</span> ${i("ArrowUpRight", 14)}</a>
<a class="btn lime toplink" href="/app/">Open workspace ${i("ArrowUpRight", 17)}</a></div></header>`;
export const foot = `<footer><div class="lim bottom"><a href="/" class="word">${brand}</a><span>Version 1.1.0</span><a href="/privacy/">Privacy</a><a href="/guide/">Cloudflare guide</a><a href="https://lknzmzd.xyz/" target="_blank" rel="noopener noreferrer">LKNZMZD ${i("ArrowUpRight", 14)}</a></div></footer>`;
const button = (href, label, icon = "ArrowUpRight") =>
  `<a class="btn" href="${href}">${label} ${i(icon, 16)}</a>`;
export const home = `<main>
<section class="hero"><div class="lim intro">
<div class="copy">
<div class="eyebrow"><span></span> BROWSER BUG REPORTING</div>
<h1>From screenshot<br>to GitHub <em>issue.<svg viewBox="0 0 170 18" preserveAspectRatio="none" aria-hidden="true"><path d="M3 14Q77 0 165 9" stroke="#adf050" stroke-width="8" fill="none" stroke-linecap="round"/></svg></em></h1>
<p>Mark what went wrong, add steps to reproduce it, and review the details before sharing with your team.</p>
<div class="row"><a href="/app/" class="btn dark">${i("FilePlus2", 19)} New report</a><a class="btn" href="${zip}" download>${i("Download", 18)} Chrome extension</a></div>
<small>${i("ShieldCheck", 16)} Screenshots and drafts stay on this device until you share.</small>
</div>
<div class="show">
<div class="frame"><div class="line"><div class="lights"><b></b><b></b><b></b></div><div class="tabset"><button id="screenshot" aria-pressed="true">${i("Image", 15)} Screenshot</button><button id="preview" aria-pressed="false">${i("FileText", 15)} Issue preview</button></div><span class="space"></span></div>
<div class="shot" id="shot"><canvas width="1440" height="864" id="demoCanvas" aria-label="Sample issue with a red arrow pointing to a stuck Add to cart button"></canvas></div>
<div class="sample" id="sample" hidden><div class="sampleHead">${github} ridgeline / storefront <span>High severity</span></div>
<h3>Add to cart gets stuck on “Adding…”</h3>
<b>Steps to reproduce</b><ol><li>Open the Summit 2P Tent product page.</li><li>Select Sunset Orange and set quantity to 1.</li><li>Click “Add to cart”.</li></ol><b>Actual result</b><p>The button stays on “Adding…” and the cart remains empty.</p>
</div>
<div class="line under"><span>${i("Scan", 16)} Sample report</span><a href="/app/#example">Edit sample ${i("ArrowRight", 16)}</a></div>
</div>
</div></div></section>
<section class="lim blocks" id="connections"><div class="secHead"><h2>Connections</h2><a href="/app/#drafts">${i("Folder", 17)} Web drafts ${i("ArrowUpRight", 15)}</a></div>
<div class="cards">
<article><div class="logo">${github}</div><h3>GitHub</h3><p>Choose where to file a bug. Review your draft before opening it in GitHub.</p><button id="repository" class="btn">Choose repository ${i("ArrowRight", 16)}</button></article>
<article><div class="logo">${i("Scan", 25)}</div><h3>Chrome extension</h3><p>Capture the visible tab with browser details, or reopen a local extension draft.</p><button class="btn" id="extension">Open extension ${i("ArrowUpRight", 16)}</button><button id="drafts" class="text">Extension drafts</button></article>
<article><div class="logo">${i("LayoutGrid", 23)}</div><h3>Control Center</h3><p>Pick a project and repository from your local LKNZMZD inventory.</p><button id="center" class="btn">Choose project ${i("ArrowUpRight", 16)}</button><a href="http://127.0.0.1:5173/" rel="noopener noreferrer" target="_blank" class="text">Local dashboard</a></article>
</div></section>
<section id="install" class="lim install"><div><div class="eyebrow"><span></span> QUICK START</div><h2>Connect Chrome</h2><p>Use Chrome 120 or later on desktop.</p>${button(zip, "Download extension", "Download")}</div>
<ol><li>Extract the Chrome ZIP to a folder you can keep.</li><li>Go to <code>chrome://extensions</code> and switch on <b>Developer mode</b>.</li><li>Click <b>Load unpacked</b> and choose the folder containing <code>manifest.json</code>.</li><li>Return here, reload this page, open the BugFlow extension and select <b>Pair this website</b>.</li></ol></section>
</main><dialog id="modal" aria-labelledby="modalName"><div class="line"><h3 id="modalName"></h3><button id="close" aria-label="Close">${i("X")}</button></div><div id="body"></div></dialog>`;
