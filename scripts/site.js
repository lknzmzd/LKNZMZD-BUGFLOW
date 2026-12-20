import { build } from "esbuild";
import { marked } from "marked";
import { zipSync } from "fflate";
import {
  readFile,
  writeFile,
  rm,
  cp,
  mkdir,
  copyFile,
  readdir,
} from "node:fs/promises";
import { top, foot, home } from "../web/home.js";
const read = (name) => readFile(name, "utf8");
const ver = JSON.parse(await read("package.json")).version;
const prefix = "LKNZMZD-BugFlow-" + ver + "-";
export async function zip(dir) {
  const list = await readdir(dir, { recursive: true, withFileTypes: true });
  const assets = {};
  for (const file of list.filter((f) => f.isFile())) {
    const path = (file.parentPath + "/" + file.name).replaceAll("\\", "/");
    const relative = path.slice(dir.length + 1);
    assets[relative] = await readFile(path);
  }
  return zipSync(assets, { level: 9, mtime: new Date("2024-01-02T00:00:00Z") });
}
await rm("site", { force: true, recursive: true });
for (const d of ["assets", "downloads", "app", "guide", "privacy"])
  await mkdir("site/" + d, { recursive: true });
await cp("extension/assets", "site/assets", { recursive: true });
for (const file of [
  "web/_headers",
  "web/hub.css",
  "extension/styles.css",
  "extension/THIRD-PARTY-NOTICES.txt",
])
  await copyFile(file, "site/" + file.split("/").pop());
const ext = await zip("extension");
await writeFile("site/downloads/" + prefix + "Chrome.zip", ext);
await writeFile("dist/" + prefix + "Chrome.zip", ext);
const head = (title, css) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="bugflow-hub" content="1"><meta name="description" content="Annotate screenshots, document reproduction steps and prepare clear GitHub issues with LKNZMZD BugFlow."><title>${title} · LKNZMZD BugFlow</title><link rel="icon" href="/assets/48.png"><link rel="stylesheet" href="/${css}.css"></head><body>`;
const page = (title, body) =>
  head(title, "hub") + top + body + foot + "</body></html>";
await writeFile(
  "site/index.html",
  page("Website bug reports", home + '<script src="/home.js"></script>'),
);
await writeFile(
  "site/404.html",
  page(
    "Page missing",
    '<main class="doc lim"><h1>Page not found</h1><a href="/">Return to BugFlow</a></main>',
  ),
);
for (const [folder, file, title] of [
  ["guide", "CLOUDFLARE", "Cloudflare deployment"],
  ["privacy", "PRIVACY", "Privacy"],
]) {
  const body = marked.parse(await read("docs/" + file + ".md"));
  await writeFile(
    "site/" + folder + "/index.html",
    page(title, '<main class="doc lim">' + body + "</main>"),
  );
  if (folder === "guide") {
    const css = (await read("web/hub.css")).replace(
      /@font-face\s*\{[^}]*\}/,
      "",
    );
    await writeFile(
      "dist/" + prefix + "Cloudflare-Guide.html",
      head(title, "hub").replace(
        '<link rel="icon" href="/assets/48.png"><link rel="stylesheet" href="/hub.css">',
        "<style>" + css + "body{font-family:Arial,sans-serif}</style>",
      ) +
        '<main class="doc lim">' +
        body +
        "</main></body></html>",
    );
  }
}
await writeFile(
  "site/app/index.html",
  head("Workspace", "styles") +
    '<script src="/app/editor.js"></script></body></html>',
);
for (const [source, output] of [
  ["web/client.js", "site/home.js"],
  ["src/editor.js", "site/app/editor.js"],
]) {
  await build({
    entryPoints: [source],
    outfile: output,
    define: { WEB: "true", DEMO: "false" },
    loader: { ".jpg": "dataurl" },
    target: "chrome120",
    bundle: true,
    plugins: [
      {
        name: "exclude-extension-api",
        setup(plugin) {
          plugin.onLoad({ filter: /src[\\\/]github\.js$/ }, () => ({
            contents:
              "export const apiPattern = null, upload = null, createIssue = null;",
          }));
        },
      },
    ],
    minify: true,
    format: "iife",
  });
}
await writeFile("dist/" + prefix + "Cloudflare.zip", await zip("site"));
