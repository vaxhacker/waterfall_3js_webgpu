/** Exercise the bundled worklet with a preset change and another independent return. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export { tankSource } from './packages/waterfall-core/src/sim/vintage-room-processor'
      export { reverbPresets } from './packages/waterfall-core/src/sim/reverb-design'
      export { quadValve, valveTable } from './packages/waterfall-core/src/audio/quad-valve'
      export { springTank } from './packages/waterfall-core/src/audio/room-springs'`,
    resolveDir: process.cwd(),
  },
  bundle: true, format: 'esm', minify: true, platform: 'node', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

// Observe calls to the real factories in the worklet, without timing the VM.
function observe(factory, inspect) {
  return (...args) => {
    const unit = factory(...args)
    const tick = unit.tick
    unit.tick = (l, r) => {
      inspect(l, r)
      return tick(l, r)
    }
    return unit
  }
}

test('Spring runoff rings through a switch to Steel mist without running two sets of valves for the whole fade', () => {
  const rate = 48000, size = 128, filter = m.valveTable(rate)
  const release = Math.round(.004 * rate)
  let Processor, ticks, drive
  const scope = {
    sampleRate: rate, currentTime: 0, AudioWorkletProcessor: class { port = {} },
    registerProcessor(_, type) { Processor = type },
    valves: fn => observe(fn, () => ticks++),
    springs: fn => observe(fn, (l, r) => drive.push(Math.hypot(l, r))),
  }
  const source = m.tankSource()
    .replace(m.quadValve.toString(), fn => `valves(${fn})`)
    .replace(m.springTank.toString(), fn => `springs(${fn})`)
  // Keep per-sample math local to avoid repeated VM global lookups.
  runInNewContext(`((Math, Number) => { ${source} })(Math, Number)`, scope)
  const voice = name => new Processor({
    processorOptions: { ...m.reverbPresets[name], filter, extraOversampling: true, loudness: .7 },
  })
  const stereo = () => [new Float32Array(size), new Float32Array(size)]
  const input = stereo()
  function render(unit) {
    ticks = 0
    drive = []
    const wet = stereo()
    assert.equal(unit.process([input], [wet]), true)
    let energy = 0
    for (const ear of wet) for (const x of ear) energy += x * x
    assert.ok(Number.isFinite(energy))
    return { wet, energy, drive, ticks }
  }

  const outgoing = voice('Spring runoff'), reference = voice('Spring runoff')
  let incoming, gain = 1, work = 0, early = 0, late = 0, plate = 0
  // Prime both springs, then keep sending live stereo to all three voices
  // for the host's full 200 ms overlap. Only one spring gets the message.
  for (let block = -32; block < 75; block++) {
    const start = (block + 32) * size
    scope.currentTime = start / rate
    for (let i = 0; i < size; i++) {
      input[0][i] = .11 * Math.sin(.039 * (start + i)) + .07 * Math.cos(.123 * (start + i))
      input[1][i] = .15 * Math.cos(.085 * (start + i))
    }
    if (block === 0) {
      outgoing.port.onmessage({ data: 'retire' })
      incoming = voice('Steel mist')
    }
    const old = render(outgoing), live = render(reference)
    assert.equal(live.ticks, 2 * size)
    // The first coil has over 30 ms of sound in flight at the switch.
    if (block < 10) assert.deepEqual(old.wet, live.wet)
    if (block < 0) continue
    const next = render(incoming)
    assert.equal(next.ticks, 2 * size)
    plate += next.energy
    work += old.ticks
    if (block * size >= release) assert.equal(old.ticks, 0)
    // Divide out the playing signal to measure just the release envelope.
    assert.equal(old.drive.length, size)
    for (let i = 0; i < size; i++) {
      if (block * size + i >= release) assert.equal(old.drive[i], 0, 'no new input reaches the old springs')
      if (!live.drive[i]) continue
      const ratio = old.drive[i] / live.drive[i]
      assert.ok(ratio <= gain + 1e-9 && gain - ratio < .02, 'smooth release after the valve filters')
      gain = ratio
    }
    if (block >= 18 && block < 36) early += old.energy
    if (block >= 57) late += old.energy
  }
  assert.equal(work, 2 * release, 'only 4 ms of outgoing stereo valve work')
  assert.ok(plate > .001, 'the new plate plays')
  assert.ok(late > .00001 && late < early, 'the stored spring tail rings down')
  outgoing.port.onmessage({ data: 'close' })
  assert.equal(outgoing.process([input], [stereo()]), false)
})
