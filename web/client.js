import { example } from "../src/demo.js";
import { CanvasEditor } from "../src/annotate.js";
import { validRepo } from "../src/core.js";
import { listen, launch } from "../src/link.js";
const $ = (id) => document.getElementById(id);
listen();
const dlg = $("modal");
$("close").onclick = () => dlg.close();
dlg.onclick = (e) => {
  if (e.target === dlg) {
    const r = dlg.getBoundingClientRect();
    if (
      e.clientY < r.top ||
      e.clientY > r.bottom ||
      e.clientX < r.left ||
      e.clientX > r.right
    )
      dlg.close();
  }
};
function show(title, html) {
  $("modalName").textContent = title;
  $("body").innerHTML = html;
  if (!dlg.open) dlg.showModal();
}
function tab(preview) {
  $("shot").hidden = preview;
  $("sample").hidden = !preview;
  $("preview").setAttribute("aria-pressed", preview);
  $("screenshot").setAttribute("aria-pressed", !preview);
}
$("preview").onclick = () => tab(true);
$("screenshot").onclick = () => tab(false);
async function openNative(action) {
  if (await launch(action)) {
    dlg.close();
    return;
  }
  show(
    "Connect your extension",
    `<p>Open the installed BugFlow extension on this page and choose <strong>Pair this website</strong>. After pairing, these buttons can open the editor, drafts and project picker. They cannot read your reports.</p>
 <p id="pairing" role="status">If you just installed it, reload this page first.</p>
 <div class="row"><a class="btn" href="#install" id="steps">Install steps</a><button class="btn dark" id="retry">Try again</button></div><a class="text" href="/app/">Continue in the web workspace</a>`,
  );
  $("steps").onclick = () => dlg.close();
  $("retry").onclick = () => openNative(action);
}
window.addEventListener("bugflowpair", () => {
  if ($("pairing"))
    $("pairing").textContent = "Pairing received. Click Try again.";
});
$("extension").onclick = () => openNative("open");
$("drafts").onclick = () => openNative("drafts");
$("center").onclick = () => openNative("control");
$("repository").onclick = () => {
  show(
    "GitHub repository",
    `<p>Save a destination for reports in this browser. You’ll sign in on GitHub when you submit the issue.</p>
 <label for="name">Owner and repository</label><input id="name" maxlength="140" spellcheck="false" placeholder="owner/repository" autocomplete="off">
 <p id="note" role="status"></p><div class="row"><button id="clear" class="btn">Forget</button><button id="create" class="btn dark">New report</button></div><a id="issues" class="text" target="_blank" rel="noopener noreferrer">View repository issues ↗</a>`,
  );
  const input = $("name");
  try {
    input.value = localStorage.getItem("bugflow.repository") || "";
  } catch {}
  const update = () => {
    const repo = input.value.trim(),
      ok = validRepo(repo);
    $("note").textContent = ok
      ? "Ready to use."
      : "Use a name like lknzmzd/LKNZMZD-BUGFLOW.";
    $("create").disabled = !ok;
    $("issues").hidden = !ok;
    if (ok) $("issues").href = "https://github.com/" + repo + "/issues";
    else $("issues").removeAttribute("href");
  };
  input.oninput = update;
  update();
  input.focus();
  $("clear").onclick = () => {
    try {
      localStorage.removeItem("bugflow.repository");
    } catch {}
    input.value = "";
    update();
  };
  $("create").onclick = () => {
    if (validRepo(input.value.trim())) {
      try {
        localStorage.setItem("bugflow.repository", input.value.trim());
        location.href = "/app/#repository";
      } catch {
        $("note").textContent =
          "Storage is unavailable. Enter the repository directly in a new web report.";
      }
    }
  };
  input.onkeydown = (e) => {
    if (e.key === "Enter") $("create").click();
  };
};
async function render() {
  const { image, actions } = await example();
  const view = new CanvasEditor(
    $("demoCanvas"),
    () => {},
    () => {},
  );
  await view.load(image, actions);
  document.body.dataset.ready = "true";
}
render().catch(() => tab(true));
