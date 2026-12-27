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

// Keep the regular suites small even when Node sees every core of the host.
export function cpuLanes(value = process.env.CASCADE_TEST_WORKERS ?? '4', available = availableParallelism()) {
  if (!/^[1-8]$/.test(value)) throw new Error('CASCADE_TEST_WORKERS must be an integer from 1 to 8')
  return Math.min(Number(value), available)
}

// A single browser can render across more CPUs than the Node test pool.
// Always validate the worker setting, even when the browser has its own cap.
export function testCpus(browserCpus, available = availableParallelism()) {
  const workers = cpuLanes(undefined, available)
  if (browserCpus === undefined) return workers
  if (!/^(?:[1-9]|1[0-6])$/.test(browserCpus)) throw new Error('CASCADE_BROWSER_CPUS must be an integer from 1 to 16')
  return Math.min(Number(browserCpus), available)
}

// Child processes inherit the mask. Never expand the allocation we inherited.
export function limitTestCores(maximum = Infinity, browserCpus) {
  process.env.GOMAXPROCS ??= '1'
  const count = Math.min(testCpus(browserCpus), maximum)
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
