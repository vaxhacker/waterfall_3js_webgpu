import { test } from 'node:test'
import assert from 'node:assert/strict'
import { m, setup, globalsLength, readGlobal } from './gpu-commands.mjs'

const close = (a, b, tolerance = 1e-5) => assert.ok(Math.abs(a - b) < tolerance, `${a} vs ${b}`)
const controls = Object.entries(m.relics.controls)
const stops = m.meridian.map(({ name }) => m.presets.findIndex((scene) => scene.name === name))

test('Flooded city restores off in old scenes and only its six structures invalidate the shore', () => {
  const old = { ...m.defaults }
  const { fields, groups, recipes, base } = m.relicBank
  assert.deepEqual(
    [...fields, ...groups.flatMap((g) => g.fields)].sort(),
    Object.keys(m.relics.controls).sort(),
  )
  assert.equal(
    m.floodedCity(old, () => assert.fail('Unexpected ruins'), false),
    0,
  )
  for (const [key, [, min, max, step]] of controls) {
    delete old[key]
    const baked = m.relicTerrain.includes(key)
    assert.equal(m.assignable(key), !baked, key)
    assert.ok(m.relics.advice[key])
    const field = (value) => m.fieldKey({ ...m.defaults, [key]: value })
    assert.equal(field(min) !== field(max), baked, key)
    assert.throws(() => m.validateSettings({ ...m.defaults, [key]: max + step }))
  }
  assert.deepEqual(m.validateSettings(old), m.defaults)
  for (const { patch } of recipes) {
    const s = m.applyPatch(m.defaults, { ...base, ...patch })
    assert.deepEqual(m.validateSettings(s), s)
    assert.equal(s.floodEnabled, m.defaults.floodEnabled)
    const reset = m.applyPatch(s, { ...base, ...recipes[0].patch })
    for (const [key] of controls) assert.equal(reset[key], m.defaults[key])
  }
})

test('all three consecutive stops have editable controls, eight distinct masters and a sounding score', () => {
  assert.equal(stops.length, 3)
  for (const [i, index] of stops.entries()) {
    const { name, options } = m.meridian[i]
    assert.equal(index, stops[0] + i)
    assert.equal(!!options.relicDial, i === 2)
    assert.equal(
      m.presets.findLastIndex((p) => p.name === name),
      index,
    )
    const s = m.preset(index)
    assert.deepEqual(m.validateSettings(s), s)
    assert.equal(s.floodEnabled, i === 1)
    if (i === 1) {
      assert.equal(m.floodLevel(s, 0), 0)
      assert.equal(m.floodLevel(s, .34 * s.floodPeriod), 1.4)
      assert.equal(m.floodLevel(s, .97 * s.floodPeriod), 0)
    }
    for (const [key, value] of Object.entries(options))
      if (typeof value === 'number') assert.equal(m.exactValue(key, String(value)), value, `${name} ${key}`)
    const recipe = m.sceneRecipe(s)
    const rebuilt = recipe.reduce((state, key) => m.applyPatch(state, { [key]: s[key] }), m.defaults)
    for (const key of recipe) assert.equal(rebuilt[key], s[key], key)
    const slots = m.macros(s)
    assert.equal(slots.filter(slot => slot.section !== 'Music').length, 8)
    assert.ok(slots.length <= 12 && slots.slice(8).every(slot =>
      slot.section === 'Music' && slot.targets.length > 0 && slot.targets.every(t => t.key.startsWith('audio'))))
    const targets = slots.flatMap((slot) => slot.targets.map((t) => t.key))
    assert.equal(new Set(targets).size, targets.length, name)
    assert.ok(slots.slice(0, 8).filter((slot) => slot.targets.some((t) => t.key.startsWith('audio'))).length >= 4, name)
    for (const key of ['relicBlue', 'relicAmber', 'relicPatina', 'relicGilding'])
      assert.ok(targets.includes(key))
    assert.ok(s.audioBells && s.audioChoir && s.audioRoar)
    const cleared = m.applyPatch(s, m.relicBank.base)
    assert.ok(m.macros(cleared).every((slot) => slot.targets.every((t) => !t.key.startsWith('relic'))))
  }
})

function site(patch, preview) {
  const s = { ...m.defaults, ...patch }
  const data = []
  const bare = m.floodedCity(
    s,
    (a, b, c, kind, finish) => {
      assert.ok(kind === 4 || (kind > 6 && kind <= 6 + 27 / 256), kind)
      const [x, y, z] = b.map((n, i) => n - a[i]),
        [u, v, w] = c.map((n, i) => n - a[i])
      assert.ok(Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) > 1e-11)
      for (const point of [a, b, c]) data.push(...point, 0, 0, 0, kind, finish)
    },
    preview,
  )
  assert.ok(data.length && data.length / 24 < (preview ? 7200 : 18000))
  assert.ok(data.every(Number.isFinite))
  return {
    bare,
    vertices: data.length / 8,
    terrain: new m.Terrain(new Float32Array(data), data.length / 8, s.basin, s.depth),
  }
}

test('bank fixtures displace the pool at either detail while water can pass under the gate and galleries', () => {
  const max = Object.fromEntries(controls.map(([key, [, , top]]) => [key, top]))
  for (const preview of [false, true]) {
    const all = site(max, preview)
    const instruments = site({ relicGauge: 2, relicSteps: 16, relicDial: max.relicDial }, preview)
    assert.equal(all.bare, instruments.vertices)
    const ground = all.terrain
    for (let z = -2; z <= 7; z += 0.16) assert.ok(ground.at(-0.72, z) < 0, z)
    for (const side of [-1, 1]) {
      assert.ok(ground.at(-0.72 + 4.42 * side, -1.034) > 4)
      assert.ok(ground.at(-0.72 + 5.83 * side, 2.53) > 3)
      assert.ok(ground.at(-0.72 + 5.83 * side, 3.65) < 0)
      assert.ok(ground.at(-0.72 + 4.28 * side, 1.31) > 1.5)
    }
    assert.ok(ground.at(3.026, 3.923) > 0.79)
    const steps = site({ relicSteps: 16 }, preview).terrain
    for (let z = 1.83; z < 3.12; z += 0.05) assert.ok(ground.at(-5, z) > 1.5, z)
    for (let i = 0; i < 16; i++) {
      const a = (i + 0.5) * 0.059
      close(steps.at(1.13 - 5.85 * Math.cos(a), 3.014 + 5.85 * Math.sin(a)), 1.658 - 0.152 * i)
    }
    for (const [key, [, , , step]] of controls.filter(([key]) => m.relicTerrain.includes(key)))
      site({ [key]: step }, preview)
  }
})

test('the gauge carries fixed ten-centimetre intervals and has wet clearance right round the post', () => {
  for (const preview of [false, true]) {
    const s = m.preset(stops[1])
    const { terrain } = m.landscapes.read(s, preview)
    for (const x of [1.2, -2.64]) {
      assert.ok(terrain.at(x, 4.86) > 1.4)
      for (const [dx, dz] of [
        [0.56, 0],
        [-0.56, 0],
        [0, 0.56],
        [0, -0.56],
      ])
        assert.ok(terrain.at(x + dx, 4.86 + dz) < 0)
    }
    const marks = new Set()
    const gauge = { ...m.defaults, relicGauge: 1 }
    const bare = m.floodedCity(
      gauge,
      (a, b, c, kind) => {
        if (kind !== 6 + 27 / 256 || a[1] > 1.5) return
        const min = Math.min(a[1], b[1], c[1]),
          max = Math.max(a[1], b[1], c[1])
        if (max === min) return
        const cm = (min + max) * 50
        close(cm, Math.round(cm))
        marks.add(Math.round(cm))
      },
      preview,
    )
    assert.ok(bare > 0)
    assert.deepEqual(
      [...marks],
      Array.from({ length: 15 }, (_, i) => i * 10),
    )
  }
})

test('low tide exposes more of the inclined stair and still wets every side of each gauge', () => {
  const s = m.preset(stops[1])
  const sim = new m.Simulation()
  const { terrain } = m.landscapes.read(s, true)
  // Isolate the astronomical tide from any other animation in this shot.
  const tide = {
    ...m.defaults,
    ripple: 0,
    orreryEnabled: true,
    orreryTide: 0.4,
    orreryRate: 0,
    orreryLatitude: 0,
    orreryTilt: 0,
    orreryMoonEcc: 0,
    orreryMoonMean: 0,
    orreryMoonNode: 0,
  }
  const treads = Array.from({ length: 16 }, (_, i) => {
    const bearing = (i + 0.5) * 0.059
    return terrain.at(1.13 - 5.85 * Math.cos(bearing), 3.014 + 5.85 * Math.sin(bearing))
  })
  const wet = (level) => treads.filter((y) => y < level).length
  for (const [hour, level, covered] of [
    [90, -0.2, 3],
    [0, 0.4, 7],
  ]) {
    const state = m.validateSettings({ ...tide, orreryHour: hour })
    const water = sim.poolLevel(state, -2.64, 4.86)
    close(water, level)
    assert.equal(wet(water), covered)
    for (const x of [-2.64, 1.2])
      for (const [dx, dz] of [
        [-0.56, 0],
        [0.56, 0],
        [0, -0.56],
        [0, 0.56],
      ]) {
        assert.ok(terrain.at(x + dx, 4.86 + dz) < water)
      }
  }
  // The datum and the last graduation are fixed on the monument.
  assert.equal(wet(0), 5)
  assert.equal(wet(1.4), 14)
})

test('bronze and glass reach both cameras without rebuilding geometry or moving the museum settings', () => {
  const { device, output, rig, sim, renderer, maps, s } = setup({
    ...m.preset(stops[0]),
    reflection: 100,
    quality: 'High',
  })
  try {
    for (const strength of [0, 1, 0]) {
      const state = {
        ...s,
        relicBlue: 1.4 * strength,
        relicAmber: 1.7 * strength,
        relicPatina: 34 * strength,
        relicGilding: 58 * strength,
      }
      const before = renderer.terrain
      renderer.syncTerrain(state, sim)
      assert.equal(renderer.terrain, before)
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, state, 0)
      const frames = device.log.uniforms.filter((x) => x.length === globalsLength)
      assert.equal(frames.length, 2)
      for (const u of frames) {
        assert.deepEqual(
          readGlobal(u, 'relic'),
          [1.4, 1.7, 0.34, 0.58].map((v) => Math.fround(v * strength)),
        )
        close(readGlobal(u, 'museum')[0], s.museumRelief / 100)
      }
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})
