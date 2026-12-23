import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['design', 'waves', 'score', 'processor'].map(name => `export * from './src/sim/wf2080-${name}'`).join('\n'),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', minify: true,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const rate = 48000
const base = { ...m.wf2080.defaults, audioWf2080: 100, audioRoot: 110 }
// Run the functions as the worker and the audio thread do: from their text.
const compute = new Function(`return ${m.computeWave.toString()}`)()
const kernel = new Function(`return ${m.wfKernel.toString()}`)()
const waves = m.waveNames.map((_, i) => compute(i, m.loopRate))

function player(s) {
  const k = kernel(rate, m.loopRate, m.wfFrame(s))
  for (const [i, zones] of waves.entries()) k.load(i, zones)
  return { ...k, play(seconds) {
    const l = new Float32Array(Math.round(seconds * rate / 128) * 128), r = new Float32Array(l.length)
    for (let i = 0; i < l.length; i += 128) k.process(l.subarray(i, i + 128), r.subarray(i, i + 128))
    return { l, r, count: k.voices }
  } }
}
const rms = x => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length)
const bend = x => x.reduce((a, v, i) => (i < 2 ? a : Math.max(a, Math.abs(v - 2 * x[i - 1] + x[i - 2]))), 0)

test('every loop closes without a seam and stays below full scale', () => {
  for (const [i, zones] of waves.entries()) for (const { data, pitch } of zones) {
    const n = data.length - 4
    assert.ok(pitch > 0 && !data.some(v => Math.abs(v) >= 32767), m.waveNames[i])
    assert.deepEqual([data[0], data[n + 1], data[n + 2]], [data[n], data[1], data[2]])
    assert.ok(Math.abs(data[2] - 2 * data[1] + data[n]) <= bend(data), m.waveNames[i])
  }
})

test('the score is the same from any bar, and repeats no chord by accident', () => {
  const s = { ...base, audioWf2080Wander: 100, audioWf2080Bars: 2 }
  for (let bar = 2; bar < 80; bar += 2) {
    assert.notEqual(m.wfDegree(s, bar), m.wfDegree(s, bar - 1))
    assert.deepEqual(m.wfNotes(s, bar), m.wfNotes(s, bar + 1))
  }
  for (let bar = 0; bar < 40; bar++) assert.equal(m.wfDegree({ ...s, audioWf2080Wander: 0 }, bar), 0)
})

test('chords and panel edits do not click, a pause ends in silence and voices are bounded', () => {
  const s = { ...base, audioWf2080Bars: 1, audioWf2080Wander: 100, audioWf2080Voices: 5, audioWf2080Release1: 20, audioWf2080Release2: 20, audioWf2080Release3: 20 }
  const p = player(s)
  p.chord(m.wfNotes(s, 0))
  p.play(4)
  const steady = p.play(3), usual = bend(steady.l), all = []
  for (let bar = 1; bar < 12; bar++) {
    p.chord(m.wfNotes(s, bar))
    const next = bar % 2 ? { ...s, audioWf2080Wave1: bar, audioWf2080Pan2: -64 } : s
    p.update(m.wfFrame(next), m.wfNotes(next, bar))
    all.push(p.play(0.5))
  }
  for (const { l, r, count } of all) {
    assert.ok(Math.max(bend(l), bend(r)) < 3 * usual, 'click')
    assert.ok(l.every(v => Math.abs(v) < 0.98))
    assert.ok(count <= 80, `${count} voices`)
  }
  p.rest()
  p.play(3)
  const { l, count } = p.play(0.5)
  assert.equal(count, 0)
  assert.equal(rms(l), 0)
})
