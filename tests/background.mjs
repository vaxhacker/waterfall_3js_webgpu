import { availableParallelism, constants, getPriority, setPriority } from 'node:os'
import { limitTestCores, requireTestSlot } from './cores.mjs'

requireTestSlot()

// All test browsers share a CPU budget. Only --background also changes
// scheduling priority. Development and production builds skip this module.
if (process.argv.includes('--background')) {
  setPriority(0, Math.max(getPriority(), constants.priority.PRIORITY_BELOW_NORMAL))
  limitTestCores(process.argv.includes('--two-cores') ? 2 : Math.ceil(availableParallelism() / 2))
  console.log('Background test budget', availableParallelism(), 'available logical CPUs')
} else {
  limitTestCores()
}
