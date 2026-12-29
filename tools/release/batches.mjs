// Parent process for the three independent release workloads. Never launch
// another recorded job from here. The parent receipt covers every child.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, lstat, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cpuLanes, workerThreads } from '../../tests/cores.mjs'

const read = async path => JSON.parse(await readFile(path, 'utf8'))
const digest = async path => createHash('sha256').update(await readFile(path)).digest('hex')
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()

export async function historyFiles(dir, head, manifestDigest) {
  const file = join(dir, 'coverage.json')
  const plan = await read(file)
  assert.equal(await digest(file), manifestDigest)
  assert.equal(plan.commit, head)
  assert.ok(Number.isSafeInteger(plan.tests) && plan.tests > 0)
  const names = Object.keys(plan.files).sort()
  assert.ok(names.length && names.length <= plan.tests, 'Empty or invalid history plan')
  assert.deepEqual((await readdir(dir)).filter(f => f.endsWith('.test.mjs')).sort(), names)
  for (const name of names) {
    assert.match(name, /^[0-9]+-[a-zA-Z0-9-]+\.test\.mjs$/)
    const path = join(dir, name)
    assert.ok((await lstat(path)).isFile())
    assert.equal(await digest(path), plan.files[name], name)
  }
  return { paths: names.map(name => join(dir, name)), tests: plan.tests }
}

export function validateWalk(fields, rows) {
  const keys = Object.keys(fields.entries)
  assert.ok(keys.length)
  assert.deepEqual(rows.map(row => row.key), keys, 'Incomplete or reordered Explorer walk')
  const added = new Set(fields.diff)
  assert.equal(added.size, fields.diff.length)
  let direct = 0
  for (const row of rows) {
    assert.equal(row.same, true, row.key)
    if (row.key === row.found) direct++
    if (!added.delete(row.key)) continue
    assert.ok(row.around && row.explorer && !row.covered && (row.focused || row.inert) &&
      (row.key === row.found || row.hint), row.key)
  }
  assert.equal(added.size, 0)
  return { count: keys.length, direct }
}

export async function batch(tasks, limit, run) {
  assert.ok(Number.isSafeInteger(limit) && limit > 0 && tasks.length > 0)
  assert.equal(new Set(tasks.map(t => t.name)).size, tasks.length)
  let next = 0
  const results = new Array(tasks.length)
  const errors = []
  async function worker() {
    while (next < tasks.length && !errors.length) {
      const index = next++
      try {
        results[index] = await run(tasks[index])
      } catch (error) {
        errors.push(error)
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker))
  if (errors.length) throw new AggregateError(errors, 'Release batch failed')
  return results
}

async function runChild(task, directory, cpus, workers) {
  const { name, args, settings } = task
  const env = { ...process.env, ...settings, CASCADE_BROWSER_WORKERS: '1' }
  const share = String(Math.max(1, Math.floor(cpus / workers)))
  env.CASCADE_TEST_WORKERS = env.CASCADE_BROWSER_CPUS = share
  workerThreads(cpus, workers, env)
  const started = new Date().toISOString()
  console.log('Lane', name, started)
  const output = []
  const child = spawn(process.execPath, args, { env, stdio: ['ignore', 'pipe', 'pipe'] })
  for (const stream of [child.stdout, child.stderr]) stream.on('data', bytes => output.push(bytes))
  const code = await new Promise((resolve, reject) => {
    child.once('error', reject)
    child.once('close', (code, signal) => resolve(code ?? signal))
  })
  const ended = new Date().toISOString()
  const log = join(directory, name + '.log')
  await writeFile(log, Buffer.concat(output), { flag: 'wx' })
  if (code !== 0) {
    process.stderr.write(Buffer.concat(output))
    throw Error(name + ' failed with ' + code)
  }
  return { name, started, ended, code, args, settings, logHash: await digest(log) }
}

export async function runBatch([mode, directory, input, pin, ...extra]) {
  assert.ok(['destinations', 'history', 'rack'].includes(mode) && directory && !extra.length,
    'Use destinations OUT FIELDS, history OUT DIRECTORY MANIFEST_SHA256 or rack OUT')
  const head = git('rev-parse', 'HEAD')
  const tree = git('rev-parse', 'HEAD^{tree}')
  assert.equal(git('status', '--porcelain'), '')
  const cpus = cpuLanes()
  const width = Math.min(2, cpus)
  let tasks, fields, history, inputHash
  if (mode === 'destinations') {
    assert.ok(input && !pin)
    inputHash = await digest(input)
    fields = await read(input)
    assert.equal(fields.head, head)
    for (const key of ['missing', 'excluded', 'unlisted']) assert.deepEqual(fields[key], [])
    tasks = ['all', 'phone'].map(name => ({
      name, args: ['tests/setting-jumps.mjs', '--all', '--report', join(directory, name + '.json'),
        ...(name === 'phone' ? ['--phone'] : [])],
    }))
  } else if (mode === 'history') {
    assert.match(pin, /^[0-9a-f]{64}$/)
    inputHash = pin
    history = await historyFiles(resolve(input), head, pin)
    const limit = Math.min(6, cpus, history.paths.length)
    tasks = [{ name: 'old-saves', args: ['--test', '--test-concurrency=' + limit, '--test-reporter=spec', ...history.paths] }]
  } else {
    assert.ok(!input)
    const defaults = { STEPS: '0', ALL: '0', VINTAGE: '0', EFFECTS: '', FRAMES: '8192', RATES: '48000' }
    tasks = Object.entries({
      rack: { ALL: '1', RATES: '8000,44100,48000,96000,192000' },
      transients: { STEPS: '1' },
      vintage: { VINTAGE: '1', ALL: '1' },
    }).map(([name, settings]) => ({ name, settings: { ...defaults, ...settings }, args: ['tests/audio-rack-stress.mjs'] }))
  }
  // Output directories must be new. Failed attempts keep diagnostics but no completion record.
  await mkdir(directory)
  const workers = mode === 'history' ? 1 : width
  const children = await batch(tasks, workers, task => runChild(task, directory, cpus,
    history ? Math.min(6, cpus, history.paths.length) : workers))
  if (history) await historyFiles(resolve(input), head, pin)
  if (fields) assert.equal(await digest(input), inputHash)
  for (const result of children) {
    const log = await readFile(join(directory, result.name + '.log'), 'utf8')
    if (history) {
      for (const key of ['tests', 'pass', 'fail', 'skipped', 'cancelled', 'todo']) {
        const counts = log.split('\n').filter(line => line.startsWith('ℹ ' + key + ' '))
        assert.deepEqual(counts, ['ℹ ' + key + ' ' + (['tests', 'pass'].includes(key) ? history.tests : 0)])
      }
    }
    if (fields) {
      const report = join(directory, result.name + '.json')
      const { count, direct } = validateWalk(fields, await read(report))
      assert.ok(log.includes(count + " jumps: " + direct + " on the setting's own control, " + (count - direct) + " on the choice that brings it back"))
      result.reportHash = await digest(report)
      result.count = count
    }
    if (mode === 'rack') {
      const rates = log.split('\n').filter(line => line.startsWith('RACK ')).map(line => JSON.parse(line.slice(5)).rate)
      assert.deepEqual(rates, result.settings.RATES.split(',').map(Number))
    }
    console.log('Starting', result.name, 'at', result.started)
    process.stdout.write(log)
    console.log('Finished', result.name, 'status', result.code, 'at', result.ended)
    console.log('Child exit', result.name, result.code)
  }
  assert.equal(git('rev-parse', 'HEAD'), head)
  assert.equal(git('status', '--porcelain'), '')
  const receipt = { mode, head, tree, cpus, workers, inputHash, children }
  await writeFile(join(directory, 'complete.json'), JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await runBatch(process.argv.slice(2))
