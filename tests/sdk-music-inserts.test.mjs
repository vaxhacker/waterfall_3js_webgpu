import assert from 'node:assert/strict'
import { test } from 'node:test'
import './music-devices/riffle-live.mjs'
import './music-devices/riffle-transport.mjs'
import './music-devices/riffle-live-audio.mjs'
import './music-devices/riffle-live-browser.mjs'
import './music-devices/riffle-live-panel.mjs'
import './music-devices/riffle-live-pattern.mjs'
import './music-devices/riffle-live-tone.mjs'
import './music-devices/riffle-check-clock.mjs'
import './music-devices/riffle-check-gain.mjs'
import './music-devices/riffle-check-limits.mjs'
import './music-devices/riffle-check-markers.mjs'
import './music-devices/riffle-check-state.mjs'
import './music-devices/riffle-check-stereo.mjs'
import {
  MusicDocuments, MusicProject, MusicTransport, addDevice, addStripDevice, addable,
  constellation, createInsert, devicesOn, mixerGraph, mixKey, mixTiming, mixWait, returnGraph, signalPaths, songHistory, stripDevices, undoOf,
} from './midi/workstation.mjs'

function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => { transport.close(); project.close() })
  return { project, docs: new MusicDocuments(project, transport) }
}

test('a hosted processor is in series and its bypass nulls against a compensated sibling', t => {
  const { project } = desk(t)
  const bus = project.addAudioTrack()
  const other = project.addAudioTrack()
  const { ctx, mixer, main } = mixerGraph()
  t.after(() => mixer.close())
  // An inverted unity stage makes duplicate dry paths and level errors measurable.
  let input
  t.mock.method(constellation.chophouse, 'create', (_, out) => {
    input = ctx.createGain()
    input.gain.value = -1
    input.connect(out)
    return { input, update() {}, pulse() {}, close() { input.disconnect() } }
  })
  const key = 'constellation:chophouse'
  addStripDevice(project, bus, key)
  const row = () => stripDevices(project, bus).find(d => d.entry.key === key)
  const update = () => mixer.update({ ...project.frame(0), ['audioMix' + bus + 'Dry']: 0, ['audioMix' + other + 'Dry']: 0 })
  update()
  assert.equal(signalPaths(mixer.inputs[bus], input).length, 1)
  assert.deepEqual(signalPaths(mixer.inputs[other], input), [])
  const sum = () => signalPaths(mixer.inputs[bus], main).reduce((s, [, value]) => s + value, 0)
  assert.ok(Math.abs(sum() - (1 - project.constellation.chophouse.level / 50)) < 1e-6)
  row().setBypassed(true)
  update()
  assert.deepEqual(signalPaths(mixer.inputs[bus], main), signalPaths(mixer.inputs[other], main))
  assert.equal(sum(), 1)
})

test('a loading or failed live insert never raises the dry level', async t => {
  const { project } = desk(t)
  const bus = project.addAudioTrack()
  const { ctx, mixer, main } = mixerGraph()
  t.after(() => mixer.close())
  let reject
  const ready = new Promise((_, fail) => { reject = fail })
  t.mock.method(constellation.chophouse, 'create', (_, out) => {
    const input = ctx.createGain()
    input.connect(out)
    return { input, ready, update() {}, pulse() {}, close() { input.disconnect() } }
  })
  const key = 'constellation:chophouse'
  addStripDevice(project, bus, key)
  const update = () => mixer.update({ ...project.frame(0), ['audioMix' + bus + 'Dry']: 0 })
  const sum = () => signalPaths(mixer.inputs[bus], main).reduce((s, [, value]) => s + value, 0)
  update()
  const dry = 1 - project.constellation.chophouse.level / 100
  assert.ok(dry < 1)
  assert.ok(Math.abs(sum() - dry) < 1e-6)
  reject(Error('module refused'))
  await ready.catch(() => {})
  assert.ok(Math.abs(sum() - dry) < 1e-6)
  assert.throws(() => project.inserts.clock(ctx).check(), /processor setup failed/)
  stripDevices(project, bus).find(d => d.entry.key === key).setBypassed(true)
  update()
  assert.equal(sum(), 1)
  project.inserts.clock(ctx).check()
})

test('the strip and return banks wait for spectral processing, including on bypass', t => {
  const { project } = desk(t)
  const bus = project.addAudioTrack()
  addStripDevice(project, bus, 'constellation:icesieve')
  addStripDevice(project, 'TapeA', 'constellation:prismist')
  const frames = () => {
    const plan = mixTiming(project.frame(0, true, true))
    return [plan.sources, plan.returns].map(s => Math.round(s * 48000))
  }
  // The return has a 12-frame tape head in front of the FFT.
  assert.deepEqual(frames(), [1024, 1036])
  const row = stripDevices(project, bus).at(-1)
  row.setBypassed(true)
  assert.deepEqual(frames(), [1024, 1036])
  row.settings.write({ size: 4 })
  assert.deepEqual(frames(), [4096, 1036])
})

test('all twenty travel with their strip, interleave with native effects and keep their controls', t => {
  const { project, docs } = desk(t)
  const track = project.addMidiTrack()
  addDevice(project, track, 'wf33')
  const bus = project.audioTo(track)
  project.addReturn()
  const places = [track, bus, 'TapeA', project.returnChannel('C'), 'Master']
  const effects = Object.values(constellation).filter(spec => spec.kind === 'effect')
  assert.equal(effects.length, 20)
  for (const spec of effects) {
    const key = 'constellation:' + spec.id
    for (const place of places) {
      const entry = addable(place).find(d => d.key === key)
      assert.equal(entry?.kind, 'effect', key + ' at ' + place)
      assert.ok(entry.tags.length && entry.story, key)
    }
    const uid = addDevice(project, track, key)
    const row = () => devicesOn(project, track).find(d => d.uid === uid)
    assert.equal(row().bus, bus)
    assert.equal(row().bypassed, false)
    assert.ok(row().settings.factory.length >= spec.presets.length)
    const second = addStripDevice(project, bus, key)
    const third = addStripDevice(project, 'Master', key)
    assert.equal(new Set([uid, second, third]).size, 3)
    const copy = stripDevices(project, bus).find(d => d.uid === second)
    copy.setBypassed(true)
    copy.settings.write(copy.settings.factory.at(-1).patch)
    assert.equal(row().bypassed, false)
    assert.equal(stripDevices(project, 'Master').find(d => d.uid === third).bypassed, false)
    copy.remove()
    const slot = project.constellation[spec.id]
    for (const field of ['source', 'destinations', 'input', 'output']) assert.ok(!(field in slot))
  }
  addStripDevice(project, bus, 'strip:Gate')
  const rows = () => stripDevices(project, bus)
  const order = () => rows().map(d => d.entry.key)
  const last = order().at(-2)
  rows().at(-1).moveTo(1)
  rows().at(-1).moveTo(0)
  assert.equal(order()[0], last)
  assert.equal(order()[2], 'strip:Gate')
  rows()[0].setBypassed(true)
  const file = docs.save()
  const before = order()
  const restore = undoOf(t, docs, () => rows()[2].remove())
  assert.deepEqual(order(), before.toSpliced(2, 1))
  restore()
  assert.deepEqual(order(), before)
  const reopened = desk(t)
  reopened.docs.load(file)
  assert.deepEqual(stripDevices(reopened.project, bus).map(d => d.entry.key), before)
  assert.ok(stripDevices(reopened.project, bus)[0].bypassed)
  const history = songHistory(t, docs)
  project.removeAudioTrack(bus)
  history.look()
  assert.ok(!Object.values(project.constellation).some(slot => slot.strip === bus))
  history.undo()
  assert.deepEqual(order(), before)
})

test('removing a return and undoing keeps the strip and the device unique', t => {
  for (const letter of ['A', 'B', 'C', 'D']) {
    const { project, docs } = desk(t)
    project.addReturn()
    project.addReturn()
    const bus = project.returnChannel(letter)
    const key = 'constellation:shoal'
    for (const item of [key, 'strip:Gate', 'constellation:ferry']) addStripDevice(project, bus, item)
    const before = docs.save()
    const history = songHistory(t, docs)
    project.removeReturn(letter)
    history.look()
    assert.equal(project.constellation.shoal, undefined)
    history.undo()
    assert.deepEqual(docs.save(), before)
    project.removeReturn(letter)
    history.look()
    addStripDevice(project, 'Master', key)
    history.look()
    const after = docs.save()
    history.undo()
    history.undo()
    assert.deepEqual(docs.save(), before)
    history.redo()
    history.redo()
    assert.deepEqual(docs.save(), after)
    assert.equal(project.constellation.shoal.strip, 'Master')
    desk(t).docs.load(after)
  }
})

test('the song reader rejects a missing strip or two effects at the same index', t => {
  const { project, docs } = desk(t)
  for (const key of ['constellation:sluice', 'constellation:bloomtap']) addStripDevice(project, 'Master', key)
  const file = docs.save()
  for (const change of [{ strip: 'Falls' }, { index: -1 }, { index: 90 }, { index: 0 }]) {
    const song = JSON.parse(file)
    Object.assign(song.constellation.bloomtap, change)
    assert.throws(() => docs.load(JSON.stringify(song)), /position|strip effect/i)
    assert.equal(docs.save(), file)
  }
})

// Route a pair of opposite impulses through every dry line and a reference
// strip. A processor with a unity wet path must also null at intermediate mix.
test('each bypass and dry/wet blend cancels an opposite impulse on the same sample', async t => {
  const { project } = desk(t)
  const { ctx, mixer } = mixerGraph()
  t.after(() => mixer.close())
  ctx.audioWorklet = { async addModule() {} }
  const delays = { icesieve: 1024, prismist: 1024, bentreed: 16 }
  for (const spec of Object.values(constellation).filter(d => d.kind === 'effect')) {
    const frames = delays[spec.id] ?? 0
    t.mock.method(spec, 'create', (_, out) => {
      const input = ctx.createDelay()
      input.delayTime.value = frames / ctx.sampleRate
      input.connect(out)
      return { input, update() {}, pulse() {}, close() { input.disconnect() } }
    })
    const from = ctx.createGain(), to = ctx.createGain()
    const bus = 'Master'
    const insert = createInsert(bus, from, to, undefined, undefined, undefined, true)
    const key = 'constellation:' + spec.id
    addStripDevice(project, bus, key)
    const row = stripDevices(project, bus).find(d => d.entry.key === key)
    for (const [on, level] of [[true, 0], [true, 37], [true, 100], [false, 100]]) {
      project.setConstellation({ [spec.id]: { ...project.constellation[spec.id], on, level } })
      insert.updateMaster(project.frame(0), [])
      await insert.ready
      const paths = signalPaths(from, to)
      assert.equal(paths.length, on && level === 37 ? 2 : 1, key)
      const out = new Float64Array(2048)
      out[80 + frames] = -1
      for (const [delay, amount] of paths) out[80 + delay] += amount
      assert.equal(Math.max(...out.map(Math.abs)), 0, key + ' at ' + level)
      assert.equal(Math.round(insert.seconds * ctx.sampleRate), frames)
      assert.ok(insert.tap('host:' + key, () => {}), key)
    }
    insert.close()
    row.remove()
    assert.equal(project.inserts.clock(ctx).listeners.size, 0)
  }
})

test('a hosted wet return waits for readiness and never contributes a bypassed copy', async t => {
  const { project } = desk(t)
  const { ctx, mixer } = mixerGraph()
  t.after(() => mixer.close())
  const bus = 'TapeB'
  addStripDevice(project, bus, 'constellation:highmist')
  assert.equal(project.constellation.highmist.level, 100)
  project.setConstellation({ highmist: { ...project.constellation.highmist, level: 37 } })
  let resolve
  t.mock.method(constellation.highmist, 'create', (_, out) => {
    const input = ctx.createGain()
    input.connect(out)
    return { input, ready: new Promise(done => { resolve = done }), update() {}, pulse() {}, close() {} }
  })
  ctx.audioWorklet = { async addModule() {} }
  const send = ctx.createGain(), room = ctx.createGain(), post = ctx.createGain()
  const insert = createInsert(bus, room, post, undefined, send)
  t.after(() => insert.close())
  const update = (direct = true) =>
    insert.update({ ...project.frame(0), effectChains: { TapeB: [] } }, 0, true, direct)
  update()
  assert.deepEqual(signalPaths(send, post), [])
  resolve()
  await insert.ready
  const paths = signalPaths(send, post)
  assert.equal(paths.length, 2)
  const levels = paths.map(([, level]) => level).sort()
  assert.ok(Math.abs(levels[0] - .37) < 1e-6 && Math.abs(levels[1] - .63) < 1e-6)
  update(false)
  assert.deepEqual(signalPaths(send, post), [])
  assert.deepEqual(signalPaths(room, post), paths)
  stripDevices(project, bus).find(d => d.entry.key === 'constellation:highmist').setBypassed(true)
  update()
  assert.deepEqual(signalPaths(send, post), [])
})

test('compensated grouped strips reach their taps, sends and Main on the same clock', t => {
  const { project } = desk(t)
  const [source, group, other] = Array.from({ length: 3 }, () => project.addAudioTrack())
  const { ctx, mixer, main, a } = mixerGraph()
  t.after(() => mixer.close())
  for (const [bus, id, frames] of [[source, 'icesieve', 1024], [group, 'bentreed', 16]]) {
    t.mock.method(constellation[id], 'create', (_, out) => {
      const input = ctx.createDelay()
      input.delayTime.value = frames / ctx.sampleRate
      input.connect(out)
      return { input, update() {}, pulse() {}, close() {} }
    })
    addStripDevice(project, bus, 'constellation:' + id)
  }
  ctx.audioWorklet = { async addModule() {} }
  const values = { ...project.frame(0), audioTapeAHeadBypass: 1, audioTapeBHeadBypass: 1 }
  for (const id of [source, group, other]) {
    values[mixKey(id, 'Dry')] = 0
    values[mixKey(id, 'TapeA')] = 0
  }
  mixer.submix({ [source]: group })
  mixer.update(values)
  for (const id of [source, group, other]) {
    const from = mixer.inputs[id]
    const seconds = mixer.tapSeconds(id, 'mixer')
    const frame = Math.round(seconds * ctx.sampleRate)
    assert.ok(signalPaths(from, mixer.scopeTap(id)).every(([at]) => at === frame), id + ' tap')
    for (const target of [main, a]) {
      const paths = signalPaths(from, target)
      assert.ok(paths.length)
      assert.deepEqual([...new Set(paths.map(([at]) => at))], [1040], id)
    }
  }
})

test('an effect that keeps the start of the song knows when it gets there', t => {
  // Ice Sieve takes 1024 frames, Bent Reed 16. The mixer lets the strips beside them
  // wait, and a group, a return and the main strip get their sound that much later.
  // Glue holds a strip back at its own place. The tape head of Return A takes 12.
  const places = { beside: 16, 'behind Glue': 1024, group: 1040, return: 1040, main: 1052 }
  for (const [place, frames] of Object.entries(places)) {
    const { project } = desk(t)
    const { ctx, mixer, main } = mixerGraph()
    const [source, other] = [project.addAudioTrack(), project.addAudioTrack()]
    ctx.audioWorklet = { async addModule() {} }
    const mocks = [['icesieve', 1024], ['bentreed', 16]].map(([id, frames]) =>
      t.mock.method(constellation[id], 'create', (_, out) => {
        const input = ctx.createDelay()
        input.delayTime.value = frames / ctx.sampleRate
        input.connect(out)
        return { input, update() {}, pulse() {}, close() {} }
      }))
    let input, heard
    mocks.push(t.mock.method(constellation.wildrice, 'create', (_, out) => {
      input = ctx.createGain()
      input.connect(out)
      return { input, update() {}, pulse() {}, close() {}, hear(from) { heard = from } }
    }))
    let bus = other
    if (place === 'return') {
      const id = project.addReturn()
      bus = project.returnChannel(id)
      project.setSend(source, id, 0)
    }
    if (place === 'main') bus = 'Master'
    if (place === 'group') project.replaceSubmix({ [source]: other })
    if (place === 'behind Glue') addStripDevice(project, bus, 'strip:Glue')
    addStripDevice(project, source, 'constellation:icesieve')
    addStripDevice(project, bus, 'constellation:bentreed')
    addStripDevice(project, bus, 'constellation:wildrice')
    const frame = { ...project.frame(0, false, true), [mixKey(source, 'Dry')]: 0, [mixKey(other, 'Dry')]: 0 }
    const routing = [project.submix, project.sendModes, project.stripFeeds, returnGraph(project.returnLanes)]
    const clock = project.inserts.clock(ctx)
    clock.wait = (strip, index) => mixWait(frame, routing, strip, index, ctx.sampleRate, true)
    clock.begin(0)
    mixer.submix(...routing)
    mixer.update(frame)
    const master = ctx.createGain()
    const insert = createInsert('Master', master, ctx.createGain(), undefined, undefined, undefined, true)
    insert.updateMaster(frame, [])
    const from = mixer.inputs[place === 'group' || place === 'return' ? source : other]
    const paths = place !== 'main' ? signalPaths(from, input) : signalPaths(from, main).flatMap(
      ([at]) => signalPaths(master, input).map(([then]) => [at + then]))
    assert.deepEqual([...new Set(paths.map(([at]) => at))], [frames], place)
    assert.equal(Math.round(heard * ctx.sampleRate), frames, place)
    insert.close()
    mixer.close()
    for (const { mock } of mocks) mock.restore()
  }
})

test('steady pulses share a frozen insert patch but refill catches in-place modulation', t => {
  const { project } = desk(t)
  const { ctx, mixer } = mixerGraph()
  t.after(() => mixer.close())
  const heard = [], cancelled = []
  t.mock.method(constellation.chophouse, 'create', (_, out) => {
    const input = ctx.createGain()
    input.connect(out)
    return {
      input, update() {}, close() { input.disconnect() },
      pulse(p, f) { heard.push(f.time) },
      cancelPulses(time) { cancelled.push(time) },
    }
  })
  addStripDevice(project, 'Master', 'constellation:chophouse')
  const stage = project.inserts.order.Master[0].create(ctx.createGain())
  t.after(() => stage.close())
  stage.update(true)
  const clock = project.inserts.clock(ctx)
  const beat = (step, patch) => ({
    frame: { step, time: 1 + step / 8, seconds: .125, root: 110 },
    patches: { chophouse: patch },
  })
  let reads = 0
  const stable = Object.freeze({ get depth() { reads++; return 30 } })
  const queue = [beat(0, stable), beat(1, stable)]
  for (const b of queue) clock.pulse(b.frame, b.patches, 0)
  clock.refill(0, queue)
  assert.equal(reads, 1)
  assert.deepEqual(cancelled, [])
  const moving = { depth: 30 }
  queue[1] = beat(1, moving)
  clock.refill(0, queue)
  assert.deepEqual(cancelled, [])
  moving.depth = 31
  clock.refill(0, queue)
  assert.deepEqual(cancelled, [1.125])
  assert.deepEqual(heard, [1, 1.125, 1.125])
})

// Glue on D looks 10 ms ahead, 480 frames. C waits that long in its own Glue, in front of Wild
// Rice. A return that feeds itself waits behind its sends instead, so the song comes at once.
test('an effect that keeps the start of the song starts on time on a return that feeds itself', async t => {
  const before = globalThis.AudioWorkletNode
  t.after(() => { globalThis.AudioWorkletNode = before })
  const ways = {
    'no send back': [480, () => {}],
    'to itself': [0, p => p.setSend('C', 'C', -12)],
    'by way of D': [0, p => { p.setSend('C', 'D', -12); p.setSend('D', 'C', -12) }],
    // All that plays into C waits for the track, which comes behind D.
    'by way of D and a track': [480, (p, track) => { p.setSend('C', 'D', -12); p.routeReturn('D', track); p.setSend(track, 'C', -12) }],
    // The mixer does not connect a send that lets nothing through. Then C waits in Glue as well.
    'by way of D and a muted track': [960, (p, track) => {
      p.setSend('C', 'D', -12); p.routeReturn('D', track); p.setSend(track, 'C', -12)
      p.tune({ [mixKey(track, 'Mute')]: 1 })
    }],
  }
  // Solo and Mute on each strip of the longest loop. They decide which sends the mixer connects.
  // One that it has connected stays when Solo or Mute shuts it, and so does the loop.
  const loop = ways['by way of D and a track'][1], ids = ['', 'source', 'track', 'C', 'D']
  for (const played of [false, true]) for (const solo of ids) for (const mute of ids) {
    // Nothing of the first track reaches C then.
    if (solo === 'track' || mute === 'source' || mute === 'C') continue
    const broken = !played && (mute === 'track' || (solo === 'source' && mute === 'D'))
    const way = `solo ${solo || 'off'}, mute ${mute || 'off'}${played ? ', after the whole loop' : ''}`
    ways[way] = [broken ? 960 : 480, loop, solo, mute, played]
  }
  for (const [way, [frames, connect, solo, mute, played]] of Object.entries(ways)) {
    const { project } = desk(t)
    const { ctx, mixer } = mixerGraph()
    ctx.audioWorklet = { async addModule() {} }
    globalThis.AudioWorkletNode = class {
      constructor() { Object.assign(this, ctx.createGain(), { port: { postMessage() {}, close() {} } }) }
    }
    let input, heard
    const { mock } = t.mock.method(constellation.wildrice, 'create', (_, out) => {
      input = ctx.createGain()
      input.connect(out)
      return { input, update() {}, pulse() {}, close() {}, hear(from) { heard = from } }
    })
    const source = project.addAudioTrack(), track = project.addAudioTrack()
    for (const [id, lookahead] of [[project.addReturn(), 0], [project.addReturn(), 2]]) {
      const bus = project.returnChannel(id), key = addStripDevice(project, bus, 'strip:Glue')
      stripDevices(project, bus).find(row => row.uid === key).settings.write({ audioGlueLookahead: lookahead, audioGlueMix: 100 })
      project.setSend(source, id, 0)
    }
    const c = project.returnChannel('C')
    addStripDevice(project, c, 'constellation:wildrice')
    connect(project, track)
    const open = project.frame(0, false, true), strips = { source, track, C: c, D: project.returnChannel('D') }
    if (solo) project.tune({ [mixKey(strips[solo], 'Solo')]: 1 })
    if (mute) project.tune({ [mixKey(strips[mute], 'Mute')]: 1 })
    const frame = project.frame(0, false, true)
    const routing = [project.submix, project.sendModes, project.stripFeeds, returnGraph(project.returnLanes)]
    const clock = project.inserts.clock(ctx)
    clock.wait = (strip, index, waits) => mixWait(frame, routing, strip, index, ctx.sampleRate, true, waits)
    mixer.submix(...routing)
    if (played) mixer.update(open)
    mixer.update(frame)
    clock.begin(0)
    await mixer.ready
    // Once around at most. The first sound takes the shortest way.
    const arrivals = []
    const follow = (node, seen, wait) => {
      if (node === input) return arrivals.push(wait)
      if (seen.includes(node) || node.gain?.value === 0) return
      for (const next of node.targets) follow(next, [...seen, node], wait + Math.round((node.delayTime?.value ?? 0) * ctx.sampleRate))
    }
    follow(mixer.inputs[source], [], 0)
    assert.equal(Math.min(...arrivals), frames, way)
    assert.equal(Math.round(heard * ctx.sampleRate), frames, way + ', as Wild Rice is told')
    mixer.close()
    mock.restore()
  }
})

test('idle monitoring applies the patch and bypass opens one smooth dry wire', t => {
  const { project } = desk(t)
  const { ctx, mixer } = mixerGraph()
  t.after(() => mixer.close())
  const heard = []
  t.mock.method(constellation.chophouse, 'create', (_, out) => {
    const input = ctx.createGain()
    input.connect(out)
    return { input, update(patch) { heard.push(patch) }, pulse() {}, close() {} }
  })
  const key = 'constellation:chophouse'
  addStripDevice(project, 'Master', key)
  const row = stripDevices(project, 'Master').find(d => d.entry.key === key)
  const stage = project.inserts.order.Master[0].create(ctx.createGain())
  t.after(() => stage.close())
  stage.update(true)
  assert.deepEqual(heard.at(-1), project.constellation.chophouse.patch)
  const changes = []
  for (const node of stage.input.targets) {
    const gain = node.gain
    t.mock.method(gain, 'setTargetAtTime', (target, time) => changes.push({ target, time }))
  }
  ctx.currentTime = 1
  row.setBypassed(true)
  stage.update(true)
  // Leave the processor at unity input until its output is inaudible.
  assert.deepEqual(changes.filter(c => c.time === 1), [{ target: 1, time: 1 }])
})

test('mute, solo, sends and meters read the correct side of an insert and fader', t => {
  const { project } = desk(t)
  const strip = project.addAudioTrack(), other = project.addAudioTrack()
  const { ctx, mixer, main, a, b } = mixerGraph()
  t.after(() => mixer.close())
  t.mock.method(constellation.chophouse, 'create', (_, out) => {
    const input = ctx.createGain()
    input.gain.value = .25
    input.connect(out)
    return { input, update() {}, pulse() {}, close() {} }
  })
  addStripDevice(project, strip, 'constellation:chophouse')
  project.setConstellation({ chophouse: { ...project.constellation.chophouse, level: 100 } })
  const values = { ...project.frame(0) }
  for (const id of [strip, other]) {
    values[mixKey(id, 'Dry')] = -6
    for (const to of ['TapeA', 'TapeB']) values[mixKey(id, to)] = 0
  }
  mixer.submix({}, { TapeA: 'pre', TapeB: 'post' })
  const meter = mixer.scopeTap(strip)
  const post = ctx.createGain(), pre = ctx.createGain()
  const endPost = mixer.connectTap(strip, 'post', post), endPre = mixer.connectTap(strip, 'pre', pre)
  const level = (to, from = strip) => signalPaths(mixer.inputs[from], to).reduce((sum, [, gain]) => sum + gain, 0)
  const fader = 10 ** (-6 / 20)
  const read = () => [pre, post, meter, main, a, b].map(to => level(to))
  mixer.update(values)
  assert.deepEqual(read(), [1, .25, .25 * fader, .25 * fader, .25, .25 * fader])
  mixer.update({ ...values, [mixKey(strip, 'Mute')]: 1 })
  assert.deepEqual(read(), [1, .25, 0, 0, .25, 0])
  mixer.update({ ...values, [mixKey(other, 'Solo')]: 1 })
  assert.deepEqual(read(), [1, .25, 0, 0, 0, 0])
  assert.equal(level(main, other), fader)
  mixer.update({ ...values, audioTapeASolo: 1 })
  assert.deepEqual(read(), [1, .25, .25 * fader, 0, .25, .25 * fader])
  endPost()
  endPre()
})

test('canceling a reorder restores the original copied EQ and its meter path', async t => {
  const { project } = desk(t)
  const { ctx, mixer } = mixerGraph()
  t.after(() => mixer.close())
  const from = ctx.createGain(), to = ctx.createGain()
  const rack = createInsert('Master', from, to, undefined, undefined, undefined, true)
  t.after(() => rack.close())
  addStripDevice(project, 'Master', 'strip:EQ')
  const first = addStripDevice(project, 'Master', 'strip:EQ')
  const last = addStripDevice(project, 'Master', 'strip:EQ')
  const row = key => stripDevices(project, 'Master').find(device => device.uid === key)
  const update = () => rack.updateMaster(project.frame(0), ['EQ'])
  const path = key => project.inserts.path(ctx, key)
  update()
  await rack.ready
  ctx.currentTime = 1
  const before = signalPaths(from, to)
  assert.ok(before.length)
  const kept = path(first), original = path(last)
  assert.ok(kept && original && kept !== original)
  const end = row(last).index
  row(last).moveTo(row(first).index)
  update()
  assert.ok(path(last) && path(last) !== original, 'the reversed pair needs an independent path')
  row(last).moveTo(end)
  update()
  await rack.ready
  assert.equal(path(first), kept)
  assert.equal(path(last), original, 'discarding the warming rack restores the live copy')
  assert.deepEqual(signalPaths(from, to), before)
  rack.close()
  assert.equal(path(first), undefined)
  assert.equal(path(last), undefined)
})

test('closing the solo send rack restores the main strip copy on every pass', t => {
  const { project } = desk(t)
  const { ctx, mixer, b } = mixerGraph()
  t.after(() => mixer.close())
  const bus = project.addAudioTrack()
  addStripDevice(project, bus, 'strip:EQ')
  const copy = addStripDevice(project, bus, 'strip:EQ')
  const frame = { ...project.frame(0), [mixKey(bus, 'Dry')]: 0,
    [mixKey(bus, 'TapeA')]: -60, [mixKey(bus, 'TapeB')]: 0 }
  mixer.submix({}, undefined, {}, { TapeA: { levels: {}, to: bus } })
  const update = solo => mixer.update({ ...frame, audioTapeASolo: solo, audioTapeBSolo: solo })
  const path = () => project.inserts.path(ctx, copy)
  update(0)
  const original = path()
  assert.ok(original)
  const before = signalPaths(mixer.inputs[bus], b)
  assert.ok(before.length)
  for (let i = 0; i < 3; i++) {
    update(1)
    assert.ok(path() && path() !== original)
    update(0)
    assert.equal(path(), original)
    assert.deepEqual(signalPaths(mixer.inputs[bus], b), before)
  }
})

test('a live reorder shares compatible tails without a feedback path or dangling listener', async t => {
  const { project } = desk(t)
  const { ctx, mixer } = mixerGraph()
  t.after(() => mixer.close())
  const from = ctx.createGain(), to = ctx.createGain()
  const track = createInsert('Master', from, to, undefined, undefined, undefined, true)
  const created = [], released = []
  for (const id of ['cavern', 'millwheel', 'chophouse']) {
    t.mock.method(constellation[id], 'create', (_, out) => {
      const input = ctx.createGain()
      created.push(id)
      input.connect(out)
      return { input, update() {}, pulse() {}, close() { released.push(id); input.disconnect() } }
    })
    addStripDevice(project, 'Master', 'constellation:' + id)
  }
  const update = async () => {
    track.updateMaster(project.frame(0), [])
    await track.ready
    ctx.currentTime += 1
    track.updateMaster(project.frame(0), [])
    assert.equal(signalPaths(from, to).reduce((n, [, x]) => n + x, 0), 1)
  }
  await update()
  stripDevices(project, 'Master').at(-1).moveTo(1)
  await update()
  // Only the reversed pair needs a new unit. The room keeps its history.
  assert.equal(created.length, 4)
  assert.equal(created.filter(id => id === 'cavern').length, 1)
  assert.equal(released.length, 1)
  assert.equal(project.inserts.clock(ctx).listeners.size, 3)
  track.close()
  assert.deepEqual(released.sort(), created.sort())
  assert.equal(project.inserts.clock(ctx).listeners.size, 0)
})

test('a second solo return hears the same compensated monitor and local send', t => {
  const { project } = desk(t)
  const { ctx, mixer, b, main } = mixerGraph()
  t.after(() => mixer.close())
  const target = project.addAudioTrack(), source = project.addAudioTrack()
  ctx.audioWorklet = { async addModule() {} }
  t.mock.method(constellation.bentreed, 'create', (_, out) => {
    const input = ctx.createDelay()
    input.delayTime.value = 16 / ctx.sampleRate
    input.connect(out)
    return { input, update() {}, pulse() {}, close() {} }
  })
  addStripDevice(project, target, 'constellation:bentreed')
  const s = {
    ...project.frame(0), [mixKey(target, 'Dry')]: 0,
    [mixKey(target, 'TapeA')]: -60, [mixKey(target, 'TapeB')]: 0,
    [mixKey(source, 'TapeA')]: -60, [mixKey(source, 'TapeB')]: -60,
  }
  mixer.submix({}, undefined, { [target]: { bus: source, stage: 'post' } }, { TapeA: { levels: {}, to: target } })
  for (const solo of [0, 1, 0]) {
    mixer.update({ ...s, audioTapeASolo: solo, audioTapeBSolo: solo }, { sources: .01, returns: .001 })
    for (const id of [source, target]) {
      const paths = signalPaths(mixer.inputs[id], b)
      // A reaches the group after 480 + 48 frames. B receives the group's 16 more.
      assert.deepEqual([...new Set(paths.map(([frame]) => frame))], [544], id + ' solo ' + solo)
      if (solo) assert.deepEqual(signalPaths(mixer.inputs[id], main), [])
    }
  }
})

test('a prewired return group compensates the first direct input exactly once', t => {
  const { project } = desk(t)
  const { mixer, main } = mixerGraph()
  t.after(() => mixer.close())
  const source = project.addAudioTrack(), group = project.addAudioTrack()
  const s = { ...project.frame(0) }
  for (const bus of [source, group]) {
    s[mixKey(bus, 'Dry')] = 0
    s[mixKey(bus, 'TapeA')] = s[mixKey(bus, 'TapeB')] = -60
  }
  // As in the export graph, the return already feeds the group when the
  // host supplies its first frame. The source itself has no insert delay.
  mixer.submix({ [source]: group }, undefined, {}, { TapeA: { levels: {}, to: group } })
  mixer.update(s, { sources: .01, returns: .001 })
  for (const id of [source, group]) {
    const paths = signalPaths(mixer.inputs[id], main)
    assert.deepEqual([...new Set(paths.map(([frame]) => frame))], [528], id)
  }
})

test('Music selects its room processing when the strip worklets open and Sim keeps standard processing', async t => {
  const { project } = desk(t)
  const { ctx, mixer } = mixerGraph()
  t.after(() => mixer.close())
  ctx.audioWorklet = { async addModule() {} }
  ctx.createChannelSplitter = ctx.createChannelMerger = ctx.createConvolver = () => ctx.createGain()
  ctx.createOscillator = () => Object.assign(ctx.createConstantSource(), { frequency: ctx.createGain().gain, addEventListener() {} })
  const opened = new Map()
  const old = globalThis.AudioWorkletNode
  t.after(() => {
    if (old === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = old
  })
  globalThis.AudioWorkletNode = function Worklet(context, name, { processorOptions }) {
    opened.set(name, processorOptions)
    const port = { postMessage() {}, close() {} }
    if (processorOptions?.confirm) queueMicrotask(() => port.onmessage?.({ data: { activated: true } }))
    return Object.assign(context.createGain(), { port })
  }
  const frame = project.frame(0)
  const options = {
    'cascade-room-network': 'denseRoomDiffusion',
    'cascade-vintage-space': 'extraOversampling',
    'cascade-mistbank': 'cubicRoomModulation',
  }
  const flags = [...Object.values(options), 'releaseTankDrive', 'audioClockRooms']
  for (const field of flags) assert.equal(frame[field], true)
  for (const music of [false, true]) {
    opened.clear()
    const rack = createInsert('Birds', ctx.createGain(), ctx.createGain(), undefined, undefined,
      { gorge: {}, rooms: new Map() })
    const state = {
      ...frame, effectChains: { Birds: ['Reverb', 'MISTBANK'] },
      audioFxBirdsReverbBypass: 0, audioFxBirdsReverbMix: 100,
      audioFxBirdsMistBypass: 0, audioFxBirdsMistMix: 100,
      // Blend a live room with Three springs so all three worklets are needed.
      audioFxBirdsRoom: 24, audioFxBirdsTankModel: 3, audioFxBirdsTankBlend: 50,
    }
    if (!music) for (const field of flags) delete state[field]
    try {
      rack.update(state, 0, true)
      await rack.ready
      const room = opened.get('cascade-mistbank')
      assert.ok(room.fourierModule instanceof WebAssembly.Module)
      assert.equal(room.confirm, true)
      for (const [key, field] of Object.entries(options))
        assert.equal(opened.get(key)?.[field], music, key)
    } finally {
      rack.close()
    }
  }
})

test('a Three Weirs copy plays on a strip with no other inputs', t => {
  const { project } = desk(t)
  const a = project.addAudioTrack(), b = project.addAudioTrack()
  for (const bus of [a, b]) addStripDevice(project, bus, 'constellation:threeweirs')
  assert.deepEqual(project.routedStrips(), [a, b])
  stripDevices(project, b)[0].setBypassed(true)
  assert.deepEqual(project.routedStrips(), [a])
})

test('Riffle view changes in a copy preserve Redo just like the original', t => {
  const { project, docs } = desk(t)
  const bus = project.addAudioTrack()
  addStripDevice(project, bus, 'constellation:rifflelive')
  const copy = addStripDevice(project, bus, 'constellation:rifflelive')
  const row = () => stripDevices(project, bus).find(d => d.uid === copy)
  const history = songHistory(t, docs)
  row().setBypassed(true)
  history.look()
  assert.ok(history.undo())
  row().settings.write({ lane: 1 })
  assert.equal(row().settings.read().lane, 1)
  assert.equal(history.look(), false)
  assert.ok(history.canRedo)
})

test('EQ, Glue, EQ retain independent addresses and settings through move, save, undo and removing the original', t => {
  const { project, docs } = desk(t)
  const track = project.addMidiTrack()
  const first = addDevice(project, track, 'strip:EQ')
  const bus = project.audioTo(track)
  const glue = addStripDevice(project, bus, 'strip:Glue')
  const second = addDevice(project, track, 'strip:EQ')
  const hosted = addStripDevice(project, bus, 'constellation:chophouse')
  const third = addStripDevice(project, bus, 'strip:EQ')
  const order = (p = project) => stripDevices(p, bus).map(d => d.uid)
  const row = (id, p = project) => stripDevices(p, bus).find(d => d.uid === id)
  assert.deepEqual(order(), [first, glue, second, hosted, third])
  row(first).settings.write({ audioEqTrim: -3 })
  row(second).settings.write({ audioEqTrim: 6 })
  row(third).settings.write({ audioEqTrim: -1 })
  row(third).setBypassed(true)
  row(third).moveTo(0)
  assert.deepEqual(order(), [third, first, glue, second, hosted])
  assert.equal(row(first).settings.read().audioEqTrim, -3)
  assert.equal(row(second).settings.read().audioEqTrim, 6)
  assert.equal(row(second).bypassed, false)
  assert.equal(row(third).bypassed, true)
  const before = docs.save()
  const history = songHistory(t, docs)
  row(first).remove()
  history.look()
  assert.deepEqual(order(), [third, glue, second, hosted])
  const file = docs.save()
  const reopened = desk(t)
  reopened.docs.load(file)
  assert.deepEqual(order(reopened.project), order())
  assert.equal(row(second, reopened.project).settings.read().audioEqTrim, 6)
  assert.equal(row(third, reopened.project).bypassed, true)
  history.undo()
  assert.equal(docs.save(), before)
  history.redo()
  assert.equal(docs.save(), file)
  project.removeAudioTrack(bus)
  assert.deepEqual(project.copies, {})
  history.look()
  history.undo()
  assert.deepEqual(order(), [third, glue, second, hosted])
  assert.equal(row(second).settings.read().audioEqTrim, 6)
})

test('reject invalid effect copies before changing the open song', t => {
  const { project, docs } = desk(t)
  addStripDevice(project, 'Master', 'strip:EQ')
  const id = addStripDevice(project, 'Master', 'strip:EQ')
  addStripDevice(project, 'Master', 'constellation:chophouse')
  const file = docs.save()
  for (const change of [c => c.index = 2, c => c.index = 20, c => c.index = -1, c => c.strip = 'Missing',
    c => c.effect = 'Gate', c => c.patch.audioEqTrim = 999, c => c.patch.audioLevel = 22,
    c => delete c.patch.vintageFX, c => c.patch = {}, c => delete c.patch,
    c => { delete c.patch.audioEqBypass; c.patch.audioLevel = 0 }, c => c.patch.vintageFX = { Master: {} }]) {
    const data = JSON.parse(file)
    change(data.copies[id])
    assert.throws(() => docs.load(JSON.stringify(data)), String(change))
    assert.equal(docs.save(), file)
  }
})

// MISTBANK gained Early focus and 48 kHz match in 1.32. Songs of 1.31 have neither.
test('a second effect on a strip opens without the dials that came after its song, as the first one does', t => {
  const { project, docs } = desk(t)
  const bus = project.addAudioTrack()
  for (const strip of [bus, 'Master']) {
    addStripDevice(project, strip, 'strip:MISTBANK')
    const id = addStripDevice(project, strip, 'strip:MISTBANK')
    stripDevices(project, strip).find(d => d.uid === id).settings.write({ audioMistFeedback: 41 })
  }
  const file = docs.save()
  const song = JSON.parse(file)
  const late = key => /MistFocus$|MistMatch$/.test(key)
  let removed = 0
  for (const patch of [song.settings, ...Object.values(song.copies).map(copy => copy.patch)])
    for (const key of Object.keys(patch).filter(late)) { delete patch[key]; removed++ }
  assert.ok(removed >= 4, String(removed))
  const older = desk(t)
  older.docs.load(JSON.stringify(song))
  // Both new dials start at zero, so nothing else can tell the two songs apart.
  assert.equal(older.docs.save(), file)
  for (const strip of [bus, 'Master'])
    assert.deepEqual(stripDevices(older.project, strip).map(d => d.settings.read().audioMistFeedback).slice(1), [41])
})

test('two copies add their processing times, and muting one leaves the other in place', t => {
  const { project } = desk(t)
  const bus = project.addAudioTrack()
  const keys = ['constellation:icesieve', 'constellation:icesieve', 'strip:EQ', 'strip:EQ']
  const order = keys.map(key => addStripDevice(project, bus, key))
  const rows = () => stripDevices(project, bus)
  const frames = () => Math.round(mixTiming(project.frame(0, true, true)).sources * 48000)
  assert.equal(frames(), 2048)
  rows()[1].settings.write({ size: 4 })
  assert.equal(frames(), 5120)
  rows()[2].settings.write({ audioEqEngine: 2, audioEqTrim: -2 })
  const single = frames() - 5120
  assert.ok(single > 0)
  rows()[3].settings.write({ audioEqEngine: 2, audioEqTrim: 2 })
  assert.equal(frames(), 5120 + single * 2)
  rows()[2].setBypassed(true)
  assert.equal(frames(), 5120 + single)
  assert.deepEqual(rows().map(row => row.uid), order)
})

test('two amps on a MIDI track retain separate controls, order and bypass across song loads', t => {
  const { project, docs } = desk(t)
  const n = project.addMidiTrack()
  const other = project.addMidiTrack()
  addDevice(project, n, 'wf33')
  const first = addDevice(project, n, 'chain:amp')
  const pedal = addDevice(project, n, 'chain:pedal')
  const second = addDevice(project, n, 'chain:amp')
  const remote = addDevice(project, other, 'chain:amp')
  const rows = (p = project) => devicesOn(p, n).filter(d => d.entry.key.startsWith('chain:'))
  assert.deepEqual(rows().map(row => row.uid), [first, pedal, second])
  rows()[0].settings.write({ audioAmpCircuit: 1 })
  rows()[2].settings.write({ audioAmpCircuit: 4 })
  rows()[2].setBypassed(true)
  const next = desk(t)
  next.docs.load(docs.save())
  const pair = rows(next.project).filter(d => d.entry.key === 'chain:amp')
  assert.deepEqual(pair.map(d => [d.uid, d.bypassed, d.settings.read().audioAmpCircuit]), [[first, false, 1], [second, true, 4]])
  assert.equal(devicesOn(next.project, other).find(d => d.uid === remote).settings.read().audioAmpCircuit, 0)
  pair[0].remove()
  assert.equal(rows(next.project).at(-1).settings.read().audioAmpCircuit, 4)
  pair[1].remove()
  assert.deepEqual(rows(next.project).map(d => d.uid), [pedal])
  desk(t).docs.load(next.docs.save())
})

for (const id of ['prismist', 'icesieve']) test(id + ' keeps the outgoing FFT size during a hosted swap', t => {
  const { project } = desk(t)
  const { ctx, mixer } = mixerGraph()
  t.after(() => mixer.close())
  const heard = []
  t.mock.method(constellation[id], 'create', (_, out) => {
    const input = ctx.createGain(), sizes = []
    heard.push(sizes)
    input.connect(out)
    return { input, update(p) { sizes.push(p.size) }, pulse() {}, close() { input.disconnect() } }
  })
  addStripDevice(project, 'Master', 'constellation:' + id)
  const settings = stripDevices(project, 'Master').at(-1).settings
  const clock = project.inserts.clock(ctx)
  const mount = () => {
    const stage = project.inserts.order.Master[0].create(ctx.createGain())
    t.after(() => stage.close())
    stage.update(true)
  }
  settings.write({ size: 2 })
  mount()
  clock.update({}, 440, 120)
  assert.equal(heard[0].at(-1), 2)
  settings.write({ size: 3 })
  clock.update({}, 440, 120)
  mount()
  clock.update({ [id]: { size: 2 } }, 440, 120)
  assert.equal(heard[1].at(-1), 3, 'the new unit ignores stale modulation')
  clock.update({}, 440, 120)
  assert.ok(heard[0].every(size => size === 2), 'the old ring survives until retirement')
  assert.ok(heard[1].every(size => size === 3))
})

test('MISTBANK holds pending reflections across an unrelated rack edit during a brief bypass', async t => {
  const { project } = desk(t)
  const { ctx, mixer } = mixerGraph()
  const old = globalThis.AudioWorkletNode
  t.after(() => {
    mixer.close()
    if (old === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = old
  })
  ctx.audioWorklet = { async addModule() {} }
  let opens = 0
  globalThis.AudioWorkletNode = function Worklet(context, name, { processorOptions }) {
    const port = { postMessage() {}, close() {} }
    if (name === 'cascade-mistbank') {
      opens++
      assert.ok(processorOptions.fourierModule instanceof WebAssembly.Module)
      queueMicrotask(() => port.onmessage?.({ data: { activated: true } }))
    }
    return Object.assign(context.createGain(), { port })
  }
  const base = { ...project.frame(0), audioFxBirdsMistMix: 100, audioFxBirdsMistBypass: 0,
    audioFxBirdsMistPre: 500, audioFxBirdsGateBypass: 1 }
  for (const off of [{ audioFxBirdsMistBypass: 1 }, { audioFxBirdsMistMix: 0 }]) {
    const rack = createInsert('Birds', ctx.createGain(), ctx.createGain())
    const update = async (gate, changes) => {
      const Birds = gate ? ['MISTBANK', 'Gate'] : ['MISTBANK']
      rack.update({ ...base, ...changes, effectChains: { Birds } }, 0, true)
      await rack.ready
      ctx.currentTime += .1
    }
    try {
      const before = opens
      await update(false, {})
      const held = rack.studioEffect('MISTBANK')
      assert.ok(held.processing)
      await update(false, off)
      assert.ok(held.running && !held.processing)
      await update(true, off)
      assert.equal(rack.studioEffect('MISTBANK'), held)
      await update(true, {})
      assert.ok(held.processing)
      assert.equal(opens - before, 1)
    } finally { rack.close() }
  }
})
