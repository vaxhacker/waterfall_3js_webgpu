import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const time = (turns) => ({ ballastTurns: turns, restartTurns: turns })
const close = (x, y, t = 1e-6) => assert.ok(Math.abs(x - y) < t, `${x} ≉ ${y}`)
const rgbY = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b

test('lamp temperature, green offset and gel conserve the calibrated white reference', () => {
  assert.deepEqual(m.lampWhite(6500), [1, 1, 1])
  for (const temp of [1700, 2456, 2800, 3999, 4000, 6500, 9300, 12000]) {
    const base = m.lampWhite(temp)
    for (const tint of [-1, -0.1, 0, 0.1, 1]) {
      const value = m.lampWhite(temp, tint)
      assert.ok(value.every((x) => x >= 0 && Number.isFinite(x)))
      close(rgbY(value), 1)
      close(value[1] / value[0], (base[1] / base[0]) * 2 ** tint)
    }
  }
  assert.ok(m.lampWhite(2400)[0] > m.lampWhite(2400)[2] * 4)
  assert.ok(m.lampWhite(8700)[0] < m.lampWhite(8700)[2])
  const s = { ...m.defaults, keyHue: 120, keyColor: 1, keyPower: 23 }
  assert.deepEqual(m.fixtureData(s, time(0)).slice(0, 36), m.lampUniforms(s))
  const [r, g, b] = m.fixtureData(s, time(0.4)).slice(36)
  close(r, 0.25)
  close(g, 1)
  close(b, 0.25)
})

test('strip geometry stays centered and perpendicular to the beam, even at the poles', () => {
  for (const azimuth of [-180, -44, 0, 69, 180])
    for (const tilt of [-90, -15, 0, 90])
      for (const roll of [-163, -90, 0, 78, 165]) {
        const s = { ...m.defaults, keyAzimuth: azimuth, keyTilt: tilt, keyBarRoll: roll, keyBar: 3.7 }
        const data = m.fixtureData(s, time(0))
        const axis = data.slice(48, 51)
        close(Math.hypot(...axis), 1.85)
        close(
          axis.reduce((total, v, j) => total + v * data[4 + j], 0),
          0,
        )
      }
})

test('broken fixtures, failing starts, shared phases and a static reduced-motion state are repeatable', () => {
  const s = {
    ...m.defaults,
    hallBays: 12,
    tubeSync: 1,
    tubeDelay: 0,
    tubeFault: 0,
    tubeFailures: 1,
    tubeMotion: 1,
    tubeOut: 0.32,
    tubeFlicker: 0,
    tubeMinimum: 0.14,
  }
  for (let i = 0; i < 27; i++) {
    close(m.circuit(s, i, time(0.22)).level, 0.14)
    close(m.circuit(s, i, time(0.75)).level, 1)
    close(m.circuit({ ...s, tubeMotion: 0 }, i, time(0.22)).level, 1)
    close(m.circuit(s, i, time(0.22), true).level, 1)
    close(m.circuit({ ...s, tubeFault: 1 }, i, time(0.22), true).level, i < 24 ? 0 : 1)
  }
  const rolling = { ...s, tubeDelay: 0.23 }
  close(m.circuit(rolling, 0, time(0.22)).level, m.circuit(rolling, 2, time(0.45)).level)
  const aged = {
    ...s,
    tubeSync: 0,
    tubeFault: 0.25,
    tubeFailures: 0.87,
    tubeFlicker: 0.6,
    tubeTint: 0.8,
    tubeVariance: 2000,
    tubeSides: 3200,
  }
  const opening = m.galleryData(aged, time(0.39))
  const closing = m.galleryData(aged, time(1.39))
  assert.equal(opening.length, 108)
  for (const [i, v] of opening.entries()) close(v, closing[i])
  assert.deepEqual(m.galleryData(aged, time(2.8), true), m.galleryData(aged, time(0.034), true))
  assert.notDeepEqual(m.galleryData(aged, time(0.39)), m.galleryData({ ...aged, tubeSeed: 87 }, time(0.39)))
  for (const period of [3, 5, 60]) {
    const config = {
      ...aged,
      tubeFaultTime: period,
      tubeFade: 6,
      tubeOut: 0.62,
      tubeMotion: 1,
      tubeStrike: 0.85,
    }
    for (let i = 0; i <= 160; i++) {
      const reading = m.circuit(config, 8, time(i / 160))
      assert.ok(reading.level >= 0 && reading.level <= 1)
      assert.ok(reading.starting >= 0 && reading.starting <= 1)
    }
  }
})

test('changing a ballast rate holds the current phase in a frozen scene and a photo fork', () => {
  const clock = new m.OpticalClock()
  const s = { ...m.defaults, tubeFaultTime: 8, tubeRate: 0.5 }
  clock.tick(2197, s)
  const other = clock.fork()
  const next = { ...s, tubeFaultTime: 5, tubeRate: 1 }
  clock.tick(2197, next)
  close(clock.ballastTurns, 0.5)
  close(clock.restartTurns, 0.625)
  clock.tick(2197.25, next)
  close(clock.ballastTurns, 0.75)
  close(clock.restartTurns, 0.675)
  close(other.ballastTurns, 0.5)
  close(other.restartTurns, 0.625)
})

test('each lamp uses the same reusable controls and every fluorescent recipe survives the scene schema', () => {
  for (const [i, bank] of m.lampBanks.entries()) {
    const keys = [...bank.fields, ...bank.groups.flatMap((g) => g.fields)]
    assert.deepEqual(keys.sort(), m.lampParts.map((part) => m.fixtures[i] + part).sort())
    for (const key of keys) assert.ok(m.assignable(key), key)
  }
  const bank = m.fluorescentBank
  const all = [bank, ...bank.groups].flatMap((b) => Object.values(b.recipes ?? {}))
  assert.ok(all.length >= 8)
  for (const recipe of all) {
    const s = { ...m.defaults, ...recipe }
    assert.deepEqual(m.validateSettings(s), s)
    const data = m.fixtureData(s, time(0.37))
    assert.ok(data.every(Number.isFinite))
  }
})

test('primary and mirror receive the same circuit phases, strip lights and gallery temperatures', () => {
  const { device, output, renderer, sim, maps, s, rig } = setup({
    quality: 'High',
    reflection: 100,
    hallBays: 7,
    tubeFailures: 1,
    keyPower: 12,
    keyBallast: 100,
    keyKelvin: 4700,
    keyBar: 3,
    tubeFault: 0,
  })
  try {
    for (const flag of [false, true]) {
      rig.reducedMotion = flag
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, s, 0)
      const data = device.log.uniforms.filter((frame) => frame.length === globalsLength)
      assert.equal(data.length, 2)
      const lamp = m.fixtureData(s, time(0), flag)
      const lamps = m.galleryData(s, time(0), flag)
      for (const frame of data) {
        const pack = (id, expected) => assert.deepEqual(readGlobal(frame, id), expected.map(Math.fround), id)
        pack('lampWhite', lamp.slice(36, 48))
        pack('lampAxis', lamp.slice(48))
        pack('circuits', lamps.slice(12))
      }
    }
    assert.ok(device.log.draws.some(([v, , , instances]) => v === 'practicalVS' && instances === 3))
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})
