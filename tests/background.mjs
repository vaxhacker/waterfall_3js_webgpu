import { availableParallelism, constants, getPriority, setPriority } from 'node:os'
import { limitTestCores } from './cores.mjs'

// Only the browser test runner accepts a separate affinity budget. Picture
// exports and standalone checks still use the standard worker cap.
const browserCpus = process.argv.includes('--test') ? process.env.CASCADE_BROWSER_CPUS : undefined
const background = process.argv.includes('--background')
if (background) setPriority(0, Math.max(getPriority(), constants.priority.PRIORITY_BELOW_NORMAL))
const maximum = process.argv.includes('--two-cores') ? 2 : Math.ceil(availableParallelism() / 2)
export const cpuBudget = limitTestCores(background ? maximum : undefined, browserCpus)
if (background) console.log('Background test budget', cpuBudget, 'available logical CPUs')
else if (process.argv.includes('--test')) console.log('Browser test budget', cpuBudget, 'available logical CPUs')
