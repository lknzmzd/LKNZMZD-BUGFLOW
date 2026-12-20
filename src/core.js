// The same serializers drive the preview, exports and both publishing modes.
export function clean(s) {
  return String(s ?? "")
    .replace(/[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, " ")
    .replace(/\b(?:https?|ftp):\/\/[^\s<>"']+/gi, (s) => {
      try {
        return new URL(s).origin;
      } catch {
        return "[url]";
      }
    })
    .replace(
      /\b(?:cookie|set-cookie|authorization|proxy-authorization)\s*[:=][^\n]*/gi,
      "[hidden header]",
    )
    .replace(/\b(?:basic|bearer)\s+\S+/gi, "[hidden credential]")
    .replace(
      /\b(?:github_pat_|gh[pousr]_|sk[-_]|xox[baprs]-|AKIA)[a-z0-9._-]{6,}/gi,
      "[hidden key]",
    )
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, "[hidden token]")
    .replace(
      /\b(?:api[-_ ]?key|[a-z_]*(?:token|secret)|password|passwd|session(?:id)?|pwd)\b["']?\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;&]+)/gi,
      "[hidden secret]",
    )
    .replace(/[\w.+%-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[hidden email]")
    .replace(/\b(?:\d[ -]?){12,18}\d\b/g, "[hidden number]")
    .trim();
}
export function originOf(input) {
  try {
    const u = new URL(input);
    if (["http:", "https:"].includes(u.protocol)) return u.origin;
  } catch {}
  return "";
}
export function browserInfo(ua) {
  const match =
    ua.match(/(Edg|OPR)\/([0-9]+)/) || ua.match(/(Chrome|Firefox)\/([0-9]+)/);
  const browser = match
    ? ({ Edg: "Edge", OPR: "Opera" }[match[1]] || match[1]) + " " + match[2]
    : "Other";
  const os = /Android/.test(ua)
    ? "Android"
    : /Windows/.test(ua)
      ? "Windows"
      : /Mac OS/.test(ua)
        ? "macOS"
        : /CrOS/.test(ua)
          ? "ChromeOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "Other";
  return { browser, os };
}
export const validRepo = (s) =>
  /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?\/[\w.-]{1,100}$/.test(s) &&
  !/[/.]\.{1,2}$/.test(s) &&
  !s.endsWith(".git");
export function report(data) {
  const r = {
    title: clean(data.title).replace(/\s+/g, " "),
    severity: data.severity,
    frequency: data.frequency,
    steps: data.steps.map(clean).filter(Boolean),
    expected: clean(data.expected),
    actual: clean(data.actual),
  };
  if (data.project) r.project = clean(data.project);
  if (data.includeSite && originOf(data.site)) r.site = originOf(data.site);
  if (data.includeInfo && data.info) {
    const { browser, os, width, height, dpr, load, resources, errors, slow } =
      data.info;
    r.environment = {
      browser,
      os,
      width,
      height,
      dpr,
      load,
      resources,
      errors,
      slow,
    };
  }
  return r;
}
function md(s) {
  return String(s)
    .replace(/[\\`*_{}[\]()<>#!|~@]/g, "\\$&")
    .replace(/\n/g, "  \n");
}
export function markdown(r, attachment = "") {
  const lines = [
    `**Severity** · ${md(r.severity)}  `,
    `**Frequency** · ${md(r.frequency)}  `,
  ];
  if (r.project) lines.push("**Project** · " + md(r.project) + "  ");
  if (r.site) lines.push("**Site** · " + md(r.site) + "  ");
  if (r.steps.length)
    lines.push(
      "",
      "## Steps to reproduce",
      ...r.steps.map((v, i) => `${i + 1}. ${md(v)}`),
    );
  if (r.expected) lines.push("", "## Expected result", md(r.expected));
  if (r.actual) lines.push("", "## Actual result", md(r.actual));
  if (r.environment) {
    const i = r.environment;
    lines.push(
      "",
      "## Environment",
      `- ${md(i.browser)} · ${md(i.os)}`,
      `- Viewport: ${i.width} × ${i.height} CSS px · DPR ${i.dpr}`,
    );
    if (i.resources != null)
      lines.push(
        `- Page load: ${i.load ? i.load + " ms" : "incomplete"}`,
        `- Resource timing entries: ${i.resources} · Slow (>1 s): ${i.slow}`,
        `- Observed HTTP 4xx/5xx: ${i.errors}`,
      );
  }
  if (attachment)
    lines.push("", "## Screenshot", `![Annotated screenshot](${attachment})`);
  lines.push("", "---", "Reported with LKNZMZD BugFlow");
  return lines.join("\n");
}
export const fullMarkdown = (r) =>
  "# " + md(r.title || "Untitled bug") + "\n\n" + markdown(r);
export const esc = (s) =>
  String(s ?? "").replace(
    /[<>&"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function controlURL(value) {
  const u = new URL(value);
  if (
    u.protocol !== "http:" ||
    !["localhost", "127.0.0.1"].includes(u.hostname) ||
    u.username ||
    u.password ||
    u.pathname !== "/" ||
    u.search ||
    u.hash
  )
    throw Error(
      "Use an HTTP localhost or 127.0.0.1 address, with a port if needed.",
    );
  return u;
}
export function inventory(projects, listing) {
  const names = (projects?.projects || [])
    .filter((p) => /^[a-z0-9-]{1,64}$/.test(p.id) && typeof p.name === "string")
    .map((p) => p.name.slice(0, 100));
  const repos = ["fresh", "stale"].includes(listing?.status)
    ? (listing.snapshot?.repositories || [])
        .filter(
          (r) =>
            r.archived === false &&
            /^LKNZMZD-/.test(r.name) &&
            validRepo("lknzmzd/" + r.name),
        )
        .map((r) => "lknzmzd/" + r.name)
    : [];
  return {
    names,
    repos,
    status: listing?.status || "unavailable",
    example: projects?.source === "example",
    partial: !!listing?.snapshot?.possibly_incomplete,
  };
}
