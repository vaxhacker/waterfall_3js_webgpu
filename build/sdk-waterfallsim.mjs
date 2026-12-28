// Rebuild the real product's development host outside this repository.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile, cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { install } from './sdk-install.mjs'
import { packSDK } from './sdk.mjs'
import { examples, hostFiles, packStudio } from './sdk-studio.mjs'

const keep = process.argv.includes('--keep')
const browser = process.argv.includes('--browser')
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const { compilerOptions } = JSON.parse(await readFile('tsconfig.json', 'utf8'))
delete compilerOptions.paths
compilerOptions.types.push('@waterfallsim/studio/assets')
const core = await packSDK()
const studio = await packStudio()
const folder = await mkdtemp(join(await realpath(tmpdir()), 'waterfallsim-host-'))
try {
  assert.ok(relative(process.cwd(), folder).startsWith('..' + sep), 'Set TMPDIR outside the checkout')
  for (const path of [...hostFiles, 'build/identity.mjs', 'build/host.mjs', 'src/brand.json',
    'src/ui/styles/cover.css', 'src/ui/waterfall.svg', 'LICENSE']) {
    await mkdir(dirname(join(folder, path)), { recursive: true })
    await copyFile(path, join(folder, path))
  }
  for (const id of examples) {
    await cp('examples/' + id, join(folder, 'examples', id), { recursive: true })
  }
  await cp('public', join(folder, 'public'), { recursive: true })
  await copyFile('examples/waterfallsim/build.mjs', join(folder, 'build.mjs'))
  await writeFile(join(folder, 'tsconfig.json'), JSON.stringify({ compilerOptions, include: ['src', 'examples'] }, null, 2) + '\n')
  await install(folder, [core, studio], ['lit', 'three', 'esbuild', 'typescript', '@types/three', '@webgpu/types'], {
    version, scripts: { build: 'node build.mjs', check: 'tsc --noEmit' },
  })
  // esbuild removes type-only imports. Check the compiler's own file list
  // as well, including the compiler libraries, before the optional full check.
  const tsc = join(folder, 'node_modules/typescript/bin/tsc')
  const listed = execFileSync(process.execPath, [tsc, '--listFilesOnly'], {
    cwd: folder, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  })
  const sourceFiles = new Set()
  for (const line of listed.trim().split(/\r?\n/)) {
    const file = relative(folder, await realpath(resolve(folder, line))).split(sep).join('/')
    if (!file.startsWith('node_modules/')) sourceFiles.add(file)
  }
  assert.deepEqual(sourceFiles, new Set([...hostFiles, ...examples.map(id => 'examples/' + id + '/main.ts')]))
  console.log('Verified isolated TypeScript inputs for the product and examples')
  const run = (...args) => execFileSync('npm', ['run', ...args], { cwd: folder, stdio: 'inherit' })
  run('build', ...(keep || browser ? [] : ['--', '--verify']))
  if (process.argv.includes('--check')) run('check')
  if (browser) {
    const { checkStudioBrowser } = await import('../tests/sdk-browser.mjs')
    await checkStudioBrowser(folder)
  }
} finally {
  if (keep) console.log('Consumer project:', folder)
  else await rm(folder, { recursive: true, force: true })
}
