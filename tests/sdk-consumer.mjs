// Run against a real tarball. The fixture can see only what a caller installs.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { packExample } from '../build/sdk-examples.mjs'
import { install } from '../build/sdk-install.mjs'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { build } from 'esbuild'
import { packSDK } from '../build/sdk.mjs'
import { buildCalculator } from '../build/calculator.mjs'

const { archive, manifest, files } = await packSDK()
const root = process.cwd()
const tsc = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin/tsc')
const output = join(root, '.cache/sdk')
const name = manifest.name
const installed = 'node_modules/' + name
const text = (folder, path) => readFile(join(folder, path), 'utf8')
assert.equal(name, '@waterfallsim/sdk')
assert.ok(files.includes('LICENSE') && files.includes('README.md'))
assert.ok(files.every(path => !path.endsWith('.ts') || path.endsWith('.d.ts')), 'Source leaked into archive')

async function checkTypes(folder, file, controls) {
  await writeFile(join(folder, 'tsconfig.json'), JSON.stringify({
    compilerOptions: {
      strict: true, noUncheckedIndexedAccess: true, exactOptionalPropertyTypes: true, noEmit: true,
      types: [], module: 'NodeNext', target: 'ES2022', verbatimModuleSyntax: true,
    },
    files: [file],
  }))
  const listed = execFileSync(process.execPath, [tsc, '-p', '.', '--listFiles'], {
    cwd: folder, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'],
  })
  for (const line of listed.trim().split(/\r?\n/)) {
    if (/[\\/]typescript(?:-[\w-]+)?[\\/]lib[\\/]lib\..*\.d\.ts$/.test(line)) continue
    const path = relative(folder, resolve(folder, line))
    assert.ok(!path.startsWith('..' + sep), 'Declaration outside consumer: ' + line)
    if (file === 'main.ts' && path.split(sep).join('/').startsWith('node_modules/@babel/')) continue
    if (!controls) assert.ok(path === file || path.split(sep).join('/').startsWith(installed + '/'), path)
  }
}

const eqCheck = `
import { eqCurve, eqPresets, readEQSetup, writeEQSetup, type OutputEQSettings } from '@waterfallsim/sdk/audio/eq'
const edited: OutputEQSettings = { ...eqPresets('audio')[0]!.patch, audioEqTrim: -4.5 }
const values = readEQSetup(JSON.parse(JSON.stringify(writeEQSetup(edited))))
const curve = eqCurve('audio', values, [100, 1000, 5000])
if (!curve.every(n => Math.abs(n + 4.5) < 1e-6)) throw Error('Unexpected EQ response')
`

const scriptCheck = `
import { connectWaterfallScript, type WaterfallScriptHost } from '@waterfallsim/sdk/script'
const host: WaterfallScriptHost = {
  waterfallScript: {
    commands: [],
    async call(name) { return name },
    session: () => ({ run: async source => ({ lines: [source] }) }),
  },
}
const api = connectWaterfallScript(host)
if (await api.call('get_status') !== 'get_status') throw Error('Missing operation')
if ((await api.session().run('flow()')).lines[0] !== 'flow()') throw Error('Missing session')
`

async function consume(folder, example, modules) {
  const controls = modules.includes('controls')
  const script = modules.includes('script')
  await mkdir(folder)
  const archives = [{ archive, manifest }]
  if (example === 'mixer') archives.push(await packExample('mixer'))
  const peers = controls ? ['lit'] : []
  if (example) peers.push('@babel/parser', '@babel/types')
  await install(folder, archives, peers)
  const file = example ? 'main.ts' : script ? 'script.ts' : 'eq.ts'
  if (example) await copyFile(join('examples', example, 'main.ts'), join(folder, file))
  else await writeFile(join(folder, file), script ? scriptCheck : eqCheck)
  await checkTypes(folder, file, controls)
  const { metafile, outputFiles } = await build({
    absWorkingDir: folder, entryPoints: [file], write: false, bundle: true,
    platform: 'browser', format: 'esm', metafile: true, target: 'es2022',
  })
  const inputs = Object.keys(metafile.inputs)
  const parts = {
    'audio/eq': [
      'audio/eq/bands', 'audio/eq/graph', 'audio/eq/plot', 'audio/eq/presets', 'audio/eq/mastering-path',
      'audio/eq/moving-path', 'audio/dynamic-eq', 'audio/section-fit', 'audio/spectral-eq', 'audio/mastering', 'audio/mastering-worklet', 'audio/module', 'audio/render', 'audio/fourier', 'audio/kernel',
    ],
    'audio/nodes': ['audio/decibels', 'audio/envelope', 'audio/spectrum', 'audio/stereo-stats'],
    controls: ['controls/range', 'controls/select', 'controls/toggle', 'controls/color', 'controls/duration'],
    parameters: ['parameters/dials'],
    history: ['history/tree'],
    input: ['input/focus', 'input/names', 'input/gamepads', 'input/pointer', 'input/slider'],
  }
  const entries = modules.flatMap(id => [id, ...(parts[id] ?? [])]).map(id => installed + '/' + id + '.js')
  if (example) entries.push(...['automation', 'webmcp', 'script/runtime'].map(id => installed + '/' + id + '.js'))
  if (example === 'mixer') entries.push('node_modules/@waterfallmusic/sdk/clip-automation.ts', 'node_modules/@waterfallmusic/sdk/wave.ts', 'node_modules/@waterfallmusic/sdk/clips.ts', 'node_modules/@waterfallmusic/sdk/transport.ts')
  for (const entry of entries) assert.ok(inputs.includes(entry), entry)
  if (example === 'mixer') {
    // Studio is an optional peer and is not installed here. A score still loads with every device and generator.
    await build({
      absWorkingDir: folder, stdin: { contents: "export * from '@waterfallmusic/sdk/sequence'", resolveDir: folder },
      write: false, bundle: true, platform: 'node', format: 'esm',
    })
  }
  for (const dep of inputs) {
    if (example && dep.startsWith('node_modules/@babel/parser/')) continue
    if (dep === file || entries.includes(dep)) continue
    assert.ok(controls && /^node_modules\/(?:lit|lit-html|lit-element|@lit\/reactive-element)\//.test(dep), dep)
  }
  if (example) {
    let html = await readFile(join('examples', example, 'index.html'), 'utf8')
    if (example === 'mixer') {
      const css = await text(folder, 'node_modules/@waterfallmusic/sdk/clips.css')
      html = html.replace('/* CLIP_STYLES */', () => css)
    }
    const script = '<script type="module" src="./main.js"></script>'
    assert.ok(html.includes(script))
    const code = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
    await writeFile(join(output, example + '.html'), html.replace(script, () => `<script type="module">${code}</script>`))
  } else {
    execFileSync(process.execPath, ['--input-type=module'], { cwd: folder, input: outputFiles[0].text })
    assert.ok((await text(folder, entries[0])).includes(script ? 'connectWaterfallScript' : 'createEqualizer'))
  }
  console.log(`Passed clean install, strict types and isolated bundle for ${modules.join(', ')}`)
}

const work = await mkdtemp(join(tmpdir(), 'waterfallsim-consumer-'))
try {
  await consume(join(work, 'script'), null, ['script'])
  await consume(join(work, 'audio'), null, ['audio/eq', 'audio/nodes'])
  await consume(join(work, 'controls'), 'controls', ['controls', 'parameters', 'dom'])
  await consume(join(work, 'notes'), 'notes', ['history', 'dom'])
  await consume(join(work, 'input'), 'input', ['input', 'dom'])
  await consume(join(work, 'mixer'), 'mixer', ['audio/eq', 'audio/nodes', 'controls', 'parameters', 'history', 'dom'])
  await buildCalculator({ archive, manifest })
  if (process.argv.includes('--browser')) {
    const { checkBrowser } = await import('./sdk-browser.mjs')
    const { outputFiles } = await build({
      absWorkingDir: join(work, 'audio'), entryPoints: ['@waterfallsim/sdk/audio/eq'],
      bundle: true, format: 'esm', target: 'es2022', write: false,
    })
    await checkBrowser(outputFiles[0].text, work)
    await import('./calculator-browser.mjs')
  }
} finally {
  await rm(work, { recursive: true, force: true })
}
