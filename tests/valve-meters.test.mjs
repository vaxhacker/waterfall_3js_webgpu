/** Drive the minified worklet factories and observe their real message ports.
 * One client opens the meters and a second processes the same audio untouched. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['tape-processor', 'converter-kernel', 'converter-processor', 'flight-processor', 'color-catalog',
      'space-insert', 'space-design', 'audiowarmer-processor', 'audiowarmer-catalog', 'strip-worklet',
      'vintage-room-processor', 'vintage-room-design', 'riptide-design', 'riptide-processor',
      'mistbank-design', 'mistbank-processor'].map(name =>
      `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n') + "\nexport { valveTable } from './packages/waterfall-core/src/audio/quad-valve'\nexport { triode } from './packages/waterfall-core/src/audio/triode'",
  },
  bundle: true, format: 'esm', minify: true, platform: 'node', target: 'es2022', write: false,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const rate = 48000
const stereo = () => [new Float32Array(128), new Float32Array(128)]
const input = [new Float32Array(128), Float32Array.from({ length: 128 }, (_, n) => .83 * Math.sin(Math.PI * n / 32))]

test('a stereo reading takes the higher peak in mA and averages both supplies against their DC point', () => {
  for (const kind of [1, 2]) {
    const a = m.triode(rate), b = m.triode(rate)
    for (const ear of [a, b]) ear.set(kind, 23, 1, .85)
    const idle = a.meter.supply
    const row = new Float32Array(8)
    for (let i = 0; i < 6000; i++) {
      a.tick(0)
      b.tick(input[1][i % 128])
    }
    const mean = (a.meter.supply + b.meter.supply) / 2
    assert.ok(b.meter.grid > .0001 && Math.abs(idle - mean) > .1)
    assert.deepEqual(a.probe(b.meter, row, 4), Float32Array.of(0, 0, 0, 0, kind, 1000 * b.meter.grid, mean, idle - mean))
    a.set(0, 0, 1, .85)
    a.clear()
    assert.deepEqual(a.probe(b.meter, row, 4), new Float32Array(8))
  }
})

test('a rejected valve step holds the last output and keeps the same charge through overload recovery', () => {
  for (const kind of [1, 2]) {
    const stage = m.triode(4 * rate), uninterrupted = m.triode(4 * rate)
    for (const ear of [stage, uninterrupted]) ear.set(kind, 36, 1, .85)
    let last = 0
    for (let i = 0; i < 4096; i++) {
      if (i === 256) {
        assert.equal(stage.tick(NaN), last)
        assert.deepEqual(stage.meter, { ...uninterrupted.meter, faults: 1 })
      }
      const sample = i < 256 ? (i & 2 ? -8 : 8) : .001 * Math.sin(i * .03)
      last = stage.tick(sample)
      assert.equal(last, uninterrupted.tick(sample))
    }
    assert.equal(uninterrupted.meter.faults, 0)
    assert.ok(stage.meter.residual < 2e-11)
    assert.deepEqual(stage.meter, { ...uninterrupted.meter, faults: 1 })
  }
})

function processor(source) {
  let Processor
  runInNewContext(source, {
    sampleRate: rate, currentTime: 0, Math, Number, Float32Array, Float64Array,
    AudioWorkletProcessor: class {
      reports = []
      port = { postMessage: data => this.reports.push(structuredClone(data)) }
    },
    registerProcessor(_, type) { Processor = type },
  })
  return Processor
}

const units = [
  ['Tape', m.tapeSource(), { insert: true, seed: 42 },
    { Mix: 100, RecordValve: 1, TubePre: 24, PlayValve: 2, TubePost: 13 }, [1, 2]],
  ['Bitcrusher', m.converterSource(), { tables: m.converterTables(rate), immediate: true },
    { audioConverterMix: 100, audioConverterBypass: 0, audioConverterValve: 2, audioConverterGrid: 24, audioConverterSockets: 2 }, [2, 2]],
  ['TURBULENCE', m.flightSource('test-flight'),
    { ...m.color.defaults, audioFlightBank: 1, audioFlightValve: 1, audioFlightGrid: 24, audioFlightMix: 100, audioTempo: 120 },
    undefined, [1], m.flightReadings],
  ['AUDIOWARMER', m.warmSource(), { ...m.audiowarmer.defaults, audioWarmValve: 2, audioWarmGrid: 24 }, undefined, [2], 8],
  ['RIPTIDE', m.riptideSource('test-riptide'), { ...m.riptide.defaults,
    audioRipValve: 1, audioRipGrid: 24, audioTempo: 120 }, undefined, [1], m.riptideReadings],
  ['MISTBANK', m.mistbankSource('test-mistbank'), { ...m.mistbank.defaults,
    audioMistValve: 2, audioMistGrid: 24, audioTempo: 120 }, undefined, [2], m.mistbankReadings],
  ['SPACEDUB', m.dubSource(), {
    ...m.spaceDefaults, audioDubModel: 2, audioEchoTime: 25, audioEchoClock: 0, audioEchoMode: 0, audioTempo: 120,
    audioEchoRecordValve: 2, audioEchoPlayValve: 1, audioEchoTubePre: 24, audioEchoTubePost: 12,
  }, undefined, [2, 1], 1],
  ['Reverb', m.tankSource(), { ...m.vintageRoom.defaults, audioTankModel: 1, audioTankValve: 1, audioTankGrid: 24,
    filter: m.valveTable(rate), loudness: .4 }, undefined, [1], 2],
]

for (const [name, source, options, patch, kinds, size] of units) {
  test(name + ' sends actual valve readings on demand without changing any samples', () => {
    const DSP = processor(source)
    const create = () => new DSP({ processorOptions: { ...options, live: true } })
    const opened = create(), hidden = create(), a = stereo(), b = stereo()
    const params = Object.fromEntries((DSP.parameterDescriptors ?? []).map(d =>
      [d.name, Float32Array.of(patch?.[d.name] ?? d.defaultValue)]))
    const ask = () => opened.port.onmessage({ data: patch ? 'watch' : 'read' })
    for (let n = 0; n < 32; n++) {
      if (n === 16) ask()
      assert.equal(opened.process([input], [a], params), true)
      assert.equal(hidden.process([input], [b], params), true)
      assert.deepEqual(a, b)
      assert.ok(a.every(ear => ear.every(Number.isFinite)))
    }
    assert.equal(hidden.reports.length, 0)
    assert.equal(opened.reports.length, 1)
    const { values, valves } = opened.reports[0]
    if (!patch) assert.equal(values.length, size)
    assert.equal(valves.length, 4 * kinds.length)
    for (const [i, kind] of kinds.entries()) {
      const [model, peak, rail, drop] = valves.slice(4 * i)
      assert.equal(model, kind)
      assert.ok(Number.isFinite(peak + rail + drop) && rail > 100 && rail <= 275 && peak >= 0)
      if (!i) assert.ok(peak > .01, name + ' grid peak ' + peak)
    }
    if (patch) {
      // Turn the socket off. Tape and Converter should go back to their
      // unobserved rate after the same short grace period as Glue.
      for (const key of ['RecordValve', 'PlayValve', 'audioConverterValve']) if (params[key]) params[key][0] = 0
      for (let n = 0; n < 160; n++) opened.process([input], [a], params)
      const count = opened.reports.length
      assert.ok(count >= 7 && count <= 10)
      assert.equal(opened.reports.at(-1).valves, undefined)
      for (let n = 0; n < 45; n++) opened.process([input], [a], params)
      assert.equal(opened.reports.length, count)
      ask()
      opened.process([input], [a], params)
      assert.equal(opened.reports.length, count + 1)
    }
    opened.port.onmessage({ data: 'close' })
    assert.equal(opened.process([input], [a], params), false)
  })
}

test('meter readers bound the queue, preserve the original arrays and clear old sockets on a plain response', () => {
  const writes = [], port = { postMessage: data => writes.push(data) }
  const values = new Float32Array(2), reading = { values }
  const read = m.meterReader(port, reading)
  for (let n = 0; n < 80; n++) assert.equal(read(), undefined)
  assert.deepEqual(writes, ['read'])
  const valves = Float32Array.of(1, .2, 259, 1.1)
  port.onmessage({ data: { values: Float32Array.of(.25, 0), valves } })
  assert.equal(read(), valves)
  assert.equal(values[0], .25)
  port.onmessage({ data: Float32Array.of(.5, 0) })
  assert.equal(read(), undefined)
  assert.equal(values[0], .5)
  assert.equal(reading.values, values)
  assert.deepEqual(writes, ['read', 'read', 'read'])
})

test('a disconnected Tape or Bitcrusher clocks out the same samples as a connected silent input', () => {
  // A missing input is an empty list of channels. An impulse at the very
  // end of a block still has work to do in the oversampler or delay line.
  // Flushing the effect outright would lose the tail, freezing it would
  // replay that tail long after the unpatched source had gone away.
  for (const [name, source, options, patch] of units.slice(0, 2)) {
    const DSP = processor(source)
    const make = () => new DSP({ processorOptions: { ...options, live: true } })
    const unplugged = make(), silent = make()
    const params = Object.fromEntries(DSP.parameterDescriptors.map(d =>
      [d.name, Float32Array.of(patch[d.name] ?? d.defaultValue)]))
    const hit = stereo(), zero = stereo()
    hit[0][127] = .75
    for (let n = 0; n < 185; n++) {
      const a = stereo(), b = stereo()
      const block = n === 12 ? hit : zero
      assert.ok(unplugged.process([n > 12 && n < 180 ? [] : block], [a], params))
      assert.ok(silent.process([block], [b], params))
      assert.deepEqual(a, b, name + ' block ' + n)
    }
    // Exercise both an invalid source and finite samples just below the
    // Float32 maximum. The other channel and all following blocks stay live.
    const broken = [input[1].slice(), input[1].slice()]
    broken[0].set([NaN, Infinity, -Infinity, 3e38, -3e38], 40)
    unplugged.port.onmessage({ data: 'watch' })
    for (let n = 0; n < 80; n++) {
      const out = stereo()
      unplugged.process([n ? input : broken], [out], params)
      assert.ok(out.every(ear => ear.every(Number.isFinite)), name + ' recovery block ' + n)
    }
    assert.ok(Number.isNaN(broken[0][40]))
    assert.ok(unplugged.reports.length > 0)
    for (const report of unplugged.reports) for (const value of Object.values(report)) {
      if (typeof value === 'number') assert.ok(Number.isFinite(value))
      if (ArrayBuffer.isView(value)) assert.ok(value.every(Number.isFinite))
    }
  }
})
