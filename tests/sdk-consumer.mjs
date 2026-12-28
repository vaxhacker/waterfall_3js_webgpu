// Run against a real tarball. The fixture can see only what a caller installs.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { build } from 'esbuild'
import { packSDK } from '../build/sdk.mjs'

const { archive, manifest, files } = await packSDK()
const root = process.cwd()
const tsc = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin/tsc')
const output = join(root, '.cache/sdk')
const lock = JSON.parse(await readFile('package-lock.json', 'utf8'))
const integrity = 'sha512-' + createHash('sha512').update(await readFile(archive)).digest('base64')
const name = manifest.name
const installed = 'node_modules/' + name
const text = (folder, path) => readFile(join(folder, path), 'utf8')
assert.equal(name, '@waterfallsim/sdk')
assert.ok(files.includes('LICENSE') && files.includes('README.md'))
assert.ok(files.every(path => !path.endsWith('.ts') || path.endsWith('.d.ts')), 'Source leaked into archive')

// Reuse the exact Lit versions and integrity records already locked by npm ci.
// No registry metadata lookup, local packages, aliases or workspace links.
async function install(folder, controls) {
  await copyFile(archive, join(folder, 'sdk.tgz'))
  const dependencies = { [name]: 'file:sdk.tgz' }
  const packages = { '': { dependencies }, [installed]: {
    version: manifest.version, integrity, resolved: 'file:sdk.tgz',
    peerDependencies: manifest.peerDependencies, peerDependenciesMeta: manifest.peerDependenciesMeta,
  } }
  function include(peer) {
    const key = 'node_modules/' + peer
    if (packages[key]) return
    const item = lock.packages[key]
    assert.ok(item?.integrity, 'Missing locked package ' + peer)
    packages[key] = item
    for (const child of Object.keys(item.dependencies ?? {})) include(child)
  }
  if (controls) {
    dependencies.lit = lock.packages['node_modules/lit'].version
    include('lit')
  }
  await writeFile(join(folder, 'package.json'), JSON.stringify({ private: true, type: 'module', dependencies }))
  await writeFile(join(folder, 'package-lock.json'), JSON.stringify({ lockfileVersion: 3, packages }))
  execFileSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: folder, stdio: 'inherit' })
}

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

async function consume(folder, example, modules, helpers = []) {
  const controls = modules.includes('controls')
  await mkdir(folder)
  await install(folder, controls)
  const file = example ? 'main.ts' : 'eq.ts'
  if (example) await copyFile(join('examples', example, 'main.ts'), join(folder, file))
  else await writeFile(join(folder, file), eqCheck)
  for (const helper of helpers) await copyFile(join('examples', example, helper), join(folder, helper))
  await checkTypes(folder, file, controls)
  const { metafile, outputFiles } = await build({
    absWorkingDir: folder, entryPoints: [file], write: false, bundle: true,
    platform: 'browser', format: 'esm', metafile: true, target: 'es2022',
  })
  const inputs = Object.keys(metafile.inputs)
  const entries = modules.map(id => installed + '/' + id + '.js')
  for (const entry of entries) assert.ok(inputs.includes(entry), entry)
  for (const dep of inputs) {
    if (dep === file || helpers.includes(dep) || entries.includes(dep)) continue
    assert.ok(controls && /^node_modules\/(?:lit|lit-html|lit-element|@lit\/reactive-element)\//.test(dep), dep)
  }
  if (example) {
    const html = await readFile(join('examples', example, 'index.html'), 'utf8')
    const script = '<script type="module" src="./main.js"></script>'
    assert.ok(html.includes(script))
    const code = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
    await writeFile(join(output, example + '.html'), html.replace(script, () => `<script type="module">${code}</script>`))
  } else {
    execFileSync(process.execPath, ['--input-type=module'], { cwd: folder, input: outputFiles[0].text })
    assert.ok((await text(folder, entries[0])).includes('createEqualizer'))
  }
  console.log(`Passed clean install, strict types and isolated bundle for ${modules.join(', ')}`)
}

const work = await mkdtemp(join(tmpdir(), 'waterfallsim-consumer-'))
try {
  await consume(join(work, 'audio'), null, ['audio/eq'])
  await consume(join(work, 'controls'), 'controls', ['controls', 'parameters', 'dom'])
  await consume(join(work, 'notes'), 'notes', ['history', 'dom'])
  await consume(join(work, 'input'), 'input', ['input', 'dom'])
  await consume(join(work, 'mixer'), 'mixer', ['audio/eq', 'controls', 'parameters', 'history', 'dom'], ['transport.ts'])
  if (process.argv.includes('--browser')) {
    const { checkBrowser } = await import('./sdk-browser.mjs')
    await checkBrowser(await text(join(work, 'audio'), installed + '/audio/eq.js'), work)
  }
} finally {
  await rm(work, { recursive: true, force: true })
}
