import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { DataUtils, Vector3 } from 'three'
import { build } from 'esbuild'
import { deviceForAudit, m, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './packages/waterfall-core/src/sim/eyedropper'
      export * from './packages/waterfall-core/src/ui/probe-aim'
      export { rockOut } from './packages/waterfall-core/src/sim/rock-profile'
      export { lanesAt, slideLanes } from './packages/waterfall-core/src/sim/slide-flow'`,
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
const { alongRamp, areas, loupePixels, measure, pinOffset, placeProbe, ProbeAim, tileAt, tileBytes,
  tilePitch, tileSide, unpackTile, rockOut, lanesAt, slideLanes } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

test('Magnifier samples actual pixels at each corner and averages only the available light', () => {
  for (const [width, height] of [[1, 1], [3, 6], [17, 23], [1440, 900], [16384, 8192]]) {
    for (const x of [-0.1, 0, 0.33, 0.85, 1, 1.4]) {
      for (const y of [-0.1, 0, 0.4, 0.99, 1, 1.5]) {
        const bounds = tileAt({ x, y }, { width, height })
        assert.ok(bounds.left >= 0 && bounds.left + bounds.columns <= width)
        assert.ok(bounds.top >= 0 && bounds.top + bounds.rows <= height)
        const data = new Uint8Array(tileBytes).fill(255)
        for (let i = 0; i < bounds.columns; i++) {
          for (let j = 0; j < bounds.rows; j++) {
            data.set([201, 82, 9, 3], j * tilePitch + 4 * i)
          }
        }
        const tile = unpackTile(data.buffer, 0, 'bgra8unorm', 'Display', bounds)
        const pixels = loupePixels(tile)
        const center = 4 * Math.floor(tileSide * tileSide / 2)
        assert.deepEqual(Array.from(pixels.subarray(center, center + 4)), [9, 82, 201, 255])
        assert.equal(pixels.filter((v, i) => i % 4 === 3 && v).length, bounds.columns * bounds.rows)
        for (const n of areas) {
          const count = (x, w) => Math.min(w, x + (n + 1) / 2) - Math.max(0, x - (n - 1) / 2)
          const swatch = measure(tile, n)
          assert.equal(swatch.count, count(bounds.x, width) * count(bounds.y, height))
          assert.equal(swatch.hex, '#0952c9')
        }
      }
    }
  }
  const strip = tileAt({ x: 1, y: 0 }, { width: 2, height: 1 })
  const pair = Uint8Array.from([255, 255, 255, 0, 0, 0, 0, 0])
  const tile = unpackTile(pair.buffer, 0, 'rgba8unorm', 'Display', strip)
  assert.equal(measure(tile, 1).hex, '#000000')
  assert.equal(measure(tile, 3).hex, '#bcbcbc')
  assert.deepEqual(measure(tile, 3).rgb, [0.5, 0.5, 0.5])
})

test('Display HDR clips in HEX, while the scene normalizes all channels by one linear peak', () => {
  const bounds = tileAt({ x: 0, y: 0 }, { width: 1, height: 1 })
  const bytes = Uint16Array.of(0x4000, 0x3800, 0, 0x7c00)
  const decode = (source) => unpackTile(bytes.buffer, 0, 'rgba16float', source, bounds)
  const display = measure(decode('Display'), 1)
  const scene = measure(decode('Scene'), 1)
  assert.equal(display.hex, '#ff8000')
  assert.equal(scene.hex, '#ff8900')
  assert.deepEqual(scene.rgb, [2, 0.5, 0])
  assert.ok(Math.abs(display.peak - ((2 + 0.055) / 1.055) ** 2.4) < 1e-6)
  bytes.set([0x7c00, 0x7e00, 0xfc00])
  assert.equal(measure(decode('Scene'), 9).hex, '#000000')
  assert.deepEqual(scene.rgb, [2, 0.5, 0])
})

test('Probe stays on screen and clear of its aim. The direction switch has a dead band', () => {
  for (const [width, height] of [[320, 480], [740, 320], [800, 600], [1440, 900]]) {
    let above = false
    for (let j = 0; j <= 100; j++) {
      for (let i = 0; i <= 100; i++) {
        const p = { x: i / 100, y: j / 100 }
        const box = placeProbe(p, { width, height }, above)
        assert.ok(box.left >= 6 && box.left + box.w <= width - 6)
        assert.ok(box.top >= 6 && box.top + box.h <= height - 6)
        assert.ok(p.y * height <= box.top - 15 || p.y * height >= box.top + box.h + 15)
        above = box.above
      }
    }
    const point = (y) => ({ x: 0.9, y: (height - 121 + y) / height })
    assert.ok(placeProbe(point(2), { width, height }).above)
    assert.ok(placeProbe(point(-4), { width, height }, true).above)
    assert.ok(!placeProbe(point(-30), { width, height }, true).above)
  }
  for (const width of [640, 812, 1024]) {
    const height = 176
    for (let x = 0; x < width; x++) {
      const box = placeProbe({ x: x / width, y: 0.5 }, { width, height })
      assert.ok(box.left >= 6 && box.left + box.w <= width - 6)
      assert.ok(x <= box.left - 15 || x >= box.left + box.w + 15)
    }
  }
  for (const width of [748, 812, 1080, 1440]) {
    for (let a = 0; a <= width; a += 21) {
      for (let b = 0; b <= width; b += 32) {
        const left = pinOffset({ x: b / width, from: { x: a / width } }, width)
        const right = left + 332
        assert.ok(left >= 12 && right <= width - 12)
        assert.ok(left - b >= 21 || b - right >= 21)
        if (Math.min(a, b) > 374 || Math.max(a, b) < width - 374) {
          assert.ok(left >= Math.max(a, b) + 21 || right <= Math.min(a, b) - 21)
        }
      }
    }
  }
})

test('Arrow keys address source pixels, anchor a line, cancel cleanly and preserve drag order', () => {
  const aim = new ProbeAim()
  const grid = { width: 53, height: 37 }
  const previous = aim.point
  const anchor = aim.key('Enter', true, grid)
  assert.notEqual(anchor, previous)
  assert.deepEqual(anchor.from, { x: 0.5, y: 0.5 })
  const p = aim.key('ArrowLeft', true, grid)
  assert.equal(tileAt(p, grid).x, 16)
  assert.equal(aim.key('ArrowUp', false, grid).y, 17.5 / 37)
  const end = aim.key('Enter', false, grid)
  assert.equal(end.commit, true)
  const line = alongRamp(end)
  assert.deepEqual(line[0], anchor.from)
  assert.deepEqual(line[4], { x: end.x, y: end.y })
  assert.deepEqual(line.map((point) => tileAt(point, grid).x), [26, 24, 21, 19, 16])
  aim.reset()
  aim.key('Enter', true, grid)
  for (let n = 0; n < 20; n++) aim.key('ArrowRight', true, grid)
  assert.equal(tileAt(aim.point, grid).x, grid.width - 1)
  assert.equal(aim.key('Escape', false, grid).from, undefined)
  assert.equal(aim.key('Escape', false, grid), undefined)
  assert.deepEqual(aim.key('Home', false, grid), { x: 0.5, y: 0.5 })
})

test('A single touch owns a drag. Tap jitter, cancellation and capture loss produce no accidental ramps', () => {
  const aim = new ProbeAim()
  const captures = []
  const currentTarget = {
    getBoundingClientRect: () => ({ left: 12, top: 30, width: 320, height: 480 }),
    focus: () => {},
    setPointerCapture: (id) => captures.push(id),
  }
  const send = (type, clientX = 92, clientY = 150, pointerId = 2, timeStamp = 0) => aim.pointer({
    currentTarget, type, timeStamp, pointerId, pointerType: 'touch', isPrimary: pointerId === 2, button: 0, clientX, clientY,
  })
  assert.deepEqual(send('pointerdown'), { x: 0.25, y: 0.25 })
  assert.equal(send('pointerdown', 22, 88, 3), undefined)
  assert.deepEqual(captures, [2])
  assert.equal(send('pointermove', 93, 152).from, undefined)
  assert.equal(send('pointerup', 93, 152).commit, true)
  assert.equal(send('lostpointercapture'), undefined)
  send('pointerdown')
  assert.deepEqual(send('pointermove', 499, 640), { x: 1, y: 1, from: { x: 0.25, y: 0.25 } })
  assert.equal(send('pointerleave'), undefined)
  assert.equal(send('pointercancel').from, undefined)
  assert.equal(send('pointerup'), undefined)
  send('pointerdown')
  send('pointermove', 300, 200)
  assert.equal(send('lostpointercapture').commit, undefined)
  assert.equal(send('pointerleave'), null)
  send('pointerdown')
  send('pointermove', 94, 151, 2, 160)
  assert.equal(send('pointermove', 257, 389, 2, 400).from, undefined)
  assert.equal(send('pointerup', 257, 402, 2, 430).from, undefined)
  send('pointerdown')
  assert.ok(send('pointermove', 260, 200, 2, 100).from)
  assert.ok(send('pointerup', 272, 211, 2, 950).from)
})

test('A single stop, five-stop ramp and an isolated zone share editable palette rules', () => {
  const base = { ...m.gradeDefaults, palette2Omit: true, palette2Position: 17.7, zoneSkyPalette: 22, zonePropsBlend: 68 }
  const stop = m.paletteEdit(base, true, m.palettePatch(2, '#438234'), 2)
  assert.equal(stop.palette2Omit, false)
  assert.equal(stop.palette2Position, undefined)
  assert.equal(stop.paletteAmount, undefined)
  const line = ['#183929', '#a2173f', '#f77710', '#87fde1', '#c69acd']
  const palette = { ...base, ...m.paletteEdit(base, false, m.probePalette(line)) }
  assert.deepEqual(m.stops.map((id) => m.paletteHex(palette, id)), line)
  assert.deepEqual(m.stops.map((id) => palette['palette' + id + 'Position']), [0, 25, 50, 75, 100])
  assert.equal(palette.paletteAmount, 70)
  assert.equal(palette.zoneSkyPalette, base.zoneSkyPalette)
  for (const zone of m.zones) {
    for (const colors of [line.slice(2, 3), line]) {
      const scene = { ...base, ...m.probePalette(colors, zone) }
      for (const target of m.zones) {
        assert.equal(scene['zone' + target + 'Palette'], target === zone ? 100 : 0)
        assert.equal(scene['zone' + target + 'Blend'], base['zone' + target + 'Blend'])
        assert.equal(scene['zone' + target + 'Eq'], base['zone' + target + 'Eq'])
      }
      const visible = m.sortedStops(scene).map((id) => m.paletteHex(scene, id))
      assert.deepEqual(visible, colors.length > 1 ? colors : [colors[0], colors[0]])
    }
  }
  assert.equal(m.probePalette(['bogus'], 'Pool'), undefined)
  assert.equal(m.probePalette(line.slice(0, 4)), undefined)
})

test('Point and ramp reuse one readback allocation and submit one dispatch each, independent of resolution', async () => {
  const device = deviceForAudit()
  const display = device.createTexture({ size: [16384, 9216], format: 'rgba16float' })
  const scene = device.createTexture({ size: [8192, 4608], format: 'rgba16float' })
  const depth = device.createTexture({ size: [8192, 4608], format: 'depth32float' })
  const grid = { n: 1, current: device.createBuffer({ size: 16, usage: GPUBufferUsage.STORAGE }) }
  const s = m.preset(0), rig = new m.CameraRig(), sim = new m.Simulation()
  rig.frame(s)
  rig.update(16 / 9, s.fov, 0, s)
  const live = device.log.live
  const probe = new m.PixelProbe(device)
  let submits = 0, maps = 0, unmaps = 0
  device.queue.submit = (commands) => {
    assert.equal(commands.length, 1)
    submits++
  }
  const bytes = (count) => 32 + 2 * count * 11 * 256
  const readback = probe.result
  assert.equal(readback.size, bytes(5))
  assert.equal(readback.usage, GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST)
  readback.unmap = () => {
    readback.mapState = 'unmapped'
    unmaps++
  }
  for (const count of [1, 5, 5, 1]) {
    device.log.copies.length = 0
    const before = submits
    readback.mapAsync = async (mode, start, size) => {
      assert.equal(mode, GPUMapMode.READ)
      assert.equal(start, 0)
      assert.equal(size, bytes(count))
      assert.equal(submits, before + 1)
      readback.mapState = 'mapped'
      maps++
    }
    const point = { x: 1, y: 0 }
    if (count === 5) point.from = { x: 0, y: 1 }
    const pending = probe.read(point, display, depth, scene, grid, rig, s, sim)
    assert.equal(probe.busy, true)
    await pending
    assert.equal(probe.busy, false)
    assert.equal(submits, before + 1)
    assert.equal(maps, submits)
    assert.equal(unmaps, maps)
    assert.equal(device.log.copies.length, 2 * count)
    assert.equal(device.log.dispatches.length, submits)
    assert.deepEqual(device.log.dispatches.at(-1), ['pick', 1])
    assert.equal(device.log.peak, live + 2)
  }
  readback.mapAsync = async () => { throw Error('Interrupted') }
  await assert.rejects(probe.read({ x: 0, y: 0 }, display, depth, scene, grid, rig, s, sim), /Interrupted/)
  assert.equal(probe.busy, false)
  assert.equal(unmaps, maps)
  probe.destroy()
  assert.equal(device.log.live, live)
})

test('Foliage, wildlife, sculptures, fire and structures select their own grade zones', () => {
  const s = m.preset(0)
  for (const [zone, ids] of Object.entries({
    Spray: [109],
    Plants: [11, 12, 13, 17, 18, 19, 20, 21, 22, 23, 24, 25, 27, 28, 29, 34, 35, 36, 37, 95],
    Props: [41, 42, 43, 44, 45, 46, 47, 51, 52, 56, 57, 61, 62, 63, 81, 82, 98, 100, 103, 104, 105, 106, 107, 108],
    Stone: [85, 86, 87, 88, 89, 90, 91, 92, 94, 96, 97, 99, 102],
  })) {
    for (const id of ids) {
      assert.ok(m.identify(id, s)?.label, 'Unidentified tag ' + id)
      assert.equal(m.zoneForTag(id), zone, 'Wrong zone for tag ' + id)
    }
  }
})

test('Falls on a rock slope are falls down to the pool, and the dry rock beside them is stone', async () => {
  for (const name of ['Sable Falls', 'Mosquito Falls', 'Chapel Falls']) {
    const { s, output, rig, sim, renderer } = setup(m.preset(m.presets.findIndex((p) => p.name === name)))
    renderer.render(output, rig, sim, s, 0)
    const { flow: { profile }, levels: { data } } = renderer.slide, lane = (row, i) => data.subarray(lanesAt + 8 * (row * slideLanes + i))
    const { width, height } = renderer.images.depth, eye = rig.camera.position
    /** The pixel that shows this place of the rock, and the stone behind it. Nothing if other rock hides it. */
    const seen = (x, y) => {
      const wanted = new Vector3(x, y, rockOut(profile, x, y)), at = wanted.clone().project(rig.camera)
      const across = (Math.floor((at.x + 1) / 2 * width) + .5) / width, down = (Math.floor((1 - at.y) / 2 * height) + .5) / height
      if (Math.abs(2 * across - 1) > 1 || Math.abs(2 * down - 1) > 1) return undefined
      const ray = new Vector3(2 * across - 1, 1 - 2 * down, 1).unproject(rig.camera).sub(eye).normalize()
      const open = (far) => {
        const p = eye.clone().addScaledVector(ray, far)
        return p.z - rockOut(profile, p.x, p.y)
      }
      let far = eye.distanceTo(wanted) - 1.5
      while (open(far) > 0) far += .01
      let near = far - .01
      for (let i = 0; i < 20; i++) {
        const middle = (near + far) / 2
        if (open(middle) > 0) near = middle
        else far = middle
      }
      const stone = eye.clone().addScaledVector(ray, far)
      return stone.distanceTo(wanted) < .05 ? { x: across, y: down, z: stone.project(rig.camera).z } : undefined
    }
    /** What the Probe says there. */
    const at = async ({ x, y, z }) => {
      const asked = renderer.inspect({ x, y }, output, rig, s, sim)
      const { result } = renderer.probe, plain = result.getMappedRange
      // The water leaves the depth and the mark of the stone behind it. No pool is there.
      result.getMappedRange = () => {
        const bytes = new ArrayBuffer(result.size)
        new Float32Array(bytes).set([z, 0, 0, -1, 1])
        return bytes
      }
      const { zone, audio } = await asked
      result.getMappedRange = plain
      return [zone, audio].join()
    }
    // The stone is drawn wet or dry by how far each of its places is from the water, in metres.
    const { vertices } = renderer.slide.mesh, stone = Array.from({ length: vertices.length / 8 }, (_, i) => vertices.subarray(8 * i, 8 * i + 8))
    const wet = [], dry = []
    for (let y = .2; y < 5.6; y += .3) {
      let row = 0
      while (lane(row, slideLanes >> 1)[1] > y) row++
      const all = Array.from({ length: slideLanes }, (_, i) => lane(row, i)), inner = all.filter((_, i) => i > 1 && i < slideLanes - 2 && [i - 1, i, i + 1].every((k) => all[k][5] > 0))
      const [x, high] = inner.reduce((a, b) => b[5] > a[5] ? b : a), water = seen(x, high)
      if (water) wet.push([y.toFixed(1), await at(water)].join())
      for (const side of [-1, 1]) for (const [px, py] of stone.filter((v) => (v[0] - x) * side > 0 && Math.abs(v[1] - y) < .05 && v[7] > .4 && v[7] < .6)) {
        const place = seen(px, py)
        if (!place) continue
        dry.push([px.toFixed(1), py.toFixed(1), await at(place)].join())
        break
      }
    }
    assert.ok(wet.length > 5 && dry.length > 5, `${name}: ${wet.length} wet and ${dry.length} dry places in sight`)
    assert.deepEqual(wet.filter((said) => !said.endsWith('Sheet,Falls')), [], `${name}, water`)
    assert.deepEqual(dry.filter((said) => !said.endsWith('Stone,')), [], `${name}, dry rock`)
    renderer.destroy()
  }
})

// Optional Dawn run through the production PixelProbe against independently
// authored textures. The Chrome test checks the final live rendering.
if (process.env.CASCADE_DAWN) {
  test('WebGPU reads both grids, aperture edges, HDR, object IDs and coverage in one submission', async () => {
    const { gpu, globals } = nativeGpu(['backend=vulkan'])
    const device = await (await gpu.requestAdapter()).requestDevice()
    const { GPUTextureUsage: T, GPUBufferUsage: B, GPUMapMode } = globals
    const saved = Object.fromEntries(['GPUTextureUsage', 'GPUBufferUsage', 'GPUMapMode'].map((k) => [k, globalThis[k]]))
    Object.assign(globalThis, { GPUTextureUsage: T, GPUBufferUsage: B, GPUMapMode })
    device.pushErrorScope('validation')
    const probe = new m.PixelProbe(device)
    try {
      const texture = (w, h, format, sample) => {
        const image = device.createTexture({
          size: [w, h], format, usage: T.COPY_SRC | T.COPY_DST | T.TEXTURE_BINDING,
        })
        const pixels = Array.from({ length: w * h }, (_, i) => sample(i % w, Math.floor(i / w))).flat()
        const data = format === 'rgba16float' ? Uint16Array.from(pixels, DataUtils.toHalfFloat) : Uint8Array.from(pixels)
        device.queue.writeTexture({ texture: image }, data, { bytesPerRow: w * 4 * data.BYTES_PER_ELEMENT }, [w, h])
        return image
      }
      const display = texture(17, 11, 'bgra8unorm', (x, y) => [51, y * 23, x * 15, 255])
      const white = texture(17, 11, 'rgba16float', () => [2, 0.5, 0.25, 1])
      const scene = texture(9, 6, 'rgba16float', (x, y) => [2, 0.5, y / 8, [17, 95, 42, 63, 0.75, 1, 23, 43, 41][x]])
      const masks = {
        dry: texture(9, 6, 'rgba8unorm', () => [0, 0, 102, 255]),
        wet: texture(9, 6, 'rgba8unorm', () => [0, 0, 153, 255]),
      }
      const depth = device.createTexture({
        size: [9, 6], format: 'depth32float', usage: T.RENDER_ATTACHMENT | T.TEXTURE_BINDING,
      })
      const cmd = device.createCommandEncoder()
      cmd.beginRenderPass({
        colorAttachments: [],
        depthStencilAttachment: { view: depth.createView(), depthClearValue: 0.9, depthLoadOp: 'clear', depthStoreOp: 'store' },
      }).end()
      device.queue.submit([cmd.finish()])
      const grid = { n: 1, current: device.createBuffer({ size: 16, usage: B.STORAGE }) }
      const s = m.preset(0), rig = new m.CameraRig(), sim = new m.Simulation()
      rig.frame(s)
      rig.update(17 / 11, s.fov, 0, s)
      const read = (p, out = display, coverage) => probe.read(p, out, depth, scene, grid, rig, s, sim, coverage)
      const pending = read({ x: 1, y: 0.5, from: { x: 0, y: 0.5 } })
      assert.equal(probe.busy, true)
      const r = await pending
      assert.equal(probe.busy, false)
      assert.equal(r.label, 'Macaw')
      assert.equal(r.zone, 'Props')
      assert.ok(r.world.every(Number.isFinite))
      assert.deepEqual(r.image.Display.map(({ x }) => x), [0, 4, 8, 12, 16])
      assert.deepEqual(r.image.Scene.map(({ x }) => x), [0, 2, 4, 6, 8])
      assert.deepEqual(r.image.Display.map((tile) => measure(tile, 1).hex),
        ['#007333', '#3c7333', '#787333', '#b47333', '#f07333'])
      assert.deepEqual(measure(r.image.Scene[0], 1).rgb, [2, 0.5, 3 / 8])
      assert.equal(measure(r.image.Scene[0], 9).count, 30)
      const fern = await read({ x: 0, y: 0 }, white)
      assert.equal(fern.label, 'Fern')
      assert.equal(fern.zone, 'Plants')
      assert.equal(fern.hex, '#ff8040')
      assert.equal(measure(fern.image.Scene[0], 1).hex, '#ff8900')
      const falls = await read({ x: 0.5, y: 0.5 })
      assert.equal(falls.zone, 'Sheet')
      const covered = await read({ x: 0.5, y: 0.5 }, display, masks)
      assert.equal(covered.zone, 'Spray')
      assert.deepEqual(covered.materials, [{ zone: 'Spray', amount: 0.6 }, { zone: 'Plants', amount: 0.4 }])
      assert.equal(measure(r.image.Display[4], 1).hex, '#f07333', 'new reads must not change a pin')
      // A ramp is straight on the display, curved in the source. Sample
      // each stop separately and unproject the picked scene texel centre.
      Object.assign(s, { lensProfile: '17 mm Ultra wide', lensCharacter: 200,
        bubbleRadius: 38, bubbleScale: 2.5, bubbleX: 50, bubbleY: 50,
        frameRadius: 5, frameY: 2, path: 'Manual', intro: 0, breath: 0 })
      rig.frame(s)
      rig.update(17 / 11, s.fov, 0, s)
      const request = { x: .89, y: .5, from: { x: .1, y: .5 }, commit: true }
      const points = alongRamp(request)
      const plain = points.map(p => tileAt(p, scene).x)
      const mapped = points.map(p => tileAt(rig.scenePoint(p), scene).x)
      assert.notDeepEqual(mapped, plain)
      const warped = await read(request)
      assert.deepEqual(warped.image.Display.map(tile => tile.x), points.map(p => tileAt(p, display).x))
      assert.deepEqual(warped.image.Scene.map(tile => tile.x), mapped)
      const projected = new Vector3(...warped.world).project(rig.camera)
      assert.ok(Math.abs((projected.x + 1) * .5 * scene.width - (mapped.at(-1) + .5)) < .001)
      assert.equal(warped.closeup.lensProfile, '100 mm Macro')
      rig.inspectingMask = true
      const mask = await read(request)
      assert.deepEqual(mask.image.Scene.map(tile => tile.x), plain)
      rig.inspectingMask = false
      s.bars = true
      const bar = await read({ x:.43, y:.04, commit:true })
      assert.equal(bar.world, undefined)
      assert.equal(await device.popErrorScope(), null)
    } finally {
      probe.destroy()
      device.destroy()
      Object.assign(globalThis, saved)
    }
  })
}

test('no two shaders write the same material number, so the Probe names each thing', async () => {
  const owners = new Map()
  for (const name of (await readdir('packages/waterfall-core/src/gpu')).filter((name) => name.endsWith('.wgsl'))) {
    // The coat and the head of a deer are the same animal.
    const file = name.startsWith('deer') ? 'deer.wgsl' : name
    for (const [, tag] of (await readFile(`packages/waterfall-core/src/gpu/${name}`, 'utf8')).matchAll(/gradeSample\([^;]*?,\s*(\d+)\.\)\s*,\s*Z_/g)) {
      // 0 and 1 are how much an effect covers.
      if (tag < 2) continue
      assert.equal(owners.get(tag) ?? file, file, `${tag} is in ${file} and ${owners.get(tag)}`)
      owners.set(tag, file)
    }
  }
  assert.ok(owners.size > 15)
  assert.deepEqual(['39', '41', '115', '116', '118'].map((tag) => owners.get(tag)), ['pond.wgsl', 'macaw.wgsl', 'poppy.wgsl', 'roof-shift.wgsl', 'deer.wgsl'])
  const s = m.preset(0)
  assert.equal(m.identify(115, s).label, 'Poppy')
  assert.equal(m.identify(116, s).label, 'Roof worker')
  assert.equal(m.zoneForTag(116), 'Props')
  assert.equal(m.identify(118, s).label, 'Deer')
  assert.equal(owners.get('124'), 'horse.wgsl')
  assert.equal(m.identify(124, s).label, 'Horse')
  assert.equal(m.zoneForTag(124), 'Props')
  assert.equal(m.identify(119, s).label, 'Christmas decoration')
  assert.equal(m.identify(120, s).label, 'Christmas tree')
  assert.equal(m.identify(121, s).label, 'Redwood')
  assert.equal(m.zoneForTag(121), 'Plants')
})
