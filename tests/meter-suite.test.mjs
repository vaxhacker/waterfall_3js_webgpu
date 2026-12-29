import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const bundle = await build({
  stdin: { contents: `
    export * from './src/audio/meter-kernel'
    export * from './src/audio/meter-session'
    export * from './src/sim/meter-tap'
  `, resolveDir: process.cwd() },
  format: 'esm', target: 'es2022', bundle: true, minify: true, write: false,
})
const { meterKernel, meterPlan, meterSource, MeterSession, previewWeight, observeMeter, voiced } =
  await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

const options = { peak:'truePeak', average:'rms', aes17:false, gate:10, psr:'TP 3s',
  hold:1.5, fallout:20, latch:false, dialogue:'Off', matrix:'L/R', weight:'Flat', integration:300 }
const close = (x, y, tol = .02) => assert.ok(Math.abs(x - y) < tol, `${x} vs ${y}`)
function source(rate = 48000, edits = {}) {
  const config = { ...options, ...edits }, session = new MeterSession()
  let active = true, speech = false, frames = 0
  const read = meterKernel(rate, meterPlan(rate, config), block => {
    frames += block.frames
    session.push(block, config, active, speech)
  })
  function tone(seconds, db, ratio = 1, hz = 1000, phase = 0) {
    const n = Math.round(rate * seconds)
    const a = Float32Array.from({ length:n }, (_, i) => 10 ** (db / 20) * Math.sin(i * 2 * Math.PI * hz / rate + phase))
    const b = a.map(x => ratio * x)
    for (let i = 0; i < n; i += 127) read(a.subarray(i, i + 127), b.subarray(i, i + 127))
  }
  return { session, tone, read, config, get frames() { return frames },
    pause(value) { active = !value }, mark(value) { speech = value } }
}

test('meter suite measures sine RMS, channels, K loudness and PSR at multiple rates across uneven quanta', () => {
  for (const rate of [22050, 44100, 48000, 96000]) {
    const { session:s, tone } = source(rate)
    tone(.35, -20)
    assert.equal(s.latest.integrated, -Infinity)
    tone(.05, -20)
    close(s.latest.integrated, -20, .12)
    assert.ok(Number.isNaN(s.current.overallShort))
    tone(2.6, -20)
    close(s.latest.short, -20, .12)
    close(s.latest.plr, 0, .12)
    close(s.latest.psr, 0, .12)
    close(s.current.correlation, 1)
    close(s.current.overallShort, -23.0103)
    close(s.current.overall, -23.0103)
    close(s.current.ears[0].crest, 3.01)
    close(s.current.ears[0].tp, -20)
    assert.equal(s.current.time, 3)
    assert.equal(s.latest.open, true)
  }
})
test('true peak reconstructs quarter-rate intersample peaks and rejects silent channels', () => {
  const { session:s, tone } = source()
  tone(1, 0, 0, 12000, Math.PI / 4)
  close(s.current.ears[0].sp, -3.01)
  close(s.current.ears[0].tp, 0)
  assert.equal(s.current.ears[1].peak, -Infinity)
  assert.equal(s.current.balance, -1)
  assert.ok(Number.isNaN(s.current.correlation))
  close(s.current.overall, -6.02)
})
test('channel transform, AES17, mono power and weighting do not contaminate programme loudness', () => {
  for (const [matrix, gain] of [['M/S',0],['M−3/S',-3.01],['M−6/S',-6.02],['Mono',0]]) {
    const { session:s, tone } = source(48000, { matrix, aes17:true })
    tone(1, -12)
    close(s.current.ears[0].rms, -12 + gain)
    close(s.latest.integrated, matrix === 'Mono' ? -15 : -12, .06)
    if (matrix !== 'Mono') assert.equal(s.current.ears[1].peak, -Infinity)
  }
  const { session:s, tone } = source(48000, { matrix:'M/S' })
  tone(1, -12, -1)
  assert.equal(s.current.ears[0].peak, -Infinity)
  close(s.current.ears[1].sp, -12)
  close(s.current.correlation, -1)
  const lu = []
  for (const weight of ['Flat','A','C','K']) {
    const { session:s, tone } = source(48000, { weight })
    tone(1, -18, 1, 100)
    lu.push(s.latest.integrated)
    if (weight === 'A') close(s.current.ears[0].rms, -40.15, .15)
    if (weight === 'C') close(s.current.ears[0].rms, -21.31, .15)
  }
  assert.equal(new Set(lu).size, 1)
})
test('the two gates reject silence and quiet beds while unweighted RMS includes them', () => {
  const { session:s, tone } = source()
  tone(1, -Infinity)
  assert.equal(s.latest.open, false)
  assert.equal(s.latest.integrated, -Infinity)
  tone(4, -20)
  tone(3, -52)
  close(s.latest.integrated, -20, .5)
  assert.ok(s.current.overall < -26)
  assert.equal(s.latest.open, false)
  assert.ok(s.latest.gate > -35)
})
test('Tech 3342 stepped levels give the expected range and distribution over the complete session', () => {
  const { session:s, tone } = source(32000)
  tone(20, -20)
  tone(20, -30)
  close(s.latest.range, 10, 1)
  assert.equal(s.distribution().reduce((a, b) => a + b), 371)
  assert.equal(s.loud.length, 800)
})
test('range follows the surviving short-term blocks when a louder passage raises the gate', () => {
  const { session:s, tone } = source()
  const count = () => s.distribution().reduce((sum, n) => sum + n)
  tone(3, -60)
  assert.equal(count(), 1)
  assert.ok(Number.isNaN(s.latest.range))
  tone(.1, -45)
  assert.equal(count(), 2)
  assert.ok(s.latest.range > 2)
  tone(.1, 0)
  assert.equal(count(), 1)
  assert.ok(Number.isNaN(s.latest.range))
  tone(.1, 0)
  assert.equal(count(), 2)
  close(s.latest.range, 3.01, .05)
})

test('clearing peak holds while paused refreshes both ears without changing the measured signal or frozen frames', () => {
  const { session:s, tone } = source(48000, { latch:true })
  s.clearPeaks()
  assert.equal(s.current, undefined)
  tone(.5, 0, .5)
  tone(.2, -40, .5)
  const frame = s.current, loud = s.latest, length = s.history.length
  const before = structuredClone(frame)
  s.clearPeaks()
  assert.deepEqual(frame, before)
  assert.equal(s.current.time, frame.time)
  assert.equal(s.history.length, length)
  assert.equal(s.latest, loud)
  for (const [i, ear] of s.current.ears.entries()) {
    assert.ok(frame.ears[i].held > ear.peak + 30)
    assert.deepEqual(ear, { ...frame.ears[i], held:-Infinity, bar:ear.peak, maxPeak:-Infinity, maxMean:-Infinity })
  }
  tone(.05, -40, .5)
  for (const ear of s.current.ears) {
    close(ear.held, ear.peak)
    close(ear.maxPeak, ear.peak)
    close(ear.maxMean, ear.mean)
  }
})

test('RMS, VU, PPM ballistics, peak latch, independent timers and manual dialogue', () => {
  const { session:s, tone, pause, mark, config, read } = source(48000, { average:'vu', dialogue:'Mark', latch:true })
  mark(true)
  tone(1, -18)
  close(s.current.ears[0].mean, -18, .03)
  close(s.latest.dialogue, -18, .05)
  mark(false)
  pause(true)
  tone(2, -50)
  close(s.current.ears[0].held, -18, .03)
  assert.equal(s.latest.time, 1)
  assert.equal(s.current.time, 3)
  assert.ok(s.current.ears[0].span > 30)
  s.clearPeaks()
  pause(false)
  tone(.1, -50)
  assert.ok(s.current.ears[0].held < -49)
  s.clearLevels()
  assert.equal(s.current, undefined)
  assert.equal(s.latest.time, 1.1)
  s.clearLoudness()
  assert.equal(s.latest, undefined)
  const pulse = new Float32Array(2400)
  pulse[1] = 1
  config.peak = 'ppm1'
  read(pulse, pulse)
  const fast = s.current.ears[0].peak
  const slow = source(48000, { peak:'ppm2' })
  slow.read(pulse, pulse)
  assert.ok(fast < -20 && fast > slow.session.current.ears[0].peak)
  assert.equal(voiced(new Float32Array(400)), false)
  assert.equal(voiced(Float32Array.from({ length:400 }, (_, i) => .1 * Math.sin(i * Math.PI / 20))), true)
})
test('history caps at 120 seconds while the counters and integrated readings continue', () => {
  const s = new MeterSession()
  const ear = { min:0, max:0, power:0, sample:0, truePeak:0, ppm1:0, ppm2:0, rms:0, vu:0 }
  const frame = { frames:2400, powerK:0, rawPeak:0, rawTrue:0, ll:0, rr:0, lr:0,
    ears:[ear, ear], scope:new Float32Array(2), voice:new Float32Array(400) }
  for (let i = 0; i < 2410; i++) s.push(frame, options)
  for (const h of [s.history, s.loud]) {
    assert.equal(h.length, 2400)
    assert.equal(h[0].time, .55)
    assert.equal(h.at(-1).time, 120.5)
  }
})
test('minified input-only worklet posts complete blocks and shuts down cleanly', () => {
  let Processor
  const messages = []
  runInNewContext(meterSource(), {
    sampleRate:48000, registerProcessor(name, ctor) { assert.equal(name, 'waterfall-meter'); Processor = ctor },
    AudioWorkletProcessor:class { port = { postMessage(value) { messages.push(structuredClone(value)) } } },
  })
  const unit = new Processor({ processorOptions:meterPlan(48000, options) })
  const a = new Float32Array(128).fill(.4)
  for (let i = 0; i < 38; i++) unit.process([[a]])
  assert.equal(messages.length, 2)
  assert.equal(messages[0].frames, 2400)
  close(messages[0].ears[1].sample, .4)
  unit.port.onmessage()
  assert.equal(unit.process([[a]]), false)
  assert.ok(a.every(x => x === Math.fround(.4)))
})
test('closing while a module loads leaves the graph alone and the speaker preview restores only its own route', async () => {
  const links = new Set(), destination = {}, capture = {}
  function node() {
    const connections = new Set()
    return { gain:{}, connect(target) { connections.add(target); return target }, disconnect() { connections.clear() } }
  }
  const ctx = { audioWorklet:{ addModule:async () => {} }, createGain:node, createIIRFilter:node, destination, sampleRate:48000 }
  const output = { context:ctx, connect(n) { links.add(n) }, disconnect(n) { assert.ok(links.delete(n)) } }
  output.connect(destination)
  output.connect(capture)
  observeMeter(output, options, assert.fail, assert.fail)()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(links.size, 2)
  const stop = previewWeight(output, 'C')
  assert.ok(links.has(capture) && !links.has(destination))
  stop()
  stop()
  assert.deepEqual(links, new Set([capture, destination]))
})

test('absolute timing at 22.05 kHz, non-finite input, silence after energy and balance', () => {
  const track = source(22050)
  track.tone(1,-12,.5)
  assert.equal(track.frames,22050)
  close(track.session.current.delta,-6.0206)
  close(track.session.current.balance,-.6)
  track.tone(1,-Infinity)
  assert.equal(track.session.current.ears[0].rms,-Infinity)
  assert.equal(track.session.current.ears[0].held > -13,true)
  track.read(new Float32Array(22050).fill(NaN),new Float32Array(22050).fill(Infinity))
  assert.equal(track.session.current.ears[0].peak,-Infinity)
  assert.equal(track.session.current.ears[0].held < -30,true)
  track.tone(1,-12)
  close(track.session.current.ears[0].rms,-15.0103)
})

test('all four PSR methods distinguish a three-second window from slow peak decay', () => {
  const sessions = ['TP 3s','SP 3s','TP decay','SP decay'].map(psr => source(32000,{ psr }))
  for (const s of sessions) {
    // Fade both edges. A hard amplitude step has its own intersample
    // overshoot and would dominate the slow detector for several seconds.
    const signal = Float32Array.from({ length:144000 }, (_, i) => {
      const db = -32 + 26 * Math.min(1,i/500,Math.max(0,(16000-i)/500))
      return Math.sin(Math.PI/4+i*Math.PI/2) * 10 ** (db/20)
    })
    s.read(signal,signal)
  }
  const [tp,sp,td,sd] = sessions.map(s => s.session.latest.psr)
  assert.ok(td > tp+20 && sd > sp+20)
  close(tp-sp,3.01,.12)
  close(td-sd,3.01,.12)
})

async function meterSettings() {
  const bundle = await build({ entryPoints:['src/ui/meter-settings.ts'], bundle:true, format:'esm', write:false })
  return import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
}

test('clamp imported workspaces, validate colors, disallow invented panels and preserve panel order', async () => {
  const { cleanSettings, factory, delivery, MeterLibrary } = await meterSettings()
  const config = cleanSettings({ visible:['History','Fake','Levels','History'], glass:'red; background:url(x)',
    ink:'#abcdef', seconds:121, integration:-999, matrix:'Fake', target:-24, limit:-2, gate:5, m:'no', hidden:true })
  assert.equal(config.glass,factory.glass)
  assert.equal(config.ink,'#abcdef')
  assert.deepEqual(config.visible,['History','Levels'])
  assert.equal(config.seconds,120)
  assert.equal(config.integration,50)
  assert.equal(config.matrix,'L/R')
  assert.equal(config.m,true)
  assert.equal(config.gate,10)
  assert.equal(delivery(config),'ATSC A/85')
  config.limit = -1
  assert.equal(delivery(config),'Custom')
  const lib = new MeterLibrary()
  lib.favorites.add('Stereo check')
  assert.equal(lib.list()[0],'Stereo check')
  assert.equal(lib.persist(),false)
})

function meterStorage(t) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  })
  const disk = { raw:null, unreadable:false, full:false }
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value:{
    getItem() {
      if (disk.unreadable) throw Error('busy')
      return disk.raw
    },
    setItem(_, value) {
      if (disk.full) throw Error('quota')
      disk.raw = value
    },
  } })
  return disk
}

test('meter workspaces merge independent edits across tabs and retry quota failures', async t => {
  const { factory, MeterLibrary } = await meterSettings()
  const disk = meterStorage(t)
  const first = new MeterLibrary(), other = new MeterLibrary()
  first.saved.set('Room', factory)
  first.start = 'Room'
  assert.ok(first.persist())
  other.favorites.add('Compact')
  assert.ok(other.persist())
  const both = new MeterLibrary()
  assert.equal(both.start, 'Room')
  assert.ok(both.saved.has('Room'))
  assert.ok(both.favorites.has('Compact'))
  first.saved.set('Mono', { ...factory, matrix:'Mono' })
  disk.full = true
  assert.equal(first.persist(), false)
  disk.full = false
  both.saved.set('Stereo', factory)
  assert.ok(both.persist())
  assert.ok(first.persist())
  assert.deepEqual(new Set(new MeterLibrary().saved.keys()), new Set(['Room','Stereo','Mono']))
  assert.ok(first.favorites.has('Compact'))

  other.saved.set('Mono', factory)
  const shared = disk.raw
  assert.equal(other.persist(), false)
  assert.ok(other.conflict)
  assert.equal(other.get('Mono'), factory)
  assert.equal(disk.raw, shared)
})

test('failed and malformed initial reads leave the original meter workspaces intact', async t => {
  const { factory, MeterLibrary } = await meterSettings()
  const disk = meterStorage(t)
  const shared = JSON.stringify({ saved:{ Backup:factory } })
  disk.raw = shared
  disk.unreadable = true
  const failed = new MeterLibrary()
  disk.unreadable = false
  failed.favorites.add('Studio')
  assert.equal(failed.persist(), false)
  assert.equal(disk.raw, shared)
  disk.raw = '{'
  const broken = new MeterLibrary()
  broken.saved.set('Recover', factory)
  assert.equal(broken.persist(), false)
  assert.equal(disk.raw, '{')
})

test('meter workspace deletion and default changes respect newer choices', async t => {
  const { factory, MeterLibrary } = await meterSettings()
  meterStorage(t)
  const a = new MeterLibrary()
  a.saved.set('Room', factory)
  assert.ok(a.persist())
  const b = new MeterLibrary(), stale = new MeterLibrary()
  a.start = 'Room'
  assert.ok(a.persist())
  stale.start = 'Compact'
  assert.equal(stale.persist(), false)
  b.saved.delete('Room')
  assert.equal(b.persist(), false)
  assert.equal(new MeterLibrary().start, 'Room')
  const c = new MeterLibrary()
  a.saved.delete('Room')
  a.start = 'Studio'
  assert.ok(a.persist())
  c.favorites.add('Room')
  assert.equal(c.persist(), false)
  assert.equal(new MeterLibrary().get('Room'), undefined)
})
