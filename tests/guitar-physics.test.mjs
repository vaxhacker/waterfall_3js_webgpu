import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['captures', 'convolution', 'cone', 'iron', 'power', 'circuits', 'preamp']
      .map((name) => `export * from './examples/mixer/waterfallmusic/guitar/${name}'`)
      .join('\n'),
  },
  bundle: true,
  minify: true,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  write: false,
})
const { captures, capturedCabinet, speakerMotion, outputIron, powerPair, vintageTone, cascade } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

const host = 48000,
  internal = 4 * host
const families = [0, 1, 2, 3]
const sine = (i, hz, rate = internal) => Math.sin((2 * Math.PI * i * hz) / rate)
const rms = (a) => Math.sqrt(a.reduce((sum, x) => sum + x * x, 0) / a.length)
const diff = (a, b) => rms(a.map((x, i) => x - b[i]))
const peak = (a) => a.reduce((p, x) => Math.max(p, Math.abs(x)), 0)
const render = (n, fn) => Float64Array.from({ length: n }, (_, i) => fn(i))

test('cabinet convolution matches direct filtering across the head, partition boundaries and tail', () => {
  const input = render(3029, (i) => 0.31 * sine(i, 179, host) + 0.2 * sine(i, 13031, host))
  input[0] = input[127] = input[128] = input[3028] = 1
  for (const length of [1, 128, 129, 256, 1051]) {
    const samples = Int16Array.from({ length }, (_, i) => 510 * sine(i, 607, host))
    samples[0] = -32768
    if (length > 1) samples[length - 1] = 32767
    const cabinet = capturedCabinet(host, { rate: host, samples })
    const expected = new Float64Array(input.length + length + 256)
    for (let i = 0; i < input.length; i++)
      for (let j = 0; j < length; j++) expected[i + j] += (input[i] * samples[j]) / 32768
    const error = render(expected.length, (i) => cabinet.tick(input[i] ?? 0) - expected[i])
    assert.ok(peak(error) < 1e-8, `${length} taps, max error ${peak(error)}`)
  }
})

test('each bundled microphone capture reproduces its own PCM at the native rate', () => {
  assert.ok(captures.length >= 2)
  const seen = []
  for (const capture of captures) {
    const { rate, name, samples } = capture
    const cabinet = capturedCabinet(rate, capture)
    const out = render(samples.length + 256, (i) => cabinet.tick(+(i === 0)))
    assert.ok(peak(out) > 0.001, name)
    assert.ok(peak(out.map((x, i) => x - (samples[i] ?? 0) / 32768)) < 1e-8, name)
    for (const other of seen) assert.notDeepEqual(samples, other, name)
    seen.push(samples)
  }
})

test('changing sample rate preserves filter gain and the arrival time of a reflection', () => {
  const samples = new Int16Array(513)
  samples[240] = -16384 // one inverted reflection at 5 ms
  for (const rate of [32000, 44100, 96000, 192000]) {
    const cabinet = capturedCabinet(rate, { rate: host, samples })
    const out = render(Math.ceil((samples.length * rate) / host) + 256, (i) => cabinet.tick(+(i === 0)))
    const arrival = out.indexOf(Math.min(...out))
    assert.ok(Math.abs(arrival - 0.005 * rate) <= 1, `${rate} Hz, arrived at ${arrival}`)
    assert.ok(Math.abs(out.reduce((sum, x) => sum + x, 0) + 0.5) < 1e-7, `${rate} Hz`)
  }
})

test('small signals retain the cabinet response while bass drives the cone farther', () => {
  const probe = (hz, level) => {
    const cone = speakerMotion(host, 1, 1)
    let travel = 0
    const residual = render(4800, (i) => {
      const x = level * sine(i, hz, host)
      const y = cone.tick(x)
      travel = Math.max(travel, Math.abs(cone.excursion))
      return (y - x) / level
    })
    return { travel, error: rms(residual) }
  }
  assert.ok(probe(94, 0.8).travel > probe(1000, 0.8).travel)
  assert.ok(probe(2150, 0.0001).error < 0.0001)
  assert.ok(probe(2150, 0.8).error > 0.001)
})

test('cone motion heats the coil, compresses a steady input and cools in silence', () => {
  const cone = speakerMotion(host, 1, 1)
  const cold = cone.temperature
  const driven = render(host, (i) => cone.tick(0.8 * sine(i, 1000, host)))
  const hot = cone.temperature,
    travel = Math.abs(cone.excursion)
  assert.ok(hot > cold && Number.isFinite(hot))
  assert.ok(peak(driven) < 10 && travel > 0)
  // Compare complete cycles of identical input after the startup transient.
  assert.ok(rms(driven.subarray(-4800)) < rms(driven.subarray(4800, 9600)))
  const tail = render(host / 2, () => cone.tick(0))
  assert.ok(cone.temperature < hot && cone.temperature >= cold)
  assert.ok(Math.abs(cone.excursion) < travel && peak(tail.subarray(-128)) < 1e-4)
})

test('zero motion and zero iron pass the original samples exactly', () => {
  const x = render(512, (i) => 1.2 * sine(i, 317, host))
  for (const stage of [speakerMotion(host, 4, 0), outputIron(internal, 3, 0)])
    assert.deepEqual(
      x.map((v) => stage.tick(v)),
      x,
    )
})

test('a loud bass burst changes the transformer response to the next signal', () => {
  // Subtract the tail of the burst by itself. In a linear transformer the
  // remainder would be exactly the response of the probe from rest.
  const pass = (burst, probe) => {
    const core = outputIron(internal, 0, 1)
    for (let i = 0; i < 2400; i++) core.tick(burst * sine(i, 40))
    return render(960, (i) => core.tick(probe * sine(i, 400)))
  }
  const together = pass(1, 0.15),
    tail = pass(1, 0),
    alone = pass(0, 0.15)
  assert.ok(peak(alone) > 0.001 && peak(together) < 4)
  assert.ok(
    diff(
      together.map((x, i) => x - tail[i]),
      alone,
    ) > 1e-6,
  )
  const core = outputIron(internal, 1, 1)
  assert.ok(peak(render(256, () => core.tick(0))) < 1e-9)
})

test('opposite flux histories are still distinguishable after the transformer falls silent', () => {
  const probe = (polarity) => {
    const core = outputIron(internal, 0, 1)
    for (let i = 0; i < internal * 0.02; i++) core.tick(polarity)
    const release = render(internal * 0.3, () => core.tick(0))
    assert.ok(peak(release.subarray(-128)) < 1e-7)
    return render(960, (i) => core.tick(0.5 * sine(i, 100)))
  }
  assert.ok(diff(probe(1), probe(-1)) > 1e-6)
})

test('four output pairs differ on one circuit and respond to secondary current', () => {
  const run = (tube, load) => {
    const pair = powerPair(internal, 1, tube)
    let current = 0
    return render(4800, (i) => {
      const y = pair.tick(1.2 * sine(i, 200), current)
      current = load * y
      return y
    })
  }
  const pairs = [0, 1, 2, 3].map((tube) => run(tube, 0.125))
  for (const [i, pair] of pairs.entries()) {
    assert.ok(peak(pair) > 0.001 && peak(pair) < 10, `tube ${i}`)
    assert.ok(diff(pair, run(i, 0)) > 1e-6, `load on tube ${i}`)
    for (const other of pairs.slice(i + 1)) assert.ok(diff(pair, other) > 1e-5)
  }
})

test('the four passive networks shape the spectrum differently and scale linearly', () => {
  const impulse = (family, scale, treble) => {
    const tone = vintageTone(internal, family, 0.55, 0.45, treble)
    return render(4096, (i) => tone.tick(i === 0 ? scale : 0))
  }
  const shapes = families.map((family) => {
    const a = impulse(family, 1, 0.7)
    assert.ok(peak(a) > 0 && Number.isFinite(peak(a)))
    assert.ok(
      diff(
        a,
        impulse(family, 0.5, 0.7).map((x) => 2 * x),
      ) < 1e-7,
    )
    assert.ok(diff(a, impulse(family, 1, 0.15)) > 1e-6, `treble on circuit ${family}`)
    const gain = 1 / rms(a)
    return a.map((x) => gain * x)
  })
  for (const [i, shape] of shapes.entries())
    for (const other of shapes.slice(i + 1)) assert.ok(diff(shape, other) > 1e-4)
})

test('interstage drive and valve choice change preamp breakup after level matching', () => {
  const run = (valve, amount) => {
    const preamp = cascade(internal, 3, valve, 22, 1, 0.65, amount)
    const out = render(4800, (i) => preamp.tick(0.25 * sine(i, 400))).subarray(2400)
    assert.ok(peak(out) > 0.0001 && peak(out) < 10)
    const gain = 1 / rms(out)
    return out.map((x) => gain * x)
  }
  const full = run(0, 1)
  assert.ok(diff(full, run(0, 0.1)) > 0.001)
  assert.ok(diff(full, run(1, 1)) > 0.001)
})

test('every tone stack stays bounded at both ends of each potentiometer', () => {
  for (const family of families) {
    for (let end = 0; end < 8; end++) {
      const tone = vintageTone(176400, family, end & 1, (end >> 1) & 1, end >> 2)
      const out = render(1024, (i) => tone.tick(i === 0 ? 1 : 0))
      assert.ok(peak(out) < 10, `circuit ${family}, corner ${end}`)
    }
  }
})

test('Standard output tubes reject damaged drive or load without changing supply history', () => {
  for (const family of families) {
    const make = () => powerPair(internal, family, (family + 1) % 4)
    const actual = make(), reference = make()
    const probe = () => {
      for (let i = 0; i < 256; i++) {
        const x = sine(i, 1900), load = sine(i, 125) / 8
        assert.equal(actual.tick(x, load), reference.tick(x, load))
      }
    }
    probe()
    for (const bad of [NaN, Infinity, -Infinity, Number.MAX_VALUE]) {
      assert.equal(actual.tick(0.25, bad), 0)
      probe()
      assert.equal(actual.tick(bad, 0.01), 0)
      probe()
    }
  }
})

test('an invalid transformer sample leaves magnetization and winding history intact', () => {
  for (const family of families) {
    const make = () => outputIron(internal, family, 0.8)
    const actual = make(), reference = make()
    for (const bad of [NaN, Infinity, -Infinity, Number.MAX_VALUE]) {
      for (let i = 0; i < 256; i++) assert.equal(actual.tick(sine(i, 97)), reference.tick(sine(i, 97)))
      assert.equal(actual.tick(bad), 0)
      for (let i = 0; i < 128; i++) assert.equal(actual.tick(0), reference.tick(0))
    }
  }
})
