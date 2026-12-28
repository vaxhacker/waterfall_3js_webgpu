import assert from 'node:assert/strict'
import { checkSidechain } from './sidechain-controls.mjs'

// A deterministic card exercises layout, accessibility and actual pointer
// capture on the CPU-only interface run. The WebGPU run below checks pixels.
export async function checkProbeControls(page) {
  const initial = page.viewportSize()
  await page.setViewportSize({ width: 860, height: 740 })
  await page.evaluate(() => {
    const probe = document.createElement('scene-probe')
    const workspace = document.createElement('div')
    workspace.id = 'probe-workspace'
    const root = workspace.attachShadow({ mode: 'open' })
    const layout = document.createElement('style')
    layout.textContent = window.probeLayout
    const canvas = document.createElement('canvas')
    canvas.id = 'aim-test'
    canvas.width = 430
    canvas.height = 370
    canvas.tabIndex = 0
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:5;background:linear-gradient(135deg,#467a91,#172d3d)'
    const { defaults, updateWindowStyle } = window.model
    updateWindowStyle(probe.style, defaults)
    probe.settings = { ...defaults }
    probe.actions = []
    probe.addEventListener('sample-ready', (e) => probe.lastSample=e.detail)
    for (const kind of ['tune','edit-zones','send-color','open-mixer','open-color']) {
      probe.addEventListener(kind, e=>{
        probe.actions.push([kind,e.detail])
        if(kind==='tune') probe.settings = {...probe.settings,...e.detail}
      })
    }
    probe.addEventListener('aim-focus', () => canvas.focus())
    probe.addEventListener('unpin', () => {
      probe.pinned = false
      probe.reading = undefined
      probe.reset()
      canvas.focus()
    })
    probe.addEventListener('inspect-point', ({ detail: p }) => {
      probe.live = !!p
      if (!p || probe.hold) return
      const image = {}
      for (const source of ['Scene', 'Display']) {
        const scene = source === 'Scene'
        const width = scene ? 215 : 430, height = scene ? 185 : 370
        image[source] = Array.from({ length: p.from ? 5 : 1 }, (_, i) => {
          const coord = (k, n) => Math.min(n - 1,
            Math.floor(n * (p.from ? (p.from[k] * (4 - i) + p[k] * i) / 4 : p[k])))
          const x = coord('x', width), y = coord('y', height)
          const linear = new Float32Array(11 * 11 * 4)
          for (let j = 0; j < 11; j++) {
            for (let k = 0; k < 11; k++) {
              if (x + k < 5 || y + j < 5 || x + k >= width + 5 || y + j >= height + 5) continue
              const hue = i / 4
              const rgb = [0.07 + hue * 0.9, 0.22 + hue * 0.25, 0.86 - hue * 0.77]
              const light = k === 5 && j === 5 ? 1 : 0.1 + 0.6 * ((j * 4 + k * 17) % 9) / 9
              linear.set([...rgb.map((v) => v * light * (scene ? 4 : 1)), 1], 4 * (j * 11 + k))
            }
          }
          return { x, y, width, height, source, linear }
        })
      }
      probe.reading = {
        ...p, hex: '#0099bb', zone: 'Plants', target: 'Plants', label: 'Palm frond', image,
        detail: 'Wind 1.2 m/s · Photorealistic', position: '2.37 4.14 −0.27 m',
        focalPlane: 6.8, closeup: {}, materials: [{ zone: 'Plants', amount: 0.8 }, { zone: 'Sheet', amount: 0.2 }],
      }
      probe.pinned = !!p.commit
    })
    for (const name of ['pointerdown', 'pointermove', 'pointerleave', 'pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(name, (event) => probe.pointer(event))
    }
    canvas.addEventListener('keydown', (event) => probe.key(event, canvas))
    root.append(layout, canvas, probe)
    document.body.append(workspace)
    canvas.focus()
  })
  const probe = page.locator('scene-probe')
  const button = (name) => probe.getByRole('button', { name, exact: true })
  const pin = probe.getByRole('region', { name: 'Pinned scene probe' })
  const moving = probe.getByRole('region', { name: 'Scene probe' })
  const readout = () => probe.locator('.reading b').innerText()
  await page.mouse.move(678, 535)
  await moving.waitFor()
  await probe.evaluate((p) => {
    p.firstBox = p.shadowRoot.querySelector('.moving')
    p.firstLoupe = p.shadowRoot.querySelector('probe-loupe').shadowRoot.querySelector('canvas')
    const panel = document.createElement('studio-window')
    panel.id = 'probe-test-window'
    panel.setAttribute('front', '')
    panel.heading = 'Workspace'
    panel.style.cssText = 'left:40px;top:80px;width:260px'
    const input = document.createElement('input')
    input.value = 'keep this draft'
    panel.append(input)
    p.after(panel)
  })
  const panel = page.locator('#probe-test-window')
  await panel.waitFor()
  await page.mouse.move(142, 99)
  await moving.waitFor({ state: 'hidden' })
  assert.equal(await probe.evaluate((el) => el.live), false)
  await probe.evaluate((el) => el.hold = true)
  await page.mouse.move(338, 202)
  assert.ok(!await moving.isVisible(), 'a previous reading flashed on return')
  await probe.evaluate((el) => el.hold = false)
  await page.mouse.move(341, 203)
  await moving.waitFor()
  await page.keyboard.press('Shift+Enter')
  await page.mouse.move(142, 99)
  await moving.waitFor({ state: 'hidden' })
  assert.equal(await probe.evaluate((el) => el.live), false)
  await page.keyboard.press('ArrowRight')
  await moving.waitFor()
  assert.ok(await probe.locator('.track').isVisible())
  await page.keyboard.press('Escape')
  for (const [x, y] of [[1, 1], [429, 379], [859, 1], [1, 739], [859, 739]]) {
    await page.mouse.move(x, y)
    const box = await moving.boundingBox()
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 860 && box.y + box.height <= 740)
    assert.ok(box.y > y || box.y + box.height < y)
    assert.ok(await probe.evaluate((p) => p.firstBox === p.shadowRoot.querySelector('.moving') &&
      p.firstLoupe === p.shadowRoot.querySelector('probe-loupe').shadowRoot.querySelector('canvas')))
  }
  await page.keyboard.press('=')
  await page.keyboard.press('z')
  await page.keyboard.press('Shift+ArrowLeft')
  await page.keyboard.press('ArrowUp')
  assert.match(await moving.innerText(), /204, 183 px/)
  await page.keyboard.press('Shift+Enter')
  await page.keyboard.press('Shift+ArrowUp')
  assert.ok(await probe.locator('.track').isVisible())
  await page.keyboard.press('Escape')
  assert.equal(await probe.locator('.track').isVisible(), false)
  await page.keyboard.press('Enter')
  await pin.waitFor()
  assert.ok(await button('Unpin').evaluate((el) => el.matches(':focus')))
  const hex = await readout()
  const handle = pin.getByRole('group',{name:'Move Probe'})
  const dockBox = await pin.boundingBox()
  const grip=await handle.boundingBox()
  const dx = dockBox.x>200 ? -74 : 74
  await page.mouse.move(grip.x+12,grip.y+9)
  await page.mouse.down()
  await page.mouse.move(grip.x+12+dx,grip.y+14,{steps:4})
  await page.mouse.up()
  const moved = await pin.boundingBox()
  assert.ok(Math.abs(moved.x-dockBox.x-dx)<1,JSON.stringify({dockBox,moved,dx}))
  await handle.press('Shift+ArrowDown')
  await handle.dblclick()
  assert.ok(!await pin.locator('article').isVisible())
  await button('Expand Probe').click()
  await handle.press('Home')
  assert.ok(Math.abs((await pin.boundingBox()).x-dockBox.x)<1)
  assert.equal(await readout(),hex)
  await button('Unpin').focus()
  await page.keyboard.press('z')
  assert.notEqual(await readout(), hex)
  await page.keyboard.press('=')
  assert.equal(await probe.getByLabel('Sample area').inputValue(), '5')
  await page.keyboard.press('-')
  await page.keyboard.press('z')
  assert.equal(await readout(), hex)
  await probe.getByLabel('Sample source',{exact:true}).selectOption('Display')
  assert.notEqual(await readout(), hex)
  assert.equal(await probe.getByLabel('Sample area').inputValue(), '3')
  await probe.getByLabel('Sample area').selectOption('5')
  assert.match(await pin.innerText(), /25 px/)
  assert.equal(await probe.locator('color-studio, [aria-label="Palette destination"],[aria-label="Tint destination"]').count(),0)
  assert.deepEqual(await probe.evaluate(el=>el.actions),[])
  const edit=probe.locator('material-edit')
  assert.match(await edit.locator('strong').innerText(),/^Vegetation · entire scene/)
  const maps = edit.getByRole('button',{name:/^Map LFO · /})
  assert.equal(await maps.count(),4)
  const brightness = edit.getByRole('button',{name:'Map LFO · Brightness',exact:true})
  await brightness.click()
  assert.equal(await edit.locator('.channels button[data-bit]:visible').count(),5)
  await checkSidechain(edit.getByRole('button',{name:'Sidechain · Brightness',exact:true}), 'zonePlantsBrightness')
  await brightness.click()
  assert.deepEqual(await probe.evaluate(el=>el.actions),[])
  const level=edit.getByRole('slider',{name:'Brightness',exact:true})
  await level.press('End')
  assert.deepEqual(await probe.evaluate(el=>el.actions),[['tune',{zonePlantsBrightness:3}]])
  assert.equal(await probe.evaluate(el=>el.settings.zoneSheetBrightness),0)
  assert.equal(await probe.evaluate(el=>el.settings.paletteAmount),0)
  await edit.getByRole('button',{name:'Restore Vegetation adjustments'}).click()
  assert.deepEqual(await probe.evaluate(el=>el.actions.at(-1)),['tune',{zonePlantsBrightness:0,zonePlantsSaturation:0,zonePlantsShift:0,zonePlantsCrayon:0,zonePlantsCrayonHue:195,zonePlantsCrayonSaturation:86,zonePlantsCrayonLightness:54}])
  await probe.evaluate(el=>{el.settings={...el.settings, gradeBypass:true}})
  await level.waitFor()
  assert.equal(await edit.locator('input[type=range]').count(),4)
  await probe.evaluate(el=>{el.settings={...el.settings, gradeBypass:false}})
  await level.waitFor()
  await page.screenshot({path:'.cache/probe-vegetation.png'})
  await button('Unpin').click()
  await page.mouse.move(440, 178)
  await page.mouse.down()
  await page.mouse.move(109, 102)
  assert.ok(await moving.isVisible(), 'capture was lost while crossing a panel')
  await page.mouse.up()
  await pin.waitFor()
  assert.equal(await probe.locator('.ramp button').count(), 5)
  await button('Unpin').click()
  await page.mouse.move(520, 90)
  await page.mouse.down()
  await page.mouse.move(776, 588, { steps: 3 })
  await moving.locator('.preview').waitFor()
  await page.screenshot({ path: '.cache/probe-ramp-preview.png' })
  await page.mouse.up()
  await pin.waitFor()
  assert.equal(await probe.locator('.ramp button').count(), 5)
  await probe.locator('.ramp button').nth(1).click()
  assert.ok(await probe.locator('.track i').nth(1).evaluate((el) => el.classList.contains('selected')))
  assert.match(await pin.innerText(), /292, 107 px/)
  const mark = await readout()
  const result = await probe.evaluate(el=>el.lastSample)
  assert.deepEqual(await probe.evaluate(el=>el.actions.map(a=>a[0])),['tune','tune'])
  assert.equal(result.ramp.length, 5)
  assert.equal(result.hex, mark)
  assert.equal(result.ramp[1], mark)
  await page.screenshot({ path: '.cache/probe-ramp-pin.png' })
  assert.equal(await probe.getByRole('button', { name: /Copy/ }).count(), 0)
  for (const [width, height] of [[320, 560], [375, 810], [812, 375]]) {
    await page.setViewportSize({ width, height })
    const box = await pin.boundingBox()
    assert.ok(box.x >= 0 && box.x + box.width <= width && box.y >= 0 && box.y + box.height <= height)
    const overflow = await pin.locator('article').evaluate((e) => e.scrollWidth - e.clientWidth)
    assert.ok(overflow <= 1, 'Probe width at ' + width + 'px overflows by ' + overflow)
    if (width === 320) await page.screenshot({ path: '.cache/probe-pin-narrow.png' })
  }
  await button('Unpin').click()
  await page.setViewportSize({ width: 320, height: 560 })
  await probe.evaluate((el) => el.setAttribute('compact', ''))
  await panel.waitFor({ state: 'hidden' })
  await button('Close probe').waitFor()
  await page.mouse.move(192, 108)
  await moving.waitFor()
  await page.screenshot({ path: '.cache/probe-compact.png' })
  assert.ok(await probe.locator('.tools').evaluate((el) => el.offsetHeight < 72))
  await probe.getByLabel('Sample source',{exact:true}).selectOption('Scene')
  assert.ok(await page.locator('#aim-test').evaluate((el) => el.matches(':focus')))
  await page.keyboard.press('ArrowDown')
  await moving.waitFor()
  assert.match(await moving.innerText(), /Scene/)
  await probe.getByLabel('Sample source',{exact:true}).selectOption('Display')
  await probe.evaluate((el) => {
    el.setAttribute('sampling', '')
    el.destination = 'Stone & structures only · Replaces palette'
  })
  const tools = probe.locator('.tools')
  const top = await tools.boundingBox()
  await button('Move sampling controls').click()
  const lower = await tools.boundingBox()
  assert.ok(top.y < 20 && lower.y > 400 && lower.y + lower.height <= 560)
  await page.mouse.move(250, 361)
  await moving.waitFor()
  await page.screenshot({ path: '.cache/probe-tools-narrow.png' })
  await probe.evaluate(el => {
    el.focusing = true
    el.destination = 'Focus · Pick a surface'
  })
  const focus = probe.getByRole('region', { name: 'Focus probe' })
  await focus.waitFor()
  assert.equal(await readout(), '6.800 m')
  assert.equal(await tools.locator('select').count(), 0)
  await page.keyboard.press('ArrowLeft')
  assert.match(await focus.textContent(), /Enter picks/)
  await page.mouse.move(240, 321)
  await page.mouse.down()
  await page.mouse.move(150, 269)
  assert.equal(await probe.evaluate(el => el.reading.from), undefined)
  assert.equal(await probe.locator('.track').count(), 0)
  await page.screenshot({ path: '.cache/probe-lens.png' })
  await page.mouse.up()
  assert.ok(await probe.evaluate(el => el.reading.commit && !el.reading.from))
  await probe.evaluate((el) => el.remove())
  await panel.waitFor()
  assert.equal(await panel.locator('input').inputValue(), 'keep this draft')
  await page.locator('#probe-workspace').evaluate((el) => el.remove())
  await page.setViewportSize(initial)
  console.log('Probe loupe reuse, edge placement, keys, pinned resampling, ramp controls and 320px layout passed')
}

// Independent reference path for the compact test scene only. The test
// copies the two full textures while the current swapchain image is valid.
// Compare in the page so no full frame crosses the Playwright connection.
function installReference(root) {
  const { lab } = root
  const renderer = lab.renderer
  const inspect = renderer.inspect.bind(renderer)
  const proof = { frames: [], landmarks: {}, calls: 0 }
  window.probeProof = proof
  const half = (u) => {
    const e = (u >>> 10) & 31
    const mantissa = (u & 1023) / 1024
    return (u & 0x8000 ? -1 : 1) * (e ? (1 + mantissa) * 2 ** (e - 15) : mantissa * 2 ** -14)
  }
  const decode = (u) => {
    const x = u / 255
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  }
  const hex = (values) => '#' + values.map((value) => {
    const v = Math.min(1, Math.max(0, value))
    return Math.round(255 * (v > 0.0031308 ? 1.055 * v ** (1 / 2.4) - 0.055 : v * 12.92))
      .toString(16).padStart(2, '0')
  }).join('')
  const full = (cmd, texture) => {
    const { width, height, format } = texture
    const scene = format === 'rgba16float'
    const stride = Math.ceil(width * (scene ? 8 : 4) / 256) * 256
    const buffer = lab.device.createBuffer({
      usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST, size: stride * height,
    })
    cmd.copyTextureToBuffer({ texture }, { buffer, bytesPerRow: stride }, [width, height])
    return async () => {
      await buffer.mapAsync(GPUMapMode.READ)
      const data = new (scene ? Uint16Array : Uint8Array)(buffer.getMappedRange()).slice()
      buffer.unmap()
      buffer.destroy()
      const pixel = (x, y) => y * stride / data.BYTES_PER_ELEMENT + 4 * x
      const color = (x, y) => {
        const pos = pixel(x, y)
        const rgb = Array.from(data.subarray(pos, pos + 3))
        if (format === 'bgra8unorm') rgb.reverse()
        return rgb.map(scene ? half : decode)
      }
      const alpha = (x, y) => half(data[pixel(x, y) + 3])
      return { width, height, color, alpha }
    }
  }
  const compare = (src, frame, point, reading) => {
    let maxError = 0, pixels = 0
    const { width, height } = frame
    const count = point.from ? 5 : 1
    const colors = { 1: [], 3: [], 5: [], 9: [] }
    const coord = (k, n, i) => {
      const u = point.from ? (point.from[k] * (4 - i) + point[k] * i) / 4 : point[k]
      return Math.max(0, Math.min(Math.floor(u * n), n - 1))
    }
    for (let i = 0; i < count; i++) {
      const x = coord('x', width, i), y = coord('y', height, i)
      const tile = reading.image[src][i]
      if (tile.x !== x || tile.y !== y) throw Error('Mismatched ' + src + ' mark ' + i)
      const values = []
      for (let j = -5; j <= 5; j++) {
        for (let k = -5; k <= 5; k++) {
          const index = 4 * (11 * (j + 5) + k + 5)
          const outside = x + k < 0 || x + k >= width || y + j < 0 || y + j >= height
          if (!!tile.linear[index + 3] === outside) throw Error('Wrong edge coverage')
          if (outside) continue
          const rgb = frame.color(x + k, y + j)
          for (const c of [0, 1, 2]) maxError = Math.max(maxError, Math.abs(rgb[c] - tile.linear[index + c]))
          values.push({ rgb, diameter: 2 * Math.max(Math.abs(j), Math.abs(k)) + 1 })
          pixels++
        }
      }
      for (const size of [1, 3, 5, 9]) {
        const block = values.filter((v) => v.diameter <= size)
        const rgb = [0, 1, 2].map((c) => block.reduce((sum, v) => sum + v.rgb[c], 0) / block.length)
        const divisor = src === 'Scene' ? Math.max(1, ...rgb) : 1
        colors[size].push(hex(rgb.map((c) => c / divisor)))
      }
    }
    return { width, height, maxError, pixels, colors }
  }
  const findLandmarks = (frame) => {
    const canvas = lab.canvas
    const rect = canvas.getBoundingClientRect()
    // Prefer centers with neighbors on the same object. Use visible
    // locations so the regular UI can target them with native mouse events.
    const landmarks = {}
    for (let y = 1; y < frame.height - 1; y++) {
      for (let x = 1; x < frame.width - 1; x++) {
        const a = frame.alpha(x, y)
        const label = (a >= 11 && a <= 37) || a === 95 ? 'Plants' :
          a === 63 ? 'Props' : a > 0.1 && a < 0.999 ? 'Sheet' :
          a > 1 && a <= 1.25 && y / frame.height > 0.58 ? 'Pool' : ''
        if (!label) continue
        const u = Math.floor(rect.left + rect.width * (x + 0.5) / frame.width)
        const v = Math.floor(rect.top + rect.height * (y + 0.5) / frame.height)
        // Prefer a recognizably green leaf or red check, away from
        // bright spray and specular reflections on the silhouette.
        const [r, g, b] = frame.color(x, y)
        const contrast = label === 'Plants' ? g - Math.max(r, b) : r - Math.max(g, b)
        const colorPenalty = label === 'Sheet' || label === 'Pool' ? 0 : 500 * Math.max(0, 0.6 - contrast / Math.max(0.05, r, g, b))
        const targetY = label === 'Pool' ? 0.81 : 0.5
        const score = colorPenalty + Math.hypot(u - innerWidth / 2, v - innerHeight * targetY)
          + [frame.alpha(x - 1, y), frame.alpha(x + 1, y), frame.alpha(x, y - 1), frame.alpha(x, y + 1)]
            .filter((neighbor) => Math.round(neighbor) !== Math.round(a)).length * 200
        if (landmarks[label]?.score <= score || root.shadowRoot.elementFromPoint(u, v) !== canvas) continue
        landmarks[label] = { score, u, v, tag: a }
      }
    }
    proof.landmarks = landmarks
  }
  renderer.inspect = (point, output, ...args) => {
    proof.calls++
    const result = inspect(point, output, ...args)
    if (!result || !point.commit) return result
    const cmd = lab.device.createCommandEncoder()
    const display = full(cmd, output), scene = full(cmd, renderer.images.color)
    lab.device.queue.submit([cmd.finish()])
    return Promise.all([result, display(), scene()]).then(([reading, a, b]) => {
      try {
        if (!proof.frames.length) findLandmarks(b)
        proof.frames.push({
          label: reading.label, zone: reading.zone,
          Display: compare('Display', a, point, reading), Scene: compare('Scene', b, point, reading),
        })
      } catch (error) {
        proof.error = error.message
      }
      return reading
    })
  }
  lab.settings = { ...lab.settings, size: '1080p', checkerBall: 1, checkerX: 1, checkerZ: 2.4 }
  lab.sim.syncChecker(lab.settings)
  lab.setLimits({ ...lab.budget.limits, edge: 640, quality: 'Low', renderScale: 67, shadows: false })
  lab.invalidate()
}

export async function checkLiveProbe(page) {
  const app = page.locator('cascade-lab')
  const probe = app.locator('scene-probe')
  const pin = probe.getByRole('region', { name: 'Pinned scene probe' })
  const desk = app.locator('color-console')
  const button = (node, name) => node.getByRole('button', { name, exact: true })
  const act = (name) => button(probe, name).click()
  const selectSource = (name) => probe.getByLabel('Sample source', { exact: true }).selectOption(name)
  const source = desk.locator('color-source')
  const sample = source.getByRole('button')
  const palette = desk.getByRole('tab', { name: 'Palette', exact: true })
  const destination = desk.getByLabel('Material', { exact: true })
  const materials = desk.getByRole('tab', { name: 'Materials', exact: true })
  const last = async () => {
    const report = await page.evaluate(() => window.probeProof)
    assert.ok(!report.error, report.error)
    const frame = report.frames.at(-1)
    for (const source of ['Display', 'Scene']) assert.ok(frame[source].maxError <= 1e-5)
    assert.equal(frame.Display.width, 640)
    assert.equal(frame.Scene.width, 429)
    return frame
  }
  const pick = async () => {
    await sample.click()
    await probe.locator('.tools').waitFor()
  }
  const restored = async () => {
    await probe.waitFor({ state: 'detached' })
    await desk.waitFor()
  }
  const readout = () => probe.locator('.reading b').innerText()
  const values = () => desk.evaluate(el => [...el.shadowRoot.querySelector('palette-editor').shadowRoot.querySelectorAll('.stop')]
    .map(stop => stop.style.getPropertyValue('--ink').trim() + ' ' + stop.style.left).join(', '))
  const undo = () => button(desk, 'Undo').click()
  await app.evaluate(installReference)
  await page.waitForFunction(() => {
    const { lab } = document.querySelector('cascade-lab')
    return lab.renderer.width === 429 && !lab.dirty
  })
  assert.equal(await page.evaluate(() => window.probeProof.calls), 0)
  await page.keyboard.press('p')
  await page.mouse.move(675, 341)
  await probe.locator('.moving').waitFor()
  assert.doesNotMatch(await app.locator('.dock').innerText(), /Drag to orbit/)
  // Leaving the canvas for a control hides the probe even with Explorer closed.
  await button(app, 'Explorer').hover()
  await probe.locator('.moving').waitFor({ state: 'hidden' })
  assert.equal(await app.evaluate(({ lab }) => !!lab.probe), false)
  await page.mouse.move(675, 341)
  await probe.locator('.moving').waitFor()
  await page.screenshot({ path: '.cache/probe-live.png' })
  await page.mouse.click(675, 341)
  await pin.waitFor()
  const first = await last()
  assert.ok(await button(probe, 'Unpin').evaluate((el) => el.matches(':focus')))
  await page.keyboard.press('ArrowLeft')
  assert.ok(await pin.isVisible(), 'a key in the pin changed the scene')
  const stationary = await page.evaluate(() => window.probeProof.calls)
  for (const source of ['Display', 'Scene']) {
    await selectSource(source)
    const expected = first[source].colors
    for (const n of [1, 3, 5, 9]) {
      await probe.getByLabel('Sample area').selectOption(String(n))
      assert.equal(await readout(), expected[n][0])
    }
    const center = await probe.locator('probe-loupe canvas').evaluate((el) =>
      '#' + Array.from(el.getContext('2d').getImageData(5, 5, 1, 1).data.slice(0, 3))
        .map((v) => v.toString(16).padStart(2, '0')).join(''))
    assert.equal(center, expected[1][0])
  }
  assert.equal(await page.evaluate(() => window.probeProof.calls), stationary)
  assert.notEqual(first.Scene.colors[1][0], first.Display.colors[1][0])
  const landmarks = await page.evaluate(() => window.probeProof.landmarks)
  console.log('Probe captured 640×400 Display and 429×268 Scene', first.Display.colors[1], first.Scene.colors[1], landmarks)
  await selectSource('Display')
  await probe.getByLabel('Sample area').selectOption('1')
  for (const zone of ['Plants', 'Props', 'Sheet']) {
    assert.ok(landmarks[zone], 'Missing a visible ' + zone + ' target')
    const { u, v } = landmarks[zone]
    // Replace a pin directly when the next landmark is in view.
    const visible = await app.evaluate((el, { u, v }) => el.shadowRoot.elementFromPoint(u, v) === el.lab.canvas, { u, v })
    if (!visible) await act('Unpin')
    const before = await page.evaluate(() => window.probeProof.frames.length)
    await page.mouse.click(u, v)
    await page.waitForFunction((n) => window.probeProof.frames.length > n, before)
    await pin.waitFor()
    const frame = await last()
    assert.equal(frame.zone, zone, frame.label)
    if (zone === 'Props') assert.equal(frame.label, 'Checkerball')
    assert.equal(await pin.locator('h2').innerText(), frame.label)
    assert.equal(await probe.locator('material-edit').evaluate((el) => el.zone), zone)
    assert.equal(await probe.locator('color-source, [aria-label="Palette destination"]').count(), 0)
    assert.ok(!await desk.isVisible())
    assert.equal(await readout(), frame.Display.colors[1][0])
    if (zone === 'Plants') await page.screenshot({ path: '.cache/probe-live-plant.png' })
    console.log('Live material', zone, frame.label, await readout())
  }
  await act('Unpin')
  await page.mouse.move(930, 236)
  await page.mouse.down()
  // The edge of the bank moves when a camera or rock preset changes.
  // Finish on the water tag in the independently sampled scene texture.
  const { u, v } = landmarks.Pool ?? { u: 674, v: 733 }
  await page.mouse.move(u, v, { steps: 5 })
  await probe.locator('.preview').waitFor()
  await page.screenshot({ path: '.cache/probe-live-line.png' })
  await page.mouse.up()
  await pin.waitFor()
  const reverse = await last()
  assert.equal(reverse.zone, 'Pool')
  await probe.locator('.ramp button').nth(3).click()
  assert.equal(await readout(), reverse.Display.colors[1][3])
  await page.screenshot({ path: '.cache/probe-live-ramp.png' })
  // The probe owns the reading. A palette edit must start in Color.
  await act('Close probe')
  await probe.waitFor({ state: 'detached' })
  assert.ok(!await desk.isVisible())
  await page.keyboard.press('g')
  await palette.click()
  await desk.getByLabel('Palette stop', { exact: true }).selectOption('4')
  await desk.getByLabel('Stop 4 HEX').fill(reverse.Display.colors[1][3])
  assert.equal(await desk.getByLabel('Stop 4 HEX').inputValue(), reverse.Display.colors[1][3])
  const saved = await values()
  await pick()
  await selectSource('Scene')
  await page.keyboard.press('=')
  await page.mouse.move(354, 119)
  await page.mouse.down()
  await page.mouse.move(760, 423)
  await app.evaluate(({ lab }) => lab.step())
  await page.mouse.move(1018, 756)
  await page.mouse.up()
  await restored()
  const line = (await last()).Scene.colors[3]
  assert.ok(new Set(line).size > 1)
  assert.equal(await values(), line.map((c, i) => c + ' ' + i * 25 + '%').join(', '))
  await undo()
  assert.equal(await values(), saved)
  await materials.click()
  await destination.selectOption('Plants')
  await pick()
  await probe.getByLabel('Sample area').selectOption('9')
  await page.mouse.click(0, 0)
  await restored()
  const corner = await last()
  assert.equal(corner.Display.pixels, 36)
  assert.equal(await desk.evaluate((el) => el.sample), corner.Display.colors[9][0])
  const zoneSends = await desk.evaluate(({ base }) => ['Sky', 'Stone', 'Plants', 'Pool', 'Sheet', 'Spray', 'Props']
    .map((id) => base['zone' + id + 'Palette']))
  assert.deepEqual(zoneSends, [100, 100, 100, 100, 100, 100, 100])
  assert.equal(await desk.getByLabel('Vegetation HEX').inputValue(), corner.Display.colors[9][0])
  // A nonuniform spatial effect asks the renderer for coverage. Picking
  // on its own must never allocate the optional full-size attachments.
  const prior = await app.evaluate(({ lab }) => {
    if (lab.renderer.masks) throw Error('A plain pick allocated coverage masks')
    const { bloom, sendBloomPlants } = lab.settings
    lab.settings = { ...lab.settings, bloom: 0.25, sendBloomPlants: 73 }
    lab.invalidate()
    return { bloom, sendBloomPlants }
  })
  await pick()
  await page.mouse.move(landmarks.Plants.u, landmarks.Plants.v)
  await page.waitForFunction(({ box, u, v }) => {
    const r = box.reading
    return r?.materials && Math.abs(r.x * innerWidth - u) < 1 && Math.abs(r.y * innerHeight - v) < 1
  }, { box: await probe.elementHandle(), ...landmarks.Plants })
  const measured = await probe.evaluate((el) => el.reading.materials)
  console.log('Live vegetation coverage', measured)
  assert.ok(measured.some(({ zone, amount }) => zone === 'Plants' && amount > 0))
  assert.ok(Math.abs(measured.reduce((n, it) => n + it.amount, 0) - 1) < 1e-6)
  await page.keyboard.press('Escape')
  await restored()
  await app.evaluate(({ lab }, prior) => {
    lab.settings = { ...lab.settings, ...prior }
    lab.invalidate()
  }, prior)
  await undo()
  await pick()
  await page.keyboard.press('Shift+Enter')
  await page.keyboard.press('Shift+ArrowRight')
  await page.keyboard.press('Escape')
  assert.ok(await probe.locator('.tools').isVisible())
  await page.keyboard.press('Escape')
  await restored()
  assert.ok(await sample.evaluate((el) => el.matches(':focus')))
  await page.keyboard.press('Escape')
  await desk.waitFor({ state: 'detached' })
  const before = await page.evaluate(() => window.probeProof.calls)
  await app.evaluate(({ lab }) => lab.invalidate())
  await page.waitForFunction(() => !document.querySelector('cascade-lab').lab.dirty)
  assert.equal(await page.evaluate(() => window.probeProof.calls), before)
  const data = await page.evaluate(() => window.probeProof.frames)
  const checks = data.flatMap((v) => [v.Display, v.Scene])
  console.log('Live probe verified', data.length, 'commits,', checks.reduce((n, f) => n + f.pixels, 0),
    'pixels, max linear RGB error', Math.max(...checks.map((v) => v.maxError)), 'scene ramp', line)

  // Restore an open workspace at phone width, then operate the real
  // canvas by touch and verify both closing paths restore keyboard focus.
  await page.setViewportSize({ width: 375, height: 680 })
  await page.keyboard.press('g')
  await desk.waitFor()
  await materials.tap()
  await destination.selectOption('Props')
  await sample.focus()
  await page.keyboard.press('p')
  await button(probe, 'Close probe').waitFor()
  assert.ok(await desk.isHidden())
  assert.ok(await app.evaluate((el) => el.shadowRoot.elementFromPoint(187, 345) === el.lab.canvas))
  await page.touchscreen.tap(187, 345)
  await pin.waitFor()
  assert.match(await readout(), /^#[0-9a-f]{6}$/)
  await page.screenshot({ path: '.cache/probe-live-phone.png' })
  await button(probe, 'Close probe').tap()
  await restored()
  assert.equal(await destination.inputValue(), 'Props')
  assert.ok(await sample.evaluate((el) => el.matches(':focus')))
  await sample.tap()
  await button(probe, 'Cancel color pick').tap()
  await restored()
  assert.ok(await sample.evaluate((el) => el.matches(':focus')))
  assert.ok(!await page.evaluate(() => window.probeProof.error))
  console.log('Touch pin, compact workspace restoration and keyboard focus passed')
}
