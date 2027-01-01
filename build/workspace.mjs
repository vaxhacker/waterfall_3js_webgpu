// Source builds resolve the same explicit exports as a clean npm install.
// Installed SDK consumers do not receive this file or use these aliases.
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

export const workspace = {}
for (const dir of ['packages/waterfall-core/src', 'packages/waterfall-core/music', 'packages/waterfall-core/phosphor']) {
  const base = new URL('../' + dir + '/', import.meta.url)
  const manifest = JSON.parse(await readFile(new URL('package.json', base), 'utf8'))
  for (const [key, file] of Object.entries(manifest.exports))
    workspace[manifest.name + key.slice(1)] = fileURLToPath(new URL(file, base))
}
