import assert from 'node:assert/strict'
import { test } from 'node:test'
import { constellation, mixerBuses, MusicDocuments, MusicProject, MusicScript, MusicTransport, StepSequence } from './midi/workstation.mjs'

// Bringing a removed track back must never cost anything done since.
function desk(t, midi = 0, audio = 0) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => {
    transport.close()
    project.close()
  })
  const docs = new MusicDocuments(project, transport)
  const strips = Array.from({ length: audio }, () => project.addAudioTrack())
  for (let i = 0; i < midi; i++) {
    const n = project.addMidiTrack()
    if (!audio) project.routeAudio(n, 'off', false)
  }
  return { p: project, s: project.sequence, docs, transport, strips }
}

test('a track whose loop no longer fits stays removed, says why and can return later', t => {
  const { p, s, docs } = desk(t, 2)
  s.setStep(1, 1, { note: 60, velocity: 90, bar: 5 })
  p.removeMidiTrack(1)
  s.setStep(2, 1, { note: 62, velocity: 90, bar: 4 })
  const before = docs.save()
  assert.equal(p.undoRemoveTrack(), false)
  assert.match(p.undoProblem, /^MIDI 01 · PX-24XXL cannot come back yet\. .*16 bars/)
  assert.equal(docs.save(), before)
  assert.equal(p.removedTrack, 'MIDI 01 · PX-24XXL')
  s.setStep(2, 1, { note: 62, velocity: 90, bar: 1 })
  assert.equal(p.undoRemoveTrack(), true)
  assert.equal(p.undoProblem, undefined)
  assert.equal(s.steps(1)[0].bar, 5)
  assert.doesNotThrow(() => docs.load(docs.save()))
})

test('a listener that refills the slot at once keeps its own notes', t => {
  const { p, s } = desk(t, 1)
  s.setStep(1, 1, { note: 40, velocity: 90 })
  const labels = []
  p.addEventListener('tracks', () => labels.push(p.removedTrack))
  p.addEventListener('tracks', () => {
    if (p.tracks.midi.length) return
    p.addMidiTrack()
    s.setStep(1, 1, { note: 77, velocity: 90 })
  })
  p.removeMidiTrack(1)
  assert.equal(labels[0], 'MIDI 01 · PX-24XXL', 'The removal is already on offer when listeners hear of it')
  assert.equal(p.undoRemoveTrack(), false)
  assert.equal(s.steps(1)[0].note, 77)
})

test('a script that writes into a removed slot owns it', t => {
  const { p, s, transport } = desk(t, 1)
  s.setStep(1, 1, { note: 40, velocity: 90 })
  p.removeMidiTrack(1)
  new MusicScript(p, transport).run('step(1, 1, {note:77, velocity:90})')
  assert.deepEqual(p.tracks.midi, [1])
  assert.equal(p.undoRemoveTrack(), false)
  assert.equal(s.steps(1)[0].note, 77)
})

test('layers come back in their order, with or without a change of main channel', t => {
  const { p, s, docs } = desk(t, 4)
  s.setTrack(1, { ...s.track(1), channel: 2 })
  s.setLayers(1, [1])
  s.setLayers(4, [2, 3])
  const before = docs.save()
  p.removeMidiTrack(2)
  p.undoRemoveTrack()
  assert.equal(docs.save(), before)
  p.removeMidiTrack(2)
  s.setLayers(4, [3, 1])
  p.undoRemoveTrack()
  assert.deepEqual(s.layerChannels(4), [3, 1, 2], 'A later edit keeps its order')
})

test('links never reach a new track that took an old number', t => {
  const { p, s, strips: [a, b, c] } = desk(t, 3, 4)
  s.setRouting(1, { to: 2 })
  p.routeAudio(3, b, false)
  p.routeStrip(a, b)
  p.removeMidiTrack(2)
  p.removeMidiTrack(1)
  assert.equal(p.addMidiTrack(), 1)
  p.undoRemoveTrack()
  assert.deepEqual(p.tracks.midi, [1, 2, 3])
  assert.deepEqual(s.routing(1), {})
  p.removeAudioTrack(b)
  p.removeAudioTrack(a)
  assert.equal(p.addAudioTrack(), a)
  p.removeMidiTrack(3)
  p.addMidiTrack()
  p.undoRemoveTrack()
  assert.ok(p.tracks.audio.includes(b) && p.tracks.audio.includes(c))
  assert.deepEqual(p.submix, {})
  assert.notEqual(p.audioTo(3), b)
})

test('one link that would feed back does not cost the others', t => {
  const { p, s, strips: [a, b, c, d] } = desk(t, 4, 4)
  p.routeStrip(a, b)
  p.routeStrip(b, c)
  p.routeStrip(d, b)
  p.removeAudioTrack(b)
  p.routeStrip(c, a)
  p.undoRemoveTrack()
  assert.deepEqual(p.submix, { [b]: c, [c]: a, [d]: b })
  s.setRouting(1, { to: 2 })
  s.setRouting(2, { to: 3 })
  s.setRouting(4, { to: 2 })
  p.removeMidiTrack(2)
  s.setRouting(3, { to: 1 })
  p.undoRemoveTrack()
  assert.deepEqual([1, 2, 3, 4].map(n => s.routing(n).to), [undefined, 3, 1, 2])
})

test('removing a track is not a step in the sampler history', t => {
  const { p, s } = desk(t, 1)
  const { sampler } = p
  s.setStep(1, 1, { note: 40, velocity: 90 })
  sampler.route({ baseNote: 40 })
  sampler.route({ channel: 1 })
  sampler.route({ baseNote: 50 })
  sampler.undo()
  assert.ok(sampler.canRedo)
  p.removeMidiTrack(1)
  assert.equal(sampler.routing.channel, 0)
  assert.ok(sampler.canRedo)
  sampler.redo()
  assert.deepEqual([sampler.routing.channel, sampler.routing.baseNote], [0, 50])
  assert.deepEqual(p.tracks.midi, [], 'Sampler history never recreates a removed track')
  sampler.route({ keyPad: 2 })
  assert.equal(p.undoRemoveTrack(), true)
  assert.deepEqual({ ...sampler.routing }, { channel: 1, baseNote: 50, keyPad: 2 })
  assert.equal(s.steps(1)[0].note, 40)
})

test('the sampler never moves to a new track that took an old number', t => {
  const { p, docs } = desk(t, 1)
  const { sampler } = p
  sampler.route({ channel: 1 })
  p.removeMidiTrack(1)
  assert.equal(p.addMidiTrack(), 1)
  assert.equal(sampler.routing.channel, 0)
  p.removeMidiTrack(1)
  p.undoRemoveTrack()
  assert.equal(sampler.routing.channel, 0, 'The track that returned never had the sampler')
  sampler.route({ channel: 1 })
  sampler.undo()
  assert.equal(sampler.routing.channel, 0, 'An older step names the first track')
  sampler.redo()
  assert.equal(sampler.routing.channel, 1)
  const before = docs.save()
  p.removeMidiTrack(1)
  p.undoRemoveTrack()
  assert.equal(docs.save(), before)
})

test('a song brings its own sampler input and leaves the pads alone', t => {
  const { p, docs } = desk(t, 1)
  const { sampler } = p
  sampler.loadBuffer(1, { length: 4, sampleRate: 48000, numberOfChannels: 1, getChannelData: () => new Float32Array(4) })
  sampler.route({ channel: 1, baseNote: 48 })
  // The one edit that Undo takes back after the other song has opened.
  sampler.route({ keyPad: 2 })
  const other = desk(t, 2)
  other.s.setStep(1, 1, { note: 50, velocity: 90 })
  const mine = docs.save()
  p.removeMidiTrack(1)
  docs.load(other.docs.save())
  p.removeMidiTrack(1)
  p.undoRemoveTrack()
  assert.equal(sampler.routing.channel, 0)
  assert.equal(docs.save(), other.docs.save())
  assert.equal(sampler.routing.keyPad, 2)
  sampler.undo()
  assert.equal(sampler.routing.channel, 0, 'A step from the last song does not reach into this one')
  assert.ok(sampler.pad(1))
  docs.load(mine)
  assert.deepEqual({ ...sampler.routing }, { channel: 1, baseNote: 48, keyPad: 0 })
  // A song that uses the same input adds no step either.
  sampler.route({ keyPad: 3 })
  other.p.sampler.route({ channel: 1 })
  docs.load(other.docs.save())
  sampler.undo()
  assert.deepEqual({ ...sampler.routing }, { channel: 1, baseNote: 48, keyPad: 0 })
})

test('opening a song is not a sampler edit', t => {
  const other = desk(t, 3)
  other.p.sampler.route({ channel: 3 })
  const song = other.docs.save()

  const fresh = desk(t)
  fresh.docs.load(song)
  assert.equal(fresh.p.sampler.routing.channel, 3)
  assert.equal(fresh.p.sampler.canUndo, false, 'Undo would take the input away again')

  // The pads keep their own steps, before and after. None of them moves the input.
  const { p, docs } = desk(t, 1)
  const { sampler } = p
  sampler.route({ channel: 1 })
  sampler.route({ baseNote: 40 })
  sampler.route({ baseNote: 50 })
  sampler.undo()
  docs.load(song)
  const seen = [{ ...sampler.routing }]
  sampler.redo()
  seen.push({ ...sampler.routing })
  assert.equal(sampler.canRedo, false)
  while (sampler.canUndo) {
    sampler.undo()
    seen.push({ ...sampler.routing })
  }
  assert.deepEqual(seen, [40, 50, 40, 36, 36].map(baseNote => ({ channel: 3, baseNote, keyPad: 0 })))

  // A choice of the player still is a step, back to the input of this song.
  sampler.route({ channel: 2 })
  sampler.undo()
  assert.equal(sampler.routing.channel, 3)
})

test('a sampler switched off after its track was removed stays off', t => {
  const { p } = desk(t, 1)
  p.sampler.route({ channel: 1 })
  p.removeMidiTrack(1)
  p.sampler.route({ channel: 0 })
  p.undoRemoveTrack()
  assert.equal(p.sampler.routing.channel, 0)
})

test('a device goes off with its track and comes back as it was, unless somebody switched it since', t => {
  const { p } = desk(t, 1)
  const [{ id }] = p.constellationTriggers()
  p.routeTrigger(id, 1)
  p.setConstellation({ ...p.constellation, [id]: { ...p.constellation[id], on: true } })
  p.removeMidiTrack(1)
  assert.equal(p.constellation[id].on, false, 'Without its notes it would follow the clock')
  p.undoRemoveTrack()
  assert.equal(p.constellation[id].on, true)
  assert.equal(p.constellationTriggers().find(slot => slot.id === id).channel, 1)
  const power = on => p.setConstellation({ ...p.constellation, [id]: { ...p.constellation[id], on } })
  power(false)
  p.removeMidiTrack(1)
  power(true)
  p.undoRemoveTrack()
  assert.equal(p.constellation[id].on, true)
})

test('a strip leaves nothing behind, and brings back its own effects only', t => {
  const { p, docs, strips: [a, b] } = desk(t, 0, 2)
  p.tune({
    [`audioTone${a}Model`]: 1,
    effectChains: { [a]: ['Reverb', 'EQ'], [b]: ['Gate'] },
  })
  const before = docs.save()
  p.removeAudioTrack(a)
  assert.equal(p.settings[`audioTone${a}Model`], 0)
  assert.deepEqual(p.settings.effectChains, { [b]: ['Gate'] })
  p.undoRemoveTrack()
  assert.equal(docs.save(), before)
  p.removeAudioTrack(a)
  p.tune({ effectChains: { [b]: ['Comb'] } })
  p.undoRemoveTrack()
  assert.deepEqual(p.settings.effectChains, { [a]: ['Reverb', 'EQ'], [b]: ['Comb'] })
})

test('the newest routing edits can still be undone after a track returns', t => {
  const { p, s, strips: [a, b, c] } = desk(t, 3, 4)
  p.routeStrip(c, a)
  p.removeAudioTrack(a)
  p.routeStrip(b, c)
  p.undoRemoveTrack()
  assert.deepEqual(p.submix, { [b]: c, [c]: a })
  assert.ok(p.canUndoSubmix)
  p.undoSubmix()
  assert.deepEqual(p.submix, { [c]: a })
  s.setRouting(3, { to: 1 })
  p.removeMidiTrack(1)
  s.setRouting(2, { to: 3 })
  p.undoRemoveTrack()
  assert.ok(s.canUndoRouting)
  s.undoRouting()
  assert.deepEqual([1, 2, 3].map(n => s.routing(n).to), [undefined, undefined, 1])
  p.routeAudio(2, b)
  p.removeMidiTrack(1)
  p.routeAudio(2, c)
  p.undoRemoveTrack()
  p.undoInput()
  assert.equal(p.audioTo(2), b)
})

test('listeners hear about a restored track once, with its connections in place', t => {
  const { p, s, strips: [a] } = desk(t, 3, 1)
  s.setStep(1, 1, { note: 40, velocity: 90 })
  s.setRouting(1, { to: 2 })
  p.receive('Wf33', 1)
  const heard = channel => s.messages().some(e => (e.data?.[0] & 0x0f) === channel - 1 && (e.data[0] & 0xf0) === 0x90)
  assert.equal(heard(2), false, 'The instrument parks the send')
  p.removeMidiTrack(1)
  const seen = []
  const listen = () => seen.push(heard(2))
  s.addEventListener('change', listen)
  p.undoRemoveTrack()
  s.removeEventListener('change', listen)
  assert.ok(seen.length)
  assert.ok(!seen.includes(true), 'The send is parked from the first event')

  for (const n of [1, 2, 3]) p.routeAudio(n, a, false)
  for (const slot of [0, 1]) p.routeClip(slot, a, false)
  p.removeAudioTrack(a)
  const events = []
  for (const type of ['clip-route', 'audio-route', 'gate-change', 'tracks', 'change'])
    p.addEventListener(type, () => events.push([type, p.audioTo(1), p.audioTo(3), p.clipTo(1)]))
  p.undoRemoveTrack()
  assert.deepEqual(events.map(([type]) => type).sort(), ['audio-route', 'change', 'clip-route', 'gate-change', 'tracks'])
  for (const [type, ...routes] of events) assert.deepEqual(routes, [a, a, a], type)
})

test('an invalid Octopus link leaves every arm alone', t => {
  const { p, docs } = desk(t)
  const key = 'audioMixFallsPan'
  p.tune({ octopus: { source: 'octopusInput', targets: [{ key, low: -50, high: 50, at: 50, home: 0, curve: 1 }] } })
  const song = JSON.parse(docs.save())
  const [kept] = song.settings.octopus.targets
  song.settings.octopus.targets = [kept, { ...kept, key: 'audioMood', low: 0, high: 1, home: 0 }]
  assert.throws(() => docs.load(JSON.stringify(song)))
  assert.deepEqual(p.settings.octopus.targets.map(target => target.key), [key])
  song.settings.octopus = { source: 'audioBeatDevil', targets: [kept] }
  assert.throws(() => docs.load(JSON.stringify(song)))
  assert.deepEqual(p.settings.octopus.targets.map(target => target.key), [key])
})

const feed = (source, stage = 'channel') => ({ source, stage, monitor: 'in', armed: false })
/** What a song holds has to open on a new desk and save the same bytes there. */
function reopens(t, text) {
  const { docs, s } = desk(t)
  docs.load(text)
  assert.equal(docs.save(), text)
  s.messages()
}

test('clearChannel returns its undo, with and without PX automation', t => {
  const { s: px } = desk(t, 4)
  for (const s of [new StepSequence(), px]) {
    s.renameChannel(1, 'Lead')
    s.setStep(1, 1, { note: 64, velocity: 101 })
    s.setTrack(2, { channel: 1 })
    s.setLayers(2, [3])
    s.setRouting(1, { to: 3, feed: feed(4) })
    if (s === px) {
      s.setPattern(1, { ...s.pattern(1), on: true, division: 2 })
    }
    const state = () => JSON.stringify([{ ...s.describe(), version: 0 }, s.messages(), [1, 2, 3, 4].map(n => [s.routing(n), s.layerChannels(n)]), s.pattern?.(1)])
    const before = state()
    const undo = s.clearChannel(1)
    assert.equal(typeof undo, 'function')
    assert.equal(s.channelName(1), '')
    assert.notEqual(state(), before)
    if (s === px) assert.equal(s.pattern(1).on, false)
    // An edit elsewhere stays.
    s.renameChannel(4, 'Pad')
    assert.equal(undo(), undefined)
    s.renameChannel(4, '')
    assert.equal(state(), before)
  }
})

test('removing a track never leaves a loop behind', t => {
  const { p, s, docs } = desk(t, 3)
  s.setStep(1, 1, { note: 60, velocity: 90 })
  s.setTrack(1, { channel: 2 })
  s.setRouting(1, { to: 3, feed: feed(3) })
  const before = docs.save()
  p.removeMidiTrack(2)
  // Track 1 plays on its own channel again. That channel feeds the one it listened to.
  assert.equal(s.track(1).channel, 1)
  assert.deepEqual(s.routing(1), { to: 3 })
  assert.ok(s.messages().length)
  reopens(t, docs.save())
  assert.equal(p.undoRemoveTrack(), true)
  assert.equal(docs.save(), before)
})

test('a removal cuts only the input that would feed back', t => {
  const { p, s, docs } = desk(t, 5)
  s.setTrack(1, { channel: 2 })
  s.setTrack(4, { channel: 2 })
  s.setRouting(1, { to: 3, feed: feed(3) })
  s.setRouting(4, { feed: feed(5) })
  p.removeMidiTrack(2)
  assert.equal(s.routing(1).feed, undefined)
  assert.deepEqual(s.routing(4), { feed: feed(5) })
  s.setRouting(1, { to: 3, feed: feed(5) })
  p.undoRemoveTrack()
  assert.deepEqual(s.routing(1), { to: 3, feed: feed(5) }, 'A later choice of input stays')
  assert.deepEqual([s.track(1).channel, s.track(4).channel], [2, 2])
  reopens(t, docs.save())
})

test('undo restores inputs that only fit once the outputs are back', t => {
  const { p, s, docs } = desk(t, 5)
  s.setTrack(1, { channel: 2 })
  s.setTrack(2, { channel: 3 })
  s.setRouting(2, { to: 5, feed: feed(1) })
  s.setRouting(1, { feed: feed(3) })
  s.setRouting(4, { to: 2 })
  const before = docs.save()
  p.removeMidiTrack(2)
  assert.equal(p.undoRemoveTrack(), true)
  assert.equal(docs.save(), before)
  p.removeMidiTrack(2)
  // Now the send from 4 would feed back. The input still fits, once track 1 has left its own channel.
  s.setRouting(5, { to: 4 })
  p.undoRemoveTrack()
  assert.deepEqual(s.routing(4), {})
  assert.deepEqual(s.routing(2), { to: 5, feed: feed(1) })
  assert.equal(s.track(1).channel, 2)
  reopens(t, docs.save())
})

/** The same numbers on every run, so a failure names a network to look at. */
function dice(seed) {
  let a = seed
  const roll = () => {
    a = (a + 0x6d2b79f5) | 0
    let v = Math.imul(a ^ (a >>> 15), 1 | a)
    v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296
  }
  const below = n => Math.floor(roll() * n)
  return { below, pick: list => list[below(list.length)] }
}
const [trigger] = Object.keys(constellation).filter(id => constellation[id].kind === 'modulator' && constellation[id].midi)
/** One random edit. A loop or a repeated destination is refused, which leaves the song alone. */
function scramble({ p, s }, { below, pick }) {
  const { midi, audio } = p.tracks
  const n = pick(midi)
  const bus = pick(audio)
  const edits = [
    () => s.setTrack(n, { channel: pick(midi) }),
    () => s.setLayers(n, midi.filter(() => !below(3))),
    () => s.setRouting(n, { ...s.routing(n), to: pick(midi) }),
    () => s.setRouting(n, { ...s.routing(n), feed: feed(pick(midi), pick(['pre', 'post', 'channel', 'channel-pre'])) }),
    () => s.setRouting(n, { ...s.routing(n), feed: { ...feed(pick(midi)), onStrip: true } }),
    () => p.routeStrip(bus, pick([...audio, 'main', 'sends'])),
    () => p.listenTo(bus, pick(audio), pick(['pre', 'post', 'mixer']), 'in'),
    () => p.routeAudio(n, pick([...audio, 'off'])),
    () => p.routeClip(below(2), pick([...audio, 'off'])),
    () => p.tune({ [`audioMix${bus}Pan`]: below(100) - 50, [`audioMix${bus}TapeA`]: -below(40) }),
    () => p.receive('Wf33', n),
    () => p.sampler.route({ channel: n }),
    () => p.routeTrigger(trigger, n),
    () => s.setStep(n, 1 + below(16), { note: 40 + below(40), velocity: 90 }),
    () => s.renameChannel(n, 'Name ' + below(9)),
  ]
  try {
    pick(edits)()
  } catch (error) {
    assert.ok(error instanceof RangeError || error instanceof TypeError, error.stack)
  }
}

test('random networks survive removal, saving, reopening and undo', t => {
  // MUSIC_NETWORKS=1000 looks further. MUSIC_SEED starts at another network.
  const { MUSIC_NETWORKS: count = 24, MUSIC_SEED: from = 1 } = process.env
  for (let seed = +from; seed < +from + +count; seed++) {
    const random = dice(seed)
    const project = desk(t, 5, 2)
    const { p, s, docs } = project
    for (let i = 0; i < 2; i++) p.renameAudio(3 + random.below(mixerBuses.length - 2), 'Far')
    const check = when => {
      try {
        s.messages()
        docs.inspect(docs.save())
      } catch (error) {
        error.message = 'Network ' + seed + ' ' + when + ' · ' + error.message
        throw error
      }
    }
    for (let i = 0; i < 24; i++) scramble(project, random)
    const songs = []
    for (let i = 0; i < 3; i++) {
      songs.push(docs.save())
      if (random.below(2)) p.removeMidiTrack(random.pick(p.tracks.midi))
      else p.removeAudioTrack(random.pick(p.tracks.audio))
      check('after removal ' + (i + 1))
    }
    for (const song of songs.toReversed()) {
      assert.equal(p.undoRemoveTrack(), true, 'Network ' + seed)
      assert.equal(docs.save(), song, 'Network ' + seed)
    }
    // With edits in between, a track can return without some of its links, but always to a song that opens.
    const n = random.pick(p.tracks.midi)
    p.removeMidiTrack(n)
    for (let i = 0; i < 6; i++) scramble(project, random)
    const kept = p.tracks.midi.map(id => [id, s.routing(id)])
    p.undoRemoveTrack()
    check('after edits and undo')
    if (seed % 10 === 0) reopens(t, docs.save())
    for (const [id, { to, feed }] of kept) {
      if (to) assert.equal(s.routing(id).to, to, 'Network ' + seed)
      if (feed) assert.deepEqual(s.routing(id).feed, feed, 'Network ' + seed)
    }
  }
})

// Eight dials. Each argument lists the targets of one of them.
const dials = (...targets) => Array.from({ length: 8 }, (_, i) => ({ label: 'Dial ' + (i + 1), targets: targets[i] ?? [] }))

test('a macro dial rests where it did when a strip comes back', t => {
  const { p, docs, strips: [a, b] } = desk(t, 0, 2)
  const [mine, other] = [a, b].map(id => `audioMix${id}Dry`)
  p.tune({ macroMap: dials(
    [{ key: mine, low: -40, home: 0, high: 3, at: 50, curve: 1 }],
    [{ key: other, low: -40, home: 0, high: 3, at: 50, curve: 1 }],
  ) })
  // The dials now stand away from their rest points.
  p.tune({ macro1: 40, macro2: 20 })
  const before = docs.save()
  const level = p.settings[mine]
  assert.ok(level < -5)
  p.removeAudioTrack(a)
  p.undoRemoveTrack()
  assert.equal(docs.save(), before)

  p.removeAudioTrack(a)
  p.tune({ [other]: -30 })
  const edited = p.settings.macroMap[1]
  p.undoRemoveTrack()
  assert.deepEqual(p.settings.macroMap[0], JSON.parse(before).settings.macroMap[0])
  assert.deepEqual(p.settings.macroMap[1], edited, 'A later edit keeps its own rest point')
  assert.equal(p.settings[mine], level)
  assert.equal(p.settings[other], -30)
})

test('a PX-24 lane lets go of a removed strip or return, and Undo gives it back', t => {
  const { p, docs, strips: [a, b] } = desk(t, 2, 2)
  const s = p.sequence, c = p.addReturn()
  const aim = (n, ...keys) => {
    const pattern = s.pattern(n)
    pattern.on = true
    // The levels are in dB.
    keys.forEach((key, i) => {
      Object.assign(pattern.lanes[i], { key, low: key === 'mist' ? 0 : -20, high: key === 'mist' ? 100 : 0 })
    })
    s.setPattern(n, pattern)
  }
  const muted = n => s.pattern(n).lanes.map(lane => lane.muted)
  const level = id => `audioMix${id}Dry`
  for (const [key, remove] of [
    [level(a), () => p.removeAudioTrack(a)],
    ['audioTapeALevel', () => p.removeReturn('A')],
    [level(p.returnChannel(c)), () => p.removeReturn(c)],
  ]) {
    aim(1, key, level(b))
    aim(2, 'mist', key)
    const before = docs.save()
    remove()
    assert.deepEqual([muted(1), muted(2)], [[true, false], [false, true]], key)
    assert.ok(p.undoRemoveTrack())
    assert.equal(docs.save(), before, key)
    // A lane that got another target since stays as it is.
    remove()
    aim(1, level(b), 'mist')
    const { lanes } = s.pattern(1)
    p.undoRemoveTrack()
    assert.deepEqual(s.pattern(1).lanes, lanes, key)
    assert.deepEqual(muted(2), [false, false], key)
  }
})

test('modulation, macros and the Octopus let go of a removed strip', t => {
  const { p, docs, strips: [a, b] } = desk(t, 0, 2)
  const [mine, other] = [a, b].map(id => `audioMix${id}Dry`)
  const send = `audioMix${a}TapeA`
  const arm = key => ({ key, low: -40, home: 0, high: 3, at: 50, curve: 1 })
  const wire = source => {
    for (const key of [mine, other]) {
      p.connect(key, 1, true)
      p.route({ key, bit: 16, amount: .5, lane: 2, range: { min: -30, max: 0, scale: 100, curve: 1 } })
    }
    p.tune({ [mine]: 0, [other]: 0, [send]: 0 })
    p.tune({
      macroMap: dials([arm(mine), arm(other)]),
      octopus: { source, targets: [arm(source === mine ? other : mine), arm(send)] },
    })
  }
  for (const source of ['octopusInput', mine]) {
    wire(source)
    const before = docs.save()
    p.removeAudioTrack(a)
    const left = p.settings
    for (const key of ['routes', 'routeAmounts', 'routeRanges', 'chainLanes']) assert.deepEqual(Object.keys(left[key]), [other], key)
    assert.deepEqual(left.macroMap[0].targets.map(({ key }) => key), [other])
    assert.deepEqual(left.octopus, { source: 'octopusInput', targets: [] })
    p.undoRemoveTrack()
    assert.equal(docs.save(), before, 'Undo connects them all again')
  }

  wire('octopusInput')
  p.removeAudioTrack(a)
  assert.equal(p.addAudioTrack(), a)
  p.tune({ macro1: 0, octopusInput: 0 })
  assert.equal(p.settings[mine], 0)
  assert.equal(p.settings[other], -40, 'The other strip still follows the dial')
  const live = [.1, .3, .6].map(at => p.frame(at)[mine])
  assert.deepEqual(live, [0, 0, 0], 'No oscillator moves the new fader')
})

for (const lost of ['track', 'return', 'MIDI']) test('Undo ' + lost + ' keeps PX off a replacement send', t => {
  const { p, s, strips: [a, b] } = desk(t, 1, 2)
  const send = 'audioMix' + a + 'TapeA'
  const kept = 'audioMix' + b + 'Dry'
  const pattern = s.pattern(1)
  pattern.on = true
  for (const [i, key] of [send, kept].entries()) {
    Object.assign(pattern.lanes[i], { key, low: -20, high: 0, muted: false })
    pattern.lanes[i].values.fill(100)
  }
  s.setPattern(1, pattern)
  s.setStep(1, 1, { velocity: 100 })
  p.setSend(a, 'A', -9)
  assert.equal(p.frame(0, true, true)[send], 0)
  if (lost === 'return') {
    p.removeReturn('A')
    p.removeAudioTrack(a)
    p.addAudioTrack()
  } else {
    if (lost === 'track') p.removeAudioTrack(a)
    else p.removeMidiTrack(1)
    p.removeReturn('A')
    p.addReturn()
  }
  assert.ok(p.undoRemoveTrack())
  assert.deepEqual(s.pattern(1).lanes.map(lane => lane.muted), [true, false])
  assert.equal(p.frame(0, true, true)[send], -60)
})

test('Undo checks both ends of a send before putting its links back', t => {
  for (const removeTrack of [true, false]) {
    const { p, strips: [a, b] } = desk(t, 0, 2)
    const send = 'audioMix' + a + 'TapeA'
    const kept = removeTrack ? 'audioMix' + a + 'Dry' : 'audioMix' + b + 'TapeA'
    const targets = [send, kept].map(key => ({ key, low: -40, home: 0, high: 3, at: 50, curve: 1 }))
    for (const key of [send, kept]) p.connect(key, 1, true)
    p.tune({ [send]: 0, [kept]: 0, macroMap: dials(targets), octopus: { source: 'octopusInput', targets } })
    if (removeTrack) {
      p.removeAudioTrack(a)
      p.removeReturn('A')
      p.addReturn()
    } else {
      p.removeReturn('A')
      p.removeAudioTrack(a)
      p.addAudioTrack()
    }
    assert.ok(p.undoRemoveTrack())
    assert.deepEqual(p.settings.routes, { [kept]: 1 })
    for (const map of [p.settings.macroMap[0], p.settings.octopus])
      assert.deepEqual(map.targets.map(({ key }) => key), [kept])
    assert.equal(p.frame(1, true, true)[send], -60)
  }
})

test('links made after a removal stay when the strip returns', t => {
  const { p, strips: [a, b] } = desk(t, 0, 2)
  const [mine, other] = [a, b].map(id => `audioMix${id}Dry`)
  p.connect(mine, 1, true)
  p.tune({ macroMap: dials([{ key: mine, low: -40, home: 0, high: 3, at: 50, curve: 1 }]) })
  p.removeAudioTrack(a)
  p.connect(other, 2, true)
  p.tune({ macroMap: dials([{ key: other, low: -20, home: 0, high: 3, at: 50, curve: 1 }]) })
  p.undoRemoveTrack()
  assert.deepEqual(p.settings.routes, { [mine]: 1, [other]: 2 })
  assert.deepEqual(p.settings.macroMap[0].targets.map(({ key, low }) => [key, low]), [[mine, -40], [other, -20]])
})
