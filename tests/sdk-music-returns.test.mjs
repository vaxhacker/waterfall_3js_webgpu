import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spectral, spectralContext } from './music-devices/spectral-context.mjs'
import {
  exportPlan, songHistory, MusicDocuments, MusicProject, MusicTransport, addDevice, addStripDevice, audioNodes, checkedMixRouting, checkedReturns, createMixer, createMusicControllers,
  constellation, mixerGraph as graph, defaults, renderStrips, mixKey, mixTiming,
  loopCeiling, loopGrowth, loopKnee, loopLimit, mixerBuses, onlyStrip, resetSends, returnGraph, returnSendTop, returnState, returnStrips,
  deviceKeys, sendsOf, signalPaths, spareStrips, stemPlans, stripState, freezeName, holeName, ownSounds, soundShelf, stripDevices, trackDevices,
} from './midi/workstation.mjs'

function desk(t, audio = 3) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => {
    transport.close()
    project.close()
  })
  const docs = new MusicDocuments(project, transport)
  const strips = Array.from({ length: audio }, () => project.addAudioTrack())
  return { p: project, transport, docs, strips, song: () => JSON.parse(docs.save()) }
}
/** Every strip on the desk but this one and those that returns borrow. */
const others = (p, bus) => {
  const lent = p.returns.map(id => p.returnChannel(id))
  return mixerBuses.map(({ id }) => id).filter(id => id !== bus && !lent.includes(id))
}

/** What live playback would patch. Export reads the project instead. */
const patched = p => p.audio.routing

test('returns come in order up to four, and the lowest free letter comes back first', t => {
  const { p } = desk(t)
  assert.deepEqual(p.returns, ['A', 'B'])
  assert.deepEqual([p.addReturn(), p.addReturn()], ['C', 'D'])
  assert.throws(() => p.addReturn(), /in use/)
  p.removeReturn('A')
  p.removeReturn('C')
  assert.deepEqual(p.returns, ['B', 'D'])
  assert.throws(() => p.removeReturn('C'), /No such return/)
  assert.throws(() => p.setSend('Falls', 'A', -6), /No such return/)
  assert.deepEqual([p.addReturn(), p.addReturn()], ['A', 'C'])
})

test('a new return is not taken for the one before it, and one that comes back is', t => {
  const { p } = desk(t)
  const history = songHistory(t, p)
  p.addReturn()
  for (const id of p.returns) {
    const strip = p.returnChannel(id)
    const before = p.trackId(strip)
    history.look()
    p.removeReturn(id)
    history.undo()
    assert.equal(p.trackId(p.returnChannel(id)), before, id + ' came back')
    history.look()
    p.removeReturn(id)
    p.addReturn()
    assert.equal(p.returnChannel(id), strip)
    assert.notEqual(p.trackId(strip), before, 'an undo for a device of the old ' + id + ' does not reach the new one')
  }
})

test('a song with A and B saves the same bytes after C and D were there', t => {
  const { p, docs, strips: [a, b] } = desk(t)
  p.setSend(a, 'A', -6)
  p.setSend(b, 'B', -12)
  p.setReturnMode('A', 'post')
  const before = docs.save()
  assert.equal(Object.hasOwn(JSON.parse(before), 'returns'), false)
  p.addReturn()
  p.addReturn()
  assert.deepEqual(Object.keys(JSON.parse(docs.save()).returns), ['C', 'D'], 'An added return is there after a reload')
  p.removeReturn('D')
  p.removeReturn('C')
  assert.equal(docs.save(), before)
  docs.load(before)
  assert.equal(docs.save(), before)
  assert.deepEqual(p.returns, ['A', 'B'])
})

test('a song keeps its sends, modes, names and effects on C and D', t => {
  const { p, docs, strips: [a, b, c], song } = desk(t)
  p.addReturn()
  p.addReturn()
  p.setSend(c, 'C', 6)
  p.setSend(a, 'C', -6.3)
  p.setSend(b, 'D', -59.9)
  p.setReturnMode('D', 'pre')
  const strip = p.returnChannel('C')
  p.tune({ effectChains: { ...p.settings.effectChains, [strip]: ['Reverb'] }, [mixKey(strip, 'Pan')]: -20 })
  p.renameAudio(31, 'Hall')
  assert.equal(p.returnLabel('C'), 'Return C · Hall')
  assert.equal(p.tracks.audio.includes(strip), false, 'A name does not turn the return into a track')
  const saved = docs.save()
  assert.deepEqual(song().returns, {
    C: { strip, mode: 'post', sends: { [a]: -6.3, [c]: 6 } },
    D: { strip: p.returnChannel('D'), mode: 'pre', sends: { [b]: -59.9 } },
  })
  const other = desk(t, 0)
  other.docs.load(saved)
  assert.equal(other.docs.save(), saved)
  assert.deepEqual(other.p.returns, ['A', 'B', 'C', 'D'])
  assert.equal(other.p.returnLabel('C'), 'Return C · Hall')
  assert.deepEqual(patched(other.p), patched(p))
  other.docs.revert()
  assert.deepEqual(other.p.returns, ['A', 'B'])
  // A closed send leaves nothing behind.
  p.setSend(b, 'D', -60)
  p.setReturnMode('D', 'post')
  assert.deepEqual(song().returns.D, { strip: p.returnChannel('D'), mode: 'post', sends: {} })
})

test('a damaged file never opens and leaves the song alone', t => {
  const { p, docs, strips: [a, b] } = desk(t)
  p.addReturn()
  p.setSend(a, 'C', -6)
  refusesDamage(p, docs, a, b)
  // A device that has a track of its own adds a list to the file.
  p.addMidiTrack()
  addDevice(p, 1, 'constellation:foreverfalls')
  refusesDamage(p, docs, a, b)
})

function refusesDamage(p, docs, a, b) {
  const before = docs.save()
  const strip = p.returnChannel('C')
  const good = JSON.parse(before)
  const lane = good.returns.C
  const bad = {
    empty: { returns: {} },
    letter: { returns: { E: lane } },
    'return A': { returns: { A: lane } },
    'extra field': { returns: { C: { ...lane, level: 0 } } },
    'a track strip': { returns: { C: { ...lane, strip: b } } },
    'WF-33': { returns: { C: { ...lane, strip: 'Wf33' } } },
    'shared strip': { returns: { C: lane, D: lane } },
    'send to itself': { returns: { C: { ...lane, sends: { [strip]: -6 } } } },
    'missing track': { returns: { C: { ...lane, sends: { Drone: -6 } } } },
    'closed send': { returns: { C: { ...lane, sends: { [a]: -60 } } } },
    'too loud': { returns: { C: { ...lane, sends: { [a]: 6.1 } } } },
    'odd step': { returns: { C: { ...lane, sends: { [a]: -6.05 } } } },
    'text level': { returns: { C: { ...lane, sends: { [a]: '-6' } } } },
    'a mode that only the simulator has': { returns: { C: { ...lane, mode: 'legacy' } } },
    'strip in the layout': { trackLayout: { ...good.trackLayout, audio: [...good.trackLayout.audio, strip] } },
    'route into C': { submix: { [b]: strip } },
    'route out of C': { submix: { [strip]: b } },
    'tap on C': { stripFeeds: { [b]: { bus: strip, stage: 'post' } } },
    'instrument on C': { audioTo: good.audioTo.with(0, strip) },
    'unknown version': { version: 99 },
  }
  for (const [name, change] of Object.entries(bad)) {
    assert.throws(() => docs.load(JSON.stringify({ ...good, ...change })), undefined, name)
    assert.equal(docs.save(), before, name)
  }
  assert.doesNotThrow(() => docs.load(before))
}

test('the Studio routing tuple only includes returns if the host passes them', () => {
  const modes = { TapeA: 'legacy', TapeB: 'legacy' }
  assert.deepEqual(checkedMixRouting(true, {}, modes, {}), [{}, modes, {}])
  assert.deepEqual(checkedMixRouting(true, {}, modes, {}, {}), [{}, modes, {}, {}])
})

test('returns reject malformed send tables', () => {
  assert.throws(() => checkedReturns({ TapeA: { levels: [] } }, {}, {}), TypeError)
  assert.throws(() => checkedReturns({ TapeA: { levels: {}, sends: { TapeB: -6 } } }, {}, {}), TypeError)
})

test('nothing can be routed into or out of a lent strip', t => {
  const { p, strips: [a, b] } = desk(t)
  p.addReturn()
  p.setSend(a, 'C', -6)
  const strip = p.returnChannel('C')
  const graph = patched(p)
  for (const edit of [
    () => p.routeStrip(a, strip),
    () => p.routeStrip(strip, a),
    () => p.listenTo(b, strip),
    () => p.listenTo(strip, b),
    () => p.routeAudio(1, strip),
    () => p.setSend(strip, 'C', 0),
    () => p.setSend(strip, 'A', 0),
  ]) assert.throws(edit, RangeError)
  assert.deepEqual(p.tracks.audio, [a, b, 'Birds'])
  assert.deepEqual(patched(p), graph)
  assert.throws(() => checkedReturns({ [strip]: { mode: 'post', levels: {} } }, { [a]: strip }, {}), /only receives/)
  assert.throws(() => checkedReturns({ TapeA: { levels: { [a]: 0 } } }, {}, {}), /Only audio strips/)
})

test('a removed return comes back with sends, mode and effects', t => {
  const { p, docs, strips: [a, b] } = desk(t)
  const history = songHistory(t, p)
  for (const id of ['A', 'B', 'C', 'D']) {
    if (!p.returns.includes(id)) p.addReturn()
    p.setSend(a, id, -6)
    p.setSend(b, id, -12)
    history.look()
    p.setReturnMode(id, 'pre')
    const channel = p.returnChannel(id)
    const pan = id < 'C' ? 'audio' + channel + 'Pan' : mixKey(channel, 'Pan')
    p.tune({ [pan]: 25, effectChains: { ...p.settings.effectChains, [channel]: ['Reverb', 'EQ'] } })
    const before = docs.save()
    history.look()
    p.removeReturn(id)
    assert.notEqual(docs.save(), before)
    assert.equal(p.returns.includes(id), false)
    history.undo()
    assert.equal(docs.save(), before, 'Return ' + id)
  }
})

test('sends follow a track that is removed and restored, but never reach its successor', t => {
  const { p, docs, strips: [a, b] } = desk(t)
  const history = songHistory(t, p)
  p.addReturn()
  p.addReturn()
  for (const id of p.returns) p.setSend(b, id, -6)
  p.setSend(a, 'D', -9)
  const before = docs.save()
  history.look()
  p.removeAudioTrack(b)
  assert.deepEqual(p.returnLanes.C.sends, {})
  assert.deepEqual(p.returnLanes.D.sends, { [a]: -9 })
  history.undo()
  assert.equal(docs.save(), before)
  assert.equal(patched(p)[3][p.returnChannel('C')].levels[b], -6)

  history.look()
  p.removeReturn('C')
  history.look()
  p.removeReturn('A')
  history.look()
  p.removeAudioTrack(b)
  assert.equal(p.addAudioTrack(), b, 'A new track takes the number')
  p.addReturn()
  p.addReturn()
  assert.deepEqual(p.returns, ['A', 'B', 'C', 'D'])
  assert.deepEqual(['A', 'C'].map(id => p.sendLevel(b, id)), [-60, -60])

  p.setSend(b, 'A', -6)
  p.setSend(b, 'C', -6)
  history.look()
  p.removeAudioTrack(b)
  history.look()
  p.removeReturn('C')
  history.look()
  p.removeReturn('A')
  p.addReturn()
  p.addReturn()
  assert.equal(p.addAudioTrack(), b)
  assert.deepEqual(['A', 'C'].map(id => p.sendLevel(b, id)), [-60, -60], 'New returns are not the old ones')
})

test('an undone strip removal reconnects live playback too', t => {
  const { p, strips: [a, b] } = desk(t)
  const history = songHistory(t, p)
  p.routeStrip(a, b)
  history.look()
  p.removeAudioTrack(b)
  history.undo()
  assert.deepEqual(p.submix, { [a]: b })
  assert.deepEqual(patched(p)[0], { [a]: b })
})

test('a removed return waits for its strip', t => {
  const [strip] = spareStrips
  const small = desk(t, 1).p
  small.addReturn()
  assert.equal(small.returnChannel('C'), strip)
  small.removeReturn('C')
  small.renameAudio(31, 'Pads')
  assert.ok(small.tracks.audio.includes(strip))
})

test('all four returns take a name, also A and B', t => {
  const { p, docs, song } = desk(t)
  const history = songHistory(t, p)
  const plain = docs.save()
  let heard = 0
  p.addEventListener('audio-name', () => heard++)
  p.addReturn()
  p.addReturn()
  for (const id of p.returns) {
    p.renameReturn(id, ' Hall ' + id)
    assert.equal(p.returnName(id), 'Hall ' + id)
    assert.equal(p.returnLabel(id), 'Return ' + id + ' · Hall ' + id)
  }
  assert.equal(heard, 4)
  assert.throws(() => p.renameReturn('A', 'x'.repeat(33)), /32 characters/)
  const saved = docs.save()
  assert.equal(song().returns.A.name, 'Hall A')
  const other = desk(t, 0)
  other.docs.load(saved)
  assert.equal(other.docs.save(), saved)
  assert.deepEqual(other.p.returns.map(id => other.p.returnName(id)), ['Hall A', 'Hall B', 'Hall C', 'Hall D'])
  for (const id of ['A', 'D']) {
    history.look()
    p.removeReturn(id)
    history.undo()
    assert.equal(docs.save(), saved)
  }
  for (const id of ['D', 'C']) p.removeReturn(id)
  p.renameReturn('A', '')
  p.renameReturn('B', '')
  assert.equal(docs.save(), plain, 'Plain A and B leave nothing in the song')
})

test('a removed A or B stays away after a reload', t => {
  const { p, docs, song } = desk(t)
  const plain = docs.save()
  p.removeReturn('B')
  assert.deepEqual(song().returns, { B: null })
  const saved = docs.save()
  const other = desk(t, 0)
  other.docs.load(saved)
  assert.deepEqual(other.p.returns, ['A'])
  assert.equal(other.docs.save(), saved)
  assert.equal(other.p.addReturn(), 'B')
  assert.equal(Object.hasOwn(other.song(), 'returns'), false)
  docs.load(plain)
  assert.deepEqual(p.returns, ['A', 'B'])
})

for (const id of ['A', 'B']) test('a missing ' + id + ' ignores holds, mapped dials and automation', t => {
  const { p, docs, transport, strips: [bus], song } = desk(t)
  const history = songHistory(t, docs)
  const channel = p.returnChannel(id)
  const key = mixKey(bus, channel), solo = 'audio' + channel + 'Solo'
  const controls = createMusicControllers(transport, () => {}, p.sequence, p)
  const { mixer, tape, main, seen } = graph()
  t.after(() => mixer.close())
  const hear = (s = p.frame(0, true, true)) => {
    mixer.submix(...patched(p))
    mixer.update(s)
    const out = mixer.inputs[bus]
    return [gainTo(out, tape[id.toLowerCase()].input), gainTo(out, main), seen.at(-1)[id === 'A' ? 0 : 1]]
  }
  p.setSend(bus, id, -9)
  history.look()
  p.hold({ [key]: -3 })
  p.removeReturn(id)
  assert.deepEqual(hear(), [0, 1, false], 'the controller is still held')
  assert.deepEqual(hear({ ...p.settings, [key]: -3, [solo]: 1 }), [0, 1, false], 'the graph refuses a stale frame')
  assert.equal(p.frame(0)[key], -60)
  assert.ok(history.undo())
  assert.equal(p.sendLevel(bus, id), -9)
  p.removeReturn(id)
  controls.set('@studio.' + key, -6)
  controls.set('@studio.' + solo, 1)
  p.connect(key, 1, true)
  p.hold({ [key]: 0 })
  const n = p.addMidiTrack()
  const pattern = p.sequence.pattern(n)
  pattern.on = true
  Object.assign(pattern.lanes[0], { key, low: -20, high: 0, muted: false })
  pattern.lanes[0].values.fill(100)
  p.sequence.setPattern(n, pattern)
  p.sequence.setStep(n, 1, { velocity: 100 })
  assert.equal(p.frame(0, true, true)[key], -60)
  assert.deepEqual(hear(), [0, 1, false])
  assert.equal(p.settings[key], -60)
  assert.equal(p.settings[solo], 0)
  assert.equal(p.settings.routes[key], undefined)
  const file = song()
  assert.equal(file.returns[id], null)
  assert.equal(file.settings[solo] ?? 0, 0)
  const other = desk(t, 0)
  other.docs.load(JSON.stringify(file))
  for (const desk of [p, other.p]) {
    assert.equal(desk.addReturn(), id)
    assert.deepEqual([desk.settings[key], desk.frame(0)[key], desk.settings[solo]], [-60, -60, 0])
  }
})

for (const gone of ['C', 'D', 'a track']) test(`the Solo of ${gone} that has gone silences nobody`, t => {
  const { p, transport, strips: [bus, , last], song } = desk(t)
  p.addReturn()
  p.addReturn()
  const lent = p.returns.includes(gone)
  const strip = lent ? p.returnChannel(gone) : last
  const remove = () => lent ? p.removeReturn(gone) : p.removeAudioTrack(strip)
  const solo = mixKey(strip, 'Solo'), mute = mixKey(strip, 'Mute')
  const controls = createMusicControllers(transport, () => {}, p.sequence, p)
  const { mixer, main } = graph()
  t.after(() => mixer.close())
  const hear = () => {
    mixer.submix(...patched(p))
    mixer.update(p.frame(0, true, true))
    return gainTo(mixer.inputs[bus], main)
  }
  controls.set('@studio.' + solo, 1)
  assert.deepEqual([p.settings[solo], hear()], [1, 0], 'it works while the strip is there')
  remove()
  assert.deepEqual([p.settings[solo], hear()], [0, 1], 'and leaves with it')
  // The knob, the pedal, the modulation and the PX lane still have their address.
  controls.set('@studio.' + solo, 1)
  p.connect(solo, 1, true)
  p.hold({ [solo]: 1, [mute]: 1 })
  const n = p.addMidiTrack()
  const pattern = p.sequence.pattern(n)
  pattern.on = true
  Object.assign(pattern.lanes[0], { key: solo, low: 0, high: 1, muted: false })
  pattern.lanes[0].values.fill(100)
  p.sequence.setPattern(n, pattern)
  p.sequence.setStep(n, 1, { velocity: 100 })
  assert.deepEqual([p.frame(0, true, true)[solo], hear(), p.audible(bus, p.frame(0, true, true))], [0, 1, true])
  assert.deepEqual([p.settings[solo], p.settings.routes[solo], song().settings[solo] ?? 0], [0, undefined, 0])
  if (!lent) return
  assert.equal(p.addReturn(), gone)
  assert.equal(p.returnChannel(gone), strip)
  const back = p.frame(0, true, true)
  assert.deepEqual([back[solo], back[mute], hear()], [0, 0, 1], 'a new return starts clean')
  controls.set('@studio.' + solo, 1)
  assert.deepEqual([p.settings[solo], hear()], [1, 0], 'and its Solo works again')
})

test('a held send lets go when its sending track leaves', t => {
  const { p, strips: [bus] } = desk(t)
  const key = mixKey(bus, 'TapeA')
  p.hold({ [key]: -6 })
  assert.equal(p.frame(0)[key], -6)
  p.removeAudioTrack(bus)
  assert.equal(p.addAudioTrack(), bus)
  assert.equal(p.frame(0)[key], -60)
})

test('Play uses Post even before the first routing edit, and Undo brings back Pre', t => {
  const { p, docs, strips: [bus] } = desk(t)
  const history = songHistory(t, docs)
  const { mixer, tape } = graph()
  t.after(() => mixer.close())
  p.tune({ [mixKey(bus, 'Dry')]: -60 })
  for (const id of p.returns) {
    const listen = () => {
      if (patched(p)) mixer.submix(...patched(p))
      mixer.update(p.settings)
      return gainTo(mixer.inputs[bus], tape[id.toLowerCase()].input)
    }
    p.setSend(bus, id, 0)
    assert.equal(listen(), 0, 'new song')
    p.setReturnMode(id, 'pre')
    history.look()
    p.removeReturn(id)
    assert.ok(history.undo())
    assert.equal(listen(), 1, 'Undo restores Pre')
    p.removeReturn(id)
    p.addReturn()
    p.setSend(bus, id, 0)
    assert.equal(listen(), 0, 'new return')
  }
})

test('plus stops at four and minus at none', t => {
  const { p } = desk(t)
  const history = songHistory(t, p)
  assert.equal(p.canAddReturn, true)
  p.addReturn()
  p.addReturn()
  assert.equal(p.canAddReturn, false)
  for (const id of ['A', 'B', 'C', 'D']) {
    history.look()
    p.removeReturn(id)
  }
  assert.deepEqual(p.returns, [])
  assert.equal(p.canAddReturn, true)
  for (let i = 0; i < 4; i++) assert.ok(history.undo())
  assert.deepEqual(p.returns, ['A', 'B', 'C', 'D'])
  // Without a spare strip there is no C, and the button can say so beforehand.
  history.look()
  p.removeReturn('C')
  history.look()
  p.removeReturn('D')
  p.restoreTracks({ midi: [], audio: spareStrips })
  assert.equal(p.canAddReturn, false)
})

test('drawing send controls skips graph walks for returns with no output strip', t => {
  const { p, strips } = desk(t)
  p.addReturn()
  p.renameReturn('C', 'Room')
  const walks = t.mock.method(p, 'reaches')
  for (const output of ['main', 'sends']) {
    p.routeReturn('C', output)
    walks.mock.resetCalls()
    for (const bus of strips) assert.ok(sendsOf(p, bus).every(send => !send.blocked))
    assert.equal(p.canSend(p.returnChannel('C'), 'C'), false)
    assert.throws(() => p.canSend(strips[0], 'D'), /No such return/)
    assert.equal(walks.mock.callCount(), 0)
  }
  p.routeReturn('C', strips[2])
  walks.mock.resetCalls()
  assert.equal(p.canSend(strips[2], 'C'), false)
  assert.equal(p.canSend(strips[0], 'C'), true)
  assert.ok(walks.mock.callCount() > 0)
})

test('a return plays into Main, a track or nothing, and never back into itself', t => {
  const { p, docs, song, strips: [a, b, c] } = desk(t)
  const history = songHistory(t, p)
  p.addReturn()
  p.setSend(a, 'C', -6)
  p.setSend(a, 'B', -6)
  const plain = docs.save()
  for (const id of ['B', 'C']) {
    assert.equal(p.returnOutput(id), 'main')
    assert.equal(p.canRouteReturn(id, a), false, 'It hears that track')
    assert.throws(() => p.routeReturn(id, a), /cycle/)
    assert.equal(p.canRouteReturn(id, b), true)
    assert.equal(p.canRouteReturn(id, 'Synth'), false, 'Not a track')
    assert.throws(() => p.routeReturn(id, 'Synth'), /No such/)
    history.look()
    p.routeReturn(id, b)
    assert.equal(patched(p)[3][p.returnChannel(id)].to, b)
    // Nothing may now lead from that track to the return.
    assert.equal(p.canSend(b, id), false)
    assert.throws(() => p.setSend(b, id, -6), /cycle/)
    assert.equal(p.canSend(a, id), true)
    assert.equal(p.canRouteStrip(b, a), false)
    assert.throws(() => p.routeStrip(b, a), /cycle/)
    assert.throws(() => p.listenTo(a, b), /cycle/)
    assert.equal(p.canRouteStrip(b, c), true)
    history.undo()
    assert.equal(docs.save(), plain, 'Undo strip routing covers returns')
    history.look()
    p.routeReturn(id, 'sends')
    assert.equal(p.returnOutput(id), 'sends')
    history.look()
    p.routeReturn(id, 'main')
    assert.equal(docs.save(), plain)
  }
  history.look()
  p.routeReturn('B', b)
  history.look()
  p.routeReturn('C', c)
  const saved = docs.save()
  assert.equal(song().returns.B.to, b)
  const other = desk(t, 0)
  other.docs.load(saved)
  assert.equal(other.docs.save(), saved)
  assert.deepEqual(patched(other.p), patched(p))
  // The track goes, and with it the route. Both come back.
  history.look()
  p.removeAudioTrack(b)
  assert.equal(p.returnOutput('B'), 'main')
  assert.equal(p.returnOutput('C'), c)
  history.undo()
  assert.equal(docs.save(), saved)
  assert.equal(patched(p)[3].TapeB.to, b)
  for (const id of ['B', 'C']) {
    history.look()
    p.removeReturn(id)
    history.undo()
    assert.equal(docs.save(), saved, 'Return ' + id)
  }
  const good = JSON.parse(saved)
  for (const [name, returns] of Object.entries({
    cycle: { ...good.returns, C: { ...good.returns.C, to: a } },
    'missing track': { ...good.returns, B: { to: 'Synth' } },
    'into a return': { ...good.returns, B: { to: good.returns.C.strip } },
    'spelled out': { ...good.returns, B: { to: 'main' } },
  })) assert.throws(() => docs.load(JSON.stringify({ ...good, returns })), undefined, name)
})

test('a strip fed only by a return joins the routed tracks once', t => {
  const { p, strips: [a, b] } = desk(t)
  p.receive('Wf33', 1)
  p.routeAudio(1, a)
  p.setSend(a, 'B', -3)
  p.setSend('B', 'A', -4)
  p.routeReturn('A', b)
  p.routeReturn('B', b)
  assert.deepEqual(p.routedStrips().sort(), [a, b].sort())
  p.routeReturn('A', 'main')
  p.routeReturn('B', 'sends')
  assert.deepEqual(p.routedStrips(), [a])
})

test('a track exported alone keeps what a return plays into it', t => {
  const { p, strips: [a, b, c] } = desk(t)
  p.addReturn()
  p.addReturn()
  for (const [from, to, db] of [[a, 'A', -3], [a, 'C', -6], [c, 'C', -9], [c, 'D', -12], [b, 'B', -3]]) p.setSend(from, to, db)
  p.routeReturn('C', b)
  const sends = ({ returns }) => Object.fromEntries(['C', 'D'].map(id => [id, returns[id].sends]))
  // Track b holds return C, so the tracks that feed C still do. All else of theirs is shut.
  const held = onlyStrip(p, b)
  assert.deepEqual(held.paths, Object.fromEntries(others(p, b).map(id => [id, 'sends'])))
  assert.deepEqual(sends(held), { C: { [a]: -6, [c]: -9 }, D: {} })
  for (const id of [a, c]) assert.deepEqual([held.closed[mixKey(id, 'TapeA')], held.closed[mixKey(id, 'TapeB')]], [-60, -60])
  // Track a sounds in b too, by way of C. Track c keeps out of both.
  const alone = onlyStrip(p, a)
  assert.deepEqual([alone.paths[a], alone.paths[b], alone.paths[c]], [undefined, undefined, 'sends'])
  assert.deepEqual(sends(alone), { C: { [a]: -6 }, D: {} })
  assert.equal(p.sendLevel(c, 'C'), -9, 'The song keeps its sends')
})

test('a mixed stem keeps a return that reaches its track through another return', t => {
  const { p, strips: [a, b] } = desk(t)
  p.addReturn()
  p.routeReturn('A', 'sends')
  p.setSend(a, 'A', -3)
  p.setSend('A', 'C', -6)
  p.routeReturn('C', b)
  const alone = onlyStrip(p, b)
  assert.equal(alone.paths[a], 'sends')
  assert.equal(alone.closed[mixKey(a, 'TapeA')], undefined)
  assert.equal(alone.closed[mixKey(a, 'TapeB')], -60)
  assert.equal(onlyStrip(p, a).paths[b], undefined, 'the returns still reach Main through b')
})

test('the automation of a removed PX neither holds a strip nor opens a send in a stem', t => {
  const { p, strips: [a, b] } = desk(t)
  const s = p.sequence
  const free = mixerBuses.map(({ id }) => id).find(id => p.tracks.audio.includes(id) && id !== a && id !== b && p.canMatchOutput(id))
  assert.ok(free, 'A strip that nothing uses yet')
  p.addReturn()
  p.routeReturn('A', b)
  const [first, second] = [p.addMidiTrack(), p.addMidiTrack()]
  const lane = key => ({ key, low: -60, high: 0, glide: 0, length: 24, muted: false, values: Array(24).fill(50) })
  // PX has two automation lanes.
  const automate = (track, ...keys) => s.setPattern(track, { ...s.pattern(track), on: true, lanes: keys.map(lane) })
  p.sequence.setGenerator(first, { active: null, patches: {}, px: true })
  p.sequence.setGenerator(second, { active: null, patches: {}, px: true })
  automate(first, mixKey(free, 'Dry'), mixKey(a, 'TapeA'))
  // Automation of its own on another track, which has nothing to do with these.
  s.setPattern(second, { ...s.pattern(second), on: true })
  const px = () => trackDevices(p, first).find(d => d.entry.key === 'px')
  // The file of strip a keeps the way through b only while a can play into it.
  const read = () => [p.canMatchOutput(free), onlyStrip(p, a).paths[b]]
  const moving = [false, undefined], quiet = [true, 'sends']
  assert.deepEqual(read(), moving, 'PX moves the level of one strip and the send of another')
  px().setBypassed(true)
  assert.deepEqual(read(), quiet)
  px().remove()
  assert.deepEqual(read(), quiet)
  addDevice(p, first, 'px')
  assert.deepEqual(read(), moving)
})

test('a mixed stem keeps the group feeding its return and closes the other sends', t => {
  const { p, strips: [a, b, group] } = desk(t)
  p.routeStrip(a, group)
  p.setSend(group, 'A', -3)
  p.setSend(a, 'B', -6)
  p.routeReturn('A', b)
  const alone = onlyStrip(p, b)
  assert.equal(alone.paths[a], group)
  assert.equal(alone.paths[group], 'sends')
  assert.equal(alone.closed[mixKey(a, 'TapeB')], -60)
})

test('a mixed stem takes only the path through the selected strip from an upstream return', t => {
  const { p, strips: [a, b] } = desk(t)
  p.addReturn()
  p.setSend(a, 'A', -3)
  p.setSend('A', 'C', -6)
  p.setSend('A', 'B', -9)
  p.routeReturn('C', b)
  const alone = onlyStrip(p, b)
  assert.equal(alone.closed[mixKey(a, 'TapeA')], undefined)
  assert.equal(alone.returns.A?.to, 'sends')
  assert.equal(alone.returns.C.sends.A, -6)
  assert.equal(alone.returns.B?.sends?.A, undefined)
  assert.equal(p.returnOutput('A'), 'main')
  assert.equal(p.sendLevel('A', 'B'), -9)
})

test('one stem has the sound that an effect holds on a return', t => {
  const { p, strips: [a, b] } = desk(t)
  p.setSend(a, 'A', -6)
  p.setSend(b, 'A', -6)
  const files = new Set([a, b]), output = { sampleRate: 48000 }
  ownSounds(output, () => p.scene)
  // In the other files the effect only passes on what comes in, without that sound.
  const passes = () => [a, b].map(file => onlyStrip(p, file, files).passing.includes('TapeA'))
  for (const name of [holeName, freezeName]) {
    const shelf = soundShelf(output, name('TapeA'))
    assert.deepEqual(passes(), [true, true])
    shelf.keep({ parts: [new Float32Array(1)] })
    assert.deepEqual(passes(), [false, true])
    shelf.drop()
  }
})

test('a mixed stem keeps the input to a monitored group only while listening', t => {
  const { p, strips: [a, group, b] } = desk(t)
  p.routeStrip(a, group)
  for (const selected of [group, undefined]) {
    p.listenTo(b, selected)
    const alone = onlyStrip(p, b)
    assert.equal(alone.paths[a], selected ? group : 'sends')
    assert.equal(alone.paths[group], 'sends')
  }
})

for (const [title, build, names] of [
  ['a group', (p, a, b) => { p.routeStrip(a, b) }, 'ab'],
  ['a group with sends', (p, a, b) => { p.routeStrip(a, b); p.setSend(a, 'A', -6); p.setSend(b, 'B', -3) }, 'ab'],
  ['a group in a group', (p, a, b, c) => { p.routeStrip(a, b); p.routeStrip(b, c); p.setSend(a, 'A', 0) }, 'abc'],
  ['a group without a file', (p, a, b, c) => { p.routeStrip(a, b); p.routeStrip(b, c) }, 'ac'],
  ['a feeder without a file', (p, a, b, c) => { p.routeStrip(a, b); p.routeStrip(b, c); p.setSend(a, 'A', -6) }, 'bc'],
  ['a group behind a return', (p, a, b, c) => { p.routeStrip(a, b); p.setSend(b, 'A', 0); p.routeReturn('A', c) }, 'abc'],
  ['a feeder and a return', (p, a, b, c) => { p.routeStrip(a, b); p.setSend(a, 'A', 0); p.routeReturn('A', c) }, 'bc'],
  ['a track that listens to a group', (p, a, b, c) => { p.routeStrip(a, b); p.listenTo(c, b, 'post') }, 'abc'],
  ['a group and a return into a track that listens to the group', (p, a, b, c) => { p.routeStrip(a, b); p.setSend(b, 'A', 0); p.routeReturn('A', c); p.listenTo(c, b, 'post') }, 'abc'],
  ['a track that listens to a return', (p, a, b, c) => { p.setSend(a, 'A', -6); p.routeReturn('A', b); p.listenTo(c, b, 'post') }, 'abc'],
]) test('mixed files of a set add up to the mix: ' + title, t => {
  const { p, strips } = desk(t)
  build(p, ...strips)
  // The level of every track at Main. An export leaves out the sources of the strips that one file only passes through.
  const levels = (only, set) => {
    const { downstream = [], closed, routing, frame } = exportPlan(p, only, true, set)
    const { mixer, main, tape } = graph()
    for (const unit of [tape.a, tape.b]) unit.input.connect(unit.post)
    mixer.submix(...routing)
    mixer.update({ ...frame, ...closed })
    const out = strips.map(bus => downstream.includes(bus) ? 0 : transfer(mixer.inputs[bus], main))
    mixer.close()
    return out
  }
  const printed = strips.filter((_, i) => names.includes('abc'[i]))
  const files = printed.map(bus => levels(bus, new Set(printed)))
  // A track outside the set and its groups has no file.
  const lost = bus => !printed.some(to => p.reaches(bus, to))
  for (const [i, whole] of levels().entries())
    near(files.reduce((sum, file) => sum + file[i], 0), lost(strips[i]) ? 0 : whole, strips[i])
  if (names !== 'ab') return
  assert.ok(levels(strips[1])[0] >= 1, 'a group alone still includes its tracks')
})

// The level of each strip's own sound at Main under one plan. Follow it step by
// step, because a send between returns can lead back to where it came from.
function levelsAtMain({ downstream = [], closed, routing, frame }, strips) {
  const { mixer, main, tape, seen } = graph()
  for (const unit of [tape.a, tape.b]) unit.input.connect(unit.post)
  mixer.submix(...routing)
  mixer.update({ ...frame, ...closed })
  // A return runs only while something sends to it.
  const [a, b] = seen.at(-1)
  const returns = { TapeA: a ? tape.a.input : main, TapeB: b ? tape.b.input : main }
  const levels = strips.map(bus => {
    let sum = 0
    let now = new Map(downstream.includes(bus) || returns[bus] === main ? [] : [[returns[bus] ?? mixer.inputs[bus], 1]])
    while (now.size) {
      const next = new Map()
      for (const [node, level] of now) {
        if (node === main) {
          sum += level
          continue
        }
        const mid = node.curve ? (node.curve.length - 1) / 2 : 0
        const slope = node.curve ? (node.curve[mid + 1] - node.curve[mid]) * mid : 1
        const out = level * (node.gain?.value ?? 1) * slope
        // Below −120 dB a loop has died away.
        if (out > 1e-6) for (const to of node.targets) next.set(to, (next.get(to) ?? 0) + out)
      }
      now = next
    }
    return sum
  })
  mixer.close()
  return levels
}

test('a track that listens has all it hears in its own file, and the others end there', t => {
  const { p, strips: [a, b, c], strips } = desk(t)
  p.routeStrip(a, b)
  p.setSend(b, 'A', 0)
  p.routeReturn('A', c)
  p.listenTo(c, b, 'post')
  const [mix, ...files] = stemPlans(p, strips).map(plan => levelsAtMain(plan, strips))
  assert.deepEqual(mix, [3, 3, 1])
  assert.deepEqual(files, [[2, 0, 0], [0, 2, 0], [1, 1, 1]])
})

test('mixed files add up to the mix for any routing, also with Solo and feedback', t => {
  let state = 20261231
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
  const pick = list => list[Math.floor(random() * list.length)]
  const { p, strips } = desk(t, 4)
  // A return has no input of its own, but effects there can play a take or a knock.
  addStripDevice(p, 'TapeA', 'constellation:cavern')
  addStripDevice(p, 'TapeB', 'constellation:threeweirs')
  const places = ['TapeA', 'TapeB', ...strips]
  const seen = { pre: 0, post: 0, mixer: 0, solo: 0, feedback: 0, listening: 0 }
  for (let song = 0; song < 70; song++) {
    // Take all routes and sends away again. Each strip has a level of its own.
    p.replaceSubmix({}, { TapeA: 'post', TapeB: 'post' }, {}, {})
    p.tune({ audioTapeASolo: 0 })
    for (const [i, bus] of strips.entries()) p.tune({
      [mixKey(bus, 'Dry')]: -i, [mixKey(bus, 'Solo')]: 0, [mixKey(bus, 'TapeA')]: -60, [mixKey(bus, 'TapeB')]: -60,
    })
    // Any edit that the desk refuses is no legal routing.
    const attempt = edit => {
      try {
        edit()
        return true
      } catch (error) {
        if (!(error instanceof RangeError)) throw error
        return false
      }
    }
    if (random() < .5) p.addReturn()
    for (let edits = 5 + Math.floor(random() * 8); edits--;) {
      const from = pick(strips), to = pick(strips), id = pick(p.returns)
      const kind = Math.floor(random() * 6)
      if (kind === 0) attempt(() => p.routeStrip(from, random() < .15 ? 'sends' : to))
      else if (kind === 1) {
        const stage = pick(['pre', 'post', 'mixer'])
        if (attempt(() => p.listenTo(from, to, stage))) seen[stage]++
      } else if (kind === 2) attempt(() => p.setSend(id, pick(p.returns), pick([-18, -12])))
      else if (kind === 3) attempt(() => p.routeReturn(id, to))
      else attempt(() => p.setSend(from, id, pick([-9, -3, 0])))
    }
    if (random() < .3) p.setReturnMode(pick(p.returns), 'pre')
    if (random() < .2) {
      p.tune(random() < .7 ? { [mixKey(pick(strips), 'Solo')]: 1 } : { audioTapeASolo: 1 })
      seen.solo++
    }
    const plans = stemPlans(p, strips)
    if (p.returns.some(from => p.returns.some(to => p.sendLevel(from, to) > -60))) seen.feedback++
    if (Object.keys(p.stripFeeds).length) seen.listening++
    // For a return this is what its effect plays by itself.
    const [mix, ...files] = plans.map(plan => {
      const { downstream = [], passing = [] } = plan
      const levels = levelsAtMain({ ...plan, downstream: [...downstream, ...passing.filter(id => !strips.includes(id))] }, places)
      // An effect on a strip is heard by itself exactly where the strip is.
      for (const [i, id] of places.entries()) if (strips.includes(id))
        assert.ok(downstream.includes(id) ? passing.includes(id) : !passing.includes(id) || !levels[i], `song ${song}, ${id}`)
      return levels
    })
    for (const [i, level] of mix.entries()) {
      const sum = files.reduce((all, file) => all + file[i], 0)
      // The ends of the loops that levelsAtMain leaves out add up to less than −80 dB.
      assert.ok(Math.abs(sum - level) < 1e-4, `song ${song}, ${places[i]}: ${sum} instead of ${level}`)
    }
  }
  for (const [kind, count] of Object.entries(seen)) assert.ok(count > 5, kind + ' ' + count)
})

// Stand-ins for an audio graph that nothing plays through. They keep the connections, and a
// script processor can be run by hand.
const rate = 48000
class Sound {
  constructor({ length, numberOfChannels = 2, sampleRate = rate }) {
    Object.assign(this, { length, numberOfChannels, sampleRate, duration: length / sampleRate })
    this.sides = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
  }
  getChannelData(side) { return this.sides[side] }
}
const calls = names => Object.fromEntries(names.map(name => [name, () => {}]))
/** Whatever else is read from a node is one of its parameters. */
const standIn = (context, extra) => new Proxy({
  context, targets: [], connect(to) { this.targets.push(to); return to },
  ...calls(['disconnect', 'start', 'stop', 'addEventListener', 'removeEventListener']), ...extra,
}, {
  get: (own, key) => own[key] ??= typeof key === 'symbol' || key === 'then' ? undefined : {
    value: 0, ...calls(['setValueAtTime', 'setTargetAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'cancelScheduledValues', 'setValueCurveAtTime']),
  },
})
/** The peak of a script over so many frames, with a square wave of this level coming in. */
function peakOf({ size, onaudioprocess }, frames, level, before = () => {}) {
  let peak = 0
  for (let at = 0; at < frames; at += size) {
    before(at / rate)
    const [inputBuffer, outputBuffer] = [0, 1].map(() => new Sound({ length: size }))
    for (const side of inputBuffer.sides) side.forEach((_, i) => { side[i] = i & 32 ? level : -level })
    onaudioprocess({ playbackTime: (at + size) / rate, inputBuffer, outputBuffer })
    for (const side of outputBuffer.sides) for (const x of side) peak = Math.max(peak, Math.abs(x))
  }
  return peak
}

/** Export mixed files and run the script of the only Constellation effect in the song.
 * Returns the peak that it plays in each file. */
async function effectInFiles(p, strips, level) {
  const peaks = []
  function Offline(numberOfChannels, length, sampleRate) {
    const scripts = []
    const ctx = new Proxy({
      currentTime: 0, sampleRate, length,
      async suspend(at) { ctx.currentTime = at },
      async resume() {},
      createBuffer: (sides, length, sampleRate) => new Sound({ numberOfChannels: sides, length, sampleRate }),
      createScriptProcessor(size) {
        scripts.push(standIn(ctx, { size }))
        return scripts.at(-1)
      },
      async startRendering() {
        // All pulses go out first, then the script takes them at their own time.
        await new Promise(setImmediate)
        assert.ok(scripts.length < 2)
        // A strip that is not heard in this file does not run.
        peaks.push(scripts.length ? peakOf(scripts[0], length, level) : 0)
        return new Sound({ numberOfChannels, length })
      },
    }, {
      get: (own, key) => own[key] ?? (String(key).startsWith('create') ? () => standIn(ctx) : undefined),
    })
    ctx.destination = standIn(ctx, { channelCount: numberOfChannels })
    return ctx
  }
  const before = { OfflineAudioContext: globalThis.OfflineAudioContext, AudioBuffer: globalThis.AudioBuffer }
  Object.assign(globalThis, { OfflineAudioContext: Offline, AudioBuffer: Sound })
  try {
    await renderStrips(p, strips, .3, { mixed: true }, () => {})
  } finally {
    for (const [name, value] of Object.entries(before)) if (value) globalThis[name] = value
    else delete globalThis[name]
  }
  return peaks
}

/** Record a short take on the first reel of a device, as Play does. A further copy has a name. */
function recordReel(p, patch, name) {
  let script
  const node = () => ({ connect: to => to, disconnect() {} })
  const ctx = { sampleRate: 48000, currentTime: 0, createGain: node, createScriptProcessor: () => script = node() }
  const unit = constellation.threeweirs.create(ctx, node(), undefined, name)
  unit.stream(p.scene, patch)
  unit.update({ ...patch, record1: 1, record2: 0, record3: 0 }, 48, 120)
  const sides = [0, 1].map(() => new Float32Array(4800).fill(.25))
  const buffer = { length: 4800, getChannelData: side => sides[side] }
  script.onaudioprocess({ inputBuffer: buffer, outputBuffer: { getChannelData: () => new Float32Array(4800) } })
  unit.close()
}

/** One effect on a strip, as the first of its kind or as a copy whose first one is gone. */
function soleEffect(p, strip, id, patch, copied = false) {
  addStripDevice(p, strip, 'constellation:' + id)
  const slot = p.constellation[id]
  const set = { ...slot, level: 100, patch: { ...slot.patch, ...patch } }
  p.setConstellation(copied ? {} : { [id]: set })
  const uid = copied ? p.addCopy({ module: id, ...set }) : undefined
  if (id === 'threeweirs') recordReel(p, set.patch, uid)
  return () => copied ? p.editCopy(uid, copy => ({ ...copy, on: false })) : p.setConstellation({ [id]: { ...set, on: false } })
}

for (const [id, patch] of [
  ['cavern', { knocks: 1, strength: 100, feedback: 0 }],
  // Reel 1 holds the take. Reel 2 records what comes in and plays it from the next step on.
  ['threeweirs', { clock: 0, record1: 0, record2: 1, record3: 0, length2: 1, offset2: 0, delay2: 0, level1: 127, level2: 127, wet: 0, dry: 100, output: 1 }],
  ['fourotters', { tone: 1 }],
]) test('what an effect plays by itself is in one mixed file only: ' + constellation[id].title, async t => {
  // The file that has it, and the place of the effect. An export takes a while, and the
  // places are the same for all effects. One of them goes through all.
  const soloed = ['on a soloed group', 1, (p, a, b, c) => {
    p.routeStrip(a, b)
    p.routeStrip(c, 'sends')
    p.tune({ [mixKey(b, 'Solo')]: 1 })
    return b
  }]
  for (const [title, home, build] of id !== 'cavern' ? [soloed] : [
    soloed,
    ['on a group', 1, (p, a, b) => { p.routeStrip(a, b); return b }],
    ['on a return', 0, (p, a, b) => {
      for (const from of [a, b]) p.setSend(from, 'A', 0)
      return 'TapeA'
    }],
    ['on a return into a track', 2, (p, a, b, c) => {
      for (const from of [a, b]) p.setSend(from, 'A', 0)
      p.routeReturn('A', c)
      return 'TapeA'
    }],
    ['on Main', 0, () => 'Master'],
  ]) {
    const p = new MusicProject()
    t.after(() => p.close())
    // The stand-ins can't run the tape of return A, and an export refuses a file without it.
    p.tune({ audioTapeAHeadBypass: 1 })
    const strips = [0, 1, 2].map(() => p.addAudioTrack())
    addStripDevice(p, build(p, ...strips), 'constellation:' + id)
    const slot = p.constellation[id]
    p.setConstellation({ [id]: { ...slot, level: 100, patch: { ...slot.patch, ...patch } } })
    if (id === 'threeweirs') recordReel(p, p.constellation[id].patch)
    const alone = await effectInFiles(p, strips, 0)
    assert.deepEqual(alone.map(peak => peak > .01), strips.map((_, i) => i === home), title + ' ' + alone)
    assert.deepEqual(alone.filter(peak => peak > 0).length, 1, title + ' ' + alone)
    // The internal tone of the Otters takes the place of the input everywhere.
    const fed = await effectInFiles(p, strips, .25)
    if (id === 'fourotters') assert.deepEqual(fed, alone, title)
    else for (const peak of fed) assert.ok(peak > .01, title + ' ' + fed)
  }
})

test('an effect that sounds with nothing coming in says so, for the files of an export', async () => {
  for (const [id, device] of Object.entries(constellation)) {
    if (device.kind !== 'effect') continue
    const base = Object.fromEntries(device.dials.map(d => [d.key, d.value]))
    for (const patch of [
      ...device.presets.map(preset => ({ ...base, ...preset.patch })),
      ...['min', 'max'].map(end => Object.fromEntries(device.dials.map(d => [d.key, d[end]]))),
    ]) {
      // The tape library is only in a browser.
      if ('slot' in patch) patch.slot = 0
      const scripts = [], sources = []
      const ctx = new Proxy({
        sampleRate: rate, currentTime: 0,
        createBuffer: (numberOfChannels, length, sampleRate) => new Sound({ numberOfChannels, length, sampleRate }),
        createScriptProcessor(size) {
          scripts.push(standIn(ctx, { size }))
          return scripts.at(-1)
        },
      }, {
        get: (own, key) => own[key] ?? (String(key).startsWith('create') ? () => {
          const node = standIn(ctx)
          if (/Oscillator|Source/.test(key)) sources.push(node)
          return node
        } : undefined),
      })
      const output = standIn(ctx)
      const restore = spectral.has(id) ? spectralContext(ctx) : undefined
      let unit
      try {
        unit = device.create(ctx, output)
        await unit.ready
        if (restore) assert.equal(scripts.length, 1, id + ' worklet')
        assert.equal(typeof unit.passOnly, device.playsAlone ? 'function' : 'undefined', id)
        if (device.playsAlone) continue
        unit.stream?.({}, patch)
        unit.hear?.(0)
        unit.update(patch, 48, 120)
        let step = 0
        for (const script of scripts)
          // An eighth of a second is one step at 120 bpm.
          assert.equal(peakOf(script, .3 * rate, 0, now => {
            ctx.currentTime = now
            for (; step / 8 < now + .05; step++) unit.pulse(patch, { step, time: step / 8, seconds: 1 / 8, root: 48, barSteps: 16 })
          }), 0, id)
        // An oscillator may move a delay time, but its own wave stays inside.
        const reached = new Set(sources)
        for (const node of reached) for (const to of node.targets ?? []) reached.add(to)
        assert.ok(!reached.has(output), id)
      } finally {
        restore?.()
        unit?.close()
      }
    }
  }
})

test('History closes the newer send before restoring a route that would feed back', t => {
  const { p, strips: [a, b] } = desk(t)
  const history = songHistory(t, p)
  p.addReturn()
  history.look()
  p.routeReturn('C', a)
  history.look()
  p.routeReturn('C', b)
  history.look()
  p.setSend(a, 'C', -6)
  assert.ok(history.undo())
  assert.equal(p.returnOutput('C'), b)
  history.undo()
  assert.equal(p.returnOutput('C'), a)
  // Pre and Post of C and D go back the same way as those of A and B.
  for (const id of ['A', 'C']) {
    const was = p.returnMode(id)
    history.look()
    p.setReturnMode(id, 'pre')
    history.undo()
    assert.equal(p.returnMode(id), was)
  }
  // A new return with the same letter keeps its own settings.
  history.look()
  p.setReturnMode('C', 'pre')
  history.look()
  p.removeReturn('C')
  p.addReturn()
  history.look()
  p.setReturnMode('C', 'pre')
  history.look()
  p.routeReturn('C', b)
  history.undo()
  assert.deepEqual([p.returnMode('C'), p.returnOutput('C')], ['pre', 'main'])
})

test('the sends of returns are off until somebody enables one', t => {
  const { p, docs, song } = desk(t)
  const history = songHistory(t, p)
  p.addReturn()
  p.addReturn()
  const plain = docs.save()
  for (const from of p.returns) for (const to of p.returns) {
    assert.equal(p.sendEnabled(from, to), false)
    assert.equal(p.canSend(from, to), true, 'A loop is allowed here')
    assert.equal(p.sendLevel(from, to), -60)
  }
  p.enableSend('A', 'A')
  p.enableSend('C', 'B')
  p.enableSend('B', 'D')
  assert.equal(p.sendLevel('A', 'A'), -60, 'Enabled, but still closed')
  assert.equal(patched(p)[3].TapeA, undefined)
  p.setSend('A', 'A', 0)
  p.setSend('C', 'B', -12)
  assert.throws(() => p.setSend('A', 'A', 0.1), /-60 to 0 dB/)
  const C = p.returnChannel('C')
  assert.deepEqual(patched(p)[3].TapeA, { levels: { TapeA: 0 } })
  assert.deepEqual(patched(p)[3].TapeB, { levels: { [C]: -12 } })
  assert.deepEqual(song().returns.A, { sends: { A: 0 } })
  assert.deepEqual(song().returns.D.sends, { B: -60 })
  const saved = docs.save()
  const other = desk(t, 0)
  other.docs.load(saved)
  assert.equal(other.docs.save(), saved)
  assert.deepEqual(patched(other.p), patched(p))
  // Both ends of a send come back with a return.
  for (const id of p.returns) {
    history.look()
    p.removeReturn(id)
    assert.equal(p.returns.some(to => p.returnLanes[to]?.sends?.[id] !== undefined), false)
    history.undo()
    assert.equal(docs.save(), saved, 'Return ' + id)
  }
  history.look()
  p.removeReturn('B')
  history.look()
  p.removeReturn('C')
  history.undo()
  history.undo()
  assert.equal(p.sendLevel('C', 'B'), -12)
  p.setSend('C', 'B', -60)
  assert.deepEqual([p.sendEnabled('C', 'B'), p.sendLevel('C', 'B')], [true, -60])
  for (const [from, to] of [['A', 'A'], ['C', 'B'], ['B', 'D']]) p.enableSend(from, to, false)
  assert.equal(docs.save(), plain)
  const good = JSON.parse(saved)
  for (const [name, returns] of Object.entries({
    'too loud': { ...good.returns, A: { sends: { A: 0.1 } } },
    'missing return': { C: { ...good.returns.C, sends: { D: -6 } } },
    'removed return': { A: null, B: { sends: { A: -6 } } },
    'strip on A': { ...good.returns, A: { sends: { Falls: -6 } } },
  })) assert.throws(() => docs.load(JSON.stringify({ ...good, returns })), undefined, name)
})

test('the mixer shows a send for every return, and clearing them can be undone', t => {
  const { p, docs, strips: [a, b, c] } = desk(t)
  const history = songHistory(t, p)
  p.addReturn()
  p.renameReturn('C', 'Hall')
  p.setSend(a, 'B', -6)
  p.setSend(a, 'C', -6)
  p.setSend(b, 'C', -9)
  p.setSend('B', 'C', -12)
  history.look()
  p.routeReturn('C', c)
  const rows = from => sendsOf(p, from).map(({ id, caption, max, off, blocked }) => [id, caption, max, !!off, !!blocked])
  assert.deepEqual(rows(a), [['A', 'A Echo', 6, false, false], ['B', 'B Reverb', 6, false, false], ['C', 'C Hall', 6, false, false]])
  assert.deepEqual(rows(c)[2], ['C', 'C Hall', 6, false, true], 'C plays into this track')
  assert.deepEqual(rows('B').map(([, , max, off]) => [max, off]), [[0, true], [0, true], [0, false]])
  const strips = returnStrips(p)
  assert.deepEqual([...strips.keys()], ['TapeA', 'TapeB', p.returnChannel('C')])
  assert.deepEqual([...strips.values()].map(strip => strip.letter + strip.ownName), ['A', 'B', 'CHall'])
  const before = docs.save()
  history.look()
  strips.get(p.returnChannel('C')).clearSends()
  assert.deepEqual([a, b, 'B'].map(from => p.sendLevel(from, 'C')), [-60, -60, -60])
  assert.ok(history.undo())
  assert.equal(docs.save(), before)
  // Reset strip closes the send that is no setting. One to a new return does not come back.
  resetSends(p, a)()
  assert.deepEqual([p.sendLevel(a, 'B'), p.sendLevel(a, 'C')], [-6, -60])
  history.look()
  p.removeReturn('C')
  p.addReturn()
  assert.equal(p.sendLevel(a, 'C'), -60)
})

test('the strip of a return that has gone still draws once', t => {
  const { p } = desk(t)
  p.addReturn()
  const before = returnStrips(p)
  for (const id of ['A', 'C']) {
    const strip = before.get(p.returnChannel(id))
    p.removeReturn(id)
    for (const part of ['io', 'routing']) assert.equal(typeof strip[part](), 'symbol', id + ' ' + part + ' has nothing to show')
    assert.equal(strip.status(p.settings), '')
  }
})

test('a return says why it is silent', t => {
  const { p, strips: [a] } = desk(t)
  p.addReturn()
  const say = id => returnState(p, id, p.settings)
  const C = p.returnChannel('C')
  assert.equal(say('C'), 'No effects')
  p.tune({ effectChains: { ...p.settings.effectChains, [C]: ['Reverb'] } })
  assert.equal(say('C'), 'No open sends')
  p.setSend(a, 'C', -6)
  assert.equal(say('C'), 'No input')
  p.receive('Wf33', 1)
  p.routeAudio(1, a)
  assert.equal(say('C'), 'Wet only')
  p.tune({ audioTapeASolo: 1 })
  assert.equal(say('C'), 'Other solo')
  assert.equal(stripState(p, a, p.settings), 'Other solo', 'A soloed return closes the tracks')
  p.tune({ audioTapeASolo: 0, [mixKey(C, 'Solo')]: 1 })
  assert.equal(say('C'), 'Wet only')
  assert.equal(p.audible(a), true, 'Its sends stay open')
  p.tune({ [mixKey(C, 'Solo')]: 0, [mixKey(C, 'Mute')]: 1 })
  assert.equal(say('C'), 'Muted')
  assert.equal(stripState(p, a, p.settings), '')
})

test('a muted track still feeds Pre unless another track is soloed', t => {
  const { p, strips: [a, b] } = desk(t)
  p.receive('Wf33', 1)
  p.routeAudio(1, a)
  p.setSend(a, 'A', 0)
  p.setReturnMode('A', 'pre')
  p.tune({ [mixKey(a, 'Mute')]: 1, [mixKey(a, 'Dry')]: -60 })
  const { mixer, tape } = graph()
  t.after(() => mixer.close())
  const read = () => {
    mixer.submix(...patched(p))
    mixer.update(p.settings)
    return [gainTo(mixer.inputs[a], tape.a.input), returnState(p, 'A', p.settings)]
  }
  assert.deepEqual(read(), [1, 'Wet only'])
  p.tune({ [mixKey(b, 'Solo')]: 1 })
  assert.deepEqual(read(), [0, 'No open sends'])
  p.tune({ [mixKey(b, 'Solo')]: 0, [mixKey(a, 'Mute')]: 0 })
  p.setReturnMode('A', 'post')
  assert.deepEqual(read(), [0, 'No open sends'])
  p.tune({ [mixKey(a, 'Dry')]: 0 })
  assert.deepEqual(read(), [1, 'Wet only'])
})

test('Pre on a receiving strip follows the soloed input through a return', t => {
  const { p, strips: [a, b, other] } = desk(t)
  p.receive('Wf33', 1)
  p.routeAudio(1, a)
  p.setSend(a, 'A', 0)
  p.routeReturn('A', b)
  p.setSend(b, 'B', 0)
  p.setReturnMode('B', 'pre')
  p.tune({ [mixKey(b, 'Mute')]: 1, [mixKey(a, 'Solo')]: 1 })
  const { mixer, tape } = graph()
  t.after(() => mixer.close())
  tape.a.input.connect(tape.a.post)
  mixer.submix(...patched(p))
  const read = () => {
    mixer.update(p.settings)
    return [gainTo(mixer.inputs[a], tape.b.input), returnState(p, 'B', p.settings)]
  }
  assert.deepEqual(read(), [1, 'Wet only'])
  p.tune({ [mixKey(a, 'Solo')]: 0, [mixKey(other, 'Solo')]: 1 })
  assert.deepEqual(read(), [0, 'No open sends'])
})

test('what goes back into a return never exceeds the ceiling', () => {
  for (const x of [0, 0.001, 0.1, loopKnee]) assert.equal(loopLimit(x), x, 'Quiet sound passes unchanged')
  let last = 0
  for (let x = 0; x < 50; x += 0.01) {
    const y = loopLimit(x)
    assert.ok(y >= last && y <= loopCeiling && y <= x + 1e-12)
    assert.equal(loopLimit(-x), -y)
    last = y
  }
  assert.ok(last > loopCeiling - 1e-9)
  assert.equal(returnSendTop, 0)
})

/** Loudest path from one node to another, as a gain. */
function gainTo(from, to, seen = []) {
  if (from === to) return 1
  assert.equal(seen.includes(from), false, 'feedback loop')
  const own = from.gain?.value ?? 1
  return own * Math.max(0, ...[...from.targets].map(next => gainTo(next, to, [...seen, from])))
}
const near = (a, b, label) => assert.ok(Math.abs(a - b) < 1e-9, `${label}: ${a} instead of ${b}`)
const amp = db => 10 ** (db / 20)

test('one strip feeds four returns at once, before or after its fader', () => {
  const { mixer, main, a, b } = graph()
  const [c, d] = spareStrips
  const from = mixer.strip('Falls')
  const s = { ...defaults, [mixKey('Falls', 'Dry')]: -6, [mixKey('Falls', 'TapeA')]: -3, [mixKey('Falls', 'TapeB')]: -9 }
  const returns = {
    [c]: { mode: 'post', levels: { Falls: -12 } },
    [d]: { mode: 'pre', levels: { Falls: -15 } },
  }
  mixer.submix({}, { TapeA: 'post', TapeB: 'pre' }, {}, returns)
  const read = () => [a, b, mixer.inputs[c], mixer.inputs[d]].map(node => gainTo(from.post, node))
  const expect = (levels, label) => {
    for (const [i, gain] of read().entries()) near(gain, levels[i], label + ' ' + 'ABCD'[i])
  }
  mixer.update(s)
  expect([amp(-9), amp(-9), amp(-18), amp(-15)], 'open')
  near(gainTo(from.post, main), amp(-6), 'dry')
  mixer.updateDry({ ...s, [mixKey('Falls', 'Dry')]: 0 })
  expect([amp(-3), amp(-9), amp(-12), amp(-15)], 'fader')
  mixer.update({ ...s, [mixKey('Falls', 'Mute')]: 1 })
  expect([0, amp(-9), 0, amp(-15)], 'mute')
  mixer.update({ ...s, [mixKey('Birds', 'Solo')]: 1 })
  expect([0, 0, 0, 0], 'another strip soloed')
  mixer.update({ ...s, [mixKey('Falls', 'Solo')]: 1 })
  expect([amp(-9), amp(-9), amp(-18), amp(-15)], 'soloed')
  for (const solo of ['audioTapeASolo', mixKey(c, 'Solo'), mixKey(d, 'Solo')]) {
    mixer.update({ ...s, [solo]: 1 })
    expect([amp(-9), amp(-9), amp(-18), amp(-15)], solo + ' keeps the feeds')
    near(gainTo(from.output, main), 0, solo + ' closes the dry sound')
  }
  // Its own sends stay shut, whatever a file or a script says.
  mixer.update({ ...s, [mixKey(c, 'TapeA')]: 0, [mixKey(c, 'TapeB')]: 0, [mixKey(c, 'Dry')]: 0 })
  near(gainTo(mixer.strip(c).balance, a), 0, 'C to A')
  near(gainTo(mixer.strip(c).balance, b), 0, 'C to B')
  near(gainTo(mixer.strip(c).output, main), 0, 'An empty return adds no dry copy')
  mixer.submix({}, { TapeA: 'post', TapeB: 'pre' })
  mixer.update(s)
  expect([amp(-9), amp(-9), 0, 0], 'removed')
  near(gainTo(mixer.strip(c).output, main), 1, 'The strip is a strip again')
  mixer.close()
})

test('a return plays into a strip, and a solo keeps that way open', () => {
  const { mixer, main, tape } = graph()
  const s = { ...defaults, [mixKey('Falls', 'TapeB')]: -60, [mixKey('Falls', 'TapeA')]: -6 }
  for (const { id } of mixerBuses) if (id !== 'Falls') Object.assign(s, { [mixKey(id, 'TapeA')]: -60, [mixKey(id, 'TapeB')]: -60 })
  const to = (from, target) => gainTo(from, target)
  const dry = id => to(mixer.strip(id).post, main)
  mixer.submix({ Birds: 'Field' }, undefined, {}, { TapeA: { levels: {}, to: 'Drone' } })
  mixer.update(s)
  assert.equal(tape.a.output.targets.has(main), false)
  near(to(tape.a.post, main), 1, 'A through Drone')
  near(dry('Falls'), 1, 'Falls')
  // Solo a return: only what passes through its own strip is left.
  mixer.update({ ...s, audioTapeASolo: 1 })
  near(dry('Falls'), 0, 'Falls beside a soloed return')
  near(dry('Birds'), 0, 'Birds beside a soloed return')
  near(to(tape.a.post, main), 1, 'The soloed return')
  mixer.update({ ...s, audioTapeBSolo: 1 })
  near(to(tape.a.output, main), 0, 'A strip that carries another return')
  // Solo a strip: the returns it feeds stay audible, wherever they play.
  mixer.update({ ...s, [mixKey('Falls', 'Solo')]: 1 })
  near(to(tape.a.output, main), 1, 'The return of a soloed strip')
  near(dry('Field'), 0, 'Other strips')
  mixer.update({ ...s, [mixKey('Field', 'Solo')]: 1 })
  near(to(tape.a.output, main), 0, 'Nobody feeds the return')
  mixer.submix({}, undefined, {}, { TapeA: { levels: {}, to: 'sends' } })
  mixer.update(s)
  near(to(tape.a.output, main), 0, 'Sends only')
  mixer.submix({}, undefined, {}, {})
  mixer.update(s)
  assert.deepEqual([...tape.a.output.targets], [main])
  near(dry('Drone'), 1, 'Drone is a plain strip again')
  mixer.close()
})

test('solo hears a return through a track and a group without their own voices or monitors', t => {
  const { p, strips: [a, b, group, mic, other] } = desk(t, 5)
  p.setSend(a, 'A', 0)
  p.routeReturn('A', b)
  p.routeStrip(b, group)
  p.routeStrip(other, group)
  p.listenTo(b, mic, 'pre', 'in')
  const { mixer, main, tape } = graph()
  t.after(() => mixer.close())
  mixer.submix(...patched(p))
  // The rack here has a unity effect. In 10 ms at 48 kHz these five tones
  // each complete a whole number of cycles, so they can be measured separately.
  tape.a.input.connect(tape.a.post)
  const notes = [a, b, group, mic, other].map((bus, i) => ({
    bus, tone: Float64Array.from({ length: 480 }, (_, j) => Math.sin(2 * Math.PI * (i + 2) * j / 480)),
  }))
  const hear = edits => {
    mixer.update({ ...p.settings, ...edits })
    tape.a.output.gain.value = edits.audioTapeAMute ? 0 : 1
    const mix = new Float64Array(480)
    for (const { bus, tone } of notes) {
      const level = transfer(mixer.inputs[bus], main)
      tone.forEach((x, i) => { mix[i] += x * level })
    }
    return notes.flatMap(({ bus, tone }) => {
      const level = tone.reduce((sum, x, i) => sum + x * mix[i], 0) / 240
      return Math.abs(level) > 1e-8 ? [bus] : []
    })
  }
  assert.deepEqual(hear({}), [a, b, group, mic, other])
  assert.deepEqual(hear({ audioTapeASolo: 1 }), [a])
  assert.deepEqual(hear({ audioTapeASolo: 1, audioTapeAMute: 1 }), [])
  assert.deepEqual(hear({ [mixKey(a, 'Solo')]: 1 }), [a])
  assert.equal(gainTo(tape.a.output, main), 1, 'solo in place keeps the wet path')
  assert.deepEqual(hear({}), [a, b, group, mic, other])
  // The same microphone can be the input we actually asked to hear.
  p.listenTo(a, mic, 'pre', 'in')
  mixer.submix(...patched(p))
  assert.deepEqual(hear({ [mixKey(a, 'Solo')]: 1 }), [a, mic])
})

/** The mixer on the frames that Music plays. It reads the sum of all paths
 * from the input of a strip to a node, with some dials turned. */
function playing(t, p) {
  const { mixer, main, tape } = graph()
  t.after(() => mixer.close())
  // The rack here has a unity effect.
  for (const unit of [tape.a, tape.b]) unit.input.connect(unit.post)
  mixer.submix(...patched(p))
  const levels = (to, dials) => {
    mixer.update({ ...p.frame(0), ...dials })
    return Object.fromEntries(p.tracks.audio.flatMap(bus => {
      const level = transfer(mixer.inputs[bus], to)
      return level > 1e-9 ? [[bus, +level.toFixed(6)]] : []
    }))
  }
  return { mixer, main, tape, levels }
}

test('soloing a track plays it through its group, without what else plays there', t => {
  const { p, strips: [a, group, next, other, mic] } = desk(t, 5)
  p.routeStrip(a, group)
  p.routeStrip(group, next)
  p.routeStrip(other, next)
  p.listenTo(group, mic, 'pre')
  p.setSend(group, 'B', -6)
  p.tune({ audioTapeBLevel: 0 })
  const { main, tape, levels } = playing(t, p)
  const both = solo => [levels(main, { [mixKey(solo, 'Solo')]: 1 }), levels(tape.b.input, { [mixKey(solo, 'Solo')]: 1 })]
  const wet = +amp(-6).toFixed(6), sum = +(1 + amp(-6)).toFixed(6)
  assert.deepEqual(both(a), [{ [a]: sum }, { [a]: wet }], 'one track of the group')
  assert.deepEqual(both(group), [{ [a]: sum, [group]: sum, [mic]: sum }, { [a]: wet, [group]: wet, [mic]: wet }], 'the group')
  assert.deepEqual(both(next), [
    { [a]: sum, [group]: sum, [next]: 1, [other]: 1, [mic]: sum }, { [a]: wet, [group]: wet, [mic]: wet },
  ], 'the group behind it')
  assert.deepEqual(both(other), [{ [other]: 1 }, {}], 'another track')
})

test('a soloed track keeps the track it listens to', t => {
  const { p, strips: [a, group, source, listener] } = desk(t, 4)
  p.routeStrip(a, group)
  const { mixer, main, levels } = playing(t, p)
  for (const stage of ['pre', 'post']) {
    p.listenTo(listener, source, stage)
    mixer.submix(...patched(p))
    assert.deepEqual(levels(main, { [mixKey(listener, 'Solo')]: 1 }), { [source]: 1, [listener]: 1 }, stage)
    assert.deepEqual(levels(main, { [mixKey(a, 'Solo')]: 1 }), { [a]: 1 }, stage)
  }
})

test('automation cannot open a send that would feed back', () => {
  const { mixer, main, a, tape } = graph()
  const s = { ...defaults, [mixKey('Falls', 'TapeA')]: -6, [mixKey('Drone', 'TapeA')]: -6 }
  const sent = id => gainTo(mixer.strip(id).post, a)
  mixer.update(s)
  near(sent('Drone'), amp(-6), 'before')
  // An open send is cut before the return connects.
  mixer.submix({}, undefined, {}, { TapeA: { levels: {}, to: 'Drone' } })
  mixer.update(s)
  near(sent('Drone'), 0, 'inside the loop')
  near(sent('Falls'), amp(-6), 'outside the loop')
  gainTo(tape.a.output, main)
  mixer.submix({ Falls: 'Drone' }, undefined, {}, { TapeA: { levels: {}, to: 'Falls' } })
  mixer.update(s)
  near(sent('Falls') + sent('Drone'), 0, 'a longer loop')
  mixer.submix({}, undefined, {}, {})
  mixer.update(s)
  near(sent('Drone'), amp(-6), 'open again')
  mixer.close()
})

test('lending a strip disconnects the old track sends before a return can play back through it', () => {
  const { mixer, main, tape } = graph()
  const [c] = spareStrips
  tape.a.input.connect(tape.a.post)
  mixer.update({ ...defaults, [mixKey(c, 'TapeA')]: 0 })
  near(gainTo(mixer.strip(c).post, tape.a.input), 1, 'track sends to A')
  mixer.submix({}, undefined, {}, {
    TapeA: { levels: {}, to: 'Falls' },
    [c]: { mode: 'post', levels: { Falls: -6 } },
  })
  mixer.update({ ...defaults })
  gainTo(tape.a.input, main)
  mixer.close()
})

test('closing a send lets the next one play in the other direction', () => {
  const { mixer, a, b } = graph()
  const s = { ...defaults }
  for (const { id } of mixerBuses) for (const to of ['TapeA', 'TapeB']) s[mixKey(id, to)] = -60
  mixer.submix({}, undefined, {}, { TapeA: { levels: {}, to: 'Drone' }, TapeB: { levels: {}, to: 'Falls' } })
  for (const [from, to] of [['Falls', 'TapeA'], ['Drone', 'TapeB'], ['Falls', 'TapeA']]) {
    mixer.update({ ...s, [mixKey(from, to)]: 0 })
    near(gainTo(mixer.strip(from).post, to === 'TapeA' ? a : b), 1, from + ' to ' + to)
    mixer.update(s)
  }
  mixer.close()
})

test('a return feeds itself through the limiter and other returns directly', () => {
  const { mixer, main, a, b, tape, seen } = graph()
  const [c] = spareStrips
  const s = { ...defaults, audioTapeALevel: -6 }
  for (const { id } of mixerBuses) Object.assign(s, { [mixKey(id, 'TapeA')]: -60, [mixKey(id, 'TapeB')]: -60 })
  s[mixKey('Falls', 'TapeA')] = 0
  const loops = { TapeA: { levels: { TapeA: -3 } }, TapeB: { levels: { TapeA: -9 } }, [c]: { mode: 'pre', levels: { TapeA: -12 } } }
  mixer.submix({}, { TapeA: 'post', TapeB: 'legacy' }, {}, loops)
  mixer.update(s)
  // The limiter works at a quarter of the level. Only A leads back to itself.
  const into = (from, target) => gainTo(from, target) * (target === a ? 4 : 1)
  near(into(tape.a.post, a), amp(-9), 'A to A after its level')
  near(into(tape.a.post, b), amp(-9), 'A to B before its level')
  near(into(tape.a.post, mixer.inputs[c]), amp(-12), 'A to C before its pan')
  assert.deepEqual(seen.at(-1).slice(0, 2), [true, true], 'B wakes up through A')
  mixer.update({ ...s, audioTapeAMute: 1 })
  near(into(tape.a.post, a), 0, 'Mute closes a post send')
  near(into(tape.a.post, mixer.inputs[c]), amp(-12), 'and leaves a pre send')
  // Soloing B keeps A at work, because B listens to it.
  mixer.update({ ...s, audioTapeBSolo: 1 })
  assert.deepEqual([seen.at(-1)[2], seen.at(-1)[5]], [true, true])
  near(into(tape.a.post, b), amp(-9), 'A still feeds the soloed return')
  // Nobody feeds A. Its own loop does not keep it running.
  mixer.update({ ...s, [mixKey('Falls', 'TapeA')]: -60 })
  assert.deepEqual(seen.at(-1).slice(0, 2), [false, false])
  mixer.submix({}, undefined, {}, {})
  mixer.update(s)
  near(gainTo(tape.a.post, a), 0, 'All links gone')
  gainTo(tape.a.post, main)
  mixer.close()
})

test('a live self-send fades at the bottom stop and a quick reversal keeps the same limiter', t => {
  const { ctx, mixer, tape, a } = graph()
  t.after(() => mixer.close())
  const s = { ...quietSends(), audioTapeALevel: 0 }
  const set = db => mixer.submix({}, { TapeA: 'post', TapeB: 'post' }, {}, returnGraph({ A: { sends: { A: db } } }))
  set(-6)
  mixer.update(s)
  const { balance, output } = tape.a
  const level = [...balance.targets].find(node => node !== output)
  assert.ok(level)
  ctx.currentTime = 1
  set(-60)
  assert.equal(level.gain.value, 0, 'schedule the normal gain glide before unplugging')
  assert.ok(balance.targets.has(level))
  ctx.currentTime += .05
  set(-3)
  assert.ok(balance.targets.has(level))
  near(transfer(tape.a.post, a), amp(-3), 'one feedback path')
  ctx.currentTime += .2
  mixer.update(s)
  assert.ok(balance.targets.has(level))
  set(-60)
  ctx.currentTime += .2
  mixer.update(s)
  assert.ok(!balance.targets.has(level))
  assert.equal(transfer(tape.a.post, a), 0)
  set(-6)
  set(-60)
  mixer.submix({}, undefined, {}, returnGraph({ A: null }))
  assert.deepEqual([...balance.targets], [output], 'removing A drops the closing loop immediately')
})

test('the audio clock closes only the retiring self-send if mixer updates stop', t => {
  const { ctx, mixer, tape, seen } = graph()
  t.after(() => mixer.close())
  const markers = []
  const create = ctx.createConstantSource
  ctx.createConstantSource = () => {
    const marker = create()
    marker.stop = at => { marker.at = at }
    markers.push(marker)
    return marker
  }
  const set = db => mixer.submix({}, undefined, {}, returnGraph({ A: { sends: { A: db } } }))
  set(-6)
  mixer.update({ ...quietSends(), audioTapeALevel: 0 })
  const { balance, output } = tape.a
  const level = [...balance.targets].find(node => node !== output)
  assert.ok(level)
  ctx.currentTime = 1
  set(-60)
  const old = markers.at(-1)
  ctx.currentTime += .05
  set(-3)
  old.onended()
  assert.ok(balance.targets.has(level), 'a late completion cannot remove a reopened send')
  set(-60)
  const last = markers.at(-1)
  assert.ok(last.at >= ctx.currentTime + .14)
  mixer.silence()
  const updates = seen.length
  ctx.currentTime = last.at
  last.onended()
  assert.deepEqual([...balance.targets], [output])
  assert.equal(seen.length, updates, 'the deadline cannot restart the deck')
})

test('a fading self-send keeps its original tap through a mode change and detaches on close', () => {
  const { ctx, mixer, tape } = graph()
  const set = (db, mode) => mixer.submix({}, { TapeA: mode, TapeB: 'post' }, {},
    returnGraph({ A: { to: 'Drone', sends: { A: db } } }))
  set(-6, 'post')
  mixer.update({ ...quietSends(), audioTapeALevel: 0, audioTapeAPan: 100 })
  const { post, balance, output } = tape.a
  const level = [...balance.targets].find(node => node !== output)
  assert.ok(level)
  const glides = []
  level.gain.setTargetAtTime = (...args) => glides.push(args)
  ctx.currentTime = 1
  set(-60, 'post')
  ctx.currentTime += .003
  set(-60, 'pre')
  assert.deepEqual(glides, [[0, 1, .009]], 'one glide despite a new send mode')
  assert.ok(balance.targets.has(level), 'the fading wire still hears the panner')
  assert.ok(!post.targets.has(level))
  mixer.close()
  assert.ok(!balance.targets.has(level), 'there may be no next update to release the wire')
  assert.equal(level.targets.size, 0)
})

// Add every path. For a limiter, read its small-signal gain at the centre of the curve.
function transfer(node, end) {
  if (node === end) return 1
  const mid = node.curve ? (node.curve.length - 1) / 2 : 0
  const slope = node.curve ? (node.curve[mid + 1] - node.curve[mid]) * mid : 1
  return (node.gain?.value ?? 1) * slope * [...node.targets].reduce((sum, to) => sum + transfer(to, end), 0)
}

// A browser makes each delay line in a loop at least 128 frames long, whatever it is asked for.
test('the loop of a return has one delay line, whatever the return waits for', async t => {
  const before = globalThis.AudioWorkletNode
  t.after(() => { globalThis.AudioWorkletNode = before })
  const [c, d] = spareStrips
  const to = (mode, levels) => ({ mode, levels })
  for (const rate of [44100, 48000, 96000]) for (const [label, returns, hops] of [
    ['after the level', { [c]: to('post', { Falls: -3, [c]: -12 }), [d]: to('post', { Falls: -3 }) }, 1],
    ['before the pan', { [c]: to('pre', { Falls: -3, [c]: -12 }), [d]: to('post', { Falls: -3 }) }, 1],
    ['by way of another return', { [c]: to('post', { Falls: -3, [d]: -12 }), [d]: to('post', { [c]: -12 }) }, 2],
  ]) {
    const { ctx, mixer, main } = graph(true, rate)
    ctx.audioWorklet = { async addModule() {} }
    globalThis.AudioWorkletNode = class {
      constructor() {
        Object.assign(this, ctx.createGain(), { port: { postMessage() {}, close() {} } })
      }
    }
    // Original HD on D takes longer than the standard model on C, so C has a wait left.
    const s = { ...quietSends(), alignTapeAndUndertow: true, hostedChains: {}, effectChains: { [c]: ['AUDIOWARMER'], [d]: ['AUDIOWARMER'], TapeA: [], TapeB: [] } }
    for (const [id, model] of [[c, 0], [d, 5]]) {
      const keys = deviceKeys(id)
      Object.assign(s, { [keys.audioWarmModel]: model, [keys.audioWarmBypass]: 0, [keys.audioWarmMix]: 50 })
    }
    /** The delay lines on each way from the input of C to this node, in frames, past no other one. */
    const lines = (end, past) => {
      const ways = []
      const follow = (node, seen, found) => {
        if (seen.length && node === end) return ways.push(found)
        if (seen.includes(node) || node === past || node.gain?.value === 0) return
        const next = node.delayTime ? [...found, Math.round(node.delayTime.value * rate)] : found
        for (const target of node.targets) follow(target, [...seen, node], next)
      }
      follow(mixer.inputs[c], [], [])
      return ways
    }
    const wait = Math.round(mixTiming(s, undefined, rate, true, returns).returns * rate)
    const own = rate < 80000 ? 4 : 2
    const check = (loop, out, when) => {
      const name = `${label} at ${rate} Hz, ${when}`
      const around = lines(mixer.inputs[c])
      if (loop) assert.ok(around.length, name)
      for (const way of around) assert.deepEqual(way, Array(hops).fill(0), name)
      // Straight to Main, not through the other return.
      assert.deepEqual(lines(main, mixer.inputs[d]), [[out]], name + ', to Main')
      // An export skips this much of the file of a return.
      assert.equal(Math.round((mixer.tapSeconds(c, 'mixer') - mixer.tapSeconds(c, 'pre')) * rate), wait, name + ', in its own file')
    }
    mixer.submix({}, undefined, {}, returns)
    mixer.update(s)
    await mixer.ready
    mixer.update(s)
    check(true, wait - own, 'loaded')
    // Without the send back it waits just as long, and then once more with it.
    mixer.submix({}, undefined, {}, { [c]: to('post', { Falls: -3 }), [d]: to('post', { Falls: -3 }) })
    mixer.update(s)
    check(false, wait - own, 'without the send back')
    mixer.submix({}, undefined, {}, returns)
    mixer.update(s)
    check(true, wait - own, 'with it again')
    mixer.close()
  }
})

test('two full feedback mixes decay and a one-way send passes unity without a limiter', t => {
  const { p, strips: [bus] } = desk(t)
  const { mixer, tape } = graph()
  t.after(() => mixer.close())
  p.setSend(bus, 'A', 0)
  p.tune({ audioTapeALevel: 0, audioTapeBLevel: 0 })
  for (const id of p.returns) {
    p.setReturnMode(id, 'post')
    for (const to of p.returns) p.setSend(id, to, 0)
  }
  const play = () => {
    mixer.submix(...patched(p))
    mixer.update(p.settings)
  }
  play()
  for (const to of [tape.a, tape.b]) {
    const sum = transfer(tape.a.post, to.input) + transfer(tape.b.post, to.input)
    assert.ok(sum > 0 && sum < 1, 'two coherent returns feed back ' + sum + ' times the last pass')
  }
  // A still feeds itself, but B no longer feeds back into A. A → B is in series.
  p.enableSend('B', 'A', false)
  play()
  assert.equal(gainTo(tape.a.post, tape.b.input), 1)
  p.enableSend('B', 'A')
  play()
  assert.equal(gainTo(tape.a.post, tape.b.input), 1, 'enabled at −60 is still shut')
  p.setSend('B', 'A', -6)
  play()
  assert.ok(gainTo(tape.a.post, tape.b.input) < 1, 'the loop is protected again')
})

test('feedback that comes back along two tracks at once dies away too', t => {
  const { p, strips: [source, first, second] } = desk(t)
  const { mixer, tape } = graph()
  t.after(() => mixer.close())
  p.tune({ audioTapeALevel: 0, audioTapeBLevel: 0 })
  p.setSend(source, 'A', 0)
  p.routeReturn('A', first)
  p.routeStrip(first, second)
  for (const bus of [first, second]) p.setSend(bus, 'B', 0)
  const out = () => transfer(tape.a.post, tape.b.input)
  const around = () => out() * transfer(tape.b.post, tape.a.input)
  const play = dials => {
    mixer.submix(...patched(p))
    mixer.update({ ...p.frame(0), ...dials })
  }
  play()
  assert.equal(out(), 2, 'without a way back both copies stay as they are')
  p.setSend('B', 'A', 0)
  // Each pass keeps 90% at most, whichever faders make up the sum.
  const secondDry = mixKey(second, 'Dry')
  for (const [label, dials, sum] of [
    ['two copies', {}, 2],
    ['one send closed', { [mixKey(second, 'TapeB')]: -60 }, 1],
    ['one track muted', { [mixKey(second, 'Mute')]: 1 }, 1],
    ['a fader above unity', { [secondDry]: 6 }, 1 + amp(6)],
    ['a loud return', { audioTapeBLevel: 6 }, 2],
  ]) {
    play(dials)
    near(out(), sum, label)
    near(around(), 0.9, label)
  }
  // A quiet way round is left as it is set.
  play({ [mixKey(first, 'Dry')]: -12 })
  near(around(), 2 * amp(-12), 'below the limit')
  // The audio clock can move a fader before the next picture.
  play({ [secondDry]: -60 })
  mixer.updateDry({ ...p.frame(0), [secondDry]: 0 })
  near(around(), 0.9, 'a fader that opens between pictures')
})

test('a held feedback mix still follows edits to the same frame', t => {
  const { mixer, tape } = graph()
  t.after(() => mixer.close())
  const frame = { ...quietSends(), audioTapeALevel: 0, audioTapeAPan: 0 }
  const set = db => mixer.submix({}, { TapeA: 'post', TapeB: 'post' }, {}, returnGraph({ A: { sends: { A: db } } }))
  const check = (expected, label) => {
    mixer.update(frame)
    near(transfer(tape.a.post, tape.a.input), expected, label)
  }
  set(0)
  for (let i = 0; i < 100; i++) check(.9, 'one full loop')
  frame.audioTapeALevel = -12
  check(amp(-12), 'let a quiet return through unchanged')
  frame.audioTapeALevel = 0
  frame.audioTapeAPan = 100
  const folded = loopGrowth([{ from: 'TapeA', to: 'TapeA', delayed: true, gain: 1, pan: 1 }])
  check(.9 / folded, 'a new pan changes the safe gain')
  frame.audioTapeAPan = 0
  check(.9, 'centre again')
  set(-9)
  check(amp(-9), 'a new send level with the same frame')
})

test('the growth of a loop counts every path and both pans', () => {
  const wire = (from, to, delayed = false, gain = 1, pan = 0) => ({ from, to, gain, pan, delayed })
  const growth = (wires, expected, label) => {
    const got = loopGrowth(wires)
    // Never below the exact value, and at most 2% above it.
    assert.ok(got >= expected - 1e-9 && got <= expected * 1.02, `${label}: ${got} instead of ${expected}`)
  }
  growth([wire('A', 'A', true, amp(-6))], amp(-6), 'a return into itself')
  growth([wire('A', 'A', true), wire('A', 'B', true), wire('B', 'A', true), wire('B', 'B', true)], 2, 'all four sends')
  // One pass takes two sends here, so each of them accounts for half the loss.
  growth([wire('A', 'B', true), wire('B', 'A', true, amp(-12))], amp(-6), 'there and back')
  growth([wire('B', 'A', true), wire('A', 'x'), wire('x', 'y'), wire('x', 'B'), wire('y', 'B')], 2, 'two tracks')
  // Hard right leaves one ear. It cannot get louder however often it goes round.
  growth([wire('A', 'A', true, 1, 1)], 1, 'one pan')
  // Half right, then half left: each pan folds part of one ear into the other.
  // With c = cos 45° the larger eigenvalue of [[1, c], [0, c]] · [[c, 0], [c, 1]] is 1.602.
  growth([wire('B', 'A', true), wire('A', 'x', false, 1, 0.5), wire('x', 'B', false, 1, -0.5)], 1.6016, 'two opposite pans')
  assert.equal(loopGrowth([wire('A', 'x'), wire('B', 'A', true)]), 0, 'a loop that is open')
})

test('a track send can close and reopen a circle during playback', t => {
  const { p, strips: [source, group] } = desk(t)
  const { mixer, tape } = graph()
  t.after(() => mixer.close())
  p.tune({ audioTapeBLevel: 0 })
  p.setSend(source, 'B', 0)
  p.setSend('B', 'A', 0)
  p.routeReturn('A', group)
  mixer.submix(...patched(p))
  // An automated send changes without a routing edit.
  const send = db => {
    mixer.update({ ...p.settings, [mixKey(group, 'TapeB')]: db })
    return gainTo(tape.b.post, tape.a.input)
  }
  assert.equal(send(-60), 1)
  const feedback = send(0)
  assert.ok(feedback > 0 && feedback < 1)
  assert.equal(send(-60), 1)
})

test('a lent strip can turn into a group and back without a loop', () => {
  const { mixer, main } = graph()
  const [c] = spareStrips
  const lane = { [c]: { mode: 'post', levels: { Falls: 0 } } }
  const { output } = mixer.strip(c)
  const s = { ...defaults }
  mixer.update(s)
  for (const [paths, returns] of [
    [{}, lane], [{ [c]: 'Falls' }, {}], [{}, lane], [{ Falls: c }, {}], [{}, {}], [{ [c]: 'Birds' }, {}], [{}, lane], [{}, {}],
  ]) {
    mixer.submix(paths, undefined, {}, returns)
    mixer.update(s)
    gainTo(mixer.strip('Falls').balance, main)
    gainTo(output, main)
    assert.equal(output.targets.size, 1)
  }
  mixer.close()
})

test('effects on a lent strip delay the returns, not the strips', () => {
  const [c] = spareStrips
  const s = { ...defaults, ['audioFx' + c + 'GlueMix']: 100, ['audioFx' + c + 'GlueBypass']: 0, ['audioFx' + c + 'GlueLookahead']: 2 }
  const as = lent => mixTiming(s, undefined, 48000, true, lent)
  assert.ok(as().sources > 0 && as().returns === 0)
  assert.deepEqual(as({ [c]: {} }), { sources: 0, returns: as().sources })
})

test('a simulator mixer keeps its original input, fader and shared dry path', t => {
  const { initialGains, mixer } = graph(false)
  t.after(() => mixer.close())
  // Two per strip plus the shared dry sum and the output of its delay.
  assert.equal(initialGains, 2 * mixerBuses.length + 2)
  mixer.update(defaults)
  for (const { id } of mixerBuses) assert.equal(mixer.insert(id).tap('Source', () => {}), mixer.inputs[id])
})

for (const tap of [false, true]) test('solo A through a strip excludes its ' + (tap ? 'monitored input' : 'local signal'), t => {
  const { mixer, main, tape } = graph()
  t.after(() => mixer.close())
  const s = { ...defaults, [mixKey('Drone', 'Dry')]: 0, audioTapeASolo: 1 }
  for (const { id } of mixerBuses) for (const to of ['TapeA', 'TapeB']) s[mixKey(id, to)] = -60
  s[mixKey('Falls', 'TapeA')] = -6
  const feeds = tap ? { Drone: { bus: 'Field', stage: 'post' } } : {}
  mixer.submix({}, undefined, feeds, { TapeA: { levels: {}, to: 'Drone' } })
  mixer.update(s)
  near(gainTo(tape.a.post, main), 1, 'return path')
  near(gainTo(mixer.inputs[tap ? 'Field' : 'Drone'], main), 0, 'dry signal')
})

for (const id of ['TapeB', 'Field']) test('routing A through a flat strip preserves timing with Glue on ' + id, t => {
  const { mixer, main, tape } = graph()
  t.after(() => mixer.close())
  const plan = mixTiming({ ['audioFx' + id + 'GlueMix']: 100, ['audioFx' + id + 'GlueBypass']: 0, ['audioFx' + id + 'GlueLookahead']: 2 })
  assert.equal(plan.sources + plan.returns, .01)
  const s = { ...defaults, [mixKey('Falls', 'TapeA')]: -6, [mixKey('Drone', 'Dry')]: 0 }
  function delays(node, seconds = 0) {
    if (node === main) return [seconds]
    if (node.gain?.value === 0) return []
    return [...node.targets].flatMap(next => delays(next, seconds + (node.delayTime?.value ?? 0)))
  }
  mixer.update(s, plan)
  const before = delays(tape.a.output)
  assert.deepEqual(before, [0])
  mixer.submix({}, undefined, {}, { TapeA: { levels: {}, to: 'Drone' } })
  mixer.update(s, plan)
  assert.deepEqual(delays(tape.a.output), before)
})

// Give each source exactly one way through the routing under test.
function quietSends() {
  const s = { ...defaults }
  for (const { id } of mixerBuses) for (const to of ['TapeA', 'TapeB']) s[mixKey(id, to)] = -60
  s[mixKey('Falls', 'TapeA')] = 0
  return s
}

test('solo A follows its group through two strips, excluding other inputs at both joins', t => {
  const { mixer, main, tape, ctx } = graph()
  t.after(() => mixer.close())
  const s = quietSends()
  const pre = ctx.createGain(), post = ctx.createGain()
  t.after(mixer.connectTap('Drone', 'pre', pre))
  t.after(mixer.connectTap('Drone', 'post', post))
  const returns = { TapeA: { levels: {}, to: 'Drone' } }
  mixer.submix({ Drone: 'Field', Bells: 'Field' }, undefined, { Drone: { bus: 'Birds', stage: 'post' } }, returns)
  mixer.update(s)
  for (const tap of [pre, post, mixer.scopeTap('Drone'), main]) {
    for (const from of [tape.a.output, mixer.inputs.Drone, mixer.inputs.Birds])
      assert.deepEqual(signalPaths(from, tap), from === mixer.inputs.Birds && tap === main ? [[0, 1], [0, 1]] : [[0, 1]])
  }
  mixer.update({ ...s, audioTapeASolo: 1 })
  for (const tap of [pre, post, mixer.scopeTap('Drone'), main]) {
    assert.deepEqual(signalPaths(tape.a.output, tap), [[0, 1]])
    for (const id of ['Drone', 'Birds', 'Field', 'Bells']) assert.deepEqual(signalPaths(mixer.inputs[id], tap), [], id)
  }
  mixer.update({ ...s, audioTapeASolo: 1, audioMixFieldMute: 1 })
  assert.deepEqual(signalPaths(tape.a.output, main), [])
  mixer.submix({})
  mixer.update(s)
  assert.deepEqual(signalPaths(mixer.inputs.Drone, pre), [[0, 1]], 'the original tap follows the strip home')
  assert.deepEqual(signalPaths(tape.a.output, pre), [])
})

test('solo A through Drone plus solo B keeps Drone and its monitor in B alone', t => {
  const { mixer, main, tape, b } = graph()
  t.after(() => mixer.close())
  const s = { ...quietSends(), audioTapeASolo: 1, audioTapeBSolo: 1, audioMixDroneTapeB: -3, audioMixDroneDry: -6 }
  const returns = { TapeA: { levels: {}, to: 'Drone' } }
  const plan = { sources: .01, returns: .001 }
  for (const stage of ['post', 'pre', 'mixer']) {
    const mode = stage === 'pre' ? 'pre' : 'post'
    mixer.submix({}, { TapeA: 'post', TapeB: mode }, { Drone: { bus: 'Field', stage } }, returns)
    mixer.update(s, plan)
    for (const id of ['Drone', 'Field']) {
      const from = mixer.inputs[id]
      assert.deepEqual(signalPaths(from, main), [], id)
      const paths = signalPaths(from, b)
      assert.deepEqual(paths.map(([frames]) => frames), [480], id + ' waits for the source bank once')
      near(paths[0][1], amp(mode === 'pre' ? -3 : -9), stage)
    }
    near(gainTo(tape.a.output, main), amp(-6), 'A keeps the fader')
    mixer.updateDry({ ...s, audioMixDroneDry: -12 })
    near(gainTo(mixer.inputs.Drone, b), amp(mode === 'pre' ? -3 : -15), 'automation')
    mixer.update({ ...s, audioMixDroneMute: 1 }, plan)
    near(gainTo(mixer.inputs.Drone, b), mode === 'pre' ? amp(-3) : 0, 'mute')
    mixer.update({ ...s, audioTapeASolo: 0 }, plan)
    assert.equal(signalPaths(mixer.inputs.Drone, b).length, 1, 'no duplicate after releasing A')
  }
  mixer.submix({})
  mixer.update({ ...s, audioTapeASolo: 0, audioTapeBSolo: 0 }, plan)
  assert.equal(signalPaths(mixer.inputs.Drone, main).length, 1)
})

test('the receiving rack adds only its own 1 ms to a return, keeping dry sound on time', t => {
  const { mixer, main, tape, ctx } = graph()
  t.after(() => mixer.close())
  // Enable worklet timing. Glue's program delay is a native Web Audio line.
  ctx.audioWorklet = { async addModule() {} }
  const s = { ...quietSends(), audioFxDroneGlueMix: 100, audioFxDroneGlueLookahead: 1,
    audioFxFieldGlueMix: 100, audioFxFieldGlueLookahead: 2, audioFxTapeBGlueMix: 100, audioFxTapeBGlueLookahead: 2 }
  mixer.submix({ Drone: 'Birds' }, undefined, {}, { TapeA: { levels: {}, to: 'Drone' } })
  mixer.update(s)
  assert.deepEqual(mixer.timing, { sources: .01, returns: .01 })
  // A cannot traverse a look-ahead device early. Leave this path 48 frames
  // late instead of moving every other channel, or shortening its detector lead.
  assert.deepEqual(signalPaths(tape.a.output, main), [[48, 1]])
  for (const id of ['Drone', 'Birds', 'Bells']) assert.deepEqual(signalPaths(mixer.inputs[id], main), [[960, 1]], id)
  mixer.update({ ...s, audioFxDroneGlueBypass: 1 })
  assert.deepEqual(signalPaths(tape.a.output, main), [[0, 1]])
  assert.deepEqual(signalPaths(mixer.inputs.Drone, main), [[960, 1]])
  mixer.update({ ...s, audioFxDroneGlueBypass: 1, audioTapeASolo: 1 })
  assert.deepEqual(signalPaths(tape.a.output, main), [[0, 1]])
  assert.deepEqual(signalPaths(mixer.inputs.Drone, main), [])
})

test('a further send takes the aligned sum at the strip, leaving the second return in series', t => {
  const { mixer, main, tape, b, ctx } = graph()
  t.after(() => mixer.close())
  const s = { ...quietSends(), audioMixDroneTapeB: 0, audioMixDroneDry: -6 }
  const post = ctx.createGain()
  t.after(mixer.connectTap('Drone', 'post', post))
  // At 48 kHz A arrives after 480 source frames and 48 return frames.
  // Sending this sum through B costs B's wait again. Don't move the
  // whole mix or split the signal seen by the strip's processors.
  const plan = { sources: .01, returns: .001 }
  for (const mode of ['pre', 'post']) {
    mixer.submix({}, { TapeA: 'post', TapeB: mode }, {}, { TapeA: { levels: {}, to: 'Drone' } })
    mixer.update(s, plan)
    for (const [from, frames] of [[mixer.inputs.Drone, 528], [tape.a.output, 0]]) {
      assert.deepEqual(signalPaths(from, post), [[frames, 1]])
      assert.deepEqual(signalPaths(from, mixer.scopeTap('Drone')), [[frames, amp(-6)]])
      assert.deepEqual(signalPaths(from, main), [[frames, amp(-6)]])
      assert.deepEqual(signalPaths(from, b), [[frames, mode === 'pre' ? 1 : amp(-6)]])
    }
  }
})

test('pre, post and mixer feeds across a return route spend each wait once, even when realigned', t => {
  const { mixer, main, tape, ctx } = graph()
  t.after(() => mixer.close())
  ctx.sampleRate = 22050
  const returns = { TapeA: { levels: {}, to: 'Drone' } }
  const s = quietSends()
  for (const stage of ['pre', 'post', 'mixer']) {
    const feeds = { Drone: { bus: 'Field', stage }, Birds: { bus: 'Drone', stage } }
    mixer.submix({ Field: 'sends', Drone: 'sends', Birds: 'Bells', Choir: 'Bells' }, undefined, feeds, returns)
    mixer.update(s, { sources: .01, returns: .001 })
    for (const [plan, frames] of [[null, 243], [{ sources: .01, returns: .01 }, 442], [{ sources: 0, returns: 0 }, 0]]) {
      if (plan) mixer.align(plan)
      for (const id of ['Field', 'Drone', 'Birds', 'Bells', 'Choir', 'Falls'])
        assert.deepEqual(signalPaths(mixer.inputs[id], main), [[frames, 1]], stage + ' ' + id)
      assert.deepEqual(signalPaths(tape.a.output, main), [[0, 1]])
    }
    mixer.submix({})
    assert.deepEqual(signalPaths(tape.a.output, main), [[0, 1]])
  }
})

test('an effect can supply a track file without an incoming route', async t => {
  for (const [id, patch] of [
    ['cavern', { knocks: 1, strength: 100, feedback: 0 }],
    ['threeweirs', { clock: 0, record1: 0, level1: 127, output: 1 }],
    ['fourotters', { tone: 1 }],
  ]) {
    const { p, strips: [a, b, c] } = desk(t)
    p.receive('Wf33', 1)
    p.routeAudio(1, a)
    p.routeStrip(a, b)
    addStripDevice(p, c, 'constellation:' + id)
    const slot = p.constellation[id]
    p.setConstellation({ [id]: { ...slot, level: 100, patch: { ...slot.patch, ...patch } } })
    if (id === 'threeweirs') recordReel(p, p.constellation[id].patch)
    const files = p.routedStrips()
    assert.deepEqual(files.slice().sort(), [a, b, c].sort(), id)
    const peaks = await effectInFiles(p, files, 0)
    assert.deepEqual(peaks.map(v => v > .01), files.map(bus => bus === c), id + ' ' + peaks)
    p.routeStrip(c, b)
    assert.equal(p.routedStrips().filter(bus => bus === c).length, 1)
    p.routeStrip(c, 'main')
    p.setConstellation({ [id]: { ...slot, on: false } })
    assert.deepEqual(p.routedStrips().sort(), [a, b].sort(), 'bypass')
  }
})

test('only a track can add a separate file for an effect that plays by itself', t => {
  for (const place of ['A', 'C', 'Master', 'ordinary effect']) {
    const { p, strips: [a] } = desk(t)
    if (place === 'C') p.addReturn()
    const regular = place === 'ordinary effect'
    const strip = regular ? a : place === 'Master' ? place : p.returnChannel(place)
    addStripDevice(p, strip, 'constellation:' + (regular ? 'opalfall' : 'cavern'))
    assert.deepEqual(p.routedStrips(), [], place)
  }
})

test('a held effect on an ordinary strip can be its only source for an export', t => {
  const { p, strips: [strip, second] } = desk(t)
  const output = { sampleRate: 48000 }
  ownSounds(output, () => p.scene)
  addStripDevice(p, strip, 'constellation:highmist')
  const slot = p.constellation.highmist
  p.setConstellation({ highmist: { ...slot, patch: { ...slot.patch, freeze: 1 } } })
  const high = soundShelf(output, 'highmist', strip)
  assert.deepEqual(p.routedStrips(), [])
  high.keep({ parts: [Float32Array.of(.125)] })
  assert.deepEqual(p.routedStrips(), [strip])
  p.setConstellation({ highmist: { ...p.constellation.highmist, on: false } })
  assert.deepEqual(p.routedStrips(), [])
  for (const name of [holeName, freezeName]) {
    const held = soundShelf(output, name(second), second)
    held.keep({ parts: [Float32Array.of(.125)] })
    assert.deepEqual(p.routedStrips(), [second])
    held.drop()
    assert.deepEqual(p.routedStrips(), [])
  }
  // A copy has a sound of its own.
  const uid = p.addCopy({ module: 'highmist', ...slot, strip: second })
  assert.deepEqual(p.routedStrips(), [])
  soundShelf(output, uid, second).keep({ parts: [Float32Array.of(.125)] })
  assert.deepEqual(p.routedStrips(), [second])
  p.editCopy(uid, copy => ({ ...copy, on: false }))
  assert.deepEqual(p.routedStrips(), [])
  for (const [effect, name] of [['BLKH0LE', holeName], ['Reverb', freezeName]]) {
    addStripDevice(p, second, 'strip:' + effect)
    for (const place of [second, addStripDevice(p, second, 'strip:' + effect)]) {
      const held = soundShelf(output, name(place), second)
      held.keep({ parts: [Float32Array.of(.125)] })
      assert.deepEqual(p.routedStrips(), [second], place)
      held.drop()
      assert.deepEqual(p.routedStrips(), [], place)
    }
  }
})

test('a copy that goes takes only its own held sound along, and History brings it back', t => {
  const capture = place => 'Reverb capture ' + place
  // Two of each on one strip: the name of the first one's sound, and that of the copy's.
  for (const [key, first, copy] of [
    ['constellation:highmist', () => 'highmist', uid => uid],
    ['strip:BLKH0LE', holeName, holeName], ['strip:Reverb', freezeName, freezeName], ['strip:Reverb', capture, capture],
  ]) {
    const { p, strips: [strip, second] } = desk(t)
    const output = { sampleRate: 48000 }
    ownSounds(output, () => p.scene)
    const history = songHistory(t, p)
    const uids = [addStripDevice(p, strip, key), addStripDevice(p, strip, key)]
    assert.match(uids[1], /^copy:/)
    history.look()
    const names = [first(strip), copy(uids[1])], shelf = name => soundShelf(output, name, strip)
    const heard = () => names.map(name => shelf(name).read()?.parts[0][0])
    const old = names.map(shelf)
    for (const [i, unit] of old.entries()) unit.keep({ parts: [Float32Array.of((i + 1) / 4)] })
    assert.deepEqual(heard(), [.25, .5], names + '')
    // Another strip changes nothing.
    p.takeInserts(second)
    assert.deepEqual(heard(), [.25, .5])
    stripDevices(p, strip).find(({ uid }) => uid === uids[1]).remove()
    assert.deepEqual(heard(), [.25, undefined], 'removed')
    history.look()
    // Its processor can still be on its way out.
    old[1].keep({ parts: [Float32Array.of(1)] })
    assert.deepEqual(heard(), [.25, undefined])
    history.undo()
    assert.deepEqual(heard(), [.25, .5], 'Undo')
    // It is the same device again, so this one counts.
    old[1].keep({ parts: [Float32Array.of(.75)] })
    assert.deepEqual(heard(), [.25, .75])
    history.redo()
    assert.deepEqual(heard(), [.25, undefined], 'Redo')
    old[1].keep({ parts: [Float32Array.of(1)] })
    assert.deepEqual(heard(), [.25, undefined])
    history.undo()
    assert.deepEqual(heard(), [.25, .75])
    // The strip goes with both of them.
    p.takeInserts(strip)
    assert.deepEqual(heard(), [undefined, undefined])
    history.look()
    history.undo()
    assert.deepEqual(heard(), [.25, .75], 'Undo of the strip')
  }
})

test('a Highmist finds its frozen sound on every way back, and a copy never that of another one', t => {
  // As in 1.30: what comes after the removal is too late, unless Undo was faster.
  const arrivals = {
    'before the removal': ({ freeze, remove }) => { freeze(); remove(); return true },
    'after the removal': ({ freeze, remove }) => { remove(); freeze() },
    'after Undo': ({ h, freeze, remove }) => { remove(); h.undo(); freeze(); return true },
    'after Undo and Redo': ({ h, freeze, remove }) => { remove(); h.undo(); h.redo(); freeze() },
    'after another one took the name': ({ freeze, remove, follow }) => { remove(); follow(freeze) },
  }
  for (const copy of [false, true])
    for (const older of [undefined, .125])
      for (const [when, arrive] of Object.entries(arrivals)) {
        const { p, docs, strips: [strip, second] } = desk(t), h = songHistory(t, docs)
        const output = { sampleRate: 48000 }
        ownSounds(output, () => p.scene)
        const add = bus => {
          const uid = addStripDevice(p, bus, 'constellation:highmist')
          h.look()
          return { uid, shelf: () => soundShelf(output, uid.replace('constellation:', ''), strip) }
        }
        const keep = (shelf, value) => shelf.keep({ parts: [Float32Array.of(value)] })
        const heard = device => device.shelf().read()?.parts[0][0]
        const first = copy && add(strip)
        if (first) keep(first.shelf(), -1)
        const device = add(strip), added = h.line.at
        if (older) keep(device.shelf(), older)
        p.sequence.clock(136)
        h.look()
        const last = h.line.at, pending = device.shelf()
        const arrived = arrive({
          h,
          freeze: () => keep(pending, .5),
          remove: () => { stripDevices(p, strip).find(({ uid }) => uid === device.uid).remove(); h.look() },
          follow: freeze => { const next = add(second); freeze(); keep(next.shelf(), -.25) },
        })
        const name = [copy ? 'copy' : 'single', older, when].join(', ')
        assert.ok(h.go(added), name)
        assert.equal(heard(device), older, name)
        assert.ok(h.go(last), name)
        assert.equal(heard(device), arrived ? .5 : older, name)
        if (first) assert.equal(heard(first), -1, name)
      }
})

test('held audio follows a strip through Undo and cannot reach its replacement', t => {
  const { p, strips: [strip, second] } = desk(t)
  const history = songHistory(t, p)
  const output = { sampleRate: 48000 }
  ownSounds(output, () => p.scene)
  const names = ['highmist', holeName(strip), freezeName(strip), 'Reverb capture ' + strip]
  const devices = () => names.map(name => soundShelf(output, name, strip))
  const install = () => {
    addStripDevice(p, strip, 'constellation:highmist')
    const slot = p.constellation.highmist
    p.setConstellation({ highmist: { ...slot, patch: { ...slot.patch, freeze: 1 } } })
  }
  install()
  history.look()
  const old = devices(), other = soundShelf(output, holeName(second), second)
  for (const unit of [...old, other]) unit.keep({ parts: [Float32Array.of(.25)] })
  p.removeAudioTrack(strip)
  history.look()
  assert.equal(p.addAudioTrack(), strip)
  install()
  history.look()
  // A late processor message still belongs to the retired strip.
  for (const unit of old) unit.keep({ parts: [Float32Array.of(.5)] })
  const replacement = devices()
  for (const unit of replacement) assert.equal(unit.read(), undefined)
  assert.equal(other.read().parts[0][0], .25)
  history.undo()
  history.undo()
  for (const unit of replacement) unit.keep({ parts: [Float32Array.of(.75)] })
  for (const unit of devices()) assert.equal(unit.read().parts[0][0], .25)
  history.redo()
  history.redo()
  for (const unit of devices()) assert.equal(unit.read(), undefined)
})
