import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import { test } from 'node:test'
import { addDevice, createMusicControllers, deviceBank, liveInput, MusicProject, MusicScript, MusicTransport, padOutput, renderLive, songHistory, StepSequence, strike } from './midi/workstation.mjs'

const key = 'waterfallmusic.bindings.v1'
const sceneKey = 'waterfallsim.bindings.v2'
const link = target => ({ target, amount: 78, shape: 'Linear', attack: 10, release: 125, mode: 'Hold' })

function desk(t) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const files = new Map([[sceneKey, 'untouched']])
  const storage = {
    getItem: name => files.get(name) ?? null,
    setItem: (name, value) => files.set(name, String(value)),
    removeItem: name => files.delete(name),
  }
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
    assert.equal(files.get(sceneKey), 'untouched')
  })
  const open = ({ score = true, apps = [], active = () => true, stop = () => {} } = {}) =>
    createMusicControllers({ playing: false, position: 0, duration: 1, stop }, () => {},
      score ? new StepSequence() : undefined, undefined, apps, active).devices
  const seed = edit => {
    const first = open()
    first.save()
    const saved = JSON.parse(files.get(key))
    edit(saved, first)
    files.set(key, JSON.stringify(saved))
    return files.get(key)
  }
  return { open, seed, raw: () => files.get(key) }
}

test('a scoreless host starts with valid defaults and cannot overwrite a full desk', t => {
  const { open, seed, raw } = desk(t)
  const small = open({ score: false })
  assert.equal(small.saveState, 'defaults')
  assert.ok(Object.values(small.routes).flat().every(r => !r.target.includes('midi')))
  const original = seed(() => {})
  const partial = open({ score: false })
  partial.save()
  assert.equal(partial.saveState, 'unreadable')
  assert.equal(raw(), original)
})

test('unrecognized links lock saves, and a host can provide a destination of its own', t => {
  const { open, seed, raw } = desk(t)
  seed(({ routes }) => { routes['key:e'] = [link('@open.eq')] })
  const custom = open({ apps: [{ id: 'eq', title: 'Custom EQ' }] })
  assert.deepEqual(custom.routes['key:e'], [link('@open.eq')])
  for (const unknown of ['@open.future', '+@track1.future', '@track2.preset.21', '@track3.mute']) {
    const stored = JSON.parse(raw())
    stored.routes['key:q'] = [link('@transport.stop'), link(unknown)]
    globalThis.localStorage.setItem(key, JSON.stringify(stored))
    const before = raw()
    const next = open()
    next.save()
    assert.equal(next.saveState, 'unreadable')
    assert.equal(raw(), before)
  }
})

test('retiring Open Piano Roll keeps other saved shortcuts, pad slots and presets editable', t => {
  const { open, seed, raw } = desk(t)
  const before = seed(({ routes, controllers }, first) => {
    routes['key:r'] = [link('@open.roll')]
    routes['key:q'] = [link('@open.roll'), link('@transport.stop')]
    const program = { ...first.program(), routes: { 'pad:b1': [link('@open.roll'), link('@open.midi')] } }
    controllers.slots.push([1, program])
    controllers.saved.push(program)
  })
  // Hosts may still supply an old app catalog.
  const devices = open({ apps: [{ id: 'roll', title: 'Piano Roll' }] })
  assert.equal(devices.host.commands['@open.roll'], undefined)
  assert.equal(devices.saveState, 'saved')
  assert.equal(raw(), before, 'opening the desk leaves the stored layout alone')
  assert.equal(devices.routes['key:r'], undefined)
  assert.deepEqual(devices.routes['key:q'], [link('@transport.stop')])
  assert.deepEqual(devices.program(1).routes['pad:b1'], [link('@open.midi')])
  assert.deepEqual(devices.book.saved.values().next().value.routes['pad:b1'], [link('@open.midi')])
  assert.throws(() => devices.editBindings([{ action: 'set', source: 'key:r', target: '@open.roll' }]))
  devices.editBindings([{ action: 'set', source: 'key:r', target: '@open.steps' }])
  assert.ok(!raw().includes('@open.roll'))
  assert.equal(open().routes['key:r'][0].target, '@open.steps')
})

test('a mapped hold reaches only the MIDI tracks that exist', t => {
  const project = new MusicProject()
  t.after(() => project.close())
  const { sequence } = project
  project.addMidiTrack()
  const { devices } = createMusicControllers({}, () => {}, sequence, project)
  const volume = n => sequence.channel(n).volume
  const before = [volume(1), volume(2)]
  devices.host.apply(new Map(), new Map([['@midi1.volume', -1], ['@midi2.volume', -1]]))
  assert.equal(volume(1), 0)
  assert.equal(volume(2), before[1])
  project.addMidiTrack()
  assert.equal(volume(2), before[1], 'a new strip must not inherit a previous hold')
  devices.host.apply(new Map(), new Map())
  assert.equal(volume(1), before[0])
})

test('a mapped control of a deleted audio track does nothing, and the next track there starts clean', t => {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => { transport.close(); project.close() })
  const { devices } = createMusicControllers({}, () => {}, project.sequence, project)
  const added = () => {
    const n = project.addMidiTrack()
    addDevice(project, n, 'wf33')
    return { n, bus: project.destination(n) }
  }
  const { n, bus } = added()
  const dial = name => 'audioMix' + bus + name
  const clean = { ...project.settings }
  const history = songHistory(t, project)
  project.removeMidiTrack(n)
  assert.deepEqual(project.tracks.audio, [])
  history.look()
  const { size } = history
  // A fader, a button, a send and a knob of an effect on the strip that went with the track.
  const moves = { [dial('Dry')]: -39, [dial('Mute')]: 1, [dial('Pan')]: 77, [dial('TapeB')]: -6, ['audioFx' + bus + 'EqMix']: 30 }
  for (const [key, value] of Object.entries(moves)) {
    assert.ok(Object.hasOwn(clean, key), key)
    devices.host.apply(new Map([['@studio.' + key, value]]), new Map())
  }
  // A script can reach the same address with a modulator.
  new MusicScript(project, transport).run(`route("${dial('Pan')}", "A", true)`)
  history.look()
  assert.equal(history.size, size, 'Nothing changed, so there is nothing to undo')
  assert.equal(added().bus, bus, 'The next track takes the same strip')
  for (const key of Object.keys(moves)) assert.equal(project.settings[key], clean[key], key)
  assert.deepEqual(project.settings.routes, {})
  // The control works again now that there is a track behind it.
  devices.host.apply(new Map([['@studio.' + dial('Dry'), -12]]), new Map())
  assert.equal(project.settings[dial('Dry')], -12)
})

test('a restored stop command still requires focus in MIDI Mixer', t => {
  const { open, seed } = desk(t)
  seed(({ routes }) => { routes['key:q'] = [link('@transport.stop')] })
  let active = false, stops = 0
  const next = open({ active: () => active, stop: () => { stops++ } })
  const [binding] = next.routes['key:q']
  next.host.invoke(binding.target)
  assert.equal(stops, 0)
  active = true
  next.host.invoke(binding.target)
  assert.equal(stops, 1)
})

function playable(t) {
  const store = desk(t)
  const project = new MusicProject()
  const open = () => createMusicControllers({}, () => {}, project.sequence, project)
  const controls = open()
  const { devices, keys } = controls
  t.after(() => {
    devices.clear()
    project.close()
  })
  const pad = index => ({
    index, id: 'Identical pads', connected: true, mapping: 'standard', axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })),
  })
  const pads = [pad(0), pad(1)]
  const poll = (...buttons) => {
    for (const [port, button, value] of buttons) pads[port].buttons[button] = { value, pressed: value >= .5 }
    devices.poll(pads)
    devices.advanceHost(.016)
  }
  const held = new Set()
  const strikes = []
  devices.host.playNote = (target, velocity, port) => {
    const voice = { target, velocity, port }
    strikes.push(voice)
    held.add(voice)
    return () => assert.ok(held.delete(voice), 'once per voice')
  }
  return { ...store, project, controls, keys, devices, pads, poll, strikes, held, reopen: open }
}

test('keyboard and gamepads follow the selection while pinned players keep their own track identity', t => {
  const { project, keys, poll, pads, devices } = playable(t)
  devices.host.playNote = keys.press
  pads[1].id = 'DualSense Wireless Controller'
  poll()
  assert.equal(keys.speakers.get(1).source, 'Main mix')
  assert.equal(keys.target(), 'selected')
  assert.equal(keys.channel(), undefined)
  assert.equal(keys.channel(0), undefined)
  poll([0, 0, 1])
  assert.equal(keys.status(0), 'No MIDI track selected')
  assert.equal(keys.held.size, 0)
  assert.deepEqual(project.tracks.midi, [])
  assert.deepEqual(project.tracks.audio, [])
  poll([0, 0, 0])
  const first = project.addMidiTrack()
  const second = project.addMidiTrack()
  keys.setTarget(first, 0)
  assert.equal(keys.channel(0), first)
  assert.equal(keys.channel(1), second)
  assert.equal(keys.channel(), second)
  project.sequence.selectChannel(first)
  assert.equal(keys.channel(1), first)
  assert.equal(keys.channel(), first)
  project.removeMidiTrack(first)
  assert.equal(project.addMidiTrack(), first)
  assert.equal(keys.channel(0), undefined, 'a new track cannot inherit a player by reusing its number')
  assert.ok(keys.reason(0))
  keys.setTarget(first, 0)
  assert.equal(keys.channel(0), first)
  keys.setTarget('preview')
  assert.equal(keys.target(1), 'preview')
  assert.equal(keys.channel(1), undefined)
  assert.equal(keys.channel(0), first)
})

test('two controllers sharing Play notes own their unisons, octave switches and releases', t => {
  const { project, keys, devices, pads, poll, held, strikes } = playable(t)
  assert.equal(devices.program().title, 'Play notes')
  poll([0, 0, 1])
  assert.equal(strikes.length, 0, 'initial press only connects')
  poll([0, 0, 0])
  poll([0, 0, 1], [1, 0, 1])
  poll()
  assert.deepEqual(strikes, [0, 1].map(port => ({ target: 'note:60', velocity: 127, port })))
  poll([0, 5, 1], [1, 4, 1])
  poll()
  assert.deepEqual([keys.octave(0), keys.octave(1)], [1, -1])
  poll([1, 0, 0])
  assert.deepEqual([...held], [strikes[0]])
  poll([1, 6, .25])
  assert.equal(held.size, 1)
  poll([1, 6, .8])
  assert.deepEqual([...held].map(s => s.target), ['note:60', 'note:48', 'note:52', 'note:55'])
  pads[1] = null
  poll()
  assert.deepEqual([...held], [strikes[0]])
  devices.clear()
  assert.equal(held.size, 0)
  assert.deepEqual(project.tracks.midi, [])
  assert.deepEqual(project.tracks.audio, [])
})

test('a second player can change layouts while the first holds a note and keep that slot on reload', t => {
  const { devices, poll, held, strikes, reopen, keys } = playable(t)
  poll()
  poll([0, 0, 1], [1, 0, 1])
  devices.setProgram(1, devices.host.presets.find(p => p.title === 'Bass and chords'))
  poll()
  assert.deepEqual([...held], [strikes[0]], 'a held button cannot start the replacement layout')
  poll([1, 0, 0])
  poll([1, 0, 1])
  assert.deepEqual([...held].map(s => s.port), [0, 1, 1, 1])
  devices.removeProgram(1)
  assert.deepEqual([...held], [strikes[0]])
  devices.setProgram(1, devices.host.presets.find(p => p.title === 'Bass and chords'))
  const restored = reopen().devices
  assert.equal(restored.saveState, 'saved')
  assert.equal(restored.program(0).title, 'Play notes')
  assert.equal(restored.program(1).title, 'Bass and chords')
  assert.equal(keys.octave(0), 0)
})

test('low MIDI velocities and quick taps survive, Test and Learn stay silent, map only unused keys', t => {
  const { controls, devices, held, strikes, poll, reopen } = playable(t)
  devices.editBindings([
    { action: 'set', source: 'midi:1:1:note61', target: 'note:64' },
    { action: 'set', source: 'key:w', target: '@open.sensor' },
  ])
  controls.mapKeys()
  assert.equal(devices.routes['key:w'][0].target, '@open.sensor')
  assert.equal(devices.routes['key:e'][0].target, 'note:62')
  assert.equal(devices.routes['key:s'][0].target, '@transport.stop')
  assert.equal(reopen().devices.routes['key:e'][0].target, 'note:62')
  devices.midi.enqueue(1, [0x90, 61, 1])
  devices.midi.enqueue(1, [0x90, 61, 0])
  devices.pollMidi()
  assert.deepEqual(strikes.map(v => v.velocity), [1])
  assert.equal(held.size, 0)
  devices.midi.enqueue(1, [0x90, 61, 45])
  devices.midi.enqueue(1, [0xb0, 123, 0])
  devices.pollMidi()
  assert.equal(held.size, 0)
  const key = { key: 'e', code: 'KeyE' }
  devices.press(key)
  devices.press({ ...key, repeat: true })
  assert.equal(held.size, 1)
  devices.release({ ...key, key: 'E', shiftKey: true })
  assert.equal(held.size, 0)
  devices.test(true)
  poll()
  poll([1, 0, 1])
  devices.tryInput('key:e', 1)
  devices.test(false)
  let learned
  devices.learn = id => { learned = id }
  poll([1, 0, 0])
  poll([1, 0, 1])
  assert.equal(learned, 'pad:b0')
  assert.equal(strikes.length, 3)
  assert.throws(() => devices.editBindings([{ action: 'set', source: 'key:q', target: 'note:128' }]))
  const offsets = new Map()
  devices.host.motion({ bank: 60, touch: { x: 0, y: 1 } }, { motion: true, sensitivity: 50, touch: 'Effects' }, offsets)
  assert.equal(offsets.size, 0)
})

test('the live preview renders a tap during startup and cancels a pending output on Stop', async t => {
  const saved = { window: globalThis.window, AudioContext: globalThis.AudioContext }
  const outputs = []
  const started = []
  globalThis.window = globalThis
  globalThis.AudioContext = class extends EventTarget {
    bufferedInstruments = true
    currentTime = 0
    sampleRate = 48000
    state = 'suspended'
    ready = Promise.withResolvers()
    constructor() { super(); outputs.push(this) }
    async resume() { await this.ready.promise }
    async close() { this.state = 'closed'; this.dispatchEvent(new Event('statechange')) }
    createBuffer(count, length, rate) {
      const channels = Array.from({ length: count }, () => new Float32Array(length))
      return { numberOfChannels: count, length, sampleRate: rate, duration: length / rate, getChannelData: n => channels[n] }
    }
    createBufferSource() { return { connect() {}, disconnect() {}, start(at) { this.at = at; started.push(this) } } }
  }
  const { project, devices, keys, poll } = playable(t)
  t.after(() => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete globalThis[k]
      else globalThis[k] = v
    }
  })
  keys.setTarget('preview')
  devices.host.playNote = keys.press
  poll()
  poll([0, 0, 1])
  poll([0, 0, 0])
  assert.equal(keys.held.size, 0)
  assert.equal(started.length, 0)
  outputs[0].ready.resolve()
  await new Promise(resolve => setImmediate(resolve))
  // A delayed notification should leave enough audio to bridge one busy display frame.
  const last = started.at(-1)
  const end = last.at + last.buffer.duration
  assert.ok(end <= 0.0321)
  for (const channel of [0, 1]) assert.ok(started[0].buffer.getChannelData(channel).some(x => x !== 0))
  const initial = started.splice(0)
  const first = initial.shift()
  outputs[0].currentTime = first.at + first.buffer.duration + 0.020
  first.onended()
  assert.equal(started[0].at, end)
  assert.equal(started.length, 3, 'three blocks have played even if only one end arrived')
  for (const block of initial) block.onended()
  for (let i = 0; i < 300 && started.length; i++) started.shift().onended()
  assert.equal(outputs[0].state, 'closed')
  poll([0, 0, 1], [1, 0, 1])
  assert.equal(keys.held.size, 2)
  poll([0, 8, 1])
  assert.deepEqual([...keys.held.values()], [{ pitch: 60, port: 1 }])
  project.clips.events.dispatchEvent(new Event('stop-preview'))
  assert.equal(keys.held.size, 0)
  outputs[1].ready.resolve()
  outputs[2].ready.resolve()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(started.length, 0)
  assert.equal(outputs[1].state, 'closed')
  assert.equal(outputs[2].state, 'closed')
  const release = keys.press('note:60', 100)
  const ctx = outputs[3]
  ctx.baseLatency = 1024 / ctx.sampleRate
  ctx.ready.resolve()
  await new Promise(resolve => setImmediate(resolve))
  const queued = started.at(-1)
  ctx.currentTime = 2 * ctx.baseLatency
  assert.ok(queued.at + queued.buffer.duration >= ctx.currentTime)
  const batch = started.splice(0)
  batch.shift().onended()
  assert.equal(started[0].at, queued.at + queued.buffer.duration)
  assert.equal(started.length, 5)
  const expired = [...batch.filter(s => s.at + s.buffer.duration > ctx.currentTime), ...started.splice(0)]
  ctx.currentTime = expired.at(-1).at + 0.05
  expired.shift().onended()
  assert.equal(started[0].at, ctx.currentTime)
  for (const side of [0, 1]) assert.equal(Math.abs(started[0].buffer.getChannelData(side)[0]), 0)
  assert.equal(started.length, expired.length + 1)
  for (const old of expired) old.onended()
  assert.equal(started.length, expired.length + 1)
  release()
  project.clips.events.dispatchEvent(new Event('stop-preview'))
})

test('retiring old commands keeps notes on the same key, slot and saved preset', t => {
  const { seed, raw } = desk(t)
  const before = seed(({ routes, controllers }, first) => {
    const note = { ...link('note:64'), attack: 0, release: 0 }
    const mixed = [link('@open.sampler'), note, link('@open.constellation-rainradarbox'), link('@open.constellation-darwin')]
    routes['key:j'] = mixed
    const program = { ...first.host.presets[0], routes: { 'pad:b0': mixed } }
    controllers.slots = [[1, program]]
    controllers.saved = [program]
  })
  const project = new MusicProject()
  t.after(() => project.close())
  const { devices } = createMusicControllers({}, () => {}, project.sequence, project)
  assert.equal(devices.saveState, 'saved')
  assert.equal(raw(), before)
  for (const links of [devices.routes['key:j'], devices.program(1).routes['pad:b0'],
    [...devices.book.saved.values()][0].routes['pad:b0']]) {
    assert.deepEqual(links.map(l => l.target), ['note:64'])
  }
  devices.save()
  assert.doesNotMatch(raw(), /@open\.sampler|rainradarbox|darwin/)
  assert.match(raw(), /note:64/)
})

test('saved mixer layouts and unbound inputs survive opening the playable desk', t => {
  const { seed, raw } = desk(t)
  const before = seed(({ routes }) => {
    delete routes['pad:b3']
    routes['pad:b1'] = [link('@open.sensor')]
  })
  const project = new MusicProject()
  t.after(() => project.close())
  const { devices } = createMusicControllers({}, () => {}, project.sequence, project)
  assert.equal(devices.saveState, 'saved')
  assert.equal(devices.program().title, 'Two hands')
  assert.equal(devices.routes['pad:b0'][0].target, '@transport.playPause')
  assert.equal(devices.routes['pad:b1'][0].target, '@open.sensor')
  assert.equal(devices.routes['pad:b3'], undefined)
  assert.equal(devices.routes['key:w'], undefined)
  assert.equal(raw(), before)
})

test('gyro bends only its paired port and springs back when reports expire or Test starts', t => {
  const { keys, pads, poll, devices, project } = playable(t)
  keys.setTarget('preview')
  pads[1].id = 'DualSense Wireless Controller'
  let input = { bank: 32, yaw: 0 }
  Object.defineProperty(devices.triggers, 'input', { get: () => input })
  poll()
  assert.equal(keys.gesture(0), '')
  assert.equal(keys.gesture(1), 'Bend +200¢')
  input = { bank: -2, yaw: -150 }
  poll()
  assert.equal(keys.gesture(1), 'Bend -30¢')
  input = undefined
  poll()
  assert.equal(keys.gesture(1), '')
  input = { bank: 45, yaw: 0 }
  pads[0].id = 'DualSense Edge'
  poll()
  assert.equal(keys.gesture(1), '', 'ambiguous hardware must be paired')
  devices.ports.hidPort = 0
  devices.editProgram(0, p => { p.sense.noteMotion = 'Tone' })
  poll()
  assert.equal(keys.gesture(0), 'Tone +100%')
  assert.equal(keys.gesture(1), '')
  devices.test(true)
  poll()
  assert.equal(keys.gesture(0), '')
  assert.deepEqual(project.tracks.midi, [])
  devices.test(false)
  pads[0] = null
  input = undefined
  poll()
  assert.equal(keys.gesture(0), '')
})

function speakerDesk(t) {
  const desk = playable(t)
  const { devices, pads, poll, keys } = desk
  keys.setTarget('preview')
  pads[1].id = 'DualSense Wireless Controller'
  poll()
  assert.deepEqual([...keys.speakers.keys()], [1])
  const outputs = [], buffers = []
  const usb = { kind: 'audiooutput', label: 'DualSense Wireless Controller', deviceId: 'usb' }
  const picker = { selectAudioOutput: async () => usb }
  const saved = { window: globalThis.window, AudioContext: globalThis.AudioContext, MediaStream: globalThis.MediaStream }
  const media = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: picker })
  globalThis.window = globalThis
  globalThis.MediaStream = class { constructor(tracks) { this.tracks = tracks } }
  class Node {
    connect(other) { this.to = other; return other }
    disconnect() { this.to = null }
  }
  globalThis.AudioContext = class extends EventTarget {
    bufferedInstruments = true
    sampleRate = 48000
    currentTime = 0
    destination = { maxChannelCount: 4 }
    state = 'suspended'
    constructor({ sinkId }) { super(); this.sinkId = sinkId; outputs.push(this) }
    async resume() { this.state = 'running' }
    async close() { this.state = 'closed'; this.dispatchEvent(new Event('statechange')) }
    createAnalyser() { return Object.assign(new Node(), { getFloatTimeDomainData(data) { data[0] = -.4 } }) }
    createGain() { return Object.assign(new Node(), { gain: { setTargetAtTime(x) { this.value = x } } }) }
    createBuffer(n, frames, rate) {
      const channels = Array.from({ length: n }, () => new Float32Array(frames))
      return { numberOfChannels: n, length: frames, sampleRate: rate, duration: frames / rate, getChannelData: i => channels[i] }
    }
    createBufferSource() { return Object.assign(new Node(), { ctx: this, start() { buffers.push(this) } }) }
    createMediaStreamSource(stream) { return Object.assign(new Node(), { stream }) }
  }
  t.after(() => {
    devices.ports.sync([])
    if (media) Object.defineProperty(navigator, 'mediaDevices', media)
    else delete navigator.mediaDevices
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[name]
      else globalThis[name] = value
    }
  })
  devices.host.playNote = keys.press
  return { ...desk, usb, picker, outputs, buffers, channel: keys.speakers.get(1) }
}

test('a DualSense owns a stereo speaker strip, independent notes, level, mute and unplug', async t => {
  const { channel, keys, pads, poll, outputs, buffers } = speakerDesk(t)
  assert.equal(outputs.length, 0, 'plugging in must not select an audio output')
  await channel.connect()
  assert.equal(channel.active, true)
  assert.equal(outputs[0].sinkId, 'usb')
  assert.deepEqual(outputs[0].destination, { maxChannelCount: 4, channelCount: 2, channelInterpretation: 'discrete' })
  poll([0,0,1], [1,0,1])
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(outputs.length, 2)
  assert.equal(outputs[1].sinkId, undefined)
  const usb = buffers.find(b => b.ctx === outputs[0])
  const main = buffers.find(b => b.ctx === outputs[1])
  assert.equal(main.to, outputs[1].destination)
  assert.equal(usb.to.to.to, outputs[0].destination)
  assert.deepEqual(usb.buffer.getChannelData(0), main.buffer.getChannelData(0))
  keys.expression({ bank: 32, yaw: 0 }, { motion: true, noteMotion: 'Bend', sensitivity: 100 }, 1)
  const next = source => {
    source.onended()
    return buffers.at(-1).buffer.getChannelData(0)
  }
  assert.notDeepEqual(next(usb), next(main), 'only the linked player bends the live PCM')
  assert.ok(usb.buffer.getChannelData(0).some(x => x !== 0))
  assert.ok(channel.peak() > .39)
  channel.setLevel(-6, true)
  assert.equal(channel.notes.input.gain.value, 0)
  assert.equal(channel.peak(), 0)
  channel.setLevel(-6, false)
  assert.ok(Math.abs(channel.notes.input.gain.value - .501) < .001)
  pads[1] = null
  poll()
  assert.equal(outputs[0].state, 'closed')
  assert.equal(outputs[1].state, 'running')
  assert.equal(keys.speakers.size, 0)
  assert.deepEqual([...keys.held.values()], [{ pitch: 60, port: 0 }])
})

test('speaker refuses Main, duplicate outputs, stale selection and a changed sink', async t => {
  const { channel, keys, pads, poll, picker, usb, outputs } = speakerDesk(t)
  picker.selectAudioOutput = async () => ({...usb, deviceId:'default'})
  await channel.connect()
  assert.equal(outputs.length, 0)
  picker.selectAudioOutput = async () => usb
  await channel.connect()
  pads[0].id = 'DualSense Edge'
  poll()
  const second = keys.speakers.get(0)
  await second.connect()
  assert.equal(second.active, false)
  assert.equal(outputs.length, 1)
  outputs[0].sinkId = 'default'
  outputs[0].dispatchEvent(new Event('sinkchange'))
  assert.equal(channel.active, false)
  assert.equal(outputs[0].state, 'closed')
  const pick = Promise.withResolvers()
  picker.selectAudioOutput = () => pick.promise
  const attempt = second.connect()
  pads[0] = null
  poll()
  pick.resolve(usb)
  await attempt
  assert.equal(outputs.length, 1)
})

test('Main monitor reattaches only when output changes and releases its own taps', async t => {
  const { project, channel } = speakerDesk(t)
  const audio = project.audio
  let taps = 0, stopped = 0, detached = 0, context = {}
  Object.defineProperty(audio, 'context', { get: () => context })
  audio.enabled = true
  audio.capture = () => {
    taps++
    return { track: { stop: () => { stopped++ } }, detach: () => { detached++ } }
  }
  channel.select('Main mix')
  await channel.connect()
  channel.sync()
  assert.equal(channel.notes, undefined)
  assert.equal(taps, 1)
  context = {}
  channel.sync()
  assert.deepEqual([taps, stopped, detached], [2,1,1])
  channel.select('Pad notes')
  assert.ok(channel.notes)
  assert.deepEqual([taps, stopped, detached], [2,2,2])
  context = undefined
})

test('two MIDI ports can play different tracks while keyboard follows selection', t => {
  const { project, keys } = playable(t)
  const first = project.addMidiTrack()
  const second = project.addMidiTrack()
  const third = project.addMidiTrack()
  keys.setTarget(first, 'midi:1')
  keys.setTarget(second, 'midi:2')
  assert.equal(keys.channel(), third)
  assert.equal(keys.channel('midi:1'), first)
  assert.equal(keys.channel('midi:2'), second)
  assert.equal(keys.channel(1), third)
  keys.setTarget('preview', 'midi:2')
  assert.equal(keys.channel('midi:1'), first)
  assert.equal(keys.channel('midi:2'), undefined)
  assert.equal(keys.target(), 'selected')
})

test('a MIDI-only sender follows its receiver, including mute and Audio To Off', t => {
  const { project, keys } = playable(t)
  const source = project.addMidiTrack()
  const target = project.addMidiTrack()
  keys.setTarget(source)
  assert.match(keys.reason(), /instrument/i)
  addDevice(project, target, 'chain:glassfin')
  project.sequence.setTrack(source, { channel: target })
  project.routeAudio(source, 'off')
  assert.equal(keys.reason(), '')
  project.sequence.setChannel(target, { mute: true })
  assert.match(keys.reason(), /muted/)
  project.sequence.setChannel(target, { mute: false })
  project.routeAudio(target, 'off')
  assert.match(keys.reason(), /Audio To is Off/)
})

test('an instrument that live keys cannot play is named as its track is', t => {
  const { project, keys } = playable(t)
  const track = project.addMidiTrack()
  addDevice(project, track, 'studio:tekher')
  keys.setTarget(track)
  assert.equal(keys.reason(), 'BAD MATH does not support live keys')
})

/** One track with a plucked instrument on a mixer that already runs. The test
 * moves the audio clock. `cost` is how many seconds pass while a note renders. */
function liveDesk(t, cost = 0) {
  const { window } = globalThis
  globalThis.window = globalThis
  const { project } = playable(t)
  t.after(() => {
    if (window === undefined) delete globalThis.window
    else globalThis.window = window
  })
  const channel = project.addMidiTrack()
  addDevice(project, channel, 'chain:glassfin')
  const sources = []
  const param = () => ({ value: 1, cancelScheduledValues() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, setValueAtTime() {} })
  const node = () => ({ context: ctx, detune: param(), frequency: param(), gain: param(), pan: param(), connect: to => to, disconnect() {} })
  const ctx = Object.assign(new EventTarget(), {
    state: 'running', currentTime: 1, sampleRate: 48000,
    createBiquadFilter: node, createGain: node, createStereoPanner: node,
    createBuffer(count, length, sampleRate) {
      ctx.currentTime += cost
      const channels = Array.from({ length: count }, () => new Float32Array(length))
      return { length, sampleRate, duration: length / sampleRate, getChannelData: n => channels[n] }
    },
    createBufferSource: () => Object.assign(node(), {
      start(at, offset = 0) { Object.assign(this, { at, offset }); sources.push(this) },
      stop(at) { this.end = at },
    }),
  })
  const strip = node()
  Object.defineProperties(project.audio, {
    context: { configurable: true, get: () => ctx },
    state: { configurable: true, get: () => 'running' },
    input: { configurable: true, value: () => strip },
  })
  // Until something is done, however slow the machine renders, and two turns more: one
  // for a start put off to the next task, one for anything that should not follow.
  const wait = async (done = () => true) => {
    const turn = () => new Promise(next => setTimeout(next, 25))
    for (let i = 0; i < 400 && !done(); i++) await turn()
    await turn()
    await turn()
  }
  const sound = count => wait(() => sources.length >= count)
  return { project, channel, ctx, sources, live: liveInput(project), wait, sound }
}

test('one MIDI Hold packet does not publish another project change per frame', t => {
  const { project, devices } = playable(t)
  const source = 'midi:1:1:cc7'
  devices.routes = { [source]: [{ ...link('+@studio.audioWf33X'), amount: 100, attack: 0, release: 0 }] }
  const changes = []
  project.addEventListener('change', () => changes.push(project.performance.audioWf33X))
  const input = value => {
    devices.midi.enqueue(1, [0xb0, 7, value])
    devices.pollMidi()
    devices.advanceHost(1 / 60)
  }
  const prior = project.performance.audioWf33X
  input(40)
  assert.notEqual(project.performance.audioWf33X, prior)
  for (let i = 0; i < 60; i++) devices.advanceHost(1 / 60)
  assert.equal(changes.length, 1)
  input(0)
  assert.equal(changes.length, 2)
  assert.equal(project.performance.audioWf33X, prior)
})

test('held notes only schedule new mix targets on the channel that moved', async t => {
  const { project, channel, ctx, live, sound } = liveDesk(t)
  const targets = []
  for (const [method, param] of [['createGain', 'gain'], ['createStereoPanner', 'pan']]) {
    const create = ctx[method]
    t.mock.method(ctx, method, () => {
      const node = create()
      node[param].setTargetAtTime = (value, at, ramp) => targets.push([param, value, at, ramp])
      return node
    })
  }
  live.press(channel, 60, 100, 0)
  await sound(1)
  targets.length = 0
  const other = project.addMidiTrack()
  project.sequence.setChannel(other, { pan: 21 })
  assert.deepEqual(targets, [])
  project.sequence.setChannel(channel, { pan: 127 })
  project.sequence.setChannel(other, { pan: 22 })
  project.sequence.setChannel(other, { solo: true })
  assert.deepEqual(targets, [['pan', 1, ctx.currentTime, .003], ['gain', 0, ctx.currentTime, .003]])
})

test('notes pressed together start together, however long each of them renders', async t => {
  const { ctx, channel, sources, live, sound } = liveDesk(t, .04)
  for (const pitch of [60, 64, 67]) live.press(channel, pitch, 100, 0)
  await sound(3)
  assert.equal(live.error, '')
  assert.equal(sources.length, 3)
  assert.ok(sources.every(({ at }) => at === sources[0].at), 'a chord, not a strum')
  assert.ok(sources[0].at >= ctx.currentTime, 'the clock has not passed the start of the first note')
  live.stop()
})

test('a note that cannot start leaves the rest of its chord playing, and ending', async t => {
  const { project, ctx, channel, sources, live, wait, sound } = liveDesk(t, .04)
  const { createBufferSource } = ctx
  let made = 0
  ctx.createBufferSource = () => {
    const source = createBufferSource()
    if (++made !== 2) return source
    // As in a browser, a source that never started cannot be stopped.
    return Object.assign(source, {
      start() { throw Error('no voice left') },
      stop() { throw Error('cannot stop before start') },
    })
  }
  const keys = [60, 64, 67].map(pitch => live.press(channel, pitch, 100, 0))
  await sound(2)
  assert.equal(sources.length, 2)
  assert.match(live.error, /no voice left/)
  for (const up of keys) up()
  assert.ok(sources.every(({ end }) => end > ctx.currentTime), 'both of them end')
  let renders = 0
  const { sequence } = project, { chain } = sequence
  sequence.chain = n => { renders++; return chain.call(sequence, n) }
  live.stop()
  await wait()
  assert.equal(renders, 0, 'All notes off leaves no ring to render')
})

test('a short tap goes on from the same place and rings as that note does in a song', async t => {
  const { ctx, channel, sources, live, sound } = liveDesk(t)
  const up = live.press(channel, 60, 100, 0)
  await sound(1)
  const [held] = sources
  ctx.currentTime = held.at + .1
  up()
  assert.equal(sources.length, 1, 'a key pressed right now goes before the ring')
  ctx.currentTime += .03
  await sound(2)
  assert.equal(sources.length, 2)
  const [, ring] = sources
  assert.ok(Math.abs(ring.offset - (ring.at - held.at)) < 1e-6, 'the ring starts where the held note is')
  assert.ok(held.end > ring.at && held.end < ring.at + .05, 'the held note fades out under it')
  const { sampleRate } = ring.buffer
  const [before, after] = [held, ring].map(({ buffer }) => buffer.getChannelData(0))
  let sum = 0, apart = 0
  for (let i = 0; i < .1 * sampleRate; i++) {
    sum += before[i] ** 2
    apart += (before[i] - after[i]) ** 2
  }
  assert.ok(sum > 0 && apart < sum / 100, 'both are one sound until the key comes up')
  assert.ok(after.subarray(.2 * sampleRate, .5 * sampleRate).some(x => Math.abs(x) > 1e-3), 'it still rings')
  assert.ok(after.at(-1) === 0, 'both signs of zero are silent at the end of the fade')
  held.onended()
  ring.onended()
  live.stop()
})

test('a tap that is over before the mixer is ready renders once, with its real length', async t => {
  const { channel, sources, live, sound } = liveDesk(t)
  live.press(channel, 60, 100, 0)()
  await sound(1)
  assert.equal(sources.length, 1)
  const [{ buffer, loop, offset }] = sources
  assert.ok(!loop)
  assert.equal(offset, 0)
  // 32 ms for the attack, longer only if this test itself was held up, and 1.5 s to ring.
  assert.ok(buffer.duration > 1.53 && buffer.duration < 1.8, String(buffer.duration))
  live.stop()
})

test('silent pads leave the mixer open for the tails of their sends until All notes off', async t => {
  const { project, channel, ctx, live } = liveDesk(t)
  const pad = padOutput(project, channel, () => {})
  await pad.ready
  assert.equal(getEventListeners(ctx, 'statechange').length, 0)
  pad.close()
  assert.equal(getEventListeners(ctx, 'statechange').length, 1, 'the keys have taken over the mixer')
  live.stop()
  assert.equal(getEventListeners(ctx, 'statechange').length, 0)
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let closed = 0
  const hold = () => ({ ctx, input() {}, close() { closed++ } })
  live.keep(hold())
  t.mock.timers.tick(7999)
  assert.equal(closed, 0)
  t.mock.timers.tick(1)
  assert.equal(closed, 1)
  live.keep(hold())
  live.keep(hold())
  assert.equal(closed, 2, 'two pad players share one hold')
  live.stop()
  assert.equal(closed, 3)
})

test('a device that plays at key-up starts there, from its attack', async t => {
  const { project, ctx, channel, sources, live, wait, sound } = liveDesk(t)
  project.sequence.editChain(channel, { add: 'reedgate' })
  project.sequence.editChain(channel, { configure: 'reedgate', patch: { trigger: 1 } })
  const up = live.press(channel, 60, 100, 0)
  await wait()
  assert.equal(sources.length, 0, 'Reed Gate is silent while the key is down')
  ctx.currentTime += .5
  up()
  await sound(1)
  assert.equal(sources.length, 1)
  const [{ offset, buffer }] = sources
  assert.ok(Math.abs(offset - .5) < .01, 'the whole attack is heard, however late the render is')
  const pcm = buffer.getChannelData(0)
  assert.ok(pcm.subarray(0, .49 * buffer.sampleRate).every(x => !x))
  assert.ok(pcm.subarray(.5 * buffer.sampleRate).some(x => Math.abs(x) > 1e-3))
  live.stop()
})

test('a ring that is another sound than the held note is not joined to it', async t => {
  const { project, ctx, channel, sources, live, wait, sound } = liveDesk(t)
  const up = live.press(channel, 60, 100, 0)
  await sound(1)
  // The chain changes under the held note, as an effect that follows its length would.
  project.sequence.setTrack(channel, { transpose: 7 })
  ctx.currentTime = sources[0].at + .3
  up()
  const limit = sources[0].end - ctx.currentTime
  assert.ok(limit > .25 && limit < .3, 'without a ring it ends by itself, and not at once')
  const faded = () => sources[0].end < ctx.currentTime + .06
  await wait(faded)
  assert.equal(sources.length, 1, 'the held note fades out alone')
  assert.ok(faded() && sources[0].end > ctx.currentTime)
  live.stop()
})

test('a beat effect cuts a live note on the beat at any tempo', t => {
  const { project, channel } = liveDesk(t)
  const { sequence } = project
  sequence.clock(90)
  sequence.editChain(channel, { add: 'slipgate' })
  // One bar is 2.67 s at 90 BPM. Both notes are the same for the first two seconds,
  // and the shorter one fades over its last quarter second.
  const [short, bar] = [2, 240 / 90].map(seconds => renderLive(project, channel, 60, 100, seconds)[0])
  let sum = 0, apart = 0
  for (let i = 0; i < 1.7 * short.rate; i++) {
    sum += bar.left[i] ** 2
    apart += (bar.left[i] - short.left[i]) ** 2
  }
  assert.ok(sum > 0)
  assert.ok(apart < sum / 100, 'the cuts fall at the same times')
})

test('a clock that stands still while a note renders does not date its start in the past', async t => {
  const { ctx, channel, sources, live, sound } = liveDesk(t)
  const { createBuffer } = ctx
  ctx.createBuffer = (...args) => {
    ctx.createBuffer = createBuffer
    // Firefox shows one time for the whole task and the new one in the next.
    const until = performance.now() + 10
    while (performance.now() < until);
    setTimeout(() => { ctx.currentTime += .05 }, 0)
    // The key comes up after the render and before the start.
    queueMicrotask(up)
    return createBuffer(...args)
  }
  const up = live.press(channel, 60, 100, 0)
  await sound(2)
  assert.ok(sources[0].at > 1.05, 'the new time counts')
  assert.equal(sources.length, 2, 'the note that came up in between still gets its ring')
  assert.ok(sources[0].end, 'and does not stay down')
  live.stop()
})

test('octave and notes off on a MIDI control work on that input, not on the keyboard', t => {
  const { devices, keys } = playable(t)
  devices.editBindings([
    { action: 'set', source: 'midi:1:1:cc20', target: '@keys.higher' },
    { action: 'set', source: 'midi:1:1:cc21', target: '@keys.off' },
  ])
  const press = control => {
    devices.midi.enqueue(1, [0xb0, control, 127])
    devices.midi.enqueue(1, [0xb0, control, 0])
    devices.pollMidi()
  }
  press(20)
  assert.deepEqual([keys.octave('midi:1'), keys.octave()], [1, 0])
  const released = []
  keys.release = port => { released.push(port) }
  press(21)
  assert.deepEqual(released, ['midi:1'])
})

/** A second track that plays the same notes, but only when the key comes up. */
function layerAtKeyUp({ project, channel }) {
  const layer = project.addMidiTrack()
  addDevice(project, layer, 'chain:glassfin')
  project.sequence.editChain(layer, { add: 'reedgate' })
  project.sequence.editChain(layer, { configure: 'reedgate', patch: { trigger: 1 } })
  project.sequence.setLayers(channel, [layer])
}

test('a layer that plays at key-up starts there, under the ring of the other', async t => {
  const desk = liveDesk(t), { ctx, channel, sources, live, sound } = desk
  layerAtKeyUp(desk)
  const up = live.press(channel, 60, 100, 0)
  await sound(1)
  assert.equal(sources.length, 1, 'one of the two is silent while the key is down')
  ctx.currentTime = sources[0].at + .1
  up()
  await sound(3)
  assert.equal(sources.length, 3, 'the ring of the first and the attack of the second')
  live.stop()
})

test('a ring that is rendered in time but ends too late starts no layer either', async t => {
  const desk = liveDesk(t), { ctx, channel, sources, live, wait, sound } = desk
  layerAtKeyUp(desk)
  const up = live.press(channel, 60, 100, 0)
  await sound(1)
  ctx.currentTime = sources[0].at + .1
  up()
  const { end } = sources[0]
  // This render begins in time and takes the page past the end of the held note.
  const { sequence } = desk.project, { chain } = sequence
  let renders = 0
  sequence.chain = n => {
    if (!renders++) ctx.currentTime += .26
    return chain.call(sequence, n)
  }
  await wait(() => renders)
  assert.ok(renders)
  assert.equal(sources.length, 1)
  assert.equal(sources[0].end, end)
  live.stop()
})

test('a ring that is ready too late leaves the note to its own end', async t => {
  const desk = liveDesk(t), { project, ctx, channel, sources, live, wait, sound } = desk
  layerAtKeyUp(desk)
  const up = live.press(channel, 60, 100, 0)
  await sound(1)
  // Only a render reads the whole chain.
  const { sequence } = project
  const { chain } = sequence
  let renders = 0
  sequence.chain = n => {
    renders++
    return chain.call(sequence, n)
  }
  ctx.currentTime = sources[0].at + .1
  up()
  const { end } = sources[0]
  // The notes before it in a big chord took the page for a while.
  ctx.currentTime += .26
  await wait()
  assert.equal(sources.length, 1)
  assert.equal(sources[0].end, end)
  assert.equal(renders, 0, 'and the page is free for the other notes')
  sources[0].onended()
  live.stop()
})

test('a key held while the mixer opens for long renders no more than a held key', async t => {
  const { channel, sources, live, sound } = liveDesk(t)
  const { now } = performance
  const release = live.press(channel, 60, 100, 0)
  t.mock.method(performance, 'now', () => now.call(performance) + 600_000)
  release()
  t.mock.restoreAll()
  await sound(1)
  assert.ok(sources[0].buffer.duration < 3.6, String(sources[0].buffer.duration))
  live.stop()
})

test('a key-up sound after the held length does not reach a beat effect', t => {
  const { project, channel } = liveDesk(t)
  const { sequence } = project
  sequence.clock(90)
  sequence.editChain(channel, { add: 'reedgate' })
  sequence.editChain(channel, { configure: 'reedgate', patch: { trigger: 1 } })
  sequence.editChain(channel, { add: 'slipgate' })
  // The bar is 2.67 s. Slipgate can play its end at its beginning.
  sequence.editChain(channel, { configure: 'slipgate', patch: { grab: 1, cue: 14 } })
  assert.deepEqual(renderLive(project, channel, 60, 100, 2), [], 'silent while the key is down')
})

/** Abyssal Engine on a desk whose workers answer when the test says so. It counts who
 * renders. The sound is a plain tone, so that the test need not wait for the real one. */
function droneDesk(t) {
  const desk = liveDesk(t)
  const { project, channel, live } = desk
  const abyssal = deviceBank.get('abyssal')
  const count = { page: 0, worker: 0 }
  let inWorker = false
  t.mock.method(abyssal, 'render', ({ v31 }, { left, right, notes }) => {
    count[inWorker ? 'worker' : 'page']++
    // The Output fader, so that a test can tell one program from another.
    for (const side of [left, right])
      for (let i = 0; i < side.length; i++) side[i] = (v31 / 200) * Math.sin((i * notes[0].note) / 400)
  })
  const due = []
  const saved = ['document', 'Worker'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  const program = { textContent: '/* test */' }
  const define = (key, value) => Object.defineProperty(globalThis, key, { configurable: true, value })
  define('document', { getElementById: id => (id === 'music-channel-worker' ? program : null) })
  define('Worker', class {
    postMessage(message) {
      // The recordings come first, and a warm-up has no key in it.
      if (!message.strikes) return
      const { id, strikes } = structuredClone(message)
      const reply = () => {
        inWorker = true
        const sounds = strikes.map(strike)
        inWorker = false
        this.onmessage({ data: { id, sounds } })
      }
      const keys = strikes.map(s => s.score.notes[0].note)
      if (strikes.length) due.push({ keys, held: strikes.map(s => s.held), reply })
      else queueMicrotask(reply)
    }
    terminate() {}
  })
  t.after(() => {
    live.stop()
    for (const [key, old] of saved) old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]
  })
  project.sequence.editChain(channel, { remove: 'glassfin' })
  project.sequence.editChain(channel, { add: 'abyssal' })
  project.sequence.editChain(channel, { configure: 'abyssal', patch: { mode: 1, v31: 60 } })
  return { ...desk, count, due, asked: n => desk.wait(() => due.length >= n) }
}

test('a live key of Abyssal Engine is rendered by a worker, at key-down and at key-up', async t => {
  const { project, channel, live, sources, ctx, count, due, asked, sound } = droneDesk(t)
  const release = live.press(channel, 48, 100)
  await asked(1)
  assert.equal(sources.length, 0, 'silent until the worker answers')
  ctx.currentTime += 0.05
  due.shift().reply()
  await sound(1)
  assert.equal(sources[0].at, ctx.currentTime + 0.005)
  ctx.currentTime += 1
  release()
  await asked(1)
  due.shift().reply()
  await sound(2)
  assert.deepEqual(count, { page: 0, worker: 2 })
  // The held sound ends where its ring goes on, from the same place.
  assert.ok(Math.abs(sources[1].offset - (sources[1].at - sources[0].at)) < 1e-9)
  // What the worker sends is the sound that the page would have made.
  const [whole] = renderLive(project, channel, 48, 100, 2)
  assert.deepEqual(sources[0].buffer.getChannelData(0), whole.left)
  assert.equal(live.error, '')
})

test('the notes of a chord go to the worker together and start together', async t => {
  const { channel, live, sources, count, due, asked, sound } = droneDesk(t)
  for (const note of [48, 55, 60]) live.press(channel, note, 100)
  await asked(1)
  assert.deepEqual(due[0].keys, [48, 55, 60])
  due.shift().reply()
  await sound(3)
  assert.equal(new Set(sources.map(s => s.at)).size, 1)
  assert.equal(count.page, 0)
})

test('a press does not wait for the ring of an earlier key', async t => {
  const { channel, live, ctx, sources, due, asked, sound } = droneDesk(t)
  const release = live.press(channel, 48, 100)
  await asked(1)
  due.shift().reply()
  await sound(1)
  ctx.currentTime += 0.5
  release()
  await asked(1)
  live.press(channel, 60, 100)
  await asked(2)
  assert.deepEqual(due.map(({ keys }) => keys), [[48], [60]], 'both are on their way')
  due.pop().reply()
  await sound(2)
  assert.equal(sources.length, 2)
})

test('a key that was taken back never plays, and never uses the worker behind another one', async t => {
  const { channel, live, sources, due, asked, wait, count } = droneDesk(t)
  live.press(channel, 48, 100, 1)
  await asked(1)
  // This one waits for the first.
  live.press(channel, 60, 100, 1)
  await wait()
  assert.equal(due.length, 1)
  live.stop(1)
  due.shift().reply()
  await wait()
  assert.equal(sources.length, 0)
  assert.equal(due.length, 0)
  assert.deepEqual(count, { page: 0, worker: 1 })
})

test('a key that comes up before the worker answers still sounds, and then rings', async t => {
  const { channel, live, sources, due, asked, sound, count } = droneDesk(t)
  const release = live.press(channel, 48, 100)
  await asked(1)
  release()
  due.shift().reply()
  await sound(1)
  await asked(1)
  due.shift().reply()
  await sound(2)
  assert.deepEqual(count, { page: 0, worker: 2 })
})

test('a quick instrument plays live without a worker', async t => {
  const { project, channel, live, due, sound, count } = droneDesk(t)
  project.sequence.editChain(channel, { remove: 'abyssal' })
  project.sequence.editChain(channel, { add: 'glassfin' })
  live.press(channel, 60, 100)
  await sound(1)
  assert.equal(due.length, 0)
  assert.deepEqual(count, { page: 0, worker: 0 })
})

test('WF-33 on the same track goes along to the worker', async t => {
  const { project, channel, live, sources, count, due, asked, sound } = droneDesk(t)
  project.receive('Wf33', channel)
  const both = renderLive(project, channel, 48, 100, 2)[0].left
  project.receive('Wf33', 0)
  const drone = renderLive(project, channel, 48, 100, 2)[0].left
  assert.ok(both.some((x, i) => Math.abs(x - drone[i]) > 0.01), 'WF-33 is heard')
  project.receive('Wf33', channel)
  count.page = 0
  live.press(channel, 48, 100)
  await asked(1)
  due.shift().reply()
  await sound(1)
  assert.deepEqual(sources[0].buffer.getChannelData(0), both)
  assert.equal(count.page, 0)
})

test('a key that waits for its sound plays the program that is there by then', async t => {
  const { project, channel, live, sources, due, asked, sound, count } = droneDesk(t)
  const program = v31 =>
    project.sequence.editChain(channel, {
      configure: 'abyssal',
      patch: { ...deviceBank.get('abyssal').presets[v31 % 2].patch, mode: 1, v31 },
    })
  live.press(channel, 48, 100)
  await asked(1)
  const late = due.shift()
  program(90)
  late.reply()
  await asked(1)
  assert.equal(sources.length, 0, 'the old program is not heard')
  assert.equal(due.length, 1, 'the worker is asked once more')
  const [whole] = renderLive(project, channel, 48, 100, 2)
  // Yet another program would only make the key later still.
  program(71)
  count.page = 0
  due.shift().reply()
  await sound(1)
  assert.equal(sources.length, 1)
  assert.equal(due.length, 0, 'and never again')
  assert.deepEqual(count, { page: 0, worker: 2 })
  assert.equal(live.error, '')
  assert.deepEqual(sources[0].buffer.getChannelData(0), whole.left)
})

test('a dial that is written with its whole patch does not hold up a key', async t => {
  const { project, channel, live, sources, due, asked, sound } = droneDesk(t)
  const { sequence } = project
  live.press(channel, 48, 100)
  await asked(1)
  for (const v31 of [61, 62, 63])
    sequence.editChain(channel, {
      configure: 'abyssal',
      patch: { ...sequence.chainPatch(channel, 'abyssal'), v31 },
    })
  due.shift().reply()
  await sound(1)
  assert.equal(sources.length, 1)
  assert.equal(due.length, 0, 'nothing is rendered again')
})

// A start is booked 5 ms ahead. To start all sources of a big chord can take longer than that.
for (const [name, cost] of [['', 0], [' and takes 10 ms to start', 0.01]])
  test('a short key lasts as long as it was down when its sound comes late' + name, async t => {
    const { channel, live, ctx, sources, due, asked, sound } = droneDesk(t)
    const { createBufferSource } = ctx
    t.mock.method(ctx, 'createBufferSource', () => {
      const source = createBufferSource()
      const { start } = source
      source.start = (...when) => {
        start.apply(source, when)
        ctx.currentTime += cost
      }
      return source
    })
    // The time of the page in milliseconds. The clock of the audio device is its own.
    let time = 1000
    t.mock.method(performance, 'now', () => time)
    const release = live.press(channel, 48, 100)
    await asked(1)
    time += 200
    release()
    // The worker answers 300 ms after the press.
    time += 100
    ctx.currentTime += 0.3
    due.shift().reply()
    await sound(1)
    await asked(1)
    const [held] = due[0].held
    assert.ok(Math.abs(held - 0.2) < 1e-6, 'the ring is made for ' + held + ' s')
    due.shift().reply()
    await sound(2)
    const [down, ring] = sources
    assert.ok(Math.abs(ring.at - down.at - 0.2) < 1e-6, 'it rings after ' + (ring.at - down.at) + ' s')
    assert.ok(Math.abs(ring.offset - 0.2) < 1e-6, 'and goes on from ' + ring.offset)
  })

/** A chord of two ports: Abyssal Engine in a worker, and a quick instrument on the page. The
 * page waits 40 ms for the worker. `hurry` lets that time pass, as the clock of a test machine
 * is no measure for it. */
function mixedChord(t) {
  const desk = droneDesk(t)
  const { project, channel, live } = desk
  const { setTimeout } = globalThis
  let hurry
  t.mock.method(globalThis, 'setTimeout', (run, ms, ...rest) => {
    if (ms !== 40) return setTimeout(run, ms, ...rest)
    hurry = run
  })
  const other = project.addMidiTrack()
  addDevice(project, other, 'chain:glassfin')
  live.press(channel, 48, 100, 1)
  live.press(other, 60, 100, 2)
  const [{ left }] = renderLive(project, other, 60, 100, 2)
  return { ...desk, other, left, hurry: () => hurry() }
}

test('a key on the page starts with the worker key that was pressed with it', async t => {
  const { ctx, sources, due, asked, sound } = mixedChord(t)
  await asked(1)
  assert.equal(sources.length, 0, 'the page has its sound, and waits')
  ctx.currentTime += 0.02
  due.shift().reply()
  await sound(2)
  assert.equal(sources.length, 2)
  assert.equal(sources[0].at, sources[1].at)
  assert.ok(sources[0].at >= ctx.currentTime)
})

test('a key on the page waits only a moment for a worker that is slow', async t => {
  const { left, hurry, sources, due, asked, sound } = mixedChord(t)
  await asked(1)
  hurry()
  await sound(1)
  assert.equal(sources.length, 1)
  assert.deepEqual(sources[0].buffer.getChannelData(0), left)
  due.shift().reply()
  await sound(2)
  assert.equal(sources.length, 2, 'the other one comes in when it is there')
})

test('a later key does not overtake one that waits for its chord', async t => {
  const { other, left, live, sources, asked, sound } = mixedChord(t)
  await asked(1)
  live.press(other, 64, 100, 2)
  await sound(2)
  assert.equal(sources.length, 2)
  assert.deepEqual(sources[0].buffer.getChannelData(0), left, 'the first key is the first to sound')
  assert.ok(sources[0].at <= sources[1].at)
})

test('a ring that takes long to build still fades over in time', async t => {
  const { channel, live, ctx, sources, due, asked, sound } = droneDesk(t)
  const booked = []
  const { createBuffer, createGain } = ctx
  t.mock.method(ctx, 'createGain', () => {
    const node = createGain()
    node.gain.setValueAtTime = (_, at) => booked.push({ at, now: ctx.currentTime })
    return node
  })
  const release = live.press(channel, 48, 100)
  await asked(1)
  due.shift().reply()
  await sound(1)
  ctx.currentTime += 1
  release()
  await asked(1)
  booked.length = 0
  // To copy the samples takes 30 ms, six times as long as a key is booked ahead.
  t.mock.method(ctx, 'createBuffer', (...size) => {
    ctx.currentTime += 0.03
    return createBuffer(...size)
  })
  due.shift().reply()
  await sound(2)
  const [down, ring] = sources
  assert.ok(booked.length >= 2, 'one sound fades out and the other one in')
  for (const { at, now } of booked) {
    assert.equal(at, ring.at, 'both fades begin with the ring')
    assert.ok(at > now, 'and not in the past')
  }
  assert.ok(Math.abs(ring.offset - (ring.at - down.at)) < 1e-9, 'it goes on from the same place')
})
