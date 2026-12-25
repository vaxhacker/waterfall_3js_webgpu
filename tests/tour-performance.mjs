import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

// Measure CPU submission separately from SwiftShader's software raster time.
// Use the production renderer, player, scenes, clock and worker. Compress each
// hold and transition in the test so even a software adapter can cover two laps.
export async function tourPerformanceTest() {
  const prewarm = process.argv.includes('--prewarm')
  await mkdir('.cache', { recursive: true })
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
    const page = await browser.newPage({ viewport: { width: 1152, height: 648 } })
    page.setDefaultTimeout(240000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 180))
      if (msg.text().startsWith('Transition ')) console.log(msg.text())
    })
    await page.goto(new URL('../dist/offline.html', import.meta.url).href)
    const app = page.locator('cascade-lab')
    await app.evaluate((root) => {
      const screen = root.shadowRoot.querySelector('canvas')
      screen.style.cssText = 'width:16vw;height:16vh;transform:scale(6.25);transform-origin:top left'
      root.shadowRoot.querySelector('[aria-label=Pause]').click()
    })
    const play = page.getByRole('button', { name: 'Choose a tour', exact: true })
    await page.waitForFunction(
      () => document.querySelector('cascade-lab')?.lab.ready || document.querySelector('cascade-lab')?.error,
    )
    assert.deepEqual(errors, [])
    const option = page.getByRole('option', {name:'In One Breath',exact:true})
    if (prewarm) {
      await play.click()
      await option.hover()
      await page.locator('tour-preview canvas[data-time]').waitFor()
    }
    await app.evaluate((root) => {
      const stage = root.lab.stage
      const original = root.lab.beforeRender
      const render = stage.draw.bind(stage)
      const proto = Object.getPrototypeOf(stage.renderer)
      const partner = proto.partner
      const round = (v) => Math.round(v * 100) / 100
      window.samples = []
      let sample
      proto.partner = function (...args) {
        const start = performance.now()
        const result = partner.apply(this, args)
        if (sample) sample.partner = round(performance.now() - start)
        return result
      }
      root.lab.beforeRender = (dt) => {
        if (!root.tour || !window.lap) return original(dt)
        const t = performance.now()
        const tour = root.tour
        const position = tour.position
        const first = !stage.blending
        sample = { lap: window.lap, position, now: round(t) }
        original(0.2)
        sample.advance = round(performance.now() - t)
        sample.phase = stage.blending
          ? first
            ? 'start'
            : 'blend'
          : tour.position !== position
            ? 'end'
            : 'hold'
      }
      stage.draw = (...args) => {
        const start = performance.now()
        render(...args)
        if (sample) {
          sample.draw = round(performance.now() - start)
          window.samples.push(sample)
          if (sample.phase === 'end') {
            console.log('Transition completed', sample.lap, sample.position)
            if (sample.position === 5) window.lap = 0
          }
          if (sample.phase === 'start') console.log('Transition ' + JSON.stringify(sample))
          sample = null
        }
      }
    })
    for (let lap = 1; lap <= 2; lap++) {
      if (lap !== 1 || !prewarm) await play.click()
      await option.click()
      await app.evaluate((root,lap) => {
        window.lap = lap
        for(const cue of root.tour.tour.cues) {
          cue.hold = 0.6
          cue.out = cue.in = 0.3
        }
        root.tour.seek(0)
        root.tours.startFromLibrary({detail:root.tour.tour})
      },lap)
      // End on the first wrapped frame, even if the controller advances again
      // before the runner has a chance to read the results.
      await page.waitForFunction(lap => window.samples.some(frame =>
        frame.lap === lap && frame.position === 5 && frame.phase === 'end'), lap, {timeout: 540000})
      // Paused, so that the next lap also starts with a cut.
      await app.evaluate(root=>{window.lap=0;root.tours.stop();root.lab.sim.paused=true})
      const results = await page.evaluate(() => window.samples)
      await writeFile(
        prewarm ? '.cache/tour-prewarm.json' : '.cache/tour-profile.json',
        JSON.stringify(results),
      )
      const frames = results.filter((s) => s.lap === lap)
      const first = frames.filter((s) => s.phase === 'start')
      const maximum = Math.max(...frames.map((s) => s.advance + s.draw))
      console.log('Tour lap', lap, 'draws', frames.length, 'peak CPU ms', maximum.toFixed(2))
      console.log(
        prewarm && lap === 1 ? 'Prepared opening' : 'Direct opening',
        'CPU ms',
        (frames[0].advance + frames[0].draw).toFixed(2),
      )
      assert.deepEqual(
        first.map((s) => s.position),
        [0, 1, 2, 3, 4, 5],
      )
      assert.deepEqual(errors, [])
    }
  } finally {
    await browser.close()
  }
}
