# ArtifactHosting plugin for Claude

Share a local HTML, Markdown or PDF file as a public link that expires. Claude uploads the file to [artifacthosting.com](https://artifacthosting.com) and gives you the link. You pick how long the page stays online: 1 hour, 24 hours, 7 days or 30 days. You don't need an account.

## Install

Run these two commands inside Claude Code, one at a time:

```
/plugin marketplace add ImageOps/artifact-hosting
```

When it finishes:

```
/plugin install artifacthosting@artifacthosting
```

Then close Claude Code and start it again, so it loads the commands.

## Commands

- `/artifacthosting:upload ./report.html` asks how long the page should stay online, then uploads it. Add `24h` after the path to skip the question.
- `/artifacthosting:update ./report.html <link>` puts a new file behind the same link. Leave out the link to choose from your pages.
- `/artifacthosting:list` shows the pages you uploaded from this computer that are still online.
- `/artifacthosting:delete <link>` deletes a page before it expires.

## Examples

You can also ask in plain words:

1. "Share ./report.html for 24 hours and give me the link."
2. "I changed notes.md. Put the new version behind the link you gave me earlier."
3. "Which pages do I have online? Delete the one called report."

## What it runs

The plugin starts the npm package [artifacthosting-mcp](https://www.npmjs.com/package/artifacthosting-mcp) on your computer with `npx`, at a fixed version. It needs Node.js 18 or later. The source is in the [mcp folder](https://github.com/ImageOps/artifact-hosting/tree/main/mcp) of this repository, under the MIT license.

The server has four tools: `upload_page`, `update_page`, `delete_page` and `list_pages`.

## What it sends and stores

- **Your file.** When you ask to upload or replace a page, the file goes to artifacthosting.com over HTTPS. Anyone with the link can open the page. It is deleted when its time is up, or earlier if you delete it.
- **A usage count.** After each tool call, the server tells artifacthosting.com which tool ran and whether it worked. It sends no file name, path, link or content. Outside the European Economic Area, the United Kingdom and Switzerland, our server passes that count on to Google Analytics under one fixed ID shared by all users.
- **On your computer.** Links and delete tokens are kept in `~/.artifacthosting/pages.json`. Treat that file like a password file, because the tokens can replace or delete your pages.

The [privacy page](https://artifacthosting.com/privacy/) has the details.

## Limits

One HTML, Markdown or PDF file at a time, up to 5 MB. A page can be replaced 20 times. Styles, scripts and images have to be inside the HTML file.

## If something goes wrong

- **The slash commands don't show up.** Close Claude Code and start it again. A session that was open during the install does not have them.
- **The tools don't appear.** Run `node --version` and check that it says 18 or later. Then restart Claude.
- **Claude says there is no token for the page.** The page was uploaded from another computer or from the website. Open the manage link you saved to replace or delete it.
- **The file is refused.** Check that it ends in `.html`, `.htm`, `.md`, `.markdown` or `.pdf` and is not larger than 5 MB.

## Support

Write to hello@artifacthosting.com or [open an issue](https://github.com/ImageOps/artifact-hosting/issues).
