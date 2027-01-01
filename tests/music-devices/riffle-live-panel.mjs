import assert from 'node:assert/strict'
import { test } from 'node:test'
import { map } from './riffle-fixture.mjs'
import {
  MusicProject, addDevice, addStripDevice, createInsert, mixerGraph, mixKey, ownSounds, signalPaths, soundShelf, stripDevices, trackDevices, undoOf,
} from '../midi/workstation.mjs'

const key = 'constellation:rifflelive'
const unity = [[0, 1]]
// The graph double counts explicit delays. The wet callback itself adds one block.
const aligned = [[512, 1]]
const tempo = 125 // one beat is exactly 45 ScriptProcessor blocks at 48 kHz

// Run the real strip adapter and callback. The graph double models connections,
// gains and delays. A block below supplies the samples that reach that callback.
function desk(t) {
  const project = new MusicProject()
  const { ctx, mixer, main } = mixerGraph()
  const units = []
  const clock = project.inserts.clock(ctx)
  ctx.createScriptProcessor = (frames, inputs, outputs) => {
    assert.deepEqual([frames, inputs, outputs], [512, 2, 2])
    const unit = ctx.createGain()
    units.push(unit)
    return unit
  }
  t.after(() => {
    mixer.close()
    project.close()
  })
  const bus = project.addAudioTrack(), other = project.addAudioTrack()
  project.sequence.clock(tempo, 16)
  const row = (where = project.constellation.rifflelive.strip) =>
    stripDevices(project, where).find(d => d.entry.key === key)
  const straight = () => row().settings.write({ ...map.resetLive(), beats: 1, steps: 4, smooth: 0 })
  const mix = (level, id = 'rifflelive') => {
    const rack = project.constellation
    project.setConstellation({ ...rack, [id]: { ...rack[id], level } })
  }
  const update = () => mixer.update({
    ...project.frame(0), [mixKey(bus, 'Dry')]: 0, [mixKey(other, 'Dry')]: 0,
  })
  const settle = async () => {
    update()
    await mixer.ready
    ctx.currentTime += 1
    update()
  }
  const input = mixer.inputs[bus]
  const sibling = mixer.inputs[other]
  const buffer = (l, r) => {
    const data = [new Float32Array(512).fill(l), new Float32Array(512).fill(r)]
    return { length: 512, getChannelData: side => data[side] }
  }
  function pass(l, r = l, source = mixer.inputs[project.constellation.rifflelive.strip]) {
    const unit = units.at(-1)
    const feed = signalPaths(source, unit).reduce((sum, [, gain]) => sum + gain, 0)
    const inputBuffer = buffer(l * feed, r * feed)
    const count = ctx.sampleRate * 60 / tempo
    const result = [new Float32Array(count), new Float32Array(count)]
    for (let i = 0; i < count; i += 512) {
      const outputBuffer = buffer(0, 0)
      ctx.currentTime += 512 / ctx.sampleRate
      unit.onaudioprocess({ inputBuffer, outputBuffer, playbackTime: ctx.currentTime })
      for (const side of [0, 1]) result[side].set(outputBuffer.getChannelData(side), i)
    }
    return result
  }
  return { project, ctx, main, mixer, units, clock, bus, other, row, straight, mix, update, settle, input, sibling, pass }
}

function expectPass(result, left, right = left) {
  for (const [side, expected] of [left, right].entries()) {
    const i = result[side].findIndex(sample => sample !== expected)
    if (i >= 0) assert.equal(result[side][i], expected, 'channel ' + side + ', frame ' + i)
  }
}

test('Riffle records a shared MIDI destination once and stays fed even at zero wet', t => {
  const { project, bus, other, input, sibling, main, row, units, mix, straight, update, pass } = desk(t)
  const a = project.addMidiTrack(), b = project.addMidiTrack()
  for (const track of [a, b]) {
    addDevice(project, track, 'chain:pulseforge')
    project.routeAudio(track, bus)
  }
  assert.equal(addDevice(project, a, key), row().uid)
  assert.deepEqual(trackDevices(project, a).find(d => d.uid === key).shared, [b])
  assert.equal(trackDevices(project, b).find(d => d.uid === key).id, row().id)
  const extra = addDevice(project, b, key)
  assert.notEqual(extra, key)
  assert.equal(trackDevices(project, a).filter(d => d.entry.key === key).length, 2)
  trackDevices(project, b).find(d => d.uid === extra).remove()
  project.routeAudio(b, other)
  assert.ok(!trackDevices(project, b).some(d => d.uid === key))
  straight()
  mix(0)
  update()
  const [unit] = units
  assert.deepEqual(signalPaths(input, main), aligned)
  assert.deepEqual(signalPaths(input, unit), unity)
  assert.deepEqual(signalPaths(sibling, unit), [])
  assert.deepEqual(signalPaths(sibling, main), aligned)
  expectPass(pass(.125, -.25), .125, -.25)
  mix(37)
  update()
  assert.deepEqual(signalPaths(input, main), [[0, .37], [512, .63]])
  assert.deepEqual(signalPaths(unit, main), [[0, .37]])
  expectPass(pass(.5), .125, -.25)
  mix(100)
  update()
  assert.equal(units.length, 1)
  assert.deepEqual(signalPaths(input, main), unity)
  expectPass(pass(.25, .75), .5)
})

for (const running of [false, true]) {
  test('Riffle primes from the live input after bypass ' + (running ? 'during playback' : 'while monitoring'), t => {
    const { project, bus, input, main, units, clock, row, straight, update, pass } = desk(t)
    addStripDevice(project, bus, key)
    straight()
    update()
    if (running) {
      clock.update({}, 110, tempo)
      const seconds = 15 / tempo
      for (let step = 0; step < 24; step++)
        clock.pulse({ step: step % 16, time: seconds * step, seconds, root: 110 }, {}, 0)
    }
    expectPass(pass(.125), .125)
    expectPass(pass(.25), .125)
    row().setBypassed(true)
    update()
    assert.deepEqual(signalPaths(input, main), aligned)
    assert.deepEqual(signalPaths(input, units.at(-1)), [])
    // Beyond the host's short gain ramp, the processor receives silence.
    pass(.375)
    pass(.375)
    row().setBypassed(false)
    update()
    assert.deepEqual(signalPaths(input, main), unity)
    expectPass(pass(.5, -.25), .5, -.25)
    expectPass(pass(.75), .5, -.25)
  })
}

test('copying Riffle keeps both recorders until removal and undo starts a clean one', async t => {
  const { project, bus, other, input, sibling, units, clock, main, row, straight, update, settle, pass } = desk(t)
  addStripDevice(project, bus, key)
  straight()
  update()
  expectPass(pass(.125), .125)
  const [old] = units
  const second = addStripDevice(project, other, key)
  row(other).settings.write(row(bus).settings.read())
  await settle()
  assert.equal(row(bus).uid, key)
  assert.equal(row(other).uid, second)
  assert.equal(clock.listeners.size, 2)
  assert.equal(typeof old.onaudioprocess, 'function')
  row(bus).remove()
  await settle()
  assert.ok(!row(bus))
  assert.equal(row(other).settings.read().beats, 1)
  assert.equal(clock.listeners.size, 1)
  assert.equal(old.onaudioprocess, null)
  assert.deepEqual(signalPaths(input, main), aligned)
  assert.deepEqual(signalPaths(input, units.at(-1)), [])
  assert.deepEqual(signalPaths(sibling, units.at(-1)), unity)
  expectPass(pass(.5, .25, sibling), .5, .25)
  expectPass(pass(.75, .75, sibling), .5, .25)
  const restore = undoOf(t, project, () => row(other).remove())
  await settle()
  assert.equal(clock.listeners.size, 0)
  assert.equal(units.at(-1).onaudioprocess, null)
  assert.deepEqual(signalPaths(sibling, main), unity)
  restore()
  await settle()
  assert.equal(clock.listeners.size, 1)
  expectPass(pass(-.25, -.25, sibling), -.25)
  expectPass(pass(.5, .5, sibling), -.25)
})

test('an unfrozen Riffle copy cannot clear the first frozen beat', async t => {
  const { project, ctx, bus, other, straight, row, update, settle, pass } = desk(t)
  ownSounds(ctx, () => project.scene)
  addStripDevice(project, bus, key)
  straight()
  row().settings.write({ freeze: 1 })
  update()
  pass(.25)
  expectPass(pass(.125), .25)
  const held = () => soundShelf(ctx, 'rifflelive', bus).read()
  const original = held()
  assert.ok(original)
  const copy = addStripDevice(project, other, key)
  await settle()
  assert.ok(held() === original)
  assert.equal(soundShelf(ctx, copy, other).read(), undefined)
})

test('Riffle captures a submix on the selected side of a second live insert', async t => {
  const { project, mixer, bus, other, input, sibling, units, clock, ctx, main, row, mix, straight, settle, pass } = desk(t)
  project.routeStrip(other, bus)
  mixer.submix(project.submix)
  addStripDevice(project, bus, key)
  straight()
  addStripDevice(project, bus, 'constellation:chophouse')
  stripDevices(project, bus).at(-1).settings.write({ target: 0, from: 25, to: 25, depth: 100, smooth: 0 })
  mix(100, 'chophouse')
  const pulse = () => {
    clock.update({}, 110, tempo)
    clock.pulse({ step: 0, time: ctx.currentTime, seconds: 15 / tempo, root: 110 }, {}, ctx.currentTime)
  }
  await settle()
  pulse()
  const quarter = [[0, .25]]
  for (const source of [input, sibling]) assert.deepEqual(signalPaths(source, units.at(-1)), unity)
  assert.deepEqual(signalPaths(units.at(-1), main), quarter)
  row().moveTo(1)
  await settle()
  pulse()
  assert.equal(clock.listeners.size, 2)
  for (const source of [input, sibling]) {
    assert.deepEqual(signalPaths(source, units.at(-1)), quarter)
    assert.deepEqual(signalPaths(source, main), quarter)
  }
  assert.deepEqual(signalPaths(units.at(-1), main), unity)
  pass(.5, -.25)
  expectPass(pass(.75), .125, -.0625)
})

test('an intentional hold survives bypass but never moves its captured sound to another strip', async t => {
  const { project, bus, other, row, straight, update, settle, pass, sibling } = desk(t)
  addStripDevice(project, bus, key)
  straight()
  update()
  pass(.25, -.5)
  expectPass(pass(.75), .25, -.5)
  row().settings.write({ lock: 1 })
  update()
  row().setBypassed(true)
  update()
  pass(0)
  pass(0)
  row().setBypassed(false)
  update()
  expectPass(pass(.125), .25, -.5)
  addStripDevice(project, other, key)
  assert.equal(row(other).settings.read().lock, 0)
  row(other).settings.write(row().settings.read())
  await settle()
  assert.equal(row().settings.read().lock, 1)
  const source = project.inserts.order[other]
  assert.equal(source.length, 1)
  expectPass(pass(.5, .5, sibling), .5)
  expectPass(pass(-.25, -.25, sibling), .5)
})

test('Riffle bypass keeps Master aligned and never adds a parallel dry return', async t => {
  const { project, ctx, units, clock, row, straight } = desk(t)
  for (const bus of ['Master', 'TapeA']) {
    const from = ctx.createGain(), send = ctx.createGain(), to = ctx.createGain()
    const master = bus === 'Master'
    const insert = createInsert(bus, from, to, undefined, master ? undefined : send, undefined, master)
    try {
      addStripDevice(project, bus, key)
      straight()
      const update = () => {
        const snapshot = project.frame(0)
        if (master) insert.updateMaster(snapshot, [])
        else insert.update({ ...snapshot, effectChains: { TapeA: [] } }, 0, true, true)
      }
      update()
      await insert.ready
      const source = master ? from : send
      assert.deepEqual(signalPaths(source, units.at(-1)), unity)
      assert.deepEqual(signalPaths(units.at(-1), to), unity)
      assert.deepEqual(signalPaths(source, to), unity)
      assert.equal(Math.round(insert.seconds * ctx.sampleRate), 512)
      row().setBypassed(true)
      update()
      assert.deepEqual(signalPaths(source, to), master ? aligned : [])
      row().setBypassed(false)
      update()
      assert.deepEqual(signalPaths(source, to), unity)
    } finally {
      insert.close()
      row(bus).remove()
    }
    assert.equal(clock.listeners.size, 0)
    assert.equal(units.at(-1).onaudioprocess, null)
  }
})

test('releasing Freeze while bypassed discards the muted gap on reactivation', t => {
  const { project, bus, row, straight, update, pass } = desk(t)
  addStripDevice(project, bus, key)
  straight()
  row().settings.write({ freeze: 1 })
  update()
  pass(.25)
  expectPass(pass(.125), .25)
  row().setBypassed(true)
  update()
  row().settings.write({ freeze: 0 })
  update()
  pass(0)
  pass(0)
  row().setBypassed(false)
  update()
  expectPass(pass(.5, -.25), .5, -.25)
  expectPass(pass(.75), .5, -.25)
})

test('a parallel return with no other effect primes when its send comes back at full wet', t => {
  const { project, ctx, units, straight, mix, pass } = desk(t)
  const send = ctx.createGain(), room = ctx.createGain(), post = ctx.createGain()
  const insert = createInsert('TapeA', room, post, undefined, send)
  t.after(() => insert.close())
  addStripDevice(project, 'TapeA', key)
  straight()
  const update = level => {
    mix(level)
    insert.update({ ...project.frame(0), effectChains: { TapeA: [] } }, 0, true, true)
  }
  update(100)
  pass(.125, -.25, send)
  expectPass(pass(.25, .25, send), .125, -.25)
  update(0)
  assert.deepEqual(signalPaths(send, post), [])
  assert.deepEqual(signalPaths(send, units.at(-1)), [])
  pass(.375, .375, send)
  pass(.375, .375, send)
  update(100)
  assert.deepEqual(signalPaths(send, post), unity)
  expectPass(pass(.5, -.25, send), .5, -.25)
  expectPass(pass(.75, .75, send), .5, -.25)
})
