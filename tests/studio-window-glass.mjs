import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

// Same Lit windows as the CPU test. Drive their real WebGPU displays with
// an abrupt black/white edge so a blank or misplaced sample cannot pass.
export async function checkStudioGlass(source) {
  const browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--enable-unsafe-webgpu', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('https://windows.test/', route => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><body style="margin:0"><window-fixture></window-fixture></body>',
    }))
    await page.route('https://windows.test/audio/*', route =>
      route.fulfill({path: 'public' + new URL(route.request().url()).pathname}))
    await page.goto('https://windows.test/')
    await page.addScriptTag({ content: source })
    const app = page.locator('window-fixture')
    const glass = app.locator('studio-glass')
    const expectFeed = async (subscribers, active = true) => {
      await page.waitForFunction(([count, active]) => {
        const host = document.querySelector('window-fixture')
        return host.lab.videoMonitors.size === count &&
          host.shadowRoot.querySelector('studio-glass').hasAttribute('active') === active
      }, [subscribers, active], { timeout: 30000 })
    }
    await app.evaluate(async (el) => {
      const device = await (await navigator.gpu.requestAdapter()).requestDevice()
      const { lab, canvas } = el
      const texture = device.createTexture({
        size: [1440, 900], format: 'rgba8unorm',
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
      })
      el.errors = []
      device.addEventListener('uncapturederror', event => el.errors.push(event.error.message))
      const data = new Uint32Array(1440 * 900)
      const ctx = canvas.getContext('2d')
      canvas.width = 1440
      canvas.height = 900
      for (let row = 0; row < 900; row++) data.fill(0xffffffff, row * 1440 + 720, (row + 1) * 1440)
      device.queue.writeTexture({ texture }, data, { bytesPerRow: 1440 * 4 }, [1440, 900])
      ctx.fillStyle = '#a000ff'
      ctx.fillRect(0, 0, 1440, 900)
      lab.settings = { ...lab.settings, demo: 'Tunnel', demoBypass: false, demoMix: .7 }
      el.meterReads = 0
      const read = lab.audio.meterLevels
      lab.audio.meterLevels = (bus, stage) => {
        el.meterReads++
        return read(bus, stage)
      }
      await lab.audio.resume()
      lab.audio.update(4, 12, false, lab.live, 0)
      lab.ready = true
      const draw = (now) => {
        lab.glass?.paint(device, texture, now, false)
        for (const screen of lab.videoMonitors) screen.paint(device, texture, false)
        el.frostFrame = requestAnimationFrame(draw)
      }
      el.frostFrame = requestAnimationFrame(draw)
      el.finishGlass = async () => {
        lab.audio.close()
        cancelAnimationFrame(el.frostFrame)
        await device.queue.onSubmittedWorkDone()
        texture.destroy()
        device.destroy()
        return el.errors
      }
      await el.showStudio('mixer')
      await el.openInstrument('demo')
    })
    await expectFeed(1)
    assert.ok(await glass.evaluate(el => el.hasAttribute('layered')))
    assert.match(await glass.evaluate(el => el.style.clipPath), /^inset\(/)
    const size = () => glass.locator('canvas').evaluate(el => [el.width, el.height])
    assert.deepEqual(await size(), [137, 86])
    // Isolate the layer for the screenshot without moving its clipping boxes.
    const original = await app.evaluate(el => {
      const style = document.createElement('style')
      style.id = 'sample'
      style.textContent = ':host > :not(canvas,studio-glass) { opacity:0 !important }'
      el.shadowRoot.append(style)
      return el.shadowRoot.querySelector('canvas').width
    })
    const image = await page.screenshot()
    const pixels = await app.evaluate(async (el, url) => {
      const image = new Image()
      image.src = url
      await image.decode()
      const pen = new OffscreenCanvas(image.width, image.height).getContext('2d')
      pen.drawImage(image, 0, 0)
      el.shadowRoot.querySelector('#sample').remove()
      return [50, 440, 705, 720, 735, 1010].map(x => [...pen.getImageData(x, 450, 1, 1).data])
    }, 'data:image/png;base64,' + image.toString('base64'))
    const [outside, black, left, middle, right, white] = pixels
    assert.ok(outside[2] > 249 && outside[1] < 5 && outside[0] > 150, JSON.stringify(pixels))
    assert.ok(black[0] < 4 && white[0] > 250 && middle[0] > 99 && middle[0] < 157, JSON.stringify(pixels))
    assert.ok(left[0] > 10 && left[0] < middle[0] && right[0] > middle[0] && right[0] < 245, JSON.stringify(pixels))

    const timing = await pairedWindows(app)
    console.log('SCENE.EXE over Mixer, shared glass and FPS', timing.map(({ shared, fps }) => [shared, fps]))
    await expectFeed(1)
    const raise = (id) => app.evaluate(async (el, id) => {
      el.foreground = id
      el.requestUpdate()
      await el.updateComplete
    }, id)
    await app.evaluate(el => {
      el.lab.settings = { ...el.lab.settings, routes: { demoScale: 1 } }
    })
    await raise('mixer')
    await expectFeed(0)
    const demo = app.locator('studio-window#demo')
    assert.ok(await demo.evaluate(el => el.hasAttribute('covered')))
    // The shared camera sample covers the entire toolbar button here.
    // A routed value still advances while its window has no visible face.
    const screen = demo.locator('post-display')
    const originalScreen = await screen.elementHandle()
    const next = await screen.evaluate(async display => {
      const host = document.querySelector('window-fixture')
      const launch = host.shadowRoot.querySelector('studio-launch[kind=mixer]')
      if (launch.meter.shown) throw Error('Reading a fully covered spectrum')
      const { lab } = host
      const before = display.source.demoScale
      for (let i = 0; i < 4 && lab.live.demoScale === before; ++i) lab.sim.signalTime += .37
      if (lab.live.demoScale === before) throw Error('No change in the routed scale')
      host.requestUpdate()
      await host.updateComplete
      await new Promise(requestAnimationFrame)
      if (display.source.demoScale !== before) throw Error('Redrawing hidden controls')
      return lab.live.demoScale
    })
    await raise('demo')
    await expectFeed(1)
    assert.equal(await originalScreen.evaluate(display => display.isConnected && display.source.demoScale), next)
    await demo.evaluate(el => { el.style.left = '5px' })
    await page.waitForFunction(() =>
      document.querySelector('window-fixture').shadowRoot.querySelector('studio-glass').style.clipPath.startsWith('path('))
    await raise('mixer')
    // Even a narrow exposed portion must keep the feed alive.
    assert.equal(await app.evaluate(el => el.lab.videoMonitors.size), 1)
    await app.evaluate(el => {
      el.pipeline = el.lab.glass
      el.style.setProperty('--blur', '12px')
    })
    await page.waitForFunction(() =>
      document.querySelector('window-fixture').shadowRoot.querySelector('studio-glass').shadowRoot.querySelector('canvas').width === 240)
    assert.deepEqual(await size(), [240, 150])
    assert.ok(await app.evaluate(el => el.lab.glass === el.pipeline))
    assert.equal(await app.evaluate(el => el.shadowRoot.querySelector('canvas').width), original)
    await app.evaluate(el => { el.style.setProperty('--opacity', '.35') })
    await expectFeed(1, false)
    await page.waitForFunction(() => document.querySelector('window-fixture')
      .shadowRoot.querySelector('studio-launch[kind=mixer]').meter.shown)
    await app.evaluate(el => { el.style.setProperty('--opacity', '.76') })
    await expectFeed(1)
    await app.evaluate(el => {
      for (const win of el.shadowRoot.querySelectorAll('studio-window')) win.folded = true
    })
    await expectFeed(0, false)
    await app.evaluate(el => {
      el.apps = new Set()
      el.mixerOpen = false
      el.requestUpdate()
    })
    assert.deepEqual(await app.evaluate(el => el.finishGlass()), [])
    assert.deepEqual(errors, [])
    return { pixels, timing, subscribers: [1, 0, 1, 0] }
  } finally {
    await browser.close()
  }
}

// Hold the window geometry and all device settings constant. Alternate
// which renderer supplies the blur. A moving canvas also exercises normal
// backdrop composition. The GPU texture in the monitor is a reference card.
async function pairedWindows(app) {
  return app.evaluate(async el => {
    const { lab, canvas } = el
    const glass = el.shadowRoot.querySelector('studio-glass')
    const clock = () => new Promise(requestAnimationFrame)
    const ctx = canvas.getContext('2d')
    const passes = []
    const watch = lab.watchGlass
    for (const shared of [false, true, true, false]) {
      lab.watchGlass = shared ? watch : undefined
      el.requestUpdate()
      await el.updateComplete
      await glass.updateComplete
      const start = performance.now()
      while (glass.hasAttribute('active') !== shared) {
        if (performance.now() - start > 20000) throw Error('Backdrop switch stalled')
        await clock()
      }
      let last = await clock()
      const times = []
      const initial = el.meterReads
      for (let i = -8; i < 50; i++) {
        const at = await clock()
        if (i >= 0) times.push(at - last)
        last = at
        ctx.fillStyle = 'hsl(' + (at / 15) + ' 94% 50%)'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.fillStyle = '#aaa'
        for (let x = 0; x < canvas.width; x += 60) ctx.fillRect(x + (at / 15) % 60, 0, 30, canvas.height)
        if (i % 2 === 0) {
          lab.sim.signalTime += 1 / 30
          lab.sim.time += 1 / 30
          lab.audio.update(4, 12, false, lab.live, lab.sim.time)
          el.requestUpdate()
        }
      }
      const active = glass.hasAttribute('active')
      const feeds = lab.videoMonitors.size
      if (active !== shared || feeds !== 1) {
        throw Error('Invalid stack comparison ' + JSON.stringify({ shared, active, feeds, errors: el.errors }))
      }
      const fps = 1000 * times.length / times.reduce((a, b) => a + b, 0)
      passes.push({ shared, fps: +fps.toFixed(2), reads: el.meterReads - initial, times })
    }
    lab.watchGlass = watch
    el.requestUpdate()
    await el.updateComplete
    return passes
  })
}
