/** Gate: its place on every strip, what it adds to saved scenes, and what it does to a sound. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'gate-design', 'gate-processor', 'insert-design', 'effect-chains', 'rack-edit', 'settings', 'config',
      'modulation', 'camera', 'dynamics', 'share',
    ].map(name => `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n') + "\nexport { gateKernel } from './packages/waterfall-core/src/audio/gate-kernel'",
  },
  bundle: true, minify: true, format: 'esm', platform: 'node', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { defaults } = m.gate

test('Gate is an effect of its own on every strip, both returns and Master', () => {
  const scene = m.preset(0), seen = new Set()
  for (const id of [...m.channelIds, 'Master']) {
    assert.ok(m.availableEffects(id).includes('Gate'), id)
    assert.ok(!m.rackOrder(scene, id).includes('Gate'), id)
    for (const field of m.gateFields) {
      const key = m.deviceKeys(id)[field]
      assert.ok(!seen.has(key), key)
      seen.add(key)
      assert.equal(scene[key], defaults[field])
      assert.ok(m.assignable(key) && m.insertAdvice[key] && m.controls[key], key)
      assert.deepEqual(m.insertOwners.get(key), { id, device: 'Gate', key: field })
    }
  }
})

test('an unused gate leaves no trace, and a used one comes back from a file and a link', async () => {
  const camera = new m.CameraRig(), sim = new m.Simulation()
  assert.ok(!/audioFx\w+Gate[A-Z]/.test(m.sceneJSON(m.preset(0), camera, sim, 0)))
  const s = { ...m.preset(0), effectChains: { Bells: [], TapeB: ['Reverb'], Master: [] } }
  Object.assign(s, m.localPatch('Bells', { ...m.gatePresets['Tight drums'], audioGateFloor: 0, audioGateBypass: 1 }))
  for (const id of ['Bells', 'TapeB', 'Master']) {
    Object.assign(s, m.editRack(s, id, { add: 'Gate' }))
    assert.equal(m.effectOrder(s, id).at(-1), 'Gate', id)
  }
  assert.equal(s.audioFxBellsGateFloor, -80, 'an added gate can close')
  assert.equal(s.audioFxBellsGateBypass, 0)
  assert.equal(s.audioFxBellsGateThreshold, -30, 'and keeps its other dials')
  const saved = m.sceneJSON(s, camera, sim, 0)
  const url = await m.shareURL(saved, 'https://example.org/')
  for (const copy of [m.restoreScene(saved, camera, sim), m.restoreScene(await m.readShare(new URL(url).hash), camera, sim)]) {
    assert.deepEqual(copy.settings.effectChains, s.effectChains)
    for (const field of m.gateFields) assert.equal(copy.settings[m.deviceKeys('Bells')[field]], s[m.deviceKeys('Bells')[field]], field)
  }
})

test('the starting sounds are complete, in range and leave power alone', () => {
  for (const [name, preset] of Object.entries(m.gatePresets)) {
    assert.deepEqual(Object.keys(preset).sort(), m.gateFields.filter(key => key !== 'audioGateBypass').sort(), name)
    for (const [field, value] of Object.entries(preset)) {
      const [, min, max] = m.gate.controls[field]
      assert.ok(value >= min && value <= max, `${name} ${field}`)
    }
  }
})

const make = (dials, rate = 48000) => m.gateKernel(rate, { ...defaults, loudness: 1, ...dials })
/** Plays both ears and gives back both. */
function play(dsp, left, right = left, rate = 48000) {
  const L = new Float32Array(left.length), R = new Float32Array(left.length)
  for (let i = 0; i + 128 <= left.length; i += 128) {
    dsp.process(i / rate, left.subarray(i, i + 128), right.subarray(i, i + 128), L.subarray(i, i + 128), R.subarray(i, i + 128))
  }
  return [L, R]
}
/** A tone whose level at each time in seconds comes from `level`. */
const tone = (hz, seconds, level, rate = 48000) => Float32Array.from({ length: Math.floor(seconds * rate / 128) * 128 },
  (_, i) => level(i / rate) * Math.sin(2 * Math.PI * hz * i / rate))
const loudest = (x, from = 0, to = 1e9, rate = 48000) => x.subarray(from * rate, to * rate).reduce((most, v) => Math.max(most, Math.abs(v)), 0)
const amount = db => 10 ** (db / 20)

test('a loud sound passes untouched, a quiet one is silent', () => {
  for (const rate of [44100, 48000, 96000]) {
    const loud = tone(200, 1, () => .3, rate), quiet = tone(200, 1, () => amount(-50), rate)
    const [passed] = play(make({}, rate), loud, loud, rate), [held] = play(make({}, rate), quiet, quiet, rate)
    const late = Math.floor(.1 * rate)
    let off = 0
    for (let i = late; i < loud.length; i++) off = Math.max(off, Math.abs(passed[i] - loud[i]))
    assert.ok(off < 1e-6, `${rate}: ${off}`)
    assert.equal(loudest(held), 0, 'nothing leaks, also not at the start')
  }
})

test('a connected silent gate and a disconnected one wake on the same right-channel frame', () => {
  for (const audioGateLowCut of [0, 120]) {
    const run = connected => {
      const gate = make({ audioGateLowCut, audioGateFloor: -80 })
      const silent = new Float32Array(128), input = connected ? silent : undefined
      const l = new Float32Array(128), r = new Float32Array(128)
      for (let i = 0; i < 16; i++) {
        gate.process(i * 128 / 48000, input, input, l.fill(1), r.fill(1))
        assert.deepEqual(l, silent)
        assert.deepEqual(r, silent)
      }
      const hit = silent.slice()
      hit[97] = .8
      gate.process(2048 / 48000, silent, hit, l.fill(1), r.fill(1))
      assert.deepEqual(l, silent)
      assert.equal(r.findIndex(x => x !== 0), 97)
      assert.equal(gate.meter[2], 1)
      return [r, gate.meter]
    }
    assert.deepEqual(run(true), run(false))
  }
})

test('it opens, holds and closes in the times on its dials', () => {
  const x = tone(1000, 2, t => t < .5 ? .3 : amount(-60)), dials = { audioGateHold: 200, audioGateRelease: 100 }
  const [y] = play(make(dials), x), part = (a, b) => loudest(y, a, b) / amount(-60)
  assert.ok(part(.58, .68) > .99, 'held open')
  assert.ok(part(.95, 1.05) < .06, 'closed after hold and release')
  assert.ok(part(1.5, 2) < 1e-4, 'and stays closed')
  const later = tone(1000, 1, t => t < .5 ? 0 : .3)
  const rise = attack => loudest(play(make({ audioGateAttack: attack }), later)[0], .5, .51) / .3
  assert.ok(rise(.1) > .99 && rise(100) < .4, 'attack')
})

test('the floor leaves as much as it says', () => {
  const x = tone(500, 1, () => .003)
  for (const floor of [-6, -12, -40]) {
    const left = 20 * Math.log10(loudest(play(make({ audioGateFloor: floor }), x)[0], .5) / .003)
    assert.ok(Math.abs(left - floor) < .1, `${floor}: ${left}`)
  }
})

test('a low note and a sound close to the line do not make it flutter', () => {
  const line = amount(-30)
  for (const [name, x] of [
    ['25 Hz', tone(25, 2, () => line * 1.2)],
    ['wavering by 3 dB', tone(300, 2, t => line * (1.02 - .28 * (.5 + .5 * Math.sin(2 * Math.PI * 3 * t))))],
  ]) {
    const dsp = make({ audioGateThreshold: -30, audioGateHold: 10, audioGateRelease: 5 }), [y] = play(dsp, x)
    for (let i = 24000; i < x.length; i++) assert.ok(Math.abs(y[i] - x[i]) < 1e-5, `${name} at ${i}`)
  }
})

test('one loud ear opens both, and lows can be left out of the decision', () => {
  const loud = tone(400, 1, () => .3), soft = tone(700, 1, () => .002)
  const [, right] = play(make({}), loud, soft)
  assert.ok(Math.abs(loudest(right, .5) - .002) < 1e-5)
  const kick = tone(50, 1, () => .1), dials = { audioGateThreshold: -30 }
  assert.ok(loudest(play(make(dials), kick)[0], .5) > .099)
  assert.equal(loudest(play(make({ ...dials, audioGateLowCut: 300 }), kick)[0], .5), 0)
  const high = tone(2000, 1, () => .1), [kept] = play(make({ ...dials, audioGateLowCut: 300 }), high)
  assert.ok(Math.abs(loudest(kept, .5) - .1) < 1e-4, 'the sound itself is not filtered')
})

test('a deep tone below the cut is left out, a middle one is not', () => {
  const opens = (hz, cut) => {
    const dsp = make({ audioGateThreshold: -30, audioGateLowCut: cut })
    play(dsp, tone(hz, 1, t => t < .1 ? 0 : amount(-15)))
    return dsp.meter[2] > 0
  }
  for (const [hz, cut, open] of [[20, 40, false], [50, 200, false], [60, 40, true], [400, 200, true]])
    assert.equal(opens(hz, cut), open, `${hz} Hz with a cut at ${cut}`)
})

test('Gate forgets bass in either ear while Ignore below is off and keeps its hold', () => {
  const settings = { ...defaults, loudness: 1, audioGateThreshold: -24, audioGateLowCut: 200,
    audioGateFloor: -80, audioGateHold: 60, audioGateRelease: 30 }
  const bass = Float32Array.from({ length: 5760 }, (_, i) => .5 * Math.cos(2 * Math.PI * 50 * i / 48000))
  bass[bass.length - 1] = 1 // A final click starts Hold just before the edit.
  const quiet = tone(1000, 2, () => .001)
  for (const ear of [0, 1]) {
    const input = [new Float32Array(bass.length), new Float32Array(bass.length)]
    input[ear] = bass
    const gate = make(settings)
    play(gate, ...input)
    gate.update({ ...settings, audioGateLowCut: 0 })
    const [held] = play(gate, quiet)
    assert.ok(loudest(held, .005, .05) > .00099, 'hold survives bypass')
    assert.equal(loudest(held, 1), 0)
    gate.update(settings)
    for (const output of play(gate, quiet.subarray(0, 128))) assert.equal(loudest(output), 0)
    assert.equal(gate.meter[2], -1, 'the old note cannot reopen the gate')
  }
})

test('behind a lower volume the line moves along, and the picture stays', () => {
  const hit = tone(200, 2, t => amount(-16) * Math.exp(-(t % .5) * 9)), dials = { audioGateThreshold: -34 }
  const full = make(dials), [a] = play(full, hit)
  for (const volume of [.27, .05]) {
    const low = make({ ...dials, loudness: volume }), [b] = play(low, hit.map(v => v * volume))
    for (let i = 0; i < a.length; i += 7) assert.ok(Math.abs(b[i] / volume - a[i]) < 1e-4, `${volume} at ${i}`)
    assert.ok(Math.abs(low.meter[0] - full.meter[0]) < .1)
  }
})

test('the picture never shows sound above the line as held back', () => {
  for (const [name, preset] of Object.entries(m.gatePresets)) {
    const dsp = make({ ...preset, audioGateLowCut: 0 }), x = tone(150, 2, t => amount(-8) * Math.exp(-(t % .7) * 12))
    const out = new Float32Array(128), other = new Float32Array(128)
    let shown = 0
    for (let i = 0; i + 128 <= x.length; i += 128) {
      dsp.process(0, x.subarray(i, i + 128), undefined, out, other)
      if (dsp.meter[0] > preset.audioGateThreshold + .1) {
        shown++
        assert.equal(dsp.meter[2], 1, `${name} at ${(i / 48000).toFixed(3)} s`)
      }
    }
    assert.ok(shown > 20, name)
  }
})

test('the shipped Gate worklet hears both channels just like the standalone kernel', () => {
  const frame = { ...defaults, loudness: 1, audioGateThreshold: -24, audioGateFloor: -80, audioGateLowCut: 0 }
  for (const sampleRate of [44100, 48000, 96000]) {
    let Processor
    runInNewContext(m.gateSource(), {
      sampleRate, currentTime: 0,
      AudioWorkletProcessor: class { port = { postMessage: data => { this.reading = Array.from(data) } } },
      registerProcessor(name, factory) {
        assert.equal(name, m.gateProcessor)
        Processor = factory
      },
    })
    for (const size of [64, 128, 256]) {
      const dsp = m.gateKernel(sampleRate, frame)
      const node = new Processor({ processorOptions: frame })
      const quiet = new Processor({ processorOptions: frame })
      const send = data => node.port.onmessage({ data })
      for (const [i, length] of [size, size, 23].entries()) {
        const left = new Float32Array(length).fill(10 ** (-50 / 20))
        const right = new Float32Array(length).fill(-.001)
        const pair = () => [new Float32Array(length), new Float32Array(length)]
        const actual = pair(), expected = pair(), silent = pair()
        if (i === 1) {
          const changed = { ...frame, audioGateHold: 15 }
          dsp.update(changed)
          send(changed)
        }
        // In a 64-frame first block the strike is still in the future.
        const hit = 95 - i * size
        if (hit >= 0 && hit < length) right[hit] = 10 ** (-12 / 20)
        dsp.process(0, left, right, ...expected)
        assert.ok(node.process([[left, right]], [actual]))
        assert.deepEqual(actual, expected)
        if (!i) assert.equal(actual[0][0], size === 64 ? 0 : left[0])
        send('read')
        assert.deepEqual(node.reading, Array.from(dsp.meter))
        quiet.process([[left]], [silent])
        assert.ok(silent.every(ear => ear.every(sample => sample === 0)))
      }
      send('close')
      assert.equal(node.process([], []), false)
    }
  }
})

test('a gate that starts inside a loud sound is open at once', () => {
  for (let i = 0; i < 60; i++) {
    const x = tone(220, .1, () => .2).map((_, n) => .2 * Math.sin(2 * Math.PI * (220 * n / 48000 + i / 60)))
    const [y] = play(make({ audioGateThreshold: -30, audioGateAttack: 100 }), x)
    assert.deepEqual(y.subarray(0, 960), x.subarray(0, 960), `phase ${i}`)
  }
})

test('while a tone plays, no dial jumps faster than Attack allows', () => {
  for (const attack of [.5, 1, 5]) {
    const x = tone(100, 3, () => .2), dsp = make({}), y = new Float32Array(x.length)
    const moves = [
      { audioGateThreshold: 0 }, { audioGateFloor: -12 }, { audioGateFloor: -80 }, { audioGateThreshold: -80 },
      { audioGateLowCut: 600 }, { audioGateRelease: 2000 }, { audioGateThreshold: -2 },
    ]
    let now = { ...defaults, audioGateAttack: attack, audioGateRelease: 60 }
    for (let i = 0; i + 128 <= x.length; i += 128) {
      if (i % 12800 === 0) {
        now = { ...now, ...moves[i / 12800 % moves.length] }
        dsp.update(now)
      }
      dsp.process(0, x.subarray(i, i + 128), undefined, y.subarray(i, i + 128), new Float32Array(128))
    }
    const own = .2 * 2 * Math.PI * 100 / 48000
    for (let i = 1; i < y.length; i++) assert.ok(Math.abs(y[i] - y[i - 1]) < own + .2 * 3 / (attack / 1000 * 48000) + 1e-4, `${attack} ms at ${i}`)
  }
})

test('silence, a missing input and broken samples leave it in order', () => {
  const dsp = make({}), out = new Float32Array(128), other = new Float32Array(128)
  dsp.process(0, undefined, undefined, out, other)
  assert.equal(loudest(out), 0)
  dsp.process(0, new Float32Array(128).fill(NaN), undefined, out, other)
  assert.ok(out.every(Number.isFinite))
  const x = tone(200, 1, () => .3), [y] = play(dsp, x)
  assert.ok(Math.abs(loudest(y, .5) - .3) < 1e-4, 'it opens again')
  assert.ok([...dsp.meter].every(Number.isFinite))
})

const steady = (dsp, db, opposite = false, rate = 48000) => {
  const x = new Float32Array(Math.ceil(rate / 128) * 128).fill(amount(db))
  const [l, r] = play(dsp, x, opposite ? x.map(v => -v) : x, rate)
  assert.equal(l.at(-1), opposite ? -r.at(-1) : r.at(-1))
  return 20 * Math.log10(l.at(-1) / x.at(-1))
}
const expanded = { audioGateThreshold: -24, audioGateExpand: 1, audioGateRatio: 2, audioGateKnee: 0, audioGateGap: 0 }

test('downward expansion follows the ratio, knee, floor and parallel mix', () => {
  for (const rate of [44100, 48000, 96000]) {
    for (const [dials, db, want] of [
      [{}, -12, 0], [{}, -30, -6], [{ audioGateRatio: 3 }, -36, -24],
      [{ audioGateRatio: 1 }, -70, 0], [{ audioGateFloor: -9 }, -50, -9],
      [{ audioGateKnee: 8 }, -28, -1], [{ audioGateKnee: 8 }, -32, -4],
      [{ audioGateMix: 50 }, -44, 20 * Math.log10(.55)], [{ audioGateMix: 0 }, -60, 0],
    ]) {
      const actual = steady(make({...expanded, ...dials}, rate), db, false, rate)
      assert.ok(Math.abs(actual - want) < 1e-4, JSON.stringify({ dials, rate, actual, want }))
    }
  }
})

test('the gap changes the closing threshold without moving the attack', () => {
  for (const gap of [0, 4, 12]) {
    const dsp = make({audioGateThreshold:-24, audioGateGap:gap, audioGateHold:10, audioGateRelease:10})
    assert.equal(steady(dsp,-26), -Infinity)
    assert.equal(steady(dsp,-20), 0)
    assert.equal(steady(dsp,-26), gap ? 0 : -Infinity)
    assert.equal(steady(dsp,-31), gap === 12 ? 0 : -Infinity)
    assert.equal(steady(dsp,-40), -Infinity)
  }
})

test('mid and side select the detector only, preserving the original stereo channels', () => {
  for (const focus of [-100, 0, 100]) {
    const dsp = () => make({ audioGateFocus: focus })
    assert.equal(steady(dsp(), -16, false), focus === 100 ? -Infinity : 0)
    assert.equal(steady(dsp(), -16, true), focus === -100 ? -Infinity : 0)
  }
})

test('detector high cut rejects a high key, but keeps the treble above a low key', () => {
  const dsp = () => make({ audioGateHighCut: 1200, audioGateThreshold:-32, audioGateRelease:10 })
  const top = tone(12000,1,()=>.25)
  const bass = tone(180,1,()=>.25)
  const [shut] = play(dsp(),top)
  assert.equal(loudest(shut,.5), 0)
  const [left,right] = play(dsp(),bass,top)
  assert.deepEqual(left.subarray(24000), bass.subarray(24000))
  assert.deepEqual(right.subarray(24000), top.subarray(24000))
})

test('old frames without detector settings match the original program exactly', () => {
  const before = { audioGateThreshold:-42, audioGateFloor:-80, audioGateAttack:1,
    audioGateHold:60, audioGateRelease:180, audioGateLowCut:0, loudness:1 }
  const x = tone(300, 2, t => t > .4 && t < 1 ? .2 : .001)
  assert.deepEqual(play(m.gateKernel(48000,before),x),play(make({}),x))
})

test('expanded gate settings survive a strip save, a shared link and reload', async () => {
  const camera = new m.CameraRig(), sim = new m.Simulation()
  const patch = m.localPatch('Bells', {...expanded, audioGateHighCut:4100, audioGateFocus:63, audioGateMix:70})
  const scene = { ...m.preset(0), ...patch, effectChains:{Bells:['Gate']} }
  const url = await m.shareURL(m.sceneJSON(scene,camera,sim,0),'https://example.org/')
  const copy = m.restoreScene(await m.readShare(new URL(url).hash),camera,sim)
  for(const [key,value] of Object.entries(patch)) assert.equal(copy.settings[key],value,key)
})
