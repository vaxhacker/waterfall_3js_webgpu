// Build the two actual products using only installed packages and their JSON.
// Run before bringing in example workspaces or a copy of the simulator host.
import { copyFile, mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { packEngines } from '../build/core.mjs'
import { install } from '../build/sdk-install.mjs'

const packages = await packEngines()
const cwd = await mkdtemp(join(await realpath(tmpdir()), 'waterfall-products-'))
try {
  await install(cwd, packages, ['lit', 'three', 'esbuild'])
  for (const slug of ['waterfallsim', 'waterfallmusic']) {
    const dir = 'products/' + slug
    await mkdir(join(cwd, dir), { recursive: true })
    await copyFile(dir + '/product.json', join(cwd, dir, 'product.json'))
  }
  await copyFile('tests/installed-products.mjs', join(cwd, 'check.mjs'))
  execFileSync(process.execPath, ['check.mjs'], { cwd, stdio: 'inherit' })
} finally {
  await rm(cwd, { recursive: true, force: true })
}
