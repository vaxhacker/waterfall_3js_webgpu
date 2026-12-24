import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

test('Beamz owns installed fixtures, SunO))) owns sunlight, Orrery owns celestial positions', () => {
  const keys = m.instruments.beamz.keys
  assert.equal(new Set(keys).size, 3 * 17 + 12 + 5 + 4)
  for (const key of keys) {
    assert.equal(m.instrumentFor(key), 'beamz', key)
    assert.equal(m.instrumentEntry(key, m.defaults).focus, key)
    assert.ok(m.assignable(key), key)
  }
  for (const key of ['moon', 'sun', 'elevation', 'sunRadius'])
    assert.equal(m.instrumentFor(key), 'orrery', key)
  for (const key of ['moonLight', 'moonShafts']) assert.equal(m.instrumentFor(key), 'moonbeamz', key)
  for (const key of ['sky', 'sunlight', 'shafts', 'shadows', 'shadowFloor', 'ambient', 'starlight', 'penumbra'])
    assert.equal(m.instrumentFor(key), 'suno', key)
  assert.equal(m.instrumentFor('backdrop'), 'skybox')
  for (const key of ['lensMm', 'flare', 'bloom']) assert.notEqual(m.instrumentFor(key), 'beamz')
})

test('Moon beams default off, survive saves and share a single depth pass with solar shafts', () => {
  const legacy = { ...m.preset(0) }
  delete legacy.moonShafts
  assert.equal(m.validateSettings(legacy).moonShafts, 0)
  // Only scenes that were written with moon beams start with them.
  assert.ok(m.presets.every(({ name }, i) => !m.preset(i).moonShafts || name in m.collections.bank13))
  const { s, device, renderer, output, maps, rig, sim } = setup({
    moon: 4, moonX: -24, moonY: 11, moonSpeed: 0, moonPhase: 0, moonLight: 3, sunlight: 0, worldSunHeight: 15,
    bloom: 0, shafts: 0, halation: 0, lampMist: 0, orreryEnabled: false, moonShafts: 120,
  })
  const frame = (patch) => {
    device.log.draws.length = device.log.uniforms.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    const u = device.log.uniforms.find(block => block.length === globalsLength)
    const bounce = readGlobal(u, 'bounce')
    return {
      light: bounce[0], beam: bounce[2], moon: readGlobal(u, 'moon'),
      passes: device.log.draws.filter(([, shader]) => shader === 'bloomFS').length,
    }
  }
  try {
    const off = frame({ moonShafts: 0 })
    assert.equal(off.passes, 0)
    assert.equal(off.beam, 0)
    for (const patch of [{ moonPhase: -180 }, { moonPhase: 180 }, { moonY: -1 }, { moonLight: 0 }, { moon: 0 }]) {
      const dark = frame(patch)
      assert.equal(dark.beam, 0)
      assert.equal(dark.passes, 0)
    }
    const on = frame({})
    assert.equal(on.passes, 1)
    assert.equal(on.light, off.light)
    assert.ok(on.beam > frame({ moonPhase: 90 }).beam)
    assert.equal(on.moon[1], Math.fround(s.moonX * Math.PI / 180))
    assert.equal(on.moon[2], Math.fround(s.moonY * Math.PI / 180))
    assert.deepEqual(on, frame({ shafts: 100, sunlight: 1 }))
    const orbit = m.matchCurrentSky(s, sim.time)
    assert.deepEqual(on, frame(orbit))
    assert.equal(frame({ ...orbit, moonPhase: 180 }).passes, 0)
    const alignment = m.matchCurrentSky({ ...s, sun: s.moonX, elevation: s.moonY }, sim.time)
    assert.equal(frame({ ...alignment, orreryPhaseLock: false }).passes, 0)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('the diagram measures beam direction, distance falloff, strip spread, bright starts and misses', () => {
  const aim = m.aimCurtain(m.defaults, 'key', -.5, .3)
  assert.deepEqual(Object.keys(aim), ['keyAzimuth', 'keyTilt'])
  const steady = { ballastTurns: 0, restartTurns: 0 }
  const settings = { ...m.defaults, keyPower: 36, keyCone: 16, keySoftness: .25, ...aim }
  const read = (patch, clock = steady, reduced = false) => m.beamMeter({ ...settings, ...patch }, 0, clock, reduced).lights[0]
  assert.ok(read({}).peak > .1)
  assert.equal(read({ keyPower: 0 }).peak, 0)
  assert.equal(read({ keyTilt: 90 }).peak, 0)
  const omni = { keyCone: 180, keyAzimuth: 0, keyTilt: 0, keyBarRoll: 0, keyRadius: 1 }
  const { keyX: x, keyY: y, keyZ: z } = settings
  const sample = patch => read({ ...omni, ...patch }).incident(x + 2, y, z + 1)
  assert.equal(sample({ keyBar: 0 }), 6)
  assert.equal(sample({ keyBar: 4 }), 18)
  const faulty = { keyBallast: 100, tubeMotion: 1, tubeRate: 1, tubeSync: 1, tubeFlicker: .75, tubeFailures: 0 }
  const half = { ...steady, ballastTurns: .5 }
  assert.equal(read(faulty, half).power, 9)
  assert.equal(read(faulty, half, true).power, 36)
  const controls = new Set(m.instruments.beamz.keys)
  for (const { name, patch } of m.beamPrograms) {
    const s = { ...m.defaults, ...patch }
    assert.deepEqual(m.validateSettings(s), s, name)
    assert.ok(Object.keys(patch).every(key => controls.has(key)), name)
    if (name === 'Glacier') {
      const { lights } = m.beamMeter(s, 0, steady, false)
      assert.ok(lights[2].peak > 1 && s.sheetBeam > 0 && s.rimZ < -3)
    }
  }
})
