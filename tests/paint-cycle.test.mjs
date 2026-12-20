import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m } from './gpu-commands.mjs'

const base = m.preset(0)
const still = m.stillInks
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.000001, `${a} ≠ ${b}`)

test('Color cycling recipes use visible, shareable parameters, leave zones in place and reset cleanly', () => {
  assert.deepEqual(m.inkUniforms(base, still), new Array(20).fill(0))
  for (const { patch } of m.paintStudies) {
    const s = { ...base, zoneSkyPalette: 12, ...patch }
    assert.deepEqual(m.validateSettings(s), s)
    assert.equal(s.zoneSkyPalette, 12)
    for (const key in patch) assert.ok(m.gradeKeys.includes(key), key)
    const strip = m.inkStrip(s, still)
    assert.equal(strip.length, s.paletteSteps)
    assert.ok(strip.every((hex) => Number.isInteger(hex) && hex >= 0 && hex <= 0xffffff))
    assert.equal(m.inkUniforms(s, still).length, 20)
  }
  assert.throws(() => m.validateSettings({ ...base, paletteWeave: 'unknown' }))
  for (const n of [2, 15, 32, 173.51, 255.5, 256]) {
    const s = {
      ...base,
      paletteSteps: n,
      paletteIndexed: 100,
      paletteStartA: 100,
      paletteEndA: 0,
      paletteSlew: 0,
    }
    for (const phase of [0, 0.01, 0.49, 0.5, 0.92, 0.999999]) {
      const ranges = m.inkRanges(s, [phase, 0, 0])
      const remapped = Array.from({ length: Math.round(n) }, (_, i) => m.inkPair(ranges, i)[0])
      assert.deepEqual(
        remapped.toSorted((a, b) => a - b),
        Array.from(remapped.keys()),
      )
    }
  }
})

test('Color rotation wraps neighboring colors, keeps priority local and never interpolates across intermediate inks', () => {
  const indexed = {
    ...base,
    paletteIndexed: 100,
    paletteSteps: 5,
    paletteStartA: 0,
    paletteEndA: 100,
    paletteSlew: 100,
  }
  const ranges = m.inkRanges(indexed, [0.1, 0, 0])
  assert.deepEqual(m.inkPair(ranges, 4), [4, 0, 0.5])
  const strip = m.inkStrip({ ...indexed, ...m.readPalette('#f00, #0f0, #00f') }, [0.1, 0, 0])
  assert.equal(strip.at(-1), 0xbc00bc, 'last to first blends in linear light, never visits green')
  const stacked = { ...indexed, paletteStartB: 25, paletteEndB: 75, paletteStartC: 75, paletteEndC: 50 }
  const overlap = m.inkRanges(stacked, [0, 1 / 3, 0.75])
  assert.deepEqual(m.inkPair(overlap, 0), [0, 1, 0])
  assert.deepEqual(m.inkPair(overlap, 1), [2, 3, 0])
  assert.deepEqual(m.inkPair(overlap, 2), [3, 2, 0.5])
  assert.deepEqual(m.inkPair(overlap, 3), [2, 3, 0.5])
  assert.deepEqual(m.inkPair(overlap, 4), [4, 0, 0])
  assert.deepEqual(
    m.inkRanges({ ...indexed, paletteFoldA: true }, [0.25, 0, 0]),
    m.inkRanges({ ...indexed, paletteFoldA: true }, [0.75, 0, 0]),
  )
  assert.deepEqual(m.inkPair(m.inkRanges({ ...indexed, paletteSlew: 25 }, [0.1, 0, 0]), 4), [4, 0, 0])
})

test('The print clock borrows phase without advancing playback and every lane follows its own rate', () => {
  const s = { ...base, paletteIndexed: 100, paletteSpeedA: 0.25, paletteSpeedB: -0.15, paletteSpeedC: 0 }
  const c = new m.OpticalClock()
  c.tick(2, s)
  close(c.inkTurns[0], 0.5)
  close(c.inkTurns[1], 0.7)
  const old = c.inkTurns
  const film = c.fork()
  film.tick(3, s)
  assert.equal(c.inkTurns, old)
  close(film.inkTurns[1], 0.55)
  c.tick(2, { ...s, paletteSpeedB: 1, tempo: 160 })
  assert.equal(c.inkTurns, old)
  c.tick(3, { ...s, paletteSync: true, tempo: 90 })
  close(c.inkTurns[0], 0.875)
  close(c.inkTurns[1], 0.475)
  close(c.inkTurns[2], 0)
  c.tick(3.2, { ...s, paletteSpeedA: 0 })
  close(c.inkTurns[0], 0.875)
  c.tick(0.5, s)
  close(c.inkTurns[0], 0.125)
  close(c.inkTurns[1], 0.925)
  c.reset()
  c.tick(3, base)
  assert.deepEqual(c.inkTurns, still)
})
