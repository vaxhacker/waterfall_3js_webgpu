import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['color-catalog', 'color-kernel', 'flight-design', 'flight-processor',
      'settings', 'config', 'share', 'camera', 'dynamics', 'insert-design'].map(name =>
      `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n'),
  },
  bundle: true, minify: true, platform: 'node', format: 'esm', write: false,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const normal = { ...m.color.defaults, audioTempo: 120 }
const open = {
  ...normal, audioFlightBank: 1, audioFlightMix: 100, audioFlightLow: 0, audioFlightHigh: 20000,
  audioFlightFollow: 0, audioFlightSweep: 0, audioFlightDepth: 0, audioFlightPan: 0, audioFlightDrive: 0,
  audioFlightFlange: 0, audioFlightFold: 0, audioFlightCrush: 0, audioFlightExcite: 0, audioFlightPress: 0,
  audioFlightBass: 0, audioFlightFeedback: 0, audioFlightEcho: 0, audioFlightShuffle: 0,
}
const wave = (rate, hz, n = rate) => Float32Array.from({ length: n }, (_, i) => .33 * Math.sin(2 * Math.PI * hz * i / rate))
const peak = a => a.reduce((p,x) => Math.max(p, Math.abs(x)), 0)
const error = (a, b) => peak(a.map((x, i) => x - b[i]))
function run(rate, s, x, y = x, block = x.length) {
  const dsp = m.makeFlight(rate, s)
  const l = new Float32Array(x.length), r = new Float32Array(x.length)
  for (let i = 0; i < x.length; i += block) {
    const part = z => z.subarray(i, i + block)
    dsp.process(i / rate, part(x), part(y), part(l), part(r))
  }
  return { l, r, meter: dsp.meter }
}

test('TURBULENCE remains an effect. Silence stays exact at five rates and the original path is sample identical', () => {
  for (const rate of [32000, 44100, 48000, 96000, 192000]) {
    const x = wave(rate, 337, 16491)
    const ref = m.colorKernel(rate, normal, 'TURBULENCE')
    const l = new Float32Array(x.length), r = new Float32Array(x.length)
    ref.process(0, x, x, l, r)
    const old = run(rate, normal, x)
    assert.deepEqual(old.l, l)
    assert.deepEqual(old.r, r)
    for (const preset of Object.values(m.flightPresets)) {
      const silent = run(rate, { ...normal, ...preset }, new Float32Array(10001))
      assert.equal(peak(silent.l) + peak(silent.r), 0)
      assert.equal(silent.meter[6], 0)
    }
  }
})

test('Studio starts on the saved step, preserves the clean residual and delays odd steps by the shuffle amount', () => {
  const rate = 48000, x = wave(rate, 35)
  const shut = { ...open, audioFlightPattern: 0, audioFlightDepth: 100 }
  assert.ok(peak(run(rate, shut, x).l) < 1e-6)
  assert.ok(peak(run(rate, { ...shut, audioFlightLow: 280 }, x).l.subarray(12000)) > .3)
  assert.ok(peak(run(rate, { ...shut, audioFlightHigh: 4000 }, wave(rate, 12200)).l) > .28)
  const s = { ...shut, audioFlightPattern: 2, audioFlightStep2: 37, audioFlightShuffle: 50 }
  const delayed = run(rate, s, x.subarray(0, 9001))
  assert.equal(delayed.meter[0], 1)
  assert.equal(peak(delayed.l.subarray(0, 9000)), 0)
  const initial = run(rate, { ...s, phase: 1.5 }, x.subarray(0, 128))
  assert.ok(Math.abs(initial.meter[1] - .37) < 1e-6)
})

test('The two repeat heads land on independent score divisions and each wet branch changes real samples', () => {
  const rate = 48000, impulse = new Float32Array(rate)
  impulse[0] = .5
  const { l, r } = run(rate, { ...open, audioFlightEcho: 100, audioFlightLeft: 3, audioFlightRight: 4 }, impulse)
  for (const [channel, tap] of [[l, 18000], [r, 24000]]) {
    assert.ok(peak(channel.subarray(12000, tap)) < 1e-6)
    assert.ok(peak(channel.subarray(tap, tap + 128)) > .01)
  }
  const x = wave(rate, 601, 18000), base = run(rate, open, x).l
  for (const [key, value] of Object.entries({ Fold: 100, Excite: 100, Crush: 83, Bass: 100, Press: 100, Flange: 100,
    Pan: 85, Follow: 90, Sweep: 100, Valve: 1 })) {
    const changed = run(rate, { ...open, ['audioFlight' + key]: value }, x)
    assert.ok(error(changed.l, base) > .005, key)
    assert.equal(changed.meter[6], 0)
  }
})

test('All four Studio scenes stay finite and independent of block boundaries. Scope rings contain signed samples', () => {
  for (const rate of [44100, 48000, 96000]) {
    const x = wave(rate, 913, 22133), y = wave(rate, 501, x.length)
    for (const preset of Object.values(m.flightPresets).filter(p => p.audioFlightBank === 1)) {
      const s = { ...normal, ...preset }
      const full = run(rate, s, x, y), parts = run(rate, s, x, y, 113)
      assert.ok(error(full.l, parts.l) < 1e-6 && error(full.r, parts.r) < 1e-6, rate + ' ' + error(full.l, parts.l))
      assert.ok(peak(full.l) > .001 && peak(full.l) <= 1.25 && peak(full.r) <= 1.25)
      assert.equal(full.meter[6], 0)
      assert.equal(full.meter[5], 128)
      const index = (full.meter[4] + 127) % 128
      const skip = Math.round(rate / 16000), last = x.length - x.length % skip - 1
      assert.ok(Math.abs(full.meter[8 + index] - (x[last] + y[last]) * .5) < 1e-6)
      assert.ok(Math.abs(full.meter[136 + index] - (full.l[last] + full.r[last]) * .5) < 1e-6)
    }
  }
})

test('Faders, circuits and routes belong to each strip and return independently in files and links', async () => {
  const scene = m.preset(0)
  const patch = { ...scene, routes: { ...scene.routes } }
  for (const [i,id] of ['Master', 'Falls', 'TapeA', 'TapeB'].entries()) {
    const keys = m.deviceKeys(id)
    Object.assign(patch, m.localPatch(id, { ...m.flightPresets['Low flight'], audioFlightStep3: i * 21 }))
    patch.routes[keys.audioFlightStep3] = 2 ** i
  }
  const rig = new m.CameraRig(), sim = new m.Simulation()
  const raw = m.sceneJSON(patch, rig, sim, 0)
  for (const text of [raw, await m.readShare(new URL(await m.shareURL(raw, 'https://test.local/')).hash)]) {
    const s = m.restoreScene(text, rig, sim).settings
    for (const [i,id] of ['Master', 'Falls', 'TapeA', 'TapeB'].entries()) {
      const keys = m.deviceKeys(id)
      assert.equal(s[keys.audioFlightStep3], i * 21)
      assert.equal(s[keys.audioFlightValve], 1)
      assert.equal(s.routes[keys.audioFlightStep3], 2 ** i)
    }
  }
})


test('Retuning the score, circuits and repeat heads keeps the repeat loop finite', () => {
  let seed = 8374
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (const rate of [32000, 44100, 48000, 96000, 192000]) {
    const dsp = m.makeFlight(rate, open)
    const out = new Float32Array(128), side = new Float32Array(128)
    const input = new Float32Array(128)
    for (let j = 0; j < 512; j++) {
      const s = { ...open, audioTempo: j % 3 ? 24 : 180 }
      for (const key of m.colorFields.TURBULENCE) {
        const [, min, max, step] = m.color.controls[key]
        s[key] = min + step * Math.round(random() * (max - min) / step)
      }
      s.audioFlightBank = j % 149 > 21 ? 1 : 0
      s.audioFlightFeedback = 85
      s.audioFlightDrive = 24
      s.audioFlightGrid = 36
      s.audioFlightValve = 1 + j % 2
      s.audioFlightMix = 100
      for (let i = 0; i < input.length; i++) input[i] = random() - .5
      dsp.update(s)
      dsp.process(j * 128 / rate, input, input, out, side)
      assert.ok(Number.isFinite(peak(out)) && Number.isFinite(peak(side)))
      assert.equal(dsp.meter[6], 0)
      assert.ok(dsp.meter[0] >= 0 && dsp.meter[0] <= 15)
    }
  }
})
