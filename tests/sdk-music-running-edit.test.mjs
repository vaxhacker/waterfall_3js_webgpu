// Edits that change the length of the cycle, and recalls inside a longer cycle,
// while the song plays. The sound must go on, and it must agree with the MIDI.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bundle, desk as open, rate, Sound } from './transport/sound-desk.mjs'

const api = await bundle(`
  export { LoopClock, songTime } from '@waterfallmusic/sdk/loop-clock'
  export { MusicProject } from '@waterfallmusic/sdk/project'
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
    const pan = 'audioMixFallsPan'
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
        near(frame.lfoClock.cycles[index], expected.lfoClock.cycles[index], 1e-8)
      }
      // Reading another part of the score must not rewind either clock.
      song.frame(0)
    }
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

test('Ping-Pong returns to the same feedback phase on either side of 30 seconds', t => {
  const song = new api.MusicProject()
  t.after(() => song.close())
  song.sequence.clock(120, 16)
  song.sequence.setBars(16)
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
      for (const side of [0, 1]) assert.deepEqual(copy.getChannelData(side), voice(n).getChannelData(side))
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
