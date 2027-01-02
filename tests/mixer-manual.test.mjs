import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults, mixerGraph, mixKey, MusicProject, signalPaths } from './midi/workstation.mjs'

const dry = mixKey('Falls', 'Dry'), pan = mixKey('Falls', 'Pan')
const post = { TapeA: 'post', TapeB: 'post' }

function running(p) {
  p.audio.enabled = true
  Object.defineProperty(p.audio, 'state', { value: 'running', writable: true })
}

test('repeated MIDI controls keep the queued performance and still claim an empty track', t => {
  const p = new MusicProject()
  t.after(() => p.close())
  const s = p.sequence
  const original = s.channel(2).volume
  assert.ok(!s.hasTrack(2))
  s.setChannel(2, { volume: original })
  assert.ok(s.hasTrack(2))
  s.hold([{ channel: 2, field: 'volume', value: 17 }])
  const version = s.performanceVersion
  let changes = 0
  s.addEventListener('change', () => changes++)
  s.setChannel(2, { volume: original })
  assert.throws(() => s.setChannel(2, { pan: 128 }), RangeError)
  assert.equal(s.performanceVersion, version)
  assert.equal(changes, 0)
  s.setChannel(2, { volume: 17 })
  assert.ok(s.performanceVersion > version)
  assert.equal(s.channel(2, false).volume, 17)
  assert.equal(changes, 1)
})

test('after a gesture the clock reuses private changes and still gives public readers full frames', t => {
  const p = new MusicProject()
  t.after(() => p.close())
  const key = mixKey(p.addAudioTrack(), 'Dry')
  let heard
  running(p)
  p.audio.manualMix = () => true
  p.audio.updateScene = (_paused, design) => { heard = design }
  p.update(0, 0)
  p.tune({ [key]: -13 })
  const immediate = p.live
  immediate[key] = 1
  assert.equal(p.settings[key], -13, 'an early panel snapshot cannot edit the song')
  p.update(.02, .02)
  const first = heard
  assert.ok(p.pendingLive, 'no full panel copy on the audio clock')
  assert.equal(p.readLive(key), -13)
  assert.equal(heard[key], -13)
  p.update(.04, .02)
  assert.equal(heard, first)
  const panel = p.live
  panel[key] = 1
  assert.equal(heard[key], -13)
  const full = p.playbackFrame(.04)
  assert.notEqual(heard, full)
  assert.ok(Object.keys(first).length < Object.keys(full).length / 2)
  for (const name of Object.keys(full)) assert.deepEqual(first[name], full[name], name)
  assert.equal(structuredClone(full)[key], -13)
  p.tune({ [key]: -4 })
  p.update(.06, .02)
  assert.equal(first[key], -13)
  assert.equal(heard[key], -4)
  assert.equal(structuredClone(p.playbackFrame(.06, true))[key], -4)
})

test('a loop wrap resamples the clock without stalling an unmodulated fader', t => {
  const p = new MusicProject()
  t.after(() => p.close())
  const key = mixKey(p.addAudioTrack(), 'Dry')
  running(p)
  const calls = []
  p.audio.manualMix = (_, value) => { calls.push(value); return true }
  p.update(1.98, .02)
  p.tune({ [key]: -12 })
  assert.ok(p.settings.lfoClock.time > .01)
  p.update(.01, .03)
  p.tune({ [key]: -6 })
  assert.deepEqual(calls, [-12, -6])
  p.connect(key, 1, true)
  p.update(1.98, .02)
  p.tune({ [key]: -10 })
  p.update(.01, .03)
  p.tune({ [key]: -2 })
  assert.deepEqual(calls, [-12, -6], 'the modulator retains control across the same wrap')
})

const frame = Object.freeze({
  ...defaults, hostedChains: {}, [dry]: 0, [pan]: 0, audioMixFallsTapeA: -60, audioMixFallsTapeB: -60,
})

test('only consecutive single hand edits on a steady running desk reach native controls early', t => {
  const p = new MusicProject()
  t.after(() => p.close())
  const id = p.addAudioTrack()
  const dry = mixKey(id, 'Dry'), pan = mixKey(id, 'Pan'), mute = mixKey(id, 'Mute')
  const calls = []
  running(p)
  p.audio.manualMix = (key, value) => { calls.push([key, value]); return true }
  p.tune({ [dry]: -10 })
  assert.deepEqual(calls, [], 'no live frame')
  p.update(0, 0)
  const previous = p.live
  p.tune({ [dry]: -23 })
  assert.equal(p.live[dry], -23)
  assert.equal(previous[dry], -10)
  p.tune({ [dry]: -10 })
  p.tune({ [pan]: 12 })
  p.tune({ audioLevel: 40 })
  assert.deepEqual(calls.splice(0), [[dry, -23], [dry, -10], [pan, 12], ['audioLevel', 40]])
  p.tune({ [mute]: 1 })
  p.tune({ [dry]: -16 })
  p.tune({ [mute]: 0 })
  p.update(.016, .016)
  p.tune({ [pan]: 14, [dry]: -3 })
  p.update(.032, .016)
  p.batch(() => p.tune({ [dry]: -4 }))
  p.update(.048, .016)
  p.addEventListener('change', () => p.tune({ [dry]: -17 }), { once: true })
  p.tune({ [dry]: -2 })
  assert.equal(p.settings[dry], -17)
  p.connect(pan, 1, true)
  p.update(.064, .016)
  p.tune({ [pan]: 56 })
  assert.deepEqual(calls, [], 'mute, grouped edits, listener replacement and modulation wait for the full frame')
})

test('a suspended tick cannot grant early writes to the old unmuted graph on resume', t => {
  const p = new MusicProject()
  t.after(() => p.close())
  const id = p.addAudioTrack(), key = mixKey(id, 'Dry'), mute = mixKey(id, 'Mute')
  running(p)
  const calls = []
  p.audio.manualMix = (_, value) => { calls.push(value); return true }
  p.update(0, 0)
  p.tune({ [key]: -60 })
  p.audio.state = 'suspended'
  p.tune({ [mute]: 1 })
  assert.equal(p.live[mute], 0, 'the muted frame has not played yet')
  p.update(.01, .01)
  p.audio.state = 'running'
  p.tune({ [key]: 0 })
  assert.deepEqual(calls, [-60])
  p.tune({ [mute]: 0 })
  p.update(.02, .01)
  p.tune({ [key]: -6 })
  assert.deepEqual(calls, [-60, -6])
})

test('rerouting and monitoring retain both hand targets until a new frame takes over', t => {
  const { mixer, a } = mixerGraph()
  t.after(() => mixer.close())
  mixer.submix({}, { ...post, TapeA: 'pre' })
  const sending = Object.freeze({ ...frame, audioMixFallsTapeA: -6 })
  mixer.update(sending)
  const strip = mixer.strip('Falls')
  assert.ok(mixer.manual(dry, -9))
  assert.ok(mixer.manual(pan, -75))
  assert.ok(mixer.manual(dry, -60))
  assert.deepEqual(signalPaths(strip.post, a), [[0, 10 ** (-6 / 20)]])
  mixer.submix({}, post)
  mixer.monitor('Falls')
  mixer.monitor()
  assert.equal(strip.dry.value, 0)
  assert.equal(strip.pan.value, -.75)
  assert.deepEqual(signalPaths(strip.post, a), [])
  mixer.update(sending)
  assert.equal(strip.dry.value, 1)
  assert.equal(strip.pan.value, 0)
  assert.deepEqual(signalPaths(strip.post, a), [[0, 10 ** (-6 / 20)]])
})

test('manual moves use the running strip immediately and a matching tick leaves the glide alone', t => {
  const { mixer, ctx, seen } = mixerGraph()
  t.after(() => mixer.close())
  mixer.submix({}, post)
  assert.equal(mixer.manual(dry, -6), false, 'no first frame')
  mixer.update(frame)
  const strip = mixer.strip('Falls')
  const calls = []
  // The audio clock has not yet advanced through the ramp. Reading .value
  // would miss a reversal all the way back to the previous frame.
  strip.dry.setTargetAtTime = (...args) => calls.push(['gain', ...args])
  strip.pan.setTargetAtTime = (...args) => calls.push(['pan', ...args])
  ctx.currentTime = 1
  assert.ok(mixer.manual(dry, -60))
  assert.ok(mixer.manual(pan, -75))
  ctx.currentTime = 1.002
  assert.ok(mixer.manual(dry, 0))
  assert.ok(mixer.manual(pan, 0))
  assert.ok(mixer.manual(dry, -6))
  assert.ok(mixer.manual(dry, -6))
  assert.equal(seen.length, 1, 'no extra rack updates')
  ctx.currentTime = 1.016
  mixer.update({ ...frame, [dry]: -6 })
  assert.deepEqual(calls, [
    ['gain', 0, 1, .004], ['pan', -.75, 1, .004],
    ['gain', 1, 1.002, .004], ['pan', 0, 1.002, .004], ['gain', 10 ** (-6 / 20), 1.002, .004],
  ])
  assert.ok(mixer.manual(dry, 3))
  mixer.update(frame)
  assert.deepEqual(calls.at(-1), ['gain', 1, 1.016, .009], 'a different tick still owns the target')
})

test('a post send and its dry level move together on the full frame, even from silence', t => {
  const { mixer, a } = mixerGraph()
  t.after(() => mixer.close())
  mixer.submix({}, post)
  const sending = { ...frame, audioMixFallsTapeA: -6 }
  const strip = mixer.strip('Falls')
  mixer.update({ ...sending, [dry]: -60 })
  assert.equal(mixer.manual(dry, 0), false)
  assert.equal(strip.dry.value, 0)
  assert.deepEqual(signalPaths(strip.post, a), [])
  mixer.update(sending)
  assert.equal(mixer.manual(dry, -60), false)
  assert.equal(strip.dry.value, 1)
  assert.deepEqual(signalPaths(strip.post, a), [[0, 10 ** (-6 / 20)]])
  assert.ok(mixer.manual(pan, 50), 'the post send already shares the panner')
  assert.equal(strip.pan.value, .5)
  mixer.submix({}, { ...post, TapeA: 'pre' })
  assert.ok(mixer.manual(dry, -60))
  assert.deepEqual(signalPaths(strip.post, a), [[0, 10 ** (-6 / 20)]])
})

test('manual input defers to the full mixer for routing, solos and inactive strips', () => {
  const { mixer, ctx } = mixerGraph()
  mixer.submix({}, post)
  mixer.update(frame)
  for (const [key, value] of [[dry, NaN], [dry, 7], [pan, -101], ['audioLevel', 50], ['audioMixFallsMute', 1]])
    assert.equal(mixer.manual(key, value), false)
  ctx.state = 'suspended'
  assert.equal(mixer.manual(dry, -3), false)
  ctx.state = 'running'
  for (const key of ['audioMixFallsMute', 'audioMixFallsSolo', 'audioTapeBSolo']) {
    mixer.update({ ...frame, [key]: 1 })
    assert.equal(mixer.manual(pan, 25), false, key)
  }
  mixer.update(frame)
  mixer.monitor('Falls')
  assert.equal(mixer.manual(pan, 25), false)
  mixer.monitor()
  mixer.submix({ Falls: 'Field' }, post)
  assert.equal(mixer.manual(dry, -3), false)
  mixer.submix({}, post, { Field: { bus: 'Falls', stage: 'mixer' } })
  assert.equal(mixer.manual(dry, -3), false)
  mixer.submix({}, post, {}, { Field: { mode: 'post', levels: { Falls: -3 } } })
  assert.equal(mixer.manual(dry, -3), false)
  mixer.submix({}, post)
  assert.ok(mixer.manual(dry, -3))
  mixer.silence()
  assert.equal(mixer.manual(pan, 25), false)
  mixer.update(frame)
  assert.ok(mixer.manual(pan, 25))
  mixer.close()
  assert.equal(mixer.manual(pan, 50), false)
})
