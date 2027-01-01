/** Wet responses, independent of the graph's pre-delay and later diffusers. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './packages/waterfall-core/src/sim/vintage-room-design'
      export * from './packages/waterfall-core/src/sim/vintage-room'
      export { nextScene } from './packages/waterfall-core/src/sim/audio-module'
      export { audioNodes, openRenderStops } from './packages/waterfall-core/src/sim/audio-nodes'
      export * from './packages/waterfall-core/src/sim/vintage-room-processor'
      export * from './packages/waterfall-core/src/audio/plate-modes'
      export * from './packages/waterfall-core/src/audio/quad-valve'`,
    resolveDir: process.cwd(),
  },
  bundle: true, format: 'esm', minify: true, platform: 'node', target: 'es2022', write: false,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const defaults = m.vintageRoom.defaults
function run(model, patch = {}, seconds = .4, rate = 48000, stride = 128, sample = i => i === 0 ? .6 : 0) {
  const unit = m.makeTank(rate, { ...defaults, audioTankModel: model, ...patch })
  const n = Math.floor(rate * seconds)
  const x = Float32Array.from({ length: n }, (_, i) => sample(i))
  const left = new Float32Array(n), right = new Float32Array(n)
  for (let i = 0; i < n; i += stride) unit.process(i / rate, x.subarray(i, i + stride), undefined,
    left.subarray(i, i + stride), right.subarray(i, i + stride))
  assert.equal(unit.meter[1], 0, 'all valve steps converged')
  assert.ok(left.every(Number.isFinite) && right.every(Number.isFinite))
  return { left, right }
}
const peak = a => a.reduce((v, x) => Math.max(v, Math.abs(x)), 0)
const energy = a => a.reduce((v, x) => v + x * x, 0)
const brightness = a => a.reduce((v, x, i) => v + (x - (a[i - 1] ?? 0)) ** 2, 0) / energy(a)

test('a plate has two different pickups and 331 low modes in the tensioned steel sheet', () => {
  const modes = m.plateModes()
  assert.equal(modes.length, 4 * 331)
  for (let i = 0; i < modes.length; i += 4) {
    assert.ok(modes[i] >= 78 && modes[i] <= 390)
    assert.ok(Math.abs(modes[i + 1]) <= 1 && Math.abs(modes[i + 2]) <= 1 && Math.abs(modes[i + 3]) <= 1)
  }
  assert.notEqual(modes[2], modes[3])
})

// Use a steep analysis band so the upper tank cannot drown the pickups in
// the measurement. Integrate stereo power from the end of the response.
function ringBand({ left, right }, rate, hz) {
  const w = 2 * Math.PI * hz / rate, alpha = Math.sin(w) * Math.SQRT1_2 / 2
  const b = alpha / (1 + alpha), a1 = 2 * Math.cos(w) / (1 + alpha), a2 = (1 - alpha) / (1 + alpha)
  const remaining = new Float64Array(left.length)
  for (const samples of [left, right]) {
    const data = Float64Array.from(samples)
    for (let stage = 0; stage < 4; stage++) {
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0
      for (let i = 0; i < data.length; i++) {
        const x = data[i]
        const y = b * (x - x2) + a1 * y1 - a2 * y2
        data[i] = y
        x2 = x1
        x1 = x
        y2 = y1
        y1 = y
      }
    }
    let sum = 0
    for (let i = data.length - 1; i >= 0; i--) {
      sum += data[i] * data[i]
      remaining[i] += sum
    }
  }
  const time = db => remaining.findIndex(p => p < remaining[0] * 10 ** (-db / 10)) / rate
  return { seconds: 2 * (time(35) - time(5)), power: remaining[0] }
}

test('the physical plate modes carry the low ring after the upper tail fades', () => {
  const rate = 48000
  const wet = run(2, { audioTankDark: 35, audioTankDecay: 2.4 }, 3, rate)
  const low = ringBand(wet, rate, 125), mid = ringBand(wet, rate, 250), high = ringBand(wet, rate, 2000)
  assert.ok(low.seconds > 1.95 && low.seconds < 2.7, JSON.stringify(low))
  assert.ok(mid.seconds > 1.8 && mid.seconds < 2.5, JSON.stringify(mid))
  assert.ok(high.seconds < mid.seconds * .8, JSON.stringify(high))
  assert.ok(mid.power > high.power * .12 && mid.power < high.power * .8, JSON.stringify({ mid, high }))
})

test('the Music spring preamps reject folded third harmonics without losing the played tone', () => {
  const rate = 48000, hz = 14400
  const patch = { audioTankDecay: .3, audioTankMotion: 0, audioTankDark: 0 }
  const play = i => .8 * Math.sin(2 * Math.PI * i * hz / rate)
  // The final 100 ms contain an integer number of cycles in both bins.
  function power(wet, frequency) {
    let total = 0
    for (const ear of [wet.left, wet.right]) {
      let x = 0, y = 0
      for (let i = ear.length - rate / 10; i < ear.length; i++) {
        const phase = 2 * Math.PI * i * frequency / rate
        x += ear[i] * Math.cos(phase)
        y += ear[i] * Math.sin(phase)
      }
      total += x * x + y * y
    }
    return total
  }
  const standard = run(3, patch, .6, rate, 128, play)
  const music = run(3, { ...patch, extraOversampling: true }, .6, rate, 128, play)
  const alias = rate - 3 * hz
  assert.ok(power(standard, alias) > .001 * power(standard, hz))
  assert.ok(power(music, alias) < .00001 * power(standard, alias))
  assert.ok(Math.abs(10 * Math.log10(power(music, hz) / power(standard, hz))) < .05)
})

test('the bundled Music springs match the kernel across block sizes and keep the first arrival', () => {
  const rate = 48000
  let Processor
  runInNewContext(m.tankSource(), {
    sampleRate: rate, currentTime: 0, AudioWorkletProcessor: class { port = {} },
    registerProcessor(_, type) { Processor = type },
  })
  const options = { ...defaults, audioTankModel: 3, extraOversampling: true, filter: m.valveTable(rate) }
  const worklet = new Processor({ processorOptions: options })
  const wet = run(3, options, .12, rate, 53)
  const left = new Float32Array(wet.left.length), right = left.slice(), input = left.slice()
  input[0] = .6
  for (let i = 0; i < left.length; i += 128) {
    worklet.process([[input.subarray(i, i + 128)]], [[left.subarray(i, i + 128), right.subarray(i, i + 128)]])
  }
  assert.deepEqual({ left, right }, wet)
  const plain = run(3, {}, .12)
  function arrival(a) {
    const threshold = .001 * peak(a)
    return a.findIndex(x => Math.abs(x) > threshold)
  }
  assert.ok(Math.abs(arrival(left) - arrival(plain.left)) <= 1)
})

test('vintage arrivals have distinct timing, stereo energy, damping and finite decay', () => {
  const rate = 48000
  for (const [model, start, end] of [[1, 10, 13], [2, 2, 5], [3, 30, 36], [4, 4, 10]]) {
    const { left, right } = run(model, {}, 2)
    const first = (left.findIndex(v => Math.abs(v) > 1e-5) - m.valveDelay(rate)) / 48
    assert.ok(first >= start && first <= end, model + ' arrived at ' + first + ' ms')
    const correlation = left.reduce((v, x, i) => v + x * right[i], 0) / Math.sqrt(energy(left) * energy(right))
    assert.ok(Math.abs(correlation) < .5)
    assert.ok(peak(left) < .5 && peak(right) < .5)
    const last = peak(left.subarray(Math.floor(1.8 * rate)))
    assert.ok(last < peak(left) / 50)
    const dark = run(model, { audioTankDark: 100 }).left, bright = run(model, { audioTankDark: 0 }).left
    assert.ok(brightness(dark) < brightness(bright), 'damping ' + model)
    const short = run(model, { audioTankDecay: .3 }).left
    const long = run(model, { audioTankDecay: 6 }).left
    assert.ok(energy(short.subarray(12000)) < .3 * energy(long.subarray(12000)), 'tail ' + model)
    assert.ok(run(model, { audioTankMotion: 0 }).left.some((v, i) => Math.abs(v - left[i]) > .00001), 'motion ' + model)
    if (model === 4) assert.ok(peak(left.subarray(13000)) < 1e-8, 'the gate closes')
  }
})

test('all four wet tanks are invariant across processing boundaries and silent with no input', () => {
  for (const model of [1, 2, 3, 4]) {
    const patch = { audioTankMotion: 65, audioTankValve: 2, audioTankGrid: 16 }
    const note = i => .21 * Math.sin(.121 * i) + .11 * Math.cos(.019 * i)
    const a = run(model, patch, .12, 44100, 128, note)
    const b = run(model, patch, .12, 44100, 53, note)
    assert.deepEqual(b.left, a.left)
    assert.deepEqual(b.right, a.right)
    const quiet = run(model, patch, .12, 44100, 128, () => 0)
    assert.equal(peak(quiet.left) + peak(quiet.right), 0)
    const plain = run(model, { ...patch, audioTankValve: 0 }, .12, 44100, 128, note)
    assert.ok(plain.left.some((v, i) => Math.abs(v - a.left[i]) > .0001))
  }
})

test('edits retain pending echoes and keep every model bounded at six sample rates', () => {
  for (const rate of [8000, 32000, 44100, 48000, 96000, 192000]) for (const model of [1, 2, 3, 4]) {
    const settings = { ...defaults, audioTankModel: model, audioTankDecay: 12, audioTankMotion: 100, audioTankDark: 0 }
    const unit = m.makeTank(rate, settings)
    const input = new Float32Array(128), l = input.slice(), r = input.slice()
    let late = 0
    for (let i = 0; i < rate * .13; i += 128) {
      input[0] = i === 0 ? .6 : 0
      if (i >= 128 && i % 512 === 128) unit.update({ ...settings, audioTankMotion: 50 + 50 * Math.sin(i), audioTankDark: 50 + 50 * Math.cos(i) })
      unit.process(i / rate, input, undefined, l, r)
      assert.ok(peak(l) <= 1.25 && peak(r) <= 1.25, m.tankNames[model])
      if (i > .032 * rate) late = Math.max(late, peak(l))
    }
    assert.ok(late > 1e-5, rate + ' Hz ' + m.tankNames[model])
  }
})

// An audio-clock marker finishes only when its scheduled sample has played.
// Drive those callbacks manually so a slow module or a paused tab is repeatable.
function roomGraph(t, addModule = async () => {}, select) {
  const playing = new Set(), impulses = new Set(), markers = new Set(), opened = []
  const stop = new AbortController()
  const node = () => ({ connect: next => next, disconnect() {} })
  const ctx = {
    currentTime: 0, sampleRate: 48000, audioWorklet: { addModule },
    createGain() {
      const gain = {
        setTargetAtTime(value, at, transition) {
          this.value = value
          this.at = at
          this.transition = transition
        },
      }
      return { ...node(), gain }
    },
    createConstantSource() {
      const marker = { ...node(), offset: {}, start() {}, stop(at) { this.at = at ?? ctx.currentTime } }
      markers.add(marker)
      return marker
    },
  }
  const nodes = m.audioNodes(ctx)
  const old = globalThis.AudioWorkletNode
  t.after(() => {
    stop.abort()
    if (old) globalThis.AudioWorkletNode = old
    else delete globalThis.AudioWorkletNode
  })
  globalThis.AudioWorkletNode = class {
    constructor(context, name, { processorOptions }) {
      assert.equal(context, ctx)
      assert.equal(name, m.tankName)
      this.model = processorOptions.audioTankModel
      this.initial = processorOptions
      this.messages = []
      this.port = {
        postMessage: value => {
          assert.ok(playing.has(this), 'message after port closed')
          this.messages.push(structuredClone(value))
        },
        close: () => playing.delete(this),
      }
      playing.add(this)
      this.concurrent = playing.size
      opened.push(this)
    }
    connect(level) { this.level = level; return level }
    disconnect() {}
  }
  const update = m.roomResponses(nodes, node(), node(), stop.signal, (level, signal) => {
    impulses.add(level)
    signal.addEventListener('abort', () => impulses.delete(level))
    return (num, size) => {
      level.space = [num, size]
      return select?.(num, size)
    }
  })
  const set = (model, patch = {}, enabled = true) => update({
    ...defaults, audioRoom: 2, audioSize: 95, audioTankModel: model, releaseTankDrive: true, audioClockRooms: true, ...patch,
  }, enabled)
  function advance(time) {
    ctx.currentTime = time
    for (const marker of [...markers]) if (marker.at <= time) {
      markers.delete(marker)
      marker.onended()
    }
  }
  return { ctx, playing, opened, impulses, advance, set, stop, read: update.readValves, models: () => Array.from(playing, p => p.model) }
}

test('only the selected tank can report valve current through a room change', async t => {
  const { set, playing, read, advance, stop } = roomGraph(t)
  const old = Float32Array.of(1, .12, 258, .84)
  await set(1, { audioTankValve: 1 })
  const [hall] = playing
  assert.equal(read(), undefined)
  assert.deepEqual(hall.messages, ['read'])
  hall.port.onmessage({ data: { values: new Float32Array(2), valves: old } })
  assert.equal(read(), old)
  advance(.1)
  await set(2, { audioTankValve: 2 })
  hall.port.onmessage({ data: { values: new Float32Array(2), valves: old } })
  assert.equal(read(), undefined)
  const [, plate] = playing
  const next = Float32Array.of(2, .17, 260, .47)
  plate.port.onmessage({ data: { values: new Float32Array(2), valves: next } })
  assert.equal(read(), next)
  await set(2, { audioTankBlend: 0 })
  assert.equal(read(), undefined)
  stop.abort()
  assert.equal(read(), undefined)
  assert.equal(plate.port.onmessage, null)
  assert.equal(hall.port.onmessage, null)
})

test('rapid switching bounds the wet graph, applies the last edit and frees every voice', async t => {
  const graph = roomGraph(t)
  const { playing, opened, impulses, advance, set, stop, models } = graph
  const commands = unit => unit.messages.filter(message => typeof message === 'string')
  await set(1)
  const [hall] = playing
  assert.equal(impulses.size, 0)
  advance(.1)
  await set(1, { audioTankBlend: 50 })
  const [ir] = impulses
  assert.deepEqual(ir.space, [2, 95])
  assert.ok(Math.abs(ir.gain.value - Math.SQRT1_2) < 1e-9)
  assert.ok(Math.abs(hall.level.gain.value - Math.SQRT1_2) < 1e-9)
  assert.equal(hall.messages.length, 0)
  await set(1, { audioTankMotion: 78, loudness: .4 })
  await set(1, { audioTankMotion: 78, loudness: .4 })
  assert.equal(hall.messages.length, 1)
  assert.deepEqual(hall.messages[0], { ...defaults, audioTankModel: 1, audioTankMotion: 78, loudness: .4 })
  assert.equal(opened.length, 1)

  const delayedError = hall.onprocessorerror
  await set(2)
  const [, plate] = opened
  assert.deepEqual(commands(hall), ['retire'])
  assert.equal(hall.level.gain.value, 0)
  assert.equal(plate.level.gain.value, 1)
  assert.ok(hall.level.gain.transition > 0 && plate.level.gain.transition > 0)
  assert.equal(hall.level.gain.at, plate.level.gain.at)
  // An error from a fading voice cannot retire its replacement.
  delayedError()
  await set(3)
  await set(4, { audioTankDecay: .8 })
  await set(4, { audioTankDecay: 1.6, audioTankMotion: 17 })
  advance(.29)
  assert.deepEqual(models(), [1, 2])
  assert.deepEqual(commands(hall), ['retire'])
  assert.deepEqual(commands(plate), [])
  advance(.34)
  assert.deepEqual(models(), [2, 4])
  assert.deepEqual(commands(hall), ['retire', 'close'])
  assert.equal(hall.onprocessorerror, null)
  assert.deepEqual(commands(plate), ['retire'])
  assert.equal(impulses.size, 0)
  const gate = opened[2]
  assert.equal(gate.initial.audioTankDecay, 1.6)
  assert.equal(gate.initial.audioTankMotion, 17)
  delayedError()
  advance(.56)
  assert.deepEqual(commands(plate), ['retire', 'close'])
  assert.deepEqual(models(), [4])
  await set(4, {}, false)
  await set(4, {}, false)
  assert.deepEqual(commands(gate), ['retire'])
  advance(.78)
  assert.deepEqual(commands(gate), ['retire', 'close'])
  assert.deepEqual(models(), [])
  assert.equal(impulses.size, 0)
  await set(3)
  await set(2, { audioTankBlend: 35 })
  assert.deepEqual(models(), [3, 2])
  const [springs] = playing
  assert.deepEqual(commands(springs), ['retire'])
  stop.abort()
  advance(1.5)
  assert.deepEqual(commands(springs), ['retire', 'close'])
  assert.deepEqual(opened.map(unit => unit.model), [1, 2, 4, 3, 2])
  assert.ok(opened.every(unit => unit.concurrent <= 2))
  assert.equal(playing.size + impulses.size, 0)
})

test('Sim keeps the original tank input through the whole fade unless its host opts in', async t => {
  const { set, playing, advance } = roomGraph(t)
  await set(3, { releaseTankDrive: undefined })
  const [springs] = playing
  advance(.1)
  await set(2, { releaseTankDrive: true })
  advance(.29)
  assert.deepEqual(springs.messages, [])
  advance(.31)
  assert.deepEqual(springs.messages, ['close'])
})

test('a tank keeps receiving input until a delayed gain fade starts and abort cancels a pending retirement', async t => {
  // Without cancelAndHoldAtTime the gain automation needs a head start.
  const old = globalThis.AudioParam
  globalThis.AudioParam = class {}
  t.after(() => {
    if (old === undefined) delete globalThis.AudioParam
    else globalThis.AudioParam = old
  })
  const { playing, set, advance, stop } = roomGraph(t)
  await set(3)
  advance(.1)
  await set(2)
  const [springs, plate] = playing
  const start = springs.level.gain.at
  assert.ok(start > .1)
  assert.equal(start, plate.level.gain.at)
  advance(start - .001)
  assert.deepEqual(springs.messages, [])
  advance(start)
  assert.deepEqual(springs.messages, ['retire'])
  advance(start + .21)
  assert.deepEqual(springs.messages, ['retire', 'close'])

  await set(1)
  stop.abort()
  advance(1)
  assert.deepEqual(plate.messages, ['close'])
  assert.equal(playing.size, 0)
})

test('an export stops for a third tank, so that no input falls between two of them', async t => {
  // Chrome renders ahead of the page. What a callback does between two stops comes
  // late, and a worklet made there is silent until the next stop.
  const { ctx, set, opened, models, advance, stop } = roomGraph(t), stops = m.openRenderStops(ctx)
  const song = 480000, commands = unit => unit.messages.filter(message => typeof message === 'string')
  await set(1)
  advance(6144 / 48000)
  await set(4)
  advance(12288 / 48000)
  await set(2)
  assert.deepEqual(models(), [1, 4])
  // The fade ends at frame 6144 + 9600 = 15744, which is a whole block of 128.
  assert.equal(stops.before(song), 15744)
  // A late page: the audio clock is past the fade, but the render has not stopped.
  advance(15900 / 48000)
  assert.deepEqual(commands(opened[1]), [], 'the second tank still takes the input')
  assert.deepEqual(models(), [1, 4])
  ctx.currentTime = 15744 / 48000
  stops.run()
  assert.deepEqual(commands(opened[1]), ['retire'])
  assert.deepEqual(models(), [4, 2])
  // The scene closes in the middle of the next fade. Nothing is left to stop for.
  assert.equal(stops.before(song), 25344)
  stop.abort()
  assert.equal(stops.before(song), song)
})

test('a short Music plate cue uses the free slot while the spring fades', async t => {
  for (const mode of ['Impulse', 'zero blend', 'Sim']) await t.test(mode, async sub => {
    const { ctx, set, opened, impulses, models, advance, stop } = roomGraph(sub)
    const stops = m.openRenderStops(ctx)
    const music = mode !== 'Sim'
    const host = { audioClockRooms: music, releaseTankDrive: music }
    await set(3, host)
    advance(6144 / 48000)
    if (mode === 'zero blend') await set(3, { ...host, audioTankBlend: 0 })
    else await set(0, host)
    const [ir] = impulses
    assert.equal(ir.gain.value, 1)
    advance(12288 / 48000)
    await set(2, host)
    assert.deepEqual(models(), music ? [3, 2] : [3])
    assert.equal(ir.gain.value, music ? 0 : 1)
    advance(15360 / 48000)
    await set(0, host)
    assert.equal(ir.gain.value, 1)
    assert.equal(stops.before(16384), 15744)
    advance(15744 / 48000)
    stops.run()
    assert.deepEqual(models(), music ? [2] : [])
    if (music) assert.deepEqual(opened[1].messages, ['retire'])
    assert.ok(opened.every(unit => unit.concurrent <= 2))
    stop.abort()
    assert.equal(stops.before(48000), 48000)
  })
})

test('an export tank stop leaves a pending impulse resize for the next awaited song update', async t => {
  for (const mode of ['no switch', 'queued switch', 'failed switch', 'new fallback']) await t.test(mode, async sub => {
    const model = mode === 'no switch' ? 2 : 3
    const audioTankBlend = mode === 'new fallback' ? 100 : 50
    const rate = 24000, calls = []
    let finish
    const resize = new Promise(resolve => { finish = resolve })
    const { ctx, set, models, impulses, advance, stop } = roomGraph(sub, undefined, (_, size) => {
      const frame = Math.round(ctx.currentTime * rate)
      calls.push(frame)
      if (size === 120 && frame >= .32 * rate) return resize
    })
    ctx.sampleRate = rate
    const stops = m.openRenderStops(ctx)
    const patch = { audioTankBlend, audioSize: 120 }
    await set(1, { audioTankBlend })
    advance(3072 / rate)
    await set(2, patch)
    advance(7168 / rate)
    await set(model, patch)
    // The 320 ms cooldown ends at frame 7680. Only the tank needs to
    // change at the intervening stop, where no new song frame is ready.
    const count = calls.length
    assert.equal(stops.before(8192), 7936)
    advance(7936 / rate)
    if (mode === 'failed switch' || mode === 'new fallback') globalThis.AudioWorkletNode = class {
      constructor() { throw Error('No more worklets') }
    }
    stops.run()
    assert.deepEqual(models(), mode === 'queued switch' ? [2, 3] : [2])
    if (mode === 'failed switch') assert.equal([...impulses][0].gain.value, 1)
    assert.equal(calls.length, count)
    advance(8192 / rate)
    const ready = set(model, patch)
    assert.equal(calls.at(-1), 8192)
    assert.equal(ready, resize)
    finish()
    await ready
    stop.abort()
    assert.equal(stops.before(48000), 48000)
  })
})

test('a slow module cannot resurrect an abandoned scene', async t => {
  let resolve
  const load = new Promise(done => { resolve = done })
  const { set, stop, playing, impulses } = roomGraph(t, () => load)
  const ready = set(3)
  stop.abort()
  resolve()
  await ready
  assert.equal(playing.size + impulses.size, 0)
})

test('module and processor failures keep the impulse until a new scene can try again', async t => {
  let attempts = 0
  const { set, ctx, impulses, playing, models } = roomGraph(t, async () => {
    if (++attempts === 1) throw Error('Unsupported processor')
  })
  await set(1)
  await set(2)
  assert.equal(attempts, 1)
  assert.equal(impulses.size, 1)
  assert.deepEqual(models(), [])
  m.nextScene(ctx)
  await set(2)
  assert.deepEqual(models(), [2])
  assert.equal(impulses.size, 0)
  const [plate] = playing
  plate.onprocessorerror()
  await set(3)
  assert.equal(impulses.size, 1)
  assert.equal(plate.messages.at(-1), 'close')
  assert.deepEqual(models(), [])
  m.nextScene(ctx)
  await set(3)
  assert.deepEqual(models(), [3])
  assert.equal(impulses.size, 0)
  assert.equal(attempts, 2)
})
