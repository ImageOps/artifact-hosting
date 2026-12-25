#!/usr/bin/env node
// Local stdio MCP server for artifacthosting.com. Tools: upload_page, delete_page, list_pages.

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { VERSION, sendEvent } from './client.js'
import { deletePage, listPages, uploadPage, type ToolResult } from './tools.js'

const server = new McpServer({ name: 'artifacthosting-mcp', version: VERSION })

function reply(result: ToolResult) {
  const isError = result.outcome !== 'ok'
  return { content: [{ type: 'text' as const, text: result.text }], ...(isError ? { isError: true } : {}) }
}

server.tool(
  'upload_page',
  'Upload one local HTML or Markdown file to artifacthosting.com and return a public link that expires. Ask the user how long the page should stay online (1 hour, 24 hours or 7 days) before calling; do not guess. The link is public to anyone who has it. A delete link is returned and should be saved by the user.',
  {
    path: z.string().describe('Absolute path to a local .html, .htm, .md or .markdown file'),
    expiry: z.enum(['1h', '24h', '7d']).describe('How long the page stays online: 1h, 24h or 7d'),
    name: z.string().optional().describe('Optional link name, letters, numbers and hyphens'),
  },
  async ({ path, expiry, name }) => {
    const result = await uploadPage(path, expiry, name)
    await sendEvent('upload_page', result.outcome)
    return reply(result)
  },
)

server.tool(
  'delete_page',
  'Delete a page that was uploaded from this machine, before it expires. Takes the view link, delete link or page id. Uses the delete token kept locally at ~/.artifacthosting/pages.json. Cannot delete from a link alone on another machine.',
  { link: z.string().describe('View link, delete link or page id') },
  async ({ link }) => {
    const result = await deletePage(link)
    await sendEvent('delete_page', result.outcome)
    return reply(result)
  },
)

server.tool(
  'list_pages',
  'List pages uploaded from this machine that are still online, with their links, expiry times and delete links. Reads the local store only; makes no network request for the list.',
  {},
  async () => {
    const result = await listPages()
    await sendEvent('list_pages', result.outcome)
    return reply(result)
  },
)

await server.connect(new StdioServerTransport())
