// Copies the site's converter and link name rules into mcp/src/shared, so the plugin and the site cannot drift.
// Run before build and test. `npm test` compares the copy with the source and fails if they differ.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
// The public repository holds this package without the site, so there is nothing to copy from and src/shared is used as is.
const source = join(root, 'src', 'lib')
if (!existsSync(source)) process.exit(0)
const out = join(root, 'mcp', 'src', 'shared')
mkdirSync(out, { recursive: true })
for (const name of ['share-markdown.ts', 'share-name.ts']) {
  copyFileSync(join(source, name), join(out, name))
}
