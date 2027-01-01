import assert from 'node:assert/strict'
import { launchChrome } from './launch-chrome.mjs'

// Same Lit windows as the CPU test. Drive their real WebGPU displays with
// an abrupt black/white edge so a blank or misplaced sample cannot pass.
export async function checkStudioGlass(source) {
  const browser = await launchChrome({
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
      route.fulfill({path: 'packages/waterfall-core/public' + new URL(route.request().url()).pathname}))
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
      canvas.width = 1440
      canvas.height = 900
      for (let row = 0; row < 900; row++) data.fill(0xffffffff, row * 1440 + 720, (row + 1) * 1440)
      device.queue.writeTexture({ texture }, data, { bytesPerRow: 1440 * 4 }, [1440, 900])
      const ctx = canvas.getContext('webgpu')
      const format = navigator.gpu.getPreferredCanvasFormat()
      ctx.configure({
        device, format, alphaMode: 'opaque',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC,
      })
      const module = device.createShaderModule({ code: `
        struct Point { @builtin(position) pos: vec4f, @location(0) phase: f32 }
        @vertex fn v(@builtin(vertex_index) i:u32, @builtin(instance_index) tick:u32) -> Point {
          let xy = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
          return Point(vec4f(2. * xy - 1., 0., 1.), f32(tick) * .025);
        }
        @fragment fn f(p:Point) -> @location(0) vec4f {
          let stripe = step(.5, fract((p.pos.x + p.pos.y) / 60. + p.phase));
          let rgb = vec3f(fract(p.phase), p.pos.y / 900., fract(p.pos.x / 1440. + p.phase));
          return vec4f(mix(rgb, vec3f(.67), stripe), 1.);
        }` })
      const pipeline = await device.createRenderPipelineAsync({
        layout: 'auto', vertex: { module, entryPoint: 'v' }, fragment: { module, entryPoint: 'f', targets: [{ format }] },
      })
      let tick = 0
      const stage = moving => {
        const target = ctx.getCurrentTexture()
        const cmd = device.createCommandEncoder()
        const pass = cmd.beginRenderPass({ colorAttachments: [{
          view: target.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [160/255, 0, 1, 1],
        }] })
        if (moving) {
          pass.setPipeline(pipeline)
          pass.draw(3, 1, 0, tick++)
        }
        pass.end()
        device.queue.submit([cmd.finish()])
        return target
      }
      stage(false)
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
        const source = el.motion ? stage(true) : texture
        lab.glass?.paint(device, source, now, false)
        for (const screen of lab.videoMonitors) screen.paint(device, source, false)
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
    const sample = async () => page.evaluate(async url => {
      const image = new Image()
      image.src = url
      await image.decode()
      const pen = new OffscreenCanvas(image.width, image.height).getContext('2d')
      pen.drawImage(image, 0, 0)
      return [50, 440, 705, 720, 735, 1010, 1425].map(x => [...pen.getImageData(x, 450, 1, 1).data])
    }, 'data:image/png;base64,' + (await page.screenshot()).toString('base64'))
    const pixels = await sample()
    const [outside, black, left, middle, right, white, far] = pixels
    assert.ok(outside[2] > 249 && outside[1] < 5 && outside[0] > 150, JSON.stringify(pixels))
    assert.ok(black[0] < 4 && white[0] > 250 && middle[0] > 99 && middle[0] < 157, JSON.stringify(pixels))
    assert.ok(left[0] > 10 && left[0] < middle[0] && right[0] > middle[0] && right[0] < 245, JSON.stringify(pixels))
    assert.deepEqual(far, outside)
    // Jump out to the bright right edge and back. The sample already covers
    // it, so the CSS filter must not stand in for a single frame.
    const demo = app.locator('studio-window#demo')
    const place = left => demo.evaluate(async (el, x) => {
      let switches = 0
      const watch = new MutationObserver(changes => { switches += changes.length })
      watch.observe(el.parentNode.querySelector('studio-glass'), { attributes: true, attributeFilter: ['active'] })
      el.style.left = x
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
      watch.disconnect()
      return switches
    }, left)
    assert.equal(await place('520px'), 0)
    assert.deepEqual((await sample()).at(-1), white)
    assert.equal(await place(''), 0)
    await app.evaluate(el => el.shadowRoot.querySelector('#sample').remove())

    await checkInspectorGlass(app, page, expectFeed)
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
    assert.ok(await demo.evaluate(el => el.hasAttribute('covered')))
    // A routed value still advances while its window has no visible face.
    const screen = demo.locator('post-display')
    const originalScreen = await screen.elementHandle()
    const next = await screen.evaluate(async display => {
      const host = document.querySelector('window-fixture')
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
    await app.evaluate(el => { el.style.setProperty('--opacity', '.76') })
    await expectFeed(1)
    await app.evaluate(el => {
      for (const win of el.shadowRoot.querySelectorAll('studio-window')) win.folded = true
    })
    await expectFeed(0, false)
    assert.equal(await app.evaluate(el => !!el.lab.glass), false, 'folded windows need no backdrop')
    await app.evaluate(async el => {
      el.explorerOpen = true
      el.requestUpdate()
      await el.updateComplete
      await new Promise(requestAnimationFrame)
    })
    // Explorer is a full studio window. With the others folded it has a
    // backdrop of its own and no reason to resume the covered video.
    await expectFeed(0)
    assert.equal(await glass.evaluate(el => el.hasAttribute('layered')), false)
    assert.match(await glass.evaluate(el => el.style.clipPath), /^inset\(/)
    await app.evaluate(el => { el.explorerOpen = false; el.requestUpdate() })
    await expectFeed(0, false)
    assert.equal(await app.evaluate(el => !!el.lab.glass), false, 'closing the last open window releases the backdrop')
    await app.evaluate(el => {
      el.apps = new Set()
      el.mixerOpen = false
      el.requestUpdate()
    })
    // An installed window can be the only user of the shared sample.
    // Folding it should release that sample and restore its CSS filter.
    await app.evaluate(async el => {
      el.desktop.install({ id: 'clock', title: 'Clock', icon: 'clock', width: 280, view: () => '12:30' })
      await el.desktop.open('clock')
    })
    const clock = app.locator('#desktop-clock')
    const filter = () => clock.locator('section.glass').evaluate(el => getComputedStyle(el).backdropFilter)
    await expectFeed(0)
    assert.equal(await filter(), 'none')
    const toolbar = () => app.evaluate(el => getComputedStyle(el.shadowRoot.querySelector('.top .glass')).backdropFilter)
    const before = await toolbar()
    const handle = await clock.locator('.handle').boundingBox()
    await page.mouse.move(handle.x + 16, handle.y + 16)
    await page.mouse.down()
    await page.mouse.move(handle.x + 86, handle.y + 48, { steps: 4 })
    assert.ok(await clock.evaluate(el => el.hasAttribute('dragging')))
    assert.equal(await toolbar(), before, 'leave the toolbar stable with shared glass')
    await page.mouse.up()
    // An installed app can hand focus back before the desktop renders
    // the new front window. Exercise a fully covered title, too.
    await app.evaluate(async el => {
      el.style.setProperty('--blur', '21px')
      el.desktop.install({ id: 'timer', title: 'Timer', icon: 'clock', width: 360, view: () => '00:00' })
      await el.desktop.open('timer')
      const root = el.shadowRoot
      const box = root.querySelector('#desktop-clock').getBoundingClientRect()
      const timer = root.querySelector('#desktop-timer')
      timer.style.left = box.left + 'px'
      timer.style.top = box.top + 'px'
    })
    await app.locator('#desktop-clock[covered]').waitFor({ state: 'attached', timeout: 5000 })
    await app.evaluate(el => el.desktop.close('timer'))
    assert.ok(await clock.evaluate(el => el.shadowRoot.activeElement?.matches('.handle')), 'restore installed app focus')
    await clock.evaluate(el => { el.folded = true })
    await expectFeed(0, false)
    assert.match(await filter(), /^blur/)
    await app.evaluate(el => el.desktop.close('clock'))
    assert.deepEqual(await app.evaluate(el => el.finishGlass()), [])
    assert.deepEqual(errors, [])
    return { pixels, timing, subscribers: [1, 0, 1, 0] }
  } finally {
    await browser.close()
  }
}

// Hold the window geometry and all device settings constant. Alternate
// which renderer supplies the blur. Both monitors sample the same moving
// WebGPU presentation texture within its lifetime, as in Lab.animate.
async function pairedWindows(app) {
  return app.evaluate(async el => {
    const { lab } = el
    el.motion = true
    const glass = el.shadowRoot.querySelector('studio-glass')
    const clock = () => new Promise(requestAnimationFrame)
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
    el.motion = false
    lab.watchGlass = watch
    el.requestUpdate()
    await el.updateComplete
    return passes
  })
}

async function checkInspectorGlass(app, page, expectFeed) {
  const change = values => app.evaluate(async (el, values) => {
    Object.assign(el, values)
    el.requestUpdate()
    await el.updateComplete
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
  }, values)
  const explorer = app.locator('studio-window#explorer')
  const glass = app.locator('studio-glass')
  await app.evaluate(el => { el.initialSurface = el.lab.glass })
  await change({ explorerOpen: true, foreground: 'demo' })
  await expectFeed(1)
  assert.equal(await explorer.locator('section.glass').evaluate(el => getComputedStyle(el).backdropFilter), 'none')
  assert.equal(await app.evaluate(el => el.initialSurface === el.lab.glass), true)
  assert.match(await glass.evaluate(el => el.style.clipPath), /^path\(/)
  const layer = el => Number(getComputedStyle(el).zIndex)
  const demo = app.locator('studio-window#demo')
  assert.ok(await explorer.evaluate(layer) < await demo.evaluate(layer))
  await page.screenshot({ path: '.cache/stack-explorer-back.png' })
  await change({ foreground: 'explorer' })
  assert.ok(await explorer.evaluate(layer) > await demo.evaluate(layer))
  // The Explorer covers the DEMO video, even though part of the window
  // remains visible. Its feed is suspended until we uncover the display.
  await expectFeed(0)
  await page.screenshot({ path: '.cache/stack-explorer-front.png' })

  await change({ probing: true, colorPicking: 'dye' })
  await app.locator('scene-probe[sampling]').waitFor()
  assert.ok(await explorer.isHidden())
  assert.ok(await demo.isHidden())
  assert.ok(await glass.isHidden())
  assert.equal(await app.evaluate(el => !!el.lab.glass), false)
  await change({ probing: false, colorPicking: undefined })
  await expectFeed(0)
  assert.ok(await glass.isVisible())
  await change({ foreground: 'demo' })
  await expectFeed(1)
  assert.ok(await explorer.isVisible())
  assert.ok(await demo.isVisible())
  assert.ok(await glass.isVisible())
  await change({ explorerOpen: false, foreground: 'demo' })
  await expectFeed(1)
  assert.match(await glass.evaluate(el => el.style.clipPath), /^inset\(/)
  console.log('Explorer shares the studio surface and picking clears the entire backdrop')
}
