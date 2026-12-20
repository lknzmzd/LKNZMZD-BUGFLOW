# Integration contracts

## Control Center v0.4.0

The adapter follows [backend/app.py](https://github.com/lknzmzd/LKNZMZD-CONTROL-CENTER/blob/main/backend/app.py) and [backend/github.py](https://github.com/lknzmzd/LKNZMZD-CONTROL-CENTER/blob/main/backend/github.py). It performs manual HTTP reads on `127.0.0.1` or `localhost`, defaulting to port 8000. Only use a local service you trust. Redirects and credentials are disabled. The health check identifies the expected service, without authenticating it.

| Method and path | Used fields |
| --- | --- |
| GET /api/health | Requires status ok and service control-center |
| GET /api/projects | source, projects[].id, projects[].name |
| GET /api/github/repositories | status, snapshot.possibly_incomplete, snapshot.repositories[].name and archived |

The registry may contain example projects. Only active repositories beginning with LKNZMZD- are offered, under the fixed owner lknzmzd. Disabled, unavailable and rate-limited inventory states do not block manual repository entry. Neither the inventory nor the project list grants permission to create an issue. There is no reporting endpoint in this version of Control Center.

## GitHub.com

BugFlow accepts a validated owner and repository. It sends a one-use bearer token to the fixed API origin only, omits cookies and referrers, disallows redirects and limits each request to 25 seconds. The source does not contain a token. The token must have access to the selected repository.

| Operation | Endpoint | Expected result |
| --- | --- | --- |
| Optional PNG commit | PUT /repos/{owner}/{repo}/contents/.bugflow/screenshots/{uuid}.png | 201 with a commit SHA |
| Create issue | POST /repos/{owner}/{repo}/issues | 201 with an issue number |

A confirmed image commit supplies the SHA for the Markdown attachment link. The preview uses a placeholder until the commit exists. The extension constructs the resulting issue URL from the chosen repository and validated number. It never automatically retries writes. Partial completion is possible. A retry in the same dialog reuses a confirmed commit. If the response is lost, check issue and commit history before resubmitting.

## References

- [GitHub issue creation](https://docs.github.com/en/rest/issues/issues#create-an-issue)
- [GitHub repository file creation](https://docs.github.com/en/rest/repos/contents#create-or-update-file-contents)
- [Chrome activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab)
- [Chrome optional permissions](https://developer.chrome.com/docs/extensions/reference/api/permissions)
- [Chrome extension storage](https://developer.chrome.com/docs/extensions/reference/api/storage)
