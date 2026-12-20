import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--disable-gpu"],
});
const origin = "https://lknzmzd-bugflow.example.workers.dev";
const headers = Object.fromEntries(
  (await readFile("web/_headers", "utf8"))
    .split("\n\n")[0]
    .split("\n")
    .slice(1)
    .map((l) => {
      const [key, ...v] = l.trim().split(": ");
      return [key, v.join(": ")];
    }),
);
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".zip": "application/zip",
};
try {
  const ctx = await browser.newContext({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  ctx.setDefaultTimeout(7500);
  const external = [],
    errors = [];
  await ctx.route("**/*", async (r) => {
    const u = new URL(r.request().url());
    if (u.origin !== origin) {
      external.push(u.href);
      return r.fulfill({ body: "mock destination" });
    }
    const name =
      "site" + u.pathname + (u.pathname.endsWith("/") ? "index.html" : "");
    await r.fulfill({
      path: name,
      headers,
      contentType: types[path.extname(name)],
    });
  });
  const p = await ctx.newPage();
  p.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 200));
  });
  const ready = () => p.waitForSelector("body[data-ready=true]");
  await p.goto(origin);
  await ready();
  for (const width of [1440, 1024, 768, 390, 360]) {
    await p.setViewportSize({ width, height: 940 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "layout " + width,
    );
    if (process.env.SCREENSHOTS && [1440, 390].includes(width))
      await p.screenshot({
        path: "../tmp/web" + width + ".png",
        fullPage: true,
      });
  }
  await p.setViewportSize({ width: 1366, height: 850 });
  await p.click("#preview");
  assert(await p.isVisible("#sample"));
  await p.click("#screenshot");
  assert(await p.isVisible("#shot"));
  await p.click("#extension");
  assert(await p.isVisible("#retry"));
  await p.click("#close");
  await p.click("#repository");
  await p.fill("#name", "../no");
  assert(await p.isDisabled("#create"));
  await p.fill("#name", "example/store");
  await p.click("#create");
  await p.waitForURL("**/app/**");
  await ready();
  assert.equal(await p.inputValue("#repo"), "example/store");
  await p.fill("#title", "Cart does not open");
  await p.fill("#actual", "key: test abc@domain.example");
  await p.click("#review");
  assert.equal(await p.locator("#token").count(), 0);
  assert.deepEqual(external, []);
  const newPage = ctx.waitForEvent("page");
  await p.click("#webgo");
  const gh = await newPage;
  await gh.waitForLoadState();
  assert.equal(gh.url(), "https://github.com/example/store/issues/new");
  assert.doesNotMatch(
    await p.evaluate(() => navigator.clipboard.readText()),
    /abc@domain.example/,
  );
  await gh.close();
  await p.bringToFront();
  await p.check("#prefill");
  const second = ctx.waitForEvent("page");
  await p.click("#webgo");
  const gh2 = await second;
  await gh2.waitForLoadState();
  assert.match(gh2.url(), /title=Cart/);
  assert.doesNotMatch(gh2.url(), /abc%40domain/);
  await gh2.close();
  await p.click("#back");
  await p.click("#save");
  await p.waitForSelector("#draftCount:not([hidden])");
  await p.goto(origin + "/app/#example");
  await p.reload();
  await ready();
  assert.match(await p.inputValue("#title"), /Add to cart/);
  assert(await p.isVisible("canvas"));
  await p.click("#control");
  await p.fill("#webproject", "Project A");
  await p.click("#assign");
  assert.match(await p.innerText("#project"), /Project A/);
  for (const route of ["/guide/", "/privacy/"]) {
    await p.goto(origin + route);
    assert((await p.innerText("h1")).length > 10);
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS  Hosted UI with production headers, five breakpoints, review, clipboard, optional URL handoff, example and docs",
  );
} finally {
  await browser.close();
}
