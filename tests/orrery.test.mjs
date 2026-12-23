import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Ray, Vector3 } from 'three'
import { m, setup, readGlobal, globalsLength } from './gpu-commands.mjs'

const deg = Math.PI / 180
const near = (a, b, epsilon = 1e-9) => assert.ok(Math.abs(a - b) <= epsilon, a + ' ≉ ' + b + ' ± ' + epsilon)
const along = (a, b, epsilon) =>
  a.forEach((v, i) => {
    near(v, b[i], epsilon)
  })
const circular = {
  ...m.defaults,
  orreryEnabled: true,
  orreryRate: 0,
  orreryHour: 0,
  orreryTilt: 0,
  orreryLatitude: 0,
  orreryBearing: 0,
  orreryMoonNode: 0,
  orreryMoonInclination: 0,
  orreryMoonEcc: 0,
  orreryMoonMean: 0,
  orreryPlanetNode: 0,
  orreryPlanetInclination: 0,
  orreryPlanetEcc: 0,
  orreryPlanetMean: 0,
  orreryPlanetRadius: 0,
  orreryShadow: 0,
  orrerySun: 1,
  orreryMoonRadius: 1,
  moonLight: 2,
  planetLight: 1,
  worldPower: 1,
}
const read = (patch = {}, time = 0) => m.orreryAt({ ...circular, ...patch }, time)
const program = (name) => m.orreryPrograms.find((item) => item.name === name).patch

test('Kepler residual, radial law, equal areas and period closure through e = 0.8', () => {
  for (const e of [0, 0.009, 0.055, 0.5, 0.799, 0.8]) {
    for (let angle = -180; angle <= 180; angle += 0.5) {
      const { E, x, y, distance } = m.kepler(angle, e)
      near(E - e * Math.sin(E), m.wrapDegrees(angle) * deg, 1e-12)
      near(Math.hypot(x, y), distance, 1e-12)
      near((x + e) ** 2 + (y * y) / (1 - e * e), 1, 1e-12)
      const after = m.kepler(angle + 0.0001, e),
        before = m.kepler(angle - 0.0001, e)
      const cross = x * (after.y - before.y) - y * (after.x - before.x)
      near(cross / (0.0002 * deg), Math.sqrt(1 - e * e), 2e-8)
    }
    near(m.kepler(0, e).distance, 1 - e)
    near(m.kepler(180, e).distance, 1 + e)
  }
  for (const body of ['Moon', 'Planet']) {
    const s = program('Retrograde')
    const at = m.orbitAt(s, body, 4.33)
    for (const turns of [-500, -1, 1, 31, 1000])
      along(m.orbitAt(s, body, 4.33 + turns * s['orrery' + body + 'Period']).axis, at.axis)
  }
})

test('Apsides, ascending nodes, pole crossing and retrograde direction are independent rotations', () => {
  const orbit = (patch, day = 0) =>
    m.orbitAt({ ...circular, orreryMoonPeriod: 4, ...patch }, 'Moon', day).axis
  along(orbit({}), [1, 0, 0])
  along(orbit({}, 1), [0, 1, 0])
  along(orbit({ orreryMoonInclination: 90 }, 1), [0, 0, 1])
  along(orbit({ orreryMoonInclination: 180 }, 1), [0, -1, 0])
  along(orbit({ orreryMoonInclination: 37, orreryMoonNode: 90 }), [0, 1, 0])
  along(orbit({ orreryMoonInclination: 37, orreryMoonNode: 90, orreryMoonPeri: 90 }), [
    -Math.cos(37 * deg),
    0,
    Math.sin(37 * deg),
  ])
  near(read({ orreryMoonEcc: 0.4 }).moon.radius, Math.asin(Math.sin(deg) / 0.6) / deg)
  near(read({ orreryMoonEcc: 0.4, orreryMoonMean: 180 }).moon.radius, Math.asin(Math.sin(deg) / 1.4) / deg)
})

test('Observer meridian, sunrise, solstices and the solar versus sidereal day', () => {
  near(read().star.altitude, 90)
  along(read({ orreryHour: -90 }).star.axis, [1, 0, 0])
  near(read({ orreryHour: -90, orreryMoonRadius: 0 }).daylight, 0.5)
  near(read({ orreryHour: 90 }).star.azimuth, -90)
  near(read({ orreryHour: 90, orreryBearing: 123 }).star.azimuth, 33)
  near(read({ orreryLatitude: 35 }).star.altitude, 55)
  for (const pole of [-90, 90]) {
    for (const season of [-90, 0, 90]) {
      for (const angle of [-180, -30, 0, 45, 168]) {
        near(
          read({ orreryLatitude: pole, orrerySeason: season, orreryTilt: 23.44, orreryHour: angle }).star
            .altitude,
          (23.44 * pole * season) / 8100,
        )
      }
    }
  }
  const s = { orreryRate: 0.1, orreryYear: 365.256, orrerySpin: 1 + 1 / 365.256, orreryMoonPeriod: 27.322 }
  along(read(s, 10).star.axis, read(s).star.axis)
  near(read(s, 5).star.altitude, -90, 1e-6)
  const synodic = 1 / (1 / s.orreryMoonPeriod - 1 / s.orreryYear)
  near(synodic, 29.531, 0.002)
  near(read(s, synodic * 10).solarGap, 0)
  assert.ok(read(s, s.orreryMoonPeriod * 10).solarGap > 26)
  near(read({ ...s, orreryRate: -0.1 }, 3).star.azimuth, -read(s, 3).star.azimuth)
})

test('Phase, bounce, totality and annularity respond to the same geometry', () => {
  const full = read({ orreryMoonMean: 180, orreryHour: 180 })
  near(full.moon.phase, 1)
  near(full.moon.bounce, 2 * Math.sin(deg) ** 2)
  near(full.sunlight, 0)
  near(read({ orreryMoonMean: 180 }).moon.bounce, 0)
  near(read({ orreryMoonMean: 90 }).moon.phase, 0.5)
  near(read().moon.phase, 0)
  near(read().hidden, 1)
  near(read().daylight, 0)
  near(read({ orreryMoonRadius: 0.5 }).daylight, 0.75)
  near(read({ orreryMoonRadius: 0 }).daylight, 1)
  near(read({ ...program('Totality') }).hidden, 1)
  near(read({ ...program('Ring of fire') }).hidden, (2.62 / 3.1) ** 2)
  const red = read({ orreryMoonMean: 180, orreryHour: 180, orreryShadow: 2 })
  near(red.eclipse, 1)
  near(red.moon.bounce, 0)
  near(read({ orreryMoonMean: 180, orreryShadow: 0 }).eclipse, 0)
  near(read({ orreryMoonMean: 180, orreryShadow: 12, orreryMoonRadius: 0 }).eclipse, 0)
})

test('Circular lens area includes exact tangencies, nested masks and double occultations', () => {
  near(m.coverage(1, 0, 0), 0)
  near(m.coverage(0, 1, 0), 0)
  near(m.coverage(1, 1, 2), 0)
  near(m.coverage(1, 2, 1), 1)
  near(m.coverage(1, 0.5, 0.5), 0.25)
  near(m.coverage(1, 1, 1), 2 / 3 - Math.sqrt(3) / (2 * Math.PI))
  for (let d = 0; d < 4; d += 0.015) {
    near(m.coverage(1, 2, d), 4 * m.coverage(2, 1, d))
    assert.ok(m.coverage(1, 2, d) >= m.coverage(1, 2, d + 0.01))
  }
  near(read({ orreryMoonRadius: 0.5, orreryPlanetRadius: 0.5 }).hidden, 0.25)
  near(
    read({ orreryMoonRadius: 0.5, orreryPlanetRadius: 0.5, orreryMoonMean: -0.5, orreryPlanetMean: 0.5 })
      .hidden,
    0.5,
    1e-6,
  )
  // Each mask is fully inside the source. Their intersection admits an
  // independent closed-form comparison for the numerical triple region.
  for (const offset of [0.02, 0.05, 0.1, 0.19, 0.3, 0.39]) {
    const both = read({
      orreryMoonRadius: 0.4,
      orreryPlanetRadius: 0.4,
      orreryMoonMean: -offset,
      orreryPlanetMean: offset,
    })
    near(both.hidden, 0.16 * (2 - m.coverage(0.4, 0.4, offset * 2)), 0.00015)
  }
})

test('Heliocentric parallax separates inferior and superior conjunctions and guards co-location', () => {
  // P/T = 1/8 => a/a_observer = 1/4. Put this planet successively
  // between us and the Sun, beyond the Sun and along its positive y axis.
  const s = {
    orrerySolar: true,
    orreryPlanetPeriod: 1,
    orreryYear: 8,
    orreryPlanetRadius: 2,
    orreryMoonRadius: 0,
  }
  const inferior = read({ ...s, orreryPlanetMean: 180 })
  const superior = read(s)
  const tangent = read({ ...s, orreryPlanetMean: 90 })
  near(inferior.planet.phase, 0)
  near(superior.planet.phase, 1)
  assert.equal(inferior.behindSun, false)
  assert.equal(superior.behindSun, true)
  near(superior.hidden, 0)
  near(Math.sin(inferior.planet.radius * deg), Math.sin(2 * deg) / 3)
  near(Math.sin(superior.planet.radius * deg), Math.sin(2 * deg) / 5)
  near(inferior.hidden, inferior.planet.radius ** 2)
  near(tangent.planetGap, Math.atan(0.25) / deg)
  near(tangent.planet.phase, 0.5 * (1 + 1 / Math.sqrt(17)))
  const contact = read({ ...s, orreryPlanetPeriod: 8, orreryPlanetMean: 180 })
  near(contact.planet.radius, 0)
  near(contact.planet.bounce, 0)
  near(contact.hidden, 0)
})

test('Inverse Kepler alignment on moving, tilted and retrograde paths at arbitrary epochs', () => {
  for (const tilt of [0, 81.75, 89.999, 180]) {
    for (const e of [0, 0.055, 0.8]) {
      const s = {
        ...m.defaults,
        orreryEnabled: true,
        orreryRate: -0.0167,
        orreryMoonPeriod: 1.828,
        orreryMoonPeri: 71.5,
        orreryMoonInclination: tilt,
        orreryMoonEcc: e,
        orreryDay: 77,
      }
      for (const t of [0, 0.65, 511.7, 61442.7]) {
        for (const elongation of [0, 90, 180]) {
          const patch = m.alignMoon(s, t, elongation)
          assert.deepEqual(Object.keys(patch).sort(), ['orreryMoonMean', 'orreryMoonNode'])
          const frame = m.orreryAt({ ...s, ...patch }, t)
          near(frame.solarGap, elongation, 3e-6)
          near(frame.moon.phase, (1 - Math.cos(elongation * deg)) / 2)
        }
      }
    }
  }
})

test('A synchronously rotating site holds its parent near the meridian with optical libration', () => {
  for (const [name, libration] of [
    ['Europa clock', 1.03],
    ['Titan clock', 3.33],
  ]) {
    const s = program(name)
    const altitudes = []
    for (let j = 0; j <= 144; j++) {
      const frame = read(s, (j * s.orreryPlanetPeriod) / s.orreryRate / 144)
      altitudes.push(frame.planet.altitude)
      near(frame.planet.azimuth, 0)
    }
    near(altitudes[0], 18)
    near(altitudes.at(-1), 18, 0.04)
    near((Math.max(...altitudes) - Math.min(...altitudes)) / 2, libration, 0.04)
  }
})

test('Equilibrium tide reaches two bulges and springs exceed neaps independently of waterfall gravity', () => {
  const s = { ...circular, orreryTide: 0.4, gravity: 1.62, ripple: 0, whirlSpeed: 0 }
  const tide = (patch) => m.poolTide({ ...s, ...patch }, 0)
  near(tide({}), 0.4)
  near(tide({ orreryHour: 180 }), 0.4)
  near(tide({ orreryHour: 90 }), -0.2)
  near(tide({ orreryHour: -90 }), -0.2)
  near(tide({ orreryMoonMean: 180 }), 0.4)
  near(tide({ orreryMoonMean: 90 }), (0.4 * (-0.5 + 0.46)) / 1.46)
  near(tide({ orreryMoonEcc: 0.5, orreryMoonMean: 180 }), (0.4 * (1 / 27 + 0.46)) / 1.46)
  near(tide({ orreryMoonRadius: 0 }), 0.4)
  near(tide({ hardFloor: true }), 0)
  near(tide({ orreryEnabled: false }), 0)
  near(tide({ gravity: 9.8 }), 0.4)
  near(m.fallTime(s), m.fallTime({ ...s, orreryEnabled: false }))
  near(m.fallTime(s) / m.fallTime({ ...s, gravity: 9.8 }), Math.sqrt(9.8 / 1.62))
  const sim = new m.Simulation()
  const ray = new Ray(new Vector3(0, 3, 1.5), new Vector3(0, -1, 0))
  for (const hour of [0, 45, 90, 130, 180]) {
    const patch = { ...s, orreryHour: hour }
    const frame = m.orreryAt(patch, 0)
    near(frame.tide, m.poolTide(patch, 0))
    near(sim.pickPool(ray, patch).y, frame.tide, 1e-5)
    near(sim.poolLevel(patch, 0, 1.5), frame.tide)
    assert.ok(Math.abs(frame.tide) <= m.displacementLimit(patch, 0, sim.rings))
    const waves = { ...patch, ripple: 100 }
    near(sim.poolLevel(waves, 0, 1.5) - sim.poolLevel({ ...waves, orreryEnabled: false }, 0, 1.5), frame.tide)
  }
})

test('Every dial validates, has one owner and can reproduce each program without touching other fields', () => {
  const keys = Object.keys(m.orreryDefaults).sort()
  assert.equal(keys.length, 30)
  assert.ok(keys.every(k => m.instruments.orrery.keys.includes(k)))
  const legacy = { ...m.defaults }
  for (const key of keys) {
    delete legacy[key]
    assert.equal(m.instrumentFor(key), 'orrery', key)
    assert.ok(m.orreryAdvice[key].length > 25)
    if (!m.controls[key]) continue
    const [, min, max, step] = m.controls[key]
    assert.ok(m.assignable(key), key)
    for (const value of [min - step, max + step, NaN, Infinity])
      assert.throws(() => m.validateSettings({ ...m.defaults, [key]: value }), key)
  }
  assert.deepEqual(m.validateSettings(legacy), m.defaults)
  for (const { name, patch } of m.orreryPrograms) {
    assert.deepEqual(Object.keys(patch).sort(), keys)
    let state = m.defaults
    const settings = m.validateSettings({ ...m.defaults, ...patch })
    for (const key of m.sceneRecipe(settings)) {
      const value = settings[key]
      if (typeof value === 'number') {
        assert.equal(m.exactValue(key, String(value)), value, name + ' ' + key)
        const [, lo, , step] = m.controls[key],
          ticks = (value - lo) / step
        near(ticks, Math.round(ticks), 1e-5)
      }
      state = m.applyPatch(state, { [key]: value })
    }
    assert.deepEqual(state, settings, name)
  }
})

test('All 26 destinations respond to A–D plus sidechain and survive JSON and compressed share links', async () => {
  let s = {
    ...m.preset(0),
    ...program('Earth clock'),
    orreryDay: -3.25,
    orreryRate: -0.007,
    orreryTide: 0.213,
  }
  for (const [key, [, min, max]] of Object.entries(m.orrery.controls)) {
    const range = { min: min + (max - min) * 0.25, max: min + (max - min) * 0.75, curve: 1, scale: 1 }
    let individual = { ...s, routes: {}, routeAmounts: {}, routeRanges: {} }
    individual = { ...individual, ...m.editMapping(individual, { key, bit: 16, amount: 1, range }) }
    near(m.modulate(individual, 0, 0)[key], range.min, 1e-7)
    near(m.modulate(individual, 0, 1)[key], range.max, 1e-7)
    for (const bit of [1, 2, 4, 8, 16])
      s = { ...s, ...m.editMapping(s, { key, bit, amount: bit === 2 ? -0.4 : 0.2, range }) }
    assert.equal(s.routes[key], 31)
  }
  const camera = new m.CameraRig(),
    sim = new m.Simulation()
  camera.frame(s)
  sim.time = 123.625
  const json = m.sceneJSON(s, camera, sim, 0)
  const url = await m.shareURL(json, 'https://cascade.test/')
  for (const saved of [json, await m.readShare(new URL(url).hash)]) {
    const copy = new m.Simulation()
    const { settings } = m.restoreScene(saved, new m.CameraRig(), copy)
    near(copy.time, sim.time)
    for (const key of Object.keys(m.orreryDefaults)) {
      assert.equal(settings[key], s[key], key)
      assert.deepEqual(settings.routeRanges[key], s.routeRanges[key])
      assert.deepEqual(settings.routeAmounts[key], s.routeAmounts[key])
    }
    const check = (state, time) => m.orreryAt(m.modulate(state, 14.6, 0.136), time)
    assert.deepEqual(check(settings, copy.time), check(s, sim.time))
  }
})

test('Sun direction, radiance, bow, body placement, tide and shadow reach each GPU globals buffer', () => {
  const { s, device, renderer, maps, output, rig, sim } = setup({
    ...program('Twin arcs'),
    orreryTide: 0.275,
    orreryRate: 0.0063,
    bowTurn: 0,
    bowTilt: 0,
    shutter: 0,
    shadows: true,
    moon: 2.5,
    planet: 7.1,
    moonSpeed: 0.82,
    orbitSpeed: 0.44,
  })
  const render = (settings, time) => {
    device.log.uniforms.length = 0
    sim.time = time
    renderer.render(output, rig, sim, settings, 0)
    const passes = device.log.uniforms.filter((u) => u.length === globalsLength)
    assert.ok(passes.length)
    return passes
  }
  try {
    for (const sample of [
      s,
      { ...s, ...program('Totality') },
      { ...s, ...program('Earth clock') },
      { ...s, ...program('Spring tide') },
      { ...s, ...program('Copper moon') },
      { ...s, hardFloor: true },
    ]) {
      for (const t of [0, 43.28]) {
        const f = m.orreryAt(sample, t)
        for (const data of render(sample, t)) {
          const vec = (field) => readGlobal(data, field)
          along(vec('sun').slice(0, 3), f.star.axis, 1e-6)
          along(vec('prismSource').slice(0, 3), f.star.axis, 1e-6)
          near(vec('droplet')[3], f.sunlight, 1e-6)
          along(vec('bounce').slice(0, 2), [f.moon.bounce, f.planet.bounce], 1e-6)
          for (const key of ['moon', 'planet']) {
            const body = f[key]
            along(vec(key).slice(0, 3), [body.radius * deg, body.azimuth * deg, body.altitude * deg], 1e-6)
          }
          const uniforms = ['orrery', 'planetSun', 'moonSun'].flatMap(vec)
          along(uniforms, m.orreryUniforms(sample, f), 1e-6)
        }
      }
    }
    const manual = { ...s, orreryEnabled: false }
    const data = render(manual, 39.71).at(-1)
    along(readGlobal(data, 'orrery'), [0, 0, 0, 0])
    near(readGlobal(data, 'droplet')[3], s.sunlight, 1e-6)
    near(readGlobal(data, 'planet')[1], (s.longitude + 39.71 * s.orbitSpeed) * deg, 1e-6)
    near(readGlobal(data, 'moon')[1], (s.moonX + 39.71 * s.moonSpeed) * deg, 1e-6)
    near(
      readGlobal(data, 'bounce')[0],
      m.orbitalIrradiance(s.moon, s.moonPhase, s.moonLight, s.worldSunHeight),
      1e-6,
    )
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('Clock changes invalidate static skies, agree with live math and retain hand-aimed bow trim', () => {
  const s = {
    ...m.defaults,
    ...program('Spring tide'),
    backdrop: 'Milky Way',
    skyDrift: 0,
    planet: 0,
    moon: 0,
    aerialHaze: 0,
    lunarRadius: 0,
    veilDensity: 0,
    sunBPower: 0,
    sunCPower: 0,
    cityClouds: 0,
    cityTowers: 0,
    cityWorks: 0,
    citySigns: 0,
    bowTurn: 5.2,
    bowTilt: 3.9,
  }
  assert.equal(m.staticSkyKey(s, 720, 0, 0), '')
  assert.ok(m.staticSkyKey({ ...s, orreryEnabled: false }, 720, 0, 0))
  const t = 17.1
  const f = m.orreryAt(s, t)
  const manual = { ...s, sun: f.star.azimuth, elevation: f.star.altitude }
  along(m.bowSource(s, f.star), m.bowSource(manual))
  const math = Object.values(m.equations(s, t)).flat()
  for (const [label, expected] of [
    ['Orrery day', f.day],
    ['Sun azimuth', f.star.azimuth],
    ['Sun elevation', f.star.altitude],
    ['Solar eclipse', 100 * f.hidden],
    ['Moon phase', 100 * f.moon.phase],
    ['Pool tide', f.tide],
  ])
    near(math.find((item) => item.label === label).value, expected)
})

test('Extremes and long shots stay finite and bounded across the full control domain', () => {
  let seed = 48151623
  function next() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  // Every draw sets all of the dials, so one scene serves them all.
  const s = { ...circular }
  for (let i = 0; i < 2000; i++) {
    s.orrerySolar = i % 2 === 0
    for (const [key, [, min, max]] of Object.entries(m.orrery.controls)) {
      s[key] = i < 2 ? min : i < 4 ? max : i < 1000 ? (next() < 0.5 ? min : max) : min + next() * (max - min)
    }
    const t = i < 4 ? 1e6 : (2 * next() - 1) * 1e6
    const f = m.orreryAt(s, t)
    for (const body of [f.star, f.moon, f.planet]) {
      near(Math.hypot(...body.axis), 1)
      assert.ok(Math.abs(body.azimuth) <= 180 && Math.abs(body.altitude) <= 90)
    }
    for (const q of [f.hidden, f.daylight, f.eclipse, f.moon.phase, f.planet.phase]) {
      assert.ok(q >= 0 && q <= 1)
    }
    assert.ok(f.moon.radius <= 20.00001 && f.planet.radius <= 32.00001)
    assert.ok(m.orreryUniforms(s, f).every(Number.isFinite))
    near(f.tide, m.poolTide(s, t))
    assert.ok(Math.abs(f.tide) <= s.orreryTide + 1e-11)
  }
})

test('Period and year modulation follow the logarithmic controls and morph wraps azimuth', () => {
  for (const key of ['orreryYear', 'orreryPlanetPeriod', 'orreryMoonPeriod']) {
    const a = { ...circular, [key]: 1, orreryBearing: 170 }
    const b = { ...circular, [key]: 100, orreryBearing: -170 }
    const mid = m.morph(a, b, 0.5, false)
    near(mid[key], 10)
    near(Math.abs(mid.orreryBearing), 180)
    const range = { min: 1, max: 100, curve: 1, scale: 1 }
    const s = { ...a, ...m.editMapping(a, { key, bit: 16, amount: 1, range }) }
    near(m.modulate(s, 0, 0.5)[key], 10)
  }
})

test('Each public number changes a sky, light or pool input and all four oscillators move it', () => {
  const s = { ...m.defaults, ...program('Twin arcs'), orreryDay: 4, orreryRate: 0.0023, orreryTide: 0.21 }
  const signature = (settings) => {
    const frame = m.orreryAt(settings, 123)
    return [frame.star, frame.moon, frame.planet, m.greatMoonAt(settings, frame)]
      .flatMap((body) => [...body.axis, body.radius])
      .concat(m.orreryUniforms(settings, frame), frame.moon.bounce, frame.planet.bounce, frame.sunlight)
  }
  const reference = signature(s)
  for (const [key, [, min, max]] of Object.entries(m.orrery.controls)) {
    const settings = { ...s, [key]: min + (max - min) * 0.3472 }
    const values = signature(settings)
    assert.ok(
      values.some((x, i) => Math.abs(x - reference[i]) > 1e-9),
      key,
    )
    for (const bit of [1, 2, 4, 8]) {
      const driven = { ...settings, routes: { [key]: bit } }
      const samples = [0, 0.37, 1.134, 2.812].map((t) => m.modulate(driven, t)[key])
      assert.ok(Math.max(...samples) - Math.min(...samples) > 1e-10, key + ' on ' + bit)
    }
  }
})

test('Switching on the orrery preserves all authored sky directions even after a long session', () => {
  for (const seconds of [0, 37, 45000]) {
    for (let index = 0; index < m.presets.length; index++) {
      const s = m.preset(index)
      const original = m.manualSky(s, seconds)
      const linked = Object.assign(Object.create(s), m.matchCurrentSky(s, seconds))
      const frame = m.orreryAt(linked, seconds)
      for (const body of ['star', 'moon', 'planet']) along(original[body].axis, frame[body].axis, 1e-7)
      for (const id of ['B', 'C']) {
        along(m.companionAt(s, id).axis, m.companionAt(linked, id, frame).axis, 1e-7)
      }
      along(m.greatMoonAt(s).axis, m.greatMoonAt(linked, frame).axis, 1e-7)
    }
  }
})

test('Direct celestial placement turns a single manual, orbital or tracked body at the current time', () => {
  const place = (s, id, seconds) => {
    const frame = s.orreryEnabled ? m.orreryAt(s, seconds) : undefined
    if (id === 'B' || id === 'C') return m.companionAt(s, id, frame)
    if (id === 'lunar') return m.greatMoonAt(s, frame)
    return (frame ?? m.manualSky(s, seconds))[id === 'sun' ? 'star' : id]
  }
  const allowed = {
    moon: ['moonX', 'moonY'], planet: ['longitude', 'latitude'], sun: ['sun', 'elevation'],
    B: ['sunBAzimuth','sunBAlt'], C: ['sunCAzimuth','sunCAlt'], lunar: ['lunarAzimuth', 'lunarElevation'],
  }
  for (const [index, preset] of m.presets.entries()) {
    if (!['Lunar Falls', 'The Dreaming Reef', 'Amber Downpour', 'Two Dawns at Longdendale'].includes(preset.name)) continue
    const sample = m.preset(index)
    for (const orreryEnabled of [false,true]) for (const orreryPhaseLock of [false,true]) {
      const s = { ...sample, orreryEnabled, orreryPhaseLock, orrerySolar:false, orrerySpin:1.1, orreryRate:.002,
        moonSpeed:.01, orbitSpeed:-.1, sunBTrack:.7, sunCTrack:-.25, orreryLunarTrack:1 }
      for (const id of Object.keys(allowed)) {
        const seconds = 41
        const before = place(s,id,seconds)
        const patch = m.moveBody(s,id,seconds,5,2)
        const next = { ...s, ...patch }
        const after = place(next,id,seconds)
        const fields = orreryEnabled && id === 'sun' ? ['orrerySeason']
          : orreryEnabled && (id === 'moon' || id === 'planet')
            ? ['Node','Peri','Inclination'].map(part => 'orrery' + (id === 'moon' ? 'Moon' : 'Planet') + part)
            : allowed[id]
        assert.ok(Object.keys(patch).every(key => fields.includes(key)), JSON.stringify({id,patch}))
        for (const [key,value] of Object.entries(patch)) {
          const [, min, max] = m.controls[key]
          assert.ok(value >= min && value <= max, key)
        }
        assert.notDeepEqual(before.axis, after.axis)
        if (orreryEnabled && id === 'sun') continue
        if (id === 'moon' || id === 'planet' || !orreryEnabled) {
          near(m.wrapDegrees(after.azimuth-before.azimuth),5,.001)
          near(after.altitude-before.altitude,2,.001)
          near(after.radius,before.radius,.001)
        } else if (!Object.keys(patch).some(k => next[k] === m.controls[k][1])) {
          near(m.wrapDegrees(after.azimuth-before.azimuth),5,.001)
          near(after.altitude-before.altitude,2,.001)
        }
        if (id !== 'sun') along(place(next,'sun',seconds).axis, place(s,'sun',seconds).axis)
      }
    }
  }
})

test('A heliocentric planet stays on the original side of its tangent cone and keeps its orbit', () => {
  for (const period of [100, 700]) for (const mean of [0, 178]) {
    const s = { ...circular, orrerySolar:true, orreryPlanetMean:mean, orreryPlanetPeriod:period,
      orreryPlanetRadius:2, orreryLatitude:30, orreryDay:3 }
    const start = m.orreryAt(s,0)
    const small = m.orreryAt({...s,...m.moveBody(s,'planet',0,1,1)},0)
    near(m.wrapDegrees(small.planet.azimuth-start.planet.azimuth),1,.001)
    near(small.planet.altitude-start.planet.altitude,1,.001)
    assert.equal(small.behindSun,start.behindSun)
    const far = m.orreryAt({...s,...m.moveBody(s,'planet',0,132,20)},0)
    if (period === 100) {
      const limit = Math.asin((period / s.orreryYear)**(2/3))/deg
      near(far.planetGap,limit,.001)
    }
    along(start.star.axis, far.star.axis)
  }
})
