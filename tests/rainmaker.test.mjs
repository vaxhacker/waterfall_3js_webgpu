import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'rainmaker-design', 'rainmaker-bed', 'rainmaker-kernel', 'settings',
      'camera', 'config', 'dynamics', 'share', 'modulation',
    ].map(name => `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n'),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const keys = Object.keys(m.rainmaker.defaults)
const base = { ...m.rainmaker.defaults, audioRoot: 110, audioTempo: 96, audioRainmaker: 75 }

test('legacy scenes stay silent and the whole rainstick, with routes, survives a scene link', async () => {
  const old = { ...m.defaults }
  let s = { ...m.defaults, ...base, audioRainmakerTilt: -3.5 }
  for (const key of keys) {
    assert.ok(m.assignable(key), key)
    assert.deepEqual(m.controls[key], m.rainmaker.controls[key])
    delete old[key]
    s = { ...s, ...m.editMapping(s, { key, bit: 2, amount: -0.2 }) }
    s = { ...s, ...m.editMapping(s, { key, bit: 16, amount: 0.1, lane: 2 }) }
  }
  assert.equal(m.validateSettings(old).audioRainmaker, 0)
  for (const { patch } of m.rainmakerPresets) {
    assert.deepEqual(Object.keys(patch).sort(), keys.filter(k => k !== 'audioRainmaker').sort())
    assert.equal(m.validateSettings({ ...s, ...patch }).audioRainmaker, 75)
  }
  const json = m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0)
  const url = await m.shareURL(json, 'https://example.org/')
  const scene = await m.readShare(new URL(url).hash)
  const restored = m.restoreScene(scene, new m.CameraRig(), new m.Simulation()).settings
  for (const key of keys) {
    assert.equal(restored[key], s[key])
    assert.equal(restored.routes[key], 18)
    assert.equal(restored.chainLanes[key], 2)
  }
})

test('a pour drains to the low cap and reversal crosses each visible pin column once per bead', () => {
  const bed = new m.RainBed()
  const s = { ...base, audioRainmakerBeads: 128, audioRainmakerTilt: 12 }
  const points = []
  function pour() {
    let pins = 0, caps = 0
    const impact = (fraction, position, speed, cap) => {
      assert.ok(fraction >= 0 && fraction <= 1 && speed > 0)
      if (cap) caps++
      else {
        assert.ok(Number.isInteger(position * 32 - 5))
        pins++
      }
    }
    for (let i = 0; i < 500; i++) bed.step(s, 120, 0.008, impact)
    bed.copy(points)
    assert.equal(points.length, s.audioRainmakerBeads)
    assert.ok(points.every(([x, y]) => x > 0 && x < 1 && y > 0 && y < 1))
    assert.equal(bed.moving, 0)
    assert.equal(caps, 128)
    assert.equal(bed.lights.some(Boolean), false)
    return pins
  }
  assert.ok(pour() > 1000)
  assert.ok(points.every(([x]) => x > 0.85))
  s.audioRainmakerTilt = -12
  assert.equal(pour(), s.audioRainmakerBeads * m.pinColumns)
  assert.ok(points.every(([x]) => x < 0.15))
})

test('Rock follows beat duration, narrows toward the stops and never jumps on a tempo change', () => {
  const bed = new m.RainBed()
  const s = { ...base, audioRainmakerRock: 100 }
  function advance(tempo, ticks, expected) {
    for (let i = 0; i < ticks; i++) bed.step(s, tempo, 0.008)
    assert.ok(Math.abs(bed.angle - expected) < 0.001)
  }
  advance(120, 125, 12)
  advance(60, 250, 0)
  s.audioRainmakerTilt = 4
  advance(60, 250, -4)
  advance(120, 250, 12)
  s.audioRainmakerRock = 0
  advance(120, 125, 4)
})

function sound(patch, rate = 48000, seconds = 2) {
  const synth = m.rainmakerKernel(rate)
  const s = { ...base, ...patch }
  const count = synth.frames * Math.ceil(rate * seconds / synth.frames)
  const l = new Float32Array(count), r = new Float32Array(count)
  let peak = 0
  for (let i = 0; i < count; i += synth.frames)
    peak = Math.max(peak, synth.render(s, l, r, i))
  return { l, r, peak }
}
const power = signal => signal.reduce((sum, x) => sum + x * x, 0) / signal.length
const brightness = signal =>
  signal.reduce((sum, x, i) => sum + (x - (signal[i - 1] ?? 0)) ** 2, 0) / signal.length / power(signal)

test('seeded showers sustain across cycles and a manual pour leaves no residual hiss or ringing', () => {
  const { l } = sound({}, 48000, 12)
  assert.ok(power(l.subarray(0, 96000)) > 0.0001)
  assert.ok(power(l.subarray(480000)) > 0.0001)
  assert.deepEqual(sound({}).l, l.subarray(0, 96000))
  assert.equal(sound({ audioRainmakerRock: 0 }).peak, 0)
  const one = sound({ audioRainmakerTilt: -12, audioRainmakerBody: 100 }, 48000, 4)
  assert.ok(one.peak > 0.05)
  assert.equal(power(one.l.subarray(144000)), 0)
  assert.equal(power(one.r.subarray(144000)), 0)
})

test('each shape control affects the signal, hard beads brighten it and zero width folds to mono', () => {
  const { l, r } = sound({})
  assert.notDeepEqual(l, r)
  const mono = sound({ audioRainmakerWidth: 0 })
  assert.deepEqual(mono.l, mono.r)
  for (const key of [...keys.filter(key => key !== 'audioRainmaker'), 'audioTempo', 'audioRoot']) {
    const [,, max] = m.controls[key]
    const changed = sound({ [key]: max })
    const delta = l.reduce((sum, x, i) => sum + (x - changed.l[i]) ** 2, 0)
    assert.ok(delta > 0.01, key)
  }
  const hard = sound({ audioRainmakerRattle: 100 })
  const soft = sound({ audioRainmakerRattle: 0 })
  assert.ok(brightness(hard.l) > 2 * brightness(soft.l))
})

test('fast rocking with a full tube and maximum resonance stays bounded across sample rates', () => {
  for (const rate of [32000, 44100, 48000, 96000]) {
    const { l, r, peak } = sound({
      audioRainmakerCycle: 4, audioRainmakerRock: 100, audioRainmakerBeads: 128,
      audioRainmakerRattle: 100, audioRainmakerBody: 100, audioRainmakerFlow: 100,
      audioRainmakerWidth: 100, audioRoot: 330, audioTempo: 200,
    }, rate)
    assert.ok(peak > 0.1 && peak < 2 / 3, rate)
    assert.ok(power(l) > 0.0001 && power(r) > 0.0001, rate)
  }
})

test('rattle keeps its low and upper noise bands when the output rate changes', () => {
  function spectrum(rate) {
    // One quiet pin contact every two packets. Keep the shell off and
    // measure either side of the pitched tick (2.19–4.60 kHz).
    const synth = m.rainmakerKernel(rate)
    const s = { ...base, audioRainmakerBody: 0, audioRainmakerRattle: 30 }
    const l = new Float32Array(2 * synth.frames), r = new Float32Array(l.length)
    let hit = true
    synth.bed.step = (_s, _tempo, _dt, contact) => {
      if (hit) contact(0, 0.5, 0.01, false)
      hit = !hit
    }
    const bands = [600, 8000].map(hz => [-250, 0, 250].map(offset => 2 * Math.cos(2 * Math.PI * (hz + offset) / rate)))
    const power = [0, 0]
    for (let i = 0; i < 512; i++) {
      synth.render(s, l, r, 0)
      synth.render(s, l, r, synth.frames)
      for (const [j, coefficients] of bands.entries()) {
        for (const c of coefficients) {
          let a = 0, b = 0
          for (let k = 0; k < l.length; k++) {
            const next = l[k] + c * a - b
            b = a
            a = next
          }
          power[j] += (a * a + b * b - c * a * b) / l.length ** 2
        }
      }
    }
    return power.map(x => 10 * Math.log10(x))
  }
  const reference = spectrum(48000)
  for (const rate of [32000, 44100, 96000]) {
    const measured = spectrum(rate)
    for (const [i, db] of measured.entries())
      assert.ok(Math.abs(db - reference[i]) < 1.5, `${rate} Hz band ${i}: ${db - reference[i]} dB`)
  }
})
