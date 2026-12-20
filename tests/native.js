import { chromium } from "playwright";
import assert from "node:assert/strict";
import { resolve } from "node:path";
const extension = resolve("extension");
const ctx = await chromium.launchPersistentContext("", {
  channel: "chromium",
  headless: true,
  args: [
    "--disable-extensions-except=" + extension,
    "--load-extension=" + extension,
  ],
});
try {
  ctx.setDefaultTimeout(15000);
  const worker =
    ctx.serviceWorkers()[0] || (await ctx.waitForEvent("serviceworker"));
  const id = new URL(worker.url()).hostname;
  const root = "chrome-extension://" + id + "/";
  const popup = await ctx.newPage();
  await popup.goto(root + "popup.html");
  await popup.waitForSelector("#capture");
  const opened = ctx.waitForEvent("page");
  await popup.click("#empty");
  const editor = await opened;
  await editor.waitForSelector("body[data-ready=true]");
  assert.equal(editor.url(), root + "editor.html");
  await editor.fill("#title", "Real extension smoke test");
  await editor.click("#save");
  await editor.waitForSelector("#draftCount:not([hidden])");
  console.log(
    "PASS Unpacked extension, service worker, popup, editor and extension-origin draft",
  );
  const site = "https://lknzmzd-bugflow.example.workers.dev";
  const home = await ctx.newPage();
  await home.route(site + "/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><meta name="bugflow-hub" content="1"><title>Fixture</title>',
    }),
  );
  await home.goto(site + "/");
  await home.bringToFront();
  const message = (action) =>
    home.evaluate(
      ({ action, id }) =>
        chrome.runtime.sendMessage(id, { product: "bugflow", action }),
      { action, id },
    );
  assert.deepEqual(await message("open"), { ok: false });
  await worker.evaluate((site) => chrome.storage.local.set({ site }), site);
  assert.deepEqual(await message("capture"), { ok: false });
  const target = ctx.waitForEvent("page");
  assert.deepEqual(await message("drafts"), { ok: true });
  const list = await target;
  await list.waitForSelector("#open-0");
  assert.match(await list.innerText("#dialog"), /Real extension smoke test/);
  console.log(
    "PASS Native web messaging rejected unpaired and capture requests, then opened the draft view for a paired origin",
  );
} finally {
  await ctx.close();
}
