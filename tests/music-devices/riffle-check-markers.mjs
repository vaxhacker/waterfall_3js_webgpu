import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults, modules } from '../music-dsp.mjs'

const { engine, map } = await modules({
  engine: 'constellation/riffle-kernel', map: 'constellation/riffle-map',
})

test('Riffle repeats the current attack or prior tail in the recorded playback direction', () => {
  const rate = 9600, bar = 2 * rate, passes = 5
  const repeats = [1, 2, 3, 4, 5, 8, 16, 32]
  const span = bar / repeats.length
  // Opposite signs identify the channels. Each magnitude tags an absolute frame.
  const input = [1, -1].map(sign => Float32Array.from({ length: passes * bar }, (_, i) => sign * (i + 1) / 131072))
  for (const tail of [0, 1]) {
    const patch = {
      ...defaults(map), ...map.resetLive(), tail, steps: repeats.length, rows4: 32,
      link: 0, smooth: 0, rollFade: 0,
      // Rotate order and direction by one column per pass, in opposite directions.
      auto0: 1, mode0: 5, auto2: 1, mode2: 5,
      auto1: 1, mode1: 8, auto3: 1, mode3: 8,
    }
    Object.assign(patch, map.writeRows(patch, 2, [0, 1, 0, 1, 0, 1, 0, 1]),
      map.writeRows(patch, 3, [1, 0, 1, 0, 1, 0, 1, 0]),
      map.writeRows(patch, 4, repeats.map(n => n - 1)))
    const kernel = engine.captureKernel(rate, map.roll)
    kernel.command({ plan: map.livePlan(patch), tempo: 120 })
    const output = input.map(x => new Float32Array(x.length))
    kernel.process(...input, ...output, 0)

    for (const [side, audio] of output.entries()) {
      for (let pass = 1; pass < passes; pass++) {
        for (const [column, count] of repeats.entries()) {
          // The first wet pass has only one recording. A direct step always
          // plays the newest recording, even with Tail selected.
          const play = tail && count > 1 ? Math.max(1, pass - 1) : pass
          const source = (column + (side ? -play : play) + repeats.length) % repeats.length
          const start = (play - 1) * bar + source * span
          const slot = input[side].slice(start, start + span)
          if ((source + side) % 2) slot.reverse()
          const size = span / count
          const fragment = tail ? slot.slice(-size) : slot.slice(0, size)
          const edge = Math.ceil(size / 100) // Skip the minimum stutter fade.
          for (let copy = 0; copy < count; copy++) {
            const at = pass * bar + column * span + copy * size
            assert.deepEqual(audio.subarray(at + edge, at + size - edge), fragment.subarray(edge, size - edge),
              `tail=${tail} side=${side} pass=${pass} repeats=${count} copy=${copy}`)
          }
        }
      }
    }
  }
})

test('Changing a played column cannot rewrite the next repeat tail', () => {
  const patch = { ...defaults(map), ...map.resetLive(), steps: 4, tail: 1, smooth: 0, rollFade: 0 }
  Object.assign(patch, map.writeRows(patch, 4, [3, 0, 0, 0]))
  const kernel = engine.captureKernel(8000, map.roll)
  const edit = change => kernel.command({ plan: map.livePlan({ ...patch, ...change }), tempo: 120 })
  const input = Float32Array.from({ length: 49000 }, (_, i) => i / 65536)
  const left = new Float32Array(input.length)
  const feed = (from, to) => {
    const tape = input.subarray(from, to)
    kernel.process(tape, tape, left.subarray(from, to), new Float32Array(tape.length), from / 8000)
  }
  edit({})
  feed(0, 31500)
  edit({ ...map.writeRows(patch, 0, [2, 1, 2, 3]), ...map.writeRows(patch, 2, [1, 0, 0, 0]) })
  feed(31500, 49000)
  assert.equal(left[16100], input[3100])
  assert.equal(left[32100], input[3100])
  assert.equal(left[48100], input[16000 + 8899])
})
