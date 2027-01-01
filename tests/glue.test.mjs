import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: [
      'settings', 'glue-design', 'glue-processor', 'insert-design', 'scene-signals', 'bus-glue', 'modulation',
      'share', 'config', 'camera', 'dynamics', 'sidechain', 'environmental-design', 'audio-timing',
    ].map((name) => `export * from './src/sim/${name}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', minify: true, target: 'es2022',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const near = (v, wanted, epsilon = 0.001) => assert.ok(Math.abs(v - wanted) <= epsilon, `${v} ≠ ${wanted}`)
const db = (v) => 20 * Math.log10(v)
const amp = (v) => 10 ** (v / 20)
const patch = {
  ...m.glue.defaults, audioGlueMix: 100, audioGlueHPF: 0, audioGlueRange: 36,
  audioGlueAttack: 0.1, audioGlueAuto: 0, audioGlueRatio: 4, audioGlueKnee: 0, audioGlueThreshold: -30,
}

function processor(settings = {}, rate = 48000) {
  const dsp = m.glueKernel(rate)
  const s = { ...patch, ...settings }
  const delta = () => new Float32Array(128)
  const l = delta(), r = delta(), dl = delta(), dr = delta()
  return (duration, key = -1, level = 0.5, other = -level / 2) => {
    l.fill(level)
    r.fill(other)
    let n = Math.round(rate * duration)
    while (n > 0) {
      if (n < 128) dsp.process(s, key, l.subarray(0, n), r.subarray(0, n), dl.subarray(0, n), dr.subarray(0, n))
      else dsp.process(s, key, l, r, dl, dr)
      if (n <= 128) return { ...dsp.meter, l: level + dl[n - 1], r: other + dr[n - 1] }
      n -= 128
    }
  }
}

test('linked Bus glue keeps the stereo image and follows ratio, range, knee, makeup and dry blend', () => {
  const gain = (db(0.5) + 30) * 0.75
  for (const rate of [32000, 44100, 48000, 96000]) {
    const active = processor({}, rate)(0.25)
    near(active.reduction, gain)
    near(db(active.l / 0.5), -gain)
    near(active.r / active.l, -0.5)
    const inverted = processor({}, rate)(0.25, -1, 0.5, -0.5)
    near(inverted.l, active.l)
    near(inverted.l, -inverted.r)
  }
  const parallel = processor({ audioGlueMix: 25, audioGlueRange: 6, audioGlueMakeup: 3 })(0.2)
  near(parallel.l, 0.5 * (0.75 + 0.25 * amp(-3)))
  near(parallel.reduction, 6)
  const hit = processor({ audioGlueKnee: 8, audioGlueSource: 1 })
  near(hit(0.1, amp(-34)).reduction, 0)
  near(hit(0.1, amp(-30)).reduction, 0.75)
  near(hit(0.1, amp(-26)).reduction, 3)
  near(processor({ audioGlueRatio: 1 })(0.2).l, 0.5)
  near(processor({ audioGlueMix: 0, audioGlueMakeup: 12 })(0.2).l, 0.5)
  near(processor({ audioGlueBypass: 1, audioGlueMix: 64, audioGlueMakeup: 12 })(0.2).l, 0.5)
})

test('a move of Range glides to the new limit without a step', () => {
  for (const rate of [44100, 48000, 96000]) {
    const dsp = m.glueKernel(rate), s = { ...patch, audioGlueRange: 12 }
    const block = v => new Float32Array(128).fill(v)
    const l = block(.5), r = block(.5), dl = block(0), dr = block(0)
    let last, step = 0
    const play = seconds => {
      for (let n = 0; n < rate * seconds; n += 128) {
        dsp.process(s, -1, l, r, dl, dr)
        for (const d of dl) {
          const gain = db(1 + d / .5)
          if (last !== undefined) step = Math.max(step, Math.abs(gain - last))
          last = gain
        }
      }
    }
    play(.3)
    near(last, -12)
    step = 0
    s.audioGlueRange = 4
    play(.1)
    near(last, -4)
    assert.ok(step < .05, `the gain jumped by ${step.toFixed(2)} dB at ${rate} Hz`)
  }
})

// Run the exact minified source sent to audioWorklet.addModule. Supply a
// message port, separate program and key buses, and k-rate parameters.
function glueWorklet(rate) {
  let Processor
  const meters = []
  runInNewContext(m.processorSource(), {
    sampleRate: rate,
    AudioWorkletProcessor: class {
      port = { postMessage: (value) => meters.push({ ...value }) }
    },
    registerProcessor(name, implementation) {
      assert.equal(name, m.processorName)
      Processor = implementation
    },
  })
  return { Processor, meters }
}

test('shipped Bus glue links both lookahead channels, follows external keys and retires cleanly', () => {
  for (const rate of [32000, 44100, 48000, 96000]) {
    const { Processor, meters } = glueWorklet(rate)
    const descriptors = Processor.parameterDescriptors
    assert.deepEqual(Array.from(descriptors, (d) => d.name).sort(), [...m.glueKeys, 'detector'].sort())
    const params = {}
    for (const { name, minValue, maxValue, defaultValue, automationRate } of descriptors) {
      assert.equal(automationRate, 'k-rate')
      assert.equal(defaultValue, name === 'detector' ? -1 : m.glue.defaults[name])
      const value = patch[name] ?? defaultValue
      assert.ok(minValue <= value && maxValue >= value, name)
      params[name] = Float32Array.of(value)
    }
    const block = (value = 0) => new Float32Array(128).fill(value)
    const left = block(0.25), right = block(-0.125)
    const output = [block(), block()]
    const processor = new Processor()
    function render(key, reduction, gain) {
      meters.length = 0
      for (let i = 0; i < rate * 0.12; i += 128)
        assert.equal(processor.process([[left, right], key], [output], params), true)
      assert.ok(meters.length >= 2)
      near(meters.at(-1).reduction, reduction)
      // The hardware graph adds a unity dry path to the two corrections.
      near(db((0.25 + output[0][127]) / 0.25), gain)
      near(db((-0.125 + output[1][127]) / -0.125), gain)
    }
    render([], 0, 0) // An idle strip supplies no channels. It must not switch to Self.
    const resting = new Processor()
    const pulse = [block(1)]
    for (let i = 0; i < rate * .12; i += 128) resting.process([[], pulse], [output], params)
    near(meters.at(-1).reduction, 22.5) // Keep following a hit during a rest.
    assert.ok(output.every(ear => ear.every(sample => sample === 0)))
    render([block(), block()], 0, 0)
    render([block(0.5), block()], (db(0.5) + 30) * 0.75, -(db(0.5) + 30) * 0.75)
    render([block(), block(-1)], 22.5, -22.5)
    params.audioGlueSource[0] = 1
    params.audioGlueMakeup[0] = 6
    params.audioGlueRange[0] = 0
    render([block(1)], 0, 0) // Disconnected key bypasses makeup.
    params.detector[0] = 0
    render([block(1)], 0, 6) // Connected silence keeps makeup active.
    params.audioGlueRange[0] = 36
    params.detector[0] = 1
    render([block()], 22.5, -16.5)
    processor.port.onmessage()
    assert.equal(processor.process([[left, right]], [output], params), false)
  }
})

test('Glue forgets either bass channel through direct and gliding detector low cut bypass', () => {
  const rate = 48000, size = 128
  const { Processor, meters } = glueWorklet(rate)
  const settings = { ...patch, audioGlueThreshold: -36, audioGlueRatio: 8, audioGlueAttack: 1, audioGlueRelease: 40 }
  const params = Object.fromEntries(Processor.parameterDescriptors.map(({ name, defaultValue }) =>
    [name, Float32Array.of(settings[name] ?? defaultValue)]))
  for (const glide of [false, true]) for (const ear of [0, 1]) {
    const processor = new Processor()
    const input = [new Float32Array(size), new Float32Array(size)]
    const output = [new Float32Array(size), new Float32Array(size)]
    function play(seconds, from, to, burst = false) {
      const blocks = Math.ceil(rate * seconds / size)
      meters.length = 0
      let peak = 0
      for (let b = 0; b < blocks; b++) {
        // Sample the 8 ms setTargetAtTime ramp at Float32 k-rate. Even
        // the first block of the return glide has a positive frequency.
        const decay = glide ? Math.exp(-b * size / rate / .008) : 0
        params.audioGlueHPF[0] = from * decay + to * (1 - decay)
        for (let i = 0; i < size; i++) {
          const t = ((b - blocks) * size + i) / rate
          if (burst) input[ear][i] = .5 * Math.cos(2 * Math.PI * (glide ? 30 : 50) * t)
          else input[0][i] = input[1][i] = .001 * Math.sin(2 * Math.PI * 1000 * t)
        }
        processor.process([input], [output], params)
        for (const channel of output) for (const sample of channel) peak = Math.max(peak, Math.abs(sample))
      }
      return peak
    }
    const cut = glide ? 20 : 200
    assert.ok(play(.25, cut, cut, true) > .01)
    play(.7, cut, 0)
    const parked = params.audioGlueHPF[0]
    assert.equal(parked > 0, glide)
    assert.ok(meters.at(-1).reduction < .001, 'release finished before re-entry')
    assert.ok(play(.12, parked, 200) < 1e-7, 'no correction on either ear from the first block')
    assert.ok(meters.every(reading => reading.reduction < .001))
  }
})

test('lookahead waits for the longest active insert in each parallel stage', () => {
  const s = { ...m.defaults, audioGlueMix: 100, audioGlueLookahead: 2 }
  assert.deepEqual(m.mixTiming(s), { sources: 0, returns: 0 }, 'the master is downstream')
  for (const id of m.channelIds) {
    const stage = id === 'TapeA' || id === 'TapeB' ? 'returns' : 'sources'
    const key = 'audioFx' + id + 'Glue'
    const active = { ...s, [key + 'Mix']: 1, [key + 'Lookahead']: 1 }
    assert.equal(m.mixTiming(active)[stage], 0.001, id)
    assert.equal(m.mixTiming({ ...active, [key + 'Bypass']: 1 })[stage], 0, id)
    assert.equal(m.mixTiming({ ...active, [key + 'Mix']: 0 })[stage], 0, id)
  }
  const score = {
    audioFxFallsGlueMix: 1, audioFxFallsGlueLookahead: 2,
    audioFxFieldGlueMix: 100, audioFxFieldGlueLookahead: 1,
    audioFxTapeAGlueMix: 30, audioFxTapeAGlueLookahead: 1,
    audioFxTapeBGlueMix: 0, audioFxTapeBGlueLookahead: 2,
  }
  const high = m.mixTiming(score)
  assert.deepEqual(high, { sources: 0.01, returns: 0.001 })
  score.audioFxFallsGlueBypass = 1
  score.audioFxTapeBGlueMix = 75
  assert.deepEqual(m.mixTiming(score), { sources: 0.001, returns: 0.01 })
  assert.deepEqual(m.mixTiming(score, high), { sources: 0.01, returns: 0.01 })
})

test('fixed attack and release follow their time constants while Auto remembers a sustained hit', () => {
  const hit = processor({ audioGlueSource: 1, audioGlueAttack: 10, audioGlueRelease: 100 })
  near(hit(0.01, 1).reduction, 22.5 * (1 - 1 / Math.E))
  near(hit(0.28, 1).reduction, 22.5)
  near(hit(0.1, 0).reduction, 22.5 / Math.E)
  const tail = (duration) => {
    const auto = processor({ audioGlueSource: 1, audioGlueAuto: 100, audioGlueThreshold: -25 })
    near(auto(duration, 0.8).reduction, 17.296, 0.01)
    return auto(0.18, 0).reduction
  }
  assert.ok(tail(0.05) < 4)
  assert.ok(tail(1) > 10)
})

test('matched power respects the 6 dB cap, and missing or silent keys cannot inject signal', () => {
  const light = processor({ ...m.gluePresets[0].patch, audioGlueHPF: 0 })(2)
  near(light.reduction, 2)
  near(light.match, 2, 0.05)
  near(light.l, 0.5, 0.003)
  const deep = processor({ audioGlueMatch: 100 })(2)
  near(deep.match, 6, 0.01)
  assert.ok(deep.l < 0.15)
  const duck = processor({ ...m.gluePresets.find(preset => preset.name === 'Duck test').patch, audioGlueMakeup: 12 })
  near(duck(0.2, 1, 0).l, 0)
  near(duck(0.2, 1).reduction, 30)
  near(duck(0.2).l, 0.5)
})

test('Bus glue opens lazily and physical bypass survives a missing worklet implementation', async () => {
  let attempts = 0
  const source = {
    context: {
      audioWorklet: { async addModule() { attempts++; throw Error('Unsupported') } },
    },
    connect() { assert.fail('No node should be connected') },
    disconnect() { assert.fail('The dry path must remain intact') },
  }
  const insert = m.busGlue(source, {})
  insert.update(m.defaults)
  assert.equal(insert.meter, undefined)
  assert.equal(insert.ready, undefined)
  assert.equal(attempts, 0)
  insert.update(patch)
  await insert.ready
  assert.equal(insert.meter.state, 'unavailable')
  insert.update(patch)
  insert.close()
  assert.equal(insert.meter, undefined)
  assert.equal(attempts, 1)
})

test('each Bus glue dial is routable and survives a compressed scene link, legacy scenes stay dry', async () => {
  let s = { ...m.defaults, ...patch }
  const legacy = { ...m.defaults }
  for (const key of m.glueKeys) {
    assert.ok(m.assignable(key))
    delete legacy[key]
    s = { ...s, ...m.editMapping(s, { key, bit: 1, amount: 0.01 }) }
    s = { ...s, ...m.editMapping(s, { key, bit: 16, lane: 2, amount: -0.17 }) }
  }
  assert.equal(m.validateSettings(legacy).audioGlueMix, 0)
  for (const preset of m.gluePresets) m.validateSettings({ ...s, ...preset.patch })
  const link = await m.shareURL(m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0), 'https://example.org/')
  const scene = await m.readShare(new URL(link).hash)
  const result = m.restoreScene(scene, new m.CameraRig(), new m.Simulation()).settings
  for (const key of m.glueKeys) {
    assert.equal(result[key], s[key])
    assert.equal(result.chainLanes[key], 2)
    assert.equal(result.routes[key], 17)
  }
  const frame = m.modulate(result, 0, { value: 0, lane: (i) => i === 2 ? 0.5 : 0 })
  assert.ok(frame.audioGlueThreshold < s.audioGlueThreshold - 5)
  assert.ok(frame.audioGlueMix < s.audioGlueMix - 7)
})

test('a positive water key precedes visual depth and disconnect clears the detector', async () => {
  const chain = new m.Sidechain(() => assert.fail('An environmental key must not open audio'))
  const sim = new m.Simulation()
  const s = { ...m.defaults, ...m.waterfallPresets['Whole falls'], ...patch, audioGlueSource: 2, chainDepth: 0 }
  assert.equal(chain.keyLevel(1), undefined)
  await chain.connect('Water')
  chain.bindWater(sim)
  for (let i = 0; i < 100; i++) sim.tick(s)
  assert.ok(chain.keyLevel(2) > 0)
  assert.equal(chain.keyLevel(1), chain.level)
  assert.equal(chain.lane(1), 0)
  sim.tick({ ...s, chainDepth: -70 })
  near(chain.lane(1), -0.7 * chain.keyLevel(2))
  chain.disconnect()
  assert.equal(chain.keyLevel(2), undefined)
})

test('each track arms its own detector without a master compressor or a pink route', () => {
  for (const id of [...m.channelIds, 'Master']) {
    const keys = m.deviceKeys(id)
    const s = { ...m.defaults, [keys.audioGlueMix]: 37 }
    s[keys.audioGlueSource] = 2
    assert.equal(m.usesSplitDetector(s), true, id)
    assert.equal(m.sceneMask(s), 0)
    for (const [index, sensor] of m.sceneSensors.entries()) {
      for (const lane of [sensor.level,sensor.trigger]) {
        s[keys.audioGlueSource] = m.detectorLanes.indexOf(lane)
        assert.equal(m.usesSplitDetector(s), false)
        assert.equal(m.sceneMask(s), 1 << index, id+' '+sensor.name)
      }
    }
    s[keys.audioGlueBypass] = 1
    assert.equal(m.sceneMask(s), 0)
    s[keys.audioGlueSource] = 3
    assert.equal(m.usesSplitDetector(s), false)
    assert.equal(s[keys.audioGlueMix], 37)
  }
})

test('independent keys on two strips and a return arm and retire only their own sensors',()=>{
  const A=m.deviceKeys('Chant'), B=m.deviceKeys('Falls'), C=m.deviceKeys('TapeB')
  const s={...m.defaults,[A.audioGlueMix]:60,[A.audioGlueSource]:m.detectorLanes.indexOf(12),
      [B.audioGlueMix]:89,[B.audioGlueSource]:m.detectorLanes.indexOf(15),
      [C.audioGlueMix]:20,[C.audioGlueSource]:m.detectorLanes.indexOf(29)}
  const chain=new m.Sidechain(()=> assert.fail('sensing does not require audio permission'))
  const sim=new m.Simulation()
  chain.syncWater(sim,s)
  assert.ok(chain.listens(12)&&chain.listens(15)&&chain.listens(29))
  s[B.audioGlueBypass]=1
  chain.syncWater(sim,s)
  assert.ok(chain.listens(12)&&!chain.listens(15)&&chain.listens(29))
  s[A.audioGlueMix]=s[C.audioGlueMix]=0
  chain.syncWater(sim,s)
  assert.equal(sim.waterInput,undefined)
})

test('independent Glue circuits and color survive scene files, link compression and old strip defaults', async () => {
  const edited = { ...m.defaults }
  const old = { ...m.defaults }
  const ids = [...m.channelIds, 'Master']
  for (const [i, id] of ids.entries()) {
    const k = m.deviceKeys(id)
    // Use a different pair on neighboring strips to catch an address that
    // silently reads the master or the first return instead of its owner.
    Object.assign(edited, m.localPatch(id, { audioGlueModel: (i + 1) % 7, audioGlueColor: 3 * i, audioGlueMachine: (i + 2) % 7 }))
    delete old[k.audioGlueMachine]
    delete old[k.audioGlueModel]
    delete old[k.audioGlueColor]
  }
  const legacy = m.validateSettings(old)
  const file = m.sceneJSON(edited, new m.CameraRig(), new m.Simulation(), 0)
  const url = await m.shareURL(file, 'https://example.org/')
  const linked = await m.readShare(new URL(url).hash)
  for (const data of [file, linked]) {
    const s = m.restoreScene(data, new m.CameraRig(), new m.Simulation()).settings
    for (const [i, id] of ids.entries()) {
      const k = m.deviceKeys(id)
      assert.equal(legacy[k.audioGlueModel], 0)
      assert.equal(legacy[k.audioGlueColor], 55)
      assert.equal(legacy[k.audioGlueMachine], 0)
      assert.equal(s[k.audioGlueMachine], (i + 2) % 7, id)
      assert.equal(s[k.audioGlueModel], (i + 1) % 7, id)
      assert.equal(s[k.audioGlueColor], 3 * i, id)
    }
  }
  assert.throws(() => m.validateSettings({ ...edited, audioGlueModel: 1.2 }), /Invalid glue circuit/)
  assert.throws(() => m.validateSettings({ ...edited, audioFxTapeBGlueModel: 7 }))
  assert.throws(() => m.validateSettings({ ...edited, audioFxFallsGlueColor: -1 }))
})

test('Hardware replaces the base circuit without feeding a second compressor or changing its saved setting', () => {
  // The two selectors resolve to exactly one active cell. A saved optical
  // or bridge setting behind a hardware selection must have no influence.
  const signatures = new Set()
  for (let audioGlueMachine = 1; audioGlueMachine <= 6; audioGlueMachine++) {
    const signature = []
    for (const audioGlueModel of [0, 1, 6]) {
      const run = processor({ audioGlueMachine, audioGlueModel, audioGlueColor: 72, audioGlueAttack: 7 })
      signature.push([run(.002), run(.024), run(.04, -1, 0)])
    }
    assert.deepEqual(signature[0], signature[1])
    assert.deepEqual(signature[0], signature[2])
    assert.ok(signature[0].every(hit => Number.isFinite(hit.l) && Number.isFinite(hit.r)))
    signatures.add(JSON.stringify(signature[0]))
  }
  assert.equal(signatures.size, 6)
})

test('Hardware reuses the minified worklet cell fade and restores the selected base circuit', () => {
  let Processor
  runInNewContext(m.processorSource(), {
    sampleRate: 48000,
    AudioWorkletProcessor: class { port = { postMessage() {} } },
    registerProcessor(_, implementation) { Processor = implementation },
  })
  const s = { ...patch, audioGlueModel: 2, audioGlueColor: 80 }
  const params = Object.fromEntries(Processor.parameterDescriptors.map(({ name, defaultValue }) =>
    [name, Float32Array.of(s[name] ?? defaultValue)]))
  const worklet = new Processor(), direct = m.glueKernel(48000)
  const l = new Float32Array(128).fill(.52), r = new Float32Array(128)
  const a = new Float32Array(128), b = new Float32Array(128), dl = new Float32Array(128), dr = new Float32Array(128)
  for (const id of [0, 1, 6, 3, 2, 5, 4, 0]) {
    s.audioGlueMachine = params.audioGlueMachine[0] = id
    for (let i = 0; i < 10; i++) {
      direct.process(s, -1, l, r, dl, dr)
      worklet.process([[l, r]], [[a, b]], params)
      assert.ok(a.every((v, j) => Math.abs(v - dl[j]) < 1e-6))
      assert.ok(b.every(v => v === 0))
    }
  }
})
