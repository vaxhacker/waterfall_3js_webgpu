import { strict as assert } from 'node:assert'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

// Fixed camera, clock, pixel count and material readiness for matched comparisons.
// Use the actual application bundle and browser compositor for every plate.
export async function qualityTest() {
  const baseline = process.argv.includes('--baseline')
  const dir = '.cache/' + (baseline ? 'before' : 'after') + '-quality'
  await mkdir(dir, { recursive: true })
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--enable-unsafe-webgpu',
      '--use-angle=swiftshader',
      '--use-vulkan=swiftshader',
      '--enable-features=Vulkan',
    ],
  })
  try {
    const viewport = process.argv.includes('--small')
      ? { width: 768, height: 432 }
      : { width: 1280, height: 720 }
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
    page.setDefaultTimeout(300000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 220))
    })
    await page.goto(
      new URL(baseline ? '../.cache/profile-original.html' : '../dist/offline.html', import.meta.url).href,
    )
    const app = page.locator('cascade-lab')
    await app.evaluate((el) => {
      el.lab.sim.paused = true
      el.hide()
      el.shadowRoot.querySelector('.show-ui')?.remove()
    })
    await page.waitForFunction(() => {
      const el = document.querySelector('cascade-lab')
      return (el.lab.ready && performance.getEntriesByName('cascade:materials').length) || el.error
    })
    assert.deepEqual(errors, [])
    const indices = process.argv
      .find((s) => s.startsWith('--scenes='))
      ?.split('=')[1]
      .split(',')
      .map(Number) ?? [
      0,
      8,
      10,
      35,
      2,
      6,
      103,
      128,
      136,
      137,
      138,
      139,
      ...Array.from({ length: 24 }, (_, i) => 180 + i),
    ]
    for (const index of indices) {
      await app.evaluate(
        (el, { index, viewport }) => {
          const button = el.shadowRoot.querySelector('.show-ui')
          if (button) button.style.display = 'none'
          el.load(index)
          const { lab } = el
          lab.settings = { ...lab.settings, quality: 'High', size: 'Auto', hdr: false }
          lab.recordSize = viewport
          lab.sim.paused = true
          lab.sim.time = lab.sim.signalTime = lab.settings.lightning ? 0.032 : 3.17
          // Pausing freezes the water, while a Drift or Orbit camera still
          // renders every frame. Hold the shot at the actual path origin
          // so compositor latency cannot choose the instant under test.
          lab.camera.clock = 0
          lab.camera.arrival = lab.settings.settle
          lab.camera.advance = () => false
          lab.invalidate()
          window.drawTime = performance.now()
        },
        { index, viewport },
      )
      await page.waitForFunction(() => {
        const { lab, error } = document.querySelector('cascade-lab')
        return error || !lab.dirty
      })
      await app.evaluate(async (el) => {
        await el.lab.device.queue.onSubmittedWorkDone()
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      })
      assert.deepEqual(errors, [])
      await page.screenshot({ path: `${dir}/${index}.png` })
      console.log('Captured', index)
    }
    console.log(
      indices.length,
      'high detail views at',
      viewport.width,
      '×',
      viewport.height,
      'using',
      browser.version(),
    )
  } finally {
    await browser.close()
  }
}
