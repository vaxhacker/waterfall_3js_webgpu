import { execFileSync } from 'node:child_process'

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
