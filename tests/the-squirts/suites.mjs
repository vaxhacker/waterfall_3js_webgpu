import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { closeSync, createReadStream, openSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cpuLanes, workerThreads } from '../cores.mjs'

// Keep the original reporting order. In a recorded build the last three
// suites accounted for 75 of 94 seconds, so give them the first free CPUs.
const suites = new Map([
  ['hardware', 9], ['jog', 1], ['blkhole', 7], ['multitap', 2],
  ['environmental', 35], ['scene-sensors', 21], ['audio-nodes', 20],
])

export function suiteLanes(env = process.env, available, memory = process.availableMemory?.()) {
  const cpus = cpuLanes(env.CASCADE_TEST_WORKERS ?? '16', available)
  if (env.CASCADE_DAWN || env.CASCADE_AUDIO_BROWSER || memory === undefined) return 1
  // Leave two GiB for the caller, then two per child. During a site build
  // GOMAXPROCS reflects the share left after reserving the SDK build.
  const budget = Number(env.GOMAXPROCS)
  const capacity = Math.floor((memory / 2 ** 30 - 2) / 2)
  return Math.max(1, Math.min(3, cpus, capacity, Number.isInteger(budget) && budget > 0 ? budget : cpus))
}

async function run(suite, log) {
  const env = { ...process.env }
  workerThreads(1, 1, env)
  const file = fileURLToPath(new URL('../' + suite + '.test.mjs', import.meta.url))
  const child = spawn(process.execPath, [file], { env, stdio: ['ignore', log, log] })
  const [code, signal] = await once(child, 'close')
  if (code !== 0) throw Error(suite + ' failed with ' + (signal ?? 'exit code ' + code))
}

export async function checkSuites(root, lanes = suiteLanes(), launch = run, output = process.stdout) {
  if (!Number.isInteger(lanes) || lanes < 1 || lanes > 3) throw Error('Expected one to three suite workers')
  const queue = [...suites.keys()]
  if (lanes > 1) queue.sort((a, b) => suites.get(b) - suites.get(a))
  const reports = new Map()
  const errors = new Map()
  // Stop scheduling on failure, but finish every running process before
  // reporting or writing failed.json. A diagnostic can be larger than RAM.
  await Promise.all(Array.from({ length: lanes }, async () => {
    while (queue.length && !errors.size) {
      const suite = queue.shift()
      try {
        const path = join(root, suite + '.tap')
        const log = openSync(path, 'wx', 0o600)
        reports.set(suite, path)
        try {
          await launch(suite, log)
        } finally {
          closeSync(log)
        }
      } catch (error) {
        errors.set(suite, error)
      }
    }
  }))
  for (const suite of suites.keys()) {
    if (!reports.has(suite)) continue
    for await (const chunk of createReadStream(reports.get(suite))) {
      if (!output.write(chunk)) await once(output, 'drain')
    }
  }
  for (const suite of suites.keys()) if (errors.has(suite)) throw errors.get(suite)
}
