// Serialized by chrome.scripting.executeScript into the isolated world.
export function inspect() {
  const nav = performance.getEntriesByType("navigation")[0];
  const entries = performance.getEntriesByType("resource");
  const masks = [];
  for (const el of document.querySelectorAll(
    "input:not([type=button],[type=submit],[type=reset],[type=checkbox],[type=radio],[type=range],[type=color]),textarea,select,[contenteditable]:not([contenteditable=false]),iframe,object,embed",
  )) {
    const { left, top, right, bottom } = el.getBoundingClientRect();
    if (
      right > 0 &&
      bottom > 0 &&
      left < innerWidth &&
      top < innerHeight &&
      right > left &&
      bottom > top
    )
      masks.push([left - 3, top - 3, right - left + 6, bottom - top + 6]);
  }
  return {
    site: location.origin,
    width: innerWidth,
    height: innerHeight,
    dpr: Math.round(devicePixelRatio * 100) / 100,
    load: Math.round(nav?.loadEventEnd || 0),
    resources: entries.length,
    slow: entries.filter((e) => e.duration > 1000).length,
    errors: entries.filter(
      (e) => e.responseStatus >= 400 && e.responseStatus < 600,
    ).length,
    masks,
    scroll: [scrollX, scrollY],
    zoom: visualViewport?.scale || 1,
  };
}
export function sameTab(initial, active) {
  return (
    active?.id === initial.id &&
    active?.windowId === initial.windowId &&
    active?.url === initial.url &&
    active?.active &&
    !active.pendingUrl
  );
}
export async function collect(api) {
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  if (!/^https?:\/\//i.test(tab?.url) || tab.incognito)
    throw Error(
      "Choose a regular HTTP or HTTPS website. Private tabs and browser pages are excluded.",
    );
  const check = async () => {
    const [active] = await api.tabs.query({
      active: true,
      windowId: tab.windowId,
    });
    if (!sameTab(tab, active))
      throw Error("The active page changed. Return to it and try again.");
    const [frame] = await api.scripting.executeScript({
      target: { tabId: tab.id },
      func: inspect,
    });
    if (!frame.result || frame.result.zoom !== 1)
      throw Error("Reset pinch zoom and try again.");
    return frame;
  };
  const before = await check();
  const raw = await api.tabs.captureVisibleTab(tab.windowId, { format: "png" });
  const after = await check();
  const { masks, site, scroll, zoom, ...info } = before.result;
  if (
    before.documentId !== after.documentId ||
    before.result.width !== after.result.width ||
    before.result.height !== after.result.height ||
    site !== after.result.site ||
    String(scroll) !== String(after.result.scroll)
  )
    throw Error("The page moved. Wait until it is stable and try again.");
  return { raw, site, info, masks: masks.concat(after.result.masks) };
}
export async function flattenCapture({ raw, info, masks }) {
  const image = new Image();
  image.src = raw;
  await image.decode();
  const scale = Math.min(1, 3600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const c = canvas.getContext("2d");
  c.drawImage(image, 0, 0, canvas.width, canvas.height);
  c.scale(canvas.width / info.width, canvas.height / info.height);
  c.fillStyle = "#192023";
  for (const rect of masks) c.fillRect(...rect);
  const png = canvas.toDataURL();
  // Keep the masked data URI small enough for Chrome's in-memory handoff.
  if (png.length < 4500000) return png;
  for (const quality of [0.92, 0.83, 0.72, 0.56]) {
    const jpeg = canvas.toDataURL("image/jpeg", quality);
    if (jpeg.length < 4500000) return jpeg;
  }
  throw Error(
    "The capture is too large. Reduce the size of the browser window or import an image.",
  );
}
