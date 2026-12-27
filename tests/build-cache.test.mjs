import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles, stylesForEditions } from '../build/styles.mjs'

async function scratch(t) {
  await mkdir('.cache', { recursive: true })
  const cwd = await mkdtemp('.cache/check-build-')
  t.after(() => rm(cwd, { recursive: true, force: true }))
  return cwd
}

test('a repeat type check finds errors when an imported type changes or disappears', async t => {
  const cwd = await scratch(t)
  const { scripts } = JSON.parse(await readFile('package.json', 'utf8'))
  const tsc = fileURLToPath(new URL('bin/tsc', import.meta.resolve('typescript/package.json')))
  const check = (name, status) => {
    const [program, ...args] = scripts[name].split(' ')
    assert.equal(program, 'tsc')
    const result = spawnSync(process.execPath, [tsc, ...args], { cwd, encoding: 'utf8', timeout: 30000 })
    const log = result.stdout + result.stderr
    assert.equal(result.status, status, log)
    return log
  }
  const compilerOptions = { strict: true, types: [], lib: ['ES2020'], skipLibCheck: true, module: 'ESNext', moduleResolution: 'Bundler' }
  await writeFile(cwd + '/tsconfig.json', JSON.stringify({ compilerOptions, include: ['*.ts'] }))
  const dependency = cwd + '/source.ts'
  await writeFile(dependency, 'export const level = 5\n')
  await writeFile(cwd + '/listener.ts', "import { level } from './source'\nexport const fader: number = level\n")
  check('check', 0)
  assert.ok((await readFile(cwd + '/.cache/typecheck.tsbuildinfo')).length)
  check('check', 0)
  await writeFile(dependency, 'export const level = "loud"\n')
  const broken = check('check', 1)
  assert.match(broken, /listener\.ts.*TS2322/)
  assert.equal(check('check:clean', 1), broken)
  assert.equal(check('check', 1), broken)
  await writeFile(dependency, 'export const level = 7\n')
  check('check', 0)
  await rm(dependency)
  assert.match(check('check', 1), /listener\.ts.*TS2307/)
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
