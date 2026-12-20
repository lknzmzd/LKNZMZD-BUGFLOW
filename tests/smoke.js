// Bundle-level UI tests. Extension APIs and external writes are replaced locally.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--disable-gpu"],
});
const ctx = await browser.newContext({
  acceptDownloads: true,
  viewport: { width: 1366, height: 900 },
});
ctx.setDefaultTimeout(5500);
const errors = [];
ctx.on("page", (page) =>
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  }),
);
const url = (file) => pathToFileURL(resolve(file)).href;
const ready = (page) => page.waitForSelector("body[data-ready=true]");
const pixel = (page, x, y) =>
  page.evaluate(
    ([x, y]) => [
      ...document
        .querySelector("canvas")
        .getContext("2d")
        .getImageData(x, y, 1, 1).data,
    ],
    [x, y],
  );
async function drag(page, x1, y1, x2, y2) {
  const rect = await page.locator("canvas").boundingBox();
  const move = (x, y, n = 1) =>
    page.mouse.move(rect.x + x * rect.width, rect.y + rect.height * y, {
      steps: n,
    });
  await move(x1, y1);
  await page.mouse.down();
  await move(x2, y2, 5);
  await page.mouse.up();
}
try {
  const p = await ctx.newPage();
  const urls = [];
  p.on("request", (req) => {
    if (/^https?:/.test(req.url())) urls.push(req.url());
  });
  await p.goto(url("dist/LKNZMZD-BugFlow-1.1.0-Demo.html"));
  await ready(p);
  for (const width of [1440, 1024, 928, 768, 390, 360]) {
    await p.setViewportSize({ width, height: 900 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "layout " + width,
    );
  }
  await p.setViewportSize({ width: 1366, height: 900 });
  assert.equal(await p.inputValue("#repo"), "ridgeline/storefront");
  await p.click("#toggle");
  assert.match(await p.innerText("#extra"), /HTTP 4xx/);
  await p.click("#expand");
  await p.keyboard.press("Escape");
  for (const tool of ["arrow", "rect", "pen", "pin"]) {
    await p.click("#tool-" + tool);
    await drag(p, 0.1, 0.2, 0.3, 0.34);
  }
  await p.click("#tool-text");
  await p.click("canvas");
  await p.fill("#annotation", "Broken");
  await p.click("#apply");
  await p.click("#palette");
  await p.click('[aria-label="Blue"]');
  await p.click("#tool-mask");
  const original = await pixel(p, 400, 400);
  await drag(p, 0.2, 0.2, 0.4, 0.6);
  const black = [21, 27, 32, 255];
  assert.deepEqual(await pixel(p, 400, 400), black);
  await p.click("#undo");
  assert.deepEqual(await pixel(p, 400, 400), original);
  await p.click("#redo");
  assert.deepEqual(await pixel(p, 400, 400), black);
  await p.click("#add");
  await p.fill('[aria-label="Step 4"]', "Retry");
  await p.keyboard.press("Alt+ArrowUp");
  assert.equal(await p.inputValue('[aria-label="Step 3"]'), "Retry");
  await p.fill(
    "#actual",
    "secret=badvalue contact abc@example.com <img src=x onerror=alert(1)>",
  );
  await p.click("#save");
  await p.waitForSelector("#draftCount:not([hidden])");
  await p.click("#new");
  await p.click("#drafts");
  await p.click("#open-0");
  await p.waitForSelector("#canvas:not([hidden])");
  assert.deepEqual(await pixel(p, 400, 400), black);
  assert(await p.isDisabled("#undo"));
  await p.click("#privacy");
  await p.uncheck("#includeSite");
  await p.click("#apply");
  for (const type of ["json", "md", "png", "html"]) {
    await p.click("#export");
    const download = p.waitForEvent("download");
    await p.click("#out-" + type);
    const data = await readFile(await (await download).path());
    if (type === "png") {
      assert.equal(data[0], 137);
      continue;
    }
    assert.doesNotMatch(
      data.toString(),
      /badvalue|abc@example|ridgeline.example/,
    );
    if (type === "html") {
      assert.match(
        data.toString(),
        /img alt="Annotated screenshot" src="data:image\/png/,
      );
      assert.doesNotMatch(data.toString(), /<img src=x/);
    }
    if (type === "json") assert.equal(JSON.parse(data).steps[2], "Retry");
  }
  await p.click("#control");
  await p.selectOption("#projects", { index: 1 });
  await p.click("#use");
  await p.click("#review");
  assert.equal(await p.locator("#token").count(), 0);
  assert(await p.isDisabled("#send"));
  await p.check("#agree");
  await p.check("#attach");
  assert(await p.isDisabled("#send"));
  await p.check("#agree");
  await p.click("#send");
  assert.match(await p.innerText("#dialog"), /No issue was created/);
  await p.click("#back");
  await p.click("#drafts");
  await p.click("#delete-0");
  await p.click("#confirm");
  await p.waitForSelector("#back");
  await p.click("#back");
  assert.deepEqual(urls, []);
  console.log(
    "PASS  Offline demo, six widths, all six tools, history, steps, saved masks, privacy, four exports and review",
  );
  const web = await ctx.newPage();
  await web.route("https://store.example/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<body style="margin:0;background:#ffd55d"><input style="position:absolute;left:40px;top:50px;width:200px;height:40px" value="sensitive text"><div>Cart</div></body>',
    }),
  );
  await web.goto("https://store.example/orders/private?key=private");
  const popup = await ctx.newPage();
  // Execute the collector serialized by esbuild in a separate fixture page.
  await popup.exposeFunction("inspectFixture", async (func) =>
    web.evaluate("(" + func + ")()"),
  );
  await popup.exposeFunction(
    "captureFixture",
    async () =>
      "data:image/png;base64," + (await web.screenshot()).toString("base64"),
  );
  await popup.addInitScript(() => {
    window.close = () => {};
    window.handoff = {};
    window.chrome ??= {};
    Object.assign(window.chrome, {
      storage: {
        session: {
          get: async () => window.handoff,
          remove: async () => {},
          set: async (o) => Object.assign(window.handoff, o),
        },
      },
      runtime: { getURL: (name) => name },
      tabs: {
        query: async () => [
          {
            id: 1,
            windowId: 3,
            url: "https://store.example/orders/private?key=private",
            active: true,
          },
        ],
        captureVisibleTab: () => window.captureFixture(),
        create: async ({ url }) => (window.next = url),
      },
      scripting: {
        executeScript: async ({ func }) => [
          {
            documentId: "1",
            result: await window.inspectFixture(String(func)),
          },
        ],
      },
    });
  });
  await popup.goto(url("extension/popup.html"));
  await popup.click("#capture");
  await popup.waitForFunction(() => window.next);
  const { handoff, next } = await popup.evaluate(() => ({
    handoff: window.handoff,
    next: window.next,
  }));
  assert.doesNotMatch(
    JSON.stringify(handoff),
    /orders\/private|sensitive text/,
  );
  const app = await ctx.newPage();
  await app.addInitScript((handoff) => {
    window.sessionCapture = handoff;
    window.calls = [];
    window.chrome ??= {};
    Object.assign(window.chrome, {
      storage: {
        session: {
          get: async () => window.sessionCapture,
          remove: async (k) => delete window.sessionCapture[k],
        },
      },
      permissions: { request: async () => true },
    });
    window.fetch = async (url, options) => {
      if (
        !url.startsWith("http://127.0.0.1:8000/api/") &&
        !url.startsWith("https://api.github.com/repos/lknzmzd/LKNZMZD-BUGFLOW/")
      )
        throw Error("wrong destination");
      window.calls.push({
        method: options.method || "GET",
        url,
        body: options.body,
      });
      if (url.endsWith("/health"))
        return Response.json({ status: "ok", service: "control-center" });
      if (url.endsWith("/projects"))
        return Response.json({
          source: "local",
          projects: [{ name: "Store", id: "store" }],
        });
      if (url.endsWith("/repositories"))
        return Response.json({
          status: "fresh",
          snapshot: {
            repositories: [{ name: "LKNZMZD-BUGFLOW", archived: false }],
          },
        });
      if (options.method === "PUT")
        return Response.json(
          { commit: { sha: "ab".repeat(20) } },
          { status: 201 },
        );
      if (options.method === "POST" && window.calls.length === 5)
        return Response.json({}, { status: 403 });
      return Response.json({ number: 78 }, { status: 201 });
    };
  }, handoff);
  await app.goto(url("extension/editor.html") + "#" + next.split("#")[1]);
  await ready(app);
  assert.deepEqual(await app.evaluate(() => window.sessionCapture), {});
  assert.deepEqual(await pixel(app, 100, 70), [25, 32, 35, 255]);
  assert.deepEqual(await pixel(app, 300, 300), [255, 213, 93, 255]);
  assert.match(await app.innerText("#info"), /store.example/);
  await app.fill("#title", "Button fails");
  await app.fill("#actual", "password=badvalue");
  await app.click("#control");
  await app.click("#connect");
  await app.waitForFunction(() => document.querySelector("#repos").length > 1);
  await app.selectOption("#repos", { index: 1 });
  await app.selectOption("#projects", { index: 1 });
  await app.click("#use");
  assert.equal(await app.inputValue("#repo"), "lknzmzd/LKNZMZD-BUGFLOW");
  await app.click("#review");
  await app.check("#attach");
  const submit = async () => {
    await app.fill("#token", "dummy-token");
    await app.check("#agree");
    await app.click("#send");
  };
  await submit();
  await app.waitForSelector("#issueError:not([hidden])");
  assert(await app.isDisabled("#target"));
  assert.equal(await app.inputValue("#token"), "");
  await submit();
  await app.waitForSelector('a[href$="/issues/78"]');
  const calls = await app.evaluate(() => window.calls);
  assert.deepEqual(
    calls.map((c) => c.method),
    ["GET", "GET", "GET", "PUT", "POST", "POST"],
  );
  assert.doesNotMatch(
    JSON.stringify(calls),
    /dummy-token|badvalue|orders\/private/,
  );
  assert.match(calls[5].body, /Store/);
  assert.match(calls[5].body, /abababab/);
  assert.match(calls[5].body, /store.example/);
  await app.click("#back");
  await app.click("#review");
  await submit();
  await app.waitForSelector('a[href$="/issues/78"]');
  const last = await app.evaluate(() => window.calls.at(-1));
  assert.equal(last.method, "POST");
  assert.doesNotMatch(last.body, /\.png|Screenshot|data:image/);
  assert.deepEqual(errors, []);
  console.log(
    "PASS  Bundled popup and editor with simulated Chrome APIs, actual fixture screenshot, form masking, Control Center and mock issue creation including retry",
  );
} finally {
  await browser.close();
}
