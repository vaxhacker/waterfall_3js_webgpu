// Virtual keyboard integration with real score, packet decoder and meter.
// No MIDI permissions, sound library or AudioContext required.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import { policy } from '../build/sdk-check.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'

const read = path => JSON.parse(readFileSync(path + '/package.json', 'utf8'))
const { targets } = policy(read('packages/sdk'), read('src'))
const result = await build({
  stdin: {
    contents: `
      export { midiSamples } from '@waterfallsim/studio/controls/midi-input'
      export { insertWave, waveState } from '@waterfallmusic/sdk/devices/one-state'
      export { WavePreview } from '@waterfallmusic/sdk/devices/one-preview'
      export { MidiLevels } from '@waterfallmusic/sdk/midi-meter'
      export { MidiOutput } from '@waterfallmusic/sdk/midi-output'
      export { PianoController } from '@waterfallmusic/sdk/piano-controller'
      export { StepSequence } from '@waterfallmusic/sdk/sequence'`,
    resolveDir: resolve('examples/mixer'),
  },
  alias: Object.fromEntries([...targets].map(([id, path]) => [id, './' + path])),
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
})
const {
  StepSequence,
  MidiLevels,
  MidiOutput,
  PianoController,
  WavePreview,
  waveState,
  insertWave,
  midiSamples,
} = await import(
  'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64')
)

test('an identical pitch on hardware port 1 and Piano retains two independent holds', () => {
  const levels = new MidiLevels(new StepSequence())
  const physical = (bytes, now) => levels.observe(midiSamples(1, bytes)[0], 1, now)
  const virtual = (bytes, now) => levels.observePiano(midiSamples(1, bytes)[0], now)
  const input = now => levels.read(undefined, now)[0].input
  physical([144, 60, 107], 0)
  virtual([144, 60, 49], 1)
  virtual([128, 60, 0], 2)
  assert.equal(input(200), 107)
  virtual([144, 60, 49], 201)
  physical([176, 123, 0], 202)
  assert.equal(input(400), 49)
  physical([144, 60, 76], 401)
  levels.observe(undefined, 0, 402)
  assert.equal(input(600), 49)
  virtual([128, 60, 0], 601)
  assert.equal(input(602), 49, 'short strikes retain a visible peak')
  assert.equal(input(800), 0)
})

async function keyboard(t) {
  const score = new StepSequence()
  const sent = []
  const port = {
    id: 'keys',
    state: 'connected',
    async open() {},
    async close() {},
    send: bytes => sent.push(bytes),
  }
  const access = Object.assign(new EventTarget(), {
    outputs: new Map([[port.id, port]]),
  })
  const output = new MidiOutput(score)
  await output.connect(async () => access)
  await output.select(port.id)
  output.arm(1, true)
  const piano = new PianoController(score, () => 440, output)
  t.after(() => {
    piano.close()
    output.disconnect()
  })
  return { piano, score, sent, output, port }
}

test('mute and solo flush expression once, suppress both bend extremes and never leak late releases', async t => {
  const { piano, score, sent } = await keyboard(t)
  piano.note(60, 95)
  piano.bend(-8192)
  piano.cc(1, 113)
  piano.cc(64, 127)
  score.setChannel(1, { mute: true })
  assert.deepEqual(sent.splice(0), [
    [144, 60, 95],
    [224, 0, 0],
    [176, 1, 113],
    [176, 64, 127],
    [128, 60, 0],
    [176, 64, 0],
    [224, 0, 64],
    [176, 1, 0],
  ])
  for (const bend of [-8192, 0, 8191]) piano.bend(bend)
  piano.cc(1, 0)
  piano.cc(64, 0)
  piano.note(64, 99)
  score.setChannel(1, { mute: false })
  piano.note(64, 0)
  score.setChannel(2, { solo: true })
  piano.note(60, 99)
  piano.stop()
  assert.deepEqual(sent, [])
})

test('disarm releases only the old destination and does not give new ports stale key-ups', async t => {
  const { piano, output, sent } = await keyboard(t)
  output.arm(2, true)
  piano.note(60, 108)
  output.arm(2, false)
  assert.deepEqual(sent, [[144, 60, 108]])
  output.arm(1, false)
  piano.note(64, 93)
  output.arm(1, true)
  piano.note(64, 0)
  piano.note(70, 103)
  output.disconnect()
  assert.deepEqual(sent, [
    [144, 60, 108],
    [128, 60, 0],
    [144, 70, 103],
    [128, 70, 0],
  ])
})

test('failure during a strike or a disarm resets once and cannot restart the local note', async t => {
  const strikes = t.mock.method(WavePreview.prototype, 'down', () => {})
  for (const disarm of [false, true]) {
    const { piano, score, output, port } = await keyboard(t)
    insertWave(score, 1)
    Object.defineProperty(waveState(score, 1), 'audio', {
      value: [new Float32Array(1024)],
    })
    let attempts = 0,
      resets = 0
    piano.addEventListener('reset', () => resets++)
    if (disarm) piano.note(61, 94)
    port.send = () => {
      attempts++
      throw Error('port lost')
    }
    if (disarm) output.arm(1, false)
    else piano.note(62, 89)
    assert.deepEqual(output.describe(), { connected: false, armed: [] })
    assert.match(output.error, /failed/)
    assert.equal(attempts, 1)
    assert.equal(resets, 1)
    assert.equal(strikes.mock.callCount(), Number(disarm))
  }
})

test('local bypass, mute and close each silence one active preview with no idle stop traffic', async t => {
  const { piano, score, sent } = await keyboard(t)
  const stops = t.mock.method(WavePreview.prototype, 'stop', () => {})
  const strikes = t.mock.method(WavePreview.prototype, 'down', () => {})
  insertWave(score, 1)
  const state = waveState(score, 1)
  state.error = 'Missing recording'
  score.clock(101)
  score.clock(102)
  assert.equal(stops.mock.callCount(), 0)
  state.error = ''
  Object.defineProperty(state, 'audio', { value: [new Float32Array(2048)] })
  piano.note(60, 98)
  piano.cc(64, 127)
  piano.note(60, 0)
  score.editChain(1, { bypass: 'onewave', off: true })
  assert.equal(stops.mock.callCount(), 1)
  assert.deepEqual(sent.at(-1), [176, 64, 0])
  score.editChain(1, { bypass: 'onewave', off: false })
  piano.note(62, 87)
  score.setChannel(1, { mute: true })
  score.clock(103)
  assert.equal(stops.mock.callCount(), 2)
  score.setChannel(1, { mute: false })
  piano.note(65, 88)
  piano.close()
  piano.close()
  piano.note(72, 105)
  assert.deepEqual(sent.at(-1), [128, 65, 0])
  assert.equal(strikes.mock.callCount(), 3)
  assert.equal(stops.mock.callCount(), 3)
})

test('every fresh insert adopts the local program atomically and preserves recalled edits', () => {
  const previous = globalThis.document
  const program = {
    cutoff: 880,
    filter: 1,
    fm: 1,
    voices: 1,
    route1Depth: -37,
  }
  const content = encodeURIComponent(JSON.stringify(program))
  globalThis.document = {
    querySelector: key => (key === 'meta[name="one-wave-program"]' ? { content } : null),
  }
  try {
    const sequence = new StepSequence()
    const events = []
    sequence.addEventListener('chain-edited', e =>
      events.push(sequence.chain(e.detail).patches.onewave.cutoff),
    )
    for (let n = 1; n <= 16; n++) {
      insertWave(sequence, n)
      const patch = sequence.chain(n).patches.onewave
      for (const [key, value] of Object.entries(program)) assert.equal(patch[key], value)
    }
    assert.deepEqual(events, Array(16).fill(880))
    sequence.editChain(13, {
      configure: 'onewave',
      patch: { cutoff: 4800, level: 0 },
    })
    const saved = sequence.chain(13)
    const recalled = new StepSequence()
    recalled.replaceFrom(sequence)
    assert.deepEqual(recalled.chain(13), saved)
    recalled.editChain(13, { remove: 'onewave' })
    insertWave(recalled, 13)
    assert.deepEqual(recalled.chain(13), saved)
  } finally {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  }
})

test('the device state stops a held audition only on entering bypass', () => {
  const sequence = new StepSequence()
  insertWave(sequence, 16)
  const state = waveState(sequence, 16)
  let stops = 0
  state.addEventListener('stop', () => stops++)
  sequence.addEventListener('chain-edited', () => state.refresh(false))
  sequence.editChain(16, { bypass: 'onewave', off: true })
  assert.equal(stops, 1)
  sequence.editChain(16, { set: { semitones: 5 } })
  sequence.editChain(16, { bypass: 'onewave', off: false })
  assert.equal(stops, 1)
  sequence.editChain(16, { bypass: 'onewave', off: true })
  assert.equal(stops, 2)
})
