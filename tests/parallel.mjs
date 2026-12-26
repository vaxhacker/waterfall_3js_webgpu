// The first import of every npm test entry. An entry started by itself hands
// its files to several Node processes and prints one TAP report for them all.
// Otherwise this module does nothing, and the imports after it run here in
// turn: with a flag such as --test-name-pattern, under `node --test`, in the
// processes just mentioned, and when a GPU or a browser takes part.
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { availableParallelism } from 'node:os'
import { relative } from 'node:path'
import { readTap, tapResults } from './tap-output.mjs'
import { fileURLToPath } from 'node:url'
import { limitCores } from './cores.mjs'
import { cpuLanes, gpuLanes, nativePlan, runJobs, testPlan } from './test-plan.mjs'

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
  const child = spawn(process.execPath, [
    ...process.execArgv, '--test-reporter=tap', ...(job.pattern ? [`--test-name-pattern=${job.pattern}`] : []),
    '--input-type=module', '--eval', job.files.map((file) => `import ${JSON.stringify(`./${file}`)}`).join('\n'),
  ], { stdio: ['ignore', 'pipe', 'inherit'] })
  running.add(child)
  const [output, [code, signal]] = await Promise.all([readTap(child.stdout), once(child, 'close')])
  running.delete(child)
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
  const processes = native ? gpuLanes() : cpuLanes()
  if (!native) {
    // Give each child one bundler thread unless the caller supplied a budget.
    process.env.GOMAXPROCS ??= '1'
    if (processes < availableParallelism()) {
      // Child processes inherit the same CPUs, including Chrome and esbuild.
      // Minimal Linux containers can lack taskset or deny affinity changes.
      try {
        limitCores(() => processes)
      } catch (error) {
        console.error('# Could not limit CPU affinity. Keeping the Node worker limit.', error.message)
      }
    }
  }
  const { together, alone } = native ? nativePlan(process.argv.slice(3)) : await testPlan(entry, processes)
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
  if (entry) runEntry(entry)
} else if (program && !inTurn) {
  // An await here would let the entry's other imports start. Block instead,
  // and leave before they run every test again.
  const { status } = spawnSync(process.execPath, [...process.execArgv, self, relative('', program)], { stdio: 'inherit' })
  process.exit(status ?? 1)
}
