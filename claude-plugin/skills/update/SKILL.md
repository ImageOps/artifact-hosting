---
name: update
description: Replace a page you uploaded from this machine to artifacthosting.com with a new file. The link stays the same.
argument-hint: <path> [view link, manage link or page id]
disable-model-invocation: true
---

Replace a page with the `update_page` tool from the artifacthosting MCP server.

Arguments: $ARGUMENTS

1. The file path comes first. If it is missing, ask for it. Turn a relative path into an absolute path before calling the tool.
2. After the path there may be a view link, a manage link or a page id. If there is none, call `list_pages`, show what it returns, and ask which page to replace. Do not call `update_page` until the user has picked one, even if there is only one page. The old version is not kept.
3. Call `update_page` with the link and the path.
4. Report what the tool said. The link and the expiry time stay the same, and a page can be replaced 20 times. The tool only works for pages uploaded from this machine. If it says there is no token for the page, tell the user to open the manage link they saved when they uploaded.
