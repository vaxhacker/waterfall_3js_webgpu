import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'sim/brin-design', 'sim/brin-score', 'sim/config', 'sim/modulation', 'sim/settings', 'sim/mixer',
      'ui/instrument-catalog', 'ui/app-directory', 'ui/mixer-address',
    ].map(file => `export * from './src/${file}'`).join('\n'),
  },
  platform: 'node', format: 'esm', write: false, minify: true, bundle: true, target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const s = { ...m.brin.defaults, audioBrin: 67, audioRoot: 147 }
const keys = Object.keys(m.brin.defaults)
const parts = m.brinParts
const score = (name) => m.preset(m.presets.findIndex(item => item.name === name))
const finale = ['A Slower Signal', 'Brïn Éo', 'Fields of Perihelion']

test('Brïn Éo is silent in older files, shares Drone with Strata and exposes every dial to modulation and search', () => {
  const legacy = { ...m.defaults }
  for (const key of keys) {
    delete legacy[key]
    assert.ok(m.assignable(key), key)
    assert.deepEqual(m.controls[key], m.brin.controls[key])
    assert.equal(m.instrumentFor(key), 'brin')
    assert.deepEqual(m.mixerAddress(key), { track: 'Drone', device: 'Source' })
  }
  assert.equal(m.validateSettings(legacy).audioBrin, 0)
  assert.equal(m.instrumentOn('Drone'), 'drone')
  assert.deepEqual(m.instrumentsOn('Drone'), ['drone', 'brin'])
  assert.deepEqual(m.mixerBuses.find(strip => strip.id === 'Drone').sources, ['audioPad', 'audioBrin'])
  assert.equal(m.instrumentFor('audioPad'), 'drone')
  assert.deepEqual(m.findApps('Brin Eo').ids, ['brin'])
  assert.ok(m.findApps('ambient generative').ids.includes('brin'))
})

test('programs recall the complete local sound while keeping levels, transport, routing and master controls', () => {
  const programs = new Set()
  for (const { name, patch } of m.brinPresets) {
    assert.deepEqual(Object.keys(patch).sort(), keys.filter(key => key !== 'audioBrin').sort(), name)
    const current = { ...m.defaults, ...patch, audioBrin: 33, audioPad: 18 }
    assert.deepEqual(m.validateSettings(current), current)
    programs.add(JSON.stringify(patch))
  }
  assert.equal(programs.size, m.brinPresets.length)
  assert.ok(programs.size >= 6)
})

test('three Neon Current cues keep one tuning and phrase identity while the pulse and balances change', () => {
  const scenes = finale.map(score)
  assert.deepEqual(scenes.map(cue => cue.audioTempo), [76, 62, 72])
  assert.deepEqual(scenes.map(cue => cue.audioRoot), [147, 147, 147])
  assert.deepEqual(scenes.map(cue => cue.audioBrin), [43, 67, 46])
  assert.equal(scenes[0].audioSynthTune, -12)
  for (const [index, cue] of scenes.entries()) {
    assert.ok(m.sameBrinScore(s, cue))
    assert.ok(cue.audioPad && cue.audioGrains)
    assert.equal(m.busAudible(cue, 'Drone'), true)
    for (const [key, value] of Object.entries(m.brinPresets[index].patch)) assert.equal(cue[key], value, key)
  }
  assert.equal(score('Magnetic Coast').audioBrin, 0)
  for (const key of ['audioRoot', 'audioBrinScale', 'audioBrinSeed'])
    assert.ok(!m.sameBrinScore(s, { ...s, [key]: s[key] + 1 }))
})

test('independent long phrases overlap both cuts and never drift out of the selected scale', () => {
  const lines = []
  for (const [i, part] of parts.entries()) {
    const cursor = m.brinCursor(part, 0)
    const events = []
    m.scheduleBrin(cursor, s, 0, 180, note => events.push(note))
    const count = [3, 7, 5][i]
    assert.equal(m.phrases[part].melody.length, count)
    assert.ok(Math.abs(events[count].time - events[0].time - [59, 43, 37][i]) < 1e-9)
    assert.ok(events[0].attack + events[0].tail > events[1].time - events[0].time)
    for (const t of [21, 26, 47, 58, 76]) {
      assert.ok(events.some(n => n.time < t && n.time + n.attack + n.tail > t), part + ' at ' + t)
    }
    lines.push(events)
    for (const [scale, { notes }] of m.brinScales.entries()) {
      const repeated = { ...s, audioBrinDrift: 0, audioBrinScale: scale }
      const wandering = { ...repeated, audioBrinDrift: 100 }
      const pitches = Array.from({length: 48}, (_, index) => m.brinPitch(wandering, part, index))
      assert.notDeepEqual(pitches.slice(count, 2 * count), pitches.slice(0, count))
      for (const [index, hz] of pitches.entries()) {
        assert.equal(m.brinPitch(repeated, part, index), m.brinPitch(repeated, part, index + count))
        assert.equal(m.brinPitch(wandering, part, index), hz)
        assert.equal(m.brinPitch({ ...wandering, audioRoot: 294 }, part, index), hz * 2)
        const degree = 12 * (Math.log2(hz / s.audioRoot) - m.phrases[part].octave)
        assert.ok(notes.some(value => Math.abs(value - degree) < 1e-8))
      }
    }
  }
  assert.equal(new Set(lines.map(line => line[0].attack)).size, 3)
  assert.equal(new Set(lines.map(line => line[0].spacing)).size, 3)
})

test('lookahead timing is callback independent and a sleeping tab never replays expired notes', () => {
  for (const part of parts) {
    const reference = []
    m.scheduleBrin(m.brinCursor(part, 0), s, 0, 600, note => reference.push(note))
    const cursor = m.brinCursor(part, 0)
    const notes = []
    for (let t = 0; t < 600; t += 0.139)
      m.scheduleBrin(cursor, s, t, Math.min(t + 0.22, 600), note => notes.push(note))
    assert.deepEqual(notes, reference)
    const resumed = []
    m.scheduleBrin(cursor, s, 86400, 86400.22, note => resumed.push(note))
    assert.ok(resumed.length <= 1 && resumed.every(n => n.time >= 86399.97))
    assert.ok(cursor.next >= 86400.22)
    const previous = { ...cursor }
    const revised = { ...s, [`audioBrin${part}Cycle`]: 122, audioRoot: 98 }
    const changed = []
    m.scheduleBrin(cursor, revised, previous.next - 0.1, previous.next + 0.1, note => changed.push(note))
    assert.equal(changed[0].time, previous.next)
    assert.equal(changed[0].index, previous.index)
    assert.equal(changed[0].pitch, m.brinPitch(revised, part, previous.index))
    assert.equal(cursor.next, previous.next + 122 / m.phrases[part].melody.length)
  }
})
