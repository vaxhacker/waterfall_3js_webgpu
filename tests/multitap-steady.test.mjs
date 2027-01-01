import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { build } from 'esbuild'

// The same serialized worklet can take its normal path or stay on the
// editing loop. Count each eligible chunk so a disabled shortcut cannot
// make an equivalence test pass. The hook exists only in this bundle.
const source = readFileSync('src/sim/multitap-processor.ts', 'utf8')
const gate = 'if (steady) {'
assert.ok(source.includes(gate))
const { outputFiles } = await build({
  stdin: {
    contents: "export * from './src/sim/multitap-processor'; export * from './src/sim/multitap-design'",
    resolveDir: process.cwd(),
  },
  plugins: [{
    name: 'count-steady-taps',
    setup(builder) {
      builder.onLoad({ filter: /multitap-processor\.ts$/ }, () => ({
        contents: source.replace(gate, 'if (steady && allowFixedTap()) {'), loader: 'ts',
      }))
    },
  }],
  bundle: true, format: 'esm', minify: true, platform: 'node', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const install = Function('AudioWorkletProcessor', 'registerProcessor', 'sampleRate', 'allowFixedTap', m.tapSource())

function compare(rate, initial) {
  let calls = 0, seed = 131
  function processor(fast) {
    let Tap
    install(class { port = { postMessage(peaks) { this.peaks = peaks } } }, (name, ctor) => {
      assert.equal(name, m.tapProcessor)
      Tap = ctor
    }, rate, () => {
      if (fast) calls++
      return fast
    })
    return new Tap({ processorOptions: initial })
  }
  const actual = processor(true), reference = processor(false)
  function render(node, input, count) {
    const out = [new Float32Array(count), new Float32Array(count)]
    assert.ok(node.process([input], [out]))
    node.port.onmessage({ data: 'read' })
    return [...out, node.port.peaks]
  }
  return (frames, edit) => {
    if (edit) for (const node of [actual, reference]) node.port.onmessage({ data: edit })
    calls = 0
    let peak = 0
    for (let block = 0; frames > 0; block++) {
      const count = Math.min(frames, [1, 127, 128, 129, 1024, 53][block % 6])
      const x = Float32Array.from({ length: count }, () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 0x80000000 - 1
      })
      const y = Float32Array.from(x, v => -0.85 * v)
      if (block % 23 === 8) x[0] = Infinity
      const input = block % 11 === 5 ? [] : block % 7 === 4 ? [x] : [x, y]
      const output = render(actual, input, count)
      assert.deepEqual(output, render(reference, input, count))
      for (const channel of output) assert.ok(channel.every(Number.isFinite))
      peak = Math.max(peak, output[2].at(-1))
      frames -= count
    }
    return { calls, peak }
  }
}

test('steady stereo taps match edited arithmetic through ring wraps, feedback and the linked guard', () => {
  for (const [name, rate] of [['Split current', 44100], ['Glass steps', 96000]]) {
    const { patch } = m.tapPresets.find(p => p.name === name)
    const voices = m.tapVoices({ ...patch, audioTempo: 120 }, rate).filter(v => v.level)
    const { calls, peak } = compare(rate, voices)(rate * 2)
    assert.ok(calls > 0 && peak > 0, name)
  }
  // Exercise the 6.085 s input ring and two full feedback ring wraps.
  const patch = { ...m.multitap.defaults, audioTempo: 200, audioReturnEchoLoopTone: 1,
    audioReturnEchoPingPong: 1, audioReturnEchoRegen: 85 }
  for (const n of m.tapNumbers) {
    patch[m.tapKey(n, 'Level')] = 100
    patch[m.tapKey(n, 'Pan')] = n % 2 ? -61 : 31
    patch[m.tapKey(n, 'Feedback')] = 100
    patch[m.tapKey(n, 'Tone')] = 800 + n * 400
  }
  const { calls, peak } = compare(8000, m.tapVoices(patch, 8000))(56000)
  assert.ok(calls > 0 && peak > 1)
})

test('the same tap leaves and resumes steady processing without losing its history', () => {
  const rate = 32000
  const { patch } = m.tapPresets.find(p => p.name === 'Glass steps')
  const [voice] = m.tapVoices({ ...patch, audioTempo: 120, audioReturnEchoPingPong: 1 }, rate).filter(v => v.cross)
  const run = compare(rate, [voice])
  assert.ok(run(rate).calls > 0)
  // The second edit arrives before the 12 ms dual-head fade completes.
  assert.equal(run(128, [{ ...voice, delay: 3100 }]).calls, 0)
  const moved = { ...voice, delay: 3700, interval: 18000 }
  assert.equal(run(128, [moved]).calls, 0)
  assert.ok(run(rate).calls > 0)
  const changed = { ...moved, pan: 0.42, level: 0.65, fold: 1, filter: 0.73 }
  assert.equal(run(128, [changed]).calls, 0)
  assert.ok(run(rate).calls > 0)
  assert.equal(run(rate / 2, [{ ...changed, tape: 1 }]).calls, 0)
  assert.equal(run(128, [changed]).calls, 0)
  assert.ok(run(rate).calls > 0)
  // A muted line invalidates its ring by age. On restart the old samples
  // must remain inaudible until a full interval has been written.
  run(rate / 4, [{ ...changed, level: 0, cross: 0 }])
  assert.equal(run(128, [changed]).calls, 0)
  assert.ok(run(rate).calls > 0)
})
