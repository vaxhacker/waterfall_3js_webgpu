import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const rad = Math.PI / 180
const near = (actual, expected, epsilon = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} ≉ ${expected} ± ${epsilon}`)
const along = (actual, expected, tolerance) => {
  assert.equal(actual.length, expected.length)
  for (const [i, v] of actual.entries()) near(v, expected[i], tolerance)
}
const horizontal = (az, alt) => [
  Math.sin(az * rad) * Math.cos(alt * rad),
  Math.sin(alt * rad),
  -Math.cos(az * rad) * Math.cos(alt * rad),
]
const frameAt = (s, t) => m.orreryAt(s, t)
const scene = (name) => m.preset(m.sceneIndex(name))
const sequence = ['Four False Suns', 'Amber Downpour', 'The Crossing on Nysa']

test('horizontal plate deviation follows prism refraction, independent of the circular halo', () => {
  // Independently sweep the incident ray through both vertical faces.
  // The vertical component of the wave vector is conserved at each face.
  for (const [elevation, expected] of [
    [0, 22],
    [10, 22.65],
    [30, 28.92],
    [50, 51.92],
    [60, 100.61],
  ]) {
    const n = 2 * Math.sin(41 * rad)
    const projected = Math.hypot(Math.sqrt(n * n - 1), Math.cos(elevation * rad)) / Math.cos(elevation * rad)
    let least = Infinity
    for (let step = 0; step <= 9000; step++) {
      const i = step * 0.01 * rad
      const r = Math.asin(Math.sin(i) / projected)
      const outSine = projected * Math.sin(Math.PI / 3 - r)
      if (outSine <= 1) least = Math.min(least, (i + Math.asin(outSine)) / rad - 60)
    }
    const result = m.parhelionAzimuth(elevation)
    near(result, least, 0.00001)
    near(result, expected, 0.01)
    assert.ok(m.parhelionAzimuth(elevation, 22, -0.004) < result)
    assert.ok(m.parhelionAzimuth(elevation, 22, 0.006) > result)
  }
  for (const height of [61, 65, 89, 90]) assert.equal(m.parhelionAzimuth(height), undefined)
  for (const angle of [8, 20, 22, 31, 52]) {
    near(m.parhelionAzimuth(0, angle), angle)
    let last = angle
    for (let h = 0.1; h <= 90; h += 0.1) {
      const d = m.parhelionAzimuth(h, angle) ?? 120
      assert.ok(d >= last && d <= 120)
      last = d
    }
  }
})

test('day zero anchors the bearing, tracking preserves declination and the pole and rate can reverse', () => {
  const base = {
    ...m.defaults,
    orreryEnabled: true,
    orreryLatitude: 0,
    orreryBearing: 0,
    orrerySpin: 1,
    orreryRate: 0.1,
    sunBPower: 1,
    sunBAzimuth: 90,
    sunBAlt: 0,
    sunBTrack: 1,
  }
  const at = (t, patch = {}) => {
    const s = { ...base, ...patch }
    return m.companionAt(s, 'B', frameAt(s, t))
  }
  along(at(0).axis, [1, 0, 0])
  along(at(2.5).axis, [0, 1, 0])
  along(at(5).axis, [-1, 0, 0])
  along(at(7.5).axis, [0, -1, 0])
  along(at(10).axis, at(0).axis)
  for (const patch of [{ sunBTrack: -1 }, { orreryRate: -0.1 }, { orrerySpin: -1 }])
    along(at(2.5, patch).axis, at(-2.5).axis)
  along(at(100, { sunBTrack: 0, orreryDay: 0.4 }).axis, at(0).axis)
  along(m.companionAt({ ...base, orreryEnabled: false }, 'B').axis, at(0).axis)
  for (const lat of [-90, -51, 0, 24, 90]) {
    for (const north of [-180, -12.5, 76, 180]) {
      const pole = new Vector3(...horizontal(north, lat))
      const s = {
        ...base,
        orreryLatitude: lat,
        orreryBearing: north,
        sunCAlt: 28,
        sunCAzimuth: -117,
        sunCPower: 0.73,
        sunCTrack: 1,
        sundogs: 1,
        haloRadius: 52,
        dispersion: 3,
      }
      const first = new Vector3(...horizontal(s.sunCAzimuth, s.sunCAlt))
      for (const t of [-1000000, -27, -0.05, 0, 0.01, 2.5, 85.11, 1e6]) {
        const frame = frameAt(s, t)
        const star = m.companionAt(s, 'C', frame)
        near(Math.hypot(...star.axis), 1)
        near(new Vector3(...star.axis).dot(pole), first.dot(pole))
        assert.ok(star.daylight >= 0 && star.daylight <= 1)
        assert.ok(m.sunsUniforms(s, frame).every(Number.isFinite))
      }
    }
  }
})

test('each distant light sees the union of the lunar and planetary silhouettes and its own horizon', () => {
  const eclipse = m.orreryPrograms.find(({ name }) => name === 'Totality').patch
  const s = {
    ...m.defaults,
    ...eclipse,
    sunBAzimuth: 0,
    sunBAlt: 17,
    sunBSize: 3,
    sunBPower: 1.21,
    sunCAzimuth: 30,
    sunCAlt: 12,
    sunCPower: 0.58,
    orreryMoonRadius: 1.5,
    orreryPlanetRadius: 1.5,
    orreryPlanetMean: 0,
    orreryPlanetNode: 0,
    orreryPlanetInclination: 0,
    orreryPlanetEcc: 0,
  }
  const daylight = (patch = {}, id = 'B') => {
    const scene = { ...s, ...patch }
    return m.companionAt(scene, id, frameAt(scene, 0)).daylight
  }
  near(daylight(), 0.75)
  near(daylight({ orreryPlanetRadius: 0 }), 0.75)
  near(daylight({ orreryMoonRadius: 0 }), 0.75)
  near(daylight({ orreryMoonRadius: 4 }), 0)
  near(daylight({ orreryPlanetRadius: 6 }), 0)
  near(daylight({ orreryPlanetRadius: 6 }, 'C'), 1)
  for (const alt of [-45, -3, -1.5, 0, 1.5, 3, 45]) {
    const visible = daylight({ sunBAlt: alt })
    near(visible + daylight({ sunBAlt: -alt }), 1)
    if (alt === 0) near(visible, 0.5)
    if (alt >= 3) near(visible, 1)
  }
})

test('methane has a wider primary, an inside echo and independently editable dispersion and index', () => {
  const methane = m.applyPatch(m.defaults, { liquid: 'Methane' })
  assert.equal(methane.ior, 1.29)
  const cone = (s, order) => m.sprayDispersion(s).map((shift) => m.sprayAngle(s, shift, order) / rad)
  along(cone(methane, 1), [49.106, 48.771, 47.456], 0.001)
  along(cone(methane, 2), [38.34, 38.932, 41.267], 0.001)
  along(cone(m.defaults, 1), [42.56, 42.078, 41.214], 0.001)
  along(cone(m.defaults, 2), [50.022, 50.891, 52.451], 0.001)
  const spectrum = m.equations(methane, 0).Optics
  for (const order of [1, 2]) {
    const angles = cone(methane, order)
    for (const [i, label] of ['R', 'G', 'B'].entries())
      near(spectrum.find((r) => r.label === label + (order === 1 ? ' bow' : ' second bow')).value, angles[i])
    along(cone({ ...methane, bowChroma: 0 }, order), Array(3).fill(angles[1]))
    near(cone({ ...methane, ior: 1.333 }, order)[1], cone(m.defaults, order)[1])
  }
  const blend = { ...m.defaults, liquidB: 'Methane', liquidMix: 20, mixBias: 2 }
  const live = m.airState(blend, 0)
  assert.ok(live.ior > 1.29 && live.ior < 1.333)
  along(m.sprayDispersion(live), [-0.00265, 0, 0.007])
  const full = m.airState({ ...blend, liquidMix: 100 }, 0)
  along(cone(full, 1), cone(methane, 1))
  assert.equal(m.bowReading({ ...blend, liquidMix: 100 }), m.bowReading(methane))
  assert.match(m.bowReading(methane), /48.8°.+38.9° inside/)
  assert.match(m.bowReading({ ...methane, bowGain: 0 }), /Raise/)
  assert.doesNotMatch(m.bowReading({ ...methane, bowEcho: 0 }), /second/)
  assert.match(m.bowReading(m.applyPatch(m.defaults, { liquid: 'Liquid metal' })), /Choose Water/)
  const before = structuredClone(methane)
  m.waterLightUniforms(methane)
  assert.deepEqual(methane, before)
})

test('the reflected and direct passes pack the same three source axes, powers, plate offsets and arc trims', () => {
  const s = {
    ...scene(sequence[0]),
    quality: 'High',
    sunCPower: 0.71,
    sunCAlt: 16,
    sunCTrack: -0.4,
    sunCSpill: 1.8,
    bowTurn: 11,
    bowTilt: -3,
    bowVeil: 1,
    reflection: 110,
  }
  const { renderer, device, sim, rig, maps, output } = setup(s)
  try {
    for (const t of [0, 21, 124]) {
      sim.time = t
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, s, 0)
      const frames = device.log.uniforms.filter((row) => row.length === globalsLength)
      assert.equal(frames.length, 2)
      const orbit = frameAt(s, t)
      const { Lighting, Optics } = m.equations(s, t)
      const discs = [orbit.star, m.companionAt(s, 'B', orbit), m.companionAt(s, 'C', orbit)]
      for (const data of frames) {
        const stars = readGlobal(data, 'stars')
        const parhelia = readGlobal(data, 'parhelia')
        const beams = [...readGlobal(data, 'prismSource'), ...readGlobal(data, 'bowStars')]
        for (const [i, disc] of discs.entries()) {
          along(beams.slice(i * 4, i * 4 + 3), m.bowSource(s, disc), 1e-6)
          const separation = m.parhelionAzimuth(disc.altitude)
          near(parhelia[i * 4 + 1], separation * rad, 1e-6)
          const label = ['Sun', 'Second sun', 'Third sun'][i]
          near(Optics.find((row) => row.label === `${label} sundog offset`).value, separation)
          if (!i) continue
          const offset = (i - 1) * 12,
            id = i === 1 ? 'B' : 'C'
          along(stars.slice(offset, offset + 3), disc.axis, 1e-6)
          const power = s[`sun${id}Power`] * s[`sun${id}Spill`] * disc.daylight
          near(stars[offset + 9], power, 1e-6)
          near(beams[i * 4 + 3], power, 1e-6)
          near(Lighting.find((row) => row.label === `${label} bearing`).value, disc.azimuth)
          near(Lighting.find((row) => row.label === `${label} altitude`).value, disc.altitude)
        }
      }
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('new tracking defaults are inert, reachable once, routable and compatible with old scene files', () => {
  const old = { ...m.defaults }
  const fields = [...m.solarBank.fields, ...m.solarBank.groups.flatMap((group) => group.fields)]
  assert.equal(new Set(fields).size, fields.length)
  assert.deepEqual(fields.sort(), Object.keys(m.suns.controls).sort())
  for (const field of ['sunBTrack', 'sunCTrack']) {
    delete old[field]
    assert.ok(m.assignable(field))
    assert.equal(m.defaults[field], 0)
    assert.ok(m.suns.advice[field].includes('Orrery'))
    assert.throws(() => m.validateSettings({ ...m.defaults, [field]: 2.01 }))
    assert.throws(() => m.validateSettings({ ...m.defaults, [field]: -2.01 }))
  }
  assert.deepEqual(m.validateSettings(old), m.defaults)
  const disabled = { ...m.defaults, backdrop: 'Milky Way', sunBTrack: 1, sunCTrack: -1 }
  assert.ok(m.sunsUniforms(disabled).every((v) => v === 0))
  const key = m.staticSkyKey(disabled, 600, 0, 0)
  assert.ok(key)
  assert.equal(key, m.staticSkyKey({ ...disabled, sunBTrack: 0 }, 600, 0, 0))
  assert.equal(m.staticSkyKey({ ...disabled, sunBPower: 1 }, 600, 0, 0), '')
  assert.equal(m.staticSkyKey({ ...disabled, orreryEnabled: true }, 600, 0, 0), '')
  assert.notEqual(m.staticSkyKey({ ...disabled, sundogs: 1 }, 600, 0, 0), key)
})

test('Prisms of Winter is a sequence of editable scenes with reproducible controls and eight macro variations', () => {
  const tour = m.tours.find((tour) => tour.name === 'Prisms of Winter')
  assert.deepEqual(
    tour.cues.map((cue) => cue.scene),
    sequence,
  )
  for (const name of sequence) {
    const s = scene(name)
    let rebuilt = { ...m.defaults }
    for (const field of m.sceneRecipe(s)) {
      const value = s[field]
      if (typeof value === 'number') {
        assert.equal(m.exactValue(field, String(value)), value, field)
        const [, lo, , step] = m.controls[field]
        near((value - lo) / step, Math.round((value - lo) / step), 1e-5)
      }
      rebuilt = m.applyPatch(rebuilt, { [field]: value })
    }
    assert.deepEqual(rebuilt, s, name)
    assert.deepEqual(m.validateSettings(s), s)
    assert.equal(m.macros(s).filter(slot => !slot.section).length, 8)
    assert.equal(m.macroPresets(s).length, 8)
    const targets = m.macros(s).flatMap((slot) => slot.targets.map((target) => target.key))
    assert.ok(targets.includes(name === sequence[0] ? 'sundogs' : 'bowVeil'))
    assert.ok(targets.some((key) => key.startsWith('audio')))
    assert.equal(s.audioRoot, 98)
    assert.ok(s.audioPad > 0 && s.audioGrains > 0 && s.audioRoar > 0)
    assert.equal(s.audioField, 0)
    assert.equal(s.audioGrainLive, 100)
    assert.equal(s.audioRoom, 0)
    assert.equal(s.audioArea, 100)
    assert.equal(s.audioGrainFigure, sequence.indexOf(name) + 1)
    assert.ok(s.audioGrainBurst && !s.audioMixGrainsMute)
    assert.ok(!targets.includes('audioField') && !targets.includes('audioGrainLive'))
    assert.equal(s.bowRadius, 1)
    assert.equal(s.bowTurn, 0)
    assert.equal(s.bowTilt, 0)
    const loaded = m.restoreScene(
      m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0),
      new m.CameraRig(),
      new m.Simulation(),
    ).settings
    assert.equal(loaded.sunBTrack, s.sunBTrack)
    assert.equal(loaded.sunBPower, s.sunBPower)
  }
})

test('both pairs stay above the lip and within the camera during the first cue', () => {
  const s = scene(sequence[0])
  const rig = new m.CameraRig()
  rig.frame(s)
  for (let t = 0; t <= 24; t++) {
    const orbit = frameAt(s, t)
    rig.clock = t * s.drift
    rig.arrival = t
    for (const aspect of [4 / 3, 16 / 9]) {
      rig.update(aspect, s.fov, 0, s)
      const positions = []
      for (const source of [orbit.star, m.companionAt(s, 'B', orbit)]) {
        const offset = m.parhelionAzimuth(source.altitude, s.haloRadius)
        for (const shift of [-offset, 0, offset]) {
          const dir = new Vector3(...horizontal(source.azimuth + shift, source.altitude))
          const p = dir.multiplyScalar(100).add(rig.camera.position).project(rig.camera)
          assert.ok(
            p.z > 0 && p.z < 1 && Math.abs(p.x) < 0.99 && p.y > 0.12 && p.y < 0.99,
            `${t} at ${aspect}: ${p.toArray()}`,
          )
          for (const other of positions) assert.ok(p.distanceTo(other) > 0.11)
          positions.push(p)
        }
      }
    }
  }
})
