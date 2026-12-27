import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { availableParallelism, homedir } from 'node:os'
import { join } from 'node:path'

// The workstation owner opts in once, across its checkouts. Only the queue
// sets WATERFALL_CHECK_RUNNING. Never start another launcher from a child.
export function requireTestSlot(env = process.env) {
  if (env.WATERFALL_CHECK_RUNNING?.trim()) return
  const config = env.XDG_CONFIG_HOME || join(homedir(), '.config')
  if (env.WATERFALL_REQUIRE_QUEUE === '1' || existsSync(join(config, 'waterfallsim', 'require-test-queue')))
    throw Error('Shared workstation. Submit this command through waterfall-check release or run a focused unit test. See docs/GUIDE.md.')
}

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

// Apply the same budget before starting esbuild, Chrome or Dawn. Child
// processes inherit the mask. A smaller allocation is always respected.
export function limitTestCores(maximum = Infinity) {
  process.env.GOMAXPROCS ??= '1'
  const count = Math.min(cpuLanes(), maximum)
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
