import { availableParallelism, constants, getPriority, setPriority } from 'node:os'
import { limitCores } from './cores.mjs'

// Opt in on a shared workstation. Only this test and its own child processes
// inherit the scheduling hint. A developer browsing the app stays unaffected.
// A lower priority still would leave the test waiting behind every other job.
setPriority(0, Math.max(getPriority(), constants.priority.PRIORITY_BELOW_NORMAL))
limitCores(count => process.argv.includes('--two-cores') ? 2 : Math.min(8, Math.ceil(count / 2)))
console.log('Background test budget', availableParallelism(), 'available logical CPUs')
