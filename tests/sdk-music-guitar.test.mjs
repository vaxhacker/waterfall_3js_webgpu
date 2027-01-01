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

test('Music registers three independent guitar stages with no editor, Studio or audio loader', async () => {
  const files = Object.keys(result.metafile.inputs).map(path => path.replaceAll('\\', '/'))
  assert.ok(files.some(path => path.endsWith('/guitar/devices.ts')))
  for (const path of files) {
    if (path === '<stdin>') continue
    assert.match(path, /^packages\/waterfall-core\/music\/waterfallmusic\//)
    assert.doesNotMatch(path, /\/guitar\/(?:face|placement|mic-drawings)\.ts$|\/faces\//)
    if (path.includes('/guitar/')) {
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
      if (choices) assert.equal(choices.length, max - min + 1)
      controls.add(key)
    }
  }
  assert.equal(controls.size, 146)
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
  const menu = first.querySelector('select[aria-label="Mic layout"]')
  menu.value = '5'
  menu.dispatchEvent(new Event('change', { bubbles: true }))
  await mics(hosts[0])
  assert.equal(first.querySelectorAll('button.pin').length, 8)
  assert.equal(second.querySelectorAll('button.pin').length, 2)
  assert.equal(hosts[1].patch.audioCabMic8Model, undefined)
  const previous = hosts[0].patch
  hosts[0].remove()
  menu.value = '0'
  menu.dispatchEvent(new Event('change', { bubbles: true }))
  assert.equal(hosts[0].patch, previous)
})

test('parallel Pedal and Amp mix the original dry frames with the oversampled wet path', () => {
  for(const title of ['Pedal','Amp'])for(const rate of [44100,48000,96000]){
    const dry=[new Float32Array(512),new Float32Array(512)]
    dry[0][0]=0.8
    dry[1][97]=-0.4
    const process=mix=>{
      const [a,b]=dry.map(line=>line.slice())
      const unit=createProcessor(title,{['audio'+title+'Mix']:mix},rate)
      for(let i=0;i<a.length;i+=73)unit.process(a.subarray(i,i+73),b.subarray(i,i+73))
      return [a,b]
    }
    const wet=process(100)
    for(const mix of [1,35,80]){
      const out=process(mix)
      for(const ch of [0,1]){
        const target=dry[ch].map((v,i)=>v+(wet[ch][i]-v)*mix/100)
        assert.ok(out[ch].every((v,i)=>Math.abs(v-target[i])<1e-6),[title,rate,mix,ch].join(' '))
      }
    }
  }
})
