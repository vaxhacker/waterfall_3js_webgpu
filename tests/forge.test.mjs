import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/simulation/buildings/forge/forge'
      export { forgeBell } from './src/simulation/instruments/bells/forge-bell'
      export { forgeWheel as wheelGeometry } from './src/renderer/buildings/forge/forge-wheel'
      export { terraceArchitecture } from './src/renderer/buildings/terraces'
      export { landscape } from './src/renderer/land/terrain/landscape'
      export { Terrain } from './src/simulation/land/terrain/terrain'
      export { wheelHub, wheelYaw } from './src/simulation/buildings/waterfront/waterfront'
      export { defaults, presets, preset } from './src/simulation/settings/settings'
      export { terraceBank } from './src/interface/buildings/terraces'
      export { starwood } from './src/simulation/tours/built-in/starwood-tour'
      export { exactValue } from './src/simulation/settings/recipe'
      export { assignable, modulate } from './src/simulation/modulation/modulation'
      export { macros, targetValue } from './src/simulation/modulation/macros/macros'
      export { busAudible, mixerBuses } from './src/simulation/sound/mixer/mixer'
      export { validateSettings, sceneJSON, restoreScene } from './src/simulation/scenes/sharing/config'
      export { readShare, shareURL } from './src/simulation/scenes/sharing/share'
      export { CameraRig } from './src/simulation/camera/camera'
      export { Simulation } from './src/simulation/core/dynamics'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' },
  target: 'es2022',
  format: 'esm',
  platform: 'node',
  bundle: true,
  write: false,
})
const {
  ForgeDrive,
  forgeDials,
  forgeUniforms,
  helve,
  hammerTilt,
  tailLength,
  forgeBell,
  wheelGeometry,
  terraceArchitecture,
  wheelHub,
  wheelYaw,
  landscape,
  Terrain,
  furnaceBase,
  furnaceYaw,
  defaults,
  presets,
  preset,
  terraceBank,
  starwood,
  exactValue,
  assignable,
  modulate,
  macros,
  targetValue,
  busAudible,
  mixerBuses,
  validateSettings,
  sceneJSON,
  restoreScene,
  readShare,
  shareURL,
  CameraRig,
  Simulation,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const name = 'The Drowned Forge'
const index = presets.findIndex((scene) => scene.name === name)
const s = preset(index)
const tau = Math.PI * 2
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} ≠ ${b}`)

test('the forge is a public workshop recipe with live, routable controls', () => {
  const recipe = (name) => ({
    ...s,
    ...terraceBank.base,
    ...terraceBank.recipes.find((r) => r.name === name).patch,
  })
  const lit = recipe('Water forge')
  const cold = recipe('Cold forge')
  const clear = recipe('Remove forge')
  assert.ok(lit.oreForge && lit.tideWheel && lit.tideDrive && lit.forgeHeat)
  assert.equal(cold.forgeHeat + cold.forgeFlue + cold.forgeTap, 0)
  assert.equal(clear.oreForge + clear.tideWheel, 0)
  for (const key of ['tideWheel', 'tideX', 'tideZ', 'tideYaw', 'tideDraft', 'tideDrive'])
    assert.equal(s[key], lit[key], key)
  const { options } = starwood.find((scene) => scene.name === name)
  for (const [key, value] of Object.entries(options))
    if (typeof value === 'number') assert.equal(exactValue(key, String(value)), value, key)

  const legacy = { ...defaults }
  for (const key of [...Object.keys(forgeDials), 'audioHammer']) {
    delete legacy[key]
    assert.ok(assignable(key), key)
    const lfo = { ...s, routes: { [key]: 1 }, shapeA: 'Sine', phaseA: 270, depthA: 23 }
    const detector = { ...s, routes: { [key]: 16 } }
    assert.ok(modulate(lfo, 0)[key] < s[key], key)
    assert.ok(modulate(detector, 0, 0.2)[key] > s[key], key)
  }
  assert.deepEqual(validateSettings(legacy), defaults)
  assert.equal(defaults.audioHammer, 0)
  assert.ok(forgeUniforms(defaults, new ForgeDrive(), 60).every((value) => value === 0))
})

test('each forge gesture moves its own controls over a complete controller sweep', () => {
  const rack = macros(s)
  const used = new Set()
  assert.equal(rack.filter(slot => slot.section !== 'Music').length, 8)
  for (const { label, targets, section } of rack) {
    const visual = targets.filter(({ key }) => !key.startsWith('audio'))
    for (const { key } of targets) {
      assert.ok(!used.has(key), key)
      used.add(key)
    }
    const music = section === 'Music'
    if (music) assert.equal(visual.length, 0)
    const assigned = music ? targets : visual
    for (const end of [0, 100]) {
      assert.ok(assigned.filter((t) => targetValue(t, end) !== s[t.key]).length >= 2, label)
    }
    const values = new Set()
    for (let i = 0; i < 128; i++) values.add(assigned.map((t) => targetValue(t, (i * 100) / 127)).join('/'))
    if (music) assert.ok(values.size >= 16, label)
    else assert.equal(values.size, 128, label)
  }
  for (const key of Object.keys(forgeDials)) assert.ok(used.has(key), key)
  const targets = (settings) => macros(settings).flatMap((slot) => slot.targets.map((t) => t.key))
  assert.ok(targets(s).includes('audioHammer'))
  assert.ok(!targets({ ...s, audioHammer: 0 }).includes('audioHammer'))
  assert.ok(!targets({ ...s, tideWheel: 0 }).includes('forgeSparks'))
  assert.ok(!targets({ ...s, oreForge: 0 }).includes('forgeHeat'))
})

test('every roller touches the short arm, lifts the hammer and clears its fall', () => {
  const { radius, roller, half, x, y, cams } = helve
  let releases = 0
  let contacts = 0
  let maximum = 0
  let previous = 0
  for (let i = 0; i <= 4096; i++) {
    const phase = (i * tau) / 4096
    const a = hammerTilt(phase)
    assert.ok(a >= 0 && a < 0.25)
    maximum = Math.max(maximum, a)
    if (previous > 0 && !a) releases++
    previous = a
    // Inverse rotation about the trunnion gives a point-to-rectangle
    // distance to the top corner, including the instant of release.
    const u = radius * Math.sin(phase) - x
    const v = -radius * Math.cos(phase) - y
    const along = u * Math.cos(a) - v * Math.sin(a)
    const rise = u * Math.sin(a) + v * Math.cos(a)
    const clearance = Math.hypot(Math.max(0, along - tailLength), Math.max(0, rise - half)) - roller
    assert.ok(clearance >= -1e-8, clearance)
    if (clearance < 1e-8) contacts++
  }
  assert.equal(releases, cams)
  assert.ok(contacts > 500 && maximum > 0.2)
})

test('the rendered die lands on the billet and the wheel has no doubled facets', () => {
  for (const preview of [true, false]) {
    const [hx, hy, hz] = wheelHub(s)
    const yaw = wheelYaw(s)
    const cosine = Math.cos(yaw),
      sine = Math.sin(yaw)
    const die = []
    let top = -Infinity
    terraceArchitecture(
      s,
      (a, b, c, material) => {
        if (material === 6 + 21 / 256) top = Math.max(top, a[1], b[1], c[1])
        if (material !== 6 + 18 / 256) return
        for (const [x, y, z] of [a, b, c]) {
          const arm = (x - hx) * cosine - (z - hz) * sine - helve.x * s.tideWheel
          die.push([arm, y - hy - helve.y * s.tideWheel])
        }
      },
      preview,
    )
    const base = hy + helve.y * s.tideWheel
    near(top, base - helve.depth * s.tideWheel)
    for (let i = 0; i < 256; i++) {
      const a = hammerTilt((i * tau) / 256)
      const bottom = Math.min(...die.map(([x, y]) => base + y * Math.cos(a) - x * Math.sin(a)))
      if (a) assert.ok(bottom > top)
      else near(bottom, top)
    }
    const faces = new Set()
    let rim = 0
    wheelGeometry((a, b, c) => {
      const vertices = [a, b, c].map((p) => {
        assert.ok(p.every(Number.isFinite))
        rim = Math.max(rim, Math.hypot(p[0], p[1]))
        return p.map((v) => Math.round(v * 1e6)).join(',')
      })
      assert.equal(new Set(vertices).size, 3)
      const key = vertices.sort().join('/')
      assert.ok(!faces.has(key), key)
      faces.add(key)
    }, preview)
    assert.ok(rim >= 1.77 && rim < 1.79, rim)
    assert.ok(faces.size > 0 && faces.size < 14000)
  }
})

test('landscape collisions leave the wheel pit and the plunge pool open', () => {
  const w = s.tideWheel
  const [hx, hy, hz] = wheelHub(s)
  const yaw = wheelYaw(s)
  const [cx, cz] = furnaceBase(s.oreForge)
  for (const preview of [true, false]) {
    const { vertices, solidCount } = landscape(s, preview)
    const terrain = new Terrain(vertices, solidCount, s.basin, s.depth)
    const mill = (x, z) =>
      terrain.at(
        hx + w * (x * Math.cos(yaw) + z * Math.sin(yaw)),
        hz + w * (z * Math.cos(yaw) - x * Math.sin(yaw)),
      )
    const hearth = (x, z) =>
      terrain.at(
        cx + x * Math.cos(furnaceYaw) + z * Math.sin(furnaceYaw),
        cz + z * Math.cos(furnaceYaw) - x * Math.sin(furnaceYaw),
      )
    for (let i = -10; i <= 10; i++) assert.ok(mill(i * 0.165, 0) < -w * s.tideDraft)
    for (let i = 0; i < 26; i++) assert.ok(terrain.at(-0.72, i * 0.2 - 1) < 0)
    const top = hy + w * (helve.y - helve.depth)
    assert.ok(Math.abs(mill(helve.die, helve.z) - top) < 0.03)
    assert.ok(hearth(0, 2.121) > 1.09)
    const steps = [2.861, 3.161, 3.461].map((z) => hearth(-0.631, z))
    assert.ok(steps[0] > steps[1] && steps[1] > steps[2] && steps[2] > 0)
  }
})

test('the phase clock survives modulation, reversal and a stationary wheel', () => {
  const drive = new ForgeDrive()
  const dt = 1 / 120
  const still = { ...s, tideDrive: 0 }
  const previous = drive.motion(s, 25.6)
  drive.advance(still, 25.6, dt)
  // A scene with no recorded phase may start at any time.
  near(drive.phase, new ForgeDrive().motion(still, 0).phase)
  drive.clear()
  drive.advance(s, 25.6, dt)
  near(drive.phase, (previous.phase + ((s.tideDrive * Math.PI) / 30) * dt) % tau)
  const held = drive.phase
  const age = drive.age
  drive.advance(still, 25.6 + dt, dt)
  near(held, drive.phase)
  near(drive.age, Math.min(10, age + dt))
  assert.equal(drive.sound(still, 25.6 + 2 * dt), undefined)
  drive.advance({ ...s, tideDrive: -s.tideDrive }, 25.6 + 2 * dt, dt)
  near(drive.phase, previous.phase)
  drive.advance(defaults, 25.6 + 3 * dt, dt)
  assert.equal(drive.phase, undefined)

  for (const tideDrive of [5, -5]) {
    const run = { ...s, tideDrive }
    drive.clear()
    let hits = 0
    let seed
    for (let i = 0; i < 1440; i++) {
      const t = 0.1 + i * dt
      drive.advance(run, t, dt)
      const [phase, tilt, time, key] = forgeUniforms(run, drive, t + dt)
      near(phase, new ForgeDrive().motion(run, t + dt).phase)
      if (time < dt - 1e-9) {
        near(tilt, 0)
        hits++
        seed = key
      }
      if (seed != null && time < 0.8) assert.equal(key, seed)
    }
    assert.equal(hits, helve.cams)
  }
})

test('scene files and links preserve the impact age and the actual wheel angle', async () => {
  const sim = new Simulation()
  const rig = new CameraRig()
  rig.frame(s)
  sim.advance(0.1, s)
  sim.advance(0.1, { ...s, tideDrive: -2 })
  assert.ok(sim.forge.phase > 0)
  const before = forgeUniforms(s, sim.forge, sim.time)
  const text = sceneJSON(s, rig, sim, index)
  const link = new URL(await shareURL(text, 'https://example.test/'))
  for (const json of [text, await readShare(link.hash)]) {
    const restored = new Simulation()
    const camera = new CameraRig()
    const recalled = restoreScene(json, camera, restored)
    assert.equal(recalled.index, index)
    assert.deepEqual(forgeUniforms(recalled.settings, restored.forge, restored.time), before)
    restored.paused = true
    restored.advance(0.1, s)
    assert.deepEqual(forgeUniforms(s, restored.forge, restored.time), before)
  }
  for (const bad of [{ phase: 2 * tau, age: 1 }, { phase: 2, age: -1 }, { phase: 2 }, []]) {
    const invalid = JSON.parse(text)
    invalid.physics.forge = bad
    assert.throws(() => restoreScene(JSON.stringify(invalid), rig, sim))
    assert.deepEqual(forgeUniforms(s, sim.forge, sim.time), before)
  }
  const legacy = JSON.parse(text)
  delete legacy.physics.forge
  restoreScene(JSON.stringify(legacy), rig, sim)
  assert.equal(sim.forge.phase, undefined)
  assert.ok(forgeUniforms(s, sim.forge, sim.time).every(Number.isFinite))
})

test('the Bells strip receives one anvil transient per contact, with scale and stereo width', () => {
  const drive = new ForgeDrive()
  const tones = []
  const ring = forgeBell((...tone) => tones.push(tone))
  const hit = drive.sound(s, 0.04)
  near(hit.at, 0)
  assert.ok(hit.pan > 0)
  assert.equal(drive.sound({ ...s, tideWheel: 0 }, 0.04), undefined)
  assert.equal(drive.sound({ ...s, oreForge: 0 }, 0.04), undefined)
  assert.equal(drive.sound(s, 0.4), undefined)
  ring(hit, 40, 100, s.audioRoot)
  ring(drive.sound(s, 0.07), 40, 100, s.audioRoot)
  assert.equal(tones.length, 4)
  near(tones[1][1], 4 * s.audioRoot)
  for (const [from, to, decay, level, pan] of tones) {
    assert.ok(from > 0 && to > 0 && decay > 0 && level > 0 && level < 1)
    near(pan, hit.pan)
  }
  const period = 60 / (s.tideDrive * helve.cams)
  ring(drive.sound(s, period + 0.04), 0, 100, s.audioRoot)
  assert.equal(tones.length, 4)
  ring(drive.sound({ ...s, tideWheel: 0.7 }, period * 2 + 0.04), 80, 0, s.audioRoot)
  assert.equal(tones.length, 8)
  assert.ok(tones[5][1] > tones[1][1])
  near(tones[5][3], 2 * tones[1][3])
  near(tones[5][4], 0)
  assert.ok(mixerBuses.find(({ id }) => id === 'Bells').sources.includes('audioHammer'))
  assert.equal(busAudible({ ...s, audioMixBellsMute: 1 }, 'Bells'), false)
})
