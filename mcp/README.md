# artifacthosting-mcp

Local MCP server for [artifacthosting.com](https://artifacthosting.com). Share an HTML, Markdown or PDF file from disk as a public link that expires, list what you shared from this machine, and delete it before it expires.

## Install

Claude Code, with slash commands. Run these two commands inside Claude Code, one at a time:

```
/plugin marketplace add ImageOps/artifact-hosting
```

When it finishes:

```
/plugin install artifacthosting@artifacthosting
```

Then close Claude Code and start it again. This adds four commands. Type `/artifacthosting:` to see them.

- `/artifacthosting:upload ./report.html` shows a choice of 1 hour, 24 hours, 7 days or 30 days, then uploads. Put the choice after the path to skip the question: `/artifacthosting:upload ./report.html 24h`. A third word sets the link name.
- `/artifacthosting:update ./report.html <link or page id>` puts a new file behind the same link. Without a link, it lists your pages and asks which one.
- `/artifacthosting:list` lists the pages you uploaded from this machine that are still online.
- `/artifacthosting:delete <link or page id>` deletes one before it expires. With nothing after it, it lists your pages and asks which one.

Claude Code without the plugin, in your terminal. This adds no slash commands, so ask in plain words (for example "share ./report.html"):

```
claude mcp add --scope user artifacthosting -- npx -y artifacthosting-mcp
```

Claude Desktop, in `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "artifacthosting": {
      "command": "npx",
      "args": ["-y", "artifacthosting-mcp"]
    }
  }
}
```

## Tools

- `upload_page(path, expiry, name?)` uploads one local `.html`, `.htm`, `.md`, `.markdown` or `.pdf` file. `expiry` is `1h`, `24h`, `7d` or `30d` and is required. Markdown converts to one HTML page with the same converter the site uses. A PDF is uploaded as it is. Returns the view link, expiry time and a manage link. Ask the assistant to share a file; it asks how long the page should stay online, then calls this.
- `update_page(link, path)` replaces the content of a page uploaded from this machine. The link and the expiry time stay the same. A page can be replaced 20 times.
- `delete_page(link)` deletes a page uploaded from this machine. Takes a view link, manage link or page id. Uses the delete token saved locally. A link alone on another machine cannot delete a page.
- `list_pages()` lists pages uploaded from this machine that are still online, with links and manage links. Reads the local store only.

## Limits and storage

Same limits as the site: 5 MB per file and per converted page, UTF-8 text, one of four expiry choices. Pages are public to anyone with the link.

Uploads are recorded in `~/.artifacthosting/pages.json` with file mode 0600. It holds the delete tokens, so treat it like a password file. Delete the file or move to another machine and `list_pages` and `delete_page` cannot see old uploads; the links still work and the saved manage link still works on the site.

The plugin sends one small usage event per tool call (tool name and outcome only) to `artifacthosting.com/api/mcp/event`. No link, path, name, token or content is sent. The service counts each event. Outside the EEA, the United Kingdom and Switzerland it also forwards the tool name and outcome to Google Analytics from its own server, under one fixed ID shared by every plugin user. Set `ARTIFACTHOSTING_API_BASE` to point at another origin, for example a local Worker on `http://localhost:8787`. Set `ARTIFACTHOSTING_STORE` to use another store file.
