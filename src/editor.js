import { layout, ib } from "./layout.js";
import { icon as i, githubMark } from "./icons.js";
import {
  report,
  esc,
  markdown,
  validRepo,
  fullMarkdown,
  inventory,
  controlURL,
  originOf,
} from "./core.js";
import { transact } from "./store.js";
import { CanvasEditor } from "./annotate.js";
import { apiPattern, createIssue, upload } from "./github.js";
const demo = DEMO;
const $ = (id) => document.getElementById(id);
const on = (id, fn) => ($(id).onclick = fn);
const all = (key) => [...document.querySelectorAll(key)];
document.body.insertAdjacentHTML("afterbegin", layout(demo, WEB));
const dlg = $("dialog");
let data,
  dirty = false,
  toastTimer,
  working = false,
  version = 0;
let center = "http://127.0.0.1:8000";
const keys = ["title", "severity", "frequency", "actual", "expected", "repo"];
function toast(msg) {
  $("toast").textContent = msg;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 3600);
}
function close() {
  if (working) return;
  dlg.close();
  dlg.replaceChildren();
}
function modal(title, content, footer = "", wide = false) {
  if (dlg.open) close();
  dlg.classList.toggle("wide", wide);
  dlg.innerHTML = `<div class="dialoghead"><h2 id="modalHeading">${esc(title)}</h2>${ib("close", "Close dialog", "X")}</div><div class="content">${content}</div>${footer ? '<div class="dialogfoot">' + footer + "</div>" : ""}`;
  on("close", close);
  if ($("back")) on("back", close);
  dlg.showModal();
  dlg.scrollTop = 0;
}
dlg.oncancel = (e) => {
  e.preventDefault();
  close();
};
dlg.onclick = (e) => {
  const r = dlg.getBoundingClientRect();
  if (
    e.target === dlg &&
    (e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom)
  )
    close();
};
const cancel = '<button id="back">Cancel</button>';
function confirmAction(title, note, action, fn) {
  modal(
    title,
    "<p>" + esc(note) + "</p>",
    cancel + '<button class="dark" id="confirm">' + esc(action) + "</button>",
  );
  on("confirm", () => {
    close();
    fn();
  });
}
function replaceReport(fn) {
  if (dirty)
    confirmAction(
      "Discard unsaved changes?",
      "Save a draft first if you want to keep these edits.",
      "Discard changes",
      fn,
    );
  else fn();
}
const editor = new CanvasEditor($("canvas"), changed, (callback) => {
  modal(
    "Text annotation",
    '<label>Label<input id="annotation" maxlength="80" placeholder="Add a short note"></label>',
    cancel + '<button class="primary" id="apply">Add label</button>',
  );
  $("annotation").focus();
  on("apply", () => {
    const t = $("annotation").value.trim();
    if (t) {
      close();
      callback(t);
    }
  });
  $("annotation").onkeydown = (e) => {
    if (e.key === "Enter") $("apply").click();
  };
});
function snapshot() {
  const d = { ...data };
  for (const key of keys) d[key] = $(key).value.trim();
  d.steps = all("#steps input").map((a) => a.value.trim());
  return d;
}
function changed() {
  version++;
  dirty = true;
  $("status").textContent = "Draft";
  $("undo").disabled = !editor.actions.length;
  $("redo").disabled = !editor.redo.length;
}
function refreshImage() {
  const loaded = !!editor.image;
  $("empty").hidden = loaded;
  $("canvas").hidden = !loaded;
  $("dims").hidden = !loaded;
  $("dims").textContent = loaded
    ? editor.canvas.width + " × " + editor.canvas.height
    : "";
  $("replaceLabel").textContent = loaded ? "Replace" : "Import";
  for (const el of all(".toolbar button,#more,#expand,#out-png"))
    el.disabled = !loaded;
  $("undo").disabled = !editor.actions.length;
  $("redo").disabled = !editor.redo.length;
}
function severity() {
  const level = $("severity").selectedIndex;
  $("sevicon").style.setProperty(
    "--sev",
    ["#339d83", "#e5b332", "#f08726", "#e13943"][level],
  );
  all("#sevicon b").forEach(
    (el, k) => (el.style.background = k <= level ? "" : "#dce1e6"),
  );
}
function steps(values, focus = -1) {
  if (!values.length) values.push("");
  $("steps").innerHTML = values
    .map(
      (v, k) =>
        `<div class="step"><span class="num">${k + 1}</span><input aria-label="Step ${k + 1}" maxlength="500" placeholder="Describe an action" value="${esc(v)}">${ib("del-" + k, "Remove step " + (k + 1), "X")}</div>`,
    )
    .join("");
  const fields = all("#steps input");
  const get = () => fields.map((el) => el.value);
  fields.forEach((f, k) => {
    on("del-" + k, () => {
      const list = get();
      list.splice(k, 1);
      steps(list, Math.max(0, k - 1));
      changed();
    });
    f.onkeydown = (e) => {
      if (e.key === "Enter" && fields.length < 25) {
        e.preventDefault();
        const list = get();
        list.splice(k + 1, 0, "");
        steps(list, k + 1);
        changed();
      }
      if (e.altKey && ["ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        const list = get();
        const dest = k + (e.key === "ArrowDown" ? 1 : -1);
        if (dest < 0 || dest >= list.length) return;
        list.splice(dest, 0, list.splice(k, 1)[0]);
        steps(list, dest);
        changed();
      }
    };
  });
  $("add").disabled = fields.length >= 25;
  on("add", () => {
    steps([...get(), ""], fields.length);
    changed();
  });
  fields[focus]?.focus();
}
const chromeLogo =
  '<svg viewBox="0 0 24 24" width="17" height="17"><path fill="#ea4335" d="M1.6 6a12 12 0 0 1 20.8 0H12a6 6 0 0 0-5.2 3z"/><path fill="#34a853" d="M1.6 6a12 12 0 0 0 10.4 18l5.2-9A6 6 0 0 1 6.8 15z"/><path fill="#fbbc04" d="M12 24a12 12 0 0 0 10.4-18H12a6 6 0 0 1 5.2 9z"/><circle cx="12" cy="12" r="5.6" fill="#4285f4" stroke="white" stroke-width="1.5"/></svg>';
const windows =
  '<svg viewBox="0 0 22 22" width="15" height="15" fill="#168be8"><path d="M0 0h10v10H0zM12 0h10v10H12zM0 12h10v10H0zM12 12h10v10H12z"/></svg>';
function metric(name, value, symbol = "") {
  return (
    '<div class="metric"><small>' +
    name +
    "</small><strong>" +
    symbol +
    esc(value) +
    "</strong></div>"
  );
}
function diagnostics() {
  const s = data.info;
  const fields =
    s && data.includeInfo
      ? `<div class="metrics">
 ${metric("Browser", s.browser, s.browser.startsWith("Chrome") ? chromeLogo : i("Globe", 16))}
 ${metric("Operating system", s.os, s.os === "Windows" ? windows : i("AppWindow", 16))}
 ${metric("Viewport", s.width + " × " + s.height, i("Monitor", 16))}
 ${metric("Page load", s.load ? (s.load / 1000).toFixed(2) + " s" : "Incomplete", i("Clock3", 16))}
 </div>`
      : "<p>" +
        (s
          ? "Diagnostics excluded from this report."
          : "Capture a website with the extension to add browser information.") +
        "</p>";
  const details = s && data.includeInfo;
  $("info").innerHTML =
    fields +
    `<div class="infofoot"><span class="site">${i("Globe", 15)} ${esc((data.includeSite && data.site) || "Site omitted")}</span>${details ? '<button id="toggle" class="quiet" aria-expanded="false">More details ' + i("ChevronDown", 15) + "</button>" : ""}</div>
 ${details ? `<div id="extra" hidden><div class="metrics">${metric("Pixel ratio", s.dpr + "×")}${metric("Resources", s.resources)}${metric("Over 1 second", s.slow)}${metric("HTTP 4xx / 5xx", s.errors)}</div><p>Counts reflect the resource timings available at capture. Chrome can omit cross-origin status codes and older entries.</p></div>` : ""}`;
  if (details)
    on("toggle", () => {
      const ex = $("extra");
      ex.hidden = !ex.hidden;
      $("toggle").setAttribute("aria-expanded", String(!ex.hidden));
      $("toggle").innerHTML = ex.hidden
        ? "More details " + i("ChevronDown", 15)
        : "Less detail " + i("ChevronUp", 15);
    });
  $("project").hidden = !data.project;
  $("project").textContent = "Control Center · " + data.project;
}
async function load(initial = {}) {
  const { image, actions, ...rest } = initial;
  await editor.load(image, actions);
  data = {
    title: "",
    severity: "Medium",
    frequency: "Always",
    expected: "",
    actual: "",
    project: "",
    site: "",
    steps: [""],
    repo: "",
    includeSite: true,
    includeInfo: true,
    ...rest,
  };
  keys.forEach((k) => ($(k).value = data[k]));
  severity();
  steps([...data.steps]);
  diagnostics();
  refreshImage();
  $("status").textContent = data.id ? "Saved" : "Draft";
  $("heading").textContent = data.id ? "Edit bug report" : "New bug report";
  dirty = false;
  version++;
  window.scrollTo(0, 0);
}
document.querySelector(".fields").oninput = () => {
  severity();
  changed();
};
async function count() {
  try {
    const size = await transact("count");
    $("draftCount").textContent = size;
    $("draftCount").hidden = !size;
  } catch {}
}
on("save", async () => {
  const v = version;
  const record = {
    ...snapshot(),
    id: data.id || crypto.randomUUID(),
    image: editor.png(),
    updated: Date.now(),
  };
  $("save").disabled = true;
  try {
    const result = await transact("put", record);
    if (v === version) {
      data.id = record.id;
      dirty = result === "memory";
      $("status").textContent = dirty ? "In memory" : "Saved";
    }
    toast(
      result === "memory"
        ? "Storage blocked. Draft lasts only in this tab."
        : "Draft saved on this device.",
    );
    count();
  } catch {
    toast(
      "Could not save this draft. Export a full HTML report to keep a copy.",
    );
  } finally {
    $("save").disabled = false;
  }
});
async function drafts() {
  let list;
  try {
    list = (await transact("getAll")).sort((a, b) => b.updated - a.updated);
  } catch {
    return toast("Local draft storage is unavailable.");
  }
  modal(
    "Saved drafts",
    "<p>Drafts store your original text and a flattened screenshot on this device. Saved marks cannot be undone after reopening.</p>" +
      (list
        .map(
          (d, k) =>
            `<div class="row draftItem"><div><b>${esc(d.title || "Untitled bug")}</b><small>${esc(new Date(d.updated).toLocaleString())}</small></div><div class="row"><button id="open-${k}">Open</button>${ib("delete-" + k, "Delete draft " + (k + 1), "Trash2")}</div></div>`,
        )
        .join("") ||
        '<div class="note">No drafts yet. Use Save draft in the report editor.</div>'),
    '<button id="back">Done</button>',
  );
  list.forEach((d, k) => {
    on("open-" + k, () => {
      close();
      replaceReport(() => load(d));
    });
    on("delete-" + k, () =>
      confirmAction(
        "Delete draft?",
        d.title || "Untitled bug",
        "Delete",
        async () => {
          try {
            await transact("delete", d.id);
            if (data.id === d.id) {
              delete data.id;
              changed();
            }
            count();
            drafts();
          } catch {
            toast("Could not delete the draft.");
          }
        },
      ),
    );
  });
}
on("drafts", drafts);
on("workspace", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
  $("title").focus({ preventScroll: true });
});
on("new", () => replaceReport(() => load()));
on("privacy", () => {
  modal(
    "Report privacy",
    `<p>Control which details appear in exports and issues. Your local draft keeps the capture details.</p>
 <label class="tick"><input id="includeInfo" type="checkbox" ${data.includeInfo && data.info ? "checked" : ""} ${!data.info ? "disabled" : ""}>Browser, system, viewport and performance</label>
 <label>Website origin<input id="site" placeholder="https://example.com" maxlength="1000" value="${esc(data.site)}"></label>
 <label class="tick"><input type="checkbox" id="includeSite" ${data.includeSite ? "checked" : ""}>Include website origin only</label>
 <p>Paths, credentials, query strings and fragments are stripped from the site address. Check the hostname for private information.</p>
 <p class="note">Review all text and pixels. Use the crossed-eye tool to cover any private areas.</p><span id="siteError" role="alert"></span>`,
    cancel + '<button class="primary" id="apply">Apply</button>',
  );
  on("apply", () => {
    const v = $("site").value.trim();
    if (v && !originOf(v))
      return ($("siteError").textContent = "Enter an HTTP or HTTPS address.");
    data.site = originOf(v);
    data.includeInfo = $("includeInfo").checked;
    data.includeSite = $("includeSite").checked;
    changed();
    diagnostics();
    close();
  });
});
function selectTool(t) {
  editor.tool = t;
  all("[data-tool]").forEach((el) =>
    el.setAttribute("aria-pressed", String(el.dataset.tool === t)),
  );
  $("canvas").style.cursor = t === "text" ? "text" : "crosshair";
}
all("[data-tool]").forEach(
  (el) => (el.onclick = () => selectTool(el.dataset.tool)),
);
selectTool("arrow");
const palette = [
  "#ff4138",
  "#ff971d",
  "#16aa70",
  "#1765ec",
  "#7e45dd",
  "#161b1f",
];
$("swatch").style.background = editor.color;
$("colors").innerHTML = palette
  .map(
    (c, k) =>
      `<button class="color" aria-label="${["Red", "Orange", "Green", "Blue", "Violet", "Black"][k]}" style="--c:${c}"></button>`,
  )
  .join("");
all(".color").forEach(
  (el, k) =>
    (el.onclick = () => {
      $("swatch").style.background = editor.color = palette[k];
    }),
);
on("undo", () => editor.history());
on("redo", () => editor.history(true));
function expand() {
  const active = document.body.classList.toggle("expanded");
  $("expand").innerHTML = i(active ? "Minimize2" : "Maximize2");
  $("expand").title = active ? "Exit expanded view" : "Expand screenshot";
  $("expand").setAttribute("aria-label", $("expand").title);
  all("header,.titlebar,.diagnostics,.details,footer").forEach(
    (el) => (el.inert = active),
  );
}
on("expand", expand);
on("remove", () =>
  confirmAction(
    "Remove screenshot?",
    "All image annotations will be removed. The report details will stay in place.",
    "Remove",
    async () => {
      if (document.body.classList.contains("expanded")) expand();
      await editor.load(null);
      refreshImage();
      changed();
    },
  ),
);
function closeMenus() {
  for (const [id, menu] of [
    ["export", "exports"],
    ["palette", "colors"],
    ["more", "options"],
  ]) {
    $(id).setAttribute("aria-expanded", "false");
    $(menu).hidden = true;
  }
}
for (const [id, menu] of [
  ["export", "exports"],
  ["palette", "colors"],
  ["more", "options"],
]) {
  on(id, (e) => {
    e.stopPropagation();
    const show = $(menu).hidden;
    closeMenus();
    $(menu).hidden = !show;
    $(id).setAttribute("aria-expanded", String(show));
  });
}
document.addEventListener("click", closeMenus);
document.addEventListener("keydown", (e) => {
  if (dlg.open) return;
  if (e.key === "Escape") {
    if (all(".menu").some((el) => !el.hidden)) closeMenus();
    else if (document.body.classList.contains("expanded")) expand();
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
    e.preventDefault();
    $("save").click();
  }
  if (e.target.matches("input,textarea,select")) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    editor.history(e.shiftKey);
  }
});
async function importFile(file) {
  if (!file || dlg.open) return;
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 16000000
  )
    return toast("Choose a PNG, JPEG or WebP under 16 MB.");
  const go = async () => {
    const url = URL.createObjectURL(file);
    try {
      await editor.load(url);
      refreshImage();
      changed();
      if (data.info || data.site) {
        data.info = null;
        data.site = "";
        diagnostics();
      }
      toast("Imported. Check private areas and update the report details.");
    } catch {
      toast("The browser could not decode this image.");
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  if (editor.image)
    confirmAction(
      "Replace screenshot?",
      "This removes the annotations, site and diagnostics. Your written details stay in the report.",
      "Replace",
      go,
    );
  else await go();
}
for (const id of ["replace", "import"]) on(id, () => $("file").click());
$("file").onchange = (e) => {
  importFile(e.target.files[0]);
  e.target.value = "";
};
document.ondragover = (e) => e.preventDefault();
document.ondrop = (e) => {
  e.preventDefault();
  importFile(e.dataTransfer?.files[0]);
};
document.onpaste = (e) => {
  if (e.clipboardData?.files?.length && !dlg.open) {
    e.preventDefault();
    importFile(e.clipboardData.files[0]);
  }
};
function download(name, content, type) {
  const link = document.createElement("a");
  link.href = type
    ? URL.createObjectURL(new Blob([content], { type }))
    : content;
  link.download =
    "bugflow-" + new Date().toISOString().slice(0, 10) + "." + name;
  document.body.append(link);
  link.click();
  link.remove();
  if (type) setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
function htmlReport(r, image) {
  const rows = [
    ["Severity", r.severity],
    ["Frequency", r.frequency],
    ["Website", r.site],
    ["Project", r.project],
  ];
  const info = r.environment;
  if (info)
    rows.push(
      ["Browser", info.browser + " · " + info.os],
      ["Viewport", info.width + " × " + info.height + " · DPR " + info.dpr],
      ["Page load", info.load ? info.load + " ms" : "Incomplete"],
      [
        "Resources",
        info.resources +
          " entries · " +
          info.slow +
          " over 1 s · " +
          info.errors +
          " HTTP 4xx/5xx",
      ],
    );
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
 <title>${esc(r.title || "Bug report")}</title>
 <style>body{font:16px/1.6 system-ui;color:#172125;max-width:900px;margin:40px auto;padding:0 6%;overflow-wrap:anywhere}header{font-weight:bold;font-size:13px;border-left:5px solid #91df3b;padding-left:9px}h1{line-height:1.2}h2{font-size:18px;border-top:1px solid #ddd;padding-top:20px}img{width:100%;border:1px solid #eee}p{white-space:pre-wrap}dt{font-weight:bold}dl{display:grid;grid-template-columns:30% auto;gap:4px}dd{margin:0}</style>
 <header>LKNZMZD · BugFlow</header><h1>${esc(r.title || "Untitled bug")}</h1>
 <dl>${rows
   .filter((v) => v[1])
   .map(([a, b]) => "<dt>" + a + "</dt><dd>" + esc(b) + "</dd>")
   .join("")}</dl>
 ${image ? '<img alt="Annotated screenshot" src="' + image + '">' : ""}
 ${r.steps.length ? "<h2>Steps to reproduce</h2><ol>" + r.steps.map((v) => "<li>" + esc(v) + "</li>").join("") + "</ol>" : ""}
 ${r.expected ? "<h2>Expected result</h2><p>" + esc(r.expected) + "</p>" : ""}
 ${r.actual ? "<h2>Actual result</h2><p>" + esc(r.actual) + "</p>" : ""}</html>`;
}
async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    toast("Markdown copied.");
  } catch {
    modal(
      "Copy Markdown",
      '<textarea rows="12" id="manualCopy" readonly>' +
        esc(value) +
        "</textarea><p>Select and copy this text with your keyboard.</p>",
      '<button id="back">Done</button>',
    );
    $("manualCopy").select();
  }
}
on("out-copy", () => copyText(fullMarkdown(report(snapshot()))));
on("out-html", () =>
  download("html", htmlReport(report(snapshot()), editor.png()), "text/html"),
);
on("out-json", () =>
  download(
    "json",
    JSON.stringify(report(snapshot()), null, 2),
    "application/json",
  ),
);
on("out-md", () =>
  download("md", fullMarkdown(report(snapshot())), "text/markdown"),
);
const savePNG = () => download("png", editor.png());
on("out-png", savePNG);
on("downloadImage", savePNG);
async function getJSON(url) {
  const r = await fetch(url, {
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
  });
  if (!r.ok) throw Error("Control Center returned " + r.status + ".");
  return r.json();
}
function control() {
  if (WEB) return webControl();
  modal(
    "Control Center",
    `<p>${demo ? "Explore the connection using sample projects. This demo stays offline." : "Read projects and public repository names from your local LKNZMZD Control Center. Your report, image and GitHub token stay out of these requests."}</p>
 ${demo ? "" : '<label>Control Center address<input id="base" value="' + esc(center) + '" placeholder="http://127.0.0.1:8000"></label>'}
 <button id="connect">${i("RefreshCw", 15)} ${demo ? "Load sample inventory" : "Read local inventory"}</button>
 <div id="centerStatus" class="caption" role="status"></div>
 <label>Project in report<select id="projects"><option value="">No project</option></select></label>
 <label>GitHub repository<select id="repos"><option value="">Keep current destination</option></select></label>`,
    cancel + '<button id="use" class="primary">Apply selection</button>',
  );
  const projects = $("projects"),
    repos = $("repos"),
    note = $("centerStatus"),
    connect = $("connect");
  if (data.project)
    projects.add(new Option(data.project, data.project, true, true));
  on("connect", async () => {
    connect.disabled = true;
    note.textContent = "Reading inventory…";
    try {
      let result;
      if (demo)
        result = {
          names: ["Ridgeline Store", "Control Center"],
          repos: ["ridgeline/storefront", "lknzmzd/LKNZMZD-CONTROL-CENTER"],
          status: "sample",
        };
      else {
        const u = controlURL($("base").value.trim());
        const ok = await chrome.permissions.request({
          origins: ["http://" + u.hostname + "/*"],
        });
        if (!ok)
          throw Error(
            "Local access declined. You can still type a repository in the editor.",
          );
        const health = await getJSON(u.origin + "/api/health");
        if (health?.service !== "control-center" || health.status !== "ok")
          throw Error(
            "This address did not identify itself as Control Center.",
          );
        const [p, r] = await Promise.all([
          getJSON(u.origin + "/api/projects").catch(() => null),
          getJSON(u.origin + "/api/github/repositories").catch(() => null),
        ]);
        result = inventory(p, r);
        if (!p) result.noProjects = true;
        center = u.origin;
      }
      projects.length = 1;
      repos.length = 1;
      const names = new Set([data.project, ...result.names].filter(Boolean));
      for (const name of names)
        projects.add(new Option(name, name, false, name === data.project));
      for (const repo of result.repos) repos.add(new Option(repo, repo));
      note.textContent = [
        result.noProjects
          ? "Project registry unavailable."
          : result.names.length +
            (result.example ? " example" : "") +
            " projects.",
        result.repos.length + " repositories (" + result.status + ").",
        result.partial ? "Inventory may be incomplete." : "",
        result.status === "disabled"
          ? "Enable CONTROL_GITHUB_ENABLED=1 on the backend to list repositories."
          : "",
      ]
        .filter(Boolean)
        .join(" ");
    } catch (e) {
      note.textContent =
        e.name === "TypeError"
          ? "Check the local address and make sure Control Center is running."
          : e.message;
    } finally {
      connect.disabled = false;
    }
  });
  on("use", () => {
    data.project = projects.value;
    if (repos.value) $("repo").value = repos.value;
    changed();
    diagnostics();
    close();
  });
  if (demo) connect.click();
}
on("control", control);
on("pick", control);
function review() {
  const source = snapshot(),
    r = report(source);
  if (!r.title) {
    $("title").focus();
    return toast("Enter a title to review the issue.");
  }
  if (WEB) return webReview(source, r);
  const hasImage = !!editor.image,
    filename = ".bugflow/screenshots/" + crypto.randomUUID() + ".png";
  let uploaded = "",
    destination = "";
  modal(
    "Review GitHub issue",
    `
 ${demo ? '<div class="note">Offline preview. The extension sends real issues after confirmation. This demo simulates submission and takes no credentials.</div>' : ""}
 <label>Repository<input id="target" value="${esc(source.repo)}" placeholder="owner/repository" autocomplete="off" spellcheck="false" maxlength="140"></label>
 <div><p>Issue title</p><h3>${esc(r.title)}</h3></div>
 <pre id="body"></pre>
 ${
   hasImage
     ? `<label class="tick"><input type="checkbox" id="attach">Include screenshot by committing a PNG to the repository</label>
 <div id="attachment" hidden><p id="warning" class="note warn"></p><img alt="Final PNG to share" id="previewImg"></div>
 <p id="skip">Only the text above will be sent. You can download the PNG separately and paste it into GitHub.</p>`
     : ""
 }
 ${demo ? "" : '<label>Fine-grained GitHub token<input type="password" id="token" autocomplete="off" spellcheck="false" placeholder="Used for this submission only"></label><p>Grant Issues write for this repository. Attaching an image also requires Contents write. The token is cleared when you submit. <a target="_blank" rel="noopener noreferrer" href="https://github.com/settings/personal-access-tokens/new">Create a fine-grained token</a></p>'}
 <label class="tick"><input id="agree" type="checkbox">I reviewed the destination and content. I understand the report may be public.</label><div id="issueError" role="alert" class="danger" hidden></div>`,
    '<button id="back">Back to edit</button><button id="send" class="primary" disabled>' +
      githubMark +
      (demo ? "Simulate issue" : "Create issue") +
      "</button>",
    true,
  );
  const target = $("target"),
    attach = $("attach"),
    send = $("send"),
    error = $("issueError"),
    agree = $("agree");
  function preview() {
    const repo = target.value.trim();
    const withImage = !!attach?.checked;
    const link =
      uploaded ||
      (withImage
        ? "https://github.com/" +
          repo +
          "/blob/COMMIT_SHA/" +
          filename +
          "?raw=true"
        : "");
    $("body").textContent = markdown(r, link);
    if (attach) {
      $("attachment").hidden = !withImage;
      $("skip").hidden = withImage;
      if (withImage) {
        if (!$("previewImg").hasAttribute("src"))
          $("previewImg").src = editor.png();
        $("warning").textContent = uploaded
          ? "Screenshot already committed. Retrying creates only the issue."
          : "This adds a permanent file to the default branch at " +
            filename +
            ". It may trigger builds and remains in history even if issue creation fails. COMMIT_SHA will be replaced with the resulting commit ID.";
      }
    }
    agree.checked = false;
    send.disabled = true;
    send.innerHTML =
      githubMark +
      (demo
        ? "Simulate issue"
        : withImage && !uploaded
          ? "Commit PNG & create issue"
          : "Create issue");
  }
  preview();
  target.oninput = preview;
  if (attach) attach.onchange = preview;
  agree.onchange = () => (send.disabled = !agree.checked);
  on("send", async () => {
    const repo = target.value.trim();
    const fail = (text) => {
      error.hidden = false;
      error.textContent = text;
      error.scrollIntoView({ block: "nearest" });
    };
    if (!validRepo(repo)) {
      target.focus();
      return fail("Use a repository name in owner/repository format.");
    }
    if (!agree.checked || working) return;
    $("repo").value = repo;
    if (repo !== source.repo) changed();
    if (demo)
      return modal(
        "Issue preview complete",
        "<p>Simulated submission to <b>" +
          esc(repo) +
          "</b>. No issue was created and no data left your browser.</p>",
        '<button id="back" class="primary">Done</button>',
      );
    const field = $("token"),
      token = field.value.trim();
    if (!token) {
      field.focus();
      return fail("Provide a fine-grained GitHub token to continue.");
    }
    field.value = "";
    const controls = [...dlg.querySelectorAll("input,button")];
    working = true;
    controls.forEach((el) => (el.disabled = true));
    send.textContent = "Sending…";
    error.hidden = true;
    try {
      if (!(await chrome.permissions.request({ origins: [apiPattern] })))
        throw Error("GitHub API permission was declined. No request was sent.");
      if (attach?.checked && !uploaded) {
        uploaded = await upload(repo, filename, token, $("previewImg").src);
        destination = repo;
      }
      const link = await createIssue(
        repo,
        token,
        r.title,
        markdown(r, uploaded),
      );
      working = false;
      modal(
        "GitHub issue created",
        "<p>Created in <b>" +
          esc(repo) +
          "</b>.</p><p>" +
          esc(r.title) +
          "</p>" +
          (hasImage && !uploaded
            ? '<button id="manualPng">Download annotated PNG</button>'
            : ""),
        '<button id="back">Done</button><a class="btn primary" target="_blank" rel="noopener noreferrer" href="' +
          esc(link) +
          '">Open issue ' +
          i("ExternalLink", 15) +
          "</a>",
      );
      if ($("manualPng")) on("manualPng", savePNG);
      $("status").textContent = "Filed";
      dirty = dirty && hasImage && !uploaded;
    } catch (err) {
      working = false;
      controls.forEach((el) => (el.disabled = false));
      if (uploaded) {
        target.value = destination;
        target.disabled = true;
        attach.disabled = true;
      }
      preview();
      fail(
        (uploaded ? "PNG committed to " + destination + ". " : "") +
          err.message,
      );
    }
  });
}
on("review", review);
on("help", () => {
  modal(
    "Using BugFlow",
    `
 <p><b>Capture a page.</b> Use the extension on an HTTP or HTTPS tab. You can also paste or drop an image into the editor.</p>
 <p><b>Annotate.</b> Drag arrows, rectangles, pen strokes and opaque redactions. Click to add text or a numbered pin. Use Ctrl/⌘ Z to undo and Shift with it to redo.</p>
 <p><b>Write steps.</b> Press Enter to insert another step. Use Alt with up or down to reorder. Save drafts with Ctrl/⌘ S.</p>
 <p><b>Review sensitive information.</b> Common visible form controls and frames are masked during capture. Imported images, ordinary text, embedded widgets and moving pages may contain secrets. URL and credential filters are best effort.</p>
 <p><b>Keep a copy.</b> Drafts retain original text locally, with a flattened image. Export HTML for the full report. Markdown and JSON contain text and technical details only.</p>
 <p><b>Share.</b> Select a repository manually or via Control Center. The review screen shows the outgoing text. ${WEB ? "The website can open a reviewed draft in GitHub. Attach images manually." : "Optional screenshot commits require additional permission."}</p>`,
    (demo ? '<button id="resetDemo">Reset sample</button>' : "") +
      '<button class="primary" id="back">Done</button>',
  );
  if (demo)
    on("resetDemo", () => {
      close();
      replaceReport(() => start());
    });
});
async function start() {
  let initial = {},
    msg = "";
  if (DEMO) {
    const { example } = await import("./demo.js");
    initial = await example();
  } else if (!WEB) {
    const key = location.hash.slice(1);
    if (/^capture-[\da-f-]{36}$/.test(key)) {
      const pending = (await chrome.storage.session.get(key))[key];
      await chrome.storage.session.remove(key);
      history.replaceState(null, "", location.pathname);
      if (pending && Date.now() - pending.time < 60000) initial = pending;
      else msg = "Capture expired. Capture the page again.";
    }
  }
  if (WEB) {
    listen();
    if (location.hash === "#example")
      initial = await (await import("./demo.js")).example();
    if (location.hash === "#repository") initial.repo = storedRepo();
  }
  await load(initial);
  if (!demo) {
    if (location.hash === "#drafts") drafts();
    if (location.hash === "#control") control();
    if (location.hash === "#repository") $("repo").focus();
    if (location.hash) history.replaceState(null, "", location.pathname);
  }
  dirty = !demo && !WEB && !!initial.image;
  count();
  if (msg) toast(msg);
  document.body.dataset.ready = "true";
}
window.addEventListener("beforeunload", (e) => {
  if (working || (dirty && !demo)) {
    e.preventDefault();
    e.returnValue = true;
  }
});
start().catch(async () => {
  await load();
  toast("Could not open the capture. Try importing an image instead.");
});

import { listen, launch } from "./link.js";
function storedRepo() {
  try {
    const r = localStorage.getItem("bugflow.repository");
    return validRepo(r) ? r : "";
  } catch {
    return "";
  }
}
function webControl() {
  modal(
    "Control Center",
    `<p>Open your local dashboard or launch the extension’s project picker. This web draft stays in this tab.</p>
 <a href="http://127.0.0.1:5173/" rel="noopener noreferrer" target="_blank" class="btn">Open local dashboard ${i("ExternalLink", 16)}</a>
 <button id="nativeControl">Open extension picker</button><p class="caption" id="pairNote" role="status">To pair, open BugFlow in Chrome and select Pair this website.</p>
 <label>Project in this report<input id="webproject" maxlength="100" value="${esc(data.project)}"></label>`,
    cancel + '<button class="primary" id="assign">Apply</button>',
  );
  on("nativeControl", async () => {
    const note = $("pairNote");
    note.textContent = (await launch("control"))
      ? "Project picker opened."
      : "Pair this page using the BugFlow extension and try again.";
  });
  on("assign", () => {
    data.project = $("webproject").value.trim();
    diagnostics();
    changed();
    close();
  });
}
function webReview(source, r) {
  const body = markdown(r);
  modal(
    "Review GitHub draft",
    `
 <p>Check the destination and text. GitHub will open in a new tab for final submission. No token is needed here.</p>
 <label>GitHub repository<input id="webrepo" placeholder="owner/repository" value="${esc(source.repo || storedRepo())}" maxlength="140"></label>
 <h3>${esc(r.title)}</h3><pre>${esc(body)}</pre>
 ${editor.image ? '<button id="getImage">Download annotated PNG</button><p>Attach the PNG in GitHub after checking for sensitive pixels.</p>' : ""}
 <label class="tick"><input id="prefill" type="checkbox">Include the reviewed text in the GitHub URL. It may appear in browser history.</label>
 <p id="webnote" class="note" role="status"></p>`,
    '<button id="back">Back to edit</button><button class="primary" id="webgo">Copy text & open GitHub</button>',
    true,
  );
  if (editor.image) on("getImage", savePNG);
  const field = $("webrepo"),
    prefill = $("prefill"),
    go = $("webgo"),
    note = $("webnote");
  function destination() {
    const repo = field.value.trim();
    const base = "https://github.com/" + repo + "/issues/new";
    const full = base + "?" + new URLSearchParams({ title: r.title, body });
    prefill.disabled = full.length > 6000;
    if (prefill.disabled) prefill.checked = false;
    go.disabled = !validRepo(repo);
    go.textContent = prefill.checked
      ? "Open prefilled draft"
      : "Copy text & open GitHub";
    note.textContent = go.disabled
      ? "Enter an owner/repository."
      : prefill.checked
        ? "The title and body will be sent in the URL."
        : (prefill.disabled ? "This draft is too long for a URL. " : "") +
          "Paste the copied Markdown into the issue body on GitHub. The URL will contain no report text.";
    return prefill.checked ? full : base;
  }
  field.oninput = () => {
    prefill.checked = false;
    destination();
  };
  prefill.onchange = destination;
  destination();
  on("webgo", async () => {
    const url = destination();
    if (go.disabled) return;
    const repo = field.value.trim();
    if ($("repo").value !== repo) {
      $("repo").value = repo;
      changed();
    }
    try {
      localStorage.setItem("bugflow.repository", repo);
    } catch {}
    if (!prefill.checked) {
      try {
        await navigator.clipboard.writeText(fullMarkdown(r));
      } catch {
        note.innerHTML =
          'Copy the text manually, then <a href="' +
          esc(url) +
          '" target="_blank" rel="noopener noreferrer">open GitHub</a>.';
        return;
      }
    }
    window.open(url, "_blank", "noopener,noreferrer");
    note.innerHTML =
      'Finish the issue in GitHub. If a new tab did not open, <a href="' +
      esc(url) +
      '" target="_blank" rel="noopener noreferrer">continue here</a>.';
  });
}
