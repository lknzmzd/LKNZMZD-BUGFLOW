import { validRepo } from "./core.js";
export const github = "https://api.github.com";
export const apiPattern = github + "/*";
const messages = {
  401: "Check your GitHub token.",
  403: "Check token permissions, organization approval and rate limits.",
  404: "Repository unavailable. Check the name and token access.",
  410: "Issues are disabled for this repository.",
  422: "GitHub could not validate the request. Check the report or repository settings.",
  429: "GitHub rate limit reached. Try later.",
};
async function request(repo, route, token, method, payload, send = fetch) {
  if (!validRepo(repo)) throw Error("Use an owner/repository name.");
  if (!token?.trim() || /\s/.test(token))
    throw Error("Enter a GitHub token without spaces.");
  let response;
  try {
    response = await send(github + "/repos/" + repo + "/" + route, {
      method,
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(25000),
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw Error(
      "No confirmation from GitHub. Check the repository before retrying to avoid duplicate writes.",
    );
  }
  if (response.status !== 201)
    throw Error(
      messages[response.status] ||
        "GitHub returned " +
          response.status +
          ". Check the repository before retrying.",
    );
  try {
    return await response.json();
  } catch {
    throw Error(
      "GitHub accepted the request. Check the repository before trying again.",
    );
  }
}
export async function upload(repo, path, token, png, send) {
  if (
    !/^\.bugflow\/screenshots\/[a-f0-9-]{36}\.png$/.test(path) ||
    !png.startsWith("data:image/png;base64,")
  )
    throw Error("Invalid attachment.");
  if (png.length > 8 * 1024 * 1024)
    throw Error(
      "Image exceeds 6 MiB. Download the PNG and attach it manually.",
    );
  const result = await request(
    repo,
    "contents/" + path,
    token,
    "PUT",
    { message: "Add reviewed BugFlow screenshot", content: png.split(",")[1] },
    send,
  );
  const sha = result.commit?.sha;
  if (!/^[a-f0-9]{40,64}$/.test(sha))
    throw Error(
      "GitHub accepted the image. Verify the commit before continuing.",
    );
  return (
    "https://github.com/" + repo + "/blob/" + sha + "/" + path + "?raw=true"
  );
}
export async function createIssue(repo, token, title, body, send) {
  if (!title.trim()) throw Error("Give the issue a title.");
  const result = await request(
    repo,
    "issues",
    token,
    "POST",
    { title, body },
    send,
  );
  if (!Number.isSafeInteger(result.number) || result.number < 1)
    throw Error(
      "GitHub accepted the issue. Check the repository before trying again.",
    );
  return "https://github.com/" + repo + "/issues/" + result.number;
}
