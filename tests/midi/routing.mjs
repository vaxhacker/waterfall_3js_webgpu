import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getEventListeners } from 'node:events'
import { StepSequence, MusicProject, gateEnvelope, MidiGates } from './workstation.mjs'

test('unison gates retain equal peaks, fall back to the quieter voice and retrigger without a gap', () => {
  const score = new StepSequence()
  score.setChannel(16, { volume: 79, expression: 31 })
  for (const [track, velocity, gate] of [[1, 111, 25], [2, 111, 75], [3, 45, 100]]) {
    score.setTrack(track, { channel: 16 })
    score.setStep(track, 1, { note: 60, velocity, gate })
  }
  score.setStep(3, 2, { note: 60, velocity: 62, gate: 50 })
  score.setStep(4, 1, { note: 60, velocity: 127, gate: 100 }) // Another channel.
  const level = velocity => (velocity * 79 * 31) / 127 ** 3
  assert.deepEqual(gateEnvelope(16, score.messages()), [
    { seconds: 0, level: level(111) },
    { seconds: 0.09375, level: level(45) },
    { seconds: 0.125, level: level(62) },
    { seconds: 0.1875, level: 0 },
  ])
})

// Web Audio replaces assignments at the same time, even if scheduled out of order.
function parameter() {
  const events = new Map()
  return {
    setValueAtTime(value, time) { events.set(time, value) },
    cancelScheduledValues(time) {
      for (const t of events.keys()) if (t >= time) events.delete(t)
    },
    from(time) { return [...events].filter(([t]) => t >= time).sort(([a], [b]) => a - b) },
  }
}

function setup() {
  const sequence = new StepSequence()
  sequence.clock(120, 2) // A quarter-second loop.
  sequence.setChannel(1, { volume: 127 })
  sequence.setStep(1, 1, { velocity: 127, gate: 50 })
  sequence.setStep(2, 2, { velocity: 127, gate: 100 })
  const routes = new Map([['Choir', 1], ['Bells', 2]])
  const project = Object.assign(new EventTarget(), {
    sequence, gateRouting: () => new Map(routes),
    // Each instrument plays into its own strip here, and into none once it has no channel.
    destination: channel => [...routes].find(([, n]) => n === channel)?.[0],
    instruments: { connect: (strip, destination) => {
      if (destination) assert.equal(destination.gain, strip.gain)
      return strip.gain
    } },
  })
  const gains = { Choir: parameter(), Bells: parameter() }
  const mixer = { input: id => ({ gain: gains[id] }) }
  return { project, sequence, mixer, routes, ...gains }
}

test('a seek and a delayed refill restore the active gate and clamp the last lap to the stop time', () => {
  const { project, mixer, Choir, Bells } = setup()
  const clock = { currentTime: 2 }
  const gates = new MidiGates(project, mixer, clock, 2, 2.03125, 3.03)
  assert.deepEqual(Choir.from(2).slice(0, 4), [[2, 0], [2.03125, 1], [2.0625, 0], [2.25, 1]])
  clock.currentTime = 2.9 // The clock advanced beyond the entire first lookahead.
  gates.schedule()
  assert.deepEqual(Choir.from(2.9), [[2.9, 0], [3, 1], [3.03, 0]])
  assert.deepEqual(Bells.from(2.9), [[2.9, 100 / 127], [3, 0], [3.03, 0]])
  gates.close()
})

test('a live hold and a route change cancel stale attacks, and close resets gain and disconnects the source', () => {
  const { project, mixer, sequence, routes, Choir, Bells } = setup()
  const clock = { currentTime: 0 }
  const gates = new MidiGates(project, mixer, clock, 0, 0, 0.5)
  clock.currentTime = 0.04
  sequence.hold([{ channel: 1, field: 'expression', value: 32 }])
  gates.schedule()
  assert.deepEqual(Choir.from(0.04), [
    [0.04, 32 / 127], [0.0625, 0], [0.25, 32 / 127], [0.3125, 0], [0.5, 0],
  ])
  clock.currentTime = 0.15
  routes.delete('Choir')
  project.dispatchEvent(new Event('gate-change'))
  gates.schedule()
  assert.deepEqual(Choir.from(0.15), [[0.15, 1]])
  assert.deepEqual(Bells.from(0.15), [[0.15, 100 / 127], [0.25, 0], [0.375, 100 / 127], [0.5, 0]])
  clock.currentTime = 0.2
  gates.close()
  assert.deepEqual(Choir.from(0.2), [])
  assert.deepEqual(Bells.from(0.2), [[0.2, 1]])
  assert.equal(getEventListeners(project, 'gate-change').length, 0)
  assert.equal(getEventListeners(sequence, 'change').length, 0)
})

function desk(t) {
  const project = new MusicProject()
  t.after(() => project.close())
  return project
}

test('live and offline strip frames apply MIDI gain exactly once and retain pan under clock scheduling', t => {
  const project = desk(t)
  const { sequence } = project
  project.tune({ audioRoar: 80, audioSpray: 25, audioDrops: 10, audioMixFallsPan: -60, audioPad: 41 })
  project.receive('Falls', 16)
  sequence.clock(120, 2)
  sequence.setTrack(3, { channel: 16 })
  sequence.setChannel(16, { volume: 80, expression: 64, pan: 32 })
  sequence.setStep(3, 1, { velocity: 96, gate: 50 })
  sequence.setEffects(3, { offsetMs: 25 })
  const gain = (96 * 80 * 64) / 127 ** 3
  // After the 25 ms shift a half-step spans frames [1200, 4200), repeating every 12000.
  const points = [[1199, 0], [1200, gain], [4199, gain], [4200, 0], [13200, gain]]
  for (const offline of [false, true]) {
    for (const [sample, level] of points) {
      for (const scheduled of [false, true]) {
        const frame = project.frame(sample / 48000, offline, scheduled)
        // The Web Audio clock owns gain when scheduled. Scaling the source here would gate twice.
        assert.deepEqual(
          [frame.audioRoar, frame.audioSpray, frame.audioDrops],
          [80, 25, 10].map(value => value * (scheduled ? 1 : level)),
          JSON.stringify({ sample, offline, scheduled }),
        )
        // A scheduled gate pans its own source before the shared strip.
        assert.equal(frame.audioMixFallsPan, scheduled ? -60 : -100)
        assert.equal(frame.audioPad, 41)
        assert.equal(frame.audioWf33, 0)
      }
    }
  }
})

test('MIDI solo, mute and reassignments affect only the strips listening to each part', t => {
  const project = desk(t)
  const { sequence } = project
  project.tune({ audioPad: 70, audioChoir: 42 })
  for (const channel of [2, 4]) {
    sequence.setChannel(channel, { volume: 127 })
    sequence.setStep(channel, 1, { velocity: 127 })
  }
  project.receive('Drone', 2)
  project.receive('Choir', 4)
  const levels = () => {
    const frame = project.frame(0)
    return [frame.audioPad, frame.audioChoir]
  }
  assert.deepEqual(levels(), [70, 42])
  sequence.setChannel(4, { solo: true })
  assert.deepEqual(levels(), [0, 42])
  project.receive('Drone', 4)
  assert.deepEqual(levels(), [70, 42])
  sequence.setTrack(4, { mute: true })
  assert.deepEqual(levels(), [0, 0])
  sequence.setTrack(4, { mute: false })
  sequence.setChannel(4, { mute: true })
  project.receive('Choir', 0)
  assert.deepEqual(levels(), [0, 42])
  assert.throws(() => project.receive('Drone', 17), RangeError)
  assert.throws(() => project.receive('Wf33', -1), RangeError)
  assert.throws(() => project.receive('Wf33', 17), RangeError)
  project.receive('Wf33', 4)
  project.receive('Wf33', 0)
  assert.equal(project.receiver.channel, 0)
  assert.deepEqual(project.gateRouting(), new Map([['Drone', 4]]))
})

test('held MIDI controls can override the strip and WF-33 together without overwriting their patches', t => {
  const project = desk(t)
  const { sequence } = project
  project.tune({ audioWf33Sound: 2, audioPad: 70, audioMixDronePan: 35 })
  project.receive('Wf33', 7)
  project.receive('Drone', 7)
  sequence.setChannel(7, { program: 127, volume: 127 })
  sequence.setStep(7, 1, { velocity: 127 })
  sequence.hold([
    { channel: 7, field: 'program', value: 1 },
    { channel: 7, field: 'expression', value: 0 },
    { channel: 7, field: 'pan', value: 127 },
  ])
  const snapshot = () => {
    const frame = project.frame(0)
    return [frame.audioWf33Sound, frame.audioPad, frame.audioMixDronePan]
  }
  assert.deepEqual(snapshot(), [1, 0, 100])
  project.tune({ audioPad: 55 })
  sequence.hold([])
  assert.deepEqual(snapshot(), [2, 55, 35])
  assert.equal(sequence.channel(7).program, 127)
})

test('the scheduled MIDI pan belongs to the source and leaves shared strip pan alone', t => {
  const project = desk(t)
  project.receive('Falls', 16)
  project.sequence.setChannel(16, { pan: 32 })
  project.routeAudio(16, 'Falls')
  const pans = []
  const context = {
    currentTime: 0,
    createGain: () => ({ gain: parameter(), connect: node => node, disconnect() {} }),
    createStereoPanner: () => {
      const node = {pan: {value: 0}, connect: strip => strip, disconnect() {}}
      pans.push(node)
      return node
    },
  }
  const falls = { context }
  project.instruments.patch({Falls: falls})
  const gates = new MidiGates(project, {input: id => id === 'Falls' ? falls : undefined}, context, 0)
  assert.equal(pans.length, 1)
  assert.equal(pans[0].pan.value, -0.5)
  project.sequence.setChannel(16, { pan: 127 })
  gates.schedule()
  assert.equal(pans.length, 1)
  assert.equal(pans[0].pan.value, 1)
  gates.close()
})

// Carry a constant voice through the nodes by the Web Audio channel rules.
// Each gain holds its last scheduled value. An untouched gain starts at unity.
function levels() {
  const node = (channels, shape = ears => ears) => {
    const inputs = new Set()
    const self = {
      channelCount: 2,
      channelCountMode: 'max',
      gain: parameter(),
      connect(to) { to.inputs.add(self); return to },
      disconnect() { for (const to of all) to.inputs.delete(self) },
      inputs,
      read(time) {
        if (channels) return channels
        const signals = [...inputs].map(input => input.read(time))
        const width = self.channelCountMode === 'explicit' ? self.channelCount : Math.max(1, ...signals.map(s => s.length))
        const ears = Array.from({ length: width }, (_, ear) =>
          signals.reduce((sum, s) => sum + (s.length === 1 ? s[0] : s[ear]), 0))
        const gain = self.gain.from(0).findLast(([at]) => at <= time)?.[1] ?? 1
        return shape(ears).map(level => level * gain)
      },
    }
    all.push(self)
    return self
  }
  const all = []
  const context = {
    currentTime: 0,
    createGain: () => Object.assign(node(), { context }),
    createStereoPanner() {
      const pan = { value: 0 }
      return Object.assign(node(undefined, ears => {
        const { value } = pan
        const angle = (ears.length === 1 ? (value + 1) / 2 : value <= 0 ? value + 1 : value) * Math.PI / 2
        const near = Math.cos(angle)
        const far = Math.sin(angle)
        const [left, right] = ears
        if (ears.length === 1) return [left * near, left * far]
        return value <= 0 ? [left + right * near, right * far] : [left * near, right + left * far]
      }), { pan })
    },
  }
  return { context, voice: (...channels) => node(channels) }
}

test('a mono instrument on a MIDI channel fills both ears', t => {
  const project = desk(t)
  project.receive('Didgeridoo', 2)
  project.routeAudio(2, 'Falls')
  project.sequence.clock(120, 16)
  project.sequence.setChannel(2, { volume: 127 })
  project.sequence.setStep(2, 2, { note: 60, velocity: 127, gate: 100 })
  const { context, voice } = levels()
  // Audio strips take stereo, so a mono voice fills both ears.
  const strip = () => Object.assign(context.createGain(), { channelCountMode: 'explicit' })
  const strips = { Falls: strip(), Didgeridoo: strip() }
  const taps = project.instruments.patch(strips)
  const mono = voice(1)
  mono.connect(taps.Didgeridoo)
  const gates = new MidiGates(project, { input: id => strips[id] }, context, 0)
  const heard = pan => {
    project.sequence.setChannel(2, { pan })
    // The second sixteenth at 120 BPM runs from 125 to 250 ms.
    gates.schedule()
    assert.deepEqual(strips.Falls.read(.1), [0, 0], 'before the gate')
    assert.deepEqual(strips.Falls.read(.26), [0, 0], 'after release')
    return strips.Falls.read(.18).map(level => Number(level.toFixed(9)))
  }
  assert.deepEqual([64, 0, 127].map(heard), [[1, 1], [2, 0], [0, 2]])
  assert.deepEqual(strips.Didgeridoo.read(), [0, 0])
  // A pan moves the far ear of a stereo voice into the near one.
  mono.disconnect()
  voice(1, .5).connect(taps.Didgeridoo)
  assert.deepEqual([64, 0, 127].map(heard), [[1, .5], [1.5, 0], [0, 1.5]])
  gates.close()
})

test('Studio notes refill once, follow edits and mute, and stay separate from continuous sound and legacy gates', t => {
  const project = desk(t)
  const { sequence } = project
  sequence.clock(120, 16)
  sequence.setChannel(1, { volume: 127 })
  sequence.setStep(1, 2, { note: 45, velocity: 90, gate: 50 })
  sequence.setStep(1, 8, { note: 57, velocity: 120, gate: 100 })
  project.receive('PanFord', 1, 'notes')
  project.receive('Bells', 1, 'free')
  project.receive('Choir', 1)
  project.routeAudio(1, 'Falls')
  const { context, voice } = levels()
  const strips = Object.fromEntries(['PanFord', 'Bells', 'Choir', 'Falls'].map(id => [id, context.createGain()]))
  const taps = project.instruments.patch(strips)
  for (const id of ['PanFord', 'Bells', 'Choir']) voice(1).connect(taps[id])
  const hits = [], cancelled = []
  const gates = new MidiGates(project, { input: id => strips[id] }, context, 0)
  t.after(() => gates.close())
  assert.equal(taps.voiceInput.mode('PanFord'), 'notes')
  taps.voiceInput.bind('PanFord', { perform: (...hit) => hits.push(hit), cancelNotes: at => cancelled.push(at) })
  gates.schedule()
  gates.schedule()
  assert.deepEqual(hits, [[45, 90 / 127, .125, .0625]])
  assert.equal(taps.PanFord.read(.2)[0], 1, 'natural release continues')
  assert.equal(taps.Bells.read(.2)[0], 1)
  assert.equal(taps.Choir.read(.2)[0], 0)
  context.currentTime = .5
  gates.schedule()
  assert.deepEqual(hits[1], [57, 120 / 127, .875, .125])
  context.currentTime = .6
  sequence.setChannel(1, { mute: true })
  gates.schedule()
  assert.deepEqual(cancelled, [.6])
  assert.equal(hits.length, 2)
  assert.equal(taps.Bells.read(.7)[0], 0)
  assert.equal(taps.PanFord.read(.7)[0], 0)
  project.setStudioMode('PanFord', 'free')
  sequence.setChannel(1, { mute: false })
  gates.schedule()
  assert.equal(hits.length, 2)
  assert.equal(taps.PanFord.read(.7)[0], 1)
})
