import { brand, icon } from "./icons.js";
import { browserInfo } from "./core.js";
import { collect, flattenCapture } from "./capture.js";
document.querySelector("main").innerHTML = `
 <div class="pophead">${brand}</div>
 <div class="padded">
 <h2>Report a website bug</h2>
 <p>Capture the visible tab and basic performance data. Review the image for private details before sharing.</p>
 <button class="primary" id="capture">${icon("Scan")} Capture this tab</button>
 <button id="empty">${icon("FolderOpen")} Open workspace</button>
 <div role="alert" id="status"></div>
 <small>${icon("LockKeyhole", 14)} Local until you choose to share</small></div>`;
const status = document.querySelector("#status");
const openTab = async (hash) => {
  await chrome.tabs.create({
    url: chrome.runtime.getURL("editor.html") + hash,
  });
  window.close();
};
document.querySelector("#empty").onclick = () => openTab("");
document.querySelector("#capture").onclick = async (e) => {
  const button = e.currentTarget;
  button.disabled = true;
  status.textContent = "Preparing capture…";
  let key;
  try {
    const c = await collect(chrome);
    const image = await flattenCapture(c);
    key = "capture-" + crypto.randomUUID();
    const pending = await chrome.storage.session.get(null);
    const old = Object.keys(pending).filter(
      (k) => k.startsWith("capture-") && Date.now() - pending[k].time > 60000,
    );
    if (old.length) await chrome.storage.session.remove(old);
    await chrome.storage.session.set({
      [key]: {
        time: Date.now(),
        image,
        site: c.site,
        info: { ...c.info, ...browserInfo(navigator.userAgent) },
      },
    });
    await openTab("#" + key);
  } catch (err) {
    if (key) await chrome.storage.session.remove(key);
    status.textContent = /^Choose|^The |^Reset/.test(err.message)
      ? err.message
      : "Capture unavailable. Try a regular web page, reload the tab or import an image in the workspace.";
    button.disabled = false;
  }
};

import { allowedSite, SRC } from "./link.js";
async function website() {
  if (!chrome.storage.local) return;
  const area = document.createElement("div");
  area.className = "pairBox";
  status.before(area);
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const host = allowedSite(tab?.url);
  const { site } = await chrome.storage.local.get("site");
  const paired = allowedSite(site);
  function button(name, fn) {
    const b = document.createElement("button");
    b.textContent = name;
    b.onclick = async () => {
      try {
        await fn();
      } catch {
        status.textContent =
          "Could not complete pairing. Reload the website and try again.";
      }
    };
    area.append(b);
  }
  if (paired) {
    button("Open BugFlow website", () =>
      chrome.tabs.create({ url: paired + "/" }),
    );
    button("Unpair website", async () => {
      await chrome.storage.local.remove("site");
      area.remove();
      await website();
      status.textContent = "Website unpaired.";
    });
  } else if (!host)
    button("Website setup guide", () =>
      chrome.tabs.create({ url: SRC + "/blob/main/docs/CLOUDFLARE.md" }),
    );
  if (host && !tab.incognito) {
    const name = document.createElement("small");
    name.textContent = host;
    area.append(name);
    button(
      paired === host ? "Refresh pairing" : "Pair this website",
      async () => {
        const [frame] = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          args: [host, chrome.runtime.id],
          func: (origin, id) => {
            if (
              location.origin !== origin ||
              !document.querySelector("meta[name=bugflow-hub]")
            )
              return false;
            window.postMessage({ product: "bugflow-pair", id }, origin);
            return true;
          },
        });
        if (!frame.result) throw Error();
        await chrome.storage.local.set({ site: host });
        area.remove();
        await website();
        status.textContent = "Paired. The site can open extension views only.";
      },
    );
  }
}
website().catch(() => {
  status.textContent = "Website pairing unavailable on this page.";
});
