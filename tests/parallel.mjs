// The first import of every npm test entry. An entry started by itself hands
// its files to several Node processes and prints one TAP report for them all.
// Otherwise this module does nothing, and the imports after it run here in
// turn: with a flag such as --test-name-pattern, under `node --test`, in the
// processes just mentioned, and when a GPU or a browser takes part.
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { relative, sep } from 'node:path'
import { followTap, readTap, workerReport } from './tap-output.mjs'
import { fileURLToPath } from 'node:url'
import { limitTestCores, requireTestSlot } from './cores.mjs'
import { cpuPlan, gpuLanes, nativePlan, runJobs, testPlan } from './test-plan.mjs'

requireTestSlot()

const totals = { tests: 0, suites: 0, pass: 0, fail: 0, cancelled: 0, skipped: 0, todo: 0 }
const running = new Set()
let results = 0, interrupted = false

// A signal sent to the scheduler alone is not forwarded by Node. Keep
// the reservation until every running child has closed, in either mode.
function terminateWorkers(signal) {
  for (const child of running) {
    if (child.exitCode === null && child.signalCode === null) child.kill(signal)
  }
}

function stop(code) {
  if (interrupted) return
  interrupted = true
  process.exitCode = code
  terminateWorkers('SIGTERM')
  // A worker may be stuck in native code or handle SIGTERM itself.
  // Bound the grace period and target only our own unclosed children.
  setTimeout(() => terminateWorkers('SIGKILL'), 3000).unref()
}

function supervise() {
  const parent = process.ppid
  setInterval(() => process.ppid === parent || stop(1), 500).unref()
  process.on('SIGTERM', () => stop(143))
  process.on('SIGINT', () => stop(130))
  process.on('exit', () => terminateWorkers('SIGTERM'))
}

const failures = () => totals.fail + totals.cancelled

/** Print the results of one process as part of the whole report. */
function report({ files, pattern }, output, code, signal) {
  const counts = workerReport(output, pattern, line => {
    console.log(line.replace(/^((?:not )?ok) \d+/, (_, result) => result + ' ' + ++results))
  })
  if (counts) for (const [name, count] of Object.entries(counts)) totals[name] += count
  const problem =
    code !== 0 && !(counts?.fail || counts?.cancelled) ? 'stopped with ' + (signal ?? 'exit code ' + code)
    : !counts ? 'stopped before reporting complete test totals'
    : undefined
  if (!problem) return
  totals.tests++
  totals.fail++
  console.log(`not ok ${++results} - ${files.join(', ')} ${problem}`)
}

function entryScript(files, shared = files.length > 1) {
  const imports = files.map(file => 'import ' + JSON.stringify('./' + file)).join('\n')
  if (!shared) return imports
  const hook = new URL('./worker-ready.mjs', import.meta.url).href
  return 'import { start } from ' + JSON.stringify(hook) + '\n' + imports + '\nstart()'
}

async function runJob(job) {
  if (interrupted) return
  const child = spawn(process.execPath, [
    ...process.execArgv, '--test-reporter=tap', ...(job.pattern ? [`--test-name-pattern=${job.pattern}`] : []),
    '--input-type=module', '--eval', entryScript(job.files),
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
  if (interrupted) return
  console.log(`# Worker ${child.pid} finished in ${Math.round(performance.now() - start)} ms`)
  report(job, output, code, signal)
}

async function runEntry(entry) {
  const start = performance.now()
  const native = entry === '--gpu'
  const budget = limitTestCores()
  const processes = native ? gpuLanes() : budget
  const rest = process.argv.slice(3)
  const { together, alone } = native ? nativePlan(rest)
    : entry === '--cpu' ? await cpuPlan(rest, processes) : await testPlan(entry, processes)
  console.log('TAP version 13')
  await runJobs(together, processes, runJob)
  if (interrupted) return
  await runJobs(alone, 1, runJob)
  if (interrupted) return
  console.log(`1..${results}`)
  for (const [name, count] of Object.entries(totals)) console.log(`# ${name} ${count}`)
  console.log(`# duration_ms ${performance.now() - start}`)
  process.exitCode = failures() ? 1 : 0
}

// Native and browser environments own their devices. Preserve the
// separate serial processes even when a preceding group has failed.
async function runSerial(entries) {
  if (!entries.length) throw Error('No CPU suites specified')
  limitTestCores()
  for (const group of entries) {
    if (interrupted) return
    const script = entryScript([group], !group.endsWith('.test.mjs'))
    const child = spawn(process.execPath, [
      ...process.execArgv, '--input-type=module', '--eval', script,
    ], { stdio: 'inherit' })
    running.add(child)
    const [status] = await once(child, 'close')
    running.delete(child)
    if (!interrupted && status !== 0) process.exitCode = status ?? 1
  }
}

const self = fileURLToPath(import.meta.url)
const [, program, entry] = process.argv
const { NODE_TEST_CONTEXT, CASCADE_DAWN, CASCADE_AUDIO_BROWSER } = process.env
const inTurn = NODE_TEST_CONTEXT || CASCADE_DAWN || CASCADE_AUDIO_BROWSER || process.execArgv.some((flag) => flag.startsWith('--test'))
if (program === self) {
  if (entry) {
    supervise()
    const work = entry === '--cpu' && inTurn ? runSerial(process.argv.slice(3)) : runEntry(entry)
    work.catch(error => {
      console.error(error)
      stop(1)
    })
  }
} else if (program && !inTurn) {
  // An await here would let the entry's other imports start. Block instead,
  // and leave before they run every test again.
  const { status } = spawnSync(process.execPath, [...process.execArgv, self, relative('', program).split(sep).join('/')], { stdio: 'inherit' })
  process.exit(status ?? 1)
}
