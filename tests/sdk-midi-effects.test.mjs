import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

// Import the package like a non-browser consumer. The processor must not need
// custom elements, Web Audio, controllers, workers or any workstation startup.
const result = await build({
  stdin: {
    contents: "export * from '@waterfallmusic/sdk/midi-effects'; export { StepSequence } from '@waterfallmusic/sdk/sequence'",
    resolveDir: resolve('examples/mixer'),
  },
  bundle: true, write: false, platform: 'node', format: 'esm',
})
const {
  StepSequence, applyMidiEffects, curveVelocity, defaultMidiEffects, editMidiEffects,
} = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))

const hit = Object.freeze({ note: 60, velocity: 64, start: 0.125, end: 0.25 })
const neutral = Object.freeze(defaultMidiEffects())
const apply = (patch, note = hit, duration = 1) => applyMidiEffects(editMidiEffects(neutral, patch), note, duration)
const wire = sequence => sequence.messages().filter(event => event.voice !== undefined)
const setup = sequence => sequence.messages().filter(event => event.voice === undefined)
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} differs from ${expected}`)
}

test('neutral and bypassed racks preserve wire values, including fractional times', () => {
  const note = { ...hit, start: 15 / 137, end: (1 + 0.87) * (15 / 137) }
  assert.deepEqual(apply({}, note), note)
  assert.deepEqual(apply({
    bypass: true, lowNote: 90, highNote: 91, curve: 70, offsetMs: 80, gateScale: 40,
  }, note), note)
  const sequence = new StepSequence()
  sequence.clock(137, 3)
  sequence.setStep(1, 2, { note: 60, velocity: 64, gate: 87 })
  const before = sequence.messages()
  const [on, off] = wire(sequence)
  assert.equal(on.seconds, note.start)
  assert.equal(off.seconds, note.end)
  sequence.setEffects(1, { bypass: true, offsetMs: 75, highNote: 40 })
  assert.deepEqual(sequence.messages(), before)
  sequence.setEffects(1, { bypass: false })
  assert.deepEqual(wire(sequence), [])
  sequence.setEffects(1, defaultMidiEffects())
  assert.deepEqual(sequence.messages(), before)
})

test('velocity curves are monotonic with fixed endpoints and never turn a strike into a release', () => {
  for (let curve = -100; curve <= 100; curve++) {
    let last = 0
    assert.equal(curveVelocity(0, curve), 0)
    for (let n = 1; n <= 127; n++) {
      const value = curveVelocity(n, curve)
      assert.ok(Number.isInteger(value) && value >= Math.max(1, last) && value <= 127)
      if (!curve) assert.equal(value, n)
      else assert.ok(curve > 0 ? value >= n : value <= n)
      last = value
    }
    assert.equal(last, 127)
  }
  assert.equal(curveVelocity(64, 100), 90)
  assert.equal(curveVelocity(64, -100), 32)
  assert.equal(apply({ curve: 100 }, { ...hit, velocity: 0 }), undefined)
})

test('inclusive pitch limits, gate scaling and signed offsets respect both loop edges', () => {
  assert.deepEqual(apply({lowNote: 60, highNote: 60}), hit)
  assert.equal(apply({lowNote: 61}), undefined)
  assert.equal(apply({highNote: 59}), undefined)
  const attack = apply({offsetMs: -100, gateScale: 200}, {...hit,start: 0.02, end: 0.07})
  assert.equal(attack.start, 0)
  near(attack.end, 0.1)
  const cut = apply({offsetMs: 100, gateScale: 200}, hit, 0.25)
  near(cut.start, 0.225)
  assert.equal(cut.end, 0.25)
  assert.equal(apply({offsetMs: 100}, {...hit,start: 0.95,end: 1}), undefined)
  const short = apply({offsetMs: -20, gateScale: 10})
  near(short.start, 0.105)
  near(short.end, 0.1175)
})

test('a timing shift preserves release-before-retrigger order on adjacent steps', () => {
  const s = new StepSequence()
  s.clock(137, 3)
  s.setStep(1,1,{velocity:64,gate:100})
  s.setStep(1,2,{velocity:64,gate:100})
  s.setEffects(1,{offsetMs:37})
  const [first,release,next] = wire(s)
  assert.equal(release.voice,first.voice)
  assert.equal(release.seconds,next.seconds)
  assert.equal(release.bytes[0],0x80)
  assert.equal(next.bytes[0],0x90)
})

test('invalid edits fail atomically, including patches sent while bypassed', () => {
  const sequence = new StepSequence()
  const before = sequence.describe()
  let events = 0
  sequence.addEventListener('change', () => events++)
  for (const patch of [
    {lowNote:-1}, {highNote:128}, {lowNote:55, highNote:54}, {curve:-101}, {curve:100.5},
    {offsetMs:Infinity}, {offsetMs:-101}, {gateScale:9}, {gateScale:201}, {gateScale:NaN},
    {bypass:1}, {bypass:true, curve:110}, {lowNote:undefined}, {channel:1}, {volume:9},
  ]) {
    assert.throws(() => sequence.setEffects(1, patch))
  }
  for (const track of [0, 16.5, 17]) {
    assert.throws(() => sequence.effects(track))
    assert.throws(() => sequence.setEffects(track, { curve: 5 }))
  }
  assert.throws(() => editMidiEffects(neutral, []))
  assert.throws(() => editMidiEffects(neutral, null))
  assert.throws(() => apply({}, {...hit,start:NaN}))
  assert.throws(() => apply({}, {...hit,end:hit.start}))
  assert.throws(() => apply({}, {...hit,velocity:128}))
  assert.throws(() => apply({}, hit, 0))
  assert.equal(events, 0)
  assert.deepEqual(sequence.describe(), before)
})

test('racks operate after track scale and transpose but before tracks share a channel', () => {
  const s = new StepSequence()
  s.clock(120, 4)
  s.setTrack(1, { channel: 16, transpose: 2, velocityScale: 50 })
  s.setStep(1,1,{note:58,velocity:127,gate:100})
  s.setStep(16,1,{note:60,velocity:64,gate:100})
  const canonical = setup(s)
  const authored = s.steps(1)
  s.setEffects(1,{ lowNote:60,highNote:60,curve:100,gateScale:200,offsetMs:25 })
  const [a,b,aOff,bOff] = wire(s)
  assert.deepEqual(a.bytes,[0x9f,60,64])
  assert.deepEqual(b.bytes,[0x9f,60,90])
  assert.equal(a.voice,aOff.voice)
  assert.equal(b.voice,bOff.voice)
  assert.notEqual(a.voice,b.voice)
  assert.deepEqual(aOff.bytes,[0x8f,60,0])
  assert.deepEqual(bOff.bytes,[0x8f,60,0])
  near(a.seconds,0)
  near(b.seconds,0.025)
  near(aOff.seconds,0.125)
  near(bOff.seconds,0.275)
  assert.deepEqual(s.steps(1),authored)
  assert.deepEqual(setup(s),canonical)
  s.setEffects(1,{lowNote:61,highNote:61})
  assert.deepEqual(wire(s),[a,aOff])
  s.setTrack(16,{mute:true})
  assert.deepEqual(wire(s),[])
})

test('each transformed attack has one release, even with retriggers, early offsets and truncated final hits', () => {
  const s = new StepSequence()
  s.clock(300, 24)
  for (let n = 1; n <= 16; n++) {
    s.setTrack(n,{channel:1})
    s.setEffects(n,{offsetMs:n%2 ? -100 : 100, gateScale:n%3 ? 200 : 10})
    for (let step=1; step<=24; step++) s.setStep(n,step,{velocity:1,gate:100})
  }
  const pending = new Map()
  let previous = 0, attacks = 0
  for (const {seconds,bytes,voice} of wire(s)) {
    assert.ok(seconds >= previous && seconds <= s.seconds)
    previous = seconds
    if (bytes[0] === 0x90) {
      assert.ok(!pending.has(voice))
      pending.set(voice,seconds)
      attacks++
    } else {
      assert.deepEqual(bytes,[0x80,60,0])
      assert.ok(pending.get(voice) < seconds)
      pending.delete(voice)
    }
  }
  assert.equal(pending.size,0)
  assert.equal(attacks,8 * (24 + 22))
})

test('replacing the score takes an independent copy of each rack and publishes it once', () => {
  const source = new StepSequence()
  const target = new StepSequence()
  const patch = {curve:40,offsetMs:-30}
  source.setEffects(16,patch)
  patch.curve = 20
  const read = source.effects(16)
  read.curve = -10
  assert.equal(source.effects(16).curve,40)
  const changes = []
  target.addEventListener('change', () => changes.push(target.effects(16)))
  target.replaceFrom(source)
  source.setEffects(16,{offsetMs:0})
  assert.deepEqual(changes,[{...neutral,curve:40,offsetMs:-30}])
  assert.deepEqual(target.effects(16),changes[0])
  assert.deepEqual(target.effects(1),neutral)
})
