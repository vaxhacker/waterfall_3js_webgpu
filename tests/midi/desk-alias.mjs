import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { policy } from '../../build/sdk-check.mjs'

// The installed desk gets Music and Phosphor from npm. Resolve their
// public exports in checkout-only browser and DOM fixtures too.
const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/waterfall-core/sdk'), manifest('packages/waterfall-core/src'))
export const deskAlias = Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)]))
for (const dir of ['packages/waterfall-core/music', 'packages/waterfall-core/phosphor']) {
  const { name, exports } = manifest(dir)
  for (const [key, file] of Object.entries(exports)) deskAlias[name + key.slice(1)] = resolve(dir, file)
}
