import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './src/sim/leaky-pipe'
      export * from './src/sim/leaky-pipe-design'
      export { controls, defaults } from './src/sim/settings'
      export { laterDefaults } from './src/sim/later-settings'
      export { channelIds, deviceKeys } from './src/sim/insert-design'
      export { spaceDefaults } from './src/sim/space-design'
      export { studioAdditions } from './src/sim/studio-additions'
      export { hardwareField } from './src/sim/hardware'
    `,
  },
  bundle: true, write: false, format: 'esm', platform: 'node', minify: true,
})
const { createLeakyPipe, droplet, controls, defaults, laterDefaults, leakyPipePresets, channelIds, deviceKeys, spaceDefaults, studioAdditions, hardwareField } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('the silent valve and its whole strip come after the released settings', () => {
  assert.equal(defaults.audioLeakyPipe, 0)
  // The packed links use this order, even when a processor adds more dials.
  const fields = [
    'HoleModel', 'CombBypass', 'CombVoice', 'CombPitch', 'CombRing', 'CombDamp', 'CombSpread', 'CombMix',
    'DubModel', 'DubBypass', 'DubCut', 'DubSize', 'DubDecay', 'DubCenter', 'DubDrift', 'DubRegen', 'DubSwing', 'DubMix',
    'EchoModel', 'EchoMode', 'EchoClock', 'EchoTime', 'EchoFeedback', 'EchoDrive', 'EchoAge', 'EchoBass',
    'EchoTreble', 'EchoCross', 'EchoSpring', 'EchoDuck',
  ]
  // The original space effects keep their positions. New strips append
  // their whole rack instead of extending the original effects bank.
  const effects = [...channelIds.filter(id => id !== 'NoiseMachine'), 'Master'].flatMap(id => {
    const key = deviceKeys(id)
    // Later SPACEDUB controls and the hardware models have separate banks.
    const released = ['audioHoleModel', ...Object.keys(spaceDefaults)].map(field => key[field]).filter(name => !studioAdditions.has(name) && !hardwareField(name))
    const expected = fields.map(field => 'audioFx' + id + field)
    assert.deepEqual(new Set(released), new Set(expected), id)
    return expected
  })
  const pipe = deviceKeys('LeakyPipe')
  const mastering = [pipe.audioEqEngine, pipe.audioEqOversample]
  const extra = new Set(effects)
  assert.equal(extra.size, effects.length)
  assert.equal(extra.size, 990)
  for (const table of [controls, defaults]) {
    const keys = Object.keys(table)
    // The prefix hashes in mastering-settings cover these exact survivors.
    // The new insert, IR and hardware banks also include LeakyPipe.
    const releasedCount = table === controls ? 23419 - 10 : 23600 - 10
    const added = keys.slice(0, releasedCount).filter(key => key.includes('LeakyPipe') && !extra.has(key) && !studioAdditions.has(key) && !mastering.includes(key))
    assert.ok(added.length > 6)
    // Preserve the earlier 1.16 control positions, including the Monolith.
    const start = keys.indexOf('slabRate') + 1
    assert.ok(start > 0)
    assert.ok(keys.indexOf('audioChoirDrift') >= releasedCount)
    assert.ok(keys.indexOf('audioChoirDetune') >= releasedCount)
    assert.ok(keys.indexOf('slabHeight') > keys.indexOf('resortReplace'))
    if (table === defaults) assert.ok(keys.indexOf('slabHeight') > keys.indexOf('waterwayEntry'))
    assert.deepEqual(keys.slice(start, start + added.length), added)
    const tape = keys.indexOf('audioBreakKit')
    assert.ok(tape >= start + added.length)
    const instruments = ['audioBreakKit', 'audioSynthWave']
    const inserts = tape + instruments.length
    assert.deepEqual(keys.slice(tape, inserts), instruments)
    assert.deepEqual(keys.slice(inserts, inserts + effects.length), effects)
    for (const key of mastering) assert.ok(keys.indexOf(key) >= inserts + effects.length)
    for (const key of [...added, ...effects, ...mastering]) {
      assert.ok(Object.hasOwn(defaults, key), key)
      assert.equal(laterDefaults[key], defaults[key], key)
    }
  }
})

test('studio controls keep their original bank and append new effects after the gorge', () => {
  const studio = [...studioAdditions.keys()]
  // The 1.20 bank ends with the last step of the Master Flight sequencer.
  const split = studio.indexOf('audioFxMasterFlightStep16') + 1
  assert.equal(split, 1848)
  const first = studio.slice(0, split)
  const effects = studio.slice(split)
  assert.ok(first.some(key => key.includes('LeakyPipe')))
  for (const table of [controls, defaults]) {
    const keys = Object.keys(table)
    const last = table === controls ? 'octopusInput' : Object.hasOwn(defaults, 'explorerFolders') ? 'explorerFolders' : 'octopus'
    const start = keys.indexOf(last) + 1
    assert.ok(start > 0)
    assert.deepEqual(keys.slice(start, start + first.length), first)
    if (effects.length) {
      const gorge = ['bridgeRise', 'bridgeRing', 'bridgeBays', 'bridgeSeat', 'ledgeCover', 'ledgeScale']
      const between = table === controls ? ['audioReturnEchoLoopTone', ...gorge]
        : ['audioReturnEchoLoopTone', 'vintageEQ', 'vintageFX', ...gorge, 'bridgeModel']
      // Eight fixed Dry and two Night Glass controls have retired.
      const next = (table === controls ? 14881 : 15061) - 10
      assert.deepEqual(keys.slice(start + first.length, next), between)
      assert.deepEqual(keys.slice(next, next + effects.length), effects)
    }
  }
  for (const [key, value] of studioAdditions) {
    assert.equal(defaults[key], value, key)
    assert.equal(laterDefaults[key], value, key)
  }
})

test('each leak has a finite attack, a decaying body and silent boundaries', () => {
  for (const rate of [44100, 48000, 96000]) for (const { patch } of leakyPipePresets) {
    const samples = new Float32Array(rate * .48)
    droplet(samples, rate, patch.audioLeakyPipePitch, patch.audioLeakyPipeRing / 100, 1, 24)
    assert.equal(Math.abs(samples[0]) + Math.abs(samples.at(-1)), 0)
    assert.ok(samples.every(v => Math.abs(v) < 1))
    assert.ok(samples.slice(0, rate * .03).some(v => Math.abs(v) > .3))
    assert.ok(samples.slice(-rate * .03).every(v => Math.abs(v) < .01))
  }
})

function tap() {
  const shots = []
  const node = value => ({ value, connect(to) { this.to = to; return to }, disconnect() {} })
  const ctx = {
    currentTime: 0, sampleRate: 48000,
    createBuffer: (_, frames) => {
      const data = new Float32Array(frames)
      return { getChannelData: () => data }
    },
    createBufferSource() {
      const source = { ...node(), start(at) { this.at = at }, stop(at) { this.stopped = true; this.end = at } }
      shots.push(source)
      return source
    },
  }
  const voice = createLeakyPipe({ ctx, gain: node, pan: node, set() {} }, node())
  const s = { ...defaults, audioLeakyPipe: 60, audioLeakyPipeRate: 60, audioLeakyPipeScatter: 0 }
  voice.update(s)
  return { ctx, shots, voice, s }
}

test('a steady leak keeps time across overlapping windows and skips a stalled clock', () => {
  const { shots, voice, s, ctx } = tap()
  voice.schedule(s, 0, .18)
  voice.schedule(s, .04, .22)
  voice.schedule(s, .9, 1.1)
  assert.deepEqual(shots.map(x => x.at), [.02, 1.02])
  ctx.currentTime = .95
  assert.ok(Math.abs(voice.read().phase - .5) < 1e-6, 'the bead is in flight before impact')
  ctx.currentTime = 1.03
  assert.equal(voice.read().phase, 0)
  assert.ok(voice.read().level > .9)
  voice.schedule(s, 80, 80.18)
  assert.equal(shots.length, 3)
  voice.silence()
  assert.ok(shots.every(x => x.stopped))
  assert.equal(voice.read().level, 0)
})

test('turning the rate to zero cancels pending drops and permits hand playing until closed', () => {
  const { shots, voice, s } = tap()
  voice.schedule(s, 0, .18)
  const manual = { ...s, audioLeakyPipeRate: 0 }
  voice.update(manual)
  assert.ok(shots[0].stopped)
  voice.schedule(manual, 0, 2)
  voice.play(0, .8)
  assert.equal(shots.length, 2)
  assert.equal(shots[1].at, 0)
  voice.update(defaults)
  voice.play(0, 1)
  assert.equal(shots.length, 2)
  voice.close()
  assert.ok(shots[1].stopped)
})

test('a single drop wakes a manual valve and leaves the sequencer idle', () => {
  const { voice, shots, s } = tap()
  const manual = { ...s, audioLeakyPipeRate: 0 }
  voice.update(manual)
  assert.equal(voice.begin(), true)
  voice.update(manual)
  assert.ok(!shots[0].stopped)
  voice.schedule(manual, 0, 4)
  assert.equal(shots.length, 1)
  voice.silence()
  assert.equal(voice.begin(), false)
  assert.equal(shots.length, 1)
})

test('a Plink edit reaches an upcoming MIDI drop once and leaves ringing drops alone', () => {
  const { shots, voice, s, ctx } = tap()
  voice.perform(60, .5, .1, .1)
  voice.perform(60, .5, .6, .1)
  const changed = { ...s, audioLeakyPipePitch: 720, audioLeakyPipeWidth: 0 }
  ctx.currentTime = .2
  voice.update(changed)
  assert.equal(shots.length, 2, 'wait until near the attack')
  ctx.currentTime = .55
  voice.update(changed)
  voice.update({ ...changed, audioLeakyPipePitch: 730 })
  assert.equal(shots.length, 3)
  assert.ok(!shots[0].stopped && shots[1].stopped && !shots[2].stopped)
  assert.equal(shots[2].at, .6)
  assert.equal(shots[2].to.to.value, shots[1].to.to.value)
  assert.notEqual(shots[1].buffer, shots[2].buffer)
})

test('MIDI drops transpose from Plink, keep their attack time in Manual and cancel at the boundary', () => {
  const { shots, voice, s, ctx } = tap()
  const manual = { ...s, audioLeakyPipeRate: 0 }
  voice.update(manual)
  voice.perform(60, .5, .2, .1)
  voice.perform(60, 1, .3, .1)
  voice.perform(72, .8, .4, .1)
  voice.update(manual)
  assert.deepEqual(shots.map(x => x.at), [.2, .3, .4])
  assert.ok(shots.every(x => !x.stopped))
  assert.equal(shots[0].buffer, shots[1].buffer)
  assert.equal(shots[0].to.to.value * 2, shots[1].to.to.value)
  for (const [i, key] of [[0, 60], [2, 72]]) {
    const expected = new Float32Array(ctx.sampleRate * .48)
    const hz = s.audioLeakyPipePitch * (key === 60 ? 1 : 2)
    droplet(expected, ctx.sampleRate, hz, s.audioLeakyPipeRing / 100, 1, key + 1)
    assert.deepEqual(shots[i].buffer.getChannelData(0), expected)
  }
  voice.cancelNotes(.4)
  assert.deepEqual(shots.map(x => x.end), [undefined, undefined, .4])
  voice.update({ ...manual, audioLeakyPipeRing: 80 })
  voice.perform(60, 1, .7, .1)
  assert.notEqual(shots.at(-1).buffer, shots[0].buffer)
})
