import { cpuBudget } from './background.mjs'
import { launchChrome } from './launch-chrome.mjs'
import { browserLanes, workerThreads } from './cores.mjs'

/** Splits a list of checks into groups that can be parts of their own. */
export const inGroups = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) =>
  list.slice(i * size, (i + 1) * size))

/** Runs the parts of a suite, each in its own browser. None may depend on
 * another. Those that have to be `alone` go first, one after another, and the
 * rest follow side by side. Put the longest first, so that the short ones fill
 * the gaps at the end. A part ends at its first failure, but the others still
 * run. After the last one, the names of all that failed are thrown. */
export async function runParts({ alone = {}, sideBySide = {}, vulkan = [] }, launch = launchChrome) {
  const queue = Object.entries(sideBySide)
  const lanes = Math.min(queue.length, browserLanes(undefined, cpuBudget))
  const failed = []
  const report = process.env.CASCADE_BROWSER_TIMINGS === '1'
  const origin = performance.now()
  const timings = []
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
  const run = async ([name, check], sessions = 1, isolated = true) => {
    const gpu = vulkan.includes(check)
    const start = performance.now()
    const env = { ...process.env }
    workerThreads(cpuBudget, sessions, env)
    let browser
    let passed = false
    try {
      browser = await launch({ channel: 'chrome', headless: true, env, ...(gpu && hardware) })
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
      passed = true
    } catch (error) {
      fail(name, error)
    } finally {
      if (browser) await browser.close().catch(error => {
        passed = false
        fail(name, error)
      })
      const end = performance.now()
      if (report) timings.push({ name, isolated, startMs: start - origin, endMs: end - origin, passed })
      if (passed) console.log(`Passed “${name}” in ${Math.round((end - start) / 1000)} s`)
    }
  }
  for (const part of Object.entries(alone)) await run(part)
  await Promise.all(Array.from({ length: lanes }, async () => {
    while (queue.length) await run(queue.shift(), lanes, false)
  }))
  process.off('unhandledRejection', leftBehind)
  if (report) console.log('Browser timings', JSON.stringify({
    requested: Number(process.env.CASCADE_BROWSER_WORKERS ?? 4), workers: lanes, cpuBudget, timings, failed,
  }))
  if (failed.length) throw new Error(`Failed: ${failed.join(', ')}`)
}
