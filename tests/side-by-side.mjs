import { availableParallelism } from 'node:os'
import { chromium } from 'playwright-core'
import { limitCores } from './cores.mjs'

// A check keeps about one core busy. More browsers than cores would only
// slow each other down until the checks run into their time limits.
const most = 8

/** Splits a list of checks into groups that can be parts of their own. */
export const inGroups = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) =>
  list.slice(i * size, (i + 1) * size))

/** Runs parts of a suite that don't depend on each other side by side. Each
 * browser takes the next part once it is done, so put the longest parts
 * first. The first failure says which part it is in and ends the run. */
export async function runSideBySide(parts) {
  limitCores(() => most)
  const queue = Object.entries(parts)
  let failed = false
  const lanes = Math.min(most, availableParallelism(), queue.length)
  const browsers = await Promise.all(Array.from({ length: lanes }, () =>
    chromium.launch({ channel: 'chrome', headless: true })))
  try {
    await Promise.all(browsers.map(async browser => {
      while (queue.length) {
        const [name, run] = queue.shift()
        const start = performance.now()
        try {
          await run(browser)
        } catch (error) {
          // Closing the other browsers fails their checks too. Only the first
          // failure says what went wrong.
          if (!failed) console.error(`Failed in “${name}”:`, error)
          failed = true
          queue.length = 0
          throw error
        }
        console.log(`Passed “${name}” in ${Math.round((performance.now() - start) / 1000)} s`)
      }
    }))
  } finally {
    await Promise.all(browsers.map(browser => browser.close()))
  }
}
