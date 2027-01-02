import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './src/sim/field-mic-design'
      export { prepareStudioBlock } from './src/audio/field/block'
      export * from './src/audio/field/room-processor'`,
    resolveDir: process.cwd(),
  },
  bundle: true, minify: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
const { prepareStudioBlock, capsules, fieldMics, fieldFrame, fieldRoomProcessor, fieldRoomSource, micKey, placement, stands } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

// At the exact centre, front left is −45°. Match its height to remove elevation.
const defaults = fieldMics.defaults
const centre = {
  ...defaults, audioFieldRigEnable: 1, audioFieldRigWet: 0, audioFieldMic1Height: 185,
  audioFieldMic1Depth: 100 * (.5 - placement(defaults, 1).depth) / .145,
}
const studio = (model, aim = -45) => ({
  ...centre, audioFieldRigResponse: 1, audioFieldMic1Model: model, audioFieldMic1Aim: aim,
})

function worklet(rate) {
  let Processor
  class Worklet {
    port = { postMessage() {} }
  }
  const register = (id, type) => {
    assert.equal(id, fieldRoomProcessor)
    Processor = type
  }
  new Function('sampleRate', 'AudioWorkletProcessor', 'registerProcessor', fieldRoomSource())(rate, Worklet, register)
  return (mix, module) => new Processor({ processorOptions: { ...fieldFrame(mix), block: module } })
}

const start = worklet(48000)
const block = () => new Float32Array(128)
const energy = pair => pair.reduce((sum, ear) => ear.reduce((s, x) => s + x * x, sum), 0)

// The first port accepts mono or stereo. The second port accepts quad.
function impulse(mix, channels = 2, input = 0, make = start) {
  const processor = make(mix)
  const ears = [new Float32Array(4096), new Float32Array(4096)]
  const tracks = Array.from({ length: channels }, block)
  const inputs = channels === 4 ? [[], tracks] : [tracks, []]
  tracks[input][0] = .03
  for (let i = 0; i < ears[0].length; i += 128) {
    assert.ok(processor.process(inputs, [ears.map(ear => ear.subarray(i, i + 128))]))
    tracks[input][0] = 0
  }
  return ears
}

function powerAt(pair, hz) {
  const step = 2 * Math.PI * hz / 48000
  let power = 0
  for (const ear of pair) {
    let re = 0, im = 0
    for (let i = 0; i < ear.length; i++) {
      re += ear[i] * Math.cos(i * step)
      im -= ear[i] * Math.sin(i * step)
    }
    power += re * re + im * im
  }
  return power
}

test('field studio response is opt-in and missing response keys retain the original signal', () => {
  assert.equal(defaults.audioFieldRigResponse, 0)
  const old = { ...centre }
  delete old.audioFieldRigResponse
  assert.ok(!fieldFrame(old).mics[0].studio)
  assert.equal(fieldFrame(studio(5)).mics[0].studio, true)
  assert.deepEqual(impulse(old), impulse(centre))
})

test('studio condenser darkens at the side independently of pickup gain in stereo and quad', () => {
  for (const channels of [2, 4]) {
    const brightness = aim => {
      const ears = impulse(studio(5, aim), channels)
      return 10 * Math.log10(powerAt(ears, 10000) / powerAt(ears, 1000))
    }
    const drop = brightness(-45) - brightness(45)
    assert.ok(Number.isFinite(drop) && drop > .25, `${channels} inputs, 10 kHz relative to 1 kHz fell ${drop} dB`)
  }
})

test('studio omni ignores aim and the ribbon retains its side null and signed rear lobe', () => {
  for (const channels of [2, 4]) {
    assert.deepEqual(impulse(studio(7), channels), impulse(studio(7, 135), channels))
    const front = impulse(studio(1), channels)
    const side = impulse(studio(1, 45), channels)
    const back = impulse(studio(1, 135), channels)
    const dot = front.reduce((sum, ear, k) => ear.reduce((s, x, i) => s + x * back[k][i], sum), 0)
    assert.ok(energy(front) > 1e-9 && energy(back) > 1e-9)
    assert.ok(energy(side) < 1e-5 * energy(front), 'side rejection exceeds 50 dB')
    assert.ok(dot < -.8 * Math.sqrt(energy(front) * energy(back)), 'rear polarity reverses')
  }
})

test('every studio capsule survives mono and rear quad impulses at common sample rates', () => {
  for (const rate of [44100, 48000, 96000]) {
    const make = worklet(rate)
    for (let model = 1; model < capsules.length; model++) {
      for (const channels of [1, 4]) {
        const mix = studio(model, channels === 1 ? -45 : 135)
        if (channels === 4) mix.audioFieldMic1Height = 65
        const ears = impulse(mix, channels, channels === 1 ? 0 : 3, make)
        const label = `${capsules[model].name} at ${rate} Hz with ${channels} inputs`
        assert.ok(energy(ears) > 1e-10, label)
        for (const ear of ears) assert.ok(ear.every(x => Number.isFinite(x) && Math.abs(x) <= 1), label)
      }
    }
  }
})

test('eight studio stands keep independent metering and bounded output under a loud quad signal', () => {
  const mix = studio(5)
  for (const n of stands) {
    mix[micKey(n, 'Model')] = n
    mix[micKey(n, 'Level')] = 6
  }
  const processor = start(mix)
  let peaks
  processor.port.postMessage = data => { peaks = data.slice() }
  const tracks = Array.from({ length: 4 }, block)
  const ears = [block(), block()]
  for (let offset = 0; offset < 4096; offset += 128) {
    for (const [k, track] of tracks.entries()) {
      for (let i = 0; i < 128; i++) track[i] = .95 * Math.sin((offset + i) * (.05 + .023 * k))
    }
    assert.ok(processor.process([[], tracks], [ears]))
    for (const ear of ears) assert.ok(ear.every(x => Number.isFinite(x) && Math.abs(x) <= 1))
  }
  assert.equal(peaks?.length, stands.length)
  assert.ok(peaks.every(p => Number.isFinite(p) && p > 0))
  assert.ok(energy(ears) > 0)
})

test('turning a studio ribbon through 180° slews through the polarity change', () => {
  const processor = start(studio(1))
  const left = Float32Array.from({ length: 128 }, (_, i) => .08 * Math.cos(2 * Math.PI * i / 128))
  const input = [[left, block()], []]
  const ears = [block(), block()]
  for (let i = 0; i < 32; i++) processor.process(input, [ears])
  const before = ears[0].slice()
  const peak = Math.max(...before.map(Math.abs))
  assert.ok(peak > .001)
  processor.port.onmessage({ data: fieldFrame(studio(1, 135)) })
  let previous = before.at(-1), jump = 0
  for (let i = 0; i < 48; i++) {
    processor.process(input, [ears])
    for (const value of ears[0]) {
      jump = Math.max(jump, Math.abs(value - previous))
      previous = value
    }
  }
  assert.ok(jump < .2 * peak, `largest step ${jump}, tone peak ${peak}`)
  assert.ok(before.reduce((s, x, i) => s + x * ears[0][i], 0) < 0, 'the turn reached the rear lobe')
})

test('each direction is shaded separately before the two ears are summed', () => {
  // Rotate 90° with both front channels present. The same wideband input
  // is on-axis in one ear and lateral in the other. Swap ears by turning.
  for (const aim of [-45, 45]) {
    const ears = impulse(studio(5, aim), 1)
    const top = ch => 10 * Math.log10(powerAt([ears[ch]], 8000) / powerAt([ears[ch]], 1000))
    const front = aim < 0 ? 0 : 1
    assert.ok(top(front) - top(1 - front) > 3)
  }
})

test('ribbon proximity adds low end over the rail movement while the omni stays unchanged', () => {
  const slope = (model, response) => {
    const balance = rail => {
      const ears = impulse({ ...defaults, audioFieldMic1Model: model, audioFieldRigWet: 0,
        audioFieldRigResponse: response, audioFieldMic1Rail: rail })
      return 10 * Math.log10(powerAt(ears, 64) / powerAt(ears, 1000))
    }
    return balance(2) - balance(0)
  }
  assert.ok(slope(1, 1) > slope(1, 0) + 1)
  assert.ok(Math.abs(slope(7, 1) - slope(7, 0)) < 1e-5)
})

test('response changes settle back to the same signal with no residual from the last take', () => {
  const classic = { ...studio(2), audioFieldRigResponse: 0 }
  const processor = start(classic), other = start(classic)
  const ears = [block(), block()], ref = [block(), block()]
  const sine = Float32Array.from({ length: 128 }, (_, i) => .23 * Math.cos(2 * Math.PI * i / 128))
  const input = [[sine, block()], []]
  let last = 0, jump = 0
  for (let i = 0; i < 240; i++) {
    if (i === 16) processor.port.onmessage({ data: fieldFrame(studio(2)) })
    if (i === 64) processor.port.onmessage({ data: fieldFrame(classic) })
    processor.process(input, [ears])
    other.process(input, [ref])
    for (const x of ears[0]) {
      if (i > 8) jump = Math.max(jump, Math.abs(x - last))
      last = x
    }
  }
  assert.ok(jump < .025, 'largest sample step ' + jump)
  for (const ch of [0, 1]) assert.ok(ears[ch].every((x, i) => Math.abs(x - ref[ch][i]) < 1e-6))
  const silence = [[block(), block()], []]
  for (let i = 0; i < 180; i++) processor.process(silence, [ears])
  processor.port.onmessage({ data: fieldFrame(studio(2)) })
  processor.process(silence, [ears])
  assert.ok(energy(ears) < 1e-18)
})

test('Studio pan suppresses the sidebands of a 16-sample gain staircase', async () => {
  // Pan a 250 Hz tone to alternate ears every 64 ms for four pan cycles.
  // A gain held for 16 samples has images around 48000 / 16 = 3000 Hz.
  // Measure the last full cycle so the switch and carrier land on exact bins.
  const n = 6144, rate = 48000, modulation = rate / n
  const input = Float32Array.from({ length: n }, (_, i) => .25 * Math.sin(2 * Math.PI * 250 * i / rate))
  const left = { ...studio(7), audioFieldMic1Pan: -100 }
  const frames = [fieldFrame(left), fieldFrame({ ...left, audioFieldMic1Pan: 100 })]
  const module = await prepareStudioBlock()
  for (const implementation of [undefined, module]) {
    const host = start(left, implementation)
    const signal = new Float32Array(n), silent = block(), other = block()
    for (let cycle = 0; cycle < 4; cycle++) {
      for (let i = 0; i < n; i += 128) {
        if (i === 0 || i === n / 2) host.port.onmessage({ data: frames[i ? 1 : 0] })
        host.process([[input.subarray(i, i + 128), silent], []], [[signal.subarray(i, i + 128), other]])
      }
    }
    const carrier = powerAt([signal], 250)
    assert.ok(carrier > 1)
    assert.ok(powerAt([signal], 250 + modulation) > .01 * carrier, 'pan must actually move')
    for (const centre of [2750, 3250]) for (const side of [-modulation, modulation]) {
      const image = powerAt([signal], centre + side)
      assert.ok(image < 1e-9 * carrier, 'pan image at ' + (centre + side) + ' Hz exceeds −90 dBc')
    }
  }
})

test('live Studio edits stay in Wasm, including a room change halfway through a turn', async () => {
  const mix = { ...studio(1), audioFieldMic8Model: 5, audioFieldMic8Send: 50 }
  const fast = start(mix, await prepareStudioBlock()), ref = start(mix)
  const wave = Float32Array.from({ length: 128 }, (_, i) => .2 * Math.sin(2 * Math.PI * i / 128))
  const data = [[wave, block()], []]
  const a = [block(), block()], b = [block(), block()]
  let hits = 0
  const process = fast.block.process
  fast.block.process = (...args) => {
    const hit = process(...args)
    if (hit) hits++
    return hit
  }
  // Exercise a desk with no meter watcher, then resume reading the peaks.
  fast.remaining = ref.remaining = 0
  for (let i = 0; i < 240; i++) {
    if (i === 0 || i === 25) mix.audioFieldMic1Aim = i === 0 ? 135 : 12
    if (i === 4) mix.audioFieldRigWet = 30
    if (i === 7) mix.audioFieldMic8Pan = 85
    if ([0, 4, 7, 9, 25].includes(i)) {
      for (const host of [ref, fast]) host.port.onmessage({ data: fieldFrame(mix) })
    }
    if (i === 230) for (const host of [ref, fast]) host.port.onmessage({ data: 'watch' })
    ref.process(data, [a])
    fast.process(data, [b])
    assert.deepEqual(b, a)
    assert.deepEqual(fast.peaks, ref.peaks)
  }
  assert.equal(hits, 240)
  assert.equal(fast.m[0].edits[0], 0, 'the unattended ramp finished')
  assert.equal(fast.m[7].edits[0], 0)
  assert.ok(fast.peaks[7] > 0)
})

test('Wasm and JS share filter history through edits, metering and variable block sizes', async () => {
  const module = await prepareStudioBlock()
  assert.ok(module instanceof WebAssembly.Module)
  assert.equal(await prepareStudioBlock(), module)
  for (const rate of [44100, 48000, 96000]) {
    const make = worklet(rate)
    const mix = { ...studio(2), audioFieldRigWet: 36 }
    for (const [i, model] of [2, 1, 4, 3, 6, 7, 9, 13].entries()) {
      mix[micKey(i + 1, 'Model')] = model
      mix[micKey(i + 1, 'Send')] = 40
    }
    const js = make(mix)
    const fast = make(mix, module)
    assert.ok(fast.block)
    let calls = 0
    const render = fast.block.process
    fast.block.process = (...args) => {
      const used = render(...args)
      if (used) calls++
      return used
    }
    function edit(patch) {
      Object.assign(mix, patch)
      for (const host of [js, fast]) host.port.onmessage({ data: fieldFrame(mix) })
    }
    let cursor = 0
    function compare(channels, count, frames = 128) {
      const input = Array.from({ length: channels }, () => new Float32Array(frames))
      const bus = channels === 4 ? [[], input] : [input, []]
      const pair = () => [new Float32Array(frames), new Float32Array(frames)]
      const a = pair(), b = pair()
      let delta = 0
      for (let i = 0; i < count; i++) {
        for (let j = 0; j < frames; j++, cursor++)
          for (let c = 0; c < channels; c++) input[c][j] = .17 * Math.sin((.051 + .19 * c) * cursor)
        js.process(bus, [a])
        fast.process(bus, [b])
        for (let c = 0; c < 2; c++)
          for (let j = 0; j < frames; j++) delta = Math.max(delta, Math.abs(a[c][j] - b[c][j]))
        for (let j = 0; j < 8; j++) delta = Math.max(delta, Math.abs(js.peaks[j] - fast.peaks[j]))
      }
      assert.ok(delta < 2e-6, rate + ' Hz, peak sample or meter difference ' + delta)
    }
    compare(1, 3)
    compare(4, 4)
    compare(2, 2, 64)
    compare(2, 2, 256)
    assert.equal(calls, 7)
    edit({ audioFieldMic2Aim: 53, audioFieldMic4Mute: 1 })
    compare(2, Math.ceil(rate / 256) + 8)
    assert.ok(calls > 7)
    const beforePair = calls
    edit({ audioFieldMic1Model: 12, audioFieldMic1Width: 100 })
    compare(4, Math.ceil(rate / 256) + 4)
    assert.equal(calls, beforePair, 'head shadow stays in JS')
    edit({ audioFieldRigResponse: 0 })
    compare(1, 8)
    assert.equal(calls, beforePair)
  }
})

test('an unusable compiled module leaves the JavaScript desk available', () => {
  const original = start(studio(2)), fallback = start(studio(2), {})
  assert.equal(fallback.block, undefined)
  const wave = block()
  wave[0] = .26
  const a = [block(), block()], b = [block(), block()]
  original.process([[wave], []], [a])
  fallback.process([[wave], []], [b])
  assert.ok(energy(a) > 0)
  assert.deepEqual(b, a)
})
