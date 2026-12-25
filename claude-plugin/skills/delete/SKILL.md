---
name: delete
description: Delete a page you uploaded from this machine to artifacthosting.com, before it expires.
argument-hint: <view link, delete link or page id>
disable-model-invocation: true
---

Delete a page with the `delete_page` tool from the artifacthosting MCP server.

Arguments: $ARGUMENTS

1. If the arguments hold a view link, a delete link or a page id, call `delete_page` with it.
2. If they are empty, call `list_pages`, show what it returns, and ask which page to delete. Then call `delete_page` for that page.
3. Report what the tool said. The tool only works for pages uploaded from this machine, because the delete token is kept in `~/.artifacthosting/pages.json`. If it says the token is missing, tell the user to open the delete link they saved when they uploaded.
