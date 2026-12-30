import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m } from './gpu-commands.mjs'
import { studio, differs, pixels, width, height } from './picture-studio.mjs'

const when = { skip: !process.env.CASCADE_DAWN, timeout: 120000 }
const steps = { slideRun: 3.2, slideSteps: 3, slideLedge: .6, slideRound: .55, slideGather: .3, lip: 1.2 }
test('Upper Whitewater stays wet across the lip and down to its first shelf', when, async () => {
  const w = await studio('Upper Whitewater Falls', {
    framePitch: 12, frameYaw: 0, frameRadius: 6, frameY: 6.1, frameZ: -2.8, spray: 0, mist: 0,
  })
  try {
    // Compare the sheet with the same rock at the same time. The river and
    // the first landing can both be wet even when the drop between is hidden.
    await w.draw()
    const wet = await w.draw()
    w.renderer.slide.drawWater = () => {}
    const bare = await w.draw(), rows = new Uint16Array(height)
    for (const i of differs(wet, bare))
      if (Math.abs(i % width - width / 2) < 90) rows[Math.floor(i / width)]++
    for (let y = 116; y <= 180; y++) assert.ok(rows[y] > 45, `row ${y} shows only ${rows[y]} pixels of water`)
  } finally { w.end() }
})

test('grain and lichen change the lake cliff independently and leave basalt alone', when, async () => {
  // Fill the frame with the dry wall. Both dials should still show detail
  // with the studio's flat gray texture maps.
  const w = await studio('Looking Glass Falls', {
    region: 'Lake cliff', frameX: 1.5, frameY: 4, frameZ: -3, frameYaw: 0, framePitch: 0, frameRadius: 5.6, fov: 43,
    sun: 140, flow: 0, spray: 0, mist: 0, foliage: false, mossCover: 0, cliffGrain: 0, cliffLichen: 0,
  })
  try {
    await w.draw()
    const bare = await w.draw(), grain = await w.draw({ cliffGrain: 100 }), lichen = await w.draw({ cliffLichen: 100 })
    const textured = differs(grain, bare, 3).length, covered = differs(lichen, bare, 3).length
    assert.ok(textured > .04 * pixels.length, `${textured} pixels of grain`)
    assert.ok(covered > .01 * pixels.length, `${covered} pixels of lichen`)
    assert.ok(differs(grain, lichen, 3).length > .01 * pixels.length, 'the two dials have distinct effects')

    const gorge = { region: 'Basalt gorge' }
    await w.draw(gorge)
    const basalt = await w.draw(gorge)
    for (const key of ['cliffGrain', 'cliffLichen'])
      assert.equal(differs(basalt, await w.draw({ ...gorge, [key]: 100 }), 0).length, 0, key)
  } finally { w.end() }
})

test('a scene looks as before once its slide is off again, spray on a rock included', when, async () => {
  const w = await studio('Jade Monsoon')
  try {
    const before = await w.draw()
    assert.ok(differs(await w.draw(steps), before).length > .05 * pixels.length)
    assert.equal(differs(await w.draw(), before, 0).length, 0)
  } finally { w.end() }
})

test('the drawn lanes glide when the flow jumps, and stand still in a pause', when, async () => {
  const w = await studio('Through the Ferns', steps)
  try {
    const level = (flow) => m.levelOf(flow), shown = () => w.renderer.slide.levels.place
    await w.draw({ flow: 4 })
    assert.equal(shown(), level(4))
    w.sim.time += 1 / 60
    await w.draw({ flow: 16 })
    assert.ok(shown() > level(4) && shown() < level(4) + .1, `${shown()}`)
    const paused = await w.draw({ flow: 16 })
    assert.equal(differs(await w.draw({ flow: 16 }), paused, 0).length, 0)
  } finally { w.end() }
})

test('water that hangs clear of the stone lies over the pool behind it', when, async () => {
  const w = await studio('Through the Ferns', { ...steps, slideRun: 2.4, slideSteps: 2, slideLedge: .4, slideRound: .2, slideBulge: 1.4, slideCut: .6 })
  try {
    const seen = await w.draw(), { levels } = w.renderer.slide
    assert.ok(levels.clear)
    Object.defineProperty(levels, 'clear', { get: () => false, set() {} })
    const covered = await w.draw(), front = differs(seen, covered)
    assert.ok(front.length > 300, `${front.length} pixels of water in front of the pool`)
    const light = (data) => front.reduce((sum, i) => sum + data[4 * i] + data[4 * i + 1] + data[4 * i + 2], 0) / front.length / 3
    assert.ok(light(seen) > light(covered) + 12, `${light(seen)} over ${light(covered)}`)
    assert.ok(Math.min(...front) > .4 * width * height, 'only at the foot')
  } finally { w.end() }
})

test('the dials that rest on a slide change nothing there', when, async () => {
  const w = await studio('Through the Ferns', { ...steps, fallBands: 5, fallGap: .4 }), { controls, slideIdles } = m
  try {
    // The reflections and the mist take a few frames to settle.
    for (let i = 0; i < 4; i++) await w.draw()
    const still = await w.draw()
    // All dials see the same slide. Copying the whole world per dial is quadratic.
    const slide = { ...m.defaults, slideRun: 3 }
    const resting = Object.keys(controls).filter((key) => slideIdles(key, slide))
    assert.ok(resting.length > 10)
    for (const key of resting) for (const end of controls[key].slice(1, 3))
      // Wave still moves a loose drop or two.
      assert.ok(differs(await w.draw({ [key]: end, ...(key.startsWith('laminarR') ? { laminar: 100 } : {}) }), still, 0).length < 10, `${key} ${end}`)
    // This one moves the foam at the foot, and the jets still follow a free fall.
    assert.ok(differs(await w.draw({ fallStrength: 2 }), still).length > 100)
    assert.ok(!slideIdles('fallBend', { ...slide, jetSpray: 40 }))
  } finally { w.end() }
})

test('a later picture keeps real buffer flags when the first studio closes', when, async () => {
  const previous = globalThis.GPUBufferUsage
  const first = await studio('Through the Ferns')
  const flags = globalThis.GPUBufferUsage
  let second
  try {
    second = await studio('Through the Ferns')
  } finally { first.end() }
  try {
    assert.equal(globalThis.GPUBufferUsage, flags)
    const { device } = second.renderer
    device.pushErrorScope('validation')
    const sample = device.createBuffer({ size: 4, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.VERTEX })
    try {
      device.queue.writeBuffer(sample, 0, new Uint32Array([1]))
      await device.queue.onSubmittedWorkDone()
    } finally { sample.destroy() }
    assert.equal(await device.popErrorScope(), null)
  } finally { second.end() }
  assert.equal(globalThis.GPUBufferUsage, previous)
})

test('mist rises where a slide meets the pool, and dry rock beside it stays clear', when, async () => {
  const w = await studio('Through the Ferns', { ...steps, slideRun: .8, mistOpacity: 1 })
  try {
    for (let i = 0; i < 4; i++) await w.draw()
    const mist = differs(await w.draw(), await w.draw({ mistOpacity: 0 }), 6), { x, half } = w.renderer.slide.flow.foot
    const p = w.camera.camera.position.clone(), seen = (at) => (p.set(...at).project(w.camera.camera).x + 1) / 2 * width
    const z = w.renderer.slide.flow.foot.z, left = seen([x - half - .8, .3, z]), right = seen([x + half + .8, .3, z])
    const beside = mist.filter((i) => i % width < left || i % width > right)
    assert.ok(mist.length > 100 && beside.length < .05 * mist.length, `${beside.length} of ${mist.length} pixels of mist lie beside the water`)
  } finally { w.end() }
})

test('liquid metal on a slide mirrors smoothly', when, async () => {
  // A floating sphere and its hanging drops cover part of the sample below.
  // Measure the bands on the slide itself.
  const w = await studio('Nickel Orchard', { ...steps, slideGather: .1, orbCount: 0 })
  try {
    // Its beds mirror the sky and the ground by turns, in bands across the
    // water. A ring around every grain turned the color as often across them.
    const data = await w.draw(), hue = (x, y) => data[4 * (y * width + x)] - data[4 * (y * width + x) + 2]
    let across = 0, down = 0
    for (let y = 60; y < 117; y++) for (let x = 214; x < 265; x++) {
      across += Math.abs(hue(x + 1, y) - hue(x, y))
      down += Math.abs(hue(x, y + 1) - hue(x, y))
    }
    assert.ok(down > 20000 && across < .62 * down, `${(across / down).toFixed(6)}`)
  } finally { w.end() }
})

test('a rock rises under a hand at once, and the worker brings its land later', when, async () => {
  const w = await studio('Through the Ferns'), { renderer } = w, { landscapes } = m, { read, request } = landscapes
  const scene = (patch) => m.validateSettings({ ...m.preset(m.presets.findIndex((p) => p.name === 'Through the Ferns')), quality: 'High', ...patch })
  let built = 0, busy = true
  try {
    const free = await w.draw()
    landscapes.read = (...given) => { built++; return read.apply(landscapes, given) }
    landscapes.request = () => () => busy
    // The part of the lab that chooses what to draw, over a real stage and renderer.
    const stage = new m.Stage()
    stage.attach(renderer)
    const parts = { ready: true, stage, rock: new m.SlideDrag(), settings: scene({}), onStats() {}, waitingForScene: undefined, capture: undefined, following: undefined, dirty: false }
    const lab = Object.create(m.Lab.prototype, Object.fromEntries(Object.entries(parts).map(([key, value]) => [key, { value, writable: true }])))
    const turn = (patch) => { const before = lab.settings; lab.settings = scene(patch); lab.follow(before); return lab.settingsToDraw() }
    assert.equal(turn(steps), lab.settings, 'the new rock, not the scene before it')
    assert.ok(renderer.keepsLand)
    const early = await w.draw(steps)
    assert.equal(built, 0, 'no land is built in this frame')
    assert.ok(differs(early, free).length > .05 * pixels.length)
    busy = false
    landscapes.request = () => undefined
    assert.equal(lab.settingsToDraw(), lab.settings)
    assert.ok(!renderer.keepsLand)
    await w.draw(steps)
    assert.equal(built, 1, 'then the land with its stones at rest comes in')
    // Any other land still waits, and the scene before it stays.
    busy = true
    landscapes.request = () => () => busy
    const stands = lab.settings
    assert.equal(turn({ ...steps, terrainSeed: 5 }), stands)
    assert.ok(!renderer.keepsLand)
  } finally {
    Object.assign(landscapes, { read, request })
    w.end()
  }
})

/** Which share of the slide's stone two pictures show differently, that far from the water in metres. */
function stoneChanged(w, a, b, from, to) {
  const changed = new Set(differs(a, b)), seen = new Set(), p = w.camera.camera.position.clone(), { mesh: { vertices } } = w.renderer.slide
  for (let k = 0; k < vertices.length; k += 8) {
    if (vertices[k + 7] < from || vertices[k + 7] > to || vertices[k + 1] < .3 || vertices[k + 5] < .5) continue
    p.set(...vertices.subarray(k, k + 3)).project(w.camera.camera)
    if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1) seen.add(Math.floor((1 - p.y) / 2 * height) * width + Math.floor((p.x + 1) / 2 * width))
  }
  assert.ok(seen.size > 300, `${seen.size} pixels`)
  return [...seen].filter((i) => changed.has(i)).length / seen.size
}
for (const [land, patch] of [['a gorge', {}], ['a lake cliff, whose own stone lies just behind it', { region: 'Lake cliff' }]])
  test(`moss covers the rock of a slide up to the water, in ${land}`, when, async () => {
    const w = await studio('Through the Ferns', { ...steps, ...patch, sun: 140, elevation: 42, foliage: false, mossCover: 2, mossHang: .5, mossStalks: 1 })
    try {
      const grown = async (change) => {
        let last
        do last = await w.draw({ mossKind: 'Wild mix', ...change })
        while (w.renderer.objects.moss.growing)
        return last
      }
      // Dry moss leaves out the flat paint and the wet skin, so all that differs is what has a body.
      const bare = await w.draw({ mossCover: 0 }), dry = await grown({ mossDry: 1 })
      const wet = stoneChanged(w, dry, bare, 0, 0), beside = stoneChanged(w, dry, bare, .5, 1.2)
      assert.ok(wet < .03 && beside > .6, `${wet.toFixed(3)} of the water and ${beside.toFixed(3)} of the stone beside it changed`)
    } finally { w.end() }
  })

test('the color controls of the zones reach the water of a slide and its spray', when, async () => {
  // Real spray and no stain: only the zones change between the pictures.
  const w = await studio('Through the Ferns', { ...steps, spray: 100, leafFall: 0 })
  const mean = (picture, among) => [0, 1, 2].map((c) => among.reduce((sum, i) => sum + picture[4 * i + c], 0) / among.length)
  const spread = (color) => Math.max(...color) - Math.min(...color)
  try {
    const plain = await w.draw(), dry = await w.draw({ flow: 0 }), noSpray = await w.draw({ spray: 0 })
    const milk = differs(plain, dry, 60)
    assert.ok(milk.length > 2000, `${milk.length} pixels of water`)
    const blue = await w.draw({ zoneSheetCrayon: 100, zoneSheetCrayonHue: 240, zoneSheetCrayonSaturation: 90, zoneSheetCrayonLightness: 50 })
    const [r, , b] = mean(blue, milk)
    assert.ok(b > r + 40, `blue wax gives ${r.toFixed()} red and ${b.toFixed()} blue`)
    const gray = await w.draw({ zoneSheetCrayon: 100, zoneSheetCrayonHue: 240, zoneSheetCrayonSaturation: 90, zoneSheetCrayonLightness: 50, zoneSheetSaturation: -100 })
    assert.ok(spread(mean(gray, milk)) < .3 * spread(mean(blue, milk)), 'without saturation the wax is gray')
    const dark = await w.draw({ zoneSheetBrightness: -2 })
    assert.ok(mean(dark, milk)[1] < .75 * mean(plain, milk)[1], 'two stops darker')
    // Its spray belongs to the zone of all spray, and the stone stays as it is.
    const drops = differs(plain, noSpray, 30), green = await w.draw({ zoneSprayCrayon: 100, zoneSprayCrayonHue: 120, zoneSprayCrayonSaturation: 100, zoneSprayCrayonLightness: 40 })
    assert.ok(drops.length > 60, `${drops.length} pixels of spray`)
    assert.ok(mean(green, drops)[1] - mean(green, drops)[0] > mean(plain, drops)[1] - mean(plain, drops)[0] + 10, 'green spray')
    const water = new Set(differs(plain, dry, 0))
    // Here and there water has the very color of the stone below it.
    assert.ok(differs(dark, plain, 1).filter((i) => !water.has(i)).length < 5, 'nothing but water darkens')
  } finally { w.end() }
})
