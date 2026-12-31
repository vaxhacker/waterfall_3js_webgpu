import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MusicDocuments, MusicProject, MusicTransport, audioNodes, checkedReturns, createMixer, defaults, mixKey, mixTiming,
  avenueDefaults, mixerBuses, spareStrips,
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
  return { p: project, docs, strips, song: () => JSON.parse(docs.save()) }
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
  assert.equal(p.removedTrack, undefined, 'A new return replaces the removed one')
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
  assert.equal(docs.save(), before, 'An untouched return holds nothing')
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
  assert.deepEqual(Object.keys(song().returns), ['C'])
})

test('a damaged file never opens and leaves the song alone', t => {
  const { p, docs, strips: [a, b] } = desk(t)
  p.addReturn()
  p.setSend(a, 'C', -6)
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
    'legacy mode': { returns: { C: { ...lane, mode: 'legacy' } } },
    'strip in the layout': { trackLayout: { ...good.trackLayout, audio: [...good.trackLayout.audio, strip] } },
    'route into C': { submix: { [b]: strip } },
    'route out of C': { submix: { [strip]: b } },
    'tap on C': { stripFeeds: { [b]: { bus: strip, stage: 'post' } } },
    'instrument on C': { audioTo: good.audioTo.with(0, strip) },
    'recording on C': { clipOutputs: [strip, b] },
    'version 2': { version: 2 },
  }
  for (const [name, change] of Object.entries(bad)) {
    assert.throws(() => docs.load(JSON.stringify({ ...good, ...change })), undefined, name)
    assert.equal(docs.save(), before, name)
  }
  assert.doesNotThrow(() => docs.load(before))
})

test('nothing can be routed into or out of a lent strip, so a return never feeds back', t => {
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
    () => p.routeClip(0, strip),
    () => p.setSend(strip, 'C', 0),
    () => p.setSend(strip, 'A', 0),
  ]) assert.throws(edit, RangeError)
  assert.deepEqual(p.tracks.audio, [a, b, 'Birds'])
  assert.deepEqual(patched(p), graph)
  assert.throws(() => checkedReturns({ [strip]: { mode: 'post', levels: {} } }, { [a]: strip }, {}), /only receives/)
  assert.throws(() => checkedReturns({ [strip]: { mode: 'post', levels: { [strip]: 0 } } }, {}, {}), /Only audio strips/)
})

test('a removed return comes back after other edits, without undoing them', t => {
  const { p, docs, strips: [a, b, c] } = desk(t)
  for (const id of ['A', 'B', 'C', 'D']) {
    if (!p.returns.includes(id)) p.addReturn()
    p.setSend(a, id, -6)
    p.setSend(b, id, -12)
    p.setReturnMode(id, 'pre')
    const channel = p.returnChannel(id)
    const pan = id < 'C' ? 'audio' + channel + 'Pan' : mixKey(channel, 'Pan')
    p.tune({ [pan]: 25, effectChains: { ...p.settings.effectChains, [channel]: ['Reverb', 'EQ'] } })
    const before = docs.save()
    p.removeReturn(id)
    assert.notEqual(docs.save(), before)
    assert.equal(p.returns.includes(id), false)
    p.undoRemoveTrack()
    assert.equal(docs.save(), before, 'Return ' + id)
    // Now with work in between.
    p.removeReturn(id)
    p.tune({ [mixKey(c, 'Dry')]: -3 })
    p.routeStrip(c, 'sends')
    assert.equal(p.undoRemoveTrack(), true)
    assert.equal(p.settings[mixKey(c, 'Dry')], -3)
    assert.equal(p.submix[c], 'sends')
    assert.equal(p.sendLevel(a, id), -6)
    assert.equal(p.returnMode(id), 'pre')
    assert.deepEqual(p.settings.effectChains[channel], ['Reverb', 'EQ'])
    if (id === 'D') {
      p.undoSubmix()
      assert.equal(p.submix[c], undefined, 'The newest routing edit can still be undone')
      assert.equal(p.returnMode('A'), 'pre')
    }
    p.routeStrip(c, 'main')
    p.tune({ [mixKey(c, 'Dry')]: 0 })
  }
})

test('sends follow a track that is removed and restored, but never reach its successor', t => {
  const { p, docs, strips: [a, b] } = desk(t)
  p.addReturn()
  p.addReturn()
  for (const id of p.returns) p.setSend(b, id, -6)
  p.setSend(a, 'D', -9)
  const before = docs.save()
  p.removeAudioTrack(b)
  assert.deepEqual(p.lentReturns.C.sends, {})
  assert.deepEqual(p.lentReturns.D.sends, { [a]: -9 })
  p.undoRemoveTrack()
  assert.equal(docs.save(), before)
  // The live graph has to follow an undo, also when no strip monitors on Auto.
  assert.equal(patched(p)[3][p.returnChannel('C')].levels[b], -6)

  p.removeReturn('C')
  p.removeReturn('A')
  p.removeAudioTrack(b)
  assert.equal(p.addAudioTrack(), b, 'A new track takes the number')
  p.undoRemoveTrack()
  p.undoRemoveTrack()
  assert.deepEqual(p.returns, ['A', 'B', 'C', 'D'])
  assert.deepEqual(['A', 'C'].map(id => p.sendLevel(b, id)), [-60, -60])

  p.setSend(b, 'A', -6)
  p.setSend(b, 'C', -6)
  p.removeAudioTrack(b)
  p.removeReturn('C')
  p.removeReturn('A')
  p.addReturn()
  p.addReturn()
  p.undoRemoveTrack()
  assert.ok(p.tracks.audio.includes(b))
  assert.deepEqual(['A', 'C'].map(id => p.sendLevel(b, id)), [-60, -60], 'New returns are not the old ones')
})

test('an undone strip removal reconnects live playback too', t => {
  const { p, strips: [a, b] } = desk(t)
  p.routeStrip(a, b)
  p.removeAudioTrack(b)
  p.undoRemoveTrack()
  assert.deepEqual(p.submix, { [a]: b })
  assert.deepEqual(patched(p)[0], { [a]: b })
})

test('a full desk says what to do, and a return waits for its strip', t => {
  const { p, docs } = desk(t, 0)
  // An older song holds a strip for every address.
  p.restoreTracks({ midi: [], audio: mixerBuses.map(({ id }) => id) })
  const before = docs.save()
  assert.throws(() => p.addReturn(), /Remove an audio track above 16/)
  assert.equal(docs.save(), before)
  const [strip] = spareStrips
  p.removeAudioTrack(strip)
  assert.equal(p.addReturn(), 'C')
  assert.equal(p.returnChannel('C'), strip)
  assert.equal(p.removedTrack, undefined)
  assert.throws(() => p.addAudioTrack(), /in use/)
  // A smaller song can route a track to that very strip after the return is gone.
  const small = desk(t, 1).p
  small.addReturn()
  small.removeReturn('C')
  small.routeAudio(1, strip)
  assert.equal(small.undoRemoveTrack(), false)
  assert.match(small.undoProblem, /^Return C cannot come back yet\. Audio 31 is in use/)
  assert.deepEqual(small.returns, ['A', 'B'])
})

test('Waterfall Avenue on a return leaves with it and comes back', t => {
  const { p, docs, strips: [a] } = desk(t)
  p.addReturn()
  for (const id of ['A', 'C']) {
    p.setSend(a, id, -6)
    const channel = p.returnChannel(id)
    p.tune({ avenue: { ...p.settings.avenue, [channel]: { name: channel, patch: { ...avenueDefaults(), power: 1 } } } })
    const before = docs.save()
    p.removeReturn(id)
    assert.equal(p.settings.avenue?.[channel], undefined, 'Return ' + id)
    p.undoRemoveTrack()
    assert.equal(docs.save(), before)
  }
})

/** A graph with enough Web Audio to follow a signal from a strip to Main. */
function graph() {
  const param = () => {
    const set = function (x) { this.value = x }
    return { value: 1, cancelScheduledValues() {}, setTargetAtTime: set, setValueAtTime: set, linearRampToValueAtTime: set }
  }
  const node = extra => ({
    context: ctx, targets: new Set(), ...extra,
    connect(to) { this.targets.add(to); return to },
    disconnect(to) { if (to) this.targets.delete(to); else this.targets.clear() },
  })
  const ctx = {
    state: 'running', currentTime: 0, sampleRate: 48000,
    createGain: () => node({ gain: param() }),
    createStereoPanner: () => node({ pan: param() }),
    createDelay: () => node({ delayTime: param() }),
    createConstantSource: () => node({ offset: param(), start() {}, stop() {} }),
  }
  ctx.destination = node()
  const seen = []
  const aux = () => ({ input: node(), output: node(), insert: { align() {} } })
  const tape = { a: aux(), b: aux(), solo: s => s.audioTapeASolo || s.audioTapeBSolo, update: (_, ...sent) => seen.push(sent) }
  const main = node()
  const mixer = createMixer(audioNodes(ctx), main, tape.b.input, ctx.destination, tape, undefined, true)
  return { mixer, main, a: tape.a.input, b: tape.b.input, seen }
}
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
