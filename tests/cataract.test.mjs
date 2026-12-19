import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
   export {morph} from './src/sim/slides'
   export * from './src/sim/growth'
   export {identify} from './src/gpu/probe'
   export {creepers,hasVines} from './src/gpu/creepers'
   export {fieldKey} from './src/gpu/field'
   export * from './src/sim/whitewater'
   export * from './src/sim/airjet'
   export * from './src/sim/air-motion'
   export * from './src/sim/idle'
   export * from './src/sim/vr-world'
   export * from './src/sim/checker'
   export * from './src/sim/orbits'
   export * from './src/sim/industrial'
   export {sprayBank} from './src/ui/whitewater'
   export {millBank} from './src/ui/industrial'
   export {idleBank} from './src/ui/idle'
   export {webBank} from './src/ui/vr-world'
   export {airBank} from './src/ui/airjet'
   export {checkerBank} from './src/ui/checker'
   export {orbitBank} from './src/ui/orbits'
   export {sceneProps} from './src/gpu/props'
   export {Simulation,STEP} from './src/sim/dynamics'
   export {modulate} from './src/sim/modulation'
   export {CameraRig} from './src/sim/camera'
   export {defaults,controls,preset,presets,withLiquid} from './src/sim/settings'
   export {sceneJSON,restoreScene,validateSettings} from './src/sim/config'
   export {moteBatches} from './src/sim/motes'
   export {tours,parseTour,tourShelf,sceneIndex} from './src/sim/tours'
   export * from './src/sim/share'
   export {Crossfader} from './src/sim/crossfader'
 `,
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  loader: { '.bin': 'binary' },
})
const m = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const { controls, defaults, preset, validateSettings, Simulation, CameraRig, STEP } = m
const close = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≉ ${b}`)
const decoded = (body) => m.restoreScene(body, new CameraRig(), new Simulation())

for (const [bank, dials, pack, size] of [
  [m.sprayBank, m.whitewater, (s) => [...m.sheetUniforms(s), ...m.sprayUniforms(s)], 40],
  [m.airBank, m.airjet, (s) => m.airjetUniforms(s, 1.3), 28],
  [m.millBank, m.industrial, m.industrialUniforms, 16],
  [m.orbitBank, m.orbits, m.orbitUniforms, 16],
  [m.checkerBank, m.checker, (s) => m.checkerUniforms(s, 3), 20],
  [m.webBank, m.webWorld, m.webWorldUniforms, 28],
  [m.idleBank, m.idle, (s) => m.idleUniforms(s, -1.14), 56],
]) {
  test(
    bank.title + ' exposes every dial, packs both extremes, restores older scenes and validates each recipe',
    () => {
      const fields = [...bank.fields, ...bank.groups.flatMap((g) => g.fields)]
      const keys = Object.keys(dials.controls)
      const legacy = { ...defaults }
      for (const key of keys) {
        assert.ok(fields.includes(key), key)
        const [, lo, hi, step] = controls[key]
        assert.ok(defaults[key] >= lo && defaults[key] <= hi && step > 0, key)
        assert.ok(dials.advice[key].length > 24, key)
        delete legacy[key]
      }
      assert.deepEqual(validateSettings(legacy), defaults)
      for (const index of [1, 2]) {
        const s = validateSettings({
          ...defaults,
          ...Object.fromEntries(keys.map((k) => [k, controls[k][index]])),
        })
        const data = pack(s)
        assert.equal(data.length, size)
        assert.ok(data.every(Number.isFinite))
      }
      for (const patch of Object.values(bank.recipes)) {
        for (const k of Object.keys(patch)) assert.ok(k in defaults, k)
        validateSettings({ ...defaults, ...patch })
      }
    },
  )
}

test('background refraction traces only supported clear, flowing materials and photo views', () => {
  const s = { ...defaults, trace: true, look: 'Ultra photorealistic', quality: 'High', freeze: 0 }
  for (const liquid of ['Water', 'Methane', 'Honey', 'Molasses', 'Maple syrup']) {
    assert.ok(m.traceCurtain({ ...s, ...m.withLiquid(liquid) }), liquid)
  }
  assert.ok(m.traceCurtain({ ...s, quality: 'Medium', look: 'Photorealistic' }))
  assert.ok(!m.traceCurtain(s, true))
  for (const patch of [
    { freeze: 100 },
    { quality: 'Low' },
    { look: 'SGI VRML' },
    { trace: false },
    { crestRefract: 0 },
    { crestClarity: 0 },
    { liquid: 'Oil' },
    { liquidB: 'Oil', liquidMix: 100 },
  ]) {
    assert.equal(m.traceCurtain({ ...s, ...patch }), false, JSON.stringify(patch))
    assert.equal(m.sheetUniforms({ ...s, ...patch })[2], 0)
  }
  assert.ok(m.primaryOnly({ ...s, sideJets: 0 }))
  assert.equal(m.primaryOnly({ ...s, sideJets: 1, fallStrength: 0 }), false)
})

test('fan thrust is local, directional and pulsed, and the fog machine has its own particle range', () => {
  const s = {
    ...defaults,
    fanX: 0,
    fanY: 0,
    fanZ: 0,
    fanTilt: 0,
    fanYaw: 0,
    fanLength: 10,
    fanRadius: 1,
    fanSpread: 0,
    fanPulse: 0.6,
    fanHz: 0.5,
    fanPower: 16,
  }
  const field = m.fanField(s, 0)
  close(m.fanSpeed(s, field, 0, 0, 0), 16)
  close(m.fanSpeed(s, field, 5, 0, 0), 9)
  for (const v of [
    [-1, 0, 0],
    [10, 0, 0],
    [2, 1, 0],
    [6, 0, 1.1],
  ])
    assert.equal(m.fanSpeed(s, field, ...v), 0)
  close(m.fanField(s, 1).speed, 6.4)
  const f = m.fanField({ ...s, fanTilt: 76, fanYaw: 97 }, 8)
  close(Math.hypot(f.x, f.y, f.z), 1)
  const sim = new Simulation()
  assert.deepEqual(m.moteBatches({ ...s, fogClouds: 326 }, sim), [{ first: 8 * 4096, count: 326 }])
  assert.deepEqual(m.moteBatches({ ...s, fogClouds: 326, fogJetOpacity: 0 }, sim), [])
})

test('snow, smoke, fluctuating flames and sparks only travel one step after a late knob change', () => {
  const a = preset(m.sceneIndex('A Fire in the Snow'))
  const b = { ...a, slant: 18, wind: -11, gravity: 3.2, flame: 0.4, flameSpeed: 2.2, fallSpeed: 2.4 }
  const first = new m.AirMotion()
  first.advance(a, 3600, 0.82, 0.77)
  const old = first.snapshot()
  first.advance(b, 0, 0.2, 0.02)
  assert.deepEqual(first.snapshot(), old)
  first.advance(b, STEP, 0.85, 0.73)
  const ref = new m.AirMotion()
  ref.advance(b, STEP, 0.85, 0.73)
  const phase = first.snapshot()
  for (const [i, rate] of ref.snapshot().entries()) close(phase[i] - old[i], rate, 1e-8)
  close(phase[0] - old[0], 18 * STEP)
  assert.ok(phase.every(Number.isFinite))
  assert.throws(() => m.readAirMotion([0]))
  assert.throws(() => m.readAirMotion([...phase.slice(1), Infinity]))
  assert.throws(() => m.readAirMotion([...phase.slice(1), null]))
})

test('a saved fire in snowfall resumes its motion on the next tick, including compressed links', async () => {
  const index = m.sceneIndex('A Fire in the Snow')
  const s = preset(index)
  const sim = new Simulation()
  for (let j = 0; j < 180; j++) sim.tick(m.modulate(s, j * STEP))
  const data = m.sceneJSON(s, new CameraRig(), sim, index)
  const copy = new Simulation()
  const hash = new URL(await m.shareURL(data, m.playSite)).hash
  m.restoreScene(await m.readShare(hash), new CameraRig(), copy)
  assert.deepEqual(copy.airMotion.snapshot(), sim.airMotion.snapshot())
  const next = m.modulate(s, 180 * STEP)
  sim.tick(next)
  copy.tick(next)
  assert.deepEqual(copy.airMotion.snapshot(), sim.airMotion.snapshot())
  const broken = JSON.parse(data)
  broken.physics.airMotion[6] = 'bad'
  const prev = copy.airMotion.snapshot()
  assert.throws(() => m.restoreScene(JSON.stringify(broken), new CameraRig(), copy))
  assert.deepEqual(copy.airMotion.snapshot(), prev)
  copy.clear()
  assert.equal(copy.airMotion.snapshot(), undefined)
})

test('checker ball and pool use the same return time under different gravities', () => {
  const s = { ...defaults, checkerBall: 0.64, checkerHeight: 1.2, checkerRipple: 1 }
  for (const gravity of [1.62, 9.81, 21]) {
    const shot = { ...s, gravity }
    const { period } = m.checkerState(shot, 0)
    close(period, 2 * Math.sqrt((2 * shot.checkerHeight) / gravity))
    close(m.checkerState(shot, period / 2).lift, 1.2)
    const sim = new Simulation()
    while (sim.time < period - STEP) sim.tick(shot)
    assert.equal(sim.impacts.length, 0)
    sim.tick(shot)
    assert.equal(sim.impacts.length, 1)
    close(sim.impacts[0].z, shot.checkerZ)
    assert.ok(sim.impacts[0].strength > 0)
  }
})

test('wire models are finite, identified triangle batches with normalized transformed normals', () => {
  const models = m.sceneProps.filter((item) => item.module === 'archive')
  assert.equal(models.length, 5)
  for (const model of models) {
    assert.equal(model.instances(defaults), 0)
    const mesh = model.geometry.generate(2)
    assert.ok(mesh.length > 0 && mesh.length % 24 === 0 && mesh.every(Number.isFinite), model.id)
    for (let i = 0; i < mesh.length; i += 8)
      close(Math.hypot(mesh[i + 3], mesh[i + 4], mesh[i + 5]), 1, 0.00001)
  }
})

test('closed maze stays on empty cells and vector instances include all 32 tesseract edges', () => {
  const p = m.idleUniforms({ ...defaults, brickMaze: 1 }, 0)
  const rows = p.slice(-12)
  assert.equal(m.vectorCount(defaults), 0)
  assert.equal(m.vectorCount({ ...defaults, hypercube: 1 }), 32)
  assert.equal(m.vectorCount({ ...defaults, mystify: 1, mystCorners: 2, mystCopies: 7 }), 7)
  assert.equal(m.vectorCount({ ...defaults, mystify: 1, mystCorners: 8, mystCopies: 7, hypercube: 1 }), 88)
  for (let i = -650; i <= 650; i++) {
    const d = i * 0.082
    const [x, y, u, v] = m.mazePose(d)
    assert.equal(rows[Math.floor(y)] & (1 << Math.floor(x)), 0)
    close(Math.hypot(u, v), 1)
    m.mazePose(d + m.mazeLength).forEach((n, j) => {
      close(n, [x, y, u, v][j])
    })
  }
})
test('Julia After Rain can be rebuilt with the demo selector off', () => {
  const tour = m.tours.find((t) => t.name === 'Julia After Rain')
  assert.ok(tour.cues.length >= 5)
  for (const cue of tour.cues) {
    const s = preset(m.sceneIndex(cue.scene))
    assert.equal(s.demo, 'Off')
    assert.ok(s.julia > 0)
    assert.ok(cue.mode.endsWith('morph'))
  }
})

test('every catalog entry has a unique short code, including tours after an editing round trip', async () => {
  const base = 'https://example.org/view/?stale=1#old'
  for (const items of [m.presets, m.tours]) {
    const codes = items.map((t) => m.entryCode(t.name))
    assert.equal(new Set(codes).size, items.length)
    assert.ok(codes.every((c) => /^[a-z0-9]{1,7}$/.test(c)))
  }
  for (const [i, scene] of m.presets.entries()) {
    const url = new URL(m.presetURL(i, base))
    assert.equal(url.search, '')
    assert.equal(url.hash, '#p=' + m.entryCode(scene.name))
    const restored = decoded(await m.readShare(url.hash))
    assert.equal(restored.index, i)
    assert.deepEqual(restored.settings, preset(i))
  }
  for (const tour of m.tours) {
    const copy = m.parseTour(JSON.stringify(tour))
    const link = new URL(await m.tourURL(copy, base))
    assert.equal(link.hash, '#t=' + m.entryCode(tour.name))
    assert.equal(link.search, '')
    assert.equal((await m.readTour(link.hash)).name, tour.name)
  }
})

test('same-name edited tours carry their own cues and damaged local entries remain recoverable', async () => {
  const template = m.tours[0]
  const original = template.cues[0]
  const s = { ...preset(m.sceneIndex(original.scene)), slant: -1.1, windowHaze: 0.46, soap: 0.84 }
  const copy = { ...template, cues: [{ ...original, hold: 42, wait: true, settings: s }] }
  const link = new URL(await m.tourURL(copy))
  assert.match(link.hash, /^#tour=1\.[\w-]+$/)
  assert.deepEqual(await m.readTour(link.hash), m.parseTour(JSON.stringify(copy)))
  const legacy = { ...copy, cues: [{ ...original, scene: 'Lost in time' }] }
  const shelf = m.tourShelf(JSON.stringify([legacy, copy, null]))
  assert.deepEqual(shelf.tours, [m.parseTour(JSON.stringify(copy))])
  assert.deepEqual(shelf.unavailable, [legacy, null])
  assert.throws(() => m.tourShelf('bad JSON'))
  assert.throws(() => m.tourShelf('{}'))
  await assert.rejects(m.tourURL({ ...copy, cues: Array(513).fill(original) }))
  await assert.rejects(m.tourURL({ ...copy, cues: [{ ...original, settings: { ...s, lip: -1 } }] }))
  for (const h of [
    '#t=missing',
    '#tour=1.',
    '#tour=1.zzzzzz',
    '#tour=2.abcdef',
    '#tour=1.' + 'F'.repeat(32770),
  ])
    await assert.rejects(m.readTour(h))
  await assert.rejects(m.readShare('#p=absent'))
})

test('staggered float endpoints never leave their slider domain or break sharing', async () => {
  const a = { ...preset(0), lip: 1.7 },
    b = { ...preset(1), lip: 0.2 }
  for (const t of [0.1, 0.75, 0.99999999]) {
    const settings = m.morph(a, b, t, true)
    assert.ok(settings.lip >= 0.2)
    const url = new URL(
      await m.shareURL(m.sceneJSON(settings, new CameraRig(), new Simulation(), 0), m.playSite),
    )
    assert.equal(decoded(await m.readShare(url.hash)).settings.lip, settings.lip)
  }
})

test('old links without climate clocks still load, and newly shared A/B preserves both endpoints', async () => {
  const sim = new Simulation(),
    camera = new CameraRig()
  const a = preset(0)
  const legacy = new TextEncoder().encode(
    JSON.stringify([
      m.presets[0].name,
      { slant: -2.5 },
      JSON.parse(m.sceneJSON(a, camera, sim, 0)).camera,
      81,
      12,
      3,
      true,
    ]),
  )
  const compressed = await new Response(
    new Blob([legacy]).stream().pipeThrough(new CompressionStream('deflate')),
  ).arrayBuffer()
  const restored = await m.readShare('#scene=1.' + Buffer.from(compressed).toString('base64url'))
  assert.equal(m.restoreScene(restored, camera, sim).settings.slant, -2.5)
  assert.equal(sim.paused, true)
  assert.equal(sim.time, 81)
  sim.tick(a)
  const mix = new m.Crossfader({ index: 0, settings: a }, 1)
  mix.seek(0.37)
  const state = m.sceneJSON(mix.frame().settings, camera, sim, 0, mix.serialize())
  const hash = new URL(await m.shareURL(state, m.playSite)).hash
  assert.deepEqual(JSON.parse(await m.readShare(hash)).crossfader, JSON.parse(state).crossfader)
})

test('a changing A/B fader retains feedback ticks across 30 seconds, reversals and a save', () => {
  const state = () => ({
    ...preset(0),
    routes: { rateA: 2, flow: 1 },
    rateA: 0.11,
    rateB: 0.01,
    shapeB: 'Square',
    depthA: 30,
    depthB: 10,
  })
  const reference = state()
  const mix = new m.Crossfader({ index: 0, settings: state() }, 0)
  mix.seek(1)
  mix.edit(state())
  for (const [position, time] of [
    [0.42, 30],
    [0.425, 30.016],
    [0.2, 30.032],
    [0, 30.048],
    [0.37, 30.064],
  ]) {
    mix.seek(position)
    close(m.modulate(mix.frame().settings, time).flow, m.modulate(reference, time).flow)
  }
  const saved = mix.serialize(30.064)
  const resumed = m.Crossfader.restore(saved)
  assert.ok(Math.abs(resumed.active.settings.lfoClock.time - 30.064) <= 1 / 120)
  resumed.seek(0.3)
  close(m.modulate(resumed.frame().settings, 30.083).flow, m.modulate(reference, 30.083).flow)
})

test('growth moves from dormant through full extension and back independently of the terrain cache', () => {
  const s = validateSettings({ ...preset(0), ...m.growthRecipes.Reclaim, plantAge: 100 })
  const frames = [0, 4.5, 9, 18, 27, 36, 54]
  for (const [i, t] of frames.entries()) {
    const packed = m.growthUniforms(s, t)
    assert.equal(packed.length, 32)
    assert.ok(packed.every(Number.isFinite))
    close(packed[0], [0, (1 - Math.SQRT1_2) / 2, 0.5, 1, 0.5, 0, 1][i])
    assert.equal(packed[0], m.growthAt(s, t))
  }
  const manual = { ...s, growSeconds: 0, plantAge: 37 }
  for (const time of [0, 18, 54, 1e8]) close(m.growthAt(manual, time), 0.37)
  const off = { ...s, vineDrop: 0, vineDensity: 0, routes: {} }
  assert.equal(m.hasVines(off), false)
  assert.notEqual(m.fieldKey(off), m.fieldKey(s))
  assert.equal(m.fieldKey(manual), m.fieldKey(s))
  for (const route of ['vineDensity', 'vineDrop']) {
    const ready = { ...off, routes: { [route]: 16 } }
    assert.equal(m.hasVines(ready), true)
    assert.equal(m.fieldKey(ready), m.fieldKey(s))
  }
})

test('vines anchor to the correct supports, leave lit windows clear and identify all three probe layers', () => {
  const s = { ...preset(0), ...m.growthRecipes.Reclaim, region: 'Power station' }
  function grow(material, shade, x, preview = false) {
    const points = [
      [x, 0.25, 0],
      [x + 3, 0.25, 0],
      [x + 2, 5, 0],
    ]
    const mesh = new Float32Array(points.flatMap((p) => [...p, 0, 0, 1, material, shade]))
    const counts = [0, 0, 0]
    m.creepers(mesh, s, preview, (a, b, c, kind, age, join) => {
      for (const pt of [a, b, c, join]) assert.ok(pt.every(Number.isFinite))
      assert.ok(join[1] >= 0 && join[2] >= 0.014 && join[2] < 0.17)
      assert.ok(age % 1 > 0 && age % 1 < 0.96)
      assert.equal(!!(Math.floor(age) & 2), material !== 0)
      const tag = Math.floor(kind) + 10
      const item = m.identify(tag, s)
      assert.equal(item.target, 'Plants')
      assert.equal(item.label, ['Vine', 'Ivy leaf', 'Creeper flower'][tag - 23])
      counts[tag - 23]++
    })
    return counts
  }
  for (const mat of [0, 4, 6]) {
    const full = grow(mat, 1, 3)
    assert.ok(full.every((n) => n > 0))
    assert.equal(grow(mat, 1, 3, true)[2], 0)
    assert.deepEqual(full, grow(mat, 1, 3))
  }
  assert.deepEqual(grow(4, 4, 3), [0, 0, 0])
  assert.deepEqual(grow(4, 1, -1.5), [0, 0, 0])
  assert.deepEqual(grow(6.4375, 1, 3), [0, 0, 0])
})
