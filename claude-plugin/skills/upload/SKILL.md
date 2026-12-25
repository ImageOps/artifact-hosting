---
name: upload
description: Upload a local HTML or Markdown file to artifacthosting.com and get a link that expires.
argument-hint: <path> [1h|24h|7d] [link-name]
disable-model-invocation: true
---

Upload a file to artifacthosting.com with the `upload_page` tool from the artifacthosting MCP server.

Arguments: $ARGUMENTS

1. The first word is the file path. If it is missing, ask for it. Turn a relative path into an absolute path before calling the tool.
2. The second word may be the expiry: `1h`, `24h` or `7d`. If it is missing or is none of these, use the AskUserQuestion tool to ask "How long should this page stay online?" with exactly three options: "1 hour" (`1h`), "24 hours" (`24h`) and "7 days" (`7d`). Do not call `upload_page` until the user has picked one. Never choose for them and never add a default.
3. A third word, if present, is the link name.
4. Call `upload_page` with the path, the expiry and the link name.
5. Reply with the view link, when it expires, and the delete link the tool returned. Say that anyone with the view link can open the page, and that `/artifacthosting:delete` removes it early.
