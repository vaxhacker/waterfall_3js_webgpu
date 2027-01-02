// An effect that listens to another strip: its choice in the song, and the line in the mixer.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MusicDocuments, MusicProject, MusicTransport, addStripDevice, constellation, exportPlan, mixKey, mixerBuses, mixWait, mixerGraph,
  returnGraph, signalPaths, songHistory, stripDevices,
} from './midi/workstation.mjs'

const key = 'constellation:pumphouse'
function desk(t) {
  const project = new MusicProject(), transport = new MusicTransport(project)
  t.after(() => { transport.close(); project.close() })
  return { project, docs: new MusicDocuments(project, transport) }
}
/** A kick and a bass strip, with two compressors on the bass. The second one is a copy. */
function pair(t) {
  const { project, docs } = desk(t)
  const [kick, bass] = [project.addAudioTrack(), project.addAudioTrack()]
  addStripDevice(project, bass, key)
  const copy = addStripDevice(project, bass, key)
  return { project, docs, kick, bass, copy }
}
/** A strip of the mixer that this song does not have. */
const missing = project => mixerBuses.find(({ id }) => !project.tracks.audio.includes(id)).id
const same = (file, other) => assert.deepEqual(JSON.parse(file), JSON.parse(other))

test('each compressor keeps its own sidechain in the song, and Self leaves nothing behind', t => {
  const { project, docs, kick, bass, copy } = pair(t)
  const plain = docs.save()
  project.listenWith(copy, kick)
  assert.equal(project.constellation.pumphouse.sidechain, undefined)
  assert.equal(project.copies[copy].sidechain, kick)
  project.listenWith('pumphouse', kick)
  const file = docs.save()
  const reopened = desk(t)
  reopened.docs.load(file)
  same(reopened.docs.save(), file)
  assert.deepEqual([reopened.project.constellation.pumphouse, ...Object.values(reopened.project.copies)].map(slot => slot.sidechain), [kick, kick])
  // Its own strip is Self.
  project.listenWith('pumphouse', bass)
  project.listenWith(copy)
  same(docs.save(), plain)
  for (const wrong of [missing(project), 'Master', 'nothing']) assert.throws(() => project.listenWith(copy, wrong), RangeError, wrong)
  assert.throws(() => project.listenWith('ferry', kick), /No such strip effect/)
})

test('a song with a sidechain from nowhere is refused, and one on another device too', t => {
  const { project, docs, kick, bass, copy } = pair(t)
  addStripDevice(project, bass, 'constellation:ferry')
  project.listenWith('pumphouse', kick)
  project.listenWith(copy, kick)
  const file = docs.save()
  for (const spoil of [
    song => { song.constellation.pumphouse.sidechain = missing(project) },
    song => { song.constellation.pumphouse.sidechain = 'Master' },
    song => { song.constellation.pumphouse.sidechain = 7 },
    song => { song.copies[copy].sidechain = missing(project) },
    song => { song.constellation.ferry.sidechain = kick },
  ]) {
    const song = JSON.parse(file)
    spoil(song)
    assert.throws(() => docs.load(JSON.stringify(song)), String(spoil))
    assert.equal(docs.save(), file)
  }
})

test('a strip that goes lets its listeners hear themselves again, and Undo brings both back', t => {
  const { project, docs, kick, copy } = pair(t)
  project.listenWith('pumphouse', kick)
  project.listenWith(copy, kick)
  const file = docs.save()
  const history = songHistory(t, docs)
  project.removeAudioTrack(kick)
  history.look()
  assert.equal(project.constellation.pumphouse.sidechain, undefined)
  assert.equal(project.copies[copy].sidechain, undefined)
  history.undo()
  same(docs.save(), file)
})

test('a strip cannot listen to one that it plays into', t => {
  const { project, kick, bass } = pair(t)
  project.routeStrip(bass, kick)
  assert.throws(() => project.listenWith('pumphouse', kick), /cycle/)
  project.routeStrip(bass, 'main')
  project.listenWith('pumphouse', kick)
  // The other way round is a drum group that ducks itself under its kick.
  project.routeStrip(kick, bass)
  project.listenWith('pumphouse', kick)
  assert.equal(project.constellation.pumphouse.sidechain, kick)
})

/** The mixer with both strips, and the two inputs of a compressor on the bass. */
function mounted(t, { project, kick, bass }) {
  const graph = mixerGraph(), { ctx, mixer } = graph
  t.after(() => mixer.close())
  ctx.audioWorklet = { async addModule() {} }
  const through = (_, out) => {
    const input = ctx.createDelay()
    input.delayTime.value = 1024 / ctx.sampleRate
    input.connect(out)
    return { input, update() {}, pulse() {}, close() { input.disconnect() } }
  }
  t.mock.method(constellation.icesieve, 'create', through)
  const unit = { input: ctx.createGain(), key: ctx.createGain(), outside: false }
  t.mock.method(constellation.pumphouse, 'create', (_, out) => {
    unit.input.connect(out)
    return { ...unit, keyed(on) { unit.outside = on }, update() {}, pulse() {}, close() { unit.input.disconnect() } }
  })
  t.mock.method(project.audio, 'input', bus => mixer.inputs[bus])
  const update = () => {
    // Dry is the level of a strip at Main. At 0 dB the paths have a gain of 1.
    const frame = { ...project.frame(0, false, true), [mixKey(kick, 'Dry')]: 0, [mixKey(bass, 'Dry')]: 0 }
    const routing = [project.submix, project.sendModes, project.stripFeeds, returnGraph(project.returnLanes)]
    project.inserts.clock(ctx).wait = (strip, index, waits) => mixWait(frame, routing, strip, index, ctx.sampleRate, true, waits)
    mixer.submix(...routing)
    mixer.update(frame)
  }
  const frames = (from, to) => [...new Set(signalPaths(from, to).map(([at]) => at))]
  return { ...graph, unit, update, frames }
}

test('a kick reaches the compressor of the bass at the same moment as the bass does', t => {
  // Alone, behind a slow effect on the bass, and with the kick in a group that waits.
  for (const place of ['alone', 'behind Ice Sieve', 'grouped']) {
    const song = desk(t), { project } = song
    const [kick, bass, other] = Array.from({ length: 3 }, () => project.addAudioTrack())
    if (place === 'behind Ice Sieve') addStripDevice(project, bass, 'constellation:icesieve')
    if (place === 'grouped') {
      project.routeStrip(other, bass)
      addStripDevice(project, other, 'constellation:icesieve')
    }
    addStripDevice(project, bass, key)
    project.listenWith('pumphouse', kick)
    const { mixer, main, unit, update, frames } = mounted(t, { project, kick, bass })
    update()
    assert.ok(unit.outside, place)
    const [at] = frames(mixer.inputs[bass], unit.input)
    assert.deepEqual(frames(mixer.inputs[kick], unit.key), [at], place)
    assert.equal(at > 0, place !== 'alone', place)
    // It only listens. Nothing of the kick gets into the bass.
    assert.deepEqual(signalPaths(mixer.inputs[kick], unit.input), [], place)
    assert.ok(signalPaths(mixer.inputs[kick], main).length, place)
    t.mock.restoreAll()
  }
})

test('the line goes with the choice, with the power and with a loop', t => {
  const { project } = desk(t)
  const [kick, bass] = [project.addAudioTrack(), project.addAudioTrack()]
  addStripDevice(project, bass, key)
  project.listenWith('pumphouse', kick)
  const { mixer, unit, update } = mounted(t, { project, kick, bass })
  const heard = () => signalPaths(mixer.inputs[kick], unit.key).length
  update()
  assert.equal(heard(), 1)
  // A muted kick still works the compressor.
  project.tune({ [mixKey(kick, 'Mute')]: 1 })
  update()
  assert.equal(heard(), 1)
  const row = () => stripDevices(project, bass).find(d => d.entry.key === key)
  row().setBypassed(true)
  update()
  assert.equal(heard(), 0)
  row().setBypassed(false)
  update()
  assert.equal(heard(), 1)
  // Edits of the routing come between two mixer frames. The circle is open at once.
  project.routeStrip(bass, kick)
  assert.equal(heard(), 0)
  project.routeStrip(bass, 'main')
  update()
  assert.equal(heard(), 1)
  project.listenWith('pumphouse')
  update()
  assert.equal(heard(), 0)
  assert.equal(unit.outside, false)
})

test('the file of one strip still has the other one playing for its compressor', t => {
  const { project, kick, bass } = pair(t)
  const without = exportPlan(project, bass, false, new Set([kick, bass]))
  assert.equal(without.includes(kick), false)
  project.listenWith('pumphouse', kick)
  const plan = exportPlan(project, bass, false, new Set([kick, bass]))
  assert.equal(plan.includes(kick), true)
  assert.equal(plan.routing[0][kick], 'sends', 'but not into the file')
  // A compressor that is off listens to nothing.
  stripDevices(project, bass).forEach(d => d.setBypassed(true))
  assert.equal(exportPlan(project, bass, false, new Set([kick, bass])).includes(kick), false)
})
