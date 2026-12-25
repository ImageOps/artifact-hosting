---
name: list
description: List the pages you uploaded from this machine to artifacthosting.com that are still online.
disable-model-invocation: true
---

Call the `list_pages` tool from the artifacthosting MCP server and show the result. Give each page its view link and expiry time, as the tool returned them. If the list is empty, say that no uploaded pages are online from this machine.

The list comes from `~/.artifacthosting/pages.json` on this machine, so pages uploaded from the website or from another computer do not appear.
