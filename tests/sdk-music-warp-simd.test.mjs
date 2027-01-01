import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { sameSamples } from './transport/pcm.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
      export { WarpReader, readSample } from '@waterfallmusic/sdk/devices/one-warp'
      export { prepareWarpSearch } from '@waterfallmusic/sdk/devices/warp-simd'
    `,
  },
  bundle: true, minify: true, write: false, format: 'iife', globalName: 'warp',
})
const load = new Function('WebAssembly', outputFiles[0].text + '\nreturn warp')
const fast = load(WebAssembly)
const slow = load(undefined)
const simd = await fast.prepareWarpSearch()

function signal(seed) {
  return Float32Array.from({ length: 65536 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296 - .5
  })
}
const left = signal(4), right = signal(8)

test('a refused module or a browser without SIMD retains the original Warp reader', async () => {
  assert.equal(await slow.prepareWarpSearch(), undefined)
  const blocked = load({ compile: async () => { throw new Error('disabled') } })
  assert.equal(await blocked.prepareWarpSearch(), undefined)
  sameSamples(render(blocked, true, 2), render(slow, true, 2))
})

test('paired pitch and splice scores keep each stereo sum in the original order', () => {
  assert.ok(simd)
  const quiet = new Float32Array(left.length)
  for (const [l, r] of [[left, right], [left, left], [quiet, quiet]]) for (const dir of [1, -1]) {
    const origin = dir > 0 ? 17 : l.length - 82
    const sample = x => origin + dir * Math.floor(x)
    const width = 4095, start = 130, mid = Math.floor(width / 2)
    const positions = Float64Array.from({ length: 48 }, (_, i) =>
      sample(start + (i + i * 13 % 19 / 19) * (width - mid - 1) / 48))
    const distance = simd.pitch(l, r, origin, dir, start, width, positions)
    const lagScore = lag => {
      let power = 0, error = 0
      for (const i of positions) {
        const j = i + dir * lag
        power += l[i] * l[i] + r[i] * r[i] + l[j] * l[j] + r[j] * r[j]
        error += (l[i] - l[j]) ** 2 + (r[i] - r[j]) ** 2
      }
      return power < 1e-8 ? 1 : error / power
    }
    for (let lag = 4; lag <= mid - mid % 8; lag += 4) assert.equal(distance(lag), lagScore(lag))
    for (const start of [4, 129, mid - 7]) {
      const fine = simd.refine(start, 4)
      for (let n = 0; n < 8; n++) assert.equal(fine[n], lagScore(start + n))
    }
    assert.equal(simd.refine(mid - 6, 4), undefined)
    for (const step of [1.5, 7.12, 10 - 1e-13]) {
      const a = 45.13, first = 2019, stride = 7
      const scores = simd.splice(l, r, origin, dir, a, step, first, stride, 77)
      const spliceScore = pos => {
        let power = 0, error = 0
        for (let k = 0; k < 16; k++) {
          const i = sample(a + k * step), j = sample(pos + k * step)
          power += l[i] * l[i] + r[i] * r[i] + l[j] * l[j] + r[j] * r[j]
          error += (l[i] - l[j]) ** 2 + (r[i] - r[j]) ** 2
        }
        return error / (power + 1e-12)
      }
      for (let n = 0; n < 154; n++) assert.equal(scores[n], spliceScore(first + n * stride))
      const last = first + 153 * stride
      for (const start of [first, first + 73, last - 13]) {
        const fine = simd.refine(start, 7)
        for (let n = 0; n < 14; n++) assert.equal(fine[n], spliceScore(start + n))
      }
      for (const [pos, pairs] of [[first - 1, 2], [first + .5, 2], [last, 1], [first, 0], [first, 513]])
        assert.equal(simd.refine(pos, pairs), undefined)
      assert.equal(simd.splice(l, r, origin, dir, a, step, first, stride, 1), undefined)
      assert.equal(simd.refine(first, 1), undefined, 'a rejected search discards the old window')
    }
  }
})

function render(engine, reverse, quality, length = 32768, loop = false, l = left, r = right) {
  const cursor = {
    lo: 19, hi: length + 19, len: length, reverse, mode: loop ? 'loop' : 'sample',
    loopStart: 7, loopEnd: length - 4, seam: 0, pos: 0, speed: .92,
  }
  const patch = { warp: 4, warpStyle: 0, warpRatio: 217, warpAnchor: 33, warpTarget: 49,
    warpQuality: quality, warpProtect: 50, grainMs: 12, pingPong: 1 }
  const reader = new engine.WarpReader(cursor, l, r, patch, 48000, 44100, 123, 164.81)
  const out = new Float64Array(2 * length)
  for (let i = 0; i < length; i++) {
    reader.process(cursor)
    out[2 * i] = reader.left
    out[2 * i + 1] = reader.right
  }
  return out
}

test('a straight Warp pass uses the same fractional frames as the sample reader on either side', () => {
  const lo = 57, len = 192, hi = lo + len
  for (const reverse of [false, true]) for (const speed of [.5, 1, 1.5, 2]) {
    const cursor = { lo, hi, len, reverse, pos: 0, speed, mode: 'sample', loopStart: 0, loopEnd: len, seam: 0 }
    const patch = { warp: 1, warpStyle: 0, warpAnchor: 50, warpTarget: 50, warpQuality: 2,
      warpProtect: 0, grainMs: 10, pingPong: 0 }
    const reader = new fast.WarpReader(cursor, left, right, patch, 48000, 48000 * speed, 120, 220)
    for (let frame = 0; frame < len; frame += speed) {
      reader.process(cursor, true)
      // The final half-frame reflects at the trim instead of using the next sample.
      const offset = frame <= len - 1 ? frame : 2 * (len - 1) - frame
      const pos = reverse ? hi - 1 - offset : lo + offset
      assert.equal(reader.left, fast.readSample(left, pos, lo, hi - 1, speed))
      assert.equal(reader.right, fast.readSample(right, pos, lo, hi - 1, speed))
    }
  }
})

test('spreading two markers in all six Warp styles keeps the same stereo samples with and without SIMD', () => {
  function drag(engine, warpStyle) {
    const cursor = { lo: 0, hi: 16384, len: 16384, reverse: false, mode: 'loop', loopStart: 7,
      loopEnd: 16000, seam: 48, pos: 0, speed: .92 }
    const samples = new Float64Array(25 * 256 * 2)
    let i = 0
    for (let move = 0; move <= 24; move++) {
      const offset = 40 * move / 24
      const patch = { warp: 4, warpRatio: 125, warpStyle, warpAnchor: 50 - offset, warpTarget: 50 + offset,
        warpQuality: 2, warpProtect: 50, grainMs: 12, warpDensity: 4, warpGate: 90, warpRepeats: 2,
        warpSpray: 5, warpDrift: 12, warpReverse: 30 }
      cursor.warp = new engine.WarpReader(cursor, left, right, patch, 48000, 44100, 120, 164.81)
      for (let j = 0; j < 256; j++) {
        cursor.warp.process(cursor)
        samples[i++] = cursor.warp.left
        samples[i++] = cursor.warp.right
      }
    }
    return samples
  }
  for (let style = 0; style < 6; style++) {
    const actual = drag(fast, style)
    assert.ok(actual.every(Number.isFinite) && actual.some(x => x !== 0))
    sameSamples(actual, drag(slow, style), 'Warp style ' + style)
  }
})

test('Warp preserves both channels across trims, reverse, reflection and successive voices', async () => {
  const calls = new Set()
  let finePitch = 0
  const checked = load({
    ...WebAssembly, compile: WebAssembly.compile, Memory: WebAssembly.Memory,
    Instance: class {
      constructor(module) {
        const { memory, score } = new WebAssembly.Instance(module).exports
        this.exports = { memory, score(...args) {
          calls.add(args[3])
          if (args[1] === 1 && args[3] === 48) finePitch++
          score(...args)
        } }
      }
    },
  })
  await checked.prepareWarpSearch()
  for (const length of [189, 339, 4089, 32768]) for (const reverse of [false, true]) {
    for (const quality of [1, 2]) {
      const args = [reverse, quality, length, length <= 4089]
      sameSamples(render(checked, ...args), render(slow, ...args))
    }
  }
  // Random noise can leave the prior pitch unchanged. Give both channels
  // the same pitched recording to exercise the fine scan in a real voice.
  const note = Float32Array.from({ length: 32768 }, (_, i) => Math.sin(2 * Math.PI * i / 81))
  for (const reverse of [true, false]) for (const quality of [1, 2]) {
    const args = [reverse, quality, 16384, false, note, note]
    sameSamples(render(checked, ...args), render(slow, ...args))
  }
  assert.ok(finePitch > 0)
  assert.deepEqual(calls, new Set([16, 48]))
})

// Opt in to interleaved timings. No timing threshold in shared CI.
if (process.env.WARP_TIMINGS) test('thread CPU per complete stereo Warp render, including Wasm copies', () => {
  const median = a => a.toSorted((x, y) => x - y)[Math.floor(a.length / 2)]
  for (const quality of [1, 2]) {
    const cpu = [[], []]
    for (let i = 0; i < 19; i++) for (const n of i % 2 ? [1, 0] : [0, 1]) {
      const start = process.threadCpuUsage()
      for (let j = 0; j < 4; j++) render(n ? fast : slow, !!(j % 2), quality, 48000)
      const d = process.threadCpuUsage(start)
      if (i >= 4) cpu[n].push((d.user + d.system) / 4000)
    }
    console.log({ quality, jsMs: median(cpu[0]), simdMs: median(cpu[1]),
      faster: cpu[1].filter((v, i) => v < cpu[0][i]).length, pairs: cpu[0].length })
  }
})
