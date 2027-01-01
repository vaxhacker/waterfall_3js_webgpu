// Rebuild the real product's development host outside this repository.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile, cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { checkMusic } from '../tests/the-squirts/music-drift.mjs'
import { buildDonut } from './sdk-donut.mjs'
import { libraries, mixerHosts, packExample } from './sdk-examples.mjs'
import { install } from './sdk-install.mjs'
import { packEngines } from './core.mjs'
import { musicEntry, simulationEntry } from './suite.mjs'
import { examples, hostFiles } from './sdk-studio.mjs'

const keep = process.argv.includes('--keep')
const hosted = process.argv.includes('--hosted')
const browser = process.argv.includes('--browser')
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const { compilerOptions } = JSON.parse(await readFile('tsconfig.json', 'utf8'))
delete compilerOptions.paths
compilerOptions.types.push('@waterfallsim/studio/assets')
const packages = await packEngines()
const [core, studio] = packages
for (const id of Object.keys(libraries)) if (libraries[id].optional) packages.push(await packExample(id))
const hosts = id => id === 'mixer' ? mixerHosts : libraries[id]?.hosts
const folder = await mkdtemp(join(await realpath(tmpdir()), 'waterfallsim-host-'))
try {
  assert.ok(relative(process.cwd(), folder).startsWith('..' + sep), 'Set TMPDIR outside the checkout')
  for (const path of [...hostFiles, musicEntry, simulationEntry, 'build/suite.mjs', 'build/identity.mjs', 'build/host.mjs', 'packages/waterfall-core/src/brand.json',
    'packages/waterfall-core/src/ui/styles/cover.css', 'packages/waterfall-core/src/ui/waterfall.svg', 'LICENSE']) {
    await mkdir(dirname(join(folder, path)), { recursive: true })
    await copyFile(path, join(folder, path))
  }
  for (const id of examples) {
    if (hosts(id)) {
      for (const file of hosts(id)) {
        const source = join('examples', id, file)
        await mkdir(dirname(join(folder, source)), { recursive: true })
        await copyFile(source, join(folder, source))
      }
    } else await cp('examples/' + id, join(folder, 'examples', id), { recursive: true })
  }
  await cp('packages/waterfall-core/public', join(folder, 'public'), { recursive: true })
  await copyFile('examples/waterfallsim/build.mjs', join(folder, 'build.mjs'))
  await copyFile('examples/waterfallsim/tools.ts', join(folder, 'examples/tools.ts'))
  await writeFile(join(folder, 'tsconfig.json'), JSON.stringify({ compilerOptions, include: ['packages/waterfall-core/src', 'examples'] }, null, 2) + '\n')
  await install(folder, packages, ['lit', 'three', 'esbuild', 'typescript', '@types/three', '@webgpu/types'], {
    version, scripts: { build: 'node build.mjs', check: 'tsc --noEmit' },
  })
  // Resolve the DSP in the actual consumer before publishing any Music page.
  // Keep the evidence after the temporary installation is discarded.
  const archive = resolve(process.env.WATERFALL_SQUIRT_ARCHIVE || '.cache/TheSquirts', version, 'installed')
  await mkdir(archive, { recursive: true })
  await checkMusic(await mkdtemp(join(archive, 'music-')), folder)
  // Resolve every path with the installed package resolver, including entries
  // that the app uses only for types or behind a dynamic import.
  execFileSync(process.execPath, ['--input-type=module', '--eval', `
    import assert from 'node:assert/strict'
    import { realpathSync, readFileSync } from 'node:fs'
    import { pathToFileURL } from 'node:url'
    for (const { name, exports } of JSON.parse(readFileSync(0, 'utf8'))) {
      const base = 'node_modules/' + name + '/'
      for (const [key, spec] of Object.entries(exports)) {
        const id = name + key.slice(1)
        const expected = realpathSync(base + (spec.import ?? spec))
        assert.equal(import.meta.resolve(id), pathToFileURL(expected).href, id)
        if (spec.types) realpathSync(base + spec.types)
      }
      for (const path of ['/package.json', '/src/lab.ts', '/types/history.d.ts', '/audio/eq.js'])
        assert.throws(() => import.meta.resolve(name + path), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' })
      console.log('Verified', Object.keys(exports).length, 'installed exports for', name)
    }
  `], { cwd: folder, input: JSON.stringify(packages.map(pkg=>pkg.manifest)), stdio: ['pipe', 'inherit', 'inherit'] })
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
  const exampleHosts = examples.flatMap(id => (hosts(id) ?? ['main.ts'])
    .filter(file => file.endsWith('.ts')).map(file => 'examples/' + id + '/' + file))
  assert.deepEqual(sourceFiles, new Set([...hostFiles, ...exampleHosts, 'examples/tools.ts']))
  console.log('Verified isolated TypeScript inputs for the product and examples')
  const run = (...args) => execFileSync('npm', ['run', ...args], { cwd: folder, stdio: 'inherit' })
  run('build', ...(hosted ? ['--', '--hosted'] : keep || browser ? [] : ['--', '--verify']))
  if (keep) for (const page of ['duet.html', 'waterfallmusic.html', 'map.html', '4x.html', 'phosphor.html', 'cala.html'])
    await copyFile(join(folder, 'local', page), join('.cache/sdk', page))
  if (hosted || browser || keep) await checkHostedExamples(join(folder, 'local'))
  if (keep || process.argv.includes('--check')) {
    // Exercise both public Music APIs in the consumer without source aliases.
    execFileSync(process.execPath, [
      '--test', '--test-concurrency=1', 'tests/sdk-music-processors.test.mjs', 'tests/sdk-music-elements.test.mjs',
      'tests/sdk-music-one-wave.test.mjs', 'tests/sdk-music-wave-panel.test.mjs',
    ], { stdio: 'inherit', env: { ...process.env, WATERFALL_MUSIC_CONSUMER: folder } })
  }
  if (process.argv.includes('--check')) run('check')
  if (browser) {
    const { checkStudioBrowser } = await import('../tests/sdk-browser.mjs')
    await checkStudioBrowser(folder)
  }
} finally {
  if (keep) console.log('Consumer project:', folder)
  else await rm(folder, { recursive: true, force: true })
}

if (hosted) {
  const page = await buildDonut(core, studio)
  await copyFile(page, join('.cache/sdk/hosted', 'donut.html'))
}

/** Release inputs only. The site owns the /examples/ directory and navigation.
 * No source checkout, preview files or developer directory enter the site. */
async function checkHostedExamples(local) {
  const dir = resolve('.cache/sdk/hosted')
  const files = { 'phosphor.html': 'phosphor.html', 'waterfallmusic.html': 'waterfallmusic-hosted.html', 'mapsimulator.html': 'map.html', '4xsimulator.html': '4x.html', 'cala.html': 'cala.html', 'duet.html': 'duet.html' }
  if (hosted || keep) await mkdir(dir, { recursive: true })
  for (const [name, from] of Object.entries(files)) {
    const input = join(local, from)
    const html = await readFile(input, 'utf8')
    assert.ok(html.includes('<title>') && html.includes('<script>'))
    assert.doesNotMatch(html, /<script[^>]+id="(?:cascade-audio|field-|aviary-|scripture-|apollo-)/)
    assert.ok(!html.includes(process.cwd()) && !html.includes(local), 'Local path in ' + name)
    if (name === 'phosphor.html') {
      assert.match(html, /<phosphor-studio>/)
      assert.match(html, /<script id="afterglow" type="audio\/mpeg">[A-Za-z0-9+/=]+<\/script>/)
      assert.doesNotMatch(html, /<script[^>]+src=/)
    }
    if (name === 'waterfallmusic.html') {
      assert.ok(html.includes('<base href="../../">'))
      // About 8 MB of this is Legowelt's recordings, which every kit, held note
      // and break plays. The rest is code and pictures. The number only catches
      // an accident, such as a second copy of a library.
      assert.ok(Buffer.byteLength(html) < 24 * 1024 * 1024, 'Unexpectedly large WaterfallMusic page')
    }
    if (hosted || keep) await copyFile(input, join(dir, name))
  }
  if (hosted) {
    // Only the small demo's own bundle goes into its HTML. Never ship the
    // development host, the tools menu, SDK archives or the consumer folder.
    for (const id of examples) {
      if (Object.values(files).includes(id + '.html')) continue
      const slug = id === 'calculator' ? 'calculatorsimulator' : id
      const html = await readFile(join(local, id + '.html'), 'utf8')
      const script = '<script src="' + id + '.js"></script>'
      assert.ok(html.includes(script), 'Missing example launcher ' + id)
      const code = await readFile(join(local, id + '.js'), 'utf8')
      const page = html.replace(script, () => '<script>' + code.replace(/<\/script/gi, '<\\/script') + '</script>')
      await writeFile(join(dir, slug + '.html'), page)
    }
  }
  console.log('Verified hosted assets for', Object.keys(files).join(', '))
}
