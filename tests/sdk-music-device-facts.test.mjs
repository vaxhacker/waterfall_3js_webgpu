import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bundle, measureDevices, peak } from './music-device-facts.mjs'

const { rows, api: { deviceBank, defaultsFor } } = await measureDevices()
const saved = Object.getOwnPropertyDescriptor(globalThis, 'AudioBuffer')
globalThis.AudioBuffer = class {
  constructor({ length, numberOfChannels, sampleRate }) {
    Object.assign(this, { length, numberOfChannels, sampleRate, duration: length / sampleRate })
    this.sides = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
  }
  getChannelData(side) { return this.sides[side] }
}
test.after(() => {
  if (saved) Object.defineProperty(globalThis, 'AudioBuffer', saved)
  else delete globalThis.AudioBuffer
})
const { api: facts, inputs } = await bundle(`export * from '@waterfallmusic/sdk/device-facts'`)
const { api } = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { renderDevices } from '@waterfallmusic/sdk/devices/audio'
  export { deviceFit, trackFit, trackSignal } from '@waterfallmusic/sdk/device-fit'
  export { addDevice, catalog, trackDevices } from '@waterfallmusic/sdk/track-devices'
`)

test('the facts of every device and factory preset match a new measurement', () => {
  const advice = 'Run node tests/music-device-facts.mjs and copy the changed rows into device-facts.ts. '
  const measured = Object.fromEntries([...rows].map(([key, row]) => [key, row.facts.join(' ')]))
  const written = Object.fromEntries(Object.entries(facts.deviceFacts).map(([key, row]) => [key, row.join(' ')]))
  assert.deepEqual(written, measured, advice)
  const presets = Object.fromEntries([...rows].flatMap(([key, row]) =>
    Object.keys(row.presets).length ? [[key, row.presets]] : []))
  assert.deepEqual(facts.presetFacts, presets, advice)
  assert.deepEqual(inputs.filter(file => file.startsWith('examples')), ['examples/mixer/waterfallmusic/device-facts.ts'], 'The table loads no device')
})

test('a device says in its own patch when it plays without notes', () => {
  // trackSignal() trusts this flag for settings that are no factory preset.
  for (const d of deviceBank.values()) {
    if (!d.render || d.kind !== 'instrument') continue
    const all = [['', defaultsFor(d)], ...d.presets.map(p => [p.name, { ...defaultsFor(d), ...p.patch }])]
    for (const [name, patch] of all) {
      const key = 'chain:' + d.id
      const known = facts.factsOf(key, name ? { name, bank: 'Factory' } : undefined)
      assert.equal(!!d.continuous?.(patch), known.includes('playsItself'), key + ' ' + name)
    }
  }
})

test('presets and unknown devices', () => {
  const { factsOf, factChanges, factInfo } = facts
  const factory = name => ({ name, bank: 'Factory' })
  const drift = 'chain:driftbank'
  // It plays as soon as it is added, and so does its Default.
  for (const name of [undefined, 'Default', 'Suspended rain'])
    assert.deepEqual(factsOf(drift, name && factory(name)), ['playsItself', 'makesSound'])
  assert.deepEqual(factsOf(drift, factory('Reed current')), ['needsNotes', 'makesSound'])
  assert.deepEqual(factChanges(drift, factory('Reed current')).map(c => c.label), ['Needs notes', 'Does not play by itself'])
  assert.deepEqual(factChanges(drift, factory('Suspended rain')), [])
  // A saved patch can hold any setting. Where that matters nothing is claimed.
  assert.equal(factsOf(drift, { name: 'Mine', bank: 'User' }), undefined)
  assert.deepEqual(factsOf('chain:talus', { name: 'Mine', bank: 'User' }), ['needsNotes', 'makesSound'])
  assert.equal(factsOf('chain:nobody'), undefined)
  assert.deepEqual(factsOf('strip:Gate'), ['processesAudio'])
  for (const { label, not } of Object.values(factInfo)) assert.ok(label && not && label.split(' ').length < 4)
})

// ── The rule against real renders ───────────────────────────────────────

const rate = 48000
/** What the transport renders for one channel: WF-33 first, then its chain. */
function sound(project) {
  const parts = project.receiver.channel === 1
    ? [{ channel: 1, source: 'Wf33', buffer: project.receiver.render(undefined, project.performance, true) }]
    : []
  const length = Math.ceil(rate * project.sequence.seconds)
  return api.renderDevices(project, project, parts).filter(p => p.channel === 1)
    .map(({ buffer }) => [0, 1].map(side => buffer.getChannelData(side).subarray(0, length)))
}
const level = project => Math.max(0, ...sound(project).map(peak))
const heard = project => level(project) > 1e-4
// Low keys for the pads of DRUMWELT, and some in the middle.
const steps = project => {
  for (let i = 1; i <= 16; i += 4) project.sequence.setStep(1, i, { note: (i % 8 === 1 ? 35 : 60) + i, velocity: 100, gate: 80 })
}
function desk(t, set = () => {}) {
  const project = new api.MusicProject()
  t.after(() => project.close())
  if (!project.tracks.midi.includes(1)) project.addMidiTrack()
  project.receive('Wf33', 0)
  project.sequence.clock(240, 16)
  set(project)
  return project
}
const tracks = {
  empty: () => {},
  notes: steps,
  generator: p => p.sequence.setGenerator(1, { active: 'millrace', patches: {} }),
  instrument: p => { steps(p); p.sequence.editChain(1, { add: 'glassfin' }) },
  silent: p => p.sequence.editChain(1, { add: 'glassfin' }),
  drone: p => p.sequence.editChain(1, { add: 'phasewell' }),
  wf33: p => { steps(p); p.receive('Wf33', 1) },
  closed: p => {
    steps(p)
    p.sequence.editChain(1, { add: 'range' })
    p.sequence.editChain(1, { set: { lowNote: 0, highNote: 0 } })
  },
}

test('what is greyed out does nothing there, and what is not works', t => {
  const seen = { idle: 0, free: 0, blocked: 0 }
  // What the song renders by itself. The rest of the catalog needs Web Audio.
  const devices = api.catalog().filter(({ key }) => /^(?:chain|generator):|^(?:px|roll|wf33|sampler)$/.test(key))
  assert.ok(devices.length > 110)
  // Every device on the three usual tracks, and one of each sort on the rest.
  const sorts = new Map(devices.map(entry => [facts.factsOf(entry.key).join(), entry]))
  for (const [name, set] of Object.entries(tracks)) {
    const state = desk(t, set)
    const before = { notes: state.sequence.score(1).notes, sides: sound(state) }
    for (const entry of ['empty', 'notes', 'instrument'].includes(name) ? devices : sorts.values()) {
      const { key } = entry
      const fit = api.trackFit(state, 1)(key)
      const label = `${name}: ${key} is ${fit?.state ?? 'free'}`
      if (fit?.state === 'blocked') {
        seen.blocked++
        assert.throws(() => api.addDevice(state, 1, key), RangeError, label)
        continue
      }
      const project = desk(t, set)
      api.addDevice(project, 1, key)
      const after = { notes: project.sequence.score(1).notes, sides: sound(project) }
      const known = facts.factsOf(key)
      const idle = fit?.state === 'idle'
      seen[idle ? 'idle' : 'free']++
      if (key === 'px' || key === 'roll') {
        // Adding the editor alone must not change what plays.
        assert.equal(idle, false)
        assert.deepEqual(after.notes, before.notes)
        assert.ok(api.trackDevices(project, 1).some(d => d.entry.key === key))
      } else if (known.includes('processesAudio')) {
        const changed = after.sides.some((part, i) => part.some((side, j) => side.some((x, k) => Math.abs(x - before.sides[i][j][k]) > 1e-4)))
        assert.equal(changed, !idle, label)
      } else if (known.includes('makesSound')) {
        // Alone, so that another instrument cannot stand in for it.
        for (const id of project.sequence.chain(1).order)
          if ('chain:' + id !== key && deviceBank.get(id)?.render) project.sequence.editChain(1, { remove: id })
        if (key !== 'wf33') project.receive('Wf33', 0)
        assert.equal(heard(project), !idle, label)
      } else assert.equal(after.notes.length > 0, !idle, label)
    }
  }
  assert.ok(seen.idle > 60 && seen.free > 160 && seen.blocked, JSON.stringify(seen))
})

test('a device that plays by itself is not greyed out on an empty track, but a preset of it can be', t => {
  const project = desk(t)
  const fit = api.trackFit(project, 1)
  assert.equal(fit('chain:driftbank'), undefined)
  assert.equal(fit('chain:driftbank', { name: 'Suspended rain', bank: 'Factory' }), undefined)
  assert.equal(fit('chain:driftbank', { name: 'Kiln fragments', bank: 'Factory' }).state, 'idle')
  api.addDevice(project, 1, 'chain:driftbank')
  assert.ok(heard(project), 'somebody adds it and hears it')
  assert.equal(api.trackFit(project, 1)('chain:pedal'), undefined, 'the drone gives effects something to do')
  const { patch } = deviceBank.get('driftbank').presets.find(p => p.name === 'Kiln fragments')
  project.sequence.editChain(1, { configure: 'driftbank', patch: { ...defaultsFor(deviceBank.get('driftbank')), ...patch } })
  assert.equal(heard(project), false)
  assert.equal(api.trackFit(project, 1)('chain:pedal').state, 'idle')
})

test('the rest of the catalog follows what the track and its strip carry', t => {
  const project = desk(t)
  const now = key => api.trackFit(project, 1)(key)
  assert.equal(now('strip:Reverb').reason, 'Needs sound first')
  assert.equal(now('strip:Avenue').reason, 'Needs sound first')
  assert.equal(now('studio:panford').reason, 'Needs notes')
  assert.equal(now('studio:bells'), undefined)
  api.addDevice(project, 1, 'studio:bells')
  assert.equal(now('strip:Reverb'), undefined)
  project.setStudioMode('Bells', 'gate')
  assert.equal(now('strip:Reverb').reason, 'Needs sound first')
  api.trackDevices(project, 1).find(d => d.entry.key === 'studio:bells').remove()
  assert.equal(now('constellation:cascade8').reason, 'Needs notes')
  for (const { key } of api.catalog()) {
    assert.ok(facts.factsOf(key)?.length, key)
    if (key === 'constellation:chophouse') assert.equal(now(key).reason, 'Needs sound first')
  }
  // A modulator needs no notes, and an instrument with its own pattern feeds the strip.
  for (const key of ['constellation:headwater', 'constellation:gyre', 'constellation:slatequarry']) {
    assert.equal(now(key), undefined, key)
    api.addDevice(project, 1, key)
    assert.equal(now(key).reason, 'On this track')
  }
  assert.equal(now('strip:Reverb'), undefined, 'the strip carries the pattern')
  assert.equal(now('constellation:chophouse'), undefined)
  assert.equal(now('chain:pedal').state, 'idle', 'which skips the effects of the chain')
  for (const device of api.trackDevices(project, 1)) if (device.entry.key !== 'px') device.remove()
  assert.equal(now('strip:Reverb').state, 'idle')
  steps(project)
  for (const key of ['studio:bells', 'constellation:cascade8', 'wf33']) assert.equal(now(key), undefined, key)
  assert.equal(now('strip:Reverb').state, 'idle')
  api.addDevice(project, 1, 'studio:bells')
  assert.equal(now('studio:bells').reason, 'On this track')
  assert.equal(now('strip:Reverb'), undefined, 'the strip carries the bells')
  assert.equal(now('chain:pedal').state, 'idle', 'which skip the effects of the chain')
  api.addDevice(project, 1, 'strip:EQ+:tilt')
  for (const key of ['strip:EQ+', 'strip:EQ+:classic']) assert.equal(now(key).reason, 'On this track', key)
})

test('the answers follow the song and stay the same function in between', t => {
  const project = desk(t)
  const first = api.trackFit(project, 1)
  assert.equal(api.trackFit(project, 1), first)
  assert.equal(first('chain:talus').state, 'idle')
  steps(project)
  const next = api.trackFit(project, 1)
  assert.notEqual(next, first)
  assert.equal(next('chain:talus'), undefined)
  assert.equal(next('chain:pedal').state, 'idle')
  project.receive('Wf33', 1)
  assert.equal(api.trackFit(project, 1)('chain:pedal'), undefined)
  // Mute is for now. It does not grey out the picker.
  project.sequence.setTrack(1, { mute: true })
  assert.equal(api.trackFit(project, 1)('chain:talus'), undefined)
  assert.equal(api.trackFit(project, 1)('gone'), undefined)
})

test('the rule in short', () => {
  const track = { present: new Set(['strip:EQ+', 'px']), notes: true, sound: false, stripSound: true, pads: false }
  const fit = (key, kind, more = {}, given = {}) => api.deviceFit({ key, kind, ...given }, { ...track, ...more })
  assert.equal(fit('strip:EQ+:classic', 'effect').state, 'blocked')
  assert.equal(fit('strip:Gate', 'effect'), undefined)
  assert.equal(fit('strip:Gate', 'effect', { stripSound: false }).reason, 'Needs sound first')
  assert.equal(fit('px', 'midi').reason, 'On this track')
  assert.equal(fit('sampler', 'instrument').reason, 'Pads are empty')
  assert.equal(fit('sampler', 'instrument', { pads: true }), undefined)
  assert.equal(fit('studio:drums', 'instrument', { notes: false }), undefined)
  assert.equal(fit('studio:steel', 'instrument', { notes: false }).reason, 'Needs notes')
  assert.equal(fit('generator:rill', 'midi'), undefined)
  assert.equal(fit('generator:rill', 'midi', { blocker: 'Orbit Loom' }), undefined)
  assert.equal(fit('chain:nobody', 'effect'), undefined)
})
