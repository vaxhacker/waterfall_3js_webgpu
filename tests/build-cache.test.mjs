import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles, stylesForEditions } from '../build/styles.mjs'
import { offlineMaterials, startupScripts } from '../build/assets.mjs'

test('startup uses the main and first-pipelines modules even when lazy chunks share their prefixes', () => {
  const outputs = {
    'dist/app-preset-manager-AAA.js': { entryPoint: 'src/ui/app-preset-manager.ts' },
    'dist/app-presets-BBB.js': { entryPoint: 'src/ui/app-presets.ts' },
    'dist/first-pipelines-extra-CCC.js': { entryPoint: 'src/extra.ts' },
    'dist/app-DDD.js': { entryPoint: 'src/main.ts' },
    'dist/first-pipelines-EEE.js': { entryPoint: 'src/first-pipelines.ts' },
  }
  const expected = { script: 'app-DDD.js', pipelines: 'first-pipelines-EEE.js' }
  assert.deepEqual(startupScripts(outputs, 'dist'), expected)
  assert.deepEqual(startupScripts(Object.fromEntries(Object.entries(outputs).reverse()), 'dist'), expected)
  outputs['dist/other.js'] = { entryPoint: 'src/main.ts' }
  assert.throws(() => startupScripts(outputs, 'dist'), /main\.ts, found 2/)
  delete outputs['dist/other.js']
  delete outputs['dist/app-DDD.js']
  assert.throws(() => startupScripts(outputs, 'dist'), /main\.ts, found 0/)
})

async function scratch(t) {
  await mkdir('.cache', { recursive: true })
  const cwd = await mkdtemp('.cache/check-build-')
  t.after(() => rm(cwd, { recursive: true, force: true }))
  return cwd
}

test('a repeat type check finds errors when an imported type changes or disappears', async t => {
  const cwd = await scratch(t)
  const { scripts } = JSON.parse(await readFile('package.json', 'utf8'))
  assert.equal(scripts['check:sdk'], 'node build/sdk-check.mjs')
  const tsc = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin/tsc')
  const check = (name, invalid = false) => {
    // Both checks must run the SDK audit first. Only the compiler step
    // runs in this two-file fixture, which has no SDK packages.
    const [audit, compile, ...extra] = scripts[name].split(' && ')
    assert.equal(audit, 'npm run check:sdk')
    assert.deepEqual(extra, [])
    const [program, ...args] = compile.split(' ')
    assert.equal(program, 'tsc')
    const result = spawnSync(process.execPath, [tsc, ...args], { cwd, encoding: 'utf8', timeout: 30000 })
    const log = result.stdout + result.stderr
    // TypeScript reports 1 or 2 on diagnostics depending on whether
    // the compilation also produced build information.
    if (invalid) assert.ok(result.status === 1 || result.status === 2, log)
    else assert.equal(result.status, 0, log)
    return log
  }
  const compilerOptions = { strict: true, types: [], lib: ['ES2020'], skipLibCheck: true, module: 'ESNext', moduleResolution: 'Bundler' }
  await writeFile(cwd + '/tsconfig.json', JSON.stringify({ compilerOptions, include: ['*.ts'] }))
  const dependency = cwd + '/source.ts'
  await writeFile(dependency, 'export const level = 5\n')
  await writeFile(cwd + '/listener.ts', "import { level } from './source'\nexport const fader: number = level\n")
  check('check')
  assert.ok((await readFile(cwd + '/.cache/typecheck.tsbuildinfo')).length)
  check('check')
  await writeFile(dependency, 'export const level = "loud"\n')
  const broken = check('check', true)
  assert.match(broken, /listener\.ts.*TS2322/)
  assert.equal(check('check:clean', true), broken)
  assert.equal(check('check', true), broken)
  await writeFile(dependency, 'export const level = 7\n')
  check('check')
  await rm(dependency)
  const missing = check('check', true)
  assert.match(missing, /listener\.ts.*TS2307/)
  assert.equal(check('check:clean', true), missing)
})

test('the two production bundles reuse CSS and a new build observes edits', async t => {
  const cwd = await scratch(t)
  const file = cwd + '/sample.css'
  const css = color => 'a { color: ' + color + '; cursor: pointer; }'
  const bundle = async plugin => {
    const result = await build({
      entryPoints: [file], bundle: true, minify: true, write: false, format: 'esm',
      external: ['lit'], plugins: [plugin], logLevel: 'silent',
    })
    return result.outputFiles[0].text
  }
  await writeFile(file, css('red'))
  const original = await bundle(litStyles)
  const pair = stylesForEditions()
  const [web, offline] = await Promise.all([bundle(pair), bundle(pair)])
  assert.equal(web, original)
  assert.equal(offline, original)
  await writeFile(file, css('blue'))
  const changed = await bundle(litStyles)
  assert.notEqual(changed, original)
  assert.equal(await bundle(stylesForEditions()), changed)
})

test('standalone textures keep their bytes outside the program in stable order', async () => {
  const materials = offlineMaterials()
  const options = {
    stdin: {
      resolveDir: process.cwd(),
      contents: `import color from './src/materials/diff.webp'
        import cliff from './src/materials/shore/weathering.webp'
        import small from './src/materials/compact/compact-diff.webp'
        import start from './src/materials/start.webp'
        console.log(color, cliff, small, start)`,
    },
    bundle: true, write: false, plugins: [materials.plugin], loader: { '.webp': 'dataurl' },
  }
  const code = (await build(options)).outputFiles[0].text
  const archive = materials.archive()
  const tags = [...archive.matchAll(/id="offline-material\/([^"]+)">data:image\/webp;base64,([^<]+)</g)]
  assert.deepEqual(tags.map(tag => tag[1]), ['diff.webp', 'shore/weathering.webp'])
  for (const [, path, contents] of tags) {
    assert.ok(code.includes('offline-material/' + path))
    assert.ok(!code.includes(contents))
    assert.equal(contents, await readFile('src/materials/' + path, 'base64'))
  }
  for (const path of ['compact/compact-diff.webp', 'start.webp'])
    assert.ok(code.includes(await readFile('src/materials/' + path, 'base64')))
})
