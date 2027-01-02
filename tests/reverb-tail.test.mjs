import './vintage-room.test.mjs'
import './tank-overlap.test.mjs'
import './room-network.test.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './src/audio/reverb-processor'
    export {prepareFourier} from './src/audio/fourier'
  ` },
  bundle: true, minify: true, platform: 'node', format: 'esm', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const fourierModule = await m.prepareFourier()
const slice = 64, head = 2 * slice
let seed = 7
const noise = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 2 ** 31 - 1
}
const ears = (length, value) => [0, 1].map(() => Float32Array.from({ length }, value))

/** Everything a room adds after its head, one sample at a time. */
function direct([left, right], [roomL, roomR]) {
  return [[left, roomL], [right, roomR]].map(([sound, room]) => sound.map((_, t) => {
    let sum = 0
    for (let i = head; i < room.length && i <= t; i++) sum += room[i] * sound[t - i]
    return sum
  }))
}
function player(room) {
  const slices = Math.ceil((room[0].length - head) / slice), width = 4 * (slice + 1)
  const transform = m.fourier(2 * slice), spectra = new Float32Array(slices * width)
  for (let i = 0; i < slices; i++) {
    const [re, im] = room.map(ear => {
      const part = new Float64Array(2 * slice)
      part.set(ear.subarray(head + i * slice, head + (i + 1) * slice))
      return part
    })
    transform(re, im)
    m.separate(re, im, spectra, i * width, 1 / (2 * slice))
  }
  const dsp = m.roomKernel(slices, slice, transform, m.separate)
  dsp.load(spectra)
  return dsp
}
function play(dsp, sound, sizes) {
  const out = ears(sound[0].length, () => 0)
  for (let at = 0, i = 0; at < sound[0].length; i++) {
    const end = Math.min(sound[0].length, at + sizes[i % sizes.length])
    dsp.process(...sound.map(ear => ear.subarray(at, end)), ...out.map(ear => ear.subarray(at, end)))
    at = end
  }
  return out
}
const worst = (a, b) => Math.max(...a.map((ear, c) => ear.reduce((most, v, i) => Math.max(most, Math.abs(v - b[c][i])), 0)))

test('the tail of a room matches plain convolution for any block size, with silence in between', () => {
  // The last slice is only partly full.
  const room = ears(head + 7 * slice + 19, (_, i) => noise() * Math.exp(-i / 300))
  const sound = ears(6000, (_, i) => (i > 1500 && i < 3700 ? 0 : noise()))
  const expected = direct(sound, room)
  assert.ok(expected[0].some(v => Math.abs(v) > 0.5))
  for (const sizes of [[slice / 2], [slice], [7, 1, 200, 31]])
    assert.ok(worst(play(player(room), sound, sizes), expected) < 1e-5, `${sizes}`)
})

test('a long room keeps each transform in its own callback even across a slice boundary', () => {
  // Scale 4096 frames down to 64, keeping the 32 callbacks and 81 partitions
  // of a seven-second room at 48 kHz. Count work without timing the machine.
  const slices = 81, width = 4 * (slice + 1), quantum = slice / 32
  const transform = m.fourier(2 * slice)
  let transforms = 0, products = 0
  const dsp = m.roomKernel(slices, slice, (re, im) => {
    transforms++
    transform(re, im)
  }, m.separate)
  const response = new Float32Array(slices * width)
  dsp.load(response)
  play(dsp, ears(slice * slices, () => .125), [slice])
  dsp.load(new Proxy(response, { get(data, key) {
    if (Number(key) % width === 0) products++
    return data[key]
  } }))
  // Shorten a single callback so the following slice starts mid-block.
  for (const first of [quantum, quantum - 1, quantum]) {
    let count = 0, total = 0
    for (let i = 0; i < 32; i++) {
      transforms = products = 0
      const n = i ? quantum : first
      dsp.process(...ears(n, () => .125), ...ears(n, () => 0))
      assert.ok(transforms <= 1)
      assert.ok(transforms ? products === 0 : products <= 3)
      count += transforms
      total += products
    }
    assert.equal(count, 2)
    assert.equal(total, slices)
  }
})

test('a bad sample leaves its neighbours and the other ear intact, and the room drains to silence', () => {
  const room = ears(head + 5 * slice, () => noise() * 0.1), dsp = player(room)
  const sound = ears(4000, noise)
  sound[0][300] = NaN
  sound[1][700] = Infinity
  sound[1][1023] = -1e20
  sound[0][1024] = -Infinity
  const [left, right] = play(dsp, sound, [32])
  assert.ok([...left, ...right].every(Number.isFinite))
  const clean = sound.map(ear => ear.slice())
  clean[0][300] = clean[1][700] = clean[1][1023] = clean[0][1024] = 0
  const expected = direct(clean, room)
  assert.ok(worst([left, right], expected) < 1e-5)
  const quiet = play(dsp, ears(2000, () => 0), [32])
  assert.ok(quiet.every(ear => ear.subarray(1000).every(v => v === 0)))
})

function worklet(slices) {
  let made
  const port = { posted: [], postMessage(data) { this.posted.push(data) } }
  const scope = { AudioWorkletProcessor: class { port = port }, registerProcessor(name, type) { made = { name, type } } }
  new Function(...Object.keys(scope), m.roomSource())(...Object.values(scope))
  assert.equal(made.name, m.roomName)
  return { port, node: new made.type({ processorOptions: { slices, fourierModule } }) }
}

test('the source of the audio module stands on its own', () => {
  const { port, node } = worklet(3)
  port.onmessage({ data: new Float32Array(3 * 4 * (m.roomSlice + 1)) })
  assert.deepEqual(port.posted, ['loaded'])
  const out = [new Float32Array(128).fill(1), new Float32Array(128).fill(1)]
  assert.equal(node.process([[]], [out]), true)
  assert.ok(out.every(ear => ear.every(v => v === 0)))
  port.onmessage({ data: 'close' })
  assert.equal(node.process([[]], [out]), false)
})

test('the packaged room places a mono tap at the start of the tail with a distinct gain in each ear', () => {
  const { port, node } = worklet(1)
  // An impulse at the start of a slice has the same real gain in every
  // frequency bin. Include the inverse transform scale in the response.
  const response = new Float32Array(4 * (m.roomSlice + 1))
  for (let i = 0; i < response.length; i += 4) {
    response[i] = 0.5 / (2 * m.roomSlice)
    response[i + 2] = -0.25 / (2 * m.roomSlice)
  }
  port.onmessage({ data: response })
  const tap = new Float32Array(128)
  tap[17] = 1
  const out = ears(m.roomHead + tap.length, () => 0)
  for (let at = 0; at < out[0].length; at += tap.length) {
    const block = out.map(ear => ear.subarray(at, at + tap.length))
    assert.equal(node.process([at ? [] : [tap]], [block]), true)
  }
  const expected = ears(out[0].length, () => 0)
  expected[0][m.roomHead + 17] = 0.5
  expected[1][m.roomHead + 17] = -0.25
  assert.ok(worst(out, expected) < 1e-6)
})

test('the packaged room carries both ears across silent partitions and drains after disconnect', () => {
  const { port, node } = worklet(3)
  const width = 4 * (m.roomSlice + 1)
  // Only the final partition has a reflection. Its first sample is a unit tap.
  const response = new Float32Array(3 * width)
  for (let i = 2 * width; i < response.length; i += 4)
    response[i] = response[i + 2] = 1 / (2 * m.roomSlice)
  port.onmessage({ data: response })
  const delay = m.roomHead + 2 * m.roomSlice
  const input = ears(m.roomSlice, () => 0)
  input[0][m.roomSlice - 1] = .5
  input[1][1] = -.25
  const out = ears(delay + 3 * m.roomSlice, () => 0)
  // Disconnect right at the slice boundary, then straddle output boundaries.
  for (let at = 0; at < out[0].length;) {
    const end = at ? at + 191 : m.roomSlice
    const block = out.map(ear => ear.subarray(at, end))
    assert.equal(node.process([at ? [] : input], [block]), true)
    at = end
  }
  const expected = ears(out[0].length, () => 0)
  expected.forEach((ear, i) => {
    ear.set(input[i], delay)
  })
  assert.ok(worst(out, expected) < 1e-6)
  assert.ok(out.every(ear => ear.subarray(delay + 2 * m.roomSlice).every(v => v === 0)))
})

// Instantiate the minified AudioWorklet source, with the browser's two
// globals supplied locally. No files or recorded sound are used.
const { outputFiles: [networkBundle] } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export {checkAudioRender} from './src/sim/audio-render'
    export {onAudioKernelFailure} from './src/audio/kernel'
    export {roomSource} from './src/sim/room-worklet'
    export {reverbInsert} from './src/sim/reverb-insert'
    export {rooms, reverbDefaults, reverbPresets, liveProgram, networkShare, reverbDelay} from './src/sim/reverb-design'
  ` },
  bundle: true, minify: true, platform: 'node', format: 'esm', target: 'es2022', write: false,
})
const net = await import('data:text/javascript;base64,' + Buffer.from(networkBundle.contents).toString('base64'))

// Exercise the actual insert, including its asynchronous room selection.
// Keep the buffer identity and level of every installed convolution branch.
function roomGraph(t, fault, measure = true) {
  const ctx = { currentTime: 0, sampleRate: 48000 }
  if (measure) ctx.startRendering = () => {}
  if (!['unsupported', 'short'].includes(fault)) ctx.audioWorklet = {
    async addModule() { if (fault === 'load') throw Error('module refused') },
  }
  const param = () => ({ value: 0, setTargetAtTime(x) { this.value = x } })
  const node = () => ({
    context: ctx, gain: param(), offset: param(), delayTime: param(), frequency: param(), Q: param(),
    connect(next) { this.output = next; return next },
    disconnect() { this.released = true }, addEventListener() {}, start() {}, stop() {},
  })
  for (const type of ['ConstantSource', 'Delay', 'Gain', 'BiquadFilter', 'Oscillator', 'ChannelSplitter', 'ChannelMerger'])
    ctx[`create${type}`] = node
  function impulse(length) {
    const data = ears(length, (_, i) => i === 0 || i === length - 1 ? .5 : 0)
    return { length, duration: length / ctx.sampleRate, sampleRate: ctx.sampleRate, numberOfChannels: 2,
      getChannelData: i => data[i], copyToChannel: (samples, i) => data[i].set(samples) }
  }
  const gorge = impulse(1024), recording = impulse(['short', 'convolver'].includes(fault) ? 2048 : 28 * m.roomSlice)
  ctx.createBuffer = (_, length) => {
    if (fault === 'allocation') throw Error('no buffer')
    return impulse(length)
  }
  const branches = [], worklets = []
  ctx.createConvolver = () => {
    const branch = node()
    Object.defineProperty(branch, 'buffer', { set(ir) {
      if (ir === recording && fault === 'convolver') throw Error('buffer refused')
      if (ir) branches.push({ branch, ir })
    } })
    return branch
  }
  const original = globalThis.AudioWorkletNode
  t.after(() => {
    if (original === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = original
  })
  globalThis.AudioWorkletNode = function Worklet(_, name) {
    if (fault === 'start') throw Error('constructor refused')
    const port = {
      postMessage(data) {
        if (name !== m.roomName || data === 'close') return
        if (fault === 'transfer') throw Error('transfer failed')
        if (fault !== 'silent') queueMicrotask(() => this.onmessage?.({ data: fault === 'ack' ? 'failed' : 'loaded' }))
      },
      close() { this.closed = true },
    }
    const unit = { ...node(), name, port }
    worklets.push(unit)
    return unit
  }
  const faults = []
  t.after(net.onAudioKernelFailure(error => faults.push(error)))
  let failures = 0
  const insert = net.reverbInsert(node(), {
    gorge, rooms: new Map(), read: async () => {
      if (fault === 'missing') throw Error('recording missing')
      return fault === 'sentinel' ? gorge : recording
    },
    onProcessorFailure: measure ? () => { failures++ } : undefined,
  })
  t.after(() => insert.close())
  return {
    ctx, worklets, recording, gorge, branches, insert, faults,
    get failures() { return failures },
    async select(patch) {
      insert.update({ ...net.reverbDefaults, audioTempo: 96, audioReverbBypass: 0,
        audioReverbMix: 100, audioClockRooms: true, ...patch }, true)
      await insert.ready
    },
  }
}

test('short rooms remain native without a worklet', async t => {
  const graph = roomGraph(t, 'short')
  await graph.select({ audioRoom: 1 })
  assert.equal(graph.branches.length, 1)
  assert.equal(graph.branches[0].ir, graph.recording)
  assert.equal(graph.worklets.length, 0)
  assert.equal(graph.failures, 0)
  net.checkAudioRender(graph.ctx)
})

test('long room failures never substitute a native room or the gorge', async t => {
  for (const fault of ['unsupported', 'load', 'start', 'transfer', 'missing', 'sentinel', 'ack']) await t.test(fault, async sub => {
    const graph = roomGraph(sub, fault)
    await graph.select({ audioRoom: 1 })
    assert.equal(graph.branches.length, fault === 'ack' ? 1 : 0)
    if (fault === 'ack') assert.ok(graph.branches[0].branch.released)
    assert.equal(graph.failures, 1)
    assert.ok(graph.faults.length)
    assert.throws(() => net.checkAudioRender(graph.ctx), /Reverb stopped during export/)
    if (fault === 'transfer' || fault === 'ack') assert.ok(graph.worklets[0].port.closed)
  })
})

test('a missing recording releases the previous selection and reports once', async t => {
  const graph = roomGraph(t, 'missing')
  await graph.select({ audioRoom: 0 })
  assert.equal(graph.branches[0].ir, graph.gorge)
  await graph.select({ audioRoom: 1 })
  await graph.select({ audioRoom: 1 })
  assert.ok(graph.branches[0].branch.released)
  assert.equal(graph.branches.length, 1)
  assert.equal(graph.failures, 1)
  assert.throws(() => net.checkAudioRender(graph.ctx), /Reverb stopped during export/)
})

test('moving-room startup failure never connects the gorge', async t => {
  const graph = roomGraph(t, 'load')
  await graph.select({ audioRoom: net.reverbPresets['Wandering hall'].audioRoom })
  assert.equal(graph.branches.length, 0)
  assert.equal(graph.failures, 1)
  assert.throws(() => net.checkAudioRender(graph.ctx), /Reverb stopped during export/)
})

test('a room that a render opens on its way waits for the audio thread only where that can answer', async t => {
  for (const stops of [true, false]) await t.test(stops ? 'with suspend()' : 'without', async sub => {
    const graph = roomGraph(sub, 'silent')
    Object.assign(graph.ctx, { startRendering() {}, currentTime: 1, ...(stops && { suspend() {} }) })
    const done = await Promise.race([graph.select({ audioRoom: 1 }).then(() => true), new Promise(r => setTimeout(r, 300, false))])
    assert.equal(graph.worklets.length, 1)
    assert.equal(done, !stops)
  })
})

test('a room may take as long to start as its program, and then the export ends', async t => {
  const graph = roomGraph(t, 'silent'), limits = [], later = globalThis.setTimeout
  // Hold the long limits back, and let the last one run out by hand.
  t.mock.method(globalThis, 'setTimeout', (run, ms, ...rest) => {
    if (ms >= 1000) limits.push([run, ms])
    else return later(run, ms, ...rest)
  })
  // Away from the start a render without suspend() does not wait for the answer.
  graph.ctx.currentTime = 1
  await graph.select({ audioRoom: 1 })
  assert.equal(graph.worklets.length, 1)
  const [expire, limit] = limits.at(-1)
  assert.equal(limit, 30_000)
  net.checkAudioRender(graph.ctx)
  expire()
  assert.equal(graph.failures, 1)
  assert.ok(graph.worklets[0].port.closed)
  assert.throws(() => net.checkAudioRender(graph.ctx), /Reverb stopped during export/)
})

test('a running tail failure invalidates the export and releases both halves of the room', async t => {
  const graph = roomGraph(t)
  await graph.select({ audioRoom: 1 })
  const head = graph.branches.at(-1)
  assert.equal(head.ir.length, m.roomHead)
  assert.equal(graph.failures, 0)
  graph.ctx.currentTime = .4
  const fail = graph.worklets[0].onprocessorerror
  fail()
  assert.equal(graph.failures, 1)
  assert.ok(head.branch.released)
  assert.ok(graph.worklets[0].port.closed)
  assert.equal(graph.branches.length, 1)
  assert.throws(() => net.checkAudioRender(graph.ctx), /Reverb stopped during export/)
  fail()
  assert.equal(graph.failures, 1, 'ignore the retired tail')
})

test('a substitute gorge is never reported as the selected impulse', async t => {
  for (const fault of ['allocation', 'convolver']) await t.test(fault, async sub => {
    const graph = roomGraph(sub, fault)
    await graph.select({ audioRoom: fault === 'allocation' ? 5 : 1 })
    assert.equal(graph.failures, 1)
    assert.equal(graph.branches.length, 0)
    assert.throws(() => net.checkAudioRender(graph.ctx), /Reverb stopped during export/)
  })
})

test('Evolving IR can start static without a worklet but cannot recover lost samples', async t => {
  for (const mode of ['live', 'freeze', 'static']) {
    for (const fault of ['unsupported', 'load', 'start', 'running']) await t.test(`${mode} / ${fault}`, async sub => {
      const graph = roomGraph(sub, fault)
      await graph.select({ audioIRMode: mode === 'live' ? 2 : 1, audioIRTarget: 1,
        audioIRMorph: 100, audioIRFreeze: Number(mode === 'freeze') })
      if (fault === 'running') {
        const [unit] = graph.worklets
        assert.equal(unit.name, 'cascade-ir-lab')
        assert.equal(graph.failures, 0)
        unit.onprocessorerror()
        assert.ok(unit.port.closed)
      }
      assert.equal(graph.failures, mode === 'static' && fault !== 'running' ? 0 : 1)
    })
  }
})

test('playback still restores the ordinary wet path after live capture fails', async t => {
  const graph = roomGraph(t, undefined, false)
  await graph.select({ audioIRMode: 2, audioIRMorph: 100 })
  const [unit] = graph.worklets
  assert.equal(unit.output.gain.value, 1)
  unit.onprocessorerror()
  assert.equal(unit.output.gain.value, 0)
  assert.ok(unit.port.closed)
  assert.equal(graph.branches[0].branch.output.gain.value, 1)
})

test('a previously optional IR processor becomes necessary when freeze engages', async t => {
  const graph = roomGraph(t, 'unsupported')
  const patch = { audioIRMode: 1, audioIRTarget: 1, audioIRMorph: 100 }
  await graph.select(patch)
  assert.equal(graph.failures, 0)
  assert.equal(graph.branches.at(-1).ir, graph.recording)
  await graph.select({ ...patch, audioIRFreeze: 1 })
  assert.equal(graph.failures, 1)
})

test('live capture reports a failed buffer and ignores late errors from the closed processor', async t => {
  const graph = roomGraph(t, 'allocation')
  await graph.select({ audioIRMode: 2, audioIRMorph: 100 })
  const [unit] = graph.worklets
  const late = unit.onprocessorerror
  unit.port.onmessage({ data: [Float32Array.of(.5), Float32Array.of(-.5)] })
  assert.equal(graph.failures, 1)
  assert.ok(unit.port.closed)
  late()
  assert.equal(graph.failures, 1)
})

test('closing an insert cancels an outstanding synthetic IR failure', async t => {
  const graph = roomGraph(t, 'allocation')
  const ready = graph.select({ audioRoom: 5 })
  graph.insert.update({ ...net.reverbDefaults, audioReverbBypass: 1, audioReverbMix: 0 }, true)
  await ready
  assert.equal(graph.failures, 0)
})

const networks = Object.entries(net.reverbPresets).filter(([, s]) => net.rooms[s.audioRoom].program)
function renderRoom(name, rate, seconds, patch = {}, edit) {
  let Processor
  const s = { ...net.reverbPresets[name], ...patch }
  const frame = { ...s, program: net.rooms[s.audioRoom].program, seconds: s.audioTail }
  Function('AudioWorkletProcessor', 'registerProcessor', 'sampleRate', 'currentTime', net.roomSource())(
    class { port = {} }, (name, factory) => { assert.equal(name, 'cascade-room-network'); Processor = factory }, rate, 0,
  )
  const proc = new Processor({ processorOptions: frame })
  const length = Math.ceil(seconds * rate)
  const dry = new Float32Array(length), l = new Float32Array(length), r = new Float32Array(length)
  dry[0] = 1
  for (let i = 0; i < length; i += 128) {
    const change = edit?.(i, frame)
    if (change) proc.port.onmessage({ data: { ...frame, ...change } })
    proc.process([[dry.subarray(i, i+128), new Float32Array(128)]], [[l.subarray(i, i+128), r.subarray(i, i+128)]])
  }
  proc.port.onmessage({ data: 'close' })
  // A real worklet receives a fresh output quantum after close. Passing
  // the captured impulse here would let shutdown clear the entire take.
  const last = [new Float32Array(128), new Float32Array(128)]
  assert.equal(proc.process([[]], [last]), false)
  for (const ear of last) assert.deepEqual(ear, new Float32Array(128))
  return [l, r]
}
const energy = x => x.reduce((s, v) => s + v*v, 0)
test('six live rooms run as standalone worklets with distinct decaying stereo fields', () => {
  // Multiple presets can use the same room. Keep all six processors
  // covered and check that every voicing still produces a distinct field.
  assert.equal(new Set(networks.map(([, patch]) => net.rooms[patch.audioRoom].program)).size, 6)
  for (const rate of [32000, 48000, 96000]) {
    const distinct = new Set()
    for (const [name] of networks) {
      const [l, r] = renderRoom(name, rate, 1.5)
      const first = energy(l.subarray(0, rate/2)), late = energy(l.subarray(rate))
      assert.ok(first > .001 && first < .5 && late > 0 && late < first * .1, name)
      assert.ok(energy(r) > .0001 && energy(r) < .5 && worst([l], [r]) > .001, name)
      distinct.add(first)
    }
    assert.equal(distinct.size, networks.length)
  }
})

test('modulation changes the recirculating hall after the input has fallen silent', () => {
  const options = ['Wandering hall', 48000, 1.5, { audioWander: 0 }]
  const ref = renderRoom(...options)
  const drift = renderRoom(...options, i => i === 24064 ? { audioWander: 6 } : undefined)
  assert.deepEqual(ref[0].subarray(0, 24064), drift[0].subarray(0, 24064))
  assert.ok(worst(ref, drift) > .0001)
  const short = renderRoom(...options, i => i === 24064 ? { seconds: .4 } : undefined)
  assert.ok(energy(short[0].subarray(48000)) < .001 * energy(ref[0].subarray(48000)))
})

test('moving between minimum and maximum size at long decay stays finite', () => {
  const [l, r] = renderRoom('Wandering hall', 44100, 3, {
    audioTail: 60, audioWander: 12, audioWanderRate: 2, audioDiffusion: 100, audioDamping: 16000,
  }, i => i % 4096 === 0 ? { audioSize: i % 8192 === 0 ? 30 : 200 } : undefined)
  for (const ear of [l, r]) assert.ok(energy(ear) > 0 && energy(ear) < 1)
})

test('a plate builds faster than the hall and damping progressively softens its return', () => {
  const hall = renderRoom('Wandering hall', 48000, 1)[0]
  const plate = renderRoom('Silk plate', 48000, 1)[0]
  const attack = x => energy(x.subarray(0, 2400)) / energy(x)
  assert.ok(attack(plate) > 2 * attack(hall))
  const dark = renderRoom('Silk plate', 48000, 1, { audioDamping: 800 })[0]
  // Compare the high-passed tail at equal excitation. Normalizing by the
  // remaining bass would confound this with the independent bass loss.
  const edge = x => energy(x.map((v, i) => i < 16000 ? 0 : v - x[i - 1]))
  assert.ok(edge(dark) < .05 * edge(plate))
  assert.ok(energy(dark.subarray(16000)) > 0)
  assert.deepEqual(hall, renderRoom('Wandering hall', 48000, 1)[0])
})

// Approximate an octave band, then fit the -5 to -25 dB segment of the
// reverse-integrated energy. The dial is a target rather than a measured RT.
function decayAt(stereo, rate, hz) {
  const w = 2 * Math.PI * hz / rate
  const alpha = Math.sin(w) / (2 * Math.SQRT2)
  const b = alpha / (1 + alpha), a1 = 2 * Math.cos(w) / (1 + alpha), a2 = (1 - alpha) / (1 + alpha)
  const sum = new Float64Array(stereo[0].length)
  for (const ear of stereo) {
    let one = 0, two = 0
    for (let i = 0; i < ear.length; i++) {
      const v = b * (ear[i] - (ear[i - 2] ?? 0)) + a1 * one - a2 * two
      two = one
      one = v
      sum[i] += v * v
    }
  }
  for (let i = sum.length - 2; i >= 0; i--) sum[i] += sum[i + 1]
  let x = 0, y = 0, xx = 0, xy = 0, n = 0
  for (let i = 0; i < sum.length; i += 24) {
    const db = 10 * Math.log10(sum[i] / sum[0])
    if (db < -25) break
    if (db > -5) continue
    const t = i / rate
    n++
    x += t
    y += db
    xx += t * t
    xy += t * db
  }
  return -60 * (n * xx - x * x) / (n * xy - x * y)
}

test('hall and plate have opposite bass contours and shorter treble decay', () => {
  for (const name of ['Wandering hall', 'Silk plate']) {
    const stereo = renderRoom(name, 48000, 8)
    const [bass, mid, treble] = [125, 1000, 8000].map(hz => decayAt(stereo, 48000, hz))
    assert.ok(treble > 0 && treble < .65 * mid)
    assert.ok(Math.abs(mid / net.reverbPresets[name].audioTail - 1) < .15)
    assert.ok(name === 'Wandering hall' ? bass > mid : bass < mid)
  }
})

// Compare both ends and the midpoint of the shared tank / network send.
test('only the audible network controls wet pre-delay and the extension bypass', () => {
  const s = { ...net.reverbPresets['Wandering hall'], audioTempo: 120, audioTankModel: 2,
    audioPredelay: 15, audioWander: 10, audioTankBlend: 0 }
  assert.equal(net.liveProgram(s), 'wander')
  assert.equal(net.networkShare(s), 1)
  assert.equal(net.reverbDelay(s), .015)
  s.audioTankBlend = 50
  assert.ok(Math.abs(net.networkShare(s) - .5) < 1e-10)
  assert.ok(Math.abs(net.reverbDelay(s) - .020) < 1e-10)
  s.audioTankBlend = 100
  assert.equal(net.liveProgram(s), undefined)
  assert.equal(net.networkShare(s), 0)
  assert.equal(net.reverbDelay(s), .025)
  s.audioTankBlend = 0
  s.audioArea = 100
  assert.equal(net.networkShare(s), 0)
  assert.equal(net.reverbDelay(s), .025)
})
