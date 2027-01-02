// Edits that change the length of the cycle, and recalls inside a longer cycle,
// while the song plays. The sound must go on, and it must agree with the MIDI.
import assert from 'node:assert/strict'
import { sameBuffer } from './transport/pcm.mjs'
import { test } from 'node:test'
import { bundle, desk as open, rate, Sound } from './transport/sound-desk.mjs'

const api = await bundle(`
  export { LoopClock, songTime } from '@waterfallmusic/sdk/loop-clock'
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { deviceBank } from '@waterfallmusic/sdk/devices/bank'
  export { channelRenderer, channelJobs, acceptChannel } from '@waterfallmusic/sdk/devices/audio'
  export { modulate } from '@waterfallsim/studio/scene/modulation'
  export { MusicTransport, renderParts, renderSong } from '@waterfallmusic/sdk/transport'
  export { MusicDocuments } from '@waterfallmusic/sdk/documents'
  export { MusicHistory } from '@waterfallmusic/sdk/history'
  export { addDevice } from '@waterfallmusic/sdk/track-devices'
  export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
`)
const desk = t => open(t, api)
const near = (a, b, tolerance, label) =>
  assert.ok(Math.abs(a - b) <= tolerance, `${label ?? ''} ${a} differs from ${b}`)
function agree(heard, due, label) {
  assert.deepEqual(
    heard.map(([, level]) => Math.round(level)),
    due.map(([, level]) => level),
    label,
  )
  for (const [i, [at]] of heard.entries()) near(at, due[i][0], 2.5 / rate, label)
}
const settle = async () => { for (let i = 0; i < 20; i++) await null }
const inOrder = list => list.toSorted((a, b) => a[0] - b[0])

for (const rateKey of [undefined, 'rateA', 'rateB']) {
  test('a long LFO route keeps its phase through 30 seconds: ' + (rateKey ?? 'pan only'), t => {
    const song = new api.MusicProject()
    t.after(() => song.close())
    song.sequence.clock(120, 16)
    song.sequence.setBars(16)
    // A strip without a track would ignore the LFO, and then nothing moves.
    song.addAudioTrack()
    const pan = 'audioMixFallsPan', pans = new Set()
    const index = rateKey === 'rateB' ? 1 : 0
    song.connect(pan, 1 << index, true)
    if (rateKey) song.connect(rateKey, 1, true)
    let live
    song.audio.updateScene = (_paused, frame) => { live = frame }
    // A single control owner is Studio's reference for continuous playback.
    const reference = song.performance
    const tick = 1 / 120
    for (const at of [29.95, 30, 30 + tick, 31]) {
      const expected = api.modulate(reference, at)
      song.update(at, tick)
      const offline = song.frame(at, true, true)
      for (const frame of [live, offline]) {
        assert.equal(frame[pan], expected[pan])
        pans.add(frame[pan])
        near(frame.lfoClock.cycles[index], expected.lfoClock.cycles[index], 1e-8)
      }
      // Reading another part of the score must not rewind either clock.
      song.frame(0)
    }
    assert.ok(pans.size > 1, 'the LFO moves the pan')
    // A bounce can rewind without resetting a playing desk.
    song.frame(0, true, true)
    song.update(31 + tick, tick)
    const current = api.modulate(reference, 31 + tick)
    near(live.lfoClock.cycles[index], current.lfoClock.cycles[index], 1e-8)
    if (rateKey) {
      let at = 31 + tick
      for (const edit of [
        () => song.sequence.setStep(1, 2, { note: 50, velocity: 80 }),
        () => song.tune({ audioLevel: 20 }),
        () => song.hold({ audioWf33X: 27 }),
        () => song.hold({}),
      ]) {
        edit()
        at += tick
        song.update(at, tick)
        near(live.lfoClock.cycles[index], api.modulate(reference, at).lfoClock.cycles[index], 1e-8)
      }
      song.tune({ [rateKey]: 0.5 })
      near(song.settings.lfoClock.cycles[index], live.lfoClock.cycles[index], 1e-8)
    }
    for (const at of [0, .25, .5]) {
      song.update(at, tick)
      assert.equal(live[pan], api.modulate(song.performance, at)[pan])
    }
    song.receiver.setScene({ ...reference, rateA: .73 })
    song.update(1, tick)
    near(live.lfoClock.cycles[index], api.modulate(song.performance, 1).lfoClock.cycles[index], 1e-8)
  })
}

test('feedback loops reuse the first completed tick after a late entry', t => {
  // At 120 BPM a loop from step 160 to 240 repeats every ten seconds.
  // Enter one step late. The first, later checkpoint cannot serve the wrap.
  for (const earlier of [false, true]) {
    const song = new api.MusicProject()
    t.after(() => song.close())
    song.sequence.clock(120, 16)
    song.sequence.setBars(16)
    song.connect('rateA', 1, true)
    song.connect('rateA', 16, true)
    let reads = 0
    Object.defineProperty(song.chain, 'value', {
      configurable: true, get() { reads++; return 0 }, set() {},
    })
    const read = seconds => {
      reads = 0
      const phase = song.playbackFrame(seconds).lfoClock.cycles[0]
      return { phase, reads }
    }
    if (earlier) read(.01)
    read(20.125)
    read(29.99)
    const first = read(20.0125)
    const reference = new api.MusicProject()
    t.after(() => reference.close())
    reference.sequence.clock(120, 16)
    reference.sequence.setBars(16)
    reference.connect('rateA', 1, true)
    reference.connect('rateA', 16, true)
    near(first.phase, reference.playbackFrame(20.0125).lfoClock.cycles[0], 1e-8)
    read(29.99)
    const next = read(20.0125)
    t.diagnostic('feedback detector reads on first and second wrap ' + [first.reads, next.reads])
    assert.ok(first.reads > 0 && first.reads < 40, 'the cue retained the earlier loop boundary')
    assert.ok(next.reads > 0 && next.reads < 40, 'another lap needs at most a quarter second of history')
    near(next.phase, first.phase, 1e-8)
    // A slightly earlier landing must not reuse a future tick.
    read(29.99)
    const sooner = read(20.001)
    read(29.99)
    const again = read(20.001)
    assert.ok(sooner.reads > 0 && sooner.reads < 40, 'an earlier landing remains inside the saved slot')
    assert.ok(again.reads > 0 && again.reads < 40)
    near(again.phase, sooner.phase, 1e-7)
  }
})

test('Ping-Pong returns to the same feedback phase on either side of 30 seconds', t => {
  const song = new api.MusicProject()
  t.after(() => song.close())
  song.sequence.clock(120, 16)
  song.sequence.setBars(16)
  song.addAudioTrack()
  const pan = 'audioMixFallsPan'
  song.connect(pan, 1, true)
  song.connect('rateA', 1, true)
  const steps = song.sequence.bars * song.sequence.length
  const clock = { origin: 0, loop: new api.LoopClock(undefined, steps, 0, true) }
  let live
  song.audio.updateScene = (_paused, frame) => { live = frame }
  const tick = elapsed => {
    const time = api.songTime(clock, song.sequence, elapsed)
    song.update(time, 1 / 120)
    return { time, pan: live[pan], phase: live.lfoClock.cycles[0] }
  }
  // A sixteenth lasts 125 ms. Include fractions of a control tick, both when
  // taking a checkpoint and when crossing it on the way back.
  const outward = new Map()
  for (let step = steps - 20; step < steps; step++) {
    for (const part of [.013, .05]) {
      const frame = tick(step / 8 + part)
      outward.set(frame.time.toFixed(6), frame)
    }
  }
  assert.ok(new Set([...outward.values()].map(frame => frame.pan)).size > 1, 'the LFO moves the pan')
  song.frame(0, true, true)
  song.frame(0)
  for (let step = steps; step < steps + 19; step++) {
    for (const part of [.013, .05]) {
      const frame = tick(step / 8 + part)
      const before = outward.get(frame.time.toFixed(6))
      assert.ok(before, 'matching step at ' + frame.time)
      assert.equal(frame.pan, before.pan, 'return pan at ' + frame.time)
      near(frame.phase, before.phase, 1e-8, 'return phase at ' + frame.time)
    }
  }
  // A new rate invalidates earlier passes, including checkpoints ahead of
  // the cursor. Compare with a fresh owner anchored at the edit itself.
  song.tune({ rateA: .73 })
  const edited = song.performance
  for (const at of [30.53, 31.55, 30.53]) {
    const frame = tick(at)
    const expected = api.modulate(edited, at)
    assert.equal(frame.pan, expected[pan])
    near(frame.phase, expected.lfoClock.cycles[0], 1e-8)
  }
})

test('feedback playback keeps published frames and held controls separate across edits', t => {
  const song = new api.MusicProject()
  t.after(() => song.close())
  song.audio.enabled = true
  song.connect('rateA', 1, true)
  song.tune({ audioWf33X: 13 })
  const first = song.playbackFrame(0), panel = song.live
  first.audioWf33X = 63
  panel.audioWf33X = 64
  assert.equal(song.playbackFrame(.01).audioWf33X, 13)
  assert.equal(song.live.audioWf33X, 13)
  assert.equal(first.audioWf33X, 63)
  assert.equal(panel.audioWf33X, 64)
  song.hold({ audioWf33X: 90 })
  assert.equal(song.playbackFrame(.02).audioWf33X, 90)
  song.hold({})
  song.tune({ audioWf33X: 15 })
  assert.equal(song.playbackFrame(.03).audioWf33X, 15)
  const inputs = []
  song.chain.held = input => { inputs.push(input) }
  song.playbackFrame(.04)
  song.playbackFrame(.05)
  assert.equal(inputs.length, 2)
  assert.notEqual(inputs[0], inputs[1])
  assert.notEqual(inputs[0], song.settings)
  assert.equal(inputs[0].audioWf33X, 15)
})

test('scheduled changes agree with full frames and never leak through a retained panel or audio tick', t => {
  const song = new api.MusicProject(), reference = new api.MusicProject()
  for (const desk of [song, reference]) {
    t.after(() => desk.close())
    desk.audio.enabled = true
    desk.addMidiTrack()
    // The LFO below turns the pan of this track. A strip without one ignores it.
    desk.addAudioTrack()
    desk.connect('audioMixFallsPan', 1, true)
    desk.tune({ audioWf33X: 13 })
  }
  let heard
  song.audio.updateScene = (_paused, frame) => { heard = frame }
  reference.audio.updateScene = () => {}
  let at = 0
  for (const edit of [
    () => {},
    p => p.connect('rateA', 1, true),
    p => p.hold({ audioWf33X: 90 }),
    p => p.hold({}),
    p => {
      const pattern = p.sequence.pattern(1)
      pattern.on = true
      p.sequence.setPattern(1, pattern)
      p.bypassedApps = ['lfo']
    },
  ]) {
    for (const desk of [song, reference]) edit(desk)
    for (let i = 0; i < 2; i++) {
      at += .02
      song.update(at, .02)
      reference.update(at, .02) // Tune both desks at the same transport time.
      const expected = reference.playbackFrame(at)
      assert.ok(Object.keys(heard).length < Object.keys(expected).length / 2)
      for (const key of Object.keys(expected)) assert.deepEqual(heard[key], expected[key], key + ' at ' + at)
      for (const key of ['audioRoot', 'audioMixFallsPan', 'audioWf33X', 'routes', 'octopus'])
        assert.deepEqual(song.readLive(key), reference.live[key], key + ' between paints')
      if (!i) continue // Several audio ticks can pass before the next draw.
      const panel = song.live
      assert.ok(panel === song.live)
      assert.deepEqual({ ...panel }, { ...reference.live })
      const original = heard.audioWf33X
      panel.audioWf33X = 64
      assert.equal(heard.audioWf33X, original)
      heard.audioWf33X = 63
      assert.equal(panel.audioWf33X, 64)
    }
  }
  song.update(at + .02, .02)
  const retained = heard
  const oldClock = structuredClone(heard.lfoClock)
  song.tune({ audioWf33X: 17 })
  assert.equal(song.live.audioWf33X, 13, 'the pending frame belongs to the earlier edit')
  song.update(at + .04, .02)
  assert.deepEqual(retained.lfoClock, oldClock)
  assert.equal(retained.audioWf33X, 13)
  assert.equal(song.live.audioWf33X, 17)
  assert.equal(structuredClone(song.playbackFrame(at + .06)).audioWf33X, 17)
})

test('tuning and single dial reads leave the full live panel snapshot deferred', t => {
  const song = new api.MusicProject()
  t.after(() => song.close())
  // A strip without a track would ignore the LFO, and then nothing moves.
  song.addAudioTrack()
  song.connect('audioMixFallsPan', 1, true)
  song.audio.enabled = true
  let heard
  song.audio.updateScene = (_paused, frame) => { heard = frame }
  for (let i = 0; i < 12; i++) {
    song.update(.02 * i, .02)
    assert.ok(song.pendingLive)
    for (const key of ['audioRoot', 'audioMixFallsPan', 'audioWf33X'])
      assert.equal(song.readLive(key), heard[key])
    assert.ok(song.pendingLive, 'a tuning read must not copy all settings')
  }
  const panel = song.live
  assert.equal(song.pendingLive, undefined)
  assert.ok(Object.hasOwn(panel, 'audioRoot'))
  const original = heard.audioRoot
  panel.audioRoot = original / 2
  assert.equal(song.readLive('audioRoot'), original / 2)
  assert.equal(heard.audioRoot, original)
  song.audio.enabled = false
  assert.equal(song.readLive('audioRoot'), song.settings.audioRoot)
})

test('steady playback reuses only the private patch and still ticks through edits and modulation', t => {
  const song = new api.MusicProject()
  t.after(() => song.close())
  song.addMidiTrack()
  song.sequence.setStep(1, 1, { note: 48, velocity: 100 })
  let last
  song.audio.updateScene = (_paused, design, seconds, _area, _mix, _waiting, origin) => {
    last = { design, seconds, origin }
  }
  const tick = seconds => {
    song.update(seconds, .02, 8)
    assert.equal(last.seconds, seconds)
    assert.equal(last.origin, 8)
    return last.design
  }
  const first = tick(0)
  assert.ok(first === tick(.02))
  assert.deepEqual(song.performance, song.settings)
  const read = song.frame(.02, false, true)
  assert.ok(read !== first)
  read.audioWf33X = first.audioWf33X + 1
  assert.equal(tick(.04).audioWf33X, first.audioWf33X)
  song.tune({ audioWf33X: 13 })
  assert.equal(tick(.06).audioWf33X, 13)
  song.hold({ audioWf33X: 90 })
  assert.equal(tick(.08).audioWf33X, 90)
  song.hold({})
  assert.equal(tick(.1).audioWf33X, 13)
  song.connect('audioWf33X', 1, true)
  assert.ok(tick(.12) !== tick(.14), 'sample the LFO every tick')
  song.connect('audioWf33X', 1, false)
  const pattern = song.sequence.pattern(1)
  pattern.on = true
  song.sequence.setPattern(1, pattern)
  assert.ok(song.sequence.hasAutomation)
  assert.ok(tick(.16) !== tick(.18), 'sample PX every tick')
})

test('scheduled playback keeps the steady scene across MIDI faders and retires it for note or Studio edits', t => {
  const song = new api.MusicProject()
  t.after(() => song.close())
  const n = song.addMidiTrack()
  const frames = []
  song.audio.updateScene = (_, frame, seconds) => frames.push({ frame, seconds })
  const tick = () => {
    const seconds = frames.length / 50
    song.update(seconds, .02, 8)
    assert.equal(frames.at(-1).seconds, seconds)
    return frames.at(-1).frame
  }
  const s = song.sequence
  const initial = tick()
  s.setChannel(n, { pan: 73 })
  assert.ok(initial === tick())
  s.hold([{ channel: n, field: 'volume', value: 42 }])
  assert.equal(s.channel(n).volume, 42)
  assert.ok(initial === tick())
  s.hold([])
  assert.ok(initial === tick())
  s.setChannel(n, { expression: 17 })
  const notes = tick()
  assert.ok(initial !== notes)
  song.tune({ audioWf33X: 13 })
  assert.ok(notes !== tick())
  song.hold({ audioWf33X: 92 })
  assert.equal(tick().audioWf33X, 92)
  song.hold({})
  assert.equal(tick().audioWf33X, 13)
  assert.ok(song.playbackFrame(.2, true) !== frames.at(-1).frame)
})

test('playback patch keeps offline and isolated PX reads out of live controls', t => {
  const song = new api.MusicProject()
  t.after(() => song.close())
  song.addMidiTrack()
  const key = `audioMix${song.addAudioTrack()}Pan`
  song.sequence.clock(120, 16)
  song.audio.enabled = true
  const pattern = song.sequence.pattern(1)
  pattern.on = true
  pattern.sync = false
  Object.assign(pattern.lanes[0], { key, low: -50, high: 50, glide: 0 })
  pattern.lanes[0].values.splice(0, 2, 0, 100)
  song.sequence.setPattern(1, pattern)
  song.update(0, 0)
  assert.equal(song.live[key], -50)
  assert.equal(song.frame(.125, true, true)[key], 50)
  assert.equal(song.live[key], -50)
  assert.equal(song.frame(.125)[key], 50)
  assert.equal(song.live[key], -50)
  song.update(.125, .125)
  assert.equal(song.live[key], 50)
  song.sequence.setPattern(1, { ...pattern, on: false })
  song.tune({ octopus: { source: 'octopusInput', targets: [{ key, low: -50, high: 50, at: 50, home: 0, curve: 1 }] } })
  // An unrouted Octopus arm can move under a held controller without any song edit.
  let amount = 9
  song.chain.held = () => new Map([[key, { valueIn: () => amount }]])
  song.update(.15, .025)
  assert.equal(song.live[key], 9)
  amount = 38
  song.update(.175, .025)
  assert.equal(song.live[key], 38)
})

test('playback patch follows undo and changing songs on the same desk', t => {
  const song = new api.MusicProject()
  const transport = new api.MusicTransport(song)
  const documents = new api.MusicDocuments(song, transport)
  const history = new api.MusicHistory(documents)
  t.after(() => {
    history.close()
    transport.close()
    song.close()
  })
  let heard
  song.audio.updateScene = (_paused, design) => { heard = design.audioWf33X }
  const check = expected => {
    song.update(.2, .02)
    assert.equal(heard, expected)
    song.update(.22, .02)
    assert.equal(heard, expected)
  }
  song.tune({ audioWf33X: -33 })
  history.look()
  const earlier = documents.save()
  check(-33)
  song.tune({ audioWf33X: 21 })
  history.look()
  check(21)
  assert.ok(history.undo())
  check(-33)
  assert.ok(history.redo())
  check(21)
  documents.load(earlier)
  check(-33)
  assert.ok(history.undo())
  check(21)
})

test('adding the first instrument books the outgoing rack and strip before local synthesis', async t => {
  const { song, s, ctx, transport, run } = desk(t)
  song.receive('Wf33', 0)
  song.receive('Drums', 1)
  const gate = ctx.createGain().gain
  t.mock.method(song.instruments, 'connect', () => gate)
  s.clock(120, 16)
  s.setStep(1, 9, { note: 67, velocity: 100 })
  s.setStep(2, 1, { note: 60, velocity: 90 })
  await transport.play()
  const { start } = transport
  assert.equal(transport.rendered.voices.length, 0)
  const reserve = t.mock.method(transport.rack, 'beforeRender')
  t.mock.method(api.deviceBank.get('onewave'), 'render', () => {
    assert.equal(reserve.mock.callCount(), 1)
    ctx.currentTime += 1.15
  })
  run(.08)
  s.editChain(2, { add: 'onewave' })
  run(.096)
  assert.ok(ctx.currentTime > start + 1)
  near(gate.at(start + 1 + 1 / rate) * 127, 100, 1e-6, 'first strip attack')
})

test('a steady controller hold does not rerender a modulated receiver', async t => {
  const { song, s, transport, run, ctx } = desk(t)
  song.receive('Wf33', 1)
  song.connect('audioWf33X', 1, true)
  s.setStep(1, 1, { note: 62, velocity: 90 })
  await transport.play()
  run(transport.start + .1)
  song.hold({ audioWf33X: 27 })
  run(ctx.currentTime + .1)
  const render = t.mock.method(transport, 'renderFrom')
  let changes = 0
  song.addEventListener('change', () => changes++)
  const settings = song.settings
  for (let n = 0; n < 20; n++) {
    song.hold({ audioWf33X: 27 })
    run(ctx.currentTime + .05)
  }
  assert.equal(changes, 0)
  assert.equal(render.mock.callCount(), 0)
  assert.equal(song.settings, settings)
  assert.throws(() => song.hold({ audioWf33X: NaN }))
  song.hold({ audioWf33X: 28 })
  assert.equal(changes, 1)
  song.hold({})
  assert.equal(changes, 2)
})

test('a fader sweep with a disconnected automated receiver leaves the score alone', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  song.receive('Wf33', 0)
  song.connect('audioWf33X', 1, true)
  s.editChain(2, { add: 'legowelt' })
  s.setStep(2, 1, { note: 36, velocity: 100 })
  await transport.play()
  run(transport.start + .1)
  const render = t.mock.method(transport, 'renderFrom')
  for (let i = 1; i <= 5; i++) {
    song.tune({ audioMixFallsDry: -i })
    run(ctx.currentTime + .05)
  }
  assert.equal(render.mock.callCount(), 0)
  song.receiver.tuneA(442)
  run(ctx.currentTime + .09)
  assert.equal(render.mock.callCount(), 1, 'the other instruments still follow concert pitch')
  song.receive('Wf33', 1)
  run(ctx.currentTime + .09)
  assert.equal(render.mock.callCount(), 2)
})

// A controllable copy of the actual channel renderer. Time and completion
// order are independent here so a slow job can finish after a seek or Stop.
function backgroundDesk(t, startup = true) {
  const view = desk(t)
  const workers = []
  class DelayedWorker {
    jobs = []
    render = api.channelRenderer()
    closed = false
    constructor() { workers.push(this) }
    postMessage(data) {
      if (!data.jobs) {
        assert.ok(data.padTakes.length && data.rackTakes.length)
        return
      }
      this.jobs.push(structuredClone(data))
      if (startup) {
        startup = false
        queueMicrotask(() => this.complete())
      }
    }
    complete() {
      const { id, jobs } = this.jobs.shift()
      this.onmessage({ data: { id, parts: jobs.map(this.render) } })
    }
    terminate() { this.closed = true }
  }
  const originals = ['document', 'Worker'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  t.after(() => {
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
  })
  Object.defineProperty(globalThis, 'document', { configurable: true, value: {
    getElementById: key => key === 'music-channel-worker' ? { textContent: '/* test */' } : null,
  } })
  Object.defineProperty(globalThis, 'Worker', { configurable: true, value: DelayedWorker })
  const { s, transport, ctx } = view
  s.clock(180, 8)
  s.editChain(2, { add: 'legowelt' })
  s.editChain(2, { add: 'bufferbend' })
  s.setStep(2, 1, { note: 36, velocity: 110 })
  const change = value => s.editChain(2, { configure: 'legowelt', patch: { 'p0.level': value } })
  const play = async () => {
    await transport.play()
    assert.ok(transport.playing, transport.error)
    view.run(transport.start + .1)
    assert.equal(workers.length, 1)
    return workers[0]
  }
  const voice = (ch = 2, parts = transport.rendered) => parts.voices.find(p => p.channel === ch && p.source === 'Synth')?.buffer
  const verify = (ch = 2) => {
    const fresh = voice(ch, api.renderParts(view.song, true))
    sameBuffer(voice(ch), fresh)
  }
  return { ...view, play, change, workers, voice, verify, advance: (by = .05) => view.run(ctx.currentTime + by) }
}

test('a worker drops removed instruments but retains dry audio on unchanged channels', t => {
  const { song, s } = desk(t)
  song.receive('Wf33', 0)
  s.clock(180, 8)
  s.editChain(2, { add: 'glassfin' })
  s.setStep(2, 1, { note: 60, velocity: 90 })
  const synth = t.mock.method(api.deviceBank.get('glassfin'), 'render')
  const render = api.channelRenderer()
  const request = previous => structuredClone(api.channelJobs(song, true, previous)).map(render).map(api.acceptChannel)
  const first = request([])
  const calls = synth.mock.callCount()
  assert.ok(calls > 0)
  s.editChain(3, { add: 'legowelt' })
  s.setStep(3, 1, { note: 36, velocity: 100 })
  const other = request(first)
  assert.deepEqual(other.map(p => p.channel), [3])
  s.setChannel(2, { pan: 90 })
  request(other)
  assert.equal(synth.mock.callCount(), calls, 'a pan edit still has the dry pass')
  s.editChain(2, { remove: 'glassfin' })
  s.editChain(1, { add: 'legowelt' })
  s.setStep(1, 1, { note: 48, velocity: 90 })
  s.setChannel(3, { pan: 32 })
  // This lane gets only the last job. Another worker owns the first.
  const split = api.channelJobs(song, true, other)
  assert.deepEqual(split.map(job => job.channel), [1, 3])
  render(structuredClone(split[1]))
  s.editChain(2, { add: 'glassfin' })
  request([])
  assert.ok(synth.mock.callCount() > calls, 'reinstalling starts with an empty slot')
})

test('score-only panels follow the actual worker passes and the next fader sends no dry samples', async t => {
  const { s, song, play, advance, voice, verify, transport } = backgroundDesk(t)
  song.receive('Wf33', 0)
  s.clock(179, 8)
  s.setBars(4)
  for (const remove of ['legowelt', 'bufferbend']) s.editChain(2, { remove })
  const ids = ['driftbank', 'driftbank~1', 'cirrusbay', 'frostmill', 'stillroom']
  const heard = [], shown = []
  const snapshot = (id, f, frames) => ({
    id, channel: f.channel, copy: f.copy, frames, length: f.length, bars: f.bars ?? 1,
    tempo: f.tempo, notes: f.notes, controls: f.controls, heard: f.heard ?? 1,
  })
  for (const id of ids) {
    s.editChain(2, { add: id })
    s.editChain(2, { configure: id, patch: { repeats: id === 'driftbank~1' ? 0 : 1 } })
    if (id.includes('~')) continue
    const d = api.deviceBank.get(id)
    const { render, panelClock } = d
    t.mock.method(d, 'render', (p, f) => {
      if (f.player !== song.clips.events) heard.push(snapshot(id, f, f.starts?.[1] ?? f.left.length))
      render(p, f)
    })
    t.mock.method(d, 'panelClock', (p, f, frames) => {
      assert.ok(f.player === song.clips.events)
      shown.push(snapshot(id, f, frames))
      panelClock(p, f, frames)
    })
  }
  s.setStep(2, 1, { note: 60, velocity: 87 })
  const worker = await play()
  assert.equal(shown.length, ids.length)
  assert.deepEqual(shown, heard)
  const prior = voice()
  s.setChannel(2, { pan: 92 })
  advance()
  assert.ok(worker.jobs[0].jobs.every(job => !job.dry?.length))
  worker.complete()
  assert.equal(transport.rendered.revision, s.performanceVersion)
  assert.ok(voice() !== prior)
  assert.equal(shown.length, ids.length, 'a mix-only edit leaves the panel phase alone')
  verify()
})

test('a stopped Play cannot install a late panel clock', async t => {
  const { s, song, workers, transport } = backgroundDesk(t, false)
  song.receive('Wf33', 0)
  s.editChain(2, { add: 'driftbank' })
  const show = t.mock.method(api.deviceBank.get('driftbank'), 'panelClock')
  const playing = transport.play()
  await settle()
  assert.equal(workers.length, 1)
  transport.stop()
  workers[0].complete()
  await playing
  assert.equal(show.mock.callCount(), 0)
  assert.equal(transport.playing, false)
})

test('live panel mixes use cached instruments, coalesce the fader and keep stereo inserts exact', async t => {
  const { s, song, play, advance, voice, verify, transport } = backgroundDesk(t)
  song.receive('Wf33', 0)
  s.setBars(4)
  for (const add of ['driftbank', 'onewave', 'slipgate']) s.editChain(3, { add })
  s.setStep(3, 1, { note: 60, velocity: 84 })
  s.setChannel(3, { volume: 82, pan: 17 })
  const worker = await play()
  const old = voice(3)
  const reserve = t.mock.method(transport, 'bookAhead')
  s.setChannel(3, { volume: 83 })
  advance()
  assert.equal(worker.jobs.length, 1)
  const [job] = worker.jobs[0].jobs
  assert.equal(job.channel, 3)
  assert.equal(job.dry.length, 2)
  for (let pan = 18; pan < 45; pan++) s.setChannel(3, { pan })
  worker.complete()
  assert.equal(voice(3) === old, true, 'do not preview an obsolete MIDI mix')
  assert.equal(worker.jobs.length, 1)
  worker.complete()
  assert.equal(voice(3) === old, false)
  assert.equal(transport.rendered.revision, s.performanceVersion)
  assert.equal(reserve.mock.callCount(), 0)
  verify(3)
  s.hold([{ channel: 3, field: 'volume', value: 57 }])
  advance()
  worker.complete()
  verify(3)
  s.hold([])
  advance()
  s.setStep(3, 1, { note: 67 })
  worker.complete()
  assert.equal(worker.jobs.length, 0, 'a changed score must refresh the local panel')
  assert.equal(reserve.mock.callCount(), 1)
  assert.equal(transport.rendered.revision, s.performanceVersion)
  verify(3)
})

test('returning one fader to its installed value releases the ready mix on another channel', async t => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { hardwareConcurrency: 3 } })
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'navigator', prior)
    else delete globalThis.navigator
  })
  const { s, song, play, workers, advance, voice, verify, transport } = backgroundDesk(t)
  song.receive('Wf33', 0)
  s.editChain(3, { add: 'onewave' })
  s.setStep(3, 1, { note: 54, velocity: 84 })
  const slow = await play()
  const original = voice()
  const pan = s.channel(2).pan
  s.setChannel(2, { pan: 19 })
  advance()
  s.setChannel(3, { volume: 78 })
  advance()
  assert.equal(workers.length, 2)
  s.setChannel(2, { pan })
  workers[1].complete()
  assert.equal(transport.rendered.revision, s.performanceVersion)
  assert.ok(slow.closed)
  assert.ok(voice() === original)
  verify(3)
  const installed = transport.rendered
  slow.complete()
  assert.ok(transport.playing && transport.rendered === installed)
})

async function staggeredFaders(t, warm) {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { hardwareConcurrency: 3 } })
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'navigator', prior)
    else delete globalThis.navigator
  })
  const { s, song, play, workers, advance, voice, verify, transport } = backgroundDesk(t)
  song.receive('Wf33', 0)
  s.setBars(4)
  for (const track of [3, 4]) {
    s.editChain(track, { add: 'onewave' })
    s.setStep(track, 1, { note: 54 + track, velocity: 84 })
  }
  const slow = await play()
  if (warm) {
    s.setChannel(3, { pan: 37 })
    advance()
    assert.deepEqual(slow.jobs[0].jobs.map(job => job.channel), [3])
    slow.complete()
    advance()
    assert.equal(transport.rendered.revision, s.performanceVersion)
    verify(3)
  }
  const before = transport.rendered.revision
  const original = voice(3)
  const reads = ['chain', 'score'].map(key => t.mock.method(s, key))
  const copies = () => reads.map(fn => fn.mock.calls.filter(c => c.arguments[0] === 2).length)
  s.setChannel(2, { pan: 19 })
  advance()
  assert.equal(workers.length, 1)
  assert.equal(slow.jobs.length, 1)
  const initial = copies()
  assert.ok(initial.every(n => n > 0))
  for (let volume = 60; volume <= 83; volume++) s.setChannel(3, { volume })
  assert.equal(workers.length, 1, 'the setter does not launch a worker')
  advance()
  assert.equal(workers.length, 2, 'an idle worker starts without a reply from the first')
  assert.equal(workers[1].jobs.length, 1, 'one request for the entire sweep')
  const fast = workers[1]
  assert.deepEqual(fast.jobs[0].jobs.map(job => job.channel), [3])
  s.setChannel(4, { pan: 103 })
  fast.complete()
  assert.deepEqual(fast.jobs[0].jobs.map(job => job.channel), [4])
  assert.deepEqual(copies(), initial, 'a refresh reuses the untouched channel snapshots')
  fast.complete()
  assert.equal(transport.rendered.revision, before)
  assert.equal(voice(3), original)
  assert.equal(slow.jobs.length, 1)
  const pending = copies()
  slow.complete()
  assert.equal(transport.rendered.revision, s.performanceVersion)
  assert.deepEqual(copies(), pending.map(n => n + 1), 'validate each live channel just once at handover')
  for (const channel of [2, 3, 4]) verify(channel)
}

test('another fader reaches a free worker without waiting for the slowest channel', t => staggeredFaders(t, false))
test('a warm fader can leave a busy worker and still install exact stereo', t => staggeredFaders(t, true))

test('a connected receiver retains its reserve on a worker handover', async t => {
  const { play, change, advance, transport, s, verify } = backgroundDesk(t)
  const worker = await play()
  const reserve = t.mock.method(transport, 'bookAhead')
  change(67)
  advance()
  worker.complete()
  assert.equal(transport.rendered.revision, s.performanceVersion)
  assert.equal(reserve.mock.callCount(), 1)
  verify()
})

test('fully prepared replies avoid speculative launches but a new local voice still gets cover', async t => {
  const { play, change, advance, transport, s, song, verify } = backgroundDesk(t)
  song.receive('Wf33', 0)
  // Keep the same clock when the four-bar instrument joins mid-render.
  s.setBars(4)
  const worker = await play()
  const reserve = t.mock.method(transport, 'bookAhead')
  change(67)
  advance()
  worker.complete()
  assert.equal(transport.rendered.revision, s.performanceVersion)
  assert.equal(reserve.mock.callCount(), 0)
  verify()
  change(60)
  advance()
  // This instrument needs a panel clock and has never rendered on the desk.
  s.editChain(3, { add: 'driftbank' })
  s.setStep(3, 1, { note: 60, velocity: 84 })
  worker.complete()
  assert.equal(reserve.mock.callCount(), 1)
  assert.equal(transport.rendered.revision, s.performanceVersion)
  verify()
  verify(3)
})

test('background renders coalesce turns, keep playing and settle on the latest dial position', async t => {
  const { play, change, advance, voice, verify, transport, s } = backgroundDesk(t)
  const worker = await play()
  const first = voice()
  change(70)
  advance()
  for (let level = 69; level > 50; level--) {
    change(level)
    advance(.016)
  }
  assert.equal(worker.jobs.length, 1)
  assert.equal(voice() === first, true)
  worker.complete()
  assert.equal(voice() === first, false, 'the drag can be heard before the last turn returns')
  assert.equal(worker.jobs.length, 1)
  const intermediate = voice()
  advance()
  worker.complete()
  assert.equal(voice() === intermediate, false)
  assert.equal(worker.jobs.length, 0)
  assert.equal(transport.rendered.revision, s.performanceVersion)
  verify()
})

test('a worker cannot revive a removed hit or discard a different channel that finished first', async t => {
  const { play, s, advance, voice, verify, change } = backgroundDesk(t)
  const worker = await play()
  const old = voice()
  change(66)
  advance()
  s.setStep(2, 1, { velocity: 0 })
  advance()
  worker.complete()
  assert.equal(voice() === old, true)
  assert.equal(worker.jobs.length, 1)
  s.editChain(3, { add: 'legowelt' })
  s.setStep(3, 3, { note: 39, velocity: 100 })
  advance()
  worker.complete()
  assert.deepEqual(worker.jobs[0].jobs.map(j => j.channel), [3])
  worker.complete()
  assert.equal(worker.jobs.length, 0)
  verify(2)
  verify(3)
})

test('undoing a patch while its worker is busy retains the original playing buffer', async t => {
  const { play, change, advance, voice, s, verify } = backgroundDesk(t)
  const worker = await play()
  const old = voice()
  const chain = s.chain(2)
  change(64)
  advance()
  s.setChain(2, chain)
  const allocations = []
  globalThis.AudioBuffer = class extends Sound {
    constructor(options) { super(options); allocations.push(this) }
  }
  worker.complete()
  assert.equal(voice() === old, true)
  assert.equal(worker.jobs.length, 0)
  assert.equal(allocations.length, 0, 'undo discarded the stereo pair without copying it')
  change(48)
  advance()
  worker.complete()
  assert.equal(allocations.length, 1)
  assert.equal(voice() === allocations[0], true)
  verify()
})

test('an obsolete channel reply still has to contain valid PCM', async t => {
  const { play, change, advance, s, transport } = backgroundDesk(t)
  const worker = await play()
  const old = s.chain(2)
  change(64)
  advance()
  s.setChain(2, old)
  const { id, jobs } = worker.jobs.shift()
  const parts = jobs.map(worker.render)
  parts[0].left = new Uint32Array(parts[0].left.length)
  worker.onmessage({ data: { id, parts } })
  assert.equal(worker.closed, true)
  assert.equal(transport.playing, false)
  assert.match(transport.error, /instruments worker failed.*invalid audio/)
  assert.deepEqual(s.chain(2), old)
})

test('a refused second channel job cannot install the prior dial turn on a retired clock', async t => {
  const { play, change, advance, transport } = backgroundDesk(t)
  const worker = await play()
  const install = t.mock.method(transport, 'installEdit')
  change(64)
  advance()
  change(47)
  advance()
  worker.postMessage = () => { throw new DOMException('Clone denied', 'DataCloneError') }
  worker.complete()
  assert.equal(transport.playing, false)
  assert.match(transport.error, /instruments worker failed.*Clone denied/)
  assert.equal(install.mock.callCount(), 0)
  assert.equal(transport.rendered, undefined)
})

test('a stalled channel worker pauses without losing the final edit', async t => {
  const { play, change, advance, transport, s } = backgroundDesk(t)
  const worker = await play()
  change(64)
  advance()
  change(47)
  const edited = s.chain(2)
  advance(29.9)
  assert.equal(worker.closed, false)
  assert.equal(transport.playing, true)
  advance(.2)
  assert.equal(worker.closed, true)
  assert.equal(transport.playing, false)
  assert.match(transport.error, /instruments worker failed.*timed out/)
  worker.complete()
  assert.equal(transport.rendered, undefined)
  assert.deepEqual(s.chain(2), edited)
})

test('a late worker result after a new clock or Stop cannot start another player', async t => {
  const { play, s, transport, change, advance, voice, workers } = backgroundDesk(t)
  const worker = await play()
  change(61)
  advance()
  s.clock(160, 8)
  assert.equal(worker.closed, true)
  const retimed = voice()
  worker.complete()
  assert.equal(voice() === retimed, true)
  change(63)
  advance()
  const next = workers.at(-1)
  assert.equal(next.jobs.length, 1)
  transport.stop()
  assert.equal(next.closed, true)
  next.complete()
  assert.equal(transport.playing, false)
  assert.equal(transport.rendered, undefined)
})

test('a Play replan keeps unchanged channels while adding an instrument', async t => {
  const { song, s, transport, workers, verify } = backgroundDesk(t, false)
  song.receive('Wf33', 0)
  const render = t.mock.method(api.deviceBank.get('legowelt'), 'render')
  const started = transport.play()
  await settle()
  s.editChain(3, { add: 'glassfin' })
  s.setStep(3, 1, { note: 64, velocity: 100 })
  transport.pingPong = true
  workers[0].complete()
  await settle()
  const count = render.mock.callCount()
  assert.ok(count > 0)
  assert.deepEqual(workers[0].jobs[0].jobs.map(job => job.channel), [3])
  workers[0].complete()
  await started
  assert.ok(transport.playing, transport.error)
  assert.equal(render.mock.callCount(), count)
  verify(2)
  verify(3)
})

test('a stopped Play releases the first pending channel job and ignores its reply', async t => {
  const { workers, transport } = backgroundDesk(t, false)
  const started = transport.play()
  await settle()
  assert.equal(workers.length, 1)
  transport.stop()
  await started
  workers[0].complete()
  assert.equal(transport.playing, false)
  assert.equal(transport.rendered, undefined)
})

test('a failed background render pauses until a new Play opens a fresh worker', async t => {
  const { play, transport, advance, workers, verify, change } = backgroundDesk(t)
  const worker = await play()
  change(38)
  advance()
  change(33)
  worker.onerror()
  assert.equal(worker.closed, true)
  assert.equal(transport.playing, false)
  assert.match(transport.error, /instruments worker failed/)
  change(21)
  advance()
  assert.equal(workers.length, 1)
  const retry = transport.play()
  await settle()
  assert.equal(workers.length, 2)
  worker.complete()
  worker.onerror()
  assert.equal(transport.starting, true)
  workers[1].complete()
  await retry
  assert.ok(transport.playing, transport.error)
  assert.equal(transport.error, '')
  verify()
})

for (const [failure, message] of [
  ['startup', /load its program/],
  ['input', /decode a request/],
  ['error', /stopped unexpectedly/],
  ['timeout', /timed out/],
]) {
  test('a channel ' + failure + ' fault settles Play without a local render', async t => {
    const { workers, transport } = backgroundDesk(t, false)
    const render = t.mock.method(transport, 'renderFrom')
    const started = transport.play()
    await settle()
    const [worker] = workers
    if (failure === 'startup' || failure === 'input') worker.onmessage({ data: { error: true, input: failure === 'input' } })
    else if (failure === 'error') worker.onerror(new Event('error'))
    else {
      t.mock.timers.tick(29_999)
      assert.equal(worker.closed, false)
      t.mock.timers.tick(2)
    }
    await started
    assert.equal(worker.closed, true)
    assert.equal(transport.playing, false)
    assert.equal(transport.starting, false)
    assert.match(transport.error, message)
    worker.complete()
    assert.equal(render.mock.callCount(), 0)
    assert.equal(transport.rendered, undefined)
  })
}

test('a ringing drum chain and its effects stay live through unrelated edits', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  s.clock(180, 8)
  s.editChain(2, { add: 'legowelt' })
  s.editChain(2, { add: 'bufferbend' })
  s.editChain(2, { configure: 'bufferbend', patch: { amount: 62 } })
  const drum = patch => s.editChain(2, { configure: 'legowelt', patch })
  drum({ 'p0.warp': 4, 'p0.warpRatio': 140 })
  s.setStep(2, 1, { note: 36, velocity: 100 })
  await transport.play()
  run(transport.start + .1)
  const voice = (parts = transport.rendered) => parts.voices.find(p => p.channel === 2 && p.source === 'Synth')
  const advance = (edit, reuse) => {
    const old = voice()
    edit()
    run(ctx.currentTime + .09)
    const next = voice()
    assert.equal(old.buffer === next.buffer, reuse)
    const copy = voice(api.renderParts(song, true))
    assert.notEqual(copy.buffer, next.buffer)
    assert.equal(copy.opening, next.opening)
    assert.equal(copy.prefix, next.prefix)
    sameBuffer(copy.buffer, next.buffer)
  }
  assert.ok(voice().opening > 0)
  advance(() => s.setStep(3, 1, { note: 58, velocity: 100 }), true)
  advance(() => drum({ 'p1.level': 27 }), true)
  advance(() => drum({ 'p0.level': 38 }), false)
  advance(() => drum({ note1: 36 }), false)
  advance(() => drum({ 'p1.level': 42 }), false)
  advance(() => s.setChannel(2, { pan: 24 }), false)
  advance(() => s.editChain(2, { configure: 'bufferbend', patch: { amount: 54 } }), false)
  advance(() => s.setStep(2, 1, { note: 52 }), false)
  advance(() => drum({ 'p0.level': 28 }), false)
  advance(() => drum({ note2: 52 }), false)
  advance(() => drum({ 'p0.level': 91 }), true)
})

test('an edit borrows only unchanged independent voices from the current playback', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  s.clock(180, 8)
  for (const channel of [2, 3]) {
    s.editChain(channel, { add: 'onewave' })
    s.setStep(channel, 1, { note: 57 + channel, velocity: 88 })
  }
  await transport.play()
  run(transport.start + .1)
  const voice = (n, parts = transport.rendered) =>
    parts.voices.find(p => p.channel === n && p.source === 'Synth').buffer
  const advance = () => {
    run(ctx.currentTime + .09)
    const fresh = api.renderParts(song, true)
    for (const n of [2, 3]) {
      const copy = voice(n, fresh)
      assert.notEqual(copy, voice(n), 'SDK callers own their writable output')
      sameBuffer(copy, voice(n))
    }
  }
  const a = voice(2), b = voice(3)
  s.setChannel(2, { pan: 20 })
  advance()
  assert.notEqual(voice(2), a)
  assert.equal(voice(3), b)
  const panned = voice(2)
  s.setStep(3, 1, { note: 68 })
  advance()
  assert.equal(voice(2), panned)
  assert.notEqual(voice(3), b)
  const edited = voice(3)
  s.setChannel(3, { volume: 80 })
  advance()
  assert.notEqual(voice(3), edited)
  s.editChain(2, { add: 'bufferbend' })
  advance()
  assert.notEqual(voice(2), panned)
})

const synth = (parts, channel) => parts.voices.find(p => p.channel === channel && p.source === 'Synth').buffer
function checkStereo(playing, fresh) {
  assert.notEqual(playing, fresh, 'public renders own their writable samples')
  sameBuffer(playing, fresh)
}

test('repeating a validated dial step leaves the running score and audio players in place', async t => {
  const { song, s, ctx, transport, run } = desk(t)
  song.receive('Wf33', 0)
  s.clock(180, 8)
  s.editChain(2, { add: 'onewave' })
  s.editChain(2, { add: 'amp' })
  s.setStep(2, 1, { note: 59, velocity: 88 })
  const turn = audioAmpGrid => s.editChain(2, { configure: 'amp', patch: { audioAmpGrid } })
  turn(22)
  await transport.play()
  run(transport.start + .1)
  const revision = s.performanceVersion, schedule = s.midiSchedule(), playing = transport.stopVoice
  const render = t.mock.method(transport, 'renderFrom')
  for (let i = 0; i < 20; i++) turn(22)
  assert.throws(() => turn(NaN), RangeError)
  run(ctx.currentTime + .09)
  assert.equal(s.performanceVersion, revision)
  assert.equal(s.midiSchedule(), schedule)
  assert.equal(transport.stopVoice, playing)
  assert.equal(render.mock.callCount(), 0)
  turn(23)
  run(ctx.currentTime + .09)
  assert.equal(render.mock.callCount(), 1)
})

test('unrelated note edits skip the finished Amp and Bufferbend chains before running either effect', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  s.clock(180, 8)
  const calls = ['onewave', 'amp', 'bufferbend'].map(id => t.mock.method(api.deviceBank.get(id), 'render'))
  const counts = () => calls.map(fn => fn.mock.callCount())
  for (const [n, effect] of [[2, 'amp'], [3, 'bufferbend']]) {
    s.editChain(n, { add: 'onewave' })
    s.editChain(n, { add: effect })
    s.setStep(n, 1, { note: 57 + n, velocity: 88 })
  }
  await transport.play()
  run(transport.start + .1)
  const prior = [2, 3].map(n => synth(transport.rendered, n))
  assert.deepEqual(counts(), [2, 1, 1])
  for (const note of [65, 72]) {
    s.setStep(1, 1, { note, velocity: 100 })
    run(ctx.currentTime + .09)
    for (const [i, buffer] of prior.entries()) assert.equal(synth(transport.rendered, i + 2), buffer)
    assert.deepEqual(counts(), [2, 1, 1])
  }
  s.editChain(2, { configure: 'amp', patch: { audioAmpGrid: 22 } })
  run(ctx.currentTime + .09)
  assert.deepEqual(counts(), [2, 2, 1], 'the dry voices survived both edits')
  assert.notEqual(synth(transport.rendered, 2), prior[0])
  assert.equal(synth(transport.rendered, 3), prior[1])
  const fresh = api.renderParts(song, true)
  assert.deepEqual(counts(), [2, 3, 2])
  for (const n of [2, 3]) {
    const playing = synth(transport.rendered, n)
    const copy = synth(fresh, n)
    checkStereo(playing, copy)
    copy.getChannelData(0).fill(0)
    assert.ok(playing.getChannelData(0).some(x => x !== 0))
  }
})

test('a stack follows routed notes, tuning, gain, stereo placement and each slot in order', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  s.clock(180, 8)
  s.setTrack(3, { channel: 2 })
  s.setStep(3, 1, { note: 64, velocity: 90 })
  for (const add of ['onewave', 'bufferbend', 'onewave~1', 'bufferbend~1']) s.editChain(2, { add })
  s.editChain(2, { configure: 'bufferbend~1', patch: { amount: 24 } })
  await transport.play()
  run(transport.start + .1)
  let buffer = synth(transport.rendered, 2)
  s.setStep(4, 1, { note: 60, velocity: 72 })
  run(ctx.currentTime + .09)
  assert.equal(synth(transport.rendered, 2), buffer)
  for (const edit of [
    () => s.setStep(3, 1, { note: 58 }),
    () => s.setChannel(2, { volume: 50 }),
    () => s.setChannel(2, { pan: 100 }),
    () => s.hold([{ channel: 2, field: 'expression', value: 75 }]),
    () => song.receiver.tuneA(432),
    () => s.editChain(2, { configure: 'onewave~1', patch: { level: 18 } }),
    () => s.editChain(2, { configure: 'bufferbend~1', patch: { amount: 55 } }),
    () => s.editChain(2, { move: 'bufferbend~1', to: 1 }),
    () => s.editChain(2, { bypass: 'bufferbend', off: true }),
  ]) {
    edit()
    run(ctx.currentTime + .09)
    const next = synth(transport.rendered, 2)
    assert.notEqual(next, buffer, String(edit))
    checkStereo(next, synth(api.renderParts(song, true), 2))
    buffer = next
  }
})

test('only an independent ringing voice can keep its processed tail across an edit', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  s.clock(180, 8)
  for (const n of [1, 3]) {
    s.editChain(n, { add: 'onewave' })
    s.editChain(n, { add: 'bufferbend' })
    s.setStep(n, 1, { note: 57 + n, velocity: 88 })
  }
  s.editChain(3, { configure: 'onewave', patch: { release: 790 } })
  await transport.play()
  run(transport.start + .1)
  const before = transport.rendered
  s.setStep(4, 1, { note: 63, velocity: 76 })
  run(ctx.currentTime + .09)
  const fresh = api.renderParts(song, true)
  for (const n of [1, 3]) {
    const now = synth(transport.rendered, n)
    if (n === 3) assert.equal(now, synth(before, n))
    else assert.notEqual(now, synth(before, n))
    checkStereo(now, synth(fresh, n))
  }
})

for (const change of ['clear the range', 'move the range', 'erase a note', 'change velocity']) {
  test('sound, MIDI and gates agree just before a beat when I ' + change, async t => {
    const { s, song, ctx, transport, run, struck, clicks } = desk(t)
    s.clock(120, 16)
    s.setStep(1, 1, { note: 66, velocity: 90, gate: 20 })
    s.setStep(1, 9, { note: 68, velocity: 55, gate: 20 })
    const gate = ctx.createGain().gain
    song.receive('Drums', 1)
    t.mock.method(song.instruments, 'connect', () => gate)
    const range = change.endsWith('range')
    if (range) transport.setLoopRange({ start: 0, length: 8 })
    await transport.play()
    const { start } = transport
    run(start + (range ? 0.99 : 1.98))
    if (range) transport.setLoopRange(change.startsWith('move') ? { start: 8, length: 8 } : undefined)
    else s.setStep(1, 1, { velocity: change.startsWith('erase') ? 0 : 119 })
    run(start + 4.2)
    const sound = clicks(4.1)
    agree(struck().filter(([at]) => at < 4.1), sound, 'MIDI')
    for (const beat of [0, 1, 2, 3, 4]) {
      const level = sound.find(([at]) => Math.abs(at - beat) < 1e-5)?.[1] ?? 0
      near(gate.at(start + beat + 1 / rate) * 127, level, 1e-6, 'gate at ' + beat)
    }
    if (!range)
      assert.equal(sound.find(([at]) => at === 4)?.[1] ?? 0, change.startsWith('erase') ? 0 : 119)
    else assert.deepEqual(sound.map(([, level]) => level).slice(-2).sort(), change.startsWith('move') ? [55, 55] : [55, 90])
  })
}

test('an edit just after moving the loop waits for its own player', async t => {
  const { s, transport, run, struck, clicks } = desk(t)
  s.clock(120, 16)
  s.setStep(1, 1, { velocity: 90, gate: 20 })
  s.setStep(1, 9, { velocity: 55, gate: 20 })
  transport.setLoopRange({ start: 0, length: 8 })
  await transport.play()
  const { start } = transport
  run(start + 0.97)
  transport.setLoopRange()
  s.setStep(1, 9, { velocity: 110 })
  run(start + 3.1)
  agree(struck(), clicks(3.1), 'MIDI')
  assert.equal(struck().at(-1)[1], 110)
})

test('moving the loop during a pending crossfade cannot double a sustained tone', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  s.clock(120, 16)
  let render = 0
  t.mock.method(song.receiver, 'render', () => {
    const sound = new Sound({ length: rate * 2 })
    for (const side of sound.sides) side.fill(.25)
    sound.sides[0][rate] = ++render // a change elsewhere needs a new player
    return sound
  })
  await transport.play()
  run(.25)
  s.setStep(1, 9, { velocity: 80 })
  run(.266)
  assert.equal(ctx.players.length, 2)
  const change = ctx.players[1].begin
  run(change - .01)
  transport.setLoopRange({ start: 0, length: 8 })
  const [tone] = ctx.listen(song.destination(1), change - .001, change + .01)
  near(Math.max(...tone), .25, 1e-6)
  near(Math.min(...tone), .25, 1e-6)
})

test('sweeping Ion Bath never lets a replacement player through at full gain before its fade', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  s.clock(120, 4)
  s.setChannel(2, { volume: 127, expression: 127 })
  s.editChain(2, { add: 'ionbath' })
  const set = (cut, peak) => s.editChain(2, {
    configure: 'ionbath',
    patch: { mode: 0, steps: 1, gate0: 3, filter: 1, cut, peak, effect: 0, space: 0, compress: 0 },
  })
  set(18, 100)
  await transport.play()
  const { start, clock } = transport
  const players = ctx.players.length
  for (let i = 0; i < 16; i++) {
    run(start + 0.05 + i * 0.016)
    set(8 + (i % 13), 80 + i)
  }
  run(start + 0.4)
  assert.equal(transport.clock, clock)
  assert.ok(ctx.players.length > players, 'the sweep replaced the playing sound')
  const [left] = ctx.listen(song.destination(2), start, start + 0.4)
  // With the low pass below 200 Hz even a loud strike moves slowly at 48 kHz.
  let step = 0
  for (let i = 1; i < left.length; i++) step = Math.max(step, Math.abs(left[i] - left[i - 1]))
  assert.ok(left.some(x => Math.abs(x) > 0.1))
  assert.ok(step < 0.04, 'largest sample step ' + step)
})

test('a velocity edit cannot crossfade through the downbeat', async t => {
  const { s, transport, run, struck, clicks } = desk(t)
  s.clock(120, 16)
  s.setStep(1, 1, { velocity: 90, gate: 20 })
  await transport.play()
  const { start } = transport
  run(start + 1.966)
  s.setStep(1, 1, { velocity: 119 })
  run(start + 4.12)
  agree(clicks(4.1), struck(), 'velocity at the handover')
})

test('a one bar song becomes four bars in the second bar, without a gap', async t => {
  const { s, transport, run, struck, clicks, place, midi } = desk(t)
  s.clock(120, 16)
  // Held over the edit, for a quarter of a second.
  s.setStep(1, 1, { note: 60, velocity: 40, gate: 100, time: 2 })
  // Due at 2.075 s, just after the edit.
  s.setStep(1, 16, { note: 65, velocity: 100, gate: 20, delayMs: 200 })
  await transport.play()
  const { start, clock } = transport
  run(start + 2.03)
  const position = transport.position
  s.setStep(1, 5, { note: 67, velocity: 70, gate: 20, bar: 4, shift: 2 })
  assert.equal(s.bars, 4)
  assert.equal(transport.playing, true)
  assert.equal(transport.clock, clock, 'the same clock')
  near(position, 0.03, 1e-6)
  near(transport.position, 2.03, 1e-6, 'bar 2 of 4 now')
  assert.equal(transport.duration, 8)
  run(start + 13)
  const bars = [0, 1, 2, 3, 4, 5, 6]
  const due = inOrder([
    ...bars.map(bar => [bar * 2, 40]),
    ...bars.map(bar => [bar * 2 + 2.075, 100]),
    [4.5, 70],
    [12.5, 70],
  ]).filter(([at]) => at < 12.9)
  agree(clicks(12.9), due, 'sound')
  agree(
    struck().filter(([at]) => at < 12.9),
    due,
    'MIDI',
  )
  // The test tone says the place in the cycle: never silent, always on the beat.
  // The render follows the edit after 32 ms and crosses to the new one in 6 ms.
  // Bar 2 of 4 reads two seconds later there than the only bar did.
  const swap = 2.03 + 0.032
  for (let at = 1.9; at < 2.4; at += 0.0007) {
    const crossed = Math.max(0, Math.min(1, (at - swap) / 0.006))
    near(place(at), (at % 2) + 2 * (at < 2 ? 0 : crossed), 0.01, 'place at ' + at)
    if (crossed === 0 || crossed === 1) near(place(at) % 2, at % 2, 2 / rate, 'place at ' + at)
  }
  const releases = midi()
    .filter(({ bytes }) => bytes[0] === 0x80 && bytes[1] === 60)
    .map(({ at }) => at - start)
  near(releases[1], 2.25, 1e-3, 'the held note ends when it always did')
})

test('a note removed just before the first downbeat never starts under the crossfade', async t => {
  const { s, transport, run, clicks, struck } = desk(t)
  s.setStep(1, 1, { velocity: 100 })
  await transport.play()
  run(transport.start - .035)
  s.setStep(1, 1, { velocity: 0 })
  run(transport.start + .1)
  assert.deepEqual(struck(), [])
  assert.deepEqual(clicks(.1), [])
})

test('a long fader move keeps sending MIDI without rendering the instruments again', async t => {
  const { s, song, transport, run, clicks, struck } = desk(t)
  s.clock(120, 4)
  s.setStep(1, 1, { velocity: 80 })
  await transport.play()
  const count = song.receiver.render.mock.callCount()
  const { start } = transport
  for (let tick = 1; tick <= 80; tick++) {
    song.tune({ audioMixFallsDry: -tick / 2 })
    run(start + tick * 0.016)
  }
  agree(struck(), clicks(1.2), 'MIDI')
  assert.equal(song.receiver.render.mock.callCount(), count)
})

test('moving the loop during a mixer edit moves the rendered notes as well as MIDI', async t => {
  const { s, song, transport, run, clicks, struck } = desk(t)
  s.setStep(1, 1, { velocity: 80 })
  await transport.play()
  const { start } = transport
  run(start + 0.2)
  const count = song.receiver.render.mock.callCount()
  song.tune({ audioLevel: 10 })
  transport.setLoopRange({ start: 0, length: 4 })
  run(start + 1.2)
  assert.equal(song.receiver.render.mock.callCount(), count)
  const due = [[0, 80], [0.5, 80], [1, 80]]
  agree(struck(), due, 'MIDI')
  agree(clicks(1.2), due, 'sound')
})

test('a cycle that gets shorter keeps the place in the bar', async t => {
  const { s, transport, run, struck, clicks } = desk(t)
  s.clock(120, 16)
  s.setStep(1, 1, { velocity: 40, gate: 20 })
  s.setStep(1, 5, { velocity: 70, gate: 20, bar: 4, shift: 2 })
  await transport.play()
  const { start } = transport
  run(start + 5.1)
  s.setStep(1, 5, { velocity: 0, bar: 1, shift: 0 })
  assert.equal(s.bars, 1)
  near(transport.position, 1.1, 1e-6)
  run(start + 9)
  const due = [
    [0, 40],
    [2, 40],
    [4, 40],
    [4.5, 70],
    [6, 40],
    [8, 40],
  ]
  agree(clicks(9), due, 'sound')
  agree(struck(), due, 'MIDI')
})

test('a chosen range comes back when the cycle grows again', async t => {
  const { s, transport, run } = desk(t)
  s.clock(120, 16)
  s.setStep(1, 5, { velocity: 70, bar: 4 })
  transport.setLoopRange({ start: 32, length: 16 })
  await transport.play()
  const { start } = transport
  run(start + 7)
  near(transport.position, 5, 1e-6)
  s.setStep(1, 5, { bar: 1 })
  assert.deepEqual(transport.loopRange, { start: 0, length: 16 }, 'one bar has no bar 3')
  assert.deepEqual(transport.chosenRange, { start: 32, length: 16 })
  near(transport.position, 1, 1e-6)
  run(start + 8.5)
  near(transport.position, 0.5, 1e-6)
  s.setStep(1, 5, { bar: 4 })
  assert.deepEqual(transport.loopRange, { start: 32, length: 16 })
  run(start + 16.5)
  // From 0.5 s in bar 1 to the end of bar 3 takes 5.5 s, then it loops.
  near(transport.position, 4 + ((16.5 - 8.5 - 5.5) % 2), 1e-6)
  assert.equal(transport.playing, true)
  // Whole bars stay whole bars when the bar gets another length.
  s.clock(120, 12)
  assert.deepEqual(transport.loopRange, { start: 24, length: 12 })
})

/** One Drop on a four bar cycle: every page starts its bars with another note. */
function pages(s) {
  const patch = api.generatorDefaults(api.generators.onedrop)
  const use = extra =>
    s.setGenerator(1, {
      active: 'onedrop',
      patches: { onedrop: { ...patch, ...extra } },
    })
  use({})
  s.setStep(2, 1, { velocity: 1, bar: 4 })
  assert.equal(s.bars, 4)
  return use
}

test('a recall in the middle of a longer cycle keeps the bars that were played', async t => {
  const { s, song, transport, run, ctx } = desk(t)
  s.clock(120, 16)
  const use = pages(s)
  // A tone that shows which page each bar was rendered with: the lowest note of
  // the bar, and an echo of it that returns one bar later.
  t.mock.method(song.receiver, 'render', () => {
    const sound = new Sound({ length: Math.ceil(s.seconds * rate) })
    const lowest = Array.from({ length: s.bars }, (_, bar) =>
      Math.min(
        ...s
          .messages()
          .filter(e => e.bytes[0] === 0x90 && Math.floor(e.seconds / 2 + 1e-9) === bar)
          .map(e => e.bytes[1]),
      ),
    )
    const [dry, echo] = sound.sides
    for (let i = 0; i < sound.length; i++) {
      const bar = Math.floor(i / rate / 2)
      dry[i] = lowest[bar]
      echo[i] = lowest[(bar + s.bars - 1) % s.bars]
    }
    return sound
  })
  await transport.play()
  assert.equal(transport.error, '')
  const { start } = transport
  const heard = at =>
    ctx.listen(song.destination(1, 'Wf33'), start + at, start + at + 1 / rate).map(side => side[0])
  run(start + 3)
  const [old] = heard(2.5)
  use({ cue: 2, armed: 8, boundary: 16 })
  run(start + 7.9)
  const [fresh] = heard(5)
  assert.notEqual(fresh, old, 'the new page has other notes')
  // Bar 3 is new. What returns from bar 2 is what bar 2 played, right on the
  // downbeat and also after the parts have been rendered again.
  for (const at of [4.001, 4.02, 4.1, 5.9]) assert.deepEqual(heard(at), [fresh, old], 'at ' + at)
  for (const at of [6.01, 7.8]) assert.deepEqual(heard(at), [fresh, fresh], 'at ' + at)
  run(start + 13)
  for (const at of [8.1, 10.1, 12.1]) assert.deepEqual(heard(at), [fresh, fresh], 'at ' + at)
})

/** A song whose page turns on the bar line at 4 s, with a steady tone at the lowest
 * note of each bar. page(from, to) lists the tones of that time, in order. */
async function turning(t) {
  const view = desk(t)
  const { s, song, transport, run, ctx } = view
  s.clock(120, 16)
  const use = pages(s)
  let cost = 0
  t.mock.method(song.receiver, 'render', () => {
    const sound = new Sound({ length: Math.ceil(s.seconds * rate) })
    for (let bar = 0; bar < s.bars; bar++) {
      const notes = s.messages().filter(e => e.bytes[0] === 0x90 && Math.floor(e.seconds / 2 + 1e-9) === bar)
      const low = Math.min(...notes.map(e => e.bytes[1]))
      for (const side of sound.sides) side.fill(low, bar * 2 * rate, (bar + 1) * 2 * rate)
    }
    ctx.currentTime += cost
    return sound
  })
  await transport.play()
  const { start } = transport
  run(start + 3)
  use({ cue: 2, armed: 8, boundary: 16 })
  return {
    ...view,
    /** Seconds that every further render blocks the page. */
    block: seconds => { cost = seconds },
    page(from, to) {
      const [tone] = ctx.listen(song.destination(1, 'Wf33'), start + from, start + to)
      return [...new Set(tone.map(Math.round))]
    },
  }
}

test('a fader that moves across the bar line leaves the recalled page alone', async t => {
  const { song, transport, run, ctx, page } = await turning(t)
  const { start } = transport
  run(start + 3.97)
  for (let i = 1; i < 10; i++) {
    // Move the fader between two ticks of the transport.
    ctx.currentTime += 0.008
    song.tune({ audioMixFallsDry: -i })
    ctx.currentTime += 0.008
    t.mock.timers.tick(16)
  }
  run(start + 5)
  const old = page(3.9, 3.999)
  const fresh = page(4.001, 4.9)
  assert.equal(old.length, 1)
  assert.equal(fresh.length, 1)
  assert.notEqual(fresh[0], old[0])
})

// A render of 33 ms ends too close to the bar for an edit to cross over before it. With
// 50 ms the edit itself is ready before the bar line, and the page with the edit is not.
for (const [when, seconds] of [[-0.1, 0], [-0.02, 0], [-0.01, 0], [0.004, 0], [-0.1, 0.033], [-0.1, 0.05], [-0.1, 0.3]]) {
  test(`an edit ${when * 1000} ms from the bar line keeps the recalled page, with a render of ${seconds * 1000} ms`, async t => {
    const { s, transport, run, block, page } = await turning(t)
    const { start } = transport
    run(start + 4 + when)
    block(seconds)
    s.setChannel(1, { volume: 90 })
    run(start + 4.9)
    const [old] = page(3.7, 3.8)
    const fresh = page(4.001, 4.9)
    assert.equal(fresh.length, 1)
    assert.notEqual(fresh[0], old)
    assert.equal(transport.playingVersion, s.performanceVersion, 'the edit has arrived')
  })
}

for (const ms of [0, 33]) {
  test(`an edit 100 ms before a recalled page sounds on its downbeat, with renders of ${ms} ms`, async t => {
    const { s, transport, run, block, page } = await turning(t)
    const { start } = transport
    run(start + 3.9)
    block(ms / 1000)
    s.setTrack(1, { transpose: 12 })
    run(start + 4.9)
    const [old] = page(3.7, 3.8)
    const first = page(4.001, 4.01)
    assert.deepEqual(first, page(4.8, 4.9))
    assert.notEqual(first[0], old + 12)
  })
}

test('a sweep that runs across the bar line leaves the downbeat to the recalled page', async t => {
  const { s, transport, run, ctx, page } = await turning(t)
  const { start } = transport
  // From before the page could be booked until after it turned. Each edit still waits
  // for its render when the next tick of 16 ms comes.
  run(start + 3.5)
  for (let i = 0; i < 40; i++) {
    ctx.currentTime += 0.008
    s.setChannel(1, { volume: 60 + i })
    ctx.currentTime += 0.008
    t.mock.timers.tick(16)
  }
  run(start + 4.9)
  const [old] = page(3.7, 3.8)
  const fresh = page(4.001, 4.9)
  assert.equal(fresh.length, 1)
  assert.notEqual(fresh[0], old)
})

test('a loop over bars from before a page turn repeats the page that plays now', async t => {
  const { transport, run, page } = await turning(t)
  const { start } = transport
  run(start + 4.5)
  const [old] = page(3.7, 3.8)
  const [fresh] = page(4.3, 4.4)
  assert.notEqual(fresh, old)
  // The song plays on to its end at 8 s and then repeats the first bar.
  transport.setLoopRange({ start: 0, length: 16 })
  run(start + 11)
  assert.deepEqual(page(8.1, 9.9), [fresh])
  assert.deepEqual(page(10.1, 10.9), [fresh])
})

test('a page that is rendered too late crosses over once, without a click', async t => {
  const { song, transport, run, ctx, block, page } = await turning(t)
  const { start } = transport
  run(start + 3.58)
  block(0.5)
  run(start + 6)
  const [old] = page(3.7, 3.8)
  const [fresh] = page(5.8, 5.9)
  assert.notEqual(fresh, old)
  const [tone] = ctx.listen(song.destination(1, 'Wf33'), start + 3.9, start + 5.9)
  let changes = 0
  for (let i = 1; i < tone.length; i++) {
    assert.ok(Math.abs(tone[i] - tone[i - 1]) < 0.1, `${tone[i - 1]} to ${tone[i]} at ${3.9 + i / rate} s`)
    if (Math.round(tone[i]) === fresh && Math.round(tone[i - 1]) !== fresh) changes++
  }
  assert.equal(changes, 1)
})

// The page is rendered in time. To hand over its samples takes until 20 ms after the bar, and
// its first note comes 12 ms later. An edit is booked 16 ms ahead, so it would miss that note.
test('a page whose samples take until after the bar begins at once, in time for its first note', async t => {
  const { song, transport, run, ctx, page } = await turning(t)
  const { start } = transport
  // Seconds from Play. The bar begins at 4 s.
  const note = 4.032
  // Every further render is one of the new page. The note is louder than any of its tones.
  const { render } = song.receiver
  t.mock.method(song.receiver, 'render', () => {
    const sound = render()
    for (const side of sound.sides)
      for (let i = Math.round(note * rate); i < (note + 0.2) * rate; i++) side[i] += 200
    return sound
  })
  run(start + 3.58)
  const { createBufferSource } = ctx
  let late = 0
  t.mock.method(ctx, 'createBufferSource', () => {
    let samples
    return Object.defineProperty(createBufferSource.call(ctx), 'buffer', {
      get: () => samples,
      set(buffer) {
        if (ctx.currentTime < start + 4) {
          ctx.currentTime = start + 4.02
          late++
        }
        samples = buffer
      },
    })
  })
  run(start + 5)
  assert.equal(late, 1)
  const [old] = page(3.7, 3.8)
  const [fresh] = page(4.8, 4.9)
  assert.notEqual(fresh, old)
  const [tone] = ctx.listen(song.destination(1, 'Wf33'), start + 3.9, start + 4.1)
  const attack = tone.findIndex(x => x > 150)
  near(3.9 + attack / rate, note, 2 / rate, 'the note begins at')
  near(tone[attack], fresh + 200, 0.01, 'with its full level')
  const before = tone.slice(0, attack)
  near(before.at(-1), fresh, 0.01, 'after the tone of its own page')
  assert.ok(before.every((x, i) => !i || Math.abs(x - before[i - 1]) < 0.1), 'without a click')
})

test('a recall inside a loop range turns on the jump, and old bars do not come back', async t => {
  const { s, song, transport, run, midi } = desk(t)
  s.clock(120, 16)
  const use = pages(s)
  const notes = (from, to) =>
    midi()
      .filter(
        ({ bytes, at }) =>
          bytes[0] === 0x90 && at >= transport.start + from - 1e-6 && at < transport.start + to - 1e-6,
      )
      .map(({ bytes }) => bytes[1])
  // Bars 2 and 3, from step 24 to 40: the jump is in the middle of a bar.
  transport.setLoopRange({ start: 24, length: 16 })
  await transport.play()
  const { start } = transport
  // The jump to 24 comes at 5 s. Bar 3 begins at 4 s and again at 6 s.
  run(start + 3)
  use({ cue: 2, armed: 8, boundary: 16 })
  run(start + 3.9)
  assert.equal(s.generator(1).patches.onedrop.cue, 2, 'still waiting for bar 3')
  run(start + 4.9)
  assert.notEqual(s.generator(1).patches.onedrop.cue, 2)
  run(start + 9.1)
  const low = list => Math.min(...list)
  assert.notEqual(low(notes(3, 4)), low(notes(4, 5)))
  // The second half of bar 2 is new after the jump as well.
  assert.equal(low(notes(6, 7)), low(notes(4, 5)))
  assert.deepEqual(notes(5, 6), notes(7, 8))
  // Armed after the jump, it turns on the next one, though step 0 is never there.
  transport.setLoopRange({ start: 24, length: 4 })
  use({ cue: 3, armed: 11, boundary: 16 })
  run(start + 11)
  assert.notEqual(s.generator(1).patches.onedrop.cue, 3)
  assert.equal(song.sequence.hasPlayedBars(), false)
})

/** A desk with its history. attacks() lists what MIDI and the instrument play from now on. */
function revisable(t) {
  const tools = desk(t)
  const { song, ctx, transport, run, midi } = tools
  const documents = new api.MusicDocuments(song, transport)
  const history = new api.MusicHistory(documents)
  t.after(() => history.close())
  const attacks = seconds => {
    const from = ctx.currentTime
    run(from + seconds)
    const [sound] = ctx.listen(song.destination(1, 'Wf33'), from, from + seconds, 1)
    const clicks = []
    sound.forEach((level, i) => {
      if (level > 0.5 && !(sound[i - 1] > 0.5)) clicks.push(+(i / rate).toFixed(3))
    })
    const sent = midi().filter(({ bytes, at }) => bytes[0] === 0x90 && at >= from).map(({ at }) => +(at - from).toFixed(3))
    return { clicks, sent }
  }
  return { ...tools, documents, history, attacks }
}

for (const change of ['tempo', 'bar length', 'number of bars', 'tempo, twice'])
  test('Undo of the ' + change + ' keeps counting the rounds, and the note that is still due sounds', async t => {
    const { s, transport, run, history, attacks } = revisable(t)
    s.clock(120, 16)
    // The last sixteenth sounds 250 ms late, 125 ms into the next round.
    s.setStep(1, 16, { note: 64, velocity: 90, gate: 20, delayMs: 250 })
    history.look()
    await transport.play()
    run(transport.start + 4.02)
    near(transport.elapsed, 4.02, 1e-3)
    if (change === 'bar length') s.clock(120, 24)
    else if (change === 'number of bars') s.setNotes(2, { length: 64, notes: [] })
    else s.clock(240)
    history.look()
    const other = transport.elapsed
    if (change === 'tempo, twice') {
      history.undo()
      history.redo()
      near(transport.elapsed, other, 1e-6, 'Redo')
    }
    assert.ok(history.undo())
    near(transport.elapsed, 4.02, 1e-3, 'Undo')
    near(transport.position, 0.02, 1e-3, 'The place in the bar')
    assert.deepEqual(attacks(0.3), { clicks: [0.105], sent: [0.105] })
  })

test('Undo past Open starts the other song with its first round', async t => {
  const { s, transport, run, documents, history, attacks } = revisable(t)
  s.clock(120, 16)
  s.setStep(1, 16, { note: 64, velocity: 90, gate: 20, delayMs: 250 })
  history.look()
  const file = JSON.parse(documents.save())
  documents.load(JSON.stringify({ ...file, tempo: 240 }))
  history.look()
  await transport.play()
  run(transport.start + 2.01)
  assert.ok(history.undo())
  assert.equal(s.tempo, 120)
  await settle()
  assert.ok(transport.playing, transport.error)
  near(transport.position, 0.02, 1e-3)
  assert.deepEqual(attacks(0.3), { clicks: [], sent: [] })
})

// When the first Undo comes, in seconds after Play. One way takes 2 s, so 2.56 is on the way back.
for (const [way, pingPong, at] of [['', false, 0.145], [' with Ping-Pong', true, 0.145], [' on the way back', true, 2.56]]) {
  test('two quick Undos leave sound and MIDI on the same loop' + way, async t => {
    const { s, song, ctx, transport, run, struck, clicks, history } = revisable(t)
    s.setStep(1, 1, { velocity: 100 })
    s.setStep(1, 7, { velocity: 72 })
    transport.pingPong = pingPong
    transport.setLoopRange({ start: 0, length: 4 })
    history.look()
    song.tune({ audioMixFallsPan: 45 })
    history.look()
    transport.setLoopRange()
    history.look()
    await transport.play()
    const { start } = transport
    run(start + at)
    assert.ok(history.undo())
    // The player of the short loop is booked 16 ms ahead. The second Undo comes 8 ms
    // after the first, while that player still waits. It only turns the pan back.
    ctx.currentTime += 0.008
    t.mock.timers.tick(8)
    const renders = song.receiver.render.mock.callCount()
    assert.ok(history.undo())
    assert.equal(song.settings.audioMixFallsPan, 0)
    run(start + at + 3)
    assert.equal(song.receiver.render.mock.callCount(), renders, 'the pan needs no new sound')
    const due = struck().filter(([time]) => time < at + 2.95)
    agree(clicks(at + 2.95), due, 'sound')
    // Four sixteenths last 0.5 s. With Ping-Pong a round trip has six, 0.75 s.
    const last = due.slice(-3)
    assert.deepEqual(last.map(([, level]) => level), [100, 100, 100])
    for (const i of [1, 2]) near(last[i][0] - last[i - 1][0], pingPong ? 0.75 : 0.5, 1e-6, 'a round')
  })

  test('quick Undos let go of a held Pitch Pool button and keep the same loop' + way, async t => {
    const { s, song, ctx, transport, run, history, attacks } = revisable(t)
    // Without joined repeats every note lies within its own sixteenth, also on the way back.
    s.setGenerator(1, { active: 'pitchpool', patches: { pitchpool: { ...api.generatorDefaults(api.generators.pitchpool), tie: 0 } } })
    transport.pingPong = pingPong
    transport.setLoopRange({ start: 0, length: 8 })
    history.look()
    song.tune({ audioMixFallsPan: 45 })
    history.look()
    transport.setLoopRange()
    history.look()
    await transport.play()
    const again = () => {
      // The next players take over within 60 ms, also between dense notes.
      run(ctx.currentTime + 0.06)
      const heard = attacks(3)
      const [clicks, sent] = [heard.clicks, heard.sent].map(list => list.filter(time => time < 2.99))
      assert.equal(clicks.length, sent.length)
      // Both are rounded to a millisecond.
      for (const [i, time] of sent.entries()) near(clicks[i], time, 0.0011)
      return sent.length
    }
    run(transport.start + at)
    // The button is down before the first Undo, and then only between the two.
    const release = s.holdGenerator(1, 'pitchpool', { hush: 1 })
    run(ctx.currentTime + 0.05)
    assert.ok(history.undo())
    ctx.currentTime += 0.008
    t.mock.timers.tick(8)
    assert.ok(history.undo())
    assert.ok(again() > 3)
    release()
    assert.ok(history.redo())
    assert.ok(history.redo())
    ctx.currentTime += 0.008
    t.mock.timers.tick(8)
    s.holdGenerator(1, 'pitchpool', { hush: 1 })
    assert.ok(history.undo())
    assert.ok(again() > 3)
  })
}

for (const pingPong of [false, true])
  test('an instrument that Undo brings back is silent until its first note' + (pingPong ? ' with Ping-Pong' : ''), async t => {
    const { s, song, ctx, transport, run, history } = revisable(t)
    const n = song.addMidiTrack()
    api.addDevice(song, n, 'studio:choir')
    // Step 13 begins 1.5 s into the song. Until then the Choir breathes behind a closed gate.
    s.setStep(n, 13, { velocity: 80 })
    // Another instrument holds one note all along.
    song.receive('Drums', 1)
    s.setNotes(1, { length: 16, notes: [{ at: 0, length: 16, note: 60, velocity: 127 }] })
    transport.pingPong = pingPong
    const voices = {}
    for (const id of ['Choir', 'Drums']) {
      const source = song.instruments.patch({ [id]: ctx.input(id) })[id]
      voices[id] = ctx.createBufferSource()
      voices[id].buffer = new Sound({ length: 3 * rate })
      voices[id].buffer.sides[0].fill(1)
      voices[id].connect(source)
      voices[id].start(0)
    }
    const bus = { Choir: song.audioTo(n), Drums: song.destination(1) }
    const heard = (id, from, to) => {
      const others = ctx.players
      ctx.players = [voices[id]]
      const [sound] = ctx.listen(bus[id], from, to, 1)
      ctx.players = others
      return sound
    }
    history.look()
    await transport.play()
    const { start } = transport
    run(start + 0.25)
    for (const back of ['Undo', 'a second Undo']) {
      song.removeMidiTrack(n)
      history.look()
      // The second one comes before the players of the removal have taken over.
      if (back === 'Undo') run(ctx.currentTime + 0.1)
      assert.ok(history.undo())
      if (back === 'Undo') run(ctx.currentTime + 0.1)
    }
    run(start + 1.6)
    // One sample is the rounding of this desk, where a cable and a gain meet at the same time.
    const early = heard('Choir', 0, start + 1.5 - 1 / rate).filter(x => x).length
    assert.ok(early <= 1, early + ' samples before its note')
    assert.ok(heard('Choir', start + 1.51, start + 1.52).every(x => x > 0), 'its note')
    const held = heard('Drums', start + 0.01, start + 1.49)
    assert.ok(held.every(x => x === held[0] && x > 0), 'the note that is held meanwhile')
  })

for (const way of ['Undo', 'Undo with Ping-Pong chosen', 'Undo past Open', 'the same edit'])
  test(way + ' ends a song without Loop that had already passed its new end', async t => {
    const { s, ctx, transport, run, documents, history, attacks } = revisable(t)
    transport.loop = false
    // The choice stays while Loop is off, and then has no say.
    transport.pingPong = way.includes('Ping-Pong')
    const write = length =>
      s.setNotes(1, { length, notes: [0, 8].map(at => ({ at, length: 1, velocity: 90, note: 60 })) })
    write(16)
    history.look()
    if (way === 'Undo past Open') {
      const file = documents.save()
      write(32)
      const longer = documents.save()
      documents.load(file)
      documents.load(longer)
    } else write(32)
    history.look()
    await transport.play()
    // One bar lasts 2 s. This is half a second into the second one.
    run(transport.start + 2.495)
    if (way === 'the same edit') write(16)
    else assert.ok(history.undo())
    await settle()
    const { state, position } = transport.describe()
    assert.deepEqual([state, position], ['stopped', 0])
    assert.deepEqual(attacks(1), { clicks: [], sent: [] })
  })

// An edit takes a few milliseconds to cross from the old sound to the new one. An
// attack in there would sound in part from both, while MIDI sends one of them.
for (const place of ['between two sixteenths', 'delayed', 'with swing', 'in a strum'])
  for (const change of ['another velocity', 'erase and add'])
    test(`an edit close to a note ${place} gives sound and MIDI the same attack: ${change}`, async t => {
      const { s, song, transport, run, struck, clicks } = desk(t)
      s.clock(120, 16)
      if (place === 'with swing') song.tune({ audioSwing: 40 })
      // Sixteenths, 125 ms each. The notes of the strum are 10 ms apart.
      const strum = [0, 0.08, 0.16, 0.24]
      const write = velocity => {
        if (place === 'delayed') return s.setStep(1, 5, { note: 60, velocity, gate: 20, delayMs: 62 })
        const on = place === 'with swing' ? [5] : place === 'in a strum' ? strum.map(at => 4.5 + at) : [4.5]
        const notes = velocity ? on.map((at, i) => ({ at, length: 0.5, note: 60 + i, velocity })) : []
        s.setNotes(1, { length: 16, notes })
      }
      // Another velocity in every round, so that each attack tells when it was written.
      const velocity = round => (change === 'erase and add' && round % 2 ? 0 : 40 + round)
      write(velocity(0))
      await transport.play()
      const { start } = transport
      const rounds = 24
      const first = place === 'with swing' ? s.stepTime(5) : 0.5625
      for (let round = 1; round < rounds; round++) {
        // From 50 ms before the attack to the attack itself.
        run(start + round * 2 + first - 0.052 + round * 0.00217)
        write(velocity(round))
      }
      run(start + rounds * 2)
      // A note can be added too late for its attack. MIDI then sends it at the handover, and it is held from there.
      const due = clicks(rounds * 2)
      const sent = struck().filter(([at]) => at < rounds * 2)
      const late = sent.filter(([at]) => !due.some(([click]) => Math.abs(click - at) < 2.5 / rate))
      for (const [at] of late) assert.equal(velocity(Math.floor(at / 2) - 1), 0, 'Nothing else comes late')
      agree(due, sent.filter(hit => !late.includes(hit)))
      for (const [at, level] of due) {
        const round = Math.floor(at / 2)
        assert.ok([velocity(round), velocity(round - 1)].includes(Math.round(level)), `${level} in round ${round}`)
      }
    })

// Too many attacks in a row for a whole fade of 6 ms between two of them. Every output
// still has to change at the same moment, between the same two notes.
for (const [title, count, gap] of [
  ['five notes', 5, 1 / 16],
  ['many notes', 24, 1 / 16],
  ['notes 2 ms apart', 60, 1 / 62.5],
  ['uneven notes', 24, 1 / 19],
])
  test('sound and MIDI change between the same two notes of a dense strum: ' + title, async t => {
    const { s, transport, run, struck, clicks } = desk(t)
    s.clock(120, 16)
    // Another velocity in every round, so that each attack tells when it was written.
    const write = round =>
      s.setNotes(1, {
        length: 16,
        // Offsets in sixteenths, 125 ms each. The strum starts at 562.5 ms.
        notes: Array.from({ length: count }, (_, i) => ({ at: 4.5 + i * gap, length: 0.5, note: 30 + i, velocity: 40 + round })),
      })
    write(0)
    await transport.play()
    const { start } = transport
    const rounds = 16
    for (let round = 1; round < rounds; round++) {
      // From 66 ms before the first note on, 5.3 ms later in each round.
      run(start + round * 2 + 0.4965 + round * 0.0053)
      write(round)
    }
    run(start + rounds * 2)
    const sound = clicks(rounds * 2)
    assert.equal(sound.length, count * rounds)
    agree(sound, struck().filter(([at]) => at < rounds * 2))
    // First the notes from before the edit, then those from after it, and none in between.
    const levels = sound.map(([, level]) => Math.round(level))
    assert.deepEqual(levels, levels.toSorted((a, b) => a - b))
    for (const [i, level] of levels.entries())
      assert.ok([39, 40].includes(level - Math.floor(i / count)), `${level} in round ${Math.floor(i / count)}`)
  })

test('an edit never fades back into the last note of a strum when the widest gap comes too late', async t => {
  // The search looks 32 ms ahead of the edit. The strum of 32 ms ends inside it, and the
  // long gap after its last note begins past it. Try each millisecond before the strum.
  const { s, transport, run, struck, clicks } = desk(t)
  s.clock(120, 16)
  const write = round =>
    s.setNotes(1, {
      length: 16,
      // Nine notes, 0.032 sixteenths or 4 ms apart, from 562.5 ms on.
      notes: Array.from({ length: 9 }, (_, i) => ({ at: 4.5 + i * 0.032, length: 0.5, note: 50 + i, velocity: 40 + round })),
    })
  write(0)
  await transport.play()
  const { start } = transport
  const rounds = 24
  for (let round = 1; round < rounds; round++) {
    run(start + round * 2 + 0.5165 + round * 0.001)
    write(round)
  }
  run(start + rounds * 2)
  const sound = clicks(rounds * 2)
  assert.equal(sound.length, 9 * rounds)
  agree(sound, struck().filter(([at]) => at < rounds * 2))
})

test('a MIDI fader sweep updates the gates without copying the static playback desk', t => {
  const song = new api.MusicProject()
  t.after(() => song.close())
  const s = song.sequence
  song.receive('Wf33', 0)
  song.receive('Drums', 1)
  s.setStep(1, 1, { note: 59, velocity: 88 })
  const first = song.playbackFrame(1)
  const sample = t.mock.method(song, 'sampleFrame')
  let edits = 0
  song.addEventListener('change', () => edits++)
  for (let i = 0; i < 24; i++) {
    s.setChannel(1, { volume: 20 + i, pan: 104 + i })
    song.playbackFrame(1 + i * .02)
  }
  assert.equal(edits, 24)
  assert.equal(sample.mock.callCount(), 0)
  assert.ok(song.playbackFrame(1.5) === first)
  assert.equal(song.frame(0).audioMixDrumsPan, 100)
  s.hold([{ channel: 1, field: 'pan', value: 0 }])
  assert.ok(song.playbackFrame(1.52) === first)
  assert.equal(song.frame(0).audioMixDrumsPan, -100)
  s.hold([])
  s.setStep(1, 1, { velocity: 96 })
  const afterNotes = song.playbackFrame(1.54)
  assert.ok(afterNotes !== first)
  song.tune({ audioLevel: 37 })
  assert.equal(song.playbackFrame(1.56).audioLevel, 37)
  const offline = song.playbackFrame(1.58, true)
  s.setChannel(1, { pan: 64 })
  assert.ok(song.playbackFrame(1.6, true) !== offline)
  const live = song.playbackFrame(1.62)
  song.chain.held = () => new Map()
  s.setChannel(1, { pan: 65 })
  assert.ok(song.playbackFrame(1.64) !== live)
})

test('a song that nothing moves shares one frame between updates, also with a modulation app switched off', async t => {
  // Each new frame copies about 30,000 values. With LFO Studio switched off that took 35 ms
  // an update, longer than the update lasts.
  const project = new api.MusicProject()
  t.after(() => project.close())
  const plain = ({ ...frame }) => frame
  const route = { key: `audioMix${project.addAudioTrack()}Pan`, bit: 1, amount: .5 }
  for (const [name, off, routed] of [['all apps on', [], false], ['LFO Studio off', ['lfo'], true], ['all apps off', ['lfo', 'sensor', 'octopus'], true]]) {
    if (routed && !Object.keys(project.settings.routes).length) project.route(route)
    project.bypassedApps = off
    for (const offline of [false, true]) {
      const first = project.playbackFrame(1, offline), message = name + (offline ? ', export' : ', playback')
      assert.equal(project.playbackFrame(1.02, offline), first, message)
      assert.deepEqual(plain(project.frame(1.02, offline, true)), plain(first), message + ' plays the same values')
      // A caller of frame() may write to its result, and the song must not notice.
      const own = project.frame(1.02, offline, true)
      own.audioLevel = 3
      assert.notEqual(project.playbackFrame(1.04, offline).audioLevel, 3, message)
      project.tune({ audioLevel: project.settings.audioLevel === 40 ? 41 : 40 })
      const next = project.playbackFrame(1.06, offline)
      assert.notEqual(next, first, message + ' after an edit')
      assert.equal(next.audioLevel, project.settings.audioLevel)
    }
  }
  assert.deepEqual(Object.keys(project.settings.routes), [route.key], 'the connection is kept')
  project.bypassedApps = []
  assert.notEqual(project.playbackFrame(1.1), project.playbackFrame(1.4), 'an LFO moves the dial again')
  assert.notEqual(project.playbackFrame(1.1)[route.key], project.playbackFrame(1.4)[route.key])
  assert.equal(project.settings[route.key], 0, 'and never the song')
})

test('editing a second instrument on one channel invalidates the sound while keeping the scene', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  s.clock(180, 8)
  s.setStep(2, 1, { note: 59, velocity: 88 })
  const original = 'onewave', copy = 'onewave~1'
  for (const [id, level] of [[original, 20], [copy, 40]]) {
    s.editChain(2, { add: id })
    s.editChain(2, { configure: id, patch: { level } })
  }
  await transport.play()
  run(transport.start + .1)
  const scene = song.settings
  const voice = parts => parts.voices.find(p => p.channel === 2 && p.source === 'Synth').buffer
  const edit = change => {
    const prior = voice(transport.rendered)
    const version = s.performanceVersion
    s.editChain(2, change)
    run(ctx.currentTime + .09)
    assert.ok(s.performanceVersion > version)
    assert.ok(song.settings === scene)
    const now = voice(transport.rendered)
    const fresh = voice(api.renderParts(song, true))
    sameBuffer(now, fresh)
    return now.getChannelData(0).some((sample, i) => sample !== prior.getChannelData(0)[i])
  }
  assert.ok(edit({ configure: copy, patch: { level: 55 } }))
  assert.equal(s.chain(2).patches[original].level, 20)
  assert.ok(edit({ bypass: original, off: true }))
  assert.ok(edit({ configure: copy, patch: { level: 30 } }))
  assert.equal(edit({ remove: original }), false)
  assert.equal(s.chain(2).patches[copy].level, 30)
})

test('a retained feedback frame keeps its own clock on the return pass', t => {
  const song = new api.MusicProject()
  t.after(() => song.close())
  song.audio.enabled = true
  song.connect('rateA', 1, true)
  song.connect('audioMixFallsPan', 1, true)
  let heard
  song.audio.updateScene = (_paused, frame) => { heard = frame }
  song.update(.26, .02)
  song.update(.50, .02)
  const retained = heard
  const clock = structuredClone(heard.lfoClock)
  assert.ok(Object.hasOwn(retained, 'lfoClock'))
  for (const time of [.52, .30]) {
    song.update(time, .02)
    assert.equal(heard.lfoClock.time, time)
    assert.deepEqual(retained.lfoClock, clock)
  }
})

test('a tiled instrument renders the extra frame after changing the number of bars', t => {
  const { song, s } = desk(t)
  song.receive('Wf33', 0)
  s.clock(180, 8)
  s.setBars(1)
  s.editChain(2, { add: 'onewave' })
  s.setStep(2, 1, { note: 60, velocity: 100 })
  assert.equal(synth(api.renderParts(song, true), 2).length, 32000)
  s.setBars(5)
  assert.equal(Math.ceil(s.seconds / 5 * rate), 32001)
  const cold = new api.MusicProject()
  t.after(() => cold.close())
  cold.receive('Wf33', 0)
  cold.sequence.replaceFrom(s)
  checkStereo(synth(api.renderParts(song, true), 2), synth(api.renderParts(cold, true), 2))
})

test('a failed local Warp edit pauses instead of leaving the old score running', async t => {
  const { song, s, transport, ctx, run } = desk(t)
  song.receive('Wf33', 0)
  s.clock(120, 16)
  s.editChain(2, { add: 'onewave' })
  s.setStep(2, 1, { note: 60, velocity: 90 })
  await transport.play()
  assert.ok(transport.playing, transport.error)
  run(transport.start + .1)
  t.mock.method(api.deviceBank.get('onewave'), 'render', () => {
    throw Error('Warp · WebAssembly SIMD setup failed')
  })
  s.editChain(2, { configure: 'onewave', patch: { mode: 0, warp: 4, warpTarget: 85 } })
  assert.doesNotThrow(() => run(ctx.currentTime + .15))
  assert.equal(transport.playing, false)
  assert.match(transport.error, /Warp .* SIMD setup failed/)
  assert.equal(transport.rendered, undefined)
})

test('a Warp failure during a drum worker handover pauses both channels', async t => {
  const { s, transport, play, advance, change } = backgroundDesk(t)
  s.editChain(3, { add: 'onewave' })
  s.setStep(3, 1, { note: 61, velocity: 92 })
  const worker = await play()
  change(63)
  advance()
  assert.equal(worker.jobs.length, 1)
  t.mock.method(api.deviceBank.get('onewave'), 'render', () => {
    throw Error('Warp · WebAssembly SIMD search failed')
  })
  s.editChain(3, { configure: 'onewave', patch: { mode: 0, warp: 4, warpTarget: 80 } })
  assert.doesNotThrow(() => worker.complete())
  assert.equal(transport.playing, false)
  assert.match(transport.error, /Warp .* SIMD search failed/)
  assert.equal(transport.rendered, undefined)
})

test('carried laps reuse only matching instrument takes across live edits', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  s.clock(180, 8)
  for (const channel of [2, 3]) {
    s.editChain(channel, { add: 'legowelt' })
    s.editChain(channel, { add: 'bufferbend' })
    s.editChain(channel, { configure: 'bufferbend', patch: { amount: 55 } })
    s.setStep(channel, 1, { note: 36, velocity: 97 })
    s.setStep(channel, 8, { note: 37, velocity: 88, delayMs: 180 })
  }
  await transport.play()
  run(transport.start + .1)
  const voice = (n, parts = transport.rendered) =>
    parts.voices.find(p => p.channel === n && p.source === 'Synth')
  assert.ok(transport.rendered.last > 0, 'the delayed attacks require another lap')
  const edit = (change, changed) => {
    const old = [voice(2), voice(3)]
    change()
    run(ctx.currentTime + .09)
    const cold = api.renderParts(song, true)
    for (const n of [2, 3]) {
      const played = voice(n), expected = voice(n, cold)
      assert.equal(played.buffer === old[n - 2].buffer, n !== changed, 'reuse MIDI ' + n)
      assert.notEqual(expected.buffer, played.buffer)
      assert.equal(played.prefix, expected.prefix)
      assert.equal(played.opening, expected.opening)
      sameBuffer(played.buffer, expected.buffer)
    }
  }
  edit(() => s.setChannel(2, { pan: 34 }), 2)
  edit(() => s.setStep(3, 8, { velocity: 50 }), 3)
  edit(() => s.setStep(3, 8, { velocity: 88 }), 3)
  edit(() => s.editChain(2, { configure: 'bufferbend', patch: { amount: 60 } }), 2)
  edit(() => s.setStep(4, 1, { note: 61, velocity: 81 }), 0)
})

test('a delayed track reuses unchanged independent passes without losing the opening', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  song.receive('Wf33', 0)
  s.clock(223, 16)
  s.setBars(1)
  for (const n of [2, 3]) {
    s.editChain(n, { add: 'glassfin' })
    s.editChain(n, { add: 'bufferbend' })
    s.editChain(n, { configure: 'bufferbend', patch: { amount: 55 } })
    s.setStep(n, 16, { note: 61, velocity: 100, gate: 80 })
  }
  s.setTrackDelay(3, 95)
  const effect = t.mock.method(api.deviceBank.get('bufferbend'), 'render')
  await transport.play()
  run(transport.start + .1)
  assert.ok(transport.rendered.last > 0)
  const voice = (n, parts) => parts.voices.find(p => p.channel === n && p.source === 'Synth')
  const change = (apply, touched) => {
    effect.mock.resetCalls()
    apply()
    run(ctx.currentTime + .09)
    const calls = effect.mock.calls.map(c => c.arguments[1].channel)
    assert.equal(calls.includes(2), touched, 'only a change to MIDI 2 requires its effect')
    const fresh = api.renderParts(song, true)
    for (const n of [2, 3]) {
      const now = voice(n, transport.rendered)
      const cold = voice(n, fresh)
      assert.equal(now.opening, cold.opening)
      assert.equal(now.prefix, cold.prefix)
      sameBuffer(now.buffer, cold.buffer)
    }
  }
  change(() => s.setStep(3, 16, { velocity: 50 }), false)
  change(() => s.setChannel(2, { pan: 28 }), true)
  change(() => s.setTrackDelay(2, 96), true)
  change(() => s.setTrackDelay(3, 0), true)
  change(() => s.setTrackDelay(2, 0), true)
})

for (const action of ['play', 'edit again', 'resize', 'stop', 'fail']) {
  test('a long render with a frozen audio timestamp waits for the device before booking · ' + action, async t => {
    const { song, s, ctx, transport, run } = desk(t)
    s.clock(120, 16)
    s.setStep(1, 1, { note: 64, velocity: 91 })
    await transport.play()
    run(transport.start + .1)
    const initial = transport.playingVersion
    const started = ctx.currentTime
    let elapsed = 0
    t.mock.method(performance, 'now', () => ctx.currentTime * 1000 + elapsed)
    const render = transport.renderFrom.bind(transport)
    t.mock.method(transport, 'renderFrom', (...args) => {
      const result = render(...args)
      elapsed += 500
      return result
    })
    s.setStep(1, 1, { note: 65, velocity: 90 })
    clearTimeout(transport.pending)
    transport.applyEdit()
    assert.equal(transport.playingVersion, initial)
    assert.notEqual(transport.pending, undefined)
    const booked = []
    const install = transport.installEdit.bind(transport)
    t.mock.method(transport, 'installEdit', (context, parts) => {
      booked.push(parts.revision)
      if (action === 'fail') throw Error('test edit could not start')
      return install(context, parts)
    })
    if (action === 'stop') transport.stop()
    if (action === 'edit again') s.setStep(1, 1, { note: 66, velocity: 99 })
    if (action === 'resize') s.setBars(2)
    ctx.currentTime = started + .5
    run(ctx.currentTime + .05)
    if (action === 'stop') assert.deepEqual(booked, [])
    else assert.deepEqual(booked, [s.performanceVersion])
    if (action === 'fail') assert.match(transport.error, /test edit could not start/)
    if (action === 'stop' || action === 'fail') assert.equal(transport.playing, false)
    else {
      assert.equal(transport.playingVersion, s.performanceVersion)
      assert.ok(transport.stopVoice.change >= started + .5)
    }
    assert.equal(transport.pending, undefined)
    assert.equal(song.audio, ctx)
  })
}

// A render that takes longer than the lead waits one turn for the device clock.
// Until then the song still plays the render before it.
async function waitingForTheDevice(t, prepare = () => {}) {
  const f = desk(t)
  const { song, s, ctx, transport, run } = f
  s.clock(120, 16)
  song.receive('Wf33', 1)
  s.setStep(1, 1, { note: 64, velocity: 91 })
  prepare(song)
  await transport.play()
  run(transport.start + .1)
  let elapsed = 0
  t.mock.method(performance, 'now', () => ctx.currentTime * 1000 + elapsed)
  const tunings = []
  const render = transport.renderFrom.bind(transport)
  t.mock.method(transport, 'renderFrom', (...args) => {
    const parts = render(...args)
    tunings.push([song.receiver.tuning, parts])
    elapsed += 500
    return parts
  })
  song.receiver.tuneA(442)
  clearTimeout(transport.pending)
  transport.applyEdit()
  assert.equal(tunings.length, 1)
  assert.notEqual(transport.rendered, tunings[0][1], 'the edit is not placed yet')
  return { ...f, tunings }
}

test('a second tuning of a modulated WF-33 is heard when the first still waits for the device', async t => {
  const { song, ctx, transport, run, tunings } = await waitingForTheDevice(t, song => song.connect('audioWf33X', 1, true))
  assert.equal(song.receiverPatch, undefined, 'a modulated patch has nothing to compare')
  song.receiver.tuneA(450)
  run(ctx.currentTime + .2)
  const [tuning, parts] = tunings.at(-1)
  assert.equal(tuning, 450)
  assert.equal(transport.rendered, parts)
})

test('a loop moved while an edit waits for the device plays that edit, not the sound before it', async t => {
  const { song, transport, tunings } = await waitingForTheDevice(t)
  assert.ok(song.receiverPatch)
  transport.setLoopRange({ start: 0, length: 8 })
  const [tuning, parts] = tunings.at(-1)
  assert.equal(tunings.length, 2)
  assert.equal(tuning, 442)
  assert.equal(transport.rendered, parts)
})

function compareFresh(t, song, parts, channels) {
  const fresh = new api.MusicProject()
  t.after(() => fresh.close())
  fresh.receive('Wf33', 0)
  fresh.sequence.replaceFrom(song.sequence)
  const cold = api.renderParts(fresh, true)
  for (const channel of channels) {
    const voice = mix => mix.voices.find(p => p.channel === channel && p.source === 'Synth')
    const live = voice(parts), expected = voice(cold)
    assert.equal(live.prefix, expected.prefix)
    assert.equal(live.opening, expected.opening)
    sameBuffer(live.buffer, expected.buffer)
  }
}

test('delayed lap keeps its repeating pass when a different channel changes', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  song.receive('Wf33', 0)
  s.clock(223, 16)
  s.setBars(1)
  for (const channel of [2, 3]) {
    s.editChain(channel, { add: 'glassfin' })
    s.editChain(channel, { add: 'bufferbend' })
    s.setStep(channel, 1, { note: 61, velocity: 90 })
    s.setStep(channel, 16, { note: 63, velocity: 85 })
  }
  s.setTrackDelay(3, 94)
  await transport.play()
  run(transport.start + .1)
  const repeat = () => transport.rendered.singles.find(p => p.channel === 3 && p.source === 'Synth').buffer
  const prior = repeat()
  s.setChannel(2, { pan: 31 })
  run(ctx.currentTime + .09)
  assert.equal(repeat() === prior, true)
  compareFresh(t, song, transport.rendered, [2, 3])
  s.setStep(3, 16, { velocity: 77 })
  run(ctx.currentTime + .09)
  assert.equal(repeat() === prior, false)
  compareFresh(t, song, transport.rendered, [2, 3])
})

test('delayed lap keeps the opening instrument dry through an unrelated edit and pan', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  song.receive('Wf33', 0)
  s.clock(223, 16)
  s.setBars(1)
  s.editChain(2, { add: 'glassfin' })
  s.setStep(2, 1, { note: 61, velocity: 90 })
  s.setStep(3, 16, { note: 65, velocity: 91 })
  s.setTrackDelay(3, 94)
  await transport.play()
  run(transport.start + .1)
  assert.ok(transport.rendered.last > 0)
  const draw = t.mock.method(api.deviceBank.get('glassfin'), 'render')
  s.setStep(3, 16, { velocity: 78 })
  run(ctx.currentTime + .09)
  assert.equal(draw.mock.callCount(), 0)
  run(transport.start + s.seconds + .1)
  s.setChannel(2, { pan: 34 })
  run(ctx.currentTime + .09)
  assert.equal(draw.mock.callCount(), 0)
  compareFresh(t, song, transport.rendered, [2])
})

test('a delayed loop can prepare the steady voice in a worker without publishing an old edit', async t => {
  const { s, song, transport, play, advance } = backgroundDesk(t)
  song.receive('Wf33', 0)
  s.clock(223, 16)
  s.setBars(1)
  // Start with one job even on a desk with several worker lanes.
  const worker = await play()
  s.editChain(3, { add: 'glassfin' })
  s.setStep(3, 1, { note: 61, velocity: 90 })
  s.setStep(3, 16, { note: 64, velocity: 88 })
  const original = transport.rendered
  assert.equal(original.last, 0)
  s.setTrackDelay(3, 94)
  advance(.09)
  assert.deepEqual(worker.jobs[0]?.jobs.map(job => job.channel), [3])
  assert.equal(transport.rendered, original)
  worker.complete()
  advance(.09)
  assert.ok(transport.rendered.last > 0)
  assert.equal(transport.playingVersion, s.performanceVersion)
  compareFresh(t, song, transport.rendered, [2, 3])
  const old = transport.playingVersion
  s.setStep(3, 16, { velocity: 75 })
  advance(.09)
  assert.deepEqual(worker.jobs[0]?.jobs.map(job => job.channel), [3])
  s.setStep(3, 16, { velocity: 89 })
  advance(.09)
  worker.complete()
  assert.equal(transport.playingVersion, old)
  worker.complete()
  advance(.09)
  assert.equal(transport.playingVersion, s.performanceVersion)
  compareFresh(t, song, transport.rendered, [2, 3])
  s.setChannel(3, { pan: 30 })
  advance(.09)
  assert.equal(worker.jobs.length, 1)
  transport.stop()
  worker.complete()
  assert.equal(transport.rendered, undefined)
})

test('removing the first delay while its worker is busy never installs a split loop', async t => {
  const { s, song, transport, play, advance } = backgroundDesk(t)
  song.receive('Wf33', 0)
  s.clock(223, 16)
  s.setBars(1)
  const worker = await play()
  const initial = transport.rendered
  assert.equal(initial.last, 0)
  s.editChain(3, { add: 'glassfin' })
  s.setStep(3, 1, { note: 61, velocity: 98 })
  s.setStep(3, 16, { note: 65, velocity: 92 })
  s.setTrackDelay(3, 94)
  advance(.09)
  assert.deepEqual(worker.jobs[0]?.jobs.map(job => job.channel), [3])
  s.setTrackDelay(3, 0)
  s.setStep(3, 16, { velocity: 60 })
  advance(.09)
  worker.complete()
  assert.equal(transport.rendered, initial)
  assert.deepEqual(worker.jobs[0]?.jobs.map(job => job.channel), [3])
  worker.complete()
  advance(.09)
  assert.equal(transport.playingVersion, s.performanceVersion)
  assert.equal(transport.rendered.last, 0)
  compareFresh(t, song, transport.rendered, [2, 3])
})
