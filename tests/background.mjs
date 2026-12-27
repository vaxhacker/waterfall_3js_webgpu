import { availableParallelism, constants, getPriority, setPriority } from 'node:os'
import { limitTestCores } from './cores.mjs'

// Only the browser test runner accepts a separate affinity budget. Picture
// exports and standalone checks still use the standard worker cap.
const browserCpus = process.argv.includes('--test') ? process.env.CASCADE_BROWSER_CPUS : undefined
if (process.argv.includes('--background')) {
  setPriority(0, Math.max(getPriority(), constants.priority.PRIORITY_BELOW_NORMAL))
  const maximum = process.argv.includes('--two-cores') ? 2 : Math.ceil(availableParallelism() / 2)
  limitTestCores(maximum, browserCpus)
  console.log('Background test budget', availableParallelism(), 'available logical CPUs')
} else {
  limitTestCores(undefined, browserCpus)
  if (process.argv.includes('--test')) console.log('Browser test budget', availableParallelism(), 'available logical CPUs')
}
