/** Compare the delay loop with an independent Tape pass, including its
 * two ears, gain staging, the first head and the last eight queued frames. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['space-design', 'space-echo', 'space-insert', 'tape-design', 'tape-kernel']
      .map(id => `export * from './packages/waterfall-core/src/sim/${id}'`).join('\n'),
  },
  bundle: true, format: 'esm', minify: true, platform: 'node', target: 'es2022', write: false,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const patch = m.spacePresets.SPACEDUB['Reel · Crossing']
const settings = {
  ...m.spaceDefaults, ...patch, audioTempo: 120, audioEchoMode: 0, audioEchoModel: 1, audioEchoClock: 0,
  audioEchoTime: 25, audioEchoAge: 0, audioEchoFeedback: 0, audioEchoDrive: 0, audioEchoDuck: 0,
}
const reference = {
  ...m.headDials.defaults, Mix: 100, Stock: 1, TubePre: 13, TubePost: 7, RecordValve: 1, PlayValve: 2,
  Speed: 15, Bias: 8, ValveSag: 65, Saturation: 42, Wow: 0, Flutter: 0, Warble: 0, Wear: 0, Hiss: 0,
}
const engine = (rate, frame) => m.echoKernel(rate, frame, m.echoTime, m.transport)
const peak = x => x.reduce((y, v) => Math.max(y, Math.abs(v)), 0)
const stereo = n => [new Float32Array(n), new Float32Array(n)]
const chop = (pair, at, size) => pair.map(x => x.subarray(at, at + size))
function run(unit, rate, input, stride = 128) {
  const out = stereo(input[0].length)
  for (let i = 0; i < input[0].length; i += stride) {
    unit.process(i / rate, ...chop(input, i, stride), ...chop(out, i, stride))
  }
  assert.equal(unit.faults, 0)
  for (const ear of out) assert.ok(peak(ear) <= 1 && ear.every(Number.isFinite))
  return out
}

test('SPACEDUB records an actual stereo Tape pass at the original head positions', () => {
  for (const rate of [8000, 32000, 48000, 96000]) {
    const n = Math.floor(rate * .13)
    const input = stereo(n), output = stereo(n)
    input[0].set([.5, -.25, .4, .2])
    input[1].set([-.7, .23, -.81, 0])
    for (let i = 10; i < n * .5; i++) {
      input[0][i] = .14 * Math.sin(.31 * i)
      input[1][i] = .12 * Math.cos(.17 * i)
    }
    const tape = m.tapeKernel(rate, false, 61, undefined, undefined, true)
    for (let i = 0; i < n; i += 128) tape.process(reference, ...chop(input, i, 128), ...chop(output, i, 128))
    const first = Math.round(.025 * rate)
    const lp = 1 - Math.exp(-2 * Math.PI * settings.audioEchoTreble / rate)
    const echo = engine(rate, settings)
    const actual = run(echo, rate, input)
    for (const [ear, track] of output.entries()) {
      assert.ok(peak(actual[ear]) > .001)
      assert.equal(peak(actual[ear].subarray(0, first)), 0)
      let v = 0, error = 0
      for (let i = first; i < n; i++) {
        v += lp * (track[i - first + 8] - v)
        error = Math.max(error, Math.abs(actual[ear][i] - v / Math.sqrt(1 + v * v)))
      }
      assert.ok(error < 1e-7, `${rate} Hz ear ${ear} error ${error}`)
    }
    echo.reset()
    const silence = run(echo, rate, stereo(n), 53)
    assert.equal(peak(silence[0]) + peak(silence[1]), 0)
    echo.reset()
    assert.deepEqual(run(echo, rate, input, 257), actual)
  }
})

test('a spring can play independently of the tape, with distinct pickups and decay', () => {
  const rate = 32000, input = stereo(rate)
  input[0][0] = .7
  const spring = { ...settings, audioEchoMode: 11, audioEchoSpring: 100 }
  const short = run(engine(rate, { ...spring, audioEchoDecay: .3 }), rate, input)
  const long = run(engine(rate, { ...spring, audioEchoDecay: 4 }), rate, input)
  assert.equal(peak(short[0].subarray(0, 900)), 0)
  assert.ok(peak(long[0].subarray(12000)) > 5 * peak(short[0].subarray(12000)))
  assert.notDeepEqual(short[0], short[1])
  const cut = run(engine(rate, { ...spring, audioDubCut: 1 }), rate, input)
  assert.equal(peak(cut[0]) + peak(cut[1]), 0)
})

test('maximum feedback, wear and hot valve edits survive wraps at the lowest rate', () => {
  const rate = 8000
  const s = { ...settings, audioEchoAge: 100, audioEchoFeedback: 108, audioEchoDrive: 100, audioEchoTubePre: 24,
    audioEchoSaturation: 100, audioEchoTubePost: 24, audioEchoMode: 10, audioEchoSpring: 100 }
  const unit = engine(rate, s)
  const input = stereo(128), l = new Float32Array(128), r = l.slice()
  let loud = 0
  for (let i = 0; i < 640; i++) {
    if (!(i % 17)) {
      const original = i % 51 === 0
      unit.update({ ...s, audioEchoStock: original ? 0 : 1 + i % 2, audioEchoRecordValve: original ? 0 : 1,
        audioEchoPlayValve: original ? 0 : 2, audioEchoValveBias: i % 2 ? 50 : 200, audioEchoValveSag: i % 2 ? 100 : 0,
        audioEchoCoils: i % 2, audioEchoDecay: i % 2 ? 12 : .3 })
    }
    input[0].fill(i % 2 ? 2 : -2)
    input[1].fill(i % 3 ? 3 : -3)
    unit.process(i * 128 / rate, ...input, l, r)
    loud = Math.max(loud, peak(l), peak(r))
    assert.ok(loud <= 1)
  }
  assert.ok(loud > .03)
  assert.equal(unit.faults, 0)
})

test('a minified three-head worklet uses the same circuit and parks it when the bank changes', () => {
  const rate = 48000
  const frame = { ...settings, audioEchoMode: 7, audioEchoSpring: 50, audioDubMix: 100 }
  let Processor
  runInNewContext(m.dubSource(), {
    AudioWorkletProcessor: class { port = {} }, sampleRate: rate, currentTime: 0,
    registerProcessor: (_, implementation) => { Processor = implementation },
  })
  const unit = new Processor({ processorOptions: frame })
  const expected = engine(rate, frame)
  const signal = stereo(128), actual = stereo(128), direct = stereo(128)
  let level = 0, error = 0
  for (let i = 0; i < 100; i++) {
    signal[0].fill(i < 6 ? .22 : 0)
    signal[1].fill(i < 6 ? -.12 : 0)
    expected.process(i * 128 / rate, ...signal, ...direct)
    unit.process([signal], [actual])
    for (let c = 0; c < 2; c++) {
      level = Math.max(level, peak(actual[c]))
      error = Math.max(error, peak(actual[c].map((x, j) => direct[c][j] - x)))
    }
  }
  assert.ok(level > .001 && error < 1e-7)
  for (const audioDubModel of [0, 2]) {
    unit.port.onmessage({ data: { ...frame, audioDubModel } })
    for (let i = 0; i < 128; i++) unit.process([signal], [actual])
  }
  assert.equal(peak(actual[0]) + peak(actual[1]), 0)
})
