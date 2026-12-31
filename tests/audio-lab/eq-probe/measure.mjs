// Render the checkout's equalizer kernel. The display curve is an independent check.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { spectrumCheck } from './fft.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { fourier } from '../audio/fourier'
      export { starting, vintageUnits } from './vintage-design'
      export { vintagePlan, vintageResponse } from './vintage-filter'
      export { makeVintage } from './vintage-kernel'
    `,
    resolveDir: fileURLToPath(new URL('../../../src/sim/', import.meta.url)),
  },
  platform: 'node',
  target: 'es2022',
  format: 'esm',
  bundle: true,
  write: false,
})
const eq = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

export const rate = 48000
export const windowFrames = 16384
const checkSpectrum = spectrumCheck(eq.fourier, rate, windowFrames)
const quiet = 4800
const loud = 24000
export const pulses = [
  { frame: quiet, peak: 0.0125 },
  { frame: loud, peak: 0.45 },
]
const signal = new Float32Array(rate)
for (const { frame, peak } of pulses) signal[frame] = peak

// Goertzel evaluates the finite impulse window at any requested frequency,
// including crossings between integer Hz. Divide by the actual float input.
function gain(samples, start, hz) {
  const w = (2 * Math.PI * hz) / rate
  const c = Math.cos(w)
  let a = 0
  let b = 0
  for (let i = start; i < start + windowFrames; i++) {
    const next = samples[i] + 2 * c * a - b
    b = a
    a = next
  }
  return 20 * Math.log10(Math.hypot(a - c * b, Math.sin(w) * b) / signal[start])
}

export function measure(id, options, frequencies, verify = false) {
  const model = eq.vintageUnits.find((u) => u.id === id)
  assert.ok(model, `Unknown equalizer model ${id}`)
  const values = { ...eq.starting(model), ...options, color: 0, spread: 0 }
  for (const [key, value] of Object.entries(values)) {
    const dial = model.dials.find((d) => d.key === key)
    assert.ok(
      dial && value >= dial.min && value <= dial.max && (!dial.stops || dial.stops.includes(value)),
      `${id} has no ${key} setting at ${value}`,
    )
  }
  const board = { id, on: true, values }
  const processor = eq.makeVintage(rate, eq.vintagePlan(board, rate))
  const left = new Float32Array(signal.length)
  const right = new Float32Array(signal.length)
  processor.process(0, signal.slice(), signal.slice(), left, right)
  assert.ok(
    left.every((x, i) => Number.isFinite(x) && x === right[i]),
    `${id} returned unequal channels or non-finite samples`,
  )
  const db = (hz) => gain(left, quiet, hz)
  const display = eq.vintageResponse(board, rate, frequencies)
  const curve = frequencies.map((hz, i) => {
    const quietDb = db(hz)
    const loudDb = gain(left, loud, hz)
    const displayDb = display[i].db
    const at = `${id} ${JSON.stringify(options)} at ${hz} Hz`
    assert.ok(Math.abs(loudDb - quietDb) < 0.001, `${at} measured ${quietDb} and ${loudDb} dB across levels`)
    assert.ok(Math.abs(quietDb - displayDb) < 0.001, `${at} measured ${quietDb} dB but displayed ${displayDb} dB`)
    return { hz, quietDb, loudDb, displayDb }
  })
  const reading = { board: id, id, values, curve }
  if (verify) {
    reading.spectrum = checkSpectrum(
      left, pulses, hz => eq.vintageResponse(board, rate, hz), (frame, hz) => gain(left, frame, hz),
    )
    // A copied or mixed channel can pass identical-stereo tests. Excite one side at a time.
    if (verify === 'isolated') {
      for (const side of [0, 1]) {
        const source = [new Float32Array(rate), new Float32Array(rate)]
        source[side] = signal.slice()
        const out = [new Float32Array(rate), new Float32Array(rate)]
        eq.makeVintage(rate, eq.vintagePlan(board, rate)).process(0, source[0], source[1], out[0], out[1])
        assert.ok(out[side].every((v, i) => v === left[i]), `${id} changed the active channel`)
        assert.ok(out[1 - side].every(v => v === 0), `${id} leaked signal to the silent channel`)
      }
      reading.isolated = true
    }
  }
  return { db, samples: left, reading }
}

// Find the two crossings at half of the signed gain in dB. Verify both
// brackets before bisecting so a missing bell cannot masquerade as a wide one.
export function bandwidth(db, center) {
  const peakDb = db(center)
  assert.ok(Number.isFinite(peakDb) && Math.abs(peakDb) > 0.001, `No bell at ${center} Hz`)
  function crossing(edge) {
    let inside = center
    let outside = edge
    const above = (hz) => db(hz) / peakDb > 0.5
    assert.ok(!above(edge), `Half-gain crossing beyond ${edge} Hz`)
    while (Math.abs(inside - outside) > 0.001) {
      const mid = (inside + outside) / 2
      if (above(mid)) inside = mid
      else outside = mid
    }
    return (inside + outside) / 2
  }
  const lowHz = crossing(20)
  const highHz = crossing(20000)
  const warp = (hz) => Math.tan((Math.PI * hz) / rate)
  const q = warp(center) / (warp(highHz) - warp(lowHz))
  return { peakDb, lowHz, highHz, q }
}
