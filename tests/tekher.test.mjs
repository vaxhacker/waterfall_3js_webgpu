import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: [
      'tekher-design', 'tekher-pattern', 'settings', 'camera', 'config', 'share', 'modulation',
      'audio-design', 'dynamics', 'recipe',
    ].map((id) => `export * from './packages/waterfall-core/src/sim/${id}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, platform: 'node', format: 'esm', minify: true, target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const keys = Object.keys(m.tekher.defaults)
const defaults = { ...m.tekher.defaults, audioRoot: 110 }
const steps = (s, n = 256) => Array.from({ length: n }, (_, i) => m.tekherStep(s, i))

test('BAD MATH anchors are independent counters. Offset changes the coincidence, never A', () => {
  const s = { ...defaults, audioTekherGate: 100, audioTekherRoll: 0, audioTekherFills: 0 }
  const b = { ...s, audioTekherShift: 1 }
  assert.equal(m.nextCollision(s, 1), 35)
  assert.equal(m.nextCollision(s, 35), 35)
  assert.equal(m.nextCollision(b, 1), 15)
  assert.equal(m.nextCollision({ ...b, audioTekherA: 4, audioTekherB: 6 }, 1), undefined)
  assert.deepEqual(steps(s).map(e => e.bass), steps(b).map(e => e.bass))
  for (const e of steps(b)) {
    assert.equal(e.bass, e.step % 5 === 0)
    assert.equal(e.accent, e.step % 7 === 1)
    assert.equal(e.count, Number(e.bass || e.accent))
  }
  for (let a = 1; a <= 16; a++) for (let period = 1; period <= 16; period++) {
    const patch = { ...s, audioTekherA: a, audioTekherB: period, audioTekherShift: 15 }
    const all = steps(patch, 500)
    assert.equal(m.nextCollision(patch, 222), all.find(e => e.step >= 222 && e.bass && e.accent)?.step)
  }
})

test('fractional scene counters agree with the nearest whole steps and the collision display', () => {
  for (const [a, b, shift] of [[4.1, 7.1, 0.1], [4.5, 4.5, 0], [5.9, 7.7, 2.8]]) {
    const s = { ...defaults, audioTekherA: a, audioTekherB: b, audioTekherShift: shift }
    const whole = { ...s, audioTekherA: Math.round(a), audioTekherB: Math.round(b), audioTekherShift: Math.round(shift) }
    assert.deepEqual(steps(s), steps(whole))
    assert.equal(m.nextCollision(s, 1), steps(whole).find(e => e.step && e.bass && e.accent)?.step)
  }
})

test('seeded fills and bursts evolve, replay at any step and survive gate changes intact', () => {
  const full = { ...defaults, audioTekherFills: 100, audioTekherGate: 100, audioTekherRoll: 100 }
  const roll = steps(full)
  const quiet = steps({ ...full, audioTekherGate: 0 })
  const changed = steps({ ...full, audioTekherSeed: 90 })
  const counts = roll.map(e => e.count)
  assert.deepEqual(new Set(counts), new Set([0, 2, 3, 4]))
  assert.notDeepEqual(counts.slice(0, 35), counts.slice(35, 70))
  assert.notDeepEqual(roll, changed)
  assert.deepEqual(roll, steps(full))
  for (const e of roll.reverse()) {
    assert.deepEqual(m.tekherStep(full, e.step), e)
    assert.equal(quiet[e.step].count, e.count ? -1 : 0)
  }
})

test('B routes move only the selected B parameter, with signed depth', () => {
  const both = m.tekherStep(defaults, 0)
  const loneA = m.tekherStep(defaults, 5)
  const tone = (route, amount, event) => m.tekherTone({
    ...defaults, audioTekherRoute: route, audioTekherDepth: amount,
  }, event)
  for (const [route, key] of ['index', 'sweep', 'length', 'hz'].entries()) {
    const low = tone(route, -30, both)
    const high = tone(route, 30, both)
    assert.ok(high[key] > low[key])
    assert.deepEqual(high, { ...low, [key]: high[key] })
    assert.deepEqual(tone(route, -30, loneA), tone(route, 30, loneA))
  }
})

test('synthesized PCM repeats exactly, stops at the boundary and remains finite across rates', () => {
  for (const rate of [32000, 44100, 48000, 96000]) {
    for (const s of [defaults, ...m.tekherPresets.map(entry => ({ ...defaults, ...entry.patch }))]) {
      for (const e of steps(s, 16)) {
        if (e.count <= 0) continue
        const tone = m.tekherTone(s, e)
        const gap = Math.round(rate * 0.075 / e.count)
        const n = (e.count - 1) * gap + Math.round(rate * tone.length)
        const a = new Float32Array(n), b = new Float32Array(n)
        m.writeBurst(a, rate, tone, e.count, gap)
        m.writeBurst(b, rate, tone, e.count, gap)
        assert.deepEqual(a, b)
        assert.ok(a.every(x => Math.abs(x) < 3))
        assert.ok(a.some(x => Math.abs(x) > 0.01))
        assert.ok(a.at(0) === 0 && a.at(-1) === 0)
      }
    }
  }
})

test('all patch controls are routable and saved. Legacy scenes and preset browsing stay silent', async () => {
  const legacy = { ...m.defaults }
  let s = { ...m.defaults, ...m.tekherPresets[1].patch, audioTekher: 47 }
  for (const key of keys) {
    delete legacy[key]
    assert.ok(m.assignable(key))
    assert.equal(m.controls[key][0], m.tekher.controls[key][0])
    assert.ok(m.tekher.advice[key]?.length > 30)
    s = { ...s, ...m.editMapping(s, { key, bit: 1, amount: 0.2 }) }
    s = { ...s, ...m.editMapping(s, { key, bit: 16, amount: -0.25, lane: 2 }) }
  }
  for (const { patch } of m.tekherPresets) {
    assert.deepEqual(Object.keys(patch).sort(), keys.filter(k => k !== 'audioTekher').sort())
    assert.equal(m.validateSettings(m.applyPatch(m.defaults, patch)).audioTekher, 0)
    assert.equal(m.applyPatch(s, patch).audioTekher, 47)
  }
  assert.equal(m.validateSettings(legacy).audioTekher, 0)
  assert.ok(Object.values(m.audioPresets).every(p => p.audioTekher === 0))
  const link = await m.shareURL(m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0), 'https://example.org/')
  const scene = await m.readShare(new URL(link).hash)
  const read = m.restoreScene(scene, new m.CameraRig(), new m.Simulation()).settings
  for (const key of keys) {
    assert.equal(read[key], s[key])
    assert.equal(read.routes[key], 17)
    assert.equal(read.chainLanes[key], 2)
  }
  const frame = m.modulate(read, 0, { value: 0, lane: i => i === 2 ? 1 : 0 })
  assert.ok(frame.audioTekher < s.audioTekher)
  assert.ok(Number.isInteger(frame.audioTekherA) && frame.audioTekherA >= 1)
})
