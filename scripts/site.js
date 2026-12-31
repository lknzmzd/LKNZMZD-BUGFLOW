import {
  release,
  buildRecord,
  guide,
  missing,
  missingStyles,
  reportTools,
  verify,
} from "./pages.js";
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
const webPrefix = "LKNZMZD-BugFlow-" + release + "-";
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
const footer = foot.replace(
  "<span>Version " + ver + "</span>",
  "<span>Web " + release + " · Chrome " + ver + "</span>",
);
const page = (title, body) =>
  head(title, "hub") + top + body + footer + "</body></html>";
await writeFile(
  "site/index.html",
  lknzmzdPublicSeo(page("Website bug reports", home + '<script src="/home.js"></script>')),
);
await writeFile(
  "site/404.html",
  page("Page missing", missing).replace(
    "</head>",
    '<link rel="stylesheet" href="/missing.css"></head>',
  ),
);
await writeFile("site/missing.css", missingStyles);
await writeFile("site/missing.js", "(" + reportTools.toString() + ")();\n");
await writeFile("site/health.json", buildRecord(ver));
for (const [folder, body, title] of [
  ["guide", guide, "Cloudflare deployment"],
  ["privacy", marked.parse(await read("docs/PRIVACY.md")), "Privacy"],
]) {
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
      "dist/" + webPrefix + "Cloudflare-Guide.html",
      head(title, "hub").replace(
        '<link rel="icon" href="/assets/48.png"><link rel="stylesheet" href="/hub.css">',
        "<style>" + css + "body{font-family:Arial,sans-serif}</style>",
      ) +
        '<main class="doc lim">' +
        body.replaceAll('href="/', 'href="https://bugflow.lknzmzd.com/') +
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
await writeFile('site/robots.txt', "User-agent: *\nAllow: /\nSitemap: https://bugflow.lknzmzd.com/sitemap.xml\n");
await writeFile('site/sitemap.xml', "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n  <url><loc>https://bugflow.lknzmzd.com/</loc></url>\n</urlset>\n");
verify(ver);
await writeFile("dist/" + webPrefix + "Cloudflare.zip", await zip("site"));


// Public homepage metadata; never applied to demo, private, or workspace routes.
function lknzmzdPublicSeo(html) {
  const head = html.split(/<\/head>/i)[0];
  const tags = [["name","author","Ilkin Azimzade"],["name","description","Annotate screenshots and record the steps that reproduce a bug. A LKNZMZD project by Ilkin Azimzade."],["property","og:type","website"],["property","og:site_name","LKNZMZD"],["property","og:title","LKNZMZD BugFlow"],["property","og:description","Annotate screenshots and record the steps that reproduce a bug. A LKNZMZD project by Ilkin Azimzade."],["property","og:url","https://bugflow.lknzmzd.com/"],["name","twitter:card","summary"],["name","twitter:title","LKNZMZD BugFlow"],["name","twitter:description","Annotate screenshots and record the steps that reproduce a bug. A LKNZMZD project by Ilkin Azimzade."]];
  const additions = tags.filter(([key, name]) => !new RegExp('\\b' + key + '\\s*=\\s*["\\\']' + name + '["\\\']', 'i').test(head)).map(([key, name, value]) => '<meta ' + key + '="' + name + '" content="' + value + '">');
  if (!/\brel\s*=\s*["']canonical["']/i.test(head)) additions.push("<link rel=\"canonical\" href=\"https://bugflow.lknzmzd.com/\">");
  return html.replace(/<\/head>/i, () => additions.join('\n') + '\n</head>');
}
