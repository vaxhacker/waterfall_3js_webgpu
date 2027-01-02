import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles, stylesForEditions } from '../build/styles.mjs'
import { startupScripts } from '../build/assets.mjs'
import { consumerInputs } from '../build/sdk-install.mjs'
import { buildWithExamples } from '../build/example-pages.mjs'
import { withCommandSource } from './gpu-command-bundle.mjs'

test('concurrent Music fixture requests share one successful build and can retry a failed build', async () => {
  const script = `
    import assert from 'node:assert/strict'
    import { workerModule, workerSource } from './tests/gpu-command-bundle.mjs'
    const name = 'music.mjs'
    await assert.rejects(workerModule(name, () => { throw Error('compile failed') }), /compile failed/)
    let builds = 0
    const source = 'export const state = {}'
    const compile = async () => {
      builds++
      return Buffer.from(source)
    }
    const [a, b] = await Promise.all([workerModule(name, compile), workerModule(name, compile)])
    assert.equal(builds, 1)
    assert.equal(a.state, b.state)
    assert.equal(await workerSource(name, () => assert.fail('rebuilt published fixture')), source)
  `
  await withCommandSource(undefined, env => {
    const child = spawnSync(process.execPath, ['--input-type=module', '--eval', script], {
      env, encoding: 'utf8', timeout: 20000,
    })
    assert.equal(child.status, 0, child.stderr)
  })
})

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

test('installed examples overlap the site build only with a separate CPU allocation', async () => {
  for (const cpus of [0, 1, 3]) {
    const events = []
    const site = async () => {
      events.push('start')
      await Promise.resolve()
      events.push('finish')
      return 'site'
    }
    const hosted = async budget => { events.push(budget) }
    assert.equal(await buildWithExamples(site, cpus, hosted), 'site')
    assert.deepEqual(events, cpus ? ['start', cpus, 'finish'] : ['start', 'finish', 0])
  }
})

test('a failed build waits for the other writer and never returns a package', async () => {
  for (const fail of ['site', 'examples']) {
    const finished = []
    const build = name => async () => {
      if (name === fail) throw Error(name)
      await new Promise(resolve => setImmediate(resolve))
      finished.push(name)
    }
    await assert.rejects(buildWithExamples(build('site'), 1, build('examples')), { message: fail })
    assert.deepEqual(finished, [fail === 'site' ? 'examples' : 'site'])
  }
})

async function scratch(t) {
  await mkdir('.cache', { recursive: true })
  const cwd = await mkdtemp('.cache/check-build-')
  t.after(() => rm(cwd, { recursive: true, force: true }))
  return cwd
}

test('the installed check audits the same type-only inputs and still fails on diagnostics', async t => {
  const cwd = resolve(await scratch(t))
  const folder = join(cwd, 'consumer')
  const modules = join(folder, 'node_modules')
  await mkdir(modules, { recursive: true })
  const typescript = dirname(createRequire(import.meta.url).resolve('typescript/package.json'))
  await symlink(typescript, join(modules, 'typescript'), 'junction')
  await mkdir(join(cwd, 'shared'))
  await symlink(join(cwd, 'shared'), join(modules, 'shared'), 'junction')
  const compilerOptions = { types: [], lib: ['ES5'], module: 'ESNext', moduleResolution: 'Bundler', preserveSymlinks: true }
  await writeFile(join(folder, 'tsconfig.json'), JSON.stringify({ compilerOptions, files: ['main.ts'] }))
  const source = join(cwd, 'shared', 'source.ts')
  await writeFile(source, 'export type Level = number\n')
  await writeFile(join(folder, 'main.ts'), "import type { Level } from './node_modules/shared/source'\nexport const gain: Level = 1\n")
  const checked = consumerInputs(folder, true)
  assert.ok(checked.has('main.ts'))
  assert.ok(checked.has('../shared/source.ts'))
  assert.deepEqual(consumerInputs(folder, false), checked)
  await writeFile(source, 'export type Level = string\n')
  assert.throws(() => consumerInputs(folder, true), error => /TS2322/.test(error.stdout + error.stderr))
})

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
