import { build } from "esbuild";
import { mkdir, readFile, writeFile, copyFile, rm } from "node:fs/promises";
const read = (path) => readFile(path, "utf8");
const font =
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2";
const licenses =
  (await read("node_modules/lucide/LICENSE")) +
  "\n" +
  (await read("node_modules/@fontsource-variable/inter/LICENSE"));
const root = "extension/";
await rm(root, { recursive: true, force: true });
await mkdir(root + "assets", { recursive: true });
await mkdir("dist", { recursive: true });
for (const size of [16, 32, 48, 128])
  await copyFile("src/" + size + ".png", root + "assets/" + size + ".png");
await copyFile(font, root + "assets/inter.woff2");
await writeFile(root + "THIRD-PARTY-NOTICES.txt", licenses);
for (const file of ["manifest.json", "styles.css"])
  await copyFile("src/" + file, root + file);
const head =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BugFlow · LKNZMZD</title>';
for (const type of ["popup", "editor", "worker", "demo"]) {
  const demo = type === "demo";
  const output = await build({
    entryPoints: ["src/" + (demo ? "editor" : type) + ".js"],
    define: { DEMO: JSON.stringify(demo), WEB: "false" },
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "chrome120",
    write: false,
    loader: { ".jpg": "dataurl" },
    minify: true,
  });
  const js = output.outputFiles[0].text;
  if (!demo) {
    await writeFile(root + type + ".js", js);
    if (type === "worker") continue;
    await writeFile(
      root + type + ".html",
      head +
        '<link rel="icon" href="assets/32.png"><link rel="stylesheet" href="styles.css"></head><body class="' +
        type +
        '">' +
        (type === "popup" ? "<main></main>" : "") +
        '<script src="' +
        type +
        '.js"></script></body></html>',
    );
  } else {
    const css = (await read("src/styles.css")).replace(
      "assets/inter.woff2",
      "data:font/woff2;base64," + (await readFile(font)).toString("base64"),
    );
    const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'">`;
    await writeFile(
      "dist/LKNZMZD-BugFlow-1.1.0-Demo.html",
      head +
        csp +
        "<style>" +
        css +
        "</style></head><body><noscript>Open in a browser with JavaScript enabled.</noscript><script>" +
        js.replaceAll("</script", "<\\/script") +
        "</script><!--\n" +
        licenses.replaceAll("--", "  ") +
        "--></body></html>",
    );
  }
}
await import("./site.js");
