import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { audioStimuli } from './audio-stimuli.mjs'
import { policy } from '../build/sdk-check.mjs'

// A clean checkout has no installed Studio, so resolve its public names to source.
const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/waterfall-core/sdk'), manifest('packages/waterfall-core/src'))
const alias = Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)]))

// Use the published Music subpaths, with no Studio resolver or browser globals.
const result = await build({
  stdin: {
    resolveDir: resolve('packages/waterfall-core/music'),
    contents: `
      export * from '@waterfallmusic/sdk/guitar/index'
      export { arrange, stands, fitMic, nudgeMic } from '@waterfallmusic/sdk/guitar/field-mic-design'
      export { micDesk } from '@waterfallmusic/sdk/guitar/mics'
      export { captures } from '@waterfallmusic/sdk/guitar/captures'
      export { StepSequence } from '@waterfallmusic/sdk/sequence'
      export { editMidiChain } from '@waterfallmusic/sdk/midi-effects'
      export { deviceBank, defaultsFor, patchFor } from '@waterfallmusic/sdk/devices/bank'
      export { renderDevices } from '@waterfallmusic/sdk/devices/audio'
    `,
  },
  banner: {
    js: `class AudioBuffer {
      constructor({length}) { this.data = [new Float32Array(length), new Float32Array(length)] }
      getChannelData(n) { return this.data[n] }
    }`,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  metafile: true,
})
const sdk = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))
const { guitarDevices, guitarBypassed, createProcessor, StepSequence, renderDevices } = sdk
const ids = ['pedal', 'amp', 'cabinet']
const prefixes = { pedal: 'audioPedal', amp: 'audioAmp', cabinet: 'audioCab' }
const signal = (n, phase) => Float32Array.from({ length: n }, (_, i) => 0.14 * Math.sin(i * phase))
const pair = (n = 1031) => [signal(n, 0.07), signal(n, 0.21)]

// Their faces take drags and arrow keys through two parts of the core SDK.
const hands = ['packages/waterfall-core/src/controls/pointer-hold.ts', 'packages/waterfall-core/src/controls/slide-key.ts']
test('Music registers three independent guitar stages with no editor, Studio or audio loader', async () => {
  const files = Object.keys(result.metafile.inputs).map(path => path.replaceAll('\\', '/'))
  assert.ok(files.some(path => path.endsWith('/guitar/devices.ts')))
  // The stereo tube solver uses the public, in-memory Wasm loader.
  // Allow only that export and apply the same no-I/O check to it.
  const kernel = targets.get('@waterfallsim/sdk/audio/kernel')
  assert.equal(kernel, 'packages/waterfall-core/src/audio/kernel.ts')
  assert.ok(files.includes(kernel))
  for (const path of files) {
    if (path === '<stdin>' || hands.includes(path)) continue
    if (path !== kernel) assert.match(path, /^packages\/waterfall-core\/music\/waterfallmusic\//)
    assert.doesNotMatch(path, /\/guitar\/(?:face|placement|mic-drawings)\.ts$|\/faces\//)
    if (path === kernel || path.includes('/guitar/')) {
      assert.doesNotMatch(
        await readFile(path, 'utf8'),
        /\b(?:fetch|import|decodeAudioData)\s*\(|\b(?:FileReader|XMLHttpRequest|WebSocket)\b|\.(?:wav|mp3|ogg)\b/i,
        path,
      )
    }
  }
  assert.deepEqual(guitarDevices.map(d => d.id), ids)
  const controls = new Set()
  for (const device of guitarDevices) {
    assert.equal(sdk.deviceBank.get(device.id), device)
    assert.equal(device.kind, 'effect')
    assert.equal(guitarBypassed(device.id), false)
    assert.equal(guitarBypassed(device.id, sdk.defaultsFor(device)), false)
    for (const { key, choices, min, max } of device.dials) {
      assert.ok(!controls.has(key) && key.startsWith(prefixes[device.id]), key)
      assert.doesNotMatch(key, /tempo|tuning|swing|transport|playback/i)
      if (choices) assert.equal(choices.length, max - min + 1, key)
      if (key.endsWith('Quality')) assert.deepEqual(choices, ['Matched', 'High', 'Linear'])
      if (key === 'audioAmpOutputModel') assert.deepEqual(choices, ['Standard', 'Reactive'])
      if (key === 'audioAmpInput') assert.deepEqual(choices, ['Coupled', 'Direct'])
      controls.add(key)
    }
  }
  assert.equal(controls.size, 153)
  assert.equal(guitarBypassed('other', { audioAmpMix: 0 }), false)
  assert.equal(guitarBypassed('amp', { audioPedalBypass: 1 }), false)
  assert.throws(() => createProcessor('Amp', { audioAmpPower: 1.5 }, 48000), RangeError)
  assert.throws(() => createProcessor('Cabinet', { audioCabCapture: -1 }, 48000), RangeError)
  assert.throws(() => createProcessor('Cabinet', { audioCabMic8Model: 14 }, 48000), RangeError)
  assert.throws(() => createProcessor('Cabinet', { audioCabMic5Rail: 0.5 }, 48000), RangeError)
  assert.throws(() => createProcessor('Pedal', { audioPedalGain: NaN }, 48000), RangeError)
})

test('hot guitar settings keep 1 dB of headroom on the lab sweep without changing the circuit', () => {
  const before = new Map([['Copper wire', -3], ['Bottle green', -6], ['Studio twelve', -3], ['Back wall', -3]])
  for (const rate of [44100, 48000, 96000]) {
    const signal = audioStimuli(rate, 128 * Math.ceil(2 * rate / 128)).map(x => x.map(v => .4 * v))
    let count = 0
    for (const d of guitarDevices) for (const { name, patch } of d.presets) {
      if (!before.has(name)) continue
      const trim = `${prefixes[d.id]}Trim`
      if (name === 'Copper wire' || name === 'Studio twelve') assert.equal(sdk.defaultsFor(d)[trim], patch[trim])
      const play = settings => {
        const [left, right] = signal.map(x => x.slice())
        d.render(settings, { left, right, rate })
        return [left, right]
      }
      const saved = { ...patch, [trim]: before.get(name) }
      if (rate === 48000) {
        const sequence = new StepSequence()
        sequence.editChain(4, { add: d.id })
        sequence.editChain(4, { configure: d.id, patch: saved })
        const copy = new StepSequence()
        copy.setChain(4, JSON.parse(JSON.stringify(sequence.chain(4))))
        assert.deepEqual(copy.chain(4).patches[d.id], sdk.patchFor(d, saved), name)
      }
      const a = play(saved)
      const b = play(patch)
      const gain = 10 ** ((patch[trim] - before.get(name)) / 20)
      for (const [c, x] of b.entries()) {
        assert.ok(x.some(v => Math.abs(v) > .01), name)
        assert.ok(x.every(v => Math.abs(v) <= 10 ** (-1 / 20)), `${name} at ${rate}`)
        assert.ok(x.every((v, i) => Math.abs(v - a[c][i] * gain) < 2e-6), `${name} changed shape`)
      }
      count++
    }
    assert.equal(count, before.size)
  }
})

test('all 23 factory programs recall exactly and preserve bypass, mix and stereo controls', () => {
  const sequence = new StepSequence()
  const render = (d, patch) => {
    const [left, right] = pair()
    d.render(patch, { left, right, rate: 48000 })
    return [left, right]
  }
  let count = 0
  for (const d of guitarDevices) {
    const prefix = prefixes[d.id]
    sequence.editChain(4, { add: d.id })
    const saved = { [prefix + 'Bypass']: 1, [prefix + 'Mix']: 37 }
    if (d.id !== 'pedal') saved[prefix + 'Mono'] = 1
    sequence.editChain(4, { configure: d.id, patch: saved })
    for (const { name, patch } of d.presets) {
      sequence.editChain(4, { configure: d.id, patch })
      const recalled = sequence.chain(4).patches[d.id]
      for (const [k, value] of Object.entries(saved)) assert.equal(recalled[k], value, name)
      const output = render(d, patch)
      for (const data of output) {
        assert.ok(data.every(Number.isFinite), name)
        assert.ok(data.some(x => Math.abs(x) > 1e-6), name)
      }
      const full = sdk.patchFor(d, JSON.parse(JSON.stringify(patch)))
      assert.deepEqual(render(d, full), output, name)
      count++
    }
  }
  assert.equal(count, 23)
})

for (const d of guitarDevices) {
  const prefix = prefixes[d.id]
  const dry = [{ [prefix + 'Bypass']: 1 }, { [prefix + 'Mix']: 0 }]
  test(d.title + ' keeps stereo and block histories independent at all three rates', () => {
    for (const rate of [44100, 48000, 96000]) {
      const [left, right] = pair()
      const silent = new Float32Array(left.length)
      createProcessor(d.title, {}, rate).process(left, silent)
      assert.ok(silent.every(x => x === 0))
      const [a, b] = pair()
      assert.ok(left.some((x, i) => Math.abs(x - a[i]) > 1e-5))
      const stream = createProcessor(d.title, {}, rate)
      for (let i = 0; i < a.length; i += 73) stream.process(a.subarray(i, i + 73), b.subarray(i, i + 73))
      assert.deepEqual(a, left)
      for (const patch of dry) {
        assert.equal(guitarBypassed(d.id, patch), true)
        const [x, y] = pair()
        d.render(patch, { rate, left: x, right: y })
        assert.deepEqual([x, y], pair())
      }
      if (d.id !== 'pedal') {
        const [x] = pair()
        const y = x.map(v => -v)
        createProcessor(d.title, { [prefix + 'Mono']: 1 }, rate).process(x, y)
        assert.ok(x.every(v => v === 0) && y.every(v => v === 0))
      }
      assert.ok(b.some((x, i) => x !== right[i]))
    }
  })

  test(d.title + ' bypass or zero Mix leaves the entire loop untouched, including the last 8 ms', () => {
    const sequence = new StepSequence()
    sequence.clock(120, 16)
    sequence.editChain(4, { add: d.id })
    const song = { sequence, receiver: { tuning: 440 } }
    const input = pair(96000)
    input[0].fill(0.25, -384)
    input[1].fill(-0.5, -384)
    const original = input.map(a => a.slice())
    const part = { source: 'Wf33', channel: 4, buffer: { getChannelData: n => input[n] } }
    for (const patch of [{}, ...dry]) {
      sequence.editChain(4, { bypass: d.id, off: !Object.keys(patch).length })
      sequence.editChain(4, { configure: d.id, patch: { ...sdk.defaultsFor(d), ...patch } })
      const parts = renderDevices(song, song, [part], true)
      assert.equal(parts.length, 1)
      assert.equal(parts[0].buffer.getChannelData(0).at(-1), 0.25)
      assert.equal(parts[0].buffer.getChannelData(1).at(-1), -0.5)
      for (const n of [0, 1]) assert.deepEqual(parts[0].buffer.getChannelData(n), original[n])
    }
  })
}

test('measured cabinets convolve the input and never introduce a separate sound', () => {
  assert.equal(sdk.captures.length, 5)
  for (const [i, capture] of sdk.captures.entries()) {
    const patch = { audioCabCapture: i + 1, audioCabRoom: 0, audioCabMotion: 0, audioCabTrim: 0 }
    const left = new Float32Array(2600)
    const right = left.slice()
    left[0] = 1
    createProcessor('Cabinet', patch, 48000).process(left, right)
    assert.ok(left.every((v, k) => Math.abs(v - (capture.samples[k] ?? 0) / 32768) < 1e-7))
    assert.ok(right.every(v => v === 0))
  }
})

test('a rig follows channel order and survives recall without changing simultaneous notes or another channel', () => {
  const sequence = new StepSequence()
  sequence.clock(240, 1)
  sequence.setTrack(6, { channel: 4 })
  sequence.setStep(4, 1, { note: 53, velocity: 84, gate: 81 })
  sequence.setStep(6, 1, { note: 54, velocity: 97, gate: 21 })
  sequence.setStep(5, 1, { note: 53, velocity: 70, gate: 96 })
  const before = sequence.messages()
  assert.deepEqual(before.filter(e => e.bytes[0] === 0x93).map(e => e.seconds), [0, 0])
  assert.deepEqual(before.filter(e => e.bytes[0] === 0x83).map(e => e.bytes[1]), [54, 53])
  const neighbor = sequence.chain(5)
  const chain = sdk.addGuitarRig(sequence.chain(4), sdk.editMidiChain)
  assert.deepEqual(chain.order, ids)
  sequence.setChain(4, chain)
  assert.equal(sdk.addGuitarRig(sequence.chain(4), sdk.editMidiChain), undefined)
  sequence.editChain(4, { configure: 'amp', patch: { audioAmpGrid: 15 } })
  const song = { sequence, receiver: { tuning: 440 } }
  const inputs = pair(Math.ceil(sequence.seconds * 48000))
  const part = channel => ({ channel, source: 'Wf33', buffer: { getChannelData: n => inputs[n] } })
  const render = () => {
    const parts = renderDevices(song, song, [part(4), part(5)])
    assert.equal(parts.length, 2)
    const buffer = n => parts.find(p => p.channel === n).buffer
    for (const n of [0, 1]) assert.deepEqual(buffer(5).getChannelData(n), inputs[n])
    return buffer(4).getChannelData(0)
  }
  const saved = JSON.stringify(sequence.chain(4))
  const output = render()
  assert.ok(output.some((x, i) => x !== inputs[0][i]))
  sequence.editChain(4, { move: 'cabinet', to: 0 })
  assert.ok(render().some((x, i) => x !== output[i]))
  sequence.editChain(4, { remove: 'amp' })
  assert.equal(sdk.addGuitarRig(sequence.chain(4), sdk.editMidiChain), undefined)
  sequence.editChain(4, { add: 'amp' })
  assert.equal(sequence.chain(4).patches.amp.audioAmpGrid, 15)
  sequence.setChain(4, JSON.parse(saved))
  assert.deepEqual(render(), output)
  assert.deepEqual(sequence.chain(5), neighbor)
  assert.deepEqual(sequence.messages(), before)
})

function play(effect, patch, length = 1537) {
  const channels = pair(length)
  createProcessor(effect, patch, 48000).process(...channels)
  return channels
}

test('a second close mic uses its chosen response only when blended in', () => {
  const patch = { audioCabCapture: 1, audioCabSecond: 5, audioCabRoom: 0 }
  assert.deepEqual(play('Cabinet', patch), play('Cabinet', { ...patch, audioCabSecond: 0 }))
  const second = play('Cabinet', { ...patch, audioCabBlend: 100 })
  const reference = play('Cabinet', { audioCabCapture: 5, audioCabRoom: 0 })
  for (const side of [0, 1])
    assert.ok(second[side].every((v, i) => Math.abs(v - reference[side][i]) < 1e-7))
})

test('the pedal input and paired tube sockets change only their active stages', () => {
  const pedal = audioPedalValve => play('Pedal', { audioPedalValve })
  assert.notDeepEqual(pedal(0), pedal(1))
  assert.notDeepEqual(pedal(1), pedal(2))
  const amp = patch => play('Amp', patch)
  assert.deepEqual(amp({}), amp({ audioAmpPreamp: 1 }))
  for (const audioAmpCircuit of [0, 1, 2, 3, 4]) {
    const pair = { audioAmpCircuit, audioAmpPreamp: 2 }
    const matched = amp(pair)
    assert.deepEqual(matched, amp({ ...pair, audioAmpValve2: 1 }))
    assert.notDeepEqual(matched, amp({ ...pair, audioAmpValve2: 2 }))
    assert.deepEqual(amp({ audioAmpCircuit }), amp({ audioAmpCircuit, audioAmpValve2: 2 }))
  }
})

test('all 13 capsule models work on each of the eight independent stands', () => {
  const { stands, capsuleNames, standKey, micDesk, deskPatch, arrange } = sdk
  assert.equal(stands.length, 8)
  assert.equal(capsuleNames.length, 14) // Off plus 13 capsules
  const [a, b] = pair(256)
  for (const n of stands) {
    for (let model = 1; model < capsuleNames.length; model++) {
      const patch = {
        ...deskPatch(arrange(5)),
        [standKey(n, 'Model')]: model,
        [standKey(n, 'Aim')]: n * 10 - 35,
        [standKey(n, 'Across')]: n * 11,
        [standKey(n, 'Tilt')]: -17,
        audioCabSolo: n,
        audioCabRoom: 0,
      }
      const desk = micDesk(48000, patch)
      let peak = 0
      for (let i = 0; i < a.length; i++) {
        desk.tick(a[i], b[i])
        peak = Math.max(peak, Math.abs(desk.left), Math.abs(desk.right))
      }
      assert.ok(Number.isFinite(peak) && peak > 1e-6, 'stand ' + n + ' ' + capsuleNames[model])
    }
  }
})

test('Cabinet cleans malformed input before both speaker and microphone histories', () => {
  const input = pair(513)
  input[0][127] = NaN
  input[1][128] = Infinity
  input[0][234] = -Infinity
  const clean = input.map(line => line.map(x => Number.isFinite(x) ? x : 0))
  function process(patch, source, size) {
    const channels = source.map(line => line.slice())
    const cabinet = createProcessor('Cabinet', patch, 48000)
    for (let i = 0; i < channels[0].length; i += size)
      cabinet.process(...channels.map(line => line.subarray(i, i + size)))
    return channels
  }
  for (const audioCabCapture of [0, 1, sdk.fieldCapture]) {
    for (const audioCabResponse of [0, 1]) {
      for (const audioCabMotion of [0, 55]) {
        for (const audioCabMix of [50, 100]) {
          const patch = { audioCabCapture, audioCabResponse, audioCabMotion, audioCabMix }
          const expected = process(patch, clean, 513)
          assert.ok(expected.every(line => line.every(Number.isFinite)))
          for (const size of [117, 513]) assert.deepEqual(process(patch, input, size), expected)
        }
      }
    }
  }
  for (const dry of [{ audioCabBypass: 1 }, { audioCabMix: 0 }])
    assert.deepEqual(process({ ...dry, audioCabCapture: sdk.fieldCapture }, input, 117), input)
})

test('Cabinet writes a shared mono destination once, after pan and dry blend', () => {
  const input = signal(513, 0.07)
  const frame = (patch, left, right) => sdk.renderEffect('Cabinet', patch, { left, right, rate: 48000 })
  const desk = { audioCabCapture: sdk.fieldCapture, audioCabSolo: 1, audioCabMic1Model: 5, audioCabRoom: 0 }
  for (const audioCabMic1Pan of [-100, 0, 100]) {
    for (const audioCabMix of [50, 100]) {
      for (const audioCabResponse of [0, 1]) {
        const patch = { ...desk, audioCabMic1Pan, audioCabMix, audioCabResponse }
        // Two adjacent channels in one allocation still count as stereo.
        const storage = new Float32Array(2 * input.length)
        const left = storage.subarray(0, input.length)
        const right = storage.subarray(input.length)
        left.set(input)
        right.set(input)
        frame(patch, left, right)
        if (audioCabMic1Pan) assert.notDeepEqual(left, right)
        const mono = left.map((x, i) => (x + right[i]) * 0.5)
        assert.ok(mono.some(x => Math.abs(x) > 1e-6))
        for (const view of [false, true]) {
          const output = new Float32Array(input.length + 8).fill(1)
          const shared = output.subarray(4, -4)
          shared.set(input)
          frame(patch, shared, view ? shared.subarray() : shared)
          // Stereo rounds each ear separately. Mono rounds the sum once.
          for (let i = 0; i < input.length; i++) assert.ok(Math.abs(shared[i] - mono[i]) < 1e-7)
          assert.equal(output[3], 1)
          assert.equal(output.at(-4), 1)
        }
      }
    }
  }
  const before = input.slice()
  const processor = createProcessor('Cabinet', desk, 48000)
  const a = input.subarray(0, -1)
  const b = input.subarray(1)
  assert.throws(() => processor.process(a, b), /Overlapping Cabinet/)
  assert.throws(() => processor.process(b, a), /Overlapping Cabinet/)
  // A short chunk can look disjoint while the full phrase overlaps.
  const phrase = { left: input.subarray(0, 300), right: input.subarray(200, 500), rate: 48000 }
  assert.throws(() => sdk.beginPhrase('Cabinet', desk, phrase), /Overlapping Cabinet/)
  sdk.renderEffect('Cabinet', { ...desk, audioCabBypass: 1 }, phrase)
  assert.deepEqual(input, before)
})

test('a rejected Cabinet overlap leaves streaming mono and its filter history untouched', () => {
  const patch = {
    audioCabCapture: sdk.fieldCapture, audioCabSolo: 1, audioCabMic1Model: 5,
    audioCabMic1Pan: -100, audioCabResponse: 1, audioCabRoom: 0, audioCabMix: 100,
  }
  const mono = signal(513, 0.07)
  const a = mono.slice(), b = mono.slice()
  const stream = createProcessor('Cabinet', patch, 48000)
  assert.throws(() => stream.process(mono.subarray(1), mono.subarray(0, -1)), /Overlapping Cabinet/)
  const reference = createProcessor('Cabinet', patch, 48000)
  reference.process(a, b)
  assert.ok(a.some(x => Math.abs(x) > 1e-6))
  for (let i = 0; i < mono.length; i += 117) {
    const chunk = mono.subarray(i, i + 117)
    stream.process(chunk, chunk.subarray())
  }
  for (let i = 0; i < mono.length; i++) assert.ok(Math.abs(mono[i] - 0.5 * (a[i] + b[i])) < 1e-7)
})

test('eight stands preserve block timing, solo, mute, position and channel patch recall', () => {
  const { standKey, deskPatch, deskMix, arrange, fieldCapture, stands, fitMic, nudgeMic } = sdk
  const patch = { ...deskPatch(arrange(5)), audioCabCapture: fieldCapture }
  const whole = play('Cabinet', patch, 4096)
  const split = pair(4096)
  const stream = createProcessor('Cabinet', JSON.parse(JSON.stringify(patch)), 48000)
  for (let i = 0; i < split[0].length; i += 117)
    stream.process(...split.map(ch => ch.subarray(i, i + 117)))
  assert.deepEqual(split, whole)
  const muted = { ...patch }
  for (const n of stands) muted[standKey(n, 'Mute')] = 1
  for (const data of play('Cabinet', muted)) assert.ok(data.every(x => x === 0))
  const solo = { ...muted, audioCabSolo: 8 }
  assert.deepEqual(play('Cabinet', solo), play('Cabinet', { ...patch, audioCabSolo: 8 }))
  assert.notDeepEqual(play('Cabinet', solo), play('Cabinet', muted))
  const moved = { ...solo, ...deskPatch(nudgeMic(deskMix(solo), 8, 1, 0)) }
  assert.equal(moved.audioCabMic8Across, solo.audioCabMic8Across + 1)
  assert.notDeepEqual(play('Cabinet', solo), play('Cabinet', moved))
  assert.deepEqual(deskPatch(fitMic(deskMix(solo), 8, 0)), { audioCabMic8Model: 0, audioCabSolo: 0 })
  const sequence = new StepSequence()
  sequence.editChain(4, { add: 'cabinet' })
  sequence.editChain(4, { configure: 'cabinet', patch: moved })
  const copy = new StepSequence()
  copy.setChain(4, JSON.parse(JSON.stringify(sequence.chain(4))))
  const recalled = copy.chain(4).patches.cabinet
  assert.ok(Object.keys(recalled).every(k => k.startsWith('audioCab')))
  assert.deepEqual(play('Cabinet', recalled), play('Cabinet', moved))
  for (const dry of [{ audioCabBypass: 1 }, { audioCabMix: 0 }])
    assert.deepEqual(play('Cabinet', { ...moved, ...dry }), pair(1537))
})

test('the guitar rack keeps repeated switch and trim edits before its next redraw', async t => {
  const { panel } = await import('./midi/device-panel.mjs')
  const { rack, row, window } = await panel(t, 1, 'chain:pedal')
  const face = rack.querySelector('music-guitar')
  await face.updateComplete
  const sub = face.shadowRoot.querySelector('[data-setting="audioPedalSub"]')
  const trim = face.shadowRoot.querySelector('[data-setting="audioPedalTrim"] input[type=number]')
  const read = () => row().settings.read()
  const original = read().audioPedalTrim
  sub.click()
  assert.equal(read().audioPedalSub, 1)
  sub.click()
  assert.equal(read().audioPedalSub, 0)
  for (const value of [-5, original]) {
    trim.value = String(value)
    trim.dispatchEvent(new window.Event('change', { bubbles: true }))
    assert.equal(read().audioPedalTrim, value)
  }
})

test('the cabinet editor registers on demand and keeps two microphone layouts separate', async t => {
  const { JSDOM } = await import('jsdom')
  const { Script } = await import('node:vm')
  const dom = new JSDOM('<!doctype html><main></main><aside></aside>', { runScripts: 'outside-only' })
  t.after(() => dom.window.close())
  const { customElements, document, Event } = dom.window
  const ui = await build({
    stdin: {
      resolveDir: resolve('packages/waterfall-core/music'),
      contents: `export { registerGuitar } from '@waterfallmusic/sdk/guitar/face'`,
    },
    alias,
    platform: 'browser', bundle: true, write: false, format: 'iife', globalName: 'ui',
  })
  const { registerGuitar } = new Script(ui.outputFiles[0].text + '\nui').runInContext(dom.getInternalVMContext())
  assert.equal(customElements.get('music-guitar'), undefined)
  assert.equal(customElements.get('music-mics'), undefined)
  registerGuitar()
  registerGuitar()
  const hosts = [...document.body.children].map(root => {
    const node = document.createElement('music-guitar')
    node.effect = 'Cabinet'
    node.patch = { audioCabCapture: sdk.fieldCapture }
    node.change = values => { node.patch = { ...node.patch, ...values } }
    root.append(node)
    return node
  })
  const mics = async node => {
    await node.updateComplete
    const panel = node.shadowRoot.querySelector('music-mics')
    await panel.updateComplete
    return panel.shadowRoot
  }
  const [first, second] = await Promise.all(hosts.map(mics))
  const response = node => node.shadowRoot.querySelector('button[data-setting="audioCabResponse"]')
  assert.equal(response(hosts[0]).getAttribute('aria-checked'), 'false')
  response(hosts[0]).click()
  await mics(hosts[0])
  assert.equal(hosts[0].patch.audioCabResponse, 1)
  const menu = first.querySelector('select[aria-label="Mic layout"]')
  menu.value = '5'
  menu.dispatchEvent(new Event('change', { bubbles: true }))
  await mics(hosts[0])
  assert.equal(first.querySelectorAll('button.pin').length, 8)
  assert.equal(second.querySelectorAll('button.pin').length, 2)
  assert.equal(hosts[1].patch.audioCabMic8Model, undefined)
  assert.equal(response(hosts[0]).getAttribute('aria-checked'), 'true')
  assert.equal(response(hosts[1]).getAttribute('aria-checked'), 'false')
  assert.equal(hosts[1].patch.audioCabResponse, undefined)
  const previous = hosts[0].patch
  hosts[0].remove()
  menu.value = '0'
  menu.dispatchEvent(new Event('change', { bubbles: true }))
  assert.equal(hosts[0].patch, previous)
})

test('Linear mixes the original dry frames with the aligned wet path on Pedal and Amp', () => {
  for (const title of ['Pedal', 'Amp']) for (const rate of [44100, 48000, 96000]) {
    const dry = [new Float32Array(512), new Float32Array(512)]
    dry[0][0] = 0.8
    dry[1][97] = -0.4
    dry[1][511] = 0.27
    const process = mix => {
      const [left, right] = dry.map(line => line.slice())
      const patch = { ['audio' + title + 'Mix']: mix, ['audio' + title + 'Quality']: 2 }
      sdk.renderEffect(title, patch, { left, right, rate })
      return [left, right]
    }
    const wet = process(100)
    for (const mix of [1, 35, 80]) {
      const out = process(mix)
      for (const ch of [0, 1]) {
        const target = dry[ch].map((v, i) => v + (wet[ch][i] - v) * mix / 100)
        assert.ok(out[ch].every((v, i) => Math.abs(v - target[i]) < 1e-6), [title, rate, mix, ch].join(' '))
      }
    }
  }
})

test('Amp and Pedal use the same phase-matched default for inserts, partial patches and the SDK', () => {
  for (const d of guitarDevices.slice(0, 2)) {
    const prefix = prefixes[d.id]
    const quality = `${prefix}Quality`
    const recovery = `${prefix}Recovery`
    const sequence = new StepSequence()
    sequence.editChain(4, { add: d.id })
    const first = sequence.chain(4)
    assert.equal(first.patches[d.id][quality], 0)
    const partial = { [`${prefix}Mix`]: 50, [`${prefix}Valve`]: 1 }
    first.patches[d.id] = partial
    sequence.setChain(4, first)
    const patch = () => sequence.chain(4).patches[d.id]
    assert.equal(patch()[quality], 0)
    assert.equal(patch()[recovery], 0)
    assert.deepEqual(play(d.title, patch()), play(d.title, partial))
    const edited = { [quality]: 2, [recovery]: 68 }
    sequence.editChain(4, { configure: d.id, patch: edited })
    const saved = JSON.stringify(sequence.chain(4))
    const output = play(d.title, patch())
    assert.notDeepEqual(output, play(d.title, partial))
    delete first.patches
    sequence.setChain(4, first)
    assert.equal(patch()[quality], 0)
    sequence.setChain(4, JSON.parse(saved))
    sequence.editChain(4, { remove: d.id })
    sequence.editChain(4, { add: d.id })
    assert.equal(patch()[quality], 2)
    assert.equal(patch()[recovery], 68)
    assert.deepEqual(play(d.title, patch()), output)
    const invalidPatches = [{ [quality]: 3 }, { [quality]: 0.1 }, { [recovery]: NaN }, { [recovery]: -1 }]
    if (d.id === 'amp') invalidPatches.push({ audioAmpInput: -1 }, { audioAmpOutputModel: 0.5 })
    for (const invalid of invalidPatches)
      assert.throws(() => sequence.editChain(4, { configure: d.id, patch: invalid }), RangeError)
    assert.equal(JSON.stringify(sequence.chain(4)), saved)
  }
})

test('two Amps keep their own tube settings across recall and removal', () => {
  const seq = new StepSequence()
  const edit = change => seq.editChain(4, change)
  edit({ add: 'amp' })
  edit({ add: 'amp~2' })
  edit({ configure: 'amp', patch: { audioAmpQuality: 1, audioAmpRecovery: 7 } })
  edit({ configure: 'amp~2', patch: { audioAmpQuality: 2, audioAmpRecovery: 83, audioAmpOutputModel: 1 } })
  const saved = JSON.parse(JSON.stringify(seq.chain(4)))
  const copy = new StepSequence()
  copy.setChain(4, saved)
  const { patches } = copy.chain(4)
  assert.deepEqual(patches.amp, saved.patches.amp)
  assert.deepEqual(patches['amp~2'], saved.patches['amp~2'])
  assert.equal(patches.amp.audioAmpQuality, 1)
  assert.equal(patches.amp.audioAmpRecovery, 7)
  assert.equal(patches.amp.audioAmpOutputModel, 0)
  assert.equal(patches['amp~2'].audioAmpQuality, 2)
  assert.equal(patches['amp~2'].audioAmpRecovery, 83)
  assert.equal(patches['amp~2'].audioAmpOutputModel, 1)
  copy.editChain(4, { remove: 'amp~2' })
  assert.equal(copy.chain(4).patches['amp~2'], undefined)
  assert.deepEqual(copy.chain(4).patches.amp, saved.patches.amp)
})

test('a Pedal keeps its recovery setting when the input tube is disconnected', async t => {
  const { panel } = await import('./midi/device-panel.mjs')
  const { rack, row, window, chain } = await panel(t, 1, 'chain:pedal')
  const face = rack.querySelector('music-guitar')
  const read = () => row().settings.read()
  const control = key => face.shadowRoot.querySelector(`[data-setting="audioPedal${key}"]`)
  async function redraw() {
    await chain.updateComplete
    await rack.updateComplete
    await face.updateComplete
  }
  const choose = async (key, value) => {
    const picker = control(key)
    if (picker.localName === 'face-picker') {
      picker.dispatchEvent(new window.CustomEvent('choose', { detail: String(value) }))
    } else {
      picker.value = String(value)
      picker.dispatchEvent(new window.Event('change', { bubbles: true }))
    }
    await redraw()
  }
  await redraw()
  assert.equal(read().audioPedalQuality, 0)
  assert.equal(control('Recovery'), null)
  await choose('Quality', 2)
  await choose('Valve', 1)
  assert.equal(read().audioPedalQuality, 2)
  const number = () => control('Recovery').querySelector('input[type=number]')
  number().value = '61'
  number().dispatchEvent(new window.Event('change', { bubbles: true }))
  assert.equal(read().audioPedalRecovery, 61)
  await choose('Valve', 0)
  assert.equal(control('Recovery'), null)
  await choose('Valve', 2)
  assert.equal(number().value, '61')
})

test('a recalled tube chain renders the same stereo frames as a stream, up to the host loop fades', () => {
  for (const { id, title } of guitarDevices.slice(0, 2)) {
    const prefix = prefixes[id]
    const sequence = new StepSequence()
    sequence.clock(240, 1)
    sequence.editChain(4, { add: id })
    const input = pair(Math.ceil(sequence.seconds * 48000))
    const song = { sequence, receiver: { tuning: 440 } }
    const render = loop => {
      const part = { source: 'Wf33', channel: 4, buffer: { getChannelData: i => input[i] } }
      const [out] = renderDevices(song, song, [part], loop)
      return [0, 1].map(i => out.buffer.getChannelData(i))
    }
    for (const [quality, mix] of [[0, 1], [0, 50], [1, 50], [1, 100], [1, 0]]) {
      const patch = {
        [`${prefix}Quality`]: quality,
        [`${prefix}Recovery`]: 65,
        [`${prefix}Valve`]: id === 'pedal' ? 1 : 0,
        [`${prefix}Mix`]: mix,
      }
      sequence.editChain(4, { configure: id, patch })
      sequence.setChain(4, JSON.parse(JSON.stringify(sequence.chain(4))))
      const stream = createProcessor(title, patch, 48000)
      const [left, right] = input.map(x => x.slice())
      for (let i = 0; i < left.length; i += 83)
        stream.process(left.subarray(i, i + 83), right.subarray(i, i + 83))
      assert.deepEqual(render(false), [left, right])
      const loop = render(true)
      // The host can ease the first and last 8 ms only on an active insert.
      const middle = side => (mix ? side.subarray(384, -384) : side)
      assert.deepEqual(loop.map(middle), [left, right].map(middle))
    }
    assert.deepEqual(input, pair(input[0].length))
  }
})

test('Amp parks vintage circuit choices when their stages leave the signal path', async t => {
  const { panel } = await import('./midi/device-panel.mjs')
  const { rack, row, window, chain } = await panel(t, 1, 'chain:amp')
  const face = rack.querySelector('music-guitar')
  const read = () => row().settings.read()
  const control = key => face.shadowRoot.querySelector(`[data-setting="audioAmp${key}"]`)
  const redraw = async () => {
    await chain.updateComplete
    await rack.updateComplete
    await face.updateComplete
  }
  const choose = async (key, value) => {
    control(key).dispatchEvent(new window.CustomEvent('choose', { detail: String(value) }))
    await redraw()
  }
  await redraw()
  assert.equal(control('Input'), null)
  assert.equal(control('OutputModel'), null)
  await choose('Circuit', 1)
  await choose('Preamp', 0)
  assert.equal(read().audioAmpInput, 0)
  assert.equal(read().audioAmpOutputModel, 0)
  const recovery = control('Recovery').querySelector('input[type=number]')
  recovery.value = '72'
  recovery.dispatchEvent(new window.Event('change', { bubbles: true }))
  await redraw()
  await choose('Input', 1)
  await choose('OutputModel', 1)
  await choose('Quality', 2)
  assert.equal(control('Recovery'), null)
  await choose('Preamp', 2)
  assert.equal(control('Input'), null)
  assert.ok(control('OutputModel'))
  assert.equal(control('Recovery').querySelector('input[type=number]').value, '72')
  await choose('Circuit', 0)
  assert.equal(control('OutputModel'), null)
  await choose('Circuit', 2)
  await choose('Preamp', 0)
  assert.equal(control('Recovery'), null)
  assert.equal(read().audioAmpInput, 1)
  assert.equal(read().audioAmpOutputModel, 1)
  assert.equal(read().audioAmpQuality, 2)
  await choose('Input', 0)
  assert.equal(control('Recovery').querySelector('input[type=number]').value, '72')
})

test('a saved vintage Amp changes only the selected stages and renders through the song rack', () => {
  const sequence = new StepSequence()
  sequence.clock(240, 1)
  const song = { sequence, receiver: { tuning: 440 } }
  const samples = pair(Math.ceil(48000 * sequence.seconds))
  const render = (settings, input = samples) => {
    const [left, right] = input.map(side => side.slice())
    createProcessor('Amp', settings, 48000).process(left, right)
    return [left, right]
  }
  const settings = { audioAmpInput: 1, audioAmpOutputModel: 1, audioAmpGrid: 18 }
  assert.deepEqual(render(settings), render({ audioAmpGrid: 18 }))
  for (const audioAmpCircuit of [1, 2, 3, 4]) {
    const patch = { ...settings, audioAmpCircuit, audioAmpPreamp: 0 }
    const output = render(patch)
    for (const line of output) assert.ok(line.every(Number.isFinite))
    assert.notDeepEqual(render({ ...patch, audioAmpOutputModel: 0 }), output)
    assert.notDeepEqual(render({ ...patch, audioAmpInput: 0 }), output)
    assert.deepEqual(render({ ...patch, audioAmpRecovery: 100 }), output)
    const studio = { ...patch, audioAmpPreamp: 2 }
    assert.deepEqual(render(studio), render({ ...studio, audioAmpInput: 0 }))
    sequence.setChain(4, { ...sequence.chain(4), order: ['amp'], patches: { amp: patch } })
    const part = { source: 'Wf33', channel: 4, buffer: { getChannelData: i => samples[i] } }
    const [out] = renderDevices(song, song, [part])
    for (const side of [0, 1]) assert.deepEqual(out.buffer.getChannelData(side), output[side])
  }
})

test('Linear compensation aligns a parallel receiver through Pedal and Amp, including a closed loop', () => {
  const sequence = new StepSequence()
  sequence.clock(240, 1)
  const song = { sequence, receiver: { tuning: 440 } }
  const count = Math.ceil(48000 * sequence.seconds)
  const input = [new Float32Array(count), new Float32Array(count)]
  input[0][0] = 0.025
  input[0][count - 1] = -0.02
  input[1][725] = 0.01
  const copy = input.map(line => line.slice())
  const chain = {
    ...sequence.chain(4),
    order: ['pedal', 'amp'],
    patches: {
      pedal: { audioPedalQuality: 2, audioPedalMix: 1, audioPedalValve: 1 },
      amp: { audioAmpQuality: 2, audioAmpMix: 1, audioAmpOutputModel: 1, audioAmpCircuit: 2 },
    },
  }
  sequence.setChain(4, chain)
  for (const loop of [false, true]) {
    const part = channel => ({ source: 'Wf33', channel, buffer: { getChannelData: i => input[i] } })
    const parts = renderDevices(song, song, [part(4), part(5)], loop)
    const read = channel => [0, 1].map(i => parts.find(p => p.channel === channel).buffer.getChannelData(i))
    assert.deepEqual(read(5), copy)
    const actual = read(4)
    const [left, right] = input.map(line => line.slice())
    for (const id of chain.order) {
      const effect = sdk.deviceBank.get(id)
      const patch = chain.patches[id]
      const stream = createProcessor(effect.title, patch, 48000)
      const n = stream.latency
      assert.ok(Number.isInteger(n) && n > 0)
      const frame = line => Float32Array.from({ length: count + 2 * n }, (_, i) =>
        loop ? line[(i + count - n) % count] : (line[i - n] ?? 0))
      const a = frame(left), b = frame(right)
      stream.process(a, b)
      left.set(a.subarray(2 * n))
      right.set(b.subarray(2 * n))
    }
    // Receiver edges can be faded by the rack for a loop. Check the full
    // one-shot render and the unmodified interior of a repeating buffer.
    const interior = line => loop ? line.subarray(384, -384) : line
    assert.deepEqual(actual.map(interior), [left, right].map(interior))
    assert.ok(actual[1][725] > 0.009)
    if (!loop) {
      assert.ok(actual[0][0] > 0.023)
      assert.ok(actual[0][count - 1] < -0.018)
    }
    assert.deepEqual(input, copy)
  }
})

test('the Amp applies the speaker impedance once with either power stage', () => {
  // With ideal iron and a tiny input, changing the load must give both
  // power stages the same response apart from the fitted tube gain.
  const input = Float32Array.from({ length: 3072 }, (_, i) => {
    const phase = (2 * Math.PI * i * 100) / 48000
    return 0.000003 * (Math.sin(phase) + 0.35 * Math.sin(17 * phase))
  })
  for (const audioAmpCircuit of [1, 2, 3, 4]) {
    let gain
    for (const audioAmpLoad of [0.1, 2, 6]) {
      const patch = { audioAmpCircuit, audioAmpLoad, audioAmpIron: 0, audioAmpGrid: 0, audioAmpMaster: 0 }
      const [standard, reactive] = [0, 1].map(audioAmpOutputModel => {
        const left = input.slice()
        createProcessor('Amp', { ...patch, audioAmpOutputModel }, 48000).process(left, input.slice())
        return left
      })
      const energy = standard.reduce((sum, x) => sum + x * x, 0)
      gain ??= reactive.reduce((sum, y, i) => sum + y * standard[i], 0) / energy
      const error = reactive.reduce((sum, y, i) => sum + (y - gain * standard[i]) ** 2, 0)
      assert.ok(gain > 0.8 && gain < 1.2)
      assert.ok(error / energy < 1e-6, [audioAmpCircuit, audioAmpLoad, error / energy])
    }
  }
})

test('a mono source still reaches both pans on the Field Recorder', () => {
  const { deskPatch, arrange, fieldCapture, standKey } = sdk
  const patch = {
    ...deskPatch(arrange(5)), audioCabCapture: fieldCapture,
    audioCabSolo: 1, [standKey(1, 'Pan')]: 80, audioCabRoom: 0,
  }
  const input = signal(2049, 0.1)
  const expected = [input.slice(), input.slice()]
  createProcessor('Cabinet', patch, 48000).process(...expected)
  assert.notDeepEqual(expected[0], expected[1])
  const frame = { rate: 48000, left: input.slice(), right: input.slice() }
  sdk.renderEffect('Cabinet', patch, frame)
  assert.deepEqual([frame.left, frame.right], expected)
})
