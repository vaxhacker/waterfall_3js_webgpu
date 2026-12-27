import { execFileSync } from 'node:child_process'
import { availableParallelism } from 'node:os'

/** Keeps this process, and the browsers it starts from now on, on the last
 * few of the cores it may use. Runs that choose the same cores share them. */
export function limitCores(choose) {
  if (process.platform !== 'linux') return
  const task = String(process.pid)
  const read = execFileSync('taskset', ['-pc', task], { encoding: 'utf8' })
  const cores = read
    .slice(read.lastIndexOf(':') + 1)
    .trim()
    .split(',')
    .flatMap((segment) => {
      const [start, end = start] = segment.split('-').map(Number)
      return Array.from({ length: end - start + 1 }, (_, i) => start + i)
    })
  execFileSync('taskset', ['-pc', cores.slice(-choose(cores.length)).join(','), task])
}

function requestedCpus(name, value, available) {
  if (!/^(?:[1-9]|1[0-6])$/.test(value)) throw new Error(name + ' must be an integer from 1 to 16')
  return Math.min(Number(value), available)
}

// The shell can assign a smaller set of CPUs, including a non-contiguous set.
export function cpuLanes(value = process.env.CASCADE_TEST_WORKERS ?? '16', available = availableParallelism()) {
  return requestedCpus('CASCADE_TEST_WORKERS', value, available)
}

// Browser sessions each own a renderer and potentially a graphics device.
// Keep their concurrency separate from the CPU budget available to Chrome.
export function browserLanes(value = process.env.CASCADE_BROWSER_WORKERS ?? '4', available = availableParallelism()) {
  return requestedCpus('CASCADE_BROWSER_WORKERS', value, cpuLanes(undefined, available))
}

// A single browser can render across more CPUs than the Node test pool.
// Always validate the worker setting, even when the browser has its own cap.
export function testCpus(browserCpus, available = availableParallelism()) {
  const workers = cpuLanes(undefined, available)
  return browserCpus === undefined ? workers : requestedCpus('CASCADE_BROWSER_CPUS', browserCpus, available)
}

// Child processes inherit the mask. Never expand the allocation we inherited.
export function limitTestCores(maximum = Infinity, browserCpus) {
  const count = Math.min(testCpus(browserCpus), maximum)
  process.env.GOMAXPROCS ??= String(count)
  if (count < availableParallelism()) {
    // Some Linux containers lack taskset or deny affinity changes.
    try {
      limitCores(() => count)
    } catch (error) {
      console.error('# Could not limit CPU affinity. Keeping the worker limit.', error.message)
    }
  }
  return count
}

// esbuild, Rayon and software GPU threads share each process's part of the
// budget. Keep a smaller explicit limit when starting several workers.
export function workerThreads(cpus, workers, env = process.env) {
  const share = Math.max(1, Math.floor(cpus / workers))
  for (const key of ['GOMAXPROCS', 'RAYON_NUM_THREADS', 'LP_NUM_THREADS']) {
    if (env[key] === undefined || Number(env[key]) > share) env[key] = String(share)
  }
}
