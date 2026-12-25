import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: ['instruments/steel-pan/steel-pan', 'instruments/steel-pan/steel-pan-design', 'modulation/modulation', 'settings/settings', 'scenes/sharing/config', 'sound/mixer/mixer']
      .map(name => `export * from './src/simulation/${name}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  write: false, bundle: true, platform: 'node', format: 'esm', target: 'es2022', minify: true,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('steel pan dials, routing, legacy silence and complete level-preserving recipes', () => {
  const legacy = { ...m.defaults }
  const keys = Object.keys(m.steelPan.defaults)
  for (const key of keys) {
    delete legacy[key]
    assert.ok(m.assignable(key))
    assert.deepEqual(m.controls[key], m.steelPan.controls[key])
  }
  assert.equal(m.validateSettings(legacy).audioSteel, 0)
  assert.deepEqual(m.mixerBuses.find(strip => strip.id === 'Steel').sources, ['audioSteel'])
  for (const { patch } of m.steelPresets) {
    assert.deepEqual(Object.keys(patch).sort(), keys.filter(key => key !== 'audioSteel').sort())
    const updated = m.validateSettings({ ...m.defaults, audioSteel: 57, ...patch })
    assert.equal(updated.audioSteel, 57)
    for (const key of Object.keys(patch)) assert.equal(updated[key], patch[key])
  }
})

test('a transposing fourths and fifths pan maps all 25 pitches', () => {
  assert.equal(m.steelName(m.steelPitch(110, 0)), 'A3')
  assert.equal(m.steelName(m.steelPitch(110, 24)), 'A5')
  assert.equal(m.steelAngle(5), 30)
  assert.equal(m.steelAngle(7), 330)
  assert.equal(new Set(Array.from({ length: 12 }, (_, i) => m.steelAngle(i))).size, 12)
  for (let i = 0; i < 12; i++) {
    assert.equal(m.steelAngle(i), m.steelAngle(i + 12))
    assert.ok(Math.abs(m.steelPitch(71, i) * 2 - m.steelPitch(71, i + 12)) < 1e-8)
  }
})

test('every generated bar has the requested density and pentatonic reach, independent of scheduler history', () => {
  const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
  const bar = (hits, reach, start) => Array.from({ length: 16 }, (_, i) =>
    m.steelStroke({ audioSteelHits: hits, audioSteelReach: reach }, start + i))
  for (let hits = 0; hits <= 16; hits++) {
    for (let reach = 0; reach <= 10; reach++) {
      for (const start of [0, 16, 32, 992]) {
        const pattern = bar(hits, reach, start).filter(Boolean)
        assert.equal(pattern.length, hits)
        assert.ok(pattern.every(({ note, velocity }) => scale.slice(0, reach+1).includes(note) && velocity > 0 && velocity <= 1))
      }
    }
  }
  assert.notDeepEqual(bar(5, 7, 0).map(Boolean), bar(5, 7, 16).map(Boolean))
  assert.notDeepEqual(bar(5, 7, 0), bar(5, 0, 0))
  assert.deepEqual(bar(5, 7, 16), bar(5, 7, 16))
})

function partial(buffer, hz, begin = 0, count = 4800) {
  let x = 0, y = 0
  for (let i = 0; i < count; i++) {
    const t = Math.PI * 2 * i * hz / 48000
    x += buffer[i + begin] * Math.cos(t)
    y += buffer[i + begin] * Math.sin(t)
  }
  return 2 * Math.hypot(x, y) / count
}

test('steel modes exchange energy, hardness colors contact, ring controls decay and pitch follows root', () => {
  const sound = (patch = {}, hz = 220) => {
    const s = { ...m.defaults, ...patch }
    const buffer = new Float32Array(Math.round(s.audioSteelRing * 48000))
    m.ringSteel(buffer, 48000, hz, 0.85, s)
    return buffer
  }
  const warm = sound()
  assert.ok(partial(warm, 220) > 10 * partial(warm, 160))
  assert.ok(partial(warm, 440) > 0.04)
  assert.ok(partial(warm, 660) > 0.02)
  assert.ok(partial(warm, 440) > 2 * partial(sound({ audioSteelBloom: 0 }), 440))
  assert.ok(partial(sound({ audioSteelMallet: 100 }), 975, 0, 480) > 1.5 * partial(sound({ audioSteelMallet: 0 }), 975, 0, 480))
  assert.ok(partial(sound({ audioSteelRing: 2 }), 220, 24000) > 3 * partial(sound({ audioSteelRing: 0.7 }), 220, 24000))
  const higher = sound({}, 330)
  assert.ok(partial(higher, 330) > 8 * partial(higher, 220))
})

test('full-force steel remains finite, bounded and reproducible at the ends of the pitch range', () => {
  for (const rate of [32000, 44100, 48000, 96000]) {
    for (const hz of [110, 2640]) {
      const s = { ...m.defaults, audioSteelMallet: 100, audioSteelBloom: 100, audioSteelRing: 2.5 }
      const first = new Float32Array(s.audioSteelRing * rate)
      const second = new Float32Array(first.length)
      m.ringSteel(first, rate, hz, 1, s)
      m.ringSteel(second, rate, hz, 1, s)
      assert.deepEqual(first, second)
      const peak = first.reduce((prev, x) => Math.max(prev, Math.abs(x)), 0)
      assert.ok(peak > 0.15 && peak < 0.7)
      assert.equal(Math.abs(first.at(-1)), 0)
    }
  }
})
