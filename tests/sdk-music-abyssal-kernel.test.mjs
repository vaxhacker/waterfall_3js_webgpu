// The WebAssembly kernel of Abyssal Engine against the same engine in TypeScript, which
// lives in fixtures/abyssal-reference.ts. Then what a render does when the kernel is
// refused or breaks, and what a thread keeps from one render to the next.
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

test('settings at random sound as in the reference, at three sample rates', () => {
  let seed = 7
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  for (let i = 0; i < 48; i++) {
    const patch = { ...device.presets[i % device.presets.length].patch }
    // Most faders and choices, but not the drawn loops: h, g and more hold their points.
    for (const d of device.dials)
      if (!/^([hg]\d|more)/.test(d.key) && random() < (i % 3 ? 0.35 : 0.9))
        patch[d.key] = Math.round(d.min + random() * (d.max - d.min))
    const frame = { rate: [48000, 44100, 96000][i % 3], tempo: 240 }
    const off = difference(render(device, patch, frame), render(reference, patch, frame))
    assert.ok(off <= nearly, `settings ${i} are off by ${off}`)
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

test('a stage that traps closes the kernel for good', () => {
  let calls = 0
  const broken = load(watched(stages => {
    const { output } = stages
    // The arity has to stay, or the host turns the stage down at once.
    stages.output = (s, bus, n, left, right, loud, from) => {
      if (++calls === 100) throw new WebAssembly.RuntimeError('unreachable')
      return output(s, bus, n, left, right, loud, from)
    }
    return stages
  }))
  for (const again of [0, 1])
    assert.throws(() => render(broken.device, {}, { host: broken.renderOn }), /Abyssal Engine/, 'try ' + again)
  assert.equal(calls, 100, 'nothing was played again')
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
