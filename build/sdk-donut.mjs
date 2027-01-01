// Install all three archives into an external project. The example
// source files are the only application inputs outside installed packages.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { install } from './sdk-install.mjs'
import { packSDK } from './sdk.mjs'
import { packStudio } from './sdk-studio.mjs'

const output = '.cache/sdk'

// Reuse the same Core and Studio archives as the other hosted examples.
// The Donut launcher still builds in its own clean installation.
export async function buildDonut(core, studio, { keep = false, browser = false } = {}) {
  const manifest = JSON.parse(await readFile('packages/waterfall-core/extensions/donut/package.json', 'utf8'))
  const folder = await mkdtemp(join(await realpath(tmpdir()), 'donut-'))
  try {
    assert.ok(relative(process.cwd(), folder).startsWith('..' + sep), 'Set TMPDIR outside the checkout')
    const source = join(folder, 'package')
    for (const file of ['package.json', 'README.md', ...Object.values(manifest.exports)]) {
      const target = join(source, file)
      await mkdir(join(target, '..'), { recursive: true })
      await copyFile(join('packages/waterfall-core/extensions/donut', file), target)
    }
    await copyFile('LICENSE', join(source, 'LICENSE'))
    const [packed] = JSON.parse(execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination',
      await realpath(output)], { cwd: source, encoding: 'utf8' }))
    await rm(source, { recursive: true })
    const donut = { archive: join(output, packed.filename), manifest }
    await install(folder, [core, studio, donut], ['lit', 'three', 'esbuild', 'typescript', '@types/three', '@webgpu/types'])
    for (const file of ['index.html', 'main.ts', 'headless.ts', 'build.mjs']) {
      await copyFile(join('examples/donut', file), join(folder, file))
    }
    const { compilerOptions } = JSON.parse(await readFile('tsconfig.json', 'utf8'))
    delete compilerOptions.paths
    compilerOptions.types.push('@waterfallsim/studio/assets')
    await writeFile(join(folder, 'tsconfig.json'), JSON.stringify({
      compilerOptions, include: ['main.ts', 'headless.ts', 'node_modules/@waterfallsim/donut/**/*.ts'],
    }, null, 2))
    const run = (...args) => execFileSync(process.execPath, args, { cwd: folder, stdio: 'inherit' })
    run('node_modules/typescript/bin/tsc', '--noEmit')
    run('build.mjs')
    run('headless.mjs')
    await copyFile(join(folder, 'donut.html'), join(output, 'donut.html'))
    if (browser) {
      const { checkDonut, checkTransport } = await import('../tests/donut-browser.mjs')
      await checkDonut(folder)
      await checkTransport(folder)
    }
  } finally {
    if (keep) console.log('Consumer project:', folder)
    else await rm(folder, { recursive: true, force: true })
  }
  return join(output, 'donut.html')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await buildDonut(await packSDK(), await packStudio(), {
    keep: process.argv.includes('--keep'),
    browser: process.argv.includes('--browser'),
  })
}
