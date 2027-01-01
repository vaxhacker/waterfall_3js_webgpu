import assert from 'node:assert/strict'
import { test } from 'node:test'
import { modules } from '../music-dsp.mjs'

const { engine, map } = await modules({
  engine: 'constellation/riffle-kernel', map: 'constellation/riffle-map',
})
const rate = 8000
const frames = rate / 2 // One beat at 120 BPM.
const straight = { ...map.resetLive(), slot: 1, beats: 1, smooth: 0 }
const blank = () => new Float32Array(frames)

function capture(left, right) {
  const kernel = engine.captureKernel(rate, map.roll)
  const out = [blank(), blank()]
  kernel.command({ plan: map.livePlan(straight), tempo: 120 })
  kernel.process(left, right, ...out, 0)
  let pass = 0
  return patch => {
    kernel.command({ plan: map.livePlan(patch), tempo: 120 })
    kernel.process(undefined, undefined, ...out, ++pass * frames / rate)
    return out
  }
}

test('Riffle preserves stereo pan power and row direction on every grid size', () => {
  // Unequal, opposite-polarity inputs reveal accidental crossfeed.
  const play = capture(blank().fill(0.25), blank().fill(-0.125))
  for (const [panMin, panMax] of [[-50, 50], [31, -17], [-12, 42], [6, 27]]) {
    for (let steps = 2; steps <= 21; steps++) {
      const p = { ...straight, lock: 1, steps, rows8: steps, panMin, panMax }
      const rows = Array.from({ length: steps }, (_, i) => i)
      const [l, r] = play({ ...p, ...map.writeRows(p, 8, rows) })
      const linear = rows.map(row => panMax + (panMin - panMax) * row / (steps - 1))
      // Only the closest interior point can move. For a tie use the higher row.
      const interior = rows.slice(1, -1)
      const center = panMin * panMax < 0 && interior.length
        ? interior.reduce((a, b) => Math.abs(linear[a]) + 1e-9 < Math.abs(linear[b]) ? a : b)
        : -1
      for (const row of rows) {
        const mid = Math.floor((row + 0.5) * frames / steps)
        const x = l[mid] / 0.25, y = r[mid] / -0.125
        const expected = row === center ? 0 : linear[row]
        const label = `row ${row} of ${steps}, endpoints ${panMin}, ${panMax}`
        assert.ok(Math.abs(Math.hypot(x, y) - Math.SQRT2) < 1e-6, label)
        assert.ok(Math.abs(Math.atan2(y, x) * 200 / Math.PI - 50 - expected) < 1e-5, label)
      }
    }
  }
})

test('Pan stays centered in all 32 steps when the grid and its end stops change', () => {
  const p = { ...straight, steps: 4, lock: 1 }
  const play = capture(blank().fill(.25), blank().fill(-.125))
  for (const [key, value] of [['rows8', 8], ['rows8', 20], ['panMax', 9], ['panMin', -13], ['rows8', 2]]) {
    Object.assign(p, map.resizeLane(p, 8, key, value))
    const all = { ...p, steps: 32 }
    const { row, scale } = map.livePlan(all).lines[8]
    assert.equal(row.length, 32)
    assert.ok(row.every(r => p.panMin + p.panMax - scale[r] === 0), key + ' ' + value)
    const [left, right] = play(all)
    assert.ok(left.every(v => v === .25))
    assert.ok(right.every(v => v === -.125))
  }
})

test('Riffle can hold the source with moving or held gain, pan and gate lanes', () => {
  const width = frames / 8
  const tags = Float32Array.from({ length: frames }, (_, i) => (1 + Math.floor(i / width)) / 64)
  const play = capture(tags, tags.map(x => -x))
  const amp = [0, 0.25, 0.5, 0.75, 1, 0.5, 1, 0.25]
  const gate = [1, 0.25, 0.75, 0, 0.5, 1, 0.25, 1]
  const pan = [-50, 0, 25, 50, -25, 50, 0, -50]
  const p = {
    ...straight, freeze: 3,
    ...map.writeRows(straight, 5, gate.map(g => g * 8)),
    ...map.writeRows(straight, 8, pan.map(v => (50 - v) / 12.5)),
    ...map.writeRows(straight, 9, amp.map(a => a * 8)),
  }
  for (const [curve, power, gain, gateFade] of [[-100, 4, -24, 0], [0, 1, 0, 10], [100, 0.25, 12, 100]]) {
    for (const freezeFx of [0, 1]) {
      const [left, right] = play({ ...p, curve, gain, gateFade, freezeFx })
      for (let step = 0; step < 8; step++) {
        const fx = freezeFx ? 2 : step
        const level = tags[2 * width] * 10 ** (gain / 20) * amp[fx] ** power * Math.SQRT2
        const angle = (50 + pan[fx]) * Math.PI / 200
        const open = gate[fx] * width
        const fade = Math.min(open / 2, gateFade * rate / 1000)
        for (let i = 0; i < width; i++) {
          const envelope = i >= open ? 0 : !fade || open === width ? 1 : Math.min(1, (open - i) / fade)
          const at = step * width + i
          const x = level * envelope * Math.cos(angle), y = -level * envelope * Math.sin(angle)
          if (!(Math.abs(left[at] - x) < 1e-7 && Math.abs(right[at] - y) < 1e-7)) {
            assert.fail(`curve ${curve}, freezeFx ${freezeFx}, frame ${at}: got ${left[at]}, ${right[at]}, expected ${x}, ${y}`)
          }
        }
      }
    }
  }
})

test('Riffle passes every frame through an open or disabled gate on uneven grids', () => {
  // Each sample is distinct and nonzero. A wrapped read fails just like a gap.
  const tags = Float32Array.from({ length: frames }, (_, i) => (i + 1) / 8192)
  const play = capture(tags, tags)
  for (const steps of [3, 7, 11, 21, 31]) {
    for (const gateOn of [0, 1]) {
      const output = play({ ...straight, lock: 1, steps, gateOn })
      for (const channel of output) {
        const gap = channel.findIndex((x, i) => x !== tags[i])
        if (gap !== -1) assert.fail(`${steps} steps, gateOn ${gateOn}, frame ${gap}: ${channel[gap]} vs ${tags[gap]}`)
      }
    }
  }
})
