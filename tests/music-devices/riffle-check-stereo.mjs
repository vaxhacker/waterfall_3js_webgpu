import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults, modules } from '../music-dsp.mjs'

const { engine, map } = await modules({
  engine: 'constellation/riffle-kernel', map: 'constellation/riffle-map',
})
const rate = 8000
const size = rate / 2 // One beat at 120 BPM.
const straight = { ...defaults(map), ...map.resetLive(), link: 0, beats: 1, smooth: 0 }

for (const steps of [8, 7, 13, 31]) {
  test(`Riffle preserves both channels through a mid-page hold and release at ${steps} steps`, () => {
    // Reverse both the slot order and the direction on the right. On odd
    // grids the mirrored slots have equal widths even when sizes vary.
    const patch = { ...straight, steps }
    const backwards = Array.from({ length: steps }, (_, i) => steps - i - 1)
    Object.assign(patch, map.writeRows(patch, 1, backwards), map.writeRows(patch, 3, Array(steps).fill(1)))

    // Hold page zero beyond a full buffer rotation. Release during page five,
    // which must then be heard in full, including its pre-release samples.
    const pages = [0, 0, 0, 0, 0, 0, 5, 6, 7, 8]
    const left = Float32Array.from({ length: pages.length * size }, (_, i) => (i + 1) / 65536)
    const right = left.map(x => x - 1)
    for (let start = 0; start < left.length; start += size) right.subarray(start, start + size).reverse()

    const kernel = engine.captureKernel(rate, map.roll)
    const a = new Float32Array(left.length), b = new Float32Array(left.length)
    let start = 0
    for (const [lock, end] of [[0, size + 137], [1, 5 * size + 907], [0, left.length]]) {
      kernel.command({ plan: map.livePlan({ ...patch, lock }), tempo: 120 })
      const chunk = x => x.subarray(start, end)
      kernel.process(chunk(left), chunk(right), chunk(a), chunk(b), start / rate)
      start = end
    }

    for (let i = 0; i < left.length; i++) {
      const page = Math.floor(i / size)
      const expected = left[pages[page] * size + i % size]
      const other = page === 0 ? right[i] : expected - 1
      if (a[i] !== expected || b[i] !== other) {
        assert.fail(`page ${page}, frame ${i % size} got ${a[i]}, ${b[i]} instead of ${expected}, ${other}`)
      }
    }
  })
}

test('Riffle keeps reused fragment pitch independent of the silent lane’s source', () => {
  const signal = Float32Array.from({ length: 2 * size }, (_, i) => (i + 1) / 8192)
  const silence = new Float32Array(signal.length)
  for (const side of [0, 1]) {
    // The second source is one frame longer. Its three-way stutter rounds
    // to 191 frames instead of 190, changing the silent lane's reuse ratio.
    function render(source) {
      const patch = { ...straight, steps: 7, tail: 0, pitchVar: 100 }
      Object.assign(patch,
        map.writeRows(patch, side, [0, 2]),
        map.writeRows(patch, 1 - side, [0, source]),
        map.writeRows(patch, 4, [2, 2]))
      const kernel = engine.captureKernel(rate, map.roll)
      kernel.command({ plan: map.livePlan(patch), tempo: 120 })
      const output = [new Float32Array(signal.length), new Float32Array(signal.length)]
      kernel.process(side ? silence : signal, side ? signal : silence, ...output, 0)
      assert.ok(output[1 - side].every(x => x === 0))
      return output[side]
    }
    const original = render(0)
    // The audible lane selected slot two but must still reuse slot zero.
    const second = size + Math.round(size / 7)
    assert.equal(original[second + 64], signal[64])
    const mismatch = render(1).findIndex((x, i) => x !== original[i])
    assert.equal(mismatch, -1, `editing the silent lane changed channel ${side} at frame ${mismatch}`)
  }
})
