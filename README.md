# ArtifactHosting

[![ArtifactHosting MCP on mcprush](https://mcprush.com/badge/artifacthosting-mcp/score.svg)](https://mcprush.com/to/artifacthosting-mcp?ref=badge)

Host one HTML, Markdown or PDF file at [artifacthosting.com](https://artifacthosting.com) and get a link that expires. No account needed.

## What it does

Upload one self-contained HTML file, a ZIP of one page with its styles, scripts and images, one Markdown file, or one PDF. On the website you can also paste HTML code or Markdown text, preview the page and skip the file. Your browser turns a ZIP or Markdown into one web page before upload. A PDF is stored as it is and opens in the reader's own PDF viewer. Files can be up to 5 MB. Pick how long the page stays online: 1 hour, 24 hours, 7 days or 30 days. You get a view link to send to someone and a manage link to replace the page or take it down earlier. The new file can be of another type, and the link stays the same. When the time is up, the page is deleted.

An AI tool that opens a view link gets the text of an HTML or Markdown page and the address of its source, so someone can paste your link into their own chat and ask about it. For a PDF it gets the address of the file.

- [Host an HTML file](https://artifacthosting.com/html/)
- [Host a Markdown file](https://artifacthosting.com/markdown/)
- [Turn a PDF into a link](https://artifacthosting.com/pdf/)

The service was split out of compressitall.com in December 2026. Old sharing addresses there redirect to this site.

## Use it from Claude or another MCP client

[artifacthosting-mcp](https://www.npmjs.com/package/artifacthosting-mcp) is a free MCP server that runs on your computer. Ask your assistant to share a local HTML, Markdown or PDF file, and it uploads the file and gives you the view link and the manage link. It needs Node.js 18 or later.

[![Claude Code makes a report, /artifacthosting:upload asks how long it should stay online, and the link opens on a phone](https://artifacthosting.com/videos/claude-upload-demo.gif)](https://artifacthosting.com/mcp/)

The demo uses the slash command from the plugin below. The Claude Code screen is redrawn and waiting time is cut.

Claude Code, in your terminal:

```
claude mcp add --scope user artifacthosting -- npx -y artifacthosting-mcp
```

Or install the Claude Code plugin, which adds the same server and four slash commands, `/artifacthosting:upload`, `/artifacthosting:update`, `/artifacthosting:list` and `/artifacthosting:delete`. Use one of the two, not both. Run these two commands inside Claude Code, one at a time:

```
/plugin marketplace add ImageOps/artifact-hosting
```

When it finishes:

```
/plugin install artifacthosting@artifacthosting
```

Then close Claude Code and start it again, so it loads the commands.

Claude Desktop, in `claude_desktop_config.json`. Quit the app completely and open it again after you save the file:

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

Then ask in plain words, for example "share ./report.html as a link for 24 hours" or "update that page with the new file".

| Tool | What it does |
|---|---|
| `upload_page` | Uploads one .html, .htm, .md, .markdown or .pdf file. You choose 1 hour, 24 hours, 7 days or 30 days. |
| `update_page` | Puts a new file, of the same or another type, behind the link of a page you uploaded from this computer. The link and the expiry time stay the same. |
| `list_pages` | Lists the pages you uploaded from this computer that have not expired. |
| `delete_page` | Deletes one of those pages before it expires. |

The server keeps the delete tokens in `~/.artifacthosting/pages.json` on your computer, so treat that file like a password file. After each tool call it tells our server which tool ran and whether it worked, with no file name, path, link or content. The [privacy page](https://artifacthosting.com/privacy/) has the details.

More about it: [the MCP page](https://artifacthosting.com/mcp/), [sharing a file from Claude Code](https://artifacthosting.com/blog/share-file-from-claude-code/) and [sharing a file from Claude Desktop](https://artifacthosting.com/blog/share-file-from-claude-desktop/).

### Listing on Glama

[![artifacthosting-mcp MCP server](https://glama.ai/mcp/servers/ImageOps/artifact-hosting/badges/score.svg)](https://glama.ai/mcp/servers/ImageOps/artifact-hosting)

The [Glama listing](https://glama.ai/mcp/servers/ImageOps/artifact-hosting) shows the server's tools and its quality score, so you can look at it before you install.

## Use cases

[artifacthosting.com/use-cases](https://artifacthosting.com/use-cases/) lists what people share and which file to use:

- [Share a page between ChatGPT and Claude users](https://artifacthosting.com/use-cases/share-between-chatgpt-and-claude/)
- [Create a link for your resume](https://artifacthosting.com/use-cases/share-resume-as-link/)
- [Share a PowerPoint presentation as a link](https://artifacthosting.com/use-cases/share-presentation-as-link/)
- [Share a PDF portfolio as a link](https://artifacthosting.com/use-cases/share-portfolio-as-link/)
- [Send an HTML invitation as a link](https://artifacthosting.com/use-cases/share-event-invitation-as-link/)
- [Share a Jupyter notebook as HTML](https://artifacthosting.com/use-cases/share-jupyter-notebook-as-link/)
- [Share an interactive Plotly chart as a link](https://artifacthosting.com/use-cases/share-plotly-chart-as-link/)
- [Share a birthday website as a link](https://artifacthosting.com/use-cases/share-birthday-website-as-link/)
- [Share a Valentine website as a link](https://artifacthosting.com/use-cases/share-valentine-website-as-link/)
- [Share a Word document as a link](https://artifacthosting.com/use-cases/share-word-document-as-link/)
- [Share an Excel sheet as a link](https://artifacthosting.com/use-cases/share-excel-sheet-as-link/)
- [Share an HTML game as a link](https://artifacthosting.com/use-cases/share-html-game-as-link/)

## Guides

Short guides on preparing and sharing files, at [artifacthosting.com/blog](https://artifacthosting.com/blog/):

- [How to share an HTML file as a link](https://artifacthosting.com/blog/share-html-file-as-link/)
- [How to make a PDF a link](https://artifacthosting.com/blog/share-pdf-as-link/)
- [How to share a PDF on WhatsApp, Facebook or Instagram](https://artifacthosting.com/blog/share-pdf-on-whatsapp-facebook-instagram/)
- [How to send an HTML file by email or WhatsApp](https://artifacthosting.com/blog/send-html-file-by-email-or-whatsapp/)
- [How to share a ZIP of an HTML page as a link](https://artifacthosting.com/blog/share-a-zip-of-an-html-page-as-a-link/)
- [How to share a Markdown file as a web page](https://artifacthosting.com/blog/share-markdown-file-as-web-page/)
- [How to open an .md file](https://artifacthosting.com/blog/open-md-file/)
- [Share AI-generated HTML as a link](https://artifacthosting.com/blog/share-ai-generated-html-as-link/)
- [Share an HTML report or proposal with a client](https://artifacthosting.com/blog/share-html-report-or-proposal-as-link/)
- [Share a static HTML prototype with a link](https://artifacthosting.com/blog/share-a-static-html-prototype/)
- [How to share an HTML file in Slack](https://artifacthosting.com/blog/share-html-file-in-slack/)
- [A Tiiny Host alternative for short-lived pages](https://artifacthosting.com/blog/tiiny-host-alternative/)
- [Self-contained HTML: how to put everything in one file](https://artifacthosting.com/blog/make-an-html-file-self-contained/)
- [How to share a Claude artifact as a link](https://artifacthosting.com/blog/share-claude-artifact-as-link/)
- [How to make an HTML file smaller](https://artifacthosting.com/blog/keep-an-html-file-under-1-mb/)
- [How to choose how long a shared page stays online](https://artifacthosting.com/blog/choose-how-long-a-shared-page-stays-online/)

## Known limits

- Files are uploaded to our servers over HTTPS. Anyone with the view link can read the page, and there is no password. Do not upload anything private.
- Pages are not scanned or reviewed before they go online. Every shared page carries a notice that a user uploaded it, and anyone can report it.
- Uploaded HTML and Markdown pages run in a sandbox, separate from the rest of the site. A PDF opens in the browser's own viewer and never runs as a web page.
- The longest a page can stay online is 30 days. There is no permanent hosting and there are no accounts.

## Reporting a problem

- To report a shared page, use the Report link in the notice at the top of the page.
- To send a notice about content you own, or to ask a privacy question, see the contact details on [the terms page](https://artifacthosting.com/terms/) and [the privacy page](https://artifacthosting.com/privacy/).
- To report a security problem with the site, see [security.txt](https://artifacthosting.com/.well-known/security.txt).

## About this repository

- [`mcp/`](mcp/) is the source of the `artifacthosting-mcp` server.
- [`claude-plugin/`](claude-plugin/) is the Claude Code plugin, and [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json) lists it.

Both are under the [MIT license](LICENSE). The source code of the website and its services is private.

To run the tests, use Node.js 22 or later:

```
cd mcp
npm ci
npm test
```
