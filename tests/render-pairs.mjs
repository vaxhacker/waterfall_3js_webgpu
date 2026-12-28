// Compare two trusted local source trees on the same WebGPU device. No
// browser, network, persistent readbacks or production telemetry required.
import assert from 'node:assert/strict'
import { comparePixels, compareTextures, comparison, drawPair, waitForLooks } from './render-comparison.mjs'
import { frameStudy, medianTimes } from './render-pass-study.mjs'

const photo = process.env.PHOTO === '1'
const reportPixels = process.env.REPORT_PIXELS === '1'
const timed = process.env.TIMESTAMPS === '1'
const historical = process.env.HISTORY === '1'
const {
  CASCADE_DAWN,
  CASCADE_MAPS,
  WIDTH = 512,
  PATCH = '{}',
  FRAMES = photo ? 7 : 9,
  WARMUP = photo ? 0 : 2,
  STEP = photo ? 0 : 2,
} = process.env
const [base, ...scenes] = process.argv.slice(2)
if (!base || !CASCADE_DAWN)
  throw Error('Set CASCADE_DAWN and pass the baseline source directory, then optional scene numbers')
// An array repeats the same camera path for each patch on both builds.
// Keep pipelines and decoded materials warm across the effects sweep.
if (reportPixels) assert.ok(!historical && !photo, 'REPORT_PIXELS needs two comparable live outputs')
const overrides = JSON.parse(PATCH)
const variants = Array.isArray(overrides) ? overrides : [overrides]
assert.ok(variants.length && variants.every(s => s && typeof s === 'object' && !Array.isArray(s)))
if (photo) assert.ok(+STEP === 0 && +FRAMES + +WARMUP < 8, 'Photo takes eight frozen samples')
const width = Number(WIDTH),
  height = Math.round((width * 9) / 16)
const frames = Number(FRAMES),
  warmup = Number(WARMUP),
  steps = Number(STEP)
assert.ok(Number.isInteger(warmup) && warmup >= 0)
assert.ok(Number.isInteger(frames) && frames > 0 && Number.isInteger(steps) && steps >= 0 && steps <= 8)
if (!scenes.length) scenes.push('0', '390', '370')

const { builds, device, maps, capture, errors, destroy, description } = await comparison(base, {
  timed,
  historical,
})
console.log(description, {
  width,
  height,
  frames,
  warmup,
  steps,
  photo,
  timed,
  historical,
  overrides,
  fullAtlas: !!CASCADE_MAPS,
})
const T = GPUTextureUsage
const study = timed ? frameStudy(device) : undefined
const players = builds.map(m => ({
  m,
  rig: new m.CameraRig(),
  output: device.createTexture({
    size: [width, height],
    format: photo ? 'rgba16float' : 'rgba8unorm',
    usage: T.RENDER_ATTACHMENT,
  }),
  renderer: new m.Renderer(device, 'rgba8unorm', maps, m.preset(+scenes[0])),
}))

function load({ m, renderer, rig, output }, index, patch) {
  const sim = new m.Simulation()
  sim.time = sim.signalTime = 3.17
  const native = m.liveSettings(m.preset(index), sim)
  // Newer releases can reframe a scene or change its spray count.
  // Compare shared controls in the new preset's framing for history.
  const standard = historical ? builds[1].liveSettings(builds[1].preset(index), sim) : native
  const common = Object.fromEntries(Object.entries(standard).filter(([key]) => key in native))
  const s = { ...native, ...common, quality: 'High', ...patch }
  const batch = Symbol()
  // Force a 2x2 interleaved grid within the small run size. This
  // exercises the exact Photo camera and shared reflection for eight rays.
  const plan =
    photo &&
    m.photoPlan(
      width * 2,
      height * 2,
      { edge: 0, samples: 2, budget: 'Small' },
      {
        maxTextureDimension2D: Math.max(width, height),
        maxStorageBufferBindingSize: width * height * 16,
        maxBufferSize: width * height * 16,
      },
    )
  if (photo) {
    assert.equal(plan.stride, 2)
    s.aa = false
  }
  renderer.clear()
  renderer.syncTerrain(s, sim)
  rig.frame(s)
  rig.arrival = s.settle
  rig.update(width / height, s.fov, 0, s, sim.terrain, sim)
  sim.transit.advance(s, sim.time, m.riverFlow(s), m.fallTime(s))
  return async frame => {
    if (frame) {
      for (let j = 0; j < steps; j++) sim.tick(s)
      if (steps) rig.yaw += 0.025
      rig.update(width / height, s.fov, 0, s, sim.terrain, sim)
    }
    const camera = photo
      ? rig.exposure(plan, { ...m.photoSample(plan, Math.floor(frame / 2), frame % 2), batch })
      : rig
    study?.begin()
    const start = performance.now()
    renderer.render(output, camera, sim, s, frame ? steps : 0, undefined, 'rgba8unorm')
    await device.queue.onSubmittedWorkDone()
    return performance.now() - start
  }
}

try {
  for (const id of scenes)
    for (const patch of variants) {
      const name = builds[0].presets[id].name
      assert.equal(builds[1].presets[id].name, name)
      const draw = players.map(player => load(player, +id, patch))
      const ms = [[], []],
        startup = [[], []],
        timestamps = [[], []]
      const snapshot = historical ? undefined : slot => capture(players[slot], reportPixels)
      const changes = []
      let readbacks = 0
      for (let frame = 0; frame <= frames + warmup; frame++) {
        const measure = async slot => {
          const elapsed = await draw[slot](frame)
          const samples = frame > warmup ? ms : startup
          samples[slot].push(+elapsed.toFixed(2))
          if (study && frame > warmup) timestamps[slot].push(await study.read())
        }
        const textures = await drawPair(frame, measure, snapshot)
        assert.deepEqual(errors, [])
        assert.deepEqual(players[0].rig.vp.elements, players[1].rig.vp.elements, 'view projection changed')
        // Releases can have different assets and shaders. Never report
        // historical timing as a successful image equivalence check.
        if (historical) continue
        if (reportPixels) changes.push(comparePixels(textures))
        else readbacks += compareTextures(textures, name, frame)
        await waitForLooks(players)
      }
      if (reportPixels) {
        const changed = changes.map(delta => delta.changed)
        const total = changed.reduce((a, b) => a + b, 0)
        const max = Math.max(...changes.map(delta => delta.max))
        const samples = changes.length * width * height
        console.log(JSON.stringify({ name, patch, samples, changed, total, max }))
        if (total) process.exitCode = 1
        continue
      }
      const [before, after] = ms.map(row => Math.round(row.reduce((total, x) => total + x, 0)))
      const gpuMedianMs = study ? timestamps.map(medianTimes) : undefined
      console.log(
        JSON.stringify({
          name,
          ...(variants.length > 1 && { patch }),
          readbacks,
          before,
          after,
          ratio: +(after / before).toFixed(3),
          ms,
          startup,
          gpuMedianMs,
        }),
      )
    }
} finally {
  study?.destroy()
  for (const { renderer, output } of players) {
    renderer.destroy()
    output.destroy()
  }
  destroy()
}
