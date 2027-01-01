// node tests/vintage-controls.mjs
// Reach a control through its saved representation, then measure the audio.
// The graph alone cannot tell us whether the amplifier or its drift works.
import './background.mjs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { audioStimuli } from './audio-stimuli.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: ['vintage-design', 'vintage-filter', 'vintage-kernel', 'vintage-circuit', 'vintage-effects']
      .map(name => `export * from "./packages/waterfall-core/src/sim/${name}"`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, platform: 'node', format: 'esm', target: 'es2022', minify: true, write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const rates = (process.env.RATES ?? '48000').split(',').map(Number)
assert.ok(rates.every(rate => Number.isSafeInteger(rate) && rate >= 8000 && rate <= 192000))

function plan(unit, values, rate) {
  const master = { Master: { id: unit.id, on: true, values } }
  const legacy = m.readVintage(JSON.parse(JSON.stringify(master)))
  assert.deepEqual(legacy, master)
  const saved = m.readVintageFX(JSON.parse(JSON.stringify({ Master: { 'EQ+': master.Master } })))
  assert.deepEqual(saved.Master['EQ+'], legacy.Master)
  return m.vintagePlan(saved.Master['EQ+'], rate)
}

function measure(unit, rate, input) {
  const { id, dials } = unit
  const frames = input[0].length
  let peak = 0, renders = 0
  const unresponsive = []
  // A frequency control on a flat band is supposed to null. Choose
  // working points with gain, the cuts in circuit and an active stage.
  // Cutting Room's outside Q controls need the bells selected as well.
  const setup = { ...m.starting(unit), ...unit.example, drive: 9, color: 5, spread: 37 }
  for (const key of ['hp', 'lp', 'aIn', 'bIn', 'dIn']) if (Object.hasOwn(setup, key)) setup[key] = 1
  if (id === 'master') setup.aMode = setup.eMode = 1
  function render(values, label) {
    const dsp = m.makeVintage(rate, plan(unit, values, rate))
    const out = [new Float32Array(frames), new Float32Array(frames)]
    dsp.process(0, ...input, ...out)
    for (const ear of out) {
      let high = 0
      for (let i = 0; i < frames; i++) high = Math.max(high, Math.abs(ear[i]))
      assert.ok(high > 0 && high <= Math.fround(1e12), `${rate} ${id} ${label} peak ${high}`)
      peak = Math.max(peak, high)
    }
    renders++
    return out
  }
  for (const dial of dials) {
    // A stepped panel may have only a handful of nonuniform frequencies.
    // Walk each stop in label order, even when the numbers run backwards.
    const points = dial.stops ?? [dial.min, dial.max]
    let previous, change = 0
    for (const value of points) {
      const out = render({ ...setup, [dial.key]: value }, `${dial.key} ${value}`)
      if (previous) {
        for (let ear = 0; ear < 2; ear++) for (let i = 0; i < frames; i++) {
          change = Math.max(change, Math.abs(previous[ear][i] - out[ear][i]))
        }
      }
      previous = out
    }
    // Individual stops may coincide at a low sample rate. Report a
    // control only if its entire travel left both recordings identical.
    if (!change) unresponsive.push(dial.key)
  }
  // Drive every control together too. Selecting the lowest stage picks
  // Clean, so give the electronics the same extreme loads at 2× and 4×.
  for (const edge of ['min', 'max']) {
    const values = Object.fromEntries(dials.map(d => [d.key, d[edge]]))
    render(values, edge)
    for (const oversample of [2, 4]) render({ ...values, color: 5, oversample }, `${edge} at ${oversample}×`)
  }
  return { id, rate, dials: dials.length, renders, frames: renders * frames, peak, unresponsive }
}

for (const rate of rates) {
  const input = audioStimuli(rate, Math.max(4096, Math.ceil(.04 * rate / 128) * 128))
  const reports = m.vintageUnits.map(unit => measure(unit, rate, input))
  for (const report of reports) console.log('EQ+', JSON.stringify(report))
  // The shared file format keeps a core value on transformerless boards.
  // There is no Magnetics knob on those four panels. Verify that the
  // stored value is silent and that every control we do offer has a sound.
  for (const r of reports) {
    const hidden = m.boards[r.id].iron ? [] : ['core']
    assert.deepEqual(r.unresponsive, hidden, `${r.id} at ${rate} Hz`)
  }
}
