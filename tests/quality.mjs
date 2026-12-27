import { strict as assert } from 'node:assert'
import { mkdir } from 'node:fs/promises'
import { launchChrome } from './launch-chrome.mjs'
import { inspectPan, panTitles } from './pan-study.mjs'

// Fixed camera, clock, pixel count and material readiness for matched comparisons.
// Use the actual application bundle and browser compositor for every plate.
export async function qualityTest() {
  const baseline = process.argv.includes('--baseline')
  const gallery = process.argv.includes('--gallery')
  const pan = process.argv.includes('--pan')
  const timed = process.argv.includes('--timed')
  const dir = pan
    ? '.cache/' +
      (baseline ? 'before' : 'after') +
      '-pan-' +
      (gallery ? 512 : process.argv.includes('--small') ? 768 : 1280)
    : gallery
      ? '.cache/gallery-review'
      : '.cache/' + (baseline ? 'before' : 'after') + '-quality'
  await mkdir(dir, { recursive: true })
  const browser = await launchChrome({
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
    const viewport = gallery
      ? { width: 512, height: 288 }
      : process.argv.includes('--small')
        ? { width: 768, height: 432 }
        : { width: 1280, height: 720 }
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
    page.setDefaultTimeout(300000)
    if (timed) await page.addInitScript(() => {
      const proto = GPUDevice.prototype
      for (const name of ['createRenderPipeline', 'createRenderPipelineAsync']) {
        const compile = proto[name]
        proto[name] = function (descriptor) {
          window.compiled?.[name].push(descriptor.label || descriptor.vertex.entryPoint)
          return compile.call(this, descriptor)
        }
      }
    })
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
    await app.evaluate((el) => {
      if (el.error || !el.lab.ready) throw Error(el.error || 'The simulation did not reach the first frame')
      // Auto fit can select Low on a software adapter. This benchmark
      // requests a specific detail level in an isolated browser context.
      el.lab.setLimits?.({
        edge: 0,
        fps: 0,
        target: 0,
        renderScale: 100,
        quality: 'Ultra',
        sharpness: 40,
        hdr: false,
        trace: true,
        ao: true,
        shadows: true,
      })
    })
    const indices =
      process.argv
        .find((s) => s.startsWith('--scenes='))
        ?.split('=')[1]
        .split(',')
        .map(Number) ??
      (pan
        ? await panIndices()
        : gallery
          ? await galleryIndices()
          : timed ? [0] : [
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
            ])
    for (const index of indices) {
      assert.ok(Number.isSafeInteger(index) && index >= 0)
      if (timed) await page.evaluate(() => {
        window.compiled = { createRenderPipeline: [], createRenderPipelineAsync: [] }
      })
      await app.evaluate(
        (el, { index, viewport, pan }) => {
          const button = el.shadowRoot.querySelector('.show-ui')
          if (button) button.style.display = 'none'
          el.load(index)
          const { lab } = el
          lab.settings = { ...lab.settings, quality: 'High', size: 'Auto', hdr: false }
          if (pan) lab.settings = { ...lab.settings, grain: 0 }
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
        { index, viewport, pan },
      )
      await page.waitForFunction(() => {
        const { lab, error } = document.querySelector('cascade-lab')
        return error || !lab.dirty
      })
      await app.evaluate(async (el, index) => {
        if (el.error || el.lab.index !== index) throw Error(el.error || 'Failed to load scene ' + index)
        if (el.lab.budget && el.lab.budget.render(el.lab.settings).quality !== 'High')
          throw Error('The selected quality was capped')
        await el.lab.device.queue.onSubmittedWorkDone()
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      }, index)
      assert.deepEqual(errors, [])
      if (pan) {
        await inspectPan(page, app, dir, index, viewport)
        assert.deepEqual(errors, [])
        continue
      }
      const png = await page.screenshot({ path: `${dir}/${index}.png` })
      const span = await page.evaluate(async (data) => {
        const r = await fetch('data:image/png;base64,' + data)
        const image = await createImageBitmap(await r.blob())
        const canvas = new OffscreenCanvas(96, 54)
        const ctx = canvas.getContext('2d')
        ctx.drawImage(image, 0, 0, 96, 54)
        image.close()
        const rgba = ctx.getImageData(0, 0, 96, 54).data
        let low = 765,
          high = 0
        for (let i = 0; i < rgba.length; i += 4) {
          const value = rgba[i] + rgba[i + 1] + rgba[i + 2]
          low = Math.min(low, value)
          high = Math.max(high, value)
        }
        return high - low
      }, png.toString('base64'))
      assert.ok(span > 3, 'Empty output for scene ' + index)
      console.log('Captured', index, 'range', span)
      if (timed) {
        console.log('Complete', index, JSON.stringify(await timeStage(app, viewport)))
        assert.deepEqual(errors, [])
      }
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

// Exercise a loaded production scene at a fixed timestep. Stop the normal
// frame clock during the sample. The offscreen texture has the same format
// and size as the real display. Queue completion excludes presentation.
async function timeStage(app, viewport) {
  return app.evaluate(async ({ lab }, { width, height }) => {
    const { device, camera, stage, sim } = lab
    const target = device.createTexture({
      format: lab.format, size: [width, height], usage: GPUTextureUsage.RENDER_ATTACHMENT,
    })
    lab.photoOpen = true
    const submit = [], complete = []
    const round = (ms) => Math.round(100 * ms) / 100
    try {
      await device.queue.onSubmittedWorkDone()
      for (let sample = -2; sample < 9; sample++) {
        for (let step = 0; step < 2; step++) {
          sim.tick(lab.live)
          sim.signalTime += 1 / 120
        }
        const s = lab.live
        camera.yaw += 0.025
        camera.update(width / height, s.fov, 0, s, sim.terrain)
        const start = performance.now()
        stage.draw(target, s, 2, 1 / 60, 0)
        const encoded = performance.now() - start
        await device.queue.onSubmittedWorkDone()
        if (sample >= 0) {
          submit.push(round(encoded))
          complete.push(round(performance.now() - start))
        }
      }
      return { submit, complete, total: round(complete.reduce((a, b) => a + b, 0)), ...window.compiled }
    } finally {
      target.destroy()
      lab.photoOpen = false
    }
  }, viewport)
}

async function panIndices() {
  const { m } = await import('./gpu-commands.mjs')
  return panTitles.map((title) => m.presets.findIndex((p) => p.name === title))
}

async function galleryIndices() {
  const { m } = await import('./gpu-commands.mjs')
  return m.presets.map((_, index) => index)
}
