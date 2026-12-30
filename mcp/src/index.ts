#!/usr/bin/env node
// Local stdio MCP server for artifacthosting.com. Tools: upload_page, update_page, delete_page, list_pages.

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { VERSION, sendEvent } from './client.js'
import { deletePage, listPages, updatePage, uploadPage, type ToolResult } from './tools.js'

const server = new McpServer({ name: 'artifacthosting-mcp', version: VERSION })

function reply(result: ToolResult) {
  const isError = result.outcome !== 'ok'
  return { content: [{ type: 'text' as const, text: result.text }], ...(isError ? { isError: true } : {}) }
}

server.tool(
  'upload_page',
  'Upload one local HTML, Markdown or PDF file to artifacthosting.com and return a public link that expires. Ask the user how long the page should stay online (1 hour, 24 hours, 7 days or 30 days) before calling; do not guess. The link is public to anyone who has it. A manage link is returned and should be saved by the user.',
  {
    path: z.string().describe('Absolute path to a local .html, .htm, .md, .markdown or .pdf file'),
    expiry: z.enum(['1h', '24h', '7d', '30d']).describe('How long the page stays online: 1h, 24h, 7d or 30d'),
    name: z.string().optional().describe('Optional link name, letters, numbers and hyphens'),
  },
  { title: 'Upload a page', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
  async ({ path, expiry, name }) => {
    const result = await uploadPage(path, expiry, name)
    await sendEvent('upload_page', result.outcome)
    return reply(result)
  },
)

server.tool(
  'update_page',
  'Replace the content of a page that was uploaded from this machine. The link and the expiry time stay the same, and the old version is not kept. Use this when the user wants to change a page they already shared. Uses the token kept locally at ~/.artifacthosting/pages.json. A page can be replaced 20 times.',
  {
    link: z.string().describe('View link, manage link or page id of the page to replace'),
    path: z.string().describe('Absolute path to the new .html, .htm, .md, .markdown or .pdf file. It can be of another type than the old one'),
  },
  { title: 'Replace a page', readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
  async ({ link, path }) => {
    const result = await updatePage(link, path)
    await sendEvent('update_page', result.outcome)
    return reply(result)
  },
)

server.tool(
  'delete_page',
  'Delete a page that was uploaded from this machine, before it expires. Takes the view link, manage link or page id. Uses the delete token kept locally at ~/.artifacthosting/pages.json. Cannot delete from a link alone on another machine.',
  { link: z.string().describe('View link, manage link or page id') },
  { title: 'Delete a page', readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
  async ({ link }) => {
    const result = await deletePage(link)
    await sendEvent('delete_page', result.outcome)
    return reply(result)
  },
)

server.tool(
  'list_pages',
  'List pages uploaded from this machine that are still online, with their links, expiry times and manage links. Reads the local store only; makes no network request for the list.',
  {},
  { title: 'List your pages', readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  async () => {
    const result = await listPages()
    await sendEvent('list_pages', result.outcome)
    return reply(result)
  },
)

await server.connect(new StdioServerTransport())
