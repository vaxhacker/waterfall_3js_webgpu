import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate as settled } from 'node:timers/promises'
import { m, setup, deviceForAudit } from './gpu-commands.mjs'

const tour = {
  cues: [m.cue('Victoria Falls', 6), m.cue('Blue Until Morning', 6)],
  loop: true,
}
const point = (index, offset) => ({ tour, index, offset })

test('scrub redraws both clocks, reuses the two sides of a cut and leaves the player untouched', async () => {
  const { device, maps, output, s, renderer, sim } = setup()
  const terrain = sim.terrain
  const display = new m.SpatialDisplay(device)
  const seen = []
  const worker = {
    async build(settings) {
      seen.push(m.fieldKey(settings))
      return m.prepare(settings, true)
    },
  }
  const budget = new m.DeviceBudget()
  const scrub = new m.TourScrub(budget, s, false, undefined, worker)
  const draw = async (index, offset) => {
    scrub.pending = point(index, offset)
    for (let i = 0; i < 3 && !scrub.prepare(); i++) await settled()
    const view = display.prepare(output, budget.limits, 896)
    assert.deepEqual([view.image.width, view.image.height], [896, 504])
    scrub.draw(renderer, output, device, view)
    assert.equal(scrub.pending, undefined)
    const age = offset + (index ? m.transitionDuration(tour.cues[index - 1]) : 0)
    assert.equal(scrub.stage.sim.signalTime, age)
    assert.equal(scrub.stage.camera.arrival, age)
    assert.equal(device.log.draws.at(-1)[1], 'spatialFS')
  }
  await draw(0, 1.75)
  const opening = scrub.stage.sim.terrain
  await draw(0, 6.5)
  assert.equal(scrub.stage.arriving.sim.signalTime, 0.5)
  const incoming = scrub.stage.arriving.sim.terrain
  assert.notEqual(incoming, opening)
  await draw(1, 1.25)
  assert.equal(scrub.stage.sim.terrain, incoming)
  await draw(0, 1.75)
  assert.equal(scrub.stage.sim.terrain, opening)
  await draw(0, 6.25)
  assert.equal(scrub.stage.arriving.sim.terrain, incoming)
  assert.equal(scrub.stage.arriving.sim.signalTime, 0.25)
  assert.equal(seen.length, 2)
  assert.equal(sim.terrain, terrain)
  assert.equal(sim.signalTime, 0)
  assert.equal(display.prepare(output, budget.limits), undefined)
  scrub.destroy()
  display.destroy()
  // The parent renderer lazily owns shared grid buffers until it closes.
  // A second gesture must not retain another set of private targets.
  const resident = device.log.live
  const again = new m.TourScrub(budget, s, false)
  again.pending = point(0, 6.5)
  assert.ok(again.prepare())
  again.draw(renderer, output, device)
  again.destroy()
  assert.equal(device.log.live, resident)
  renderer.destroy()
  maps.destroy()
  output.destroy()
  assert.equal(device.log.live, 0)
})

test('a new pointer sample supersedes a cold seek, Escape drops late worker results', async () => {
  const jobs = []
  const worker = {
    build(settings, signal) {
      return new Promise(resolve => jobs.push({ settings, signal, resolve }))
    },
  }
  const scrub = new m.TourScrub(new m.DeviceBudget(), m.preset(0), false, undefined, worker)
  scrub.pending = point(0, 1)
  assert.equal(scrub.prepare(), false)
  for (let i = 0; i < 20; i++) {
    scrub.pending = point(1, i / 10)
    assert.equal(scrub.prepare(), false)
  }
  assert.equal(jobs.length, 1)
  jobs[0].resolve(m.prepare(jobs[0].settings, true))
  await settled()
  assert.equal(scrub.prepare(), false)
  assert.equal(jobs.length, 2)
  assert.notEqual(m.fieldKey(jobs[0].settings), m.fieldKey(jobs[1].settings))
  scrub.pending = point(0, 0.5)
  assert.equal(scrub.prepare(), true, 'a resident shot need not wait for an unrelated mesh')
  scrub.destroy()
  assert.ok(jobs[1].signal.aborted)
  jobs[1].resolve()
  await settled()
  assert.equal(scrub.pending, undefined)
  assert.equal(scrub.prepare(), false)
})

test('a shot and the partner of its morph wait for the shaders of their land', async () => {
  const lands = []
  const worker = {
    async build(settings) {
      lands.push(m.fieldKey(settings))
      return m.prepare(settings, true)
    },
  }
  const scrub = new m.TourScrub(new m.DeviceBudget(), m.preset(0), false, undefined, worker)
  const ready = async (at) => {
    scrub.pending = at
    for (let i = 0; i < 4 && !scrub.prepare(); i++) await settled()
    return !!scrub.prepared
  }
  try {
    assert.equal(await ready(point(0, 6.5)), true)
    assert.equal(lands.length, 2)
    for (const [at, land] of [[point(0, 1.75), 0], [point(0, 6.5), 0], [point(0, 6.5), 1]]) {
      m.landscapes.shaders = (s) => m.fieldKey(s) === lands[land] ? Promise.resolve() : undefined
      assert.equal(await ready(at), false, `${at.offset} s, land ${land}`)
      m.landscapes.shaders = () => undefined
      assert.equal(await ready(at), true)
    }
  } finally {
    m.landscapes.shaders = () => undefined
    scrub.destroy()
  }
})

test('scrubbing scales portrait and landscape together and respects a stricter device cap', () => {
  const device = deviceForAudit()
  const display = new m.SpatialDisplay(device)
  for (const [w, h, scale, want] of [
    [2160, 3840, 100, [360, 640]],
    [3840, 2160, 100, [640, 360]],
    [960, 540, 50, [480, 270]],
    [320, 240, 100, undefined],
  ]) {
    const output = device.createTexture({ size: [w, h], format: 'rgba16float' })
    const pass = display.prepare(output, { renderScale: scale, sharpness: 25 }, 640)
    assert.deepEqual(pass && [pass.image.width, pass.image.height], want)
    output.destroy()
  }
  display.destroy()
  assert.equal(device.log.live, 0)
})

test('a blocked worker falls back only for the current target and cannot replay stale work', async () => {
  let requests = 0
  const blocked = {
    async build() {
      requests++
      throw Error('workers unavailable')
    },
  }
  const scrub = new m.TourScrub(new m.DeviceBudget(), m.preset(0), false, undefined, blocked)
  scrub.pending = point(0, 2)
  assert.equal(scrub.prepare(), false)
  await settled()
  scrub.pending = point(1, 1.5)
  assert.ok(scrub.prepare())
  assert.equal(scrub.prepared.sample.cue, tour.cues[1])
  assert.equal(scrub.terrain.recent.size, 1)
  scrub.pending = point(8, 0)
  assert.equal(scrub.prepare(), false)
  assert.equal(scrub.prepared, undefined)
  assert.equal(requests, 1)
  scrub.destroy()
})

test('a video exit scrubs in either direction with both unaltered worlds and no live stage changes', () => {
  const { device, maps, output, s, renderer, sim } = setup()
  const scrub = new m.TourScrub(new m.DeviceBudget(), s, false)
  const edited = { ...tour, cues: tour.cues.map(cue =>
    ({ ...cue, mode: 'Video transition', video: { name: 'Page peel' }, out: 1, in: 2 })) }
  for (const [index, seconds, progress] of [[0, 8, .75], [0, 6.5, .25], [1, 7, .5]]) {
    scrub.pending = { tour: edited, index, offset: seconds }
    assert.ok(scrub.prepare())
    const { base } = scrub.prepared.sample
    const frame = scrub.draw(renderer, output, device)
    assert.equal(frame.switcher.name, 'Page peel')
    assert.equal(frame.progress, progress)
    assert.equal(frame.settings, base)
    assert.equal(frame.swap, false)
    assert.equal(scrub.stage.arriving.sim.signalTime, seconds - 6)
    assert.equal(device.log.draws.at(-1)[1], 'deskFS')
    assert.equal(sim.signalTime, 0)
  }
  scrub.destroy()
  renderer.destroy()
  maps.destroy()
  output.destroy()
  assert.equal(device.log.live, 0)
})

test('the scrub monitor and canvas share a single fade after reconstruction, including a simultaneous live fade', () => {
  const { device, maps, output, s, renderer } = setup()
  const budget = new m.DeviceBudget()
  const scrub = new m.TourScrub(budget, s, false)
  const display = new m.SpatialDisplay(device)
  const show = { ...tour, fadeIn: 2, fadeOut: 2, loop: false }
  let picture
  scrub.screen = { hidden: true }
  scrub.monitor = { paint: (_device, image) => { picture = image; return true }, close() {} }
  for (const [index, offset, live, expected] of [[0, 1, .25, .5], [1, 5, .75, .75], [1, 1, 0, 0]]) {
    scrub.pending = { tour: show, index, offset }
    assert.ok(scrub.prepare())
    const view = display.prepare(output, budget.limits, 896)
    device.log.draws.length = 0
    scrub.draw(renderer, output, device, view, live)
    assert.equal(picture, expected ? output : view.image)
    assert.equal(device.log.draws.at(-1)[1], expected ? 'black' : 'spatialFS')
    const fades = device.log.draws.filter(([, fragment]) => fragment === 'black')
    assert.deepEqual(fades.map(draw => draw.at(-1)), expected ? [Math.round(expected * 65535)] : [])
  }
  scrub.destroy()
  display.destroy()
  renderer.destroy()
  maps.destroy()
  output.destroy()
  assert.equal(device.log.live, 0)
})

test('replaying a video exit reuses either side of the worker’s single cached landscape', async () => {
  let last
  const builds = []
  const worker = {
    cached: key => last?.key === key ? last.data : undefined,
    async build(settings) {
      const key = m.fieldKey(settings)
      builds.push(key)
      await settled()
      last = { key, data: m.prepare(settings, true) }
      return last.data
    },
  }
  const show = { ...tour, cues: tour.cues.map(c => ({ ...c, mode: 'Video transition', video: { name: 'Star' } })) }
  for (const expected of [2, 3, 4]) {
    const scrub = new m.TourScrub(new m.DeviceBudget(), m.preset(0), false, undefined, worker)
    try {
      scrub.pending = { tour: show, index: 0, offset: 6 }
      for (let i = 0; i < 4 && !scrub.prepare(); i++) await settled()
      assert.ok(scrub.prepared?.partner)
      assert.equal(builds.length, expected)
      assert.notEqual(builds.at(-2), builds.at(-1))
    } finally {
      scrub.destroy()
    }
  }
})

test('a video preview waits for its own rendered frame and releases cancelled ones', async t => {
  for (const [key, value] of Object.entries({
    window: { setTimeout }, matchMedia: () => ({ matches: false }), document: { hidden: false },
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key])
  }
  const lab = new m.Lab()
  const { device, maps, output, renderer } = setup()
  const show = { ...tour, cues: tour.cues.map(c => ({
    ...c, mode: 'Video transition', video: { name: 'Star' }, out: .25, in: .5,
  })) }
  const seek = offset => lab.scrubTour({ tour: show, index: 0, offset }, undefined, true)
  const fences = []
  device.queue.onSubmittedWorkDone = () => new Promise(resolve => fences.push(resolve))
  lab.stage.attach(renderer)
  Object.assign(lab, {
    device, canvas: { style: { opacity: '.7' } }, context: { getCurrentTexture: () => output },
    miniatures: undefined,
  })
  try {
    assert.equal(await seek(6), false, 'graphics are still starting')
    lab.ready = true
    const cancelled = seek(6)
    lab.drawFrame(100)
    assert.equal(fences.length, 1)
    lab.scrubTour()
    assert.equal(await cancelled, false)
    assert.equal(lab.canvas.style.opacity, '.7')
    let first
    const opened = seek(6).then(ready => { first = ready })
    lab.drawFrame(200)
    assert.equal(lab.scrub.stage.arriving.sim.signalTime, 0)
    fences.shift()()
    await settled()
    assert.equal(first, undefined, 'an older submission cannot start a new preview')
    fences.shift()()
    await opened
    assert.equal(first, true)
    const last = seek(6.75)
    lab.drawFrame(300)
    assert.equal(lab.scrub.stage.sim.signalTime, .75)
    fences.shift()()
    assert.equal(await last, true)
    const abandoned = seek(6)
    lab.scrubTour(point(1, 2))
    assert.equal(await abandoned, false, 'a drag can replace a waiting preview')
    assert.equal(lab.sim.signalTime, 0)
  } finally {
    lab.scrubTour()
    lab.spatial?.destroy()
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live, 0)
})
