import { constants, setPriority, availableParallelism } from 'node:os'
import { execFileSync } from 'node:child_process'

// Opt in on a shared workstation. Only this test and its own child processes
// inherit the scheduling hint. A developer browsing the app stays unaffected.
setPriority(0, constants.priority.PRIORITY_LOW)
if (process.platform === 'linux') {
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
  const count = process.argv.includes('--two-cores')
    ? Math.min(2, cores.length)
    : Math.min(6, Math.max(1, Math.floor(cores.length / 5)))
  execFileSync('taskset', ['-pc', cores.slice(-count).join(','), task])
}
console.log('Background test budget', availableParallelism(), 'available logical CPUs')
