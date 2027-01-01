// Optional authoring step. The compact texture set ships with the repo, so
// normal builds and the browser need neither a converter nor extra packages.
import { execFileSync } from 'node:child_process'
import { mkdir, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const source = fileURLToPath(new URL('../packages/waterfall-core/src/materials/', import.meta.url))
const output = join(source, 'compact')
await mkdir(output, { recursive: true })
for (const name of (await readdir(source)).sort()) {
  if (!name.endsWith('.webp') || name === 'start.webp') continue
  const size = name === 'galaxy.webp' ? '2048x1024!' : '1024x1024!'
  // Retain alpha on leaf margins. Use the same square UV layout for
  // panoramas, normal maps, height and packed material channels.
  execFileSync('convert', [
    join(source, name), '-filter', 'Lanczos', '-resize', size, '-strip',
    '-define', 'webp:method=5', '-quality', '92', join(output, 'compact-' + name),
  ], { stdio: 'inherit' })
}
