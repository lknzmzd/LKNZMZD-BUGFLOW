import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  originOf,
  clean,
  report,
  markdown,
  validRepo,
  browserInfo,
  inventory,
  controlURL,
} from "../src/core.js";
import { createIssue, upload } from "../src/github.js";
import { collect } from "../src/capture.js";
const repo = "lknzmzd/LKNZMZD-BUGFLOW",
  token = "test-credential";
const data = {
  title: "Type a bug",
  steps: ["One", "Two", ""],
  expected: "Ready",
  actual: "Wait",
  severity: "High",
  frequency: "Always",
  site: "https://test.example/account?code=private#hidden",
  includeInfo: true,
  includeSite: true,
  info: {
    browser: "Chrome 134",
    os: "Windows",
    width: 1000,
    height: 500,
    dpr: 2,
    load: 57,
    resources: 12,
    errors: 1,
    slow: 0,
    userAgent: "UNSAFE",
    cookies: "UNSAFE",
  },
  image: "UNSAFE",
  repo: "UNSAFE",
};
const file = ".bugflow/screenshots/00000000-0000-4000-8000-000000000000.png";
const png = "data:image/png;base64,ZmFrZQ==";
test("outgoing report is an allowlist and removes private URL components", () => {
  const r = report(data),
    body = markdown(r);
  assert.equal(r.site, "https://test.example");
  assert.equal(r.steps.length, 2);
  assert.doesNotMatch(JSON.stringify(r), /UNSAFE|code=|#hidden|account/);
  assert.match(body, /2\. Two/);
  assert.match(body, /HTTP 4xx\/5xx: 1/);
  assert.equal(
    originOf("https://user:pw@localhost:3000/orders?a=1"),
    "https://localhost:3000",
  );
  for (const v of [
    "file:///tmp",
    "javascript:alert(1)",
    "data:text/html,test",
    "chrome://version",
    "",
  ])
    assert.equal(originOf(v), "");
});
test("both diagnostics and origins can be switched off", () => {
  const r = report({ ...data, includeSite: false, includeInfo: false });
  assert.doesNotMatch(markdown(r), /test.example|Chrome|Viewport|Environment/);
});
test("common credentials, emails, card-like numbers and URL paths are removed", () => {
  const raw = [
    "ghp_abc123456789",
    "Authorization: Bearer abc1234",
    "Cookie: abc1234",
    'password="abc1234 secret"',
    "abc1234@example.net",
    "https://a:b@host.test/abc1234?q=1",
    "api_key: abc1234",
    "github_pat_abc1234",
    "Bearer abc1234",
    "eyJabc1234.a.b",
    "4111 1111 1111 1111",
  ].join("\n");
  assert.doesNotMatch(clean(raw), /abc1234|a:b|4111|q=1/);
  assert.equal(clean("Səhifə açılmır — səhv 401"), "Səhifə açılmır — səhv 401");
});
test("coarse browser and platform detection omits detailed user agent text", () => {
  assert.deepEqual(
    browserInfo("Windows NT 10.0 Chrome/138.0.5.253 Edg/137.2.3"),
    { os: "Windows", browser: "Edge 137" },
  );
});
test("repo name may not change destination or endpoint", () => {
  assert(validRepo(repo));
  for (const s of [
    "../foo",
    "a/.",
    "abc/..",
    "user/repo?x=3",
    "user/foo/bar",
    "a/%2e",
    "user/repo.git",
    "a/#",
    "evil.com/slug",
    "user/",
  ])
    assert(!validRepo(s), s);
});
test("local Control Center only", () => {
  assert.equal(controlURL("http://127.0.0.1:8000").hostname, "127.0.0.1");
  assert.equal(controlURL("http://localhost:5173").port, "5173");
  for (const s of [
    "https://localhost:5173",
    "http://localhost.example",
    "http://localhost:8000/a",
    "http://localhost@evil.example",
    "http://localhost?a",
    "file:///tmp",
  ])
    assert.throws(() => controlURL(s));
});
test("Control Center v0.4.0 shape and stale, partial, disabled states", () => {
  const reg = { source: "local", projects: [{ id: "one", name: "One" }] };
  const snapshot = {
    possibly_incomplete: true,
    repositories: [
      { name: "LKNZMZD-BUGFLOW", archived: false },
      { name: "LKNZMZD-OLD", archived: true },
      { name: "UNRELATED", archived: false },
      { name: "LKNZMZD-TEST/test", archived: false },
    ],
  };
  assert.deepEqual(inventory(reg, { status: "stale", snapshot }), {
    names: ["One"],
    repos: [repo],
    status: "stale",
    partial: true,
    example: false,
  });
  assert.deepEqual(inventory(reg, { status: "disabled", snapshot }).repos, []);
});
test("issue creation sends only title and reviewed text to the GitHub REST API", async () => {
  const body = markdown(report(data));
  const link = await createIssue(
    repo,
    token,
    "Bug",
    body,
    async (url, options) => {
      assert.equal(url, "https://api.github.com/repos/" + repo + "/issues");
      assert.equal(options.credentials, "omit");
      assert.equal(options.redirect, "error");
      assert.equal(options.headers.Authorization, "Bearer " + token);
      assert.equal(options.method, "POST");
      assert.deepEqual(JSON.parse(options.body), { title: "Bug", body });
      return Response.json(
        { number: 123, html_url: "https://wrong.test/" },
        { status: 201 },
      );
    },
  );
  assert.equal(link, "https://github.com/" + repo + "/issues/123");
});
test("optional attachment only accepts a generated path and returns a pinned URL", async () => {
  const sha = "a".repeat(40);
  const link = await upload(repo, file, token, png, async (url, o) => {
    assert.equal(
      url,
      "https://api.github.com/repos/" + repo + "/contents/" + file,
    );
    assert.equal(o.method, "PUT");
    assert.equal(JSON.parse(o.body).content, "ZmFrZQ==");
    return Response.json({ commit: { sha } }, { status: 201 });
  });
  assert(link.endsWith("/blob/" + sha + "/" + file + "?raw=true"));
  await assert.rejects(upload(repo, "README.md", token, png), /Invalid/);
  await assert.rejects(
    upload(repo, file, token, png + "x".repeat(8500000)),
    /6 MiB/,
  );
});
test("errors are safe, unique writes are never automatically retried", async () => {
  let calls = 0;
  await assert.rejects(
    createIssue(repo, token, "a", "b", async () => {
      calls++;
      return new Response("private error", { status: 403 });
    }),
    /permissions/,
  );
  await assert.rejects(
    createIssue(repo, token, "a", "b", async () => {
      calls++;
      throw Error(token);
    }),
    /No confirmation/,
  );
  await assert.rejects(
    createIssue("../bad", token, "a", "b", () => {
      calls++;
    }),
    /owner/,
  );
  assert.equal(calls, 2);
});
const tab = {
  url: "https://example.test/path?pwd=x",
  id: 1,
  windowId: 3,
  active: true,
};
function fakeCapture(first = tab, last = tab, documentId = "doc") {
  let counter = 0,
    n = 0;
  return {
    tabs: {
      query: async () => [++counter === 3 ? last : first],
      captureVisibleTab: async () => "pixels",
    },
    scripting: {
      executeScript: async () => [
        {
          documentId: n++ === 0 ? "doc" : documentId,
          result: {
            site: "https://example.test",
            scroll: [0, 0],
            width: 50,
            height: 70,
            masks: [[0, 0, 10, 10]],
            zoom: 1,
          },
        },
      ],
    },
  };
}
test("capture excludes private and restricted tabs", async () => {
  for (const t of [
    { ...tab, incognito: true },
    { ...tab, url: "chrome://settings" },
    { ...tab, url: "file:///tmp" },
  ])
    await assert.rejects(collect(fakeCapture(t)), /regular/);
});
test("capture aborts after navigation or a tab change", async () => {
  await assert.rejects(
    collect(fakeCapture(tab, { ...tab, id: 2 })),
    /active page/,
  );
  await assert.rejects(collect(fakeCapture(tab, tab, "other")), /moved/);
  const r = await collect(fakeCapture());
  assert.equal(r.masks.length, 2);
  assert.doesNotMatch(JSON.stringify(r), /pwd/);
  assert.equal(r.raw, "pixels");
});
test("production bundle has no persistent site access or demo state", async () => {
  const m = JSON.parse(await readFile("extension/manifest.json"));
  assert.equal(m.manifest_version, 3);
  assert.deepEqual(m.permissions, ["activeTab", "scripting", "storage"]);
  assert(
    !m.host_permissions &&
      !m.content_scripts &&
      m.background.service_worker === "worker.js",
  );
  assert.deepEqual(m.optional_host_permissions, [
    "https://api.github.com/*",
    "http://127.0.0.1/*",
    "http://localhost/*",
  ]);
  assert.doesNotMatch(
    await readFile("extension/editor.js", "utf8"),
    /Summit 2P Tent|data:image\/jpeg;base64,/,
  );
});

import { allowedSite, accepts } from "../src/link.js";
test("pairing is restricted to HTTPS BugFlow deployments", () => {
  for (const v of [
    "https://bugflow.lknzmzd.com",
    "https://lknzmzd-bugflow.pages.dev",
    "https://lknzmzd-bugflow.example.workers.dev",
  ])
    assert.equal(allowedSite(v + "/app/"), v);
  for (const v of [
    "http://bugflow.lknzmzd.com",
    "https://bugflow.lknzmzd.com.evil.example",
    "https://some-site.pages.dev",
    "https://user@bugflow.lknzmzd.com",
    "https://bugflow.lknzmzd.com:8443",
  ])
    assert.equal(allowedSite(v), "");
});
test("unpaired sites, frames, background tabs and report actions cannot invoke extension", () => {
  const origin = "https://bugflow.lknzmzd.com",
    sender = {
      origin,
      url: origin + "/app/",
      frameId: 0,
      tab: { active: true },
    },
    msg = { product: "bugflow", action: "open" };
  for (const action of ["open", "drafts", "control"])
    assert(accepts(sender, { ...msg, action }, origin));
  for (const action of [
    "capture",
    "issue",
    "read",
    "upload",
    "https://other.example",
  ])
    assert(!accepts(sender, { ...msg, action }, origin));
  for (const patch of [
    { frameId: 2 },
    { origin: "https://lknzmzd-bugflow.pages.dev" },
    { tab: { active: false } },
    { tab: { active: true, incognito: true } },
  ])
    assert(!accepts({ ...sender, ...patch }, msg, origin));
  assert(!accepts(sender, msg, ""));
  assert(!accepts(sender, msg, "https://lknzmzd-bugflow.pages.dev"));
});
test("web bundle keeps token entry and direct API writes in extension only", async () => {
  const code = await readFile("site/app/editor.js", "utf8");
  assert.doesNotMatch(
    code,
    /Fine-grained GitHub token|api\.github\.com|chrome\.permissions\.request/,
  );
  assert.match(code, /Open prefilled draft/);
});
