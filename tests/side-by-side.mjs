import { availableParallelism } from 'node:os'
import { chromium } from 'playwright-core'
import { limitCores } from './cores.mjs'

// A check keeps about one core busy. More browsers than cores would only
// slow each other down until the checks run into their time limits.
const most = 8

/** Splits a list of checks into groups that can be parts of their own. */
export const inGroups = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) =>
  list.slice(i * size, (i + 1) * size))

/** Runs the parts of a suite, each in its own browser. None may depend on
 * another. Those that have to be `alone` go first, one after another, and the
 * rest follow side by side. Put the longest first, so that the short ones fill
 * the gaps at the end. A part ends at its first failure, but the others still
 * run. After the last one, the names of all that failed are thrown. */
export async function runParts({ alone = {}, sideBySide = {}, vulkan = [] }) {
  limitCores(() => most)
  const failed = []
  const fail = (name, error) => {
    console.error(`Failed in “${name}”:`, error)
    failed.push(name)
  }
  // A failed check can leave a promise behind that fails with its browser.
  // That would end the process, and the other parts with it.
  const leftBehind = (error) => fail('a promise that nothing waits for', error)
  process.on('unhandledRejection', leftBehind)
  // The default Chrome configuration still covers software rendering. On
  // Linux the interface suite can opt into hardware for WebGL-heavy checks.
  const hardware = {
    ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
    args: ['--enable-gpu', '--use-angle=vulkan', '--use-vulkan=native', '--enable-features=Vulkan',
      '--disable-vulkan-surface', '--disable-software-rasterizer', '--disable-dev-shm-usage'],
  }
  const run = async ([name, check]) => {
    const gpu = vulkan.includes(check)
    const start = performance.now()
    const browser = await chromium.launch({ channel: 'chrome', headless: true, ...(gpu && hardware) })
    try {
      if (gpu) {
        const probe = await browser.newPage()
        const renderer = await probe.evaluate(() => {
          const gl = document.createElement('canvas').getContext('webgl2')
          const info = gl?.getExtension('WEBGL_debug_renderer_info')
          return info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
        })
        await probe.close()
        if (!renderer || /swiftshader|llvmpipe|lavapipe/i.test(renderer))
          throw Error('No hardware WebGL2 renderer. Unset CASCADE_INTERFACE_GPU to use default Chrome.')
        console.log(name, renderer)
      }
      await check(browser)
      console.log(`Passed “${name}” in ${Math.round((performance.now() - start) / 1000)} s`)
    } catch (error) {
      fail(name, error)
    } finally {
      await browser.close()
    }
  }
  for (const part of Object.entries(alone)) await run(part)
  const queue = Object.entries(sideBySide)
  const lanes = Math.min(most, availableParallelism())
  await Promise.all(Array.from({ length: lanes }, async () => {
    while (queue.length) await run(queue.shift())
  }))
  process.off('unhandledRejection', leftBehind)
  if (failed.length) throw new Error(`Failed: ${failed.join(', ')}`)
}
