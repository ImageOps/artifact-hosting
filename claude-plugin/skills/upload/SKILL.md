---
name: upload
description: Upload a local HTML, Markdown or PDF file to artifacthosting.com and get a link that expires.
argument-hint: <path> [1h|24h|7d|30d] [link-name]
disable-model-invocation: true
---

Upload a file to artifacthosting.com with the `upload_page` tool from the artifacthosting MCP server.

Arguments: $ARGUMENTS

1. The first word is the file path. If it is missing, ask for it. Turn a relative path into an absolute path before calling the tool.
2. The second word may be the expiry: `1h`, `24h`, `7d` or `30d`. If it is missing or is none of these, use the AskUserQuestion tool to ask "How long should this page stay online?" with exactly four options: "1 hour" (`1h`), "24 hours" (`24h`), "7 days" (`7d`) and "30 days" (`30d`). Do not call `upload_page` until the user has picked one. Never choose for them and never add a default.
3. A third word, if present, is the link name.
4. Call `upload_page` with the path, the expiry and the link name.
5. Reply with the view link, when it expires, and the manage link the tool returned. Say that anyone with the view link can open the page, and that `/artifacthosting:delete` removes it early.
