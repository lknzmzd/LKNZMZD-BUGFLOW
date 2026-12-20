import { accepts } from "./link.js";
// Only launch fixed local views. No capture, account or report data crosses this channel.
let last = 0;
chrome.runtime.onMessageExternal.addListener((message, sender, respond) => {
  chrome.storage.local
    .get("site")
    .then(async ({ site }) => {
      if (!accepts(sender, message, site) || Date.now() - last < 1200) {
        respond({ ok: false });
        return;
      }
      last = Date.now();
      const route = message.action === "open" ? "" : "#" + message.action;
      await chrome.tabs.create({
        url: chrome.runtime.getURL("editor.html") + route,
      });
      respond({ ok: true });
    })
    .catch(() => respond({ ok: false }));
  return true;
});
