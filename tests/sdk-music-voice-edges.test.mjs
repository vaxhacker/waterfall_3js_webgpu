import assert from 'node:assert/strict'
import { test } from 'node:test'
import { db, hit, modules, render, rms, tone, peakHz } from './music-dsp.mjs'

const { bank: { deviceBank, patchFor, deviceView, processDevice }, tape: { recording } } =
  await modules({ bank: 'devices/bank', tape: 'devices/tape' })
const score = (notes = [], bars = 2, length = 32) => ({
  notes, bars, length, channel: 1, controls: [], tempo: 120,
})
function play(id, values, s) {
  const d = deviceBank.get(id)
  return processDevice(d, patchFor(d, values), s)
}

test('Held inputs keep their pitch, latch, Auto state and subdivision across an internal bar', () => {
  const key = { ...hit(63, 4, 15.5), velocity: 92 }
  const s = score([key])
  for (const [id, patch] of [['ionbath', { trigger: 1 }], ['strataforge', { input: 1 }], ['strataforge', { input: 0 }]]) {
    assert.deepEqual(play(id, patch, s).notes, [key])
  }
  assert.ok(play('strataforge', { input: 0 }, score()).notes.length)
  const shard = play('shardpad', { trigger: 0 }, s).notes.find(n => n.at === 16)
  assert.deepEqual([shard.note, shard.velocity], [63, 92])
  const rush = { data: 4, latchDepth: 12, div5: 1 }
  const latch = s => play('rushcut', rush, s).notes.find(n => n.at === 16 && n.lane === 0).note
  assert.equal(latch(s), 48)
  assert.equal(latch(score([hit(63, 0.5, 15.5)])), 36)
  const rolls = play('rivetroll', { trigger: 4 }, s).notes
  assert.deepEqual(rolls.map(n => n.at), [15.5, 16, 16.5, 17, 17.375])
  assert.deepEqual(play('rivetroll', { trigger: 4 }, score([hit(63, 0.5, 15.5)])).notes.map(n => n.at), [15.5])
})

test('Orbit retriggers close the preceding voice across two-bar runs', () => {
  const s = { ...score([], 4, 64), first: true }
  for (const [id, values] of [
    ['orbitrain', { drops: 1, orbit: 0, rateSpan: 0, pull: 0, gate: 200 }],
    ['orbitloom', {
      objects: 1, cycle: 0, speed: 200, gear0: 5, allSpiral: 0, length: 300, grid: 4,
      unison: 1, phase0: 0, depth: 0,
    }],
  ]) {
    const run = repeats => play(id, { ...values, repeats }, s).notes
    const notes = run(1)
    assert.equal(notes.length, run(2).length)
    const i = notes.findIndex(n => n.at === 32)
    assert.ok(i > 0)
    assert.equal(notes[i - 1].at + notes[i - 1].length, 32)
  }
  const d = deviceBank.get('orbitloom')
  const key = lane => d.retriggerKey({ unison: 0 }, { note: 64, lane })
  assert.notEqual(key(0), key(1))
})

test('Sluice Beat alternates hats on its own rotor and Stone Jar keeps its anchor centered', () => {
  const s = score([], 2, 16)
  const audio = (id, p) => render(deviceBank.get(id), p, { ...play(id, p, s), scheduled: true })
  const hats = audio('sluicebeat', {
    hatGap: 3, reset: 0, chance: 100, shift: 0, weave: 0, collision: 0, spread: 100, hatTail: 8, drumLevel: 0,
  })
  const level = (side, at) => rms(side, at * 6000, at * 6000 + 1000)
  const right = at => level(hats.right, at) > level(hats.left, at)
  assert.deepEqual([0, 3, 6, 8, 11, 14].map(right), [true, false, true, true, false, true])
  const jar = audio('stonejar', {
    steps: 16, strikes: 1, anchors: 1, scatter: 5, space: 0, repeat: 0, compress: 0,
    decay: 10, release: 5, attack: 1, start: 0, rise: 0, turn: 0, end: 0,
  })
  for (const at of [0, 8]) {
    assert.ok(level(jar.left, at) > 0.001)
    assert.ok(Math.abs(level(jar.left, at) - level(jar.right, at)) < 1e-7)
  }
})

test('Numbered pad readers refuse substitution when a host omits or reorders a take', () => {
  const t = tone(220, 24000)
  const pad = id => ({ id, left: t, right: t, rate: 48000 })
  const blank = { id: 'pad-1', left: new Float32Array(t.length), right: new Float32Array(t.length), rate: 48000 }
  for (const [id, p] of [
    ['cirrusbay', { source: 1, echo: 0 }],
    ['chalkline', { source: 1 }],
    ['breakdeck', { bank: 1, selected: 1, zone: 0, strike: 60 }],
  ]) {
    const play = sources => rms(render(deviceBank.get(id), p, { scheduled: true, sources }).left)
    assert.ok(play([pad('pad-1')]) > 0, id)
    assert.equal(play([pad('pad-2'), blank]), 0, id)
    assert.equal(play([pad('pad-2')]), 0, id)
    assert.ok(play([pad('legacy')]) > 0, id)
  }
  // Rivet Roll falls back to its kit if pad 1 is absent.
  const rivet = sources =>
    render(deviceBank.get('rivetroll'), { grain: 2, blend: 100 }, { sources, scheduled: true }).left
  assert.ok(rms(rivet([pad('pad-1')])) > 0)
  assert.equal(rms(rivet([pad('pad-2'), blank])), 0)
  assert.deepEqual(rivet([pad('pad-2')]), rivet([]))
})

test('Overtone Mill spends a released bank before stealing a held key', () => {
  const notes = [hit(60, 10), ...Array.from({ length: 5 }, (_, i) => hit(67 + i, 1, 1)), hit(63, 1, 3)]
  const d = deviceBank.get('overtonemill')
  const sources = Array.from({ length: 16 }, (_, i) => recording(i + 1))
  const tail = list => render(d, { release: 1800, loop: 1, wet: 0 }, { notes: list, sources, length: 8 }).left.slice(27000)
  // Change only the velocity of the held key so allocation stays identical.
  const quiet = tail([{ ...notes[0], velocity: 1 }, ...notes.slice(1)])
  const loud = tail(notes)
  assert.ok(rms(loud.map((v, i) => v - quiet[i])) > 1e-4)
})

test('a long key of Cirrus Bay and Drift Bank outlasts any number of short ones', () => {
  const sources = Array.from({ length: 16 }, (_, i) => recording(i + 1))
  for (const [id, patch, voices] of [
    ['cirrusbay', { gate: 0, release: 20, echo: 0 }, 8],
    ['driftbank', { trigger: 1, envelope: 1, release: 20, mix: 0 }, 12],
  ]) {
    const d = deviceBank.get(id)
    // The sound of the first key alone, in the last beat. Only its velocity differs between the two
    // renders, so the others are the same in both and cancel.
    const first = (key, others) => {
      const [loud, quiet] = [100, 1].map(velocity =>
        render(d, patch, { notes: [{ ...key, velocity }, ...others], sources, length: 16 }).left)
      return rms(loud.map((v, i) => v - quiet[i]), 72000)
    }
    const held = hit(36, 15.9), alone = first(held, [])
    const short = Array.from({ length: 15 }, (_, i) => hit(72 + i % 4, .5, i + 1))
    assert.ok(alone > 1e-3, `${id} ${alone}`)
    assert.ok(Math.abs(db(first(held, short) / alone)) < 3, `${id} loses its held key, ${db(first(held, short) / alone)} dB`)
    // With more keys down than it has voices, the oldest still makes room.
    const keys = n => Array.from({ length: n }, (_, i) => hit(60 + i, 15 - i * .1, 1 + i * .1))
    assert.ok(first(held, keys(voices - 1)) > alone / 2, `${id} has ${voices} voices`)
    assert.ok(first(held, keys(voices)) < alone / 1e3, `${id} has no more than ${voices} voices`)
  }
})

test('Glassfin follows moving bends and One Wave responds to both note slide and channel CC74', () => {
  const key = hit()
  const glass = curves => render(deviceBank.get('glassfin'), {}, { notes: [{ ...key, curves }] }).left
  const staticPitch = glass({})
  assert.deepEqual(glass({ bend: [0, 0, 0] }), staticPitch)
  const moving = glass({ bend: [0, -2, 2, 0] })
  assert.ok(moving.every(Number.isFinite))
  assert.ok(rms(moving.map((v, i) => v - staticPitch[i])) > 0.001)
  const p = { route1Source: 11, route1Target: 1, route1Depth: 100, modAmount: 100 }
  const wave = (extra, controls = []) =>
    render(deviceBank.get('onewave'), p, { notes: [{ ...key, ...extra }], controls, scheduled: true }).left
  const control = wave({})
  assert.deepEqual(wave({ timbre: 64 }), control)
  assert.deepEqual(wave({ timbre: 64 }, [{ at: 0, cc: 74, value: 127 }]), control)
  assert.deepEqual(wave({ timbre: 127 }), wave({}, [{ at: 0, cc: 74, value: 127 }]))
  for (const changed of [wave({ curves: { timbre: [0, 64, 127] } }), wave({}, [{ at: 0, cc: 74, value: 127 }])]) {
    assert.ok(changed.every(Number.isFinite))
    assert.ok(rms(changed.map((v, i) => v - control[i])) > 0.001)
  }
})

function panel(id, bars = 2, time = 29.5, values = {}, steps = 16) {
  const d = deviceBank.get(id)
  const patch = patchFor(d, values)
  const state = deviceView(d, score([], bars, bars * steps), time, () => time, patch)
  const tag = (parts, ...values) => ({ parts, values })
  const callbacks = []
  const change = (next, expected) => {
    if (expected && Object.entries(expected).some(([k, v]) => patch[k] !== v)) return
    Object.assign(patch, patchFor(d, { ...patch, ...next }))
  }
  function visit(node) {
    if (Array.isArray(node)) node.forEach(visit)
    else if (node?.parts) node.values.forEach((v, i) => {
      if (typeof v === 'function') callbacks.push({
        kind: node.parts[i].match(/@(\w+)=$/)?.[1], act: v,
        label: node.values.filter(w => typeof w === 'string').join(' '),
      })
      else visit(v)
    })
  }
  visit(d.face({ ...state, html: tag, svg: tag, change, patch }))
  const currentTarget = {
    dataset: {}, setPointerCapture() {}, hasPointerCapture() { return true }, focus() {},
    getBoundingClientRect() { return { width: 320, height: 140, left: 0, top: 0, bottom: 140 } },
  }
  function send(type, label = '', detail = {}) {
    const actions = type === 'click' ? callbacks.toReversed() : callbacks
    const action = actions.find(x => x.kind === type && x.label.includes(label))
    assert.ok(action, id + ' ' + type + ' ' + label)
    action.act({
      currentTarget, preventDefault() {}, stopPropagation() {}, type, key: 'q', isPrimary: true,
      button: 0, clientX: 300, clientY: 70, pointerId: 1, ...detail,
    })
  }
  return { send, patch, labels: callbacks.map(x => x.label) }
}

test('Slipgate, Buffer Bend and Break Deck capture the whole loop and guard pad releases', () => {
  const { send, patch } = panel('slipgate')
  const initial = { ...patch }
  send('pointerdown')
  assert.equal(patch.cue, 31)
  send('pointermove', '', { clientX: 319 })
  assert.equal(patch.cue, 32)
  send('pointerup')
  assert.deepEqual(patch, initial)
  send('keydown', '', { key: 'ArrowLeft' })
  assert.equal(patch.cue, 32)
  const last = panel('slipgate', 16, 383.5, {}, 24)
  last.send('pointerdown', '', { clientX: 320 })
  assert.equal(last.patch.cue, 384)
  last.patch.cue = 92
  last.send('lostpointercapture')
  assert.equal(last.patch.cue, 92)
  const bend = panel('bufferbend')
  bend.send('click', 'Hold Stretch')
  assert.equal(bend.patch.from0, 29.5)
  const deck = panel('breakdeck')
  deck.send('keydown', 'Hold break at note')
  assert.equal(deck.patch.mark, 354)
})

test('Cellarium keeps widths and heights through Load, Next and Capture at the joined rim', () => {
  const row = 2 ** 31
  const blank = Object.fromEntries(Array.from({ length: 32 }, (_, i) => ['seed' + i, 0]))
  const values = {
    ...blank, seedSize: 32, seed0: row + row / 2 + 1, edge: 1, run: 0, strike: 0, copy: 0,
  }
  const press = (patch, label) => {
    const view = panel('cellarium', 1, 0, patch)
    view.send('click', label)
    return view.patch
  }
  for (const seedHeight of [5, 0, 32, 3]) {
    const loaded = press({ ...values, seedHeight }, 'Load')
    assert.equal(loaded.liveSize, 32)
    assert.equal(loaded.liveHeight, seedHeight)
    assert.equal(loaded.live0, values.seed0)
    const next = press(loaded, 'Next')
    const copy = press(next, 'Capture')
    assert.equal(copy.seedHeight, seedHeight)
    for (let y = 0; y < 32; y++) {
      assert.equal(copy['seed' + y], [0, 1, (seedHeight || 32) - 1].includes(y) ? row : 0)
    }
  }
})

test('Pulse Forge offers an uninterrupted seven-pulse divider across a long song', () => {
  const times = reset => play('pulseforge', { reset, div0: 7, kick: 5, division: 1, burst: 1 },
    score([], 16, 384)).notes.filter(h => h.lane === 0).map(h => h.at)
  assert.deepEqual(times(0).slice(0, 6), [0, 7, 14, 21, 24, 31])
  assert.deepEqual(times(1), Array.from({ length: 55 }, (_, i) => 7 * i))
})

test('The three slice decks open and close a final fractional scene gate at sample time', () => {
  for (const id of ['octaslice', 'vitreous', 'cracklebank']) {
    const d = deviceBank.get(id)
    const p = {
      trigger: 2, pad0: 1, octave: 2, gates0: 65535, blend: 0, punch: 0, smooth: 0,
      hold: 100, release: 0, attack: 0, level0: 100, pan0: 0, tone0: 0, pitch0: 1,
      ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => ['mute' + (i + 1), 1])),
    }
    const t = tone(440, 24000)
    const sources = [{ id: 'pad-1', left: t, right: t, rate: 48000 }]
    const sound = (notes, trigger = 2) => render(d, { ...p, trigger }, { notes, sources }).left
    const through = sound([hit(48, 4)])
    const late = sound([hit(48, 0.25, 3.5)])
    assert.ok(rms(late, 21000, 22500) > 0.001, id)
    assert.deepEqual(late.slice(21000, 22500), through.slice(21000, 22500))
    assert.equal(rms(late, 0, 21000), 0)
    assert.equal(rms(late, 22500), 0)
    const exact = sound([hit(48, 0.25, 1.25)], 4)
    assert.equal(rms(exact, 0, 7500), 0)
    assert.ok(rms(exact, 7500, 9000) > 0.001)
    assert.equal(rms(exact, 9000), 0)
  }
})

test('Etch Box reads one pulse from a chord and keeps its longest gate regardless of order', () => {
  const p = {
    clock: 1, gate: 0, kickBits: 255, kickSrc: 3, kickPop: 0, pitchSpan: 3, slide: 0,
    latch: 255, hatBits: 0, acidBits: 0, rimBits: 0, splitBits: 0,
  }
  const keys = [hit(65, 0.125), hit(60, 0.75)]
  const pulse = notes => play('etchbox', p, score(notes, 1, 16)).notes
  assert.deepEqual(pulse(keys), pulse(keys.toReversed()))
  assert.deepEqual(pulse(keys).map(h => h.length), [0.75])
})

test('Spectra Veil can ignore keys outside its split while preserving the old MIDI override', () => {
  const d = deviceBank.get('spectraveil')
  for (const play of [1, 2]) {
    const audio = (notes, override) => render(d, { play, low: 48, high: 72, override }, { notes }).left
    const stream = audio([], 0)
    assert.ok(rms(stream) > 0.001)
    assert.equal(rms(audio([hit(40)], 0)), 0)
    assert.deepEqual(audio([hit(40)], 1), stream)
    assert.deepEqual(audio([hit(40), hit(60)], 1), audio([hit(60)], 0))
  }
})

test('Strata Forge labels and sounds the physical pad even for a sample in a later bank', () => {
  const { send, patch } = panel('strataforge', 1, 0, { layer: 2, direct: 2 })
  send('click', 'Pad map')
  const { labels } = panel('strataforge', 1, 0, patch)
  assert.ok(labels.some(label => label.includes('Layer 2 Pad 4')))
  const t = tone(440, 12000)
  const sound = id => render(deviceBank.get('strataforge'), patch, {
    scheduled: true, sources: [{ id, left: t, right: t, rate: 48000 }],
  }).left
  assert.ok(rms(sound('pad-4')) > 0.001)
  assert.equal(rms(sound('pad-1')), 0)
})

test('Moss Grid distinguishes a stable colony from new cells across restart',()=>{
  const still={bed0:771,bed1:0,bed2:0,bed3:0,rule:0,density:100}
  const notes=p=>play('mossgrid',{...still,...p},score([],1,16)).notes
  assert.equal(notes({}).length,64)
  assert.equal(notes({strike:1}).length,0)
  assert.equal(notes({strike:1,offset:1,cycle:3}).length,0)
  const blink=notes({strike:1,bed0:7,cycle:2})
  assert.ok(blink.length && blink.length<notes({bed0:7,cycle:2}).length)
})

test('Chalkline can extract two attacks in the first eighth and leave unused keys at rest',()=>{
  const signal=new Float32Array(48000)
  signal.set(tone(300,650),120)
  signal.set(tone(600,650),2800)
  const sources=[{id:'pad-1',rate:48000,left:signal,right:signal}]
  const play=(slices,mark0)=>render(deviceBank.get('chalkline'),{
    source:1,slices,trigger:1,mark0,ink0:15,depth:0,pitchMode:0,
  },{sources}).left
  assert.equal(rms(play(0,9)),0)
  assert.ok(rms(play(1,9))>0.001)
  assert.equal(rms(play(1,10)),0)
})

test('Chalkline Fit gate follows duration while preserving independent pitch and stereo phase',()=>{
  const signal=tone(440,48000), sources=[{id:'pad-1',rate:48000,left:signal,right:signal.map(v=>-v)}]
  const play=(warp,shift)=>render(deviceBank.get('chalkline'),{
    source:1,trigger:1,mark0:8,ink0:15,depth:0,snap:0,tail:100,width:0,warp,pitchMode:1,shift,
  },{sources})
  assert.equal(rms(play(0,0).left,12000),0)
  for(const [shift,freq] of [[0,440],[12,880],[-12,220]]){
    const {left,right}=play(1,shift)
    assert.ok(rms(left,18000,22000)>.01)
    assert.ok(left.every((v,i)=>Number.isFinite(v)&&Math.abs(v+right[i])<1e-6))
    const pitch=peakHz(left,freq-24,freq+24,2800,21000)
    assert.ok(Math.abs(pitch-freq)<=3,'measured '+pitch+' Hz for '+freq)
  }
})

test('Cellarium kits round-trip through a song without signed zeros',()=>{
  const d=deviceBank.get('cellarium')
  for(const {name,patch} of d.presets){
    const before=patchFor(d,patch)
    assert.deepEqual(JSON.parse(JSON.stringify(before)),before,name)
  }
})
