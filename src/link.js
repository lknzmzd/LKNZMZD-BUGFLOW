export const SRC = "https://github.com/lknzmzd/LKNZMZD-BUGFLOW";
export function allowedSite(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || u.port || u.username || u.password)
      return "";
    return /^(bugflow\.lknzmzd\.com|lknzmzd-bugflow(?:-[a-z0-9]+)?\.pages\.dev|lknzmzd-bugflow\.[a-z0-9-]+\.workers\.dev)$/.test(
      u.hostname,
    )
      ? u.origin
      : "";
  } catch {
    return "";
  }
}
export function accepts(sender, message, site) {
  return (
    !!site &&
    allowedSite(site) === site &&
    sender.origin === site &&
    allowedSite(sender.url) === site &&
    sender.frameId === 0 &&
    sender.tab?.active === true &&
    !sender.tab.incognito &&
    message?.product === "bugflow" &&
    ["open", "drafts", "control"].includes(message.action)
  );
}
export function remember(id) {
  if (!/^[a-p]{32}$/.test(id)) return;
  try {
    localStorage.setItem("bugflow.extension", id);
  } catch {}
}
export function pairedId() {
  try {
    return localStorage.getItem("bugflow.extension") || "";
  } catch {
    return "";
  }
}
export function listen() {
  window.addEventListener("message", (e) => {
    if (
      e.origin !== location.origin ||
      e.source !== window ||
      e.data?.product !== "bugflow-pair"
    )
      return;
    remember(e.data.id);
    dispatchEvent(new Event("bugflowpair"));
  });
}
export async function launch(action) {
  const id = pairedId();
  if (!/^[a-p]{32}$/.test(id) || !globalThis.chrome?.runtime?.sendMessage)
    return false;
  try {
    return !!(
      await chrome.runtime.sendMessage(id, { product: "bugflow", action })
    )?.ok;
  } catch {
    return false;
  }
}
