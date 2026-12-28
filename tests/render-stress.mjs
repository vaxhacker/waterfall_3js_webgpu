// CASCADE_DAWN=/path/to/dawn.node node tests/render-stress.mjs ../baseline [0 134]
// Keep both renderers on one adapter through edits, resizes and hard cuts.
// Compare every frame, including the first draw of each new configuration.
import assert from 'node:assert/strict'
import { compareBuffers, compareTextures, comparison, drawPair, waitForLooks } from './render-comparison.mjs'
import { frameStudy } from './render-pass-study.mjs'
import { observeDevice } from './render-resources.mjs'
import { edits, sampleTimes, slideEdits } from './slider-path.mjs'

const [base, ...scenes] = process.argv.slice(2)
if (!base || !process.env.CASCADE_DAWN) throw Error('Set CASCADE_DAWN and pass the baseline directory')
if (!scenes.length) scenes.push('0', '134', '0')
const { ROUNDS = '1', TRACE = '1', WIDTH = '384', TIMESTAMPS = '0' } = process.env
const timed = TIMESTAMPS === '1'
const slide = process.env.SLIDE === '1'
const wrap = process.env.WRAP === '1'
if (wrap) assert.equal(TRACE, '1', 'Reflection rollover requires tracing')
const width = Number(WIDTH),
  rounds = Number(ROUNDS)
assert.ok(Number.isSafeInteger(width) && width >= 128)
assert.ok(Number.isSafeInteger(rounds) && rounds > 0)
assert.ok(['0', '1'].includes(TRACE))
const pair = await comparison(base, { timed })
const { device, maps, builds } = pair
const study = timed ? frameStudy(device) : undefined
const observer = observeDevice(device)
const players = builds.map(m => ({
  m,
  rig: new m.CameraRig(),
  live: new Set(),
  cameras: [],
  gpuMs: [],
  peak: 0,
  created: 0,
}))
console.log(
  JSON.stringify({
    adapter: pair.description,
    width,
    rounds,
    scenes,
    timed,
    slide,
    wrap,
    trace: TRACE === '1',
    fullAtlas: !!process.env.CASCADE_MAPS,
  }),
)

function cut(player, index) {
  const { m, rig } = player
  const sim = new m.Simulation()
  sim.time = sim.signalTime = 3.17
  const s = { ...m.liveSettings(m.preset(index), sim), trace: TRACE === '1', quality: 'High' }
  if (!player.renderer) {
    player.renderer = new m.Renderer(device, 'rgba8unorm', maps, s)
    observer.watch(player.renderer)
  }
  const { renderer } = player
  renderer.clear()
  renderer.syncTerrain(s, sim)
  rig.frame(s)
  rig.arrival = s.settle
  rig.update(16 / 9, s.fov, 0, s, sim.terrain, sim)
  sim.transit.advance(s, sim.time, m.riverFlow(s), m.fallTime(s))
  player.sim = sim
  player.s = s
}

function draw(player, { patch, phase, rays }, frame) {
  const { renderer, sim, rig } = player
  const s = { ...player.s, ...patch }
  player.s = s
  renderer.rayLevel = rays ?? 2
  const steady = phase === 'history' || phase === 'redraw'
  const w = steady || phase === 'mask' ? width : width + [0, 31, -17, 0][Math.floor(frame / 9) % 4]
  const h = Math.round((w * 9) / 16)
  if (w !== player.output?.width) {
    player.output?.destroy()
    player.output = device.createTexture({
      size: [w, h],
      format: 'rgba8unorm',
      usage: GPUTextureUsage.RENDER_ATTACHMENT,
    })
  }
  if (frame) renderer.syncTerrain(s, sim, undefined, true)
  const steps = phase === 'redraw' || !frame ? 0 : steady ? 2 : 1 + (frame % 4)
  for (let i = 0; i < steps; i++) sim.tick(s)
  if (frame && !steady) rig.yaw += 0.007
  if (phase !== 'redraw') rig.update(w / h, s.fov, 0, s, sim.terrain, sim)
  player.cameras.length = 0
  study?.begin()
  renderer.render(player.output, rig, sim, s, steps)
}

function* sequence(round) {
  yield { phase: 'cut', patch: {} }
  let step = 0
  for (const { phase, patch } of edits(builds[0].controls, round)) {
    // Offset the quality, camera size and ray clocks. Exercise each cache
    // in isolation as well as changing several on one draw.
    if (step % 8 === 0) patch.quality = ['High', 'Low', 'Ultra'][(step / 8) % 3]
    yield { phase, patch, rays: [2, 3, 4, 1][Math.floor(step / 12) % 4] }
    step++
  }
  // Keep a material send active while the optional height mask crosses zero.
  // Contact shade and bloom both sample the changing attachments.
  for (const maskBloom of [0, 100, 0, 1, 80, 0, 100, 0]) {
    yield { phase: 'mask', patch: { bloom: 55, sendBloomSky: 0, gradeFloor: 1, maskBloom, contactShade: 50 } }
  }
  for (let i = 0; i < 8; i++) yield { phase: 'settle', patch: {} }
}

// Retain the same view through a full 8-bit stamp cycle. Repeating a
// draw at the same instant must keep its stamp, including the wrap.
function* rollover() {
  for (let i = 0; i < 260; i++) {
    const patch = i ? {} : { model: 'Physical', reflection: 100 }
    yield { phase: 'history', patch }
    if (i % 64 === 0 || i === 254 || i === 255) yield { phase: 'redraw', patch: {} }
  }
}

function checkCameras() {
  const [a, b] = players
  assert.deepEqual(a.rig.vp.elements, b.rig.vp.elements, 'View projection changed')
  assert.ok(a.cameras.length, 'Missing camera writes')
  assert.equal(a.cameras.length, b.cameras.length, 'Number of camera writes')
  for (const [i, expected] of a.cameras.entries()) {
    const actual = b.cameras[i]
    assert.equal(actual.view, expected.view)
    assert.equal(actual.offset, expected.offset)
    assert.equal(actual.data.length, expected.data.length)
    if (!expected.data.equals(actual.data)) {
      const byte = expected.data.findIndex((value, k) => value !== actual.data[k])
      assert.fail(`Camera ${actual.view} upload ${i} changed at float ${Math.floor(byte / 4)}`)
    }
  }
  return a.cameras.length
}

function stats({ peak, created, live, gpuMs }) {
  const times = sampleTimes(gpuMs)
  return { created, peak, remaining: live.size, medianMs: times?.median, p95Ms: times?.p95 }
}

function visitTimes({ gpuMs }, frames) {
  const samples = gpuMs.slice(-frames)
  assert.equal(samples.length, frames)
  const times = sampleTimes(samples)
  return { ...times, slowestFrame: samples.indexOf(times.worst) }
}

let step = 0,
  readbacks = 0,
  buffers = 0,
  uploads = 0,
  editsSent = 0
// A pixel match could mean neither renderer rebuilt the mesh. Check
// the revision on each change and the binding across removal and return.
function trackSlide() {
  let table, key, revision
  return ({ s, renderer }) => {
    const active = s.slideRun > 0
    assert.equal(Boolean(renderer.slideKey), active, 'Use a gorge with a free fall for SLIDE=1')
    if (active) {
      const { slide } = renderer
      table ??= slide.table
      assert.equal(slide.table, table, 'Replaced the water table while reshaping the rock')
      if (key !== renderer.slideKey && revision !== undefined)
        assert.ok(slide.revision > revision, 'Rock was not rebuilt')
      revision = slide.revision
    }
    key = renderer.slideKey
  }
}

async function visit(index, round, run) {
  const name = builds[0].presets[index].name
  assert.equal(builds[1].presets[index].name, name)
  for (const player of players) observer.run(player, () => cut(player, index))
  let frame = 0,
    stamp = 0,
    rolled = false
  const trackers = round === 'slide' ? players.map(trackSlide) : undefined
  for (const event of run) {
    const { phase, patch } = event
    if (frame && frame % 72 === 0) console.log(JSON.stringify({ index, round, frame, phase }))
    try {
      const render = async slot => {
        const player = players[slot]
        observer.run(player, () => draw(player, event, frame))
        await device.queue.onSubmittedWorkDone()
        if (study) player.gpuMs.push((await study.read()).frame)
      }
      const snapshots = await drawPair(step, render, async slot => ({
        textures: await pair.capture(players[slot]),
        buffers: await pair.captureBuffers(players[slot]),
      }))
      assert.deepEqual(pair.errors, [])
      uploads += checkCameras()
      if (trackers) {
        for (const [i, track] of trackers.entries()) track(players[i])
        assert.equal(players[0].renderer.slideKey, players[1].renderer.slideKey)
        assert.deepEqual(players[0].sim.terrain.heights, players[1].sim.terrain.heights, 'Collision bed')
      }
      if (round === 'history') {
        const history = players[1].renderer.waterHistory
        const next = history?.sample?.frame ?? history?.frame
        assert.ok(next, 'Missing reflection history')
        if (phase === 'redraw') assert.equal(next, stamp, 'A redraw advanced the history')
        if (stamp === 255 && next === 1) rolled = true
        stamp = next
      }
      buffers += compareBuffers(snapshots.map(s => s.buffers))
      readbacks += compareTextures(
        snapshots.map(s => s.textures),
        name,
        frame,
      )
      await waitForLooks(players)
      editsSent += Object.keys(patch).length
    } catch (error) {
      console.error(JSON.stringify({ index, name, round, frame, step, phase, patch, errors: pair.errors }))
      throw error
    }
    step++
    frame++
  }
  if (round === 'history') assert.ok(rolled, 'The history never wrapped from 255 to 1')
  const gpuMs = timed
    ? { before: visitTimes(players[0], frame), after: visitTimes(players[1], frame) }
    : undefined
  console.log(
    JSON.stringify({
      index,
      name,
      round,
      frames: step,
      edits: editsSent,
      readbacks,
      buffers,
      uploads,
      gpuMs,
    }),
  )
}

try {
  for (let round = 0; round < rounds; round++) {
    for (const id of scenes) await visit(Number(id), round, sequence(round))
  }
  if (slide) await visit(Number(scenes[0]), 'slide', slideEdits(builds[0].controls))
  if (wrap) await visit(Number(scenes[0]), 'history', rollover())
} finally {
  for (const player of players) {
    player.renderer?.destroy()
    player.output?.destroy()
  }
  study?.destroy()
  pair.destroy()
  console.log(JSON.stringify({ before: stats(players[0]), after: stats(players[1]) }))
}
for (const player of players) assert.deepEqual([...player.live], [], 'Unreleased resources')
