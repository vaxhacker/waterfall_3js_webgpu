import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'simulation/sound/pulse-clock', 'simulation/sound/bar-entry', 'simulation/scenes/sharing/share', 'simulation/camera/camera', 'simulation/core/dynamics',
      'simulation/instruments/brin/brin-design', 'simulation/instruments/brin/brin-score', 'simulation/scenes/sharing/config', 'simulation/modulation/modulation', 'simulation/settings/settings', 'simulation/sound/mixer/mixer',
      'interface/apps/instrument-catalog', 'interface/apps/app-directory', 'interface/sound/mixer/mixer-address',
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

test('Brïn Éo is silent in older files, has a separate strip from Strata and exposes every dial to modulation and search', () => {
  const legacy = { ...m.defaults }
  for (const key of keys) {
    delete legacy[key]
    assert.ok(m.assignable(key), key)
    assert.deepEqual(m.controls[key], m.brin.controls[key])
    assert.equal(m.instrumentFor(key), 'brin')
    assert.deepEqual(m.mixerAddress(key), { track: 'Brin', device: 'Source' })
  }
  assert.equal(m.validateSettings(legacy).audioBrin, 0)
  assert.equal(m.instrumentOn('Drone'), 'drone')
  assert.equal(m.instrumentOn('Brin'), 'brin')
  assert.deepEqual(m.mixerBuses.find(strip => strip.id === 'Drone').sources, ['audioPad'])
  assert.equal(m.instrumentFor('audioPad'), 'drone')
  assert.deepEqual(m.findApps('Brin Eo').ids, ['brin'])
  assert.ok(m.findApps('ambient generative').ids.includes('brin'))
})

test('programs recall the complete local sound while keeping levels, transport, routing and master controls', () => {
  const programs = new Set()
  for (const { name, patch } of m.brinPresets) {
    assert.deepEqual(Object.keys(patch).sort(), keys.filter(key => key !== 'audioBrin' && key !== 'audioBrinEnter').sort(), name)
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
    assert.equal(m.busAudible(cue, 'Brin'), true)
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

test('entry choices migrate to Now and persist independently in scenes, links and routes', async () => {
  const legacy = { ...m.preset(0) }
  for (const key of ['audioBrinEnter', 'audioPadEnter']) {
    assert.equal(legacy[key], 0)
    assert.equal(m.controls[key][3], 1)
    assert.ok(m.assignable(key))
    delete legacy[key]
  }
  assert.equal(m.instrumentFor('audioPadEnter'), 'drone')
  const migrated = m.validateSettings(legacy)
  for (const key of ['audioBrinEnter', 'audioPadEnter']) {
    assert.equal(migrated[key], 0)
    assert.throws(() => m.validateSettings({ ...migrated, [key]: 2 }))
    const selected = { ...migrated, [key]: 1, routes: { [key]: 16 } }
    const scene = m.sceneJSON(selected, new m.CameraRig(), new m.Simulation(), 0)
    const url = await m.shareURL(scene, 'https://cascade.test/')
    const restore = m.restoreScene(await m.readShare(new URL(url).hash), new m.CameraRig(), new m.Simulation())
    assert.equal(restore.settings[key], 1)
    assert.equal(restore.settings.routes[key], 16)
    assert.equal(restore.settings[key === 'audioPadEnter' ? 'audioBrinEnter' : 'audioPadEnter'], 0)
  }
})

function gate() {
  const clock = new m.PulseClock()
  const targets = []
  const gain = {
    cancelScheduledValues(t) {
      while (targets.length && targets.at(-1).time >= t) targets.pop()
    },
    setTargetAtTime(level, time, fade) { targets.push({ level, time, fade }) },
  }
  const entry = new m.BarEntry(gain, clock)
  function fill(now, bpm = 120) {
    clock.schedule(now, now + .228, 15 / bpm, 47, point => {
      if (point.step % 16 === 0) entry.downbeat(point.time)
    })
  }
  return { clock, entry, fill, targets }
}

test('a level edge takes the real downbeat at the clock boundary and skips expired bars', () => {
  for (const offset of [-1/48000, 0, 1/48000]) {
    const { entry, fill, targets } = gate()
    for (let i = 0; i < 20; i++) fill(i / 10)
    entry.update(1, 1, 2 + offset)
    for (let i = 20; i < 42; i++) fill(i / 10)
    assert.deepEqual(targets, [{ level: 1, time: offset > 0 ? 4 : 2, fade: .035 }])
  }
  const { entry, fill, targets } = gate()
  fill(0)
  entry.update(.6, 1, .41)
  fill(86400.1)
  assert.equal(targets.length, 0, 'no catch-up burst')
  fill(86401.91)
  assert.equal(targets[0].time, 86402)
})

test('a queued volume edit keeps the booked date, zero cancels and Now overrides the wait', () => {
  const { entry, fill, targets } = gate()
  fill(0)
  entry.update(.6, 1, .3)
  fill(1.9)
  assert.deepEqual(targets, [{ level: .6, time: 2, fade: .035 }])
  entry.update(.8, 1, 1.94)
  assert.deepEqual(targets, [{ level: .8, time: 2, fade: .035 }])
  entry.update(0, 1, 1.98)
  assert.equal(targets.some(p => p.level), false)
  entry.update(.5, 1, 1.99)
  assert.equal(targets.at(-1).time, 2)
  entry.update(.5, 0, 1.995)
  assert.equal(targets.at(-1).time, 1.995)
  entry.update(.9, 1, 1.997)
  assert.equal(targets.at(-1).time, 1.997, 'switching to Next bar while playing never re-arms')
  entry.pause(2.01)
  assert.equal(entry.waiting(2.01), false)
})

test('steady silence, a pending arm and running frames emit no repeated automation', () => {
  const { entry, fill, targets } = gate()
  fill(0)
  for (let i = 0; i < 36000; i++) entry.update(0, 1, i / 1e5)
  for (let i = 0; i < 36000; i++) entry.update(.3, 1, .5 + i / 1e5)
  assert.equal(targets.length, 0)
  fill(1.9)
  for (let i = 0; i < 36000; i++) entry.update(.3, 1, 1.9 + i / 60)
  assert.deepEqual(targets, [{ level: .3, time: 2, fade: .035 }])
})
