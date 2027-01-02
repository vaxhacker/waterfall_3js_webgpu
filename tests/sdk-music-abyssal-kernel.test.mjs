// The WebAssembly kernel of Abyssal Engine against the same engine in TypeScript, which
// lives in fixtures/abyssal-reference.ts: the programs, settings at random and settings
// at the ends of their ranges, where a head can leave its recording. Then what a render
// does when the kernel is refused or breaks, and what a thread keeps between renders.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const fixture = resolve('tests/fixtures/abyssal-reference.ts')
// What the reference shares with the device. Only this bundle exports it.
const [, shared] = readFileSync(fixture, 'utf8').match(/import \{([^}]*)\} from '@waterfallmusic\/sdk\/devices\/abyssal'/)
const inside = shared.split(',').map(name => name.trim()).filter(name => name && name !== 'device')
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
      export { onAudioKernelFailure } from '@waterfallsim/sdk/audio/kernel'
      export { device } from '@waterfallmusic/sdk/devices/abyssal'
      export { recording } from '@waterfallmusic/sdk/devices/tape'
      export { renderOn } from '@waterfallmusic/sdk/devices/audio'
      export { reference } from ${JSON.stringify(fixture)}
    `,
  },
  plugins: [{
    name: 'inside',
    setup(builder) {
      // The fixture lies outside the Music package, and means the same files.
      const music = resolve('examples/mixer')
      builder.onResolve({ filter: /^@waterfallmusic\/sdk\// }, ({ path, kind, resolveDir }) =>
        resolveDir.startsWith(resolve('tests')) ? builder.resolve(path, { kind, resolveDir: music }) : undefined)
      builder.onLoad({ filter: /\/devices\/abyssal\.ts$/ }, ({ path }) => ({
        contents: readFileSync(path, 'utf8') + `\nexport { ${inside.join(', ')} }\n`,
        loader: 'ts',
      }))
    },
  }],
  bundle: true, write: false, platform: 'browser', format: 'iife', globalName: 'abyssal',
})
/** A copy of the engine in a thread of its own, as far as it can tell. */
const load = backend => new Function('WebAssembly', outputFiles[0].text + '\nreturn abyssal')(backend)
const engine = load(WebAssembly)
const { device, reference, renderOn } = engine

const defaults = Object.fromEntries(device.dials.map(d => [d.key, d.value]))
const sources = Array.from({ length: 16 }, (_, i) => engine.recording(i + 1))
const stereo = n => ({ left: new Float32Array(n), right: new Float32Array(n) })
// A chord with an overlap, for the programs that play keys.
const notes = [
  { at: 0, length: 6, note: 45, velocity: 100 },
  { at: 4, length: 8, note: 57, velocity: 70 },
]

/** One bar as the host renders it: a loop has the pass that opens and the one that repeats. */
function render(instrument, patch, { rate = 48000, tempo = 120, host = renderOn, ...more } = {}) {
  const p = { ...defaults, ...patch }
  const size = Math.round((16 * 15 * rate) / tempo)
  const f = { rate, tempo, root: 440, bars: 1, length: 16, channel: 1, controls: [], notes, loop: true, sources,
    ...stereo(size), ...more }
  const first = stereo(size)
  const seam = instrument.carries(p, f)
  if (seam) host(instrument, p, f, first, seam)
  else instrument.render(p, f)
  return [f.left, f.right, first.left, first.right]
}

/** One pass from the start, of any size in frames. */
function pass(instrument, patch, size, { rate = 48000, tempo = 120, ...more } = {}) {
  const f = { rate, tempo, root: 440, bars: 1, length: (size * tempo) / (15 * rate), channel: 1, controls: [], notes,
    sources, ...stereo(size), ...more }
  instrument.render({ ...defaults, ...patch }, f)
  return [f.left, f.right]
}

/** The largest difference of two renders, 1 being full scale. NaN if either has one. */
function difference(a, b) {
  let most = 0
  for (const [i, x] of a.entries()) {
    assert.equal(x.length, b[i].length)
    for (let j = 0; j < x.length; j++) {
      const d = Math.abs(x[j] - b[i][j])
      if (!(d <= most)) most = d
    }
  }
  return most
}
// Two steps of a 32 bit float next to full scale, -132 dB. Sums run in another order in
// the kernel, so the last bit can fall the other way.
const nearly = 2 ** -22

test('every program sounds as in the reference', () => {
  for (const { name, patch } of [{ name: 'a new device', patch: {} }, ...device.presets]) {
    const sound = render(device, patch)
    assert.ok(sound[0].some(x => Math.abs(x) > 0.001), name + ' is silent')
    const off = difference(sound, render(reference, patch))
    assert.ok(off <= nearly, `${name} is off by ${off}`)
  }
})

/** Numbers from 0 to 1, the same in every run. */
function dice(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}
const rates = [48000, 44100, 96000]

test('settings at random sound as in the reference, at three sample rates', () => {
  const random = dice(7)
  for (let i = 0; i < 48; i++) {
    const patch = { ...device.presets[i % device.presets.length].patch }
    // Most faders and choices, but not the drawn loops: h, g and more hold their points.
    for (const d of device.dials)
      if (!/^([hg]\d|more)/.test(d.key) && random() < (i % 3 ? 0.35 : 0.9))
        patch[d.key] = Math.round(d.min + random() * (d.max - d.min))
    const frame = { rate: rates[i % 3], tempo: 240 }
    const off = difference(render(device, patch, frame), render(reference, patch, frame))
    assert.ok(off <= nearly, `settings ${i} are off by ${off}`)
  }
})

test('settings at the ends of their ranges sound as in the reference', () => {
  const random = dice(11)
  const pick = list => list[Math.floor(random() * list.length)]
  for (let i = 0; i < 240; i++) {
    const patch = {}
    for (const { key, min, max } of device.dials)
      // No loops yet. len, more, g and h hold them.
      if (!/^(len|more|[hg]\d)/.test(key)) patch[key] = pick([min, min, max, max, Math.round(min + random() * (max - min))])
    // A few faders jump from end to end, and some stop half way, where the tape stands still.
    for (let lane = 0; lane < 40; lane++)
      if (random() < 0.15) {
        patch['len' + lane] = pick([1, 3, 16])
        for (let k = 0; k < 16; k++) patch['g' + lane + '_' + k] = pick([0, 50, 100])
      }
    const frame = { rate: rates[i % 3], tempo: pick([60, 120, 300]), root: pick([220, 440, 880]),
      notes: [0, 1, 4].map(at => ({ at, length: 3, note: pick([0, 36, 60, 84, 127]), velocity: pick([1, 127]) })) }
    // One block, one frame more, and enough for a tape to turn round many times.
    const size = pick([32, 33, 4096, 30000])
    const sound = pass(device, patch, size, frame)
    const off = difference(sound, pass(reference, patch, size, frame))
    assert.ok(off <= nearly, `settings ${i}, ${size} frames, are off by ${off}`)
  }
})

/** No loops, no strands. */
const quiet = { oscA: 1, oscB: 1, mode: 0, speed: 0, order: 0, echo: 0,
  ...Object.fromEntries(Array.from({ length: 40 }, (_, i) => ['len' + i, 0])),
  ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['v' + i, 0])) }
/** A drawn loop of 16 points that takes `length` sixteenths at 1×. */
const loop = (lane, length, points) => ({ ['len' + lane]: length,
  ...Object.fromEntries(Array.from({ length: 16 }, (_, k) => ['g' + lane + '_' + k, points[k % points.length]])) })
/** Only the tape, as loud as it goes. */
const tape = { ...quiet, v16: 100, tape: 1, rev: 0, tapeIn: 0, v19: 100 }

test('a tape that takes several turns in one frame stays inside its recording', () => {
  // Both drifts four octaves up and the speed two more: a step is longer than the
  // 60 ms that Span leaves. It once read far outside the memory.
  const highest = { ...tape, v17: 100, tapeRoute: 3, rangeA: 1, rangeB: 1, v8: 100, v9: 100 }
  for (const key of [60, 64, 69, 84])
    for (const v19 of [0, 100])
      for (const rev of [0, 1])
        for (const v39 of [100, 0])
          for (const size of [32, 4096, 48000]) {
            const patch = { ...highest, key, v19, rev, v39 }
            const off = difference(pass(device, patch, size), pass(reference, patch, size))
            assert.ok(off <= nearly, `key ${key}, Span ${v19}, ${size} frames, off by ${off}`)
          }
})

test('a tape that starts from a stop takes its speed at once', () => {
  for (const points of [[50, 100], [50, 0], [50, 50, 100, 0], [100, 50, 0, 50]]) {
    for (const speed of [0, 3]) {
      const patch = { ...tape, speed, ...loop(39, 4, points) }
      const sound = pass(device, patch, 96000)
      assert.ok(sound[0].some(x => Math.abs(x) > 0.001), 'the tape is silent')
      const off = difference(sound, pass(reference, patch, 96000))
      assert.ok(off <= nearly, `Speed by way of ${points} is off by ${off}`)
    }
  }
})

test('delay heads that run after a fast fader sound as in the reference', () => {
  const up = [0, 6, 13, 20, 27, 34, 41, 48, 55, 62, 69, 76, 83, 90, 97, 100]
  for (const ramp of [up, [...up].reverse()])
    for (const lanes of [[24], [25], [24, 25]])
      // Regen turns the sign of what comes back: 0 and 100 are the most of either.
      for (const v37 of [0, 50, 100])
        for (const rate of rates) {
          const moves = Object.assign({}, ...lanes.map(lane => loop(lane, 16, ramp)))
          const patch = { ...quiet, v0: 80, spin: 1, speed: 3, v24: 30, v25: 30, v36: 50, v37, ...moves }
          const sound = pass(device, patch, 48000, { rate })
          assert.ok(sound[0].some(x => Math.abs(x) > 0.001), 'the delays are silent')
          const off = difference(sound, pass(reference, patch, 48000, { rate }))
          assert.ok(off <= nearly, `Time ${lanes}, Regen ${v37}, ${rate} Hz, off by ${off}`)
        }
})

test('combs that a drift throws to a far key sound as in the reference', () => {
  const combs = [5, 10, 14, 18, 24]
  for (const chord of combs)
    for (const points of [[0, 100], [100, 100, 0, 50]])
      for (const rate of rates) {
        // Four octaves either way in steps, without a glide.
        const patch = { ...quiet, v0: 80, chord, chordRoute: 1, rangeA: 1, glideA: 0, speed: 3, v26: 100, v27: 80,
          ...loop(8, 4, points) }
        const sound = pass(device, patch, 48000, { rate })
        assert.ok(sound[0].some(x => Math.abs(x) > 0.001), 'the combs are silent')
        const off = difference(sound, pass(reference, patch, 48000, { rate }))
        assert.ok(off <= nearly, `chord ${chord}, ${rate} Hz, off by ${off}`)
      }
})

test('without its kernel the device declines, and says why', () => {
  for (const backend of [
    undefined,
    { ...WebAssembly, Module: class { constructor() { throw Error('blocked by CSP') } } },
    { Module: WebAssembly.Module, Memory: WebAssembly.Memory, Instance: class { exports = {} } },
  ]) {
    const blocked = load(backend)
    const reports = []
    blocked.onAudioKernelFailure(error => reports.push(error))
    const out = stereo(96000)
    for (const again of [0, 1])
      assert.throws(() => render(blocked.device, {}, { ...out, host: blocked.renderOn }), /Abyssal Engine/, 'try ' + again)
    assert.ok(out.left.every(x => x === 0), 'no sound of another engine')
    assert.ok(reports.length && reports.every(error => /Abyssal Engine/.test(error.message)))
  }
})

/** WebAssembly that notes the memory of each Abyssal kernel, and can change its stages. */
function watched(change = stages => stages) {
  const memories = []
  return {
    memories,
    Module: WebAssembly.Module, Memory: WebAssembly.Memory, RuntimeError: WebAssembly.RuntimeError,
    Instance: class {
      constructor(module, imports) {
        const { exports } = new WebAssembly.Instance(module, imports)
        // Other devices in the bundle have kernels too.
        if (exports.strands) memories.push(imports.env.memory)
        this.exports = exports.strands ? change({ ...exports }) : exports
      }
    },
  }
}

test('a render that fails is reported once, and the next one is whole', () => {
  for (const fault of [new WebAssembly.RuntimeError('memory access out of bounds'), new RangeError('no memory left')]) {
    let calls = 0
    const backend = watched(stages => {
      const { output } = stages
      // The arity has to stay, or the host turns the stage down at once.
      stages.output = (s, bus, n, left, right, loud, from) => {
        if (++calls === 100) throw fault
        return output(s, bus, n, left, right, loud, from)
      }
      return stages
    })
    const own = load(backend)
    const reports = []
    own.onAudioKernelFailure(error => reports.push(error))
    const play = () => render(own.device, {}, { host: own.renderOn })
    assert.throws(play, error => error === fault || error.cause === fault)
    assert.equal(calls, 100, 'the render was not tried again')
    assert.equal(difference(play(), render(device, {})), 0)
    // Only a trap can have damaged the memory. It is reported, and costs a new kernel.
    const trapped = fault instanceof WebAssembly.RuntimeError ? 1 : 0
    assert.deepEqual([reports.length, backend.memories.length], [trapped, 1 + trapped])
  }
})

test('a thread keeps one kernel, its memory and the tables of the recordings', () => {
  const backend = watched()
  const own = load(backend)
  assert.equal(backend.memories.length, 0, 'a thread that never plays the device pays nothing')
  const play = patch => render(own.device, patch, { host: own.renderOn })
  const before = device.presets.map(({ patch }) => play(patch))
  const [memory] = backend.memories
  const size = memory.buffer.byteLength
  // Once more in the other direction. What a render leaves behind must not be heard.
  for (const [i, { patch }] of [...device.presets.entries()].reverse())
    assert.equal(difference(play(patch), before[i]), 0, device.presets[i].name)
  assert.equal(memory.buffer.byteLength, size, 'the memory does not grow with each render')
  assert.ok(size <= 32 * 2 ** 20, 'a thread needs ' + size + ' bytes')
  assert.equal(backend.memories.length, 1)
})
