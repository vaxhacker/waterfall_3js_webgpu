import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Frustum, Matrix4, Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
   export {morph} from './packages/waterfall-core/src/sim/slides'
   export * from './packages/waterfall-core/src/sim/growth'
   export {identify} from './packages/waterfall-core/src/gpu/probe'
   export {creepers,hasVines} from './packages/waterfall-core/src/gpu/creepers'
   export {VineParts} from './packages/waterfall-core/src/gpu/vine-parts'
   export {pieceWords} from './packages/waterfall-core/src/gpu/vine-layouts'
   export {fieldKey} from './packages/waterfall-core/src/gpu/field'
   export * from './packages/waterfall-core/src/sim/whitewater'
   export * from './packages/waterfall-core/src/sim/airjet'
   export * from './packages/waterfall-core/src/sim/air-motion'
   export * from './packages/waterfall-core/src/sim/idle'
   export {idleTour} from './packages/waterfall-core/src/sim/idle-tour'
   export {afterHours} from './packages/waterfall-core/src/sim/after-hours'
   export {saverScenes,saverUniforms,saver} from './packages/waterfall-core/src/sim/saver'
   export {night,terminal,nightUniforms} from './packages/waterfall-core/src/sim/night-effects'
   export * from './packages/waterfall-core/src/sim/vr-world'
   export * from './packages/waterfall-core/src/sim/checker'
   export * from './packages/waterfall-core/src/sim/orbits'
   export * from './packages/waterfall-core/src/sim/industrial'
   export {sprayBank} from './packages/waterfall-core/src/ui/whitewater'
   export {waterKeys} from './packages/waterfall-core/src/ui/lighting'
   export {settingLocations} from './packages/waterfall-core/src/ui/setting-locations'
   export {millBank} from './packages/waterfall-core/src/ui/industrial'
   export {saverLayers} from './packages/waterfall-core/src/ui/saver-layers'
   export {saverPrograms,saverResets} from './packages/waterfall-core/src/sim/saver-programs'
   export {skyTerminalBank} from './packages/waterfall-core/src/ui/night'
   export {webBank} from './packages/waterfall-core/src/ui/vr-world'
   export {airBank} from './packages/waterfall-core/src/ui/airjet'
   export {checkerBank} from './packages/waterfall-core/src/ui/checker'
   export {orbitBank} from './packages/waterfall-core/src/ui/orbits'
   export {sceneProps,PropPass} from './packages/waterfall-core/src/gpu/props'
   export {riverFlow} from './packages/waterfall-core/src/sim/environment'
   export {Simulation,STEP,fallTime,halfHeight} from './packages/waterfall-core/src/sim/dynamics'
   export {riverAt} from './packages/waterfall-core/src/sim/channel'
   export {prepare} from './packages/waterfall-core/src/gpu/preparation'
   export {advanceLive,liveSettings,modulate} from './packages/waterfall-core/src/sim/modulation'
   export {CameraRig} from './packages/waterfall-core/src/sim/camera'
   export {defaults,controls,preset,presets,withLiquid} from './packages/waterfall-core/src/sim/settings'
   export {sceneJSON,restoreScene,validateSettings} from './packages/waterfall-core/src/sim/config'
   export {moteBatches} from './packages/waterfall-core/src/sim/motes'
   export {tours,parseTour,tourShelf,sceneIndex} from './packages/waterfall-core/src/sim/tours'
   export * from './packages/waterfall-core/src/sim/share'
   export {Crossfader} from './packages/waterfall-core/src/sim/crossfader'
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
  [m.sprayBank, m.whitewater, (s) => [...m.sheetUniforms(s), ...m.sprayUniforms(s)], 68],
  [m.airBank, m.airjet, (s) => m.airjetUniforms(s, 1.3), 28],
  [m.millBank, m.industrial, m.industrialUniforms, 16],
  [m.orbitBank, m.orbits, m.orbitUniforms, 16],
  [m.checkerBank, m.checker, (s) => m.checkerUniforms(s, new Simulation().syncChecker(s)), 20],
  [m.webBank, m.webWorld, m.webWorldUniforms, 48],
  [
    {
      title: 'Screen Saver Control',
      fields: [],
      groups: m.saverLayers,
      recipes: { ...m.saverResets, ...Object.fromEntries(m.saverPrograms.map(item => [item.name, item.patch])) },
    },
    {
      controls: { ...m.idle.controls, ...m.saver.controls, ...m.night.controls },
      advice: { ...m.idle.advice, ...m.saver.advice, ...m.night.advice },
    },
    (s) => [...m.idleUniforms(s), ...m.saverUniforms(s), ...m.nightUniforms(s)],
    96,
  ],
  [m.skyTerminalBank, m.terminal, m.nightUniforms, 28],
]) {
  test(
    bank.title + ' exposes every dial, packs both extremes, restores older scenes and validates each recipe',
    () => {
      const fields = [...bank.fields, ...bank.groups.flatMap((g) => g.fields)]
      const keys = Object.keys(dials.controls)
      const legacy = { ...defaults }
      for (const key of keys) {
        if (bank === m.sprayBank && m.waterKeys.includes(key)) {
          assert.ok(!fields.includes(key), 'Beamz is the sole editor for ' + key)
          assert.ok(m.settingLocations['Apps › Beamz'].split(' ').includes(key), key)
        } else assert.ok(fields.includes(key), key)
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
  // Only the original 16 GPU motion channels integrate rates. Settled
  // snow and moisture in the save tail are bounded surface fractions.
  const rates = ref.uniforms(b, STEP, .85, .73)
  assert.equal(rates.length, 16)
  for (const [i, rate] of rates.entries()) close(phase[i] - old[i], rate, 1e-8)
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

const checkerShot = {
  ...defaults,
  checkerBall: 0.64,
  checkerHeight: 1.2,
  checkerRipple: 1,
  ripple: 0,
  wind: 0,
  current: 0,
}

test('gravity drives the checker flight and immersion triggers its first ring and object sensor', () => {
  for (const gravity of [1.62, 9.81, 21]) {
    const shot = { ...checkerShot, gravity }
    const period = 2 * Math.sqrt((2 * shot.checkerHeight) / gravity)
    const sim = new Simulation()
    const sensors = []
    sim.waterInput = { impact: (_, kind) => sensors.push(kind), sampleWater() {} }
    let apex = 0
    while (!sim.impacts.length && sim.time < period + STEP) {
      sim.tick(shot)
      apex = Math.max(apex, sim.bodies[0].p.y - shot.checkerBall)
    }
    close(apex, shot.checkerHeight, STEP * Math.sqrt(2 * gravity * shot.checkerHeight))
    close(sim.time, period, STEP + 1e-6)
    const [b] = sim.bodies
    assert.equal(b.kind, 'Checkerball')
    assert.ok(b.p.y < b.radius && b.v.y < 0)
    assert.equal(sim.impacts.length, 1)
    close(sim.impacts[0].x, b.p.x)
    close(sim.impacts[0].z, b.p.z)
    assert.ok(sim.impacts[0].strength > 0)
    assert.deepEqual(sensors, ['senseObjects'])
    close(sim.rings[0], b.p.x)
    close(sim.rings[1], b.p.z)
    assert.ok(sim.rings[3] > 0)
    for (let i = 0; i < 70 && b.v.y <= 0; i++) sim.tick(shot)
    assert.ok(b.v.y > 0 && m.checkerUniforms(shot, b)[8] < 1)
    assert.equal(sim.impacts.length, 1)
  }
})

test('zero checker travel releases a real basketball to the same current, funnel, gusts and buoyancy', () => {
  const s = {
    ...checkerShot,
    checkerBall: 0.3,
    checkerHeight: 0,
    checkerReach: 0,
    current: 0.9,
    wind: 1.5,
    fanPower: 8,
    whirlSpeed: 2,
    whirlX: -1.4,
    ripple: 45,
  }
  const sim = new Simulation(),
    ref = new Simulation()
  const b = sim.syncChecker(s)
  ref.float(b.p, { ...s, ball: 'Basketball', dropHeight: 0, radius: b.radius })
  const [ball] = ref.bodies
  const other = { ...s, checkerBall: 0 }
  for (let i = 0; i < 300; i++) {
    sim.tick(s)
    ref.tick(other)
    assert.deepEqual(b.p, ball.p)
    assert.deepEqual(b.v, ball.v)
  }
  assert.ok(Math.abs(b.p.z - s.checkerZ) > 0.15)
  assert.deepEqual(sim.rings, ref.rings)
  assert.deepEqual(sim.impacts, ref.impacts)
})

test('crossing zero above a moving trough produces no phantom contact for spray, skips or balls', () => {
  for (const kind of ['drop', 'stone', 'Basketball', 'Checkerball']) {
    const s = {
      ...checkerShot,
      checkerX: 0,
      checkerZ: 0,
      checkerReach: 0,
      checkerBall: kind === 'Checkerball' ? 0.45 : 0,
      ripple: 140,
      swell: 2.8,
      phase: -Math.PI / 2,
    }
    const sim = new Simulation()
    const sensors = []
    sim.waterInput = { impact: (_, id) => sensors.push(id), sampleWater() {} }
    if (!s.checkerBall)
      sim.bodies.push({ kind, p: new Vector3(), v: new Vector3(), radius: 0.15, age: 0, skips: 0, angle: 0 })
    else sim.syncChecker(s)
    const b = sim.bodies[0]
    const half = m.halfHeight(b, s)
    b.p.y = half + 0.005
    b.v.set(0, -2, 0)
    sim.tick(s)
    assert.ok(b.p.y - half < 0 && b.p.y - half > sim.poolLevel(s, 0, 0), kind)
    assert.equal(sim.impacts.length + sensors.length, 0, kind)
    for (let i = 0; i < 20 && !sim.impacts.length; i++) sim.tick(s)
    assert.equal(sim.impacts.length, 1, kind)
    assert.equal(sensors.length, 1, kind)
    assert.ok(b.p.y - half <= sim.poolLevel(s, 0, 0) + 0.001, kind)
  }
})

test('skipping stones and floating objects exchange impulses with the checker and alter the next landing', () => {
  for (const stone of [true, false]) {
    const s = { ...checkerShot, checkerReach: 0, skipRadius: 0.22, radius: 0.38, ball: 'Steel' }
    const sim = new Simulation()
    const b = sim.syncChecker(s)
    const x = b.p.x
    if (stone) sim.skip(b.p, new Vector3(1, 0, 0), s)
    else sim.float(b.p, s)
    const other = sim.bodies[1]
    other.p.copy(b.p)
    other.p.x -= b.radius + other.radius + 0.03
    other.v.copy(b.v)
    other.v.x = 10
    sim.tick(s)
    assert.ok(other.v.x < 10 && b.v.x > 1)
    assert.ok(other.p.distanceTo(b.p) >= b.radius + other.radius - 1e-6)
    for (let i = 0; i < 180 && !sim.impacts.length; i++) sim.tick(s)
    assert.ok(sim.impacts.some((hit) => hit.x > x + 1))
    assert.ok(b.p.x > x + 1)
  }
})

test('a ledge supports each shape at its bottom and makes no ghost rings under dry ground', () => {
  const s = { ...checkerShot, checkerReach: 0, radius: 0.4 }
  for (const [kind, half] of [
    ['Checkerball', 0.64],
    ['Ball', 0.4],
    ['Crate', 0.32],
    ['Door', 0.0372],
    ['Oil drum', 0.575],
  ]) {
    const sim = new Simulation()
    sim.terrain = { at: () => 1.8, normal: () => new Vector3(0, 1, 0) }
    const settings = kind === 'Checkerball' ? s : { ...s, checkerBall: 0, ball: kind }
    if (!settings.checkerBall) sim.float(new Vector3(0, 1.8, 1), settings)
    let rose = false
    for (let i = 0; i < 200; i++) {
      sim.tick(settings)
      const [b] = sim.bodies
      const support = kind === 'Checkerball' ? half * m.checkerUniforms(s, b)[8] : half
      assert.ok(b.p.y >= 1.8 + support - 1e-6)
      if (b.v.y > 0 && Math.abs(b.p.y - 1.8 - support) < 1e-6) rose = true
    }
    assert.ok(rose)
    assert.equal(sim.impacts.length, 0)
    assert.ok(sim.rings.every((v) => !v))
  }
})

test('a bank stops lateral movement without teleporting the ball to the cliff top', () => {
  const s = { ...checkerShot, checkerX: -0.01, checkerReach: 0 }
  const sim = new Simulation()
  sim.terrain = { at: (x) => (x < 0 ? -2 : 6), normal: () => new Vector3(-1, 0, 0) }
  const b = sim.syncChecker(s)
  b.v.set(5, 2, 0)
  sim.tick(s)
  assert.ok(b.p.x < 0 && b.v.x < 0 && b.p.y < 1)
  assert.equal(sim.impacts.length, 0)
})

test('the upper channel receives checker impacts locally, and ripple zero mutes waves only', () => {
  for (const checkerRipple of [0, 1]) {
    const s = {
      ...checkerShot,
      riverEnabled: true,
      checkerX: -0.72,
      checkerZ: -4.8,
      checkerBall: 0.33,
      checkerReach: 0,
      checkerRipple,
    }
    const sim = new Simulation()
    const b = sim.syncChecker(s)
    close(b.p.y - b.radius, m.riverAt(s, b.p.x, b.p.z).height)
    for (let i = 0; i < 140; i++) sim.tick(s)
    assert.equal(sim.impacts.length, 0)
    assert.ok(sim.rings.every((v) => !v))
    assert.equal(sim.riverWakes.data[3] > 0, !!checkerRipple)
    assert.ok(b.p.y > 6 && b.v.y > 0)
  }
})

test('After the Test Card keeps the entire checkerball in a portrait frame for a full sideways cycle', () => {
  const s = preset(m.sceneIndex('After the Test Card'))
  const rig = new CameraRig(), sim = new Simulation(), keys = new Set()
  const clip = new Matrix4(), frustum = new Frustum(), center = new Vector3()
  const dt = 1 / 30
  sim.terrain = m.prepare(s).terrain
  rig.frame(s)
  const ball = sim.syncChecker(s)
  assert.ok(ball && s.checkerRate > 0)
  const frames = Math.ceil(1 / (s.checkerRate * dt))
  for (let frame = 1; frame <= frames; frame++) {
    rig.advance(dt, s, keys)
    m.advanceLive(sim, dt, s)
    rig.update(390 / 844, s.fov, 0, s, sim.terrain, sim)
    const { projectionMatrix, matrixWorldInverse, coordinateSystem } = rig.camera
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(projectionMatrix, matrixWorldInverse), coordinateSystem)
    // checker.wgsl spreads the ball sideways as it compresses against the floor.
    const data = m.checkerUniforms(s, ball, sim.remainder)
    center.fromArray(data)
    const squash = data[8], spread = 1 / Math.sqrt(squash)
    for (const plane of frustum.planes) {
      const { x, y, z } = plane.normal
      const extent = ball.radius * Math.hypot(x * spread, y * squash, z * spread)
      assert.ok(plane.distanceToPoint(center) >= extent, `checkerball cropped at frame ${frame}`)
    }
  }
})

test('the Amiga shot keeps one body across thirty seconds, pause, edits and a mid-contact file or link', async () => {
  const index = m.sceneIndex('After the Test Card')
  // The published ball bounces slowly. This is the quick one it had before, with Earth gravity and a high launch.
  const quick = { gravity: 9.81, checkerHeight: 2.37, checkerX: 1.2, checkerReach: 2.06, checkerRate: 0.15, checkerSpin: 0.3 }
  const s = { ...preset(index), ...quick },
    sim = new Simulation(),
    rig = new CameraRig()
  sim.terrain = m.prepare(s).terrain
  const b = sim.syncChecker(s)
  for (let i = 0; i < 3800; i++) sim.tick(s)
  assert.equal(sim.bodies.length, 1)
  assert.equal(sim.bodies[0], b)
  assert.ok(sim.impacts.length > 18)
  for (let i = 0; i < 200 && b.drive.compression < 0.25; i++) sim.tick(s)
  assert.ok(b.drive.compression >= 0.25)
  sim.paused = true
  const saved = m.sceneJSON(s, rig, sim, index)
  const url = await m.shareURL(saved, m.playSite)
  sim.advance(0.1, s)
  assert.equal(m.sceneJSON(s, rig, sim, index), saved)
  const loaded = []
  for (const data of [saved, await m.readShare(new URL(url).hash)]) {
    const next = new Simulation()
    next.terrain = sim.terrain
    m.restoreScene(data, new CameraRig(), next)
    assert.deepEqual(next.bodies, sim.bodies)
    assert.deepEqual(next.rings, sim.rings)
    loaded.push(next)
  }
  for (const mutate of [
    (p) => p.bodies.push(p.bodies[0]),
    (p) => {
      p.bodies[0].drive.compression = 2
    },
    (p) => {
      p.bodies[0].radius = 4
    },
    (p) => {
      p.wakes.cursor = 10
    },
  ]) {
    const invalid = JSON.parse(saved)
    mutate(invalid.physics)
    assert.throws(() => m.restoreScene(JSON.stringify(invalid), rig, sim))
    assert.equal(m.sceneJSON(s, rig, sim, index), saved)
  }
  for (const state of [sim, ...loaded]) for (let i = 0; i < 210; i++) state.tick(s)
  for (const state of loaded) assert.deepEqual(state.bodies, sim.bodies)
  const xyz = b.p.clone()
  const retuned = { ...s, checkerRate: 1.2, checkerSpin: -1.4, gravity: 19, checkerHeight: 4.9 }
  const data = m.checkerUniforms(retuned, sim.syncChecker(retuned), sim.fractionalTime)
  assert.deepEqual(data.slice(0, 3), xyz.toArray())
  close(data[7], b.angle)
  sim.tick(retuned)
  assert.ok(b.p.distanceTo(xyz) < 0.1)
  sim.syncChecker({ ...s, checkerBall: 0 })
  assert.equal(sim.bodies.length, 0)
  assert.notEqual(sim.syncChecker(s), b)
  sim.clear()
  assert.equal(sim.bodies.length, 0)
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

test('the projected tesseract draws exactly 32 edges when enabled', () => {
  assert.equal(m.vectorCount(defaults), 0)
  assert.equal(m.vectorCount({ ...defaults, hypercube: 1 }), 32)
  const wall = preset(m.sceneIndex('Three Windows Past Midnight'))
  const monitor = m.sceneProps.find(p=>p.id === 'monitor')
  assert.equal(monitor.instances(defaults),0)
  assert.equal(monitor.instances(wall),3)
  assert.equal(m.vectorCount(wall),0)
  assert.equal(m.vectorCount({...wall,crtFeed:99}),32)
  assert.equal(m.vectorCount({...wall,crtCount:0}),32)
  const geometry=monitor.geometry.generate()
  assert.ok(geometry.every(Number.isFinite))
  const parts=new Set()
  const faceplate=[]
  for(let j=0; j<geometry.length; j+=8){
    parts.add(geometry[j+6])
    if(geometry[j+6]===2)faceplate.push(geometry[j+2])
  }
  assert.equal(parts.size,8)
  assert.ok(faceplate.length>500 && Math.min(...faceplate)>.353)
})

test('desktop camera paths leave the lip, plunge and pool inside the frame', () => {
  for (const { name } of [...m.saverScenes, ...m.afterHours, ...m.idleTour]) {
    const s = preset(m.sceneIndex(name))
    const camera = new CameraRig()
    camera.frame(s)
    assert.ok(s.flow > 0 && s.saverDim < 0.5, name)
    for (const aspect of [16 / 9, 9 / 16])
      for (const elapsed of [0, 7.25, 18, 34.4]) {
        camera.arrival = s.settle + elapsed
        camera.clock = elapsed * s.drift
        camera.update(aspect, s.fov, 0, s)
        const lip = new Vector3(-0.72, 6.48, -3.26).applyMatrix4(camera.vp)
        const plunge = new Vector3(-0.53, 0, -1).applyMatrix4(camera.vp)
        const pool = new Vector3(-0.53, 0, 2.5).applyMatrix4(camera.vp)
        const where = `${name} · ${elapsed}s · ${aspect}`
        for (const point of [lip, plunge, pool])
          assert.ok(Math.abs(point.x) < 0.9 && Math.abs(point.y) < 0.94 && point.z < 1, where)
        assert.ok(lip.y - plunge.y > 0.48 && plunge.y > pool.y && plunge.y > -0.64, where)
      }
  }
})

test('desktop props use the shared scene pass and only submerged props skip the mirror', () => {
  const draws = []
  const pass = {
    setPipeline: (id) => draws.push(id),
    setVertexBuffer() {},
    draw: (n, instances) => assert.ok(n % 3 === 0 && instances > 0),
  }
  const catalog = m.sceneProps.filter((prop) => prop.module === 'saver')
  const props = new m.PropPass(
    (prop) => prop.id,
    (mesh) => ({ size: mesh.byteLength, destroy() {} }),
    catalog,
  )
  props.draw(pass, defaults, 0)
  assert.deepEqual(draws, [])
  const s = {
    ...defaults, aquarium: 1, tankShoals: 4, tankBubbles: 1, saverCity: 1,
    hypercube: 1, saverStars: 1, lattice: 1, ribbons: 1, saverRose: 1, toasters: 1, toastSlices: 1,
    toastOrbit: 0.57, saverSpan: 1.26,
  }
  assert.deepEqual(m.saverUniforms(s).slice(-2), [s.saverSpan, s.toastOrbit])
  assert.equal(catalog.find((prop) => prop.id === 'shoal').instances(s), 12)
  props.draw(pass, s, 0)
  const live = draws.splice(0)
  for (const id of ['shoal', 'aerator', 'skyline', 'toaster', 'ring', 'spoke', 'rose', 'ribbon', 'star', 'hyper'])
    assert.ok(live.includes(id), id)
  props.draw(pass, s, 0, true)
  assert.deepEqual(draws, live.filter((id) => id !== 'shoal' && id !== 'aerator'))
  props.destroy()
})

test('retitled desktop scene restores old links, saved scenes and tour cues', async () => {
  const scene = 'Somebody Left the Maze On'
  const name = 'Somebody Left the Lights On'
  const index = m.sceneIndex(name)
  assert.equal(decoded(await m.readShare('#p=1teijq9')).index, index)
  const saved = JSON.parse(m.sceneJSON(preset(index), new CameraRig(), new Simulation(), index))
  assert.equal(decoded(JSON.stringify({ ...saved, preset: scene })).index, index)
  const cue = { ...m.tours[0].cues[0], scene }
  assert.equal(m.parseTour(JSON.stringify({ ...m.tours[0], cues: [cue] })).cues[0].scene, name)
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
  // As the browser saved it: without fields that are undefined.
  const legacy = JSON.parse(JSON.stringify({ ...copy, cues: [{ ...original, scene: 'Lost in time' }] }))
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
  const flight = m.fallTime(a)
  const at = () => sim.transit.uniforms(a, sim.time, m.riverFlow(a), flight)
  const [seconds, cycles] = at()
  sim.tick(a)
  close(at()[0], seconds + a.fallDirection * STEP)
  close(at()[1], cycles + (a.fallDirection * STEP) / flight)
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
  for(const start of [0,10.5,50,65,100]){
    const aged = {...s,growStart:start}
    for(const time of [0,1,12,60]) {
      const expected=m.growthAt(s,time+start*s.growSeconds/100)
      close(m.growthAt(aged,time),expected)
      close(m.growthUniforms(aged,time)[0],expected)
    }
  }
  const manual = { ...s, growSeconds: 0, growStart: 89, plantAge: 37 }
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
  /** The foot and the code of every stem, leaf and flower. */
  function pieces(mesh, preview = false) {
    const parts = new m.VineParts(), strands = m.creepers(mesh, s, preview, parts)
    const { data, spans, bounds, clumps } = parts.finish(strands), words = new Float32Array(data), codes = new Uint32Array(data)
    assert.equal(bounds.length, 4 * clumps.length)
    assert.deepEqual(clumps.flatMap(({ priorities }) => priorities).sort(), strands.map(({ priority }) => priority).sort())
    for (const [k, { first, prop, hang, priorities }] of clumps.entries()) {
      const [x, y, z, r] = bounds.subarray(4 * k)
      for (const [j, priority] of priorities.entries()) {
        assert.ok(!j || priority >= priorities[j - 1], 'the strands that go first lie last')
        // The preceding joint's reach is the exact start of this section,
        // even on a short strand with only two or three pieces.
        const bytes = new Uint8Array(data)
        let reach = 0
        for (let i = spans.wood[first + j]; i < spans.wood[first + j + 1]; i++) {
          const at = i * m.pieceWords
          assert.equal(bytes[4 * (at + 10) + 1], reach)
          const next = codes[at + 12] & 255
          assert.ok(next > reach)
          reach = next
        }
        for (const key of ['wood', 'leaf', 'bloom']) for (let i = spans[key][first + j]; i < spans[key][first + j + 1]; i++) {
          const at = i * m.pieceWords, code = codes[at + 12]
          assert.deepEqual([!!(code & 256), !!(code & 512)], [prop, hang])
          assert.ok(Math.hypot(words[at] - x, words[at + 1] - y, words[at + 2] - z) <= r + 1e-4)
        }
      }
    }
    return ['wood', 'leaf', 'bloom'].map((key) => Array.from({ length: spans[key].at(-1) - spans[key][0] }, (_, i) => {
      const at = (spans[key][0] + i) * m.pieceWords
      return { foot: [...words.subarray(at, at + 3)], to: [...words.subarray(at + 4, at + 7)], code: codes[at + 12] }
    }))
  }
  function grow(material, shade, x, preview = false) {
    const points = [
      [x, 0.25, 0],
      [x + 3, 0.25, 0],
      [x + 2, 5, 0],
    ]
    const mesh = new Float32Array(points.flatMap((p) => [...p, 0, 0, 1, material, shade]))
    const lists = pieces(mesh, preview)
    for (const { foot, to, code } of lists.flat()) {
      assert.ok([...foot, ...to].every(Number.isFinite))
      assert.ok(foot[1] >= 0 && foot[2] >= 0.014 && foot[2] < 0.17)
      const along = (code & 255) / 255
      assert.ok(along > 0 && along < 0.96)
      assert.equal(!!(code & 256), material !== 0)
      assert.equal(code >>> 31, 1)
    }
    return lists.map((list) => list.length)
  }
  for (const [i, label] of ['Vine', 'Ivy leaf', 'Creeper flower'].entries()) {
    const item = m.identify(23 + i, s)
    assert.equal(item.target, 'Plants')
    assert.equal(item.label, label)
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

  // The wall behind the falls is one quad that reaches past both gate piers.
  const corners = [[-4.8, 0.25, -3.3], [3.36, 0.25, -3.3], [3.36, 6.39, -3.3], [-4.8, 6.39, -3.3]]
  const wall = new Float32Array([0, 1, 2, 0, 2, 3].flatMap((i) => [...corners[i], 0, 0, 1, 4, 2]))
  for (const { foot } of pieces(wall).flat())
    assert.ok(Math.abs(foot[0] + 0.72) > 3.2 || foot[1] > 5.9, `a vine behind the falls at ${foot}`)
})

test('sidechain feedback exports the completed phase even before the first 30-second checkpoint', async () => {
  const base = m.validateSettings({
    ...m.preset(0),
    chainDepth: 100,
    routes: { rateA: 16, flow: 1 },
    routeAmounts: { rateA: { 16: 0.8 } },
    depthA: 20,
    rateA: 0.25,
    shapeA: 'Sine',
    phaseA: 0,
  })
  const sim = new m.Simulation()
  for (let n = 0; n < 57; n++) sim.advance(1 / 60, m.liveSettings(base, sim, 0.5))
  const before = m.liveSettings(base, sim, 0)
  const json = m.sceneJSON(base, new m.CameraRig(), sim, 0)
  const hash = new URL(await m.shareURL(json, m.playSite)).hash
  for (const file of [json, await m.readShare(hash)]) {
    const next = new m.Simulation()
    const { settings } = m.restoreScene(file, new m.CameraRig(), next)
    const after = m.liveSettings(settings, next, 0)
    close(after.lfoClock.cycles[0], before.lfoClock.cycles[0])
    close(after.flow, before.flow)
  }
})

test('time scale controlled by a square wave integrates to equal time at different render rates', () => {
  const s = m.validateSettings({
    ...m.defaults,
    timeScale: 1,
    routes: { timeScale: 1 },
    rateA: 10,
    shapeA: 'Square',
    depthA: 40,
    phaseA: 30,
  })
  const clocks = [24, 30, 50, 59, 60, 75, 90, 120, 144, 240].map((fps) => {
    const sim = new m.Simulation()
    for (let i = 0; i < 2 * fps; i++) m.advanceLive(sim, 1 / fps, s)
    close(sim.signalTime, 2)
    return sim.time
  })
  for (const t of clocks) close(t, 2, m.STEP)
})

test('file and share preserve substep time on pause and restore, even below 120 Hz', async () => {
  const sim = new Simulation(),
    rig = new CameraRig()
  const base = { ...preset(0), timeScale: 0.63 }
  m.advanceLive(sim, 1 / 59, base)
  assert.ok(sim.remainder > 0)
  sim.paused = true
  assert.equal(sim.fractionalTime, 0)
  const file = m.sceneJSON(base, rig, sim, 0)
  const link = await m.shareURL(file, m.playSite)
  for (const data of [file, await m.readShare(new URL(link).hash)]) {
    const next = new Simulation()
    const { settings } = m.restoreScene(data, rig, next)
    close(next.remainder, sim.remainder)
    next.paused = false
    m.advanceLive(next, 1 / 90, settings)
    close(next.time, 2 * STEP)
    close(next.remainder, (1 / 59 + 1 / 90) * base.timeScale - 2 * STEP)
  }
  const bad = JSON.parse(file)
  bad.physics.remainder = 1
  assert.throws(() => m.restoreScene(JSON.stringify(bad), rig, sim))
})

test('returning to an A/B endpoint retains feedback driven from inside a short morph', () => {
  const scene = (rateA) =>
    m.validateSettings({
      ...preset(0),
      routes: { rateA: 2, flow: 1 },
      rateA,
      rateB: 0.01,
      shapeB: 'Square',
      depthA: 30,
      depthB: 10,
    })
  const mix = new m.Crossfader({ index: 0, settings: scene(0.11) }, 0)
  mix.seek(1)
  mix.edit(scene(9))
  const sim = new Simulation()
  for (let i = 0; i < 60; i++) {
    mix.seek(0.48 * Math.sin((Math.PI * i) / 60))
    m.advanceLive(sim, 1 / 60, mix.frame().settings)
  }
  for (const p of [0.001, 0]) {
    mix.seek(p)
    const before = m.liveSettings(mix.frame().settings, sim)
    const restored = m.Crossfader.restore(mix.serialize(sim.signalTime))
    const after = m.liveSettings(restored.frame().settings, sim)
    close(after.flow, before.flow)
    close(after.lfoClock.cycles[0], before.lfoClock.cycles[0])
  }
})
