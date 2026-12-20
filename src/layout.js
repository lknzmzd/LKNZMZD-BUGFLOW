import { brand, icon as i, githubMark } from "./icons.js";
export function ib(id, label, glyph, extra = "") {
  return `<button class="ib" type="button" id="${id}" title="${label}" aria-label="${label}" ${extra}>${i(glyph)}</button>`;
}
const tools = [
  ["arrow", "Arrow", "ArrowUpRight"],
  ["rect", "Rectangle", "Square"],
  ["pen", "Pen", "Pencil"],
  ["text", "Text", "Type"],
  ["pin", "Numbered pin", "CircleDot"],
  ["mask", "Redact", "EyeOff"],
];
const actions = [
  ["copy", "Copy Markdown", "Copy"],
  ["html", "Full report · HTML", "FileCode2"],
  ["md", "Markdown · MD", "FileText"],
  ["json", "Report data · JSON", "FileJson"],
  ["png", "Screenshot · PNG", "Image"],
];
export function layout(demo, web = false) {
  return `<header><div class="wrap head">${web ? '<a class="webbrand" href="/" aria-label="BugFlow home">' + brand + "</a>" : brand}
 <nav aria-label="Workspace">
 <button class="current" id="workspace">${i("Scan")} Report</button>
 <button id="drafts">${i("Folder")} Drafts <span id="draftCount" hidden></span></button>
 <button id="control">${i("LayoutGrid")} Control Center</button>
 </nav>
 <div class="headright"><span class="mode"><b></b>${demo ? "Demo mode" : web ? "Web workspace" : "Local workspace"}</span><div class="vr"></div>${ib("help", "Help and privacy", "CircleHelp")}</div>
 </div></header>
 <main class="wrap">
 <div class="titlebar">
 <div class="heading"><h1 id="heading">New bug report</h1><span class="badge" id="status">Draft</span></div>
 <div class="actions">
 <button id="save">${i("Save", 17)} Save draft</button>
 <div class="relative"><button id="export" aria-expanded="false">${i("Download", 17)} Export ${i("ChevronDown", 14)}</button>
 <div id="exports" class="menu" hidden>${actions.map(([id, n, g]) => `<button id="out-${id}">${i(g, 16)} ${n}</button>`).join("")}</div></div>
 <button id="review" class="primary">${githubMark} Review issue ${i("ArrowRight", 17)}</button>
 </div></div>
 <div class="grid">
 <section class="left">
 <article class="card capture" id="captureCard">
 <div class="bar"><h2>${i("Image", 19)} Screenshot</h2><span class="dims" id="dims"></span>
 <div class="right toolsright"><button id="replace" class="quiet">${i("Upload", 15)} <span id="replaceLabel">Import</span></button>
 <input hidden type="file" id="file" accept="image/png,image/jpeg,image/webp">
 <div class="vr"></div>${ib("expand", "Expand screenshot", "Maximize2")}
 <div class="relative">${ib("more", "Screenshot options", "Ellipsis", 'aria-expanded="false"')}
 <div class="menu" id="options" hidden><button id="downloadImage">${i("Download", 16)} Download PNG</button><button id="remove" class="danger">${i("Trash2", 16)} Remove image</button></div></div></div></div>
 <div class="stage" id="stage">
 <canvas id="canvas" hidden aria-label="Screenshot annotation area"></canvas>
 <div id="empty" hidden><div class="emptyicon">${i("Scan", 32)}</div><h2>Add a screenshot</h2><p>Paste, drop, or import a PNG, JPEG or WebP.</p><button id="import">Choose image</button></div>
 </div>
 <div class="toolbar" aria-label="Annotation tools">
 <div class="toolset">${tools.map(([key, n, g]) => ib("tool-" + key, n, g, 'data-tool="' + key + '"')).join("")}</div>
 <div class="vr"></div>
 <div class="relative"><button class="ib" id="palette" title="Ink color" aria-label="Ink color" aria-expanded="false"><span id="swatch"></span>${i("ChevronDown", 13)}</button>
 <div id="colors" class="menu" hidden></div></div>
 <div class="spacer"></div>
 <div class="toolset">${ib("undo", "Undo (Ctrl+Z)", "Undo2")}${ib("redo", "Redo (Ctrl+Shift+Z)", "Redo2")}</div>
 </div>
 </article>
 <article class="card diagnostics">
 <div class="bar"><h2>${i("Terminal", 19)} Diagnostics</h2><span class="safe">${i("ShieldCheck", 14)} Sanitized</span>
 <div class="right">${ib("privacy", "Choose what to include", "Settings2")}</div></div>
 <div id="info"></div>
 </article>
 </section>
 <section class="card details">
 <div class="bar"><h2>${i("FileText", 19)} Issue details</h2><div class="right">${ib("new", "Start a new report", "FilePlus2")}</div></div>
 <div class="fields">
 <label>Issue title<input id="title" placeholder="Summarize the problem" maxlength="160" autocomplete="off"></label>
 <div class="pair">
 <label>Severity<div class="select"><span id="sevicon"><b></b><b></b><b></b><b></b></span><select id="severity"><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select>${i("ChevronDown", 15)}</div></label>
 <label>Frequency<div class="select"><span>${i("RefreshCw", 15)}</span><select id="frequency"><option>Always</option><option>Often</option><option>Sometimes</option><option>Once</option><option>Unknown</option></select>${i("ChevronDown", 15)}</div></label></div>
 <div class="steparea"><div class="label">Steps to reproduce</div><div id="steps"></div><button id="add" class="quiet">${i("Plus", 15)} Add step</button></div>
 <label><span class="label">${i("CircleCheck", 16)}Expected result</span><textarea rows="2" maxlength="3000" id="expected" placeholder="What should happen?"></textarea></label>
 <label><span class="label actual">${i("CircleX", 16)}Actual result</span><textarea rows="2" maxlength="3000" id="actual" placeholder="What happened instead?"></textarea></label>
 <div class="destination">
 <label for="repo">GitHub repository</label>
 <div class="repo">${githubMark}<input id="repo" maxlength="140" placeholder="owner/repository" autocomplete="off" spellcheck="false">${ib("pick", "Choose from Control Center", "LayoutGrid")}</div>
 <div id="project" hidden></div></div>
 </div>
 </section></div>
 <footer><span>${i("LockKeyhole", 14)} ${demo ? "Offline demo · Sample data, no network requests" : "Stored on this device only until you share"}</span><span>BugFlow 1.1.0</span></footer>
 </main>
 <dialog id="dialog" aria-labelledby="modalHeading"></dialog>
 <div id="toast" role="status" hidden></div>`;
}
