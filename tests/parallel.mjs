// The first import of every npm test entry. An entry started by itself hands
// its files to several Node processes and prints one TAP report for them all.
// Otherwise this module does nothing, and the imports after it run here in
// turn: with a flag such as --test-name-pattern, under `node --test`, in the
// processes just mentioned, and when a GPU or a browser takes part.
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { relative } from 'node:path'
import { followTap, readTap, tapResults } from './tap-output.mjs'
import { fileURLToPath } from 'node:url'
import { limitTestCores, requireTestSlot } from './cores.mjs'
import { cpuPlan, gpuLanes, nativePlan, runJobs, testPlan } from './test-plan.mjs'

requireTestSlot()

const totals = { tests: 0, suites: 0, pass: 0, fail: 0, cancelled: 0, skipped: 0, todo: 0 }
const running = new Set()
let results = 0

const failures = () => totals.fail + totals.cancelled

/** Print the results of one process as part of the whole report. */
function report({ files, pattern }, output, code, signal) {
  const before = failures()
  let shown = output
  const large = typeof output !== 'string'
  if (pattern && !large) {
    // Leave out the tests of this file that belong to another process.
    shown = output.replace(/^# Subtest: .*\nok .* # SKIP test name does not match pattern\n {2}---\n(?: {2}.*\n)*? {2}\.\.\.\n/gm, () => {
      totals.tests--
      totals.skipped--
      return ''
    })
  }
  let finished = false
  for (const line of large ? tapResults(output) : shown.split('\n')) {
    if (line.startsWith('# duration_ms')) finished = true
    if (large && pattern && /^ok .* # SKIP test name does not match pattern$/.test(line)) {
      totals.tests--
      totals.skipped--
      continue
    }
    const [, total, count] = line.match(/^# (\w+) (\d+)$/) ?? []
    if (Object.hasOwn(totals, total)) totals[total] += Number(count)
    else if (line && !/^(TAP version 13|1\.\.\d+|# duration_ms [\d.]+)$/.test(line))
      console.log(line.replace(/^((?:not )?ok) \d+/, (_, result) => `${result} ${++results}`))
  }
  const problem =
    code !== 0 && failures() === before ? `stopped with ${signal ?? 'exit code ' + code}`
    : !finished ? 'stopped before its last test'
    : undefined
  if (!problem) return
  totals.tests++
  totals.fail++
  console.log(`not ok ${++results} - ${files.join(', ')} ${problem}`)
}

async function runJob(job) {
  const imports = job.files.map((file) => `import ${JSON.stringify(`./${file}`)}`).join('\n')
  const hook = new URL('./worker-ready.mjs', import.meta.url).href
  const script = job.files.length === 1 ? imports : `import { start } from ${JSON.stringify(hook)}\n${imports}\nstart()`
  const child = spawn(process.execPath, [
    ...process.execArgv, '--test-reporter=tap', ...(job.pattern ? [`--test-name-pattern=${job.pattern}`] : []),
    '--input-type=module', '--eval', script,
  ], { stdio: ['ignore', 'pipe', 'inherit'] })
  running.add(child)
  const start = performance.now()
  const label = job.files.length > 1 ? job.files[0] + ' and ' + (job.files.length - 1) + ' more' : job.files[0]
  console.log(`# Worker ${child.pid} started ${label}`)
  const progress = followTap(child.stdout, (count, line) => {
    const seconds = Math.round((performance.now() - start) / 1000)
    console.log(`# Worker ${child.pid} · ${count} results in ${seconds}s · ${line}`)
  })
  const [output, [code, signal]] = await Promise.all([readTap(progress), once(child, 'close')])
  running.delete(child)
  console.log(`# Worker ${child.pid} finished in ${Math.round(performance.now() - start)} ms`)
  report(job, output, code, signal)
}

async function runEntry(entry) {
  const start = performance.now()
  const parent = process.ppid
  // The entry waits without handling signals. Stop when it is gone.
  setInterval(() => process.ppid === parent || process.exit(1), 500).unref()
  process.on('exit', () => {
    for (const child of running) child.kill()
  })
  const native = entry === '--gpu'
  const budget = limitTestCores()
  const processes = native ? gpuLanes() : budget
  const rest = process.argv.slice(3)
  const { together, alone } = native ? nativePlan(rest)
    : entry === '--cpu' ? await cpuPlan(rest, processes) : await testPlan(entry, processes)
  console.log('TAP version 13')
  await runJobs(together, processes, runJob)
  await runJobs(alone, 1, runJob)
  console.log(`1..${results}`)
  for (const [name, count] of Object.entries(totals)) console.log(`# ${name} ${count}`)
  console.log(`# duration_ms ${performance.now() - start}`)
  process.exitCode = failures() ? 1 : 0
}

const self = fileURLToPath(import.meta.url)
const [, program, entry] = process.argv
const { NODE_TEST_CONTEXT, CASCADE_DAWN, CASCADE_AUDIO_BROWSER } = process.env
const inTurn = NODE_TEST_CONTEXT || CASCADE_DAWN || CASCADE_AUDIO_BROWSER || process.execArgv.some((flag) => flag.startsWith('--test'))
if (program === self) {
  if (entry === '--cpu' && inTurn) {
    // Native and browser environments own their devices. Preserve the
    // separate serial processes even when a preceding group has failed.
    const entries = process.argv.slice(3)
    if (!entries.length) throw Error('No CPU suites specified')
    limitTestCores()
    for (const group of entries) {
      const { status } = spawnSync(process.execPath, [...process.execArgv, group], { stdio: 'inherit' })
      if (status !== 0) process.exitCode = status ?? 1
    }
  } else if (entry) runEntry(entry)
} else if (program && !inTurn) {
  // An await here would let the entry's other imports start. Block instead,
  // and leave before they run every test again.
  const { status } = spawnSync(process.execPath, [...process.execArgv, self, relative('', program)], { stdio: 'inherit' })
  process.exit(status ?? 1)
}
