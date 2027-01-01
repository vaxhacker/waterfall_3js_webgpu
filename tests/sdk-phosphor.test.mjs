import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'

const phosphor = resolve('packages/waterfall-core/phosphor')
const read = path => JSON.parse(readFileSync(path + '/package.json', 'utf8'))
const { targets } = policy(read('packages/waterfall-core/sdk'), read('packages/waterfall-core/src'))
const { outputFiles, metafile } = await build({
  stdin: {
    contents: ['player', 'music', 'model', 'programs', 'signal', 'fractal', 'video', 'live', 'automation', 'editor', 'light', 'orbit-pass']
      .map(id => "export * from '@phosphor/sdk/" + id + "'")
      .concat(
        "export * from '@waterfallsim/studio/scene/display-control'",
        "export * from '@waterfallsim/studio/scene/display'",
      )
      .join('\n'),
    resolveDir: phosphor,
  },
  alias: Object.fromEntries([...targets].map(([id, path]) => [id, './' + path])),
  format: 'esm',
  target: 'es2022',
  platform: 'node',
  bundle: true,
  write: false,
  metafile: true,
})
const {
  Player,
  Picture,
  Editor,
  DepthGate,
  Light,
  pictureCommands,
  DisplayControl,
  unrestricted,
  deviceProfiles,
  MusicSensors,
  Phrases,
  respond,
  models,
  silence,
  looks,
  dials,
  analog,
  digital,
  fractals,
  toaster,
  Video,
  VideoInput,
  orbitFrame,
  corrupt,
  receive,
  refract,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const loud = Object.freeze({
  ...silence(),
  wheel: 0.4,
  glide: 0.5,
  turn: 0.65,
  step: 0.8,
  first: 0.9,
  answer: 0.12,
  bass: 0.89,
  mid: 0.55,
  high: 0.36,
  bassHit: 1,
  midHit: 1,
  highHit: 1,
})
const still = respond(models[0], silence(), 100)

test('scripts publish one reversible picture and never control capture or playback', async () => {
  const picture = new Picture(() => {})
  const before = picture.value
  const api = pictureCommands(picture)
  const client = api.waterfallScript
  const script = client.session()
  assert.deepEqual(client.commands.map(c => c.name).sort(), [
    'catalog', 'look', 'picture', 'response', 'run_script', 'sculpt',
  ])
  const catalog = await client.call('catalog')
  assert.deepEqual(catalog.looks, looks.map(l => l.name))
  assert.deepEqual(catalog.models, models.map(m => m.name))
  await assert.rejects(script.run('look({name:"Split geode"})\nsculpt({fold:101})'))
  assert.deepEqual(picture.value, before)
  assert.equal(picture.history.canUndo, false)
  await script.run('look({name:"Split geode"})\nresponse({model:"Ricochet",strength:92})')
  const active = await client.call('picture')
  assert.equal(active.look, 'Split geode')
  assert.equal(active.model, 'Ricochet')
  assert.equal(active.strength, 92)
  picture.travel(false)
  assert.deepEqual(picture.value, before)
  assert.equal(picture.history.canUndo, false)
  picture.start()
  await assert.rejects(client.call('sculpt', { twist: -100 }), /gesture/)
  picture.finish(true)
  await assert.rejects(client.call('sculpt', { volume: 20 }))
  await assert.rejects(client.call('sculpt', {}))
  await assert.rejects(client.call('look', { name: 'Missing' }))
  assert.equal((await client.call('sculpt', { twist: -100 })).twist, -100)
  api.close()
  await assert.rejects(client.call('picture'))
})

test('each music model is a reversible collection, independent of the picture catalog', () => {
  for (const file of Object.keys(metafile.inputs))
    assert.doesNotMatch(file, /src\/(?:gpu\/|sim\/settings.ts|lab.ts)/)
  assert.equal(models.length, 12)
  const outputs = new Set()
  for (const model of models) {
    assert.ok(model.moves.length >= 3)
    assert.deepEqual(respond(model, loud, 0), still)
    assert.deepEqual(respond(model, silence(), 100), still)
    const active = respond(model, loud, 87)
    assert.ok(Object.values(active).every(Number.isFinite))
    assert.notDeepEqual(active, still)
    assert.deepEqual(respond({ ...model, name: 'Renamed' }, loud, 87), active)
    outputs.add(JSON.stringify(active))
  }
  assert.equal(outputs.size, models.length)
  for (const look of looks) {
    assert.equal('model' in look.values, false)
    assert.equal('strength' in look.values, false)
  }
})

const image = (width = 96, height = 54) => ({
  width,
  height,
  data: new Uint8ClampedArray(4 * width * height),
})
const bars = image(),
  previous = image()
for (let i = 0; i < bars.data.length; i += 4) {
  bars.data.set([i % 251, (i * 11) % 211, Math.floor(i / 96) % 255, 255], i)
  previous.data.set([42, 120, 190, 255], i)
}
const dry = bars.data.slice()
test('all orbit recipes bend or colour the same picture with no input mutation', () => {
  const outputs = new Set()
  for (const { value } of fractals.slice(1)) {
    const result = image()
    refract(bars, result, new Float32Array(bars.width), value, dials.defaults, still, 2)
    assert.notDeepEqual(result.data, dry)
    outputs.add(Buffer.from(result.data).toString('base64'))
  }
  assert.equal(outputs.size, fractals.length - 1)
  assert.deepEqual(bars.data, dry)
})
test('Bash faults and analog performances are repeatable, including a held packet or return', () => {
  const paint = respond(models[4], loud, 81)
  for (const [bank, pass] of [
    [digital, corrupt],
    [analog, receive],
  ]) {
    const outputs = new Set()
    for (const { name, value } of bank.slice(1)) {
      const a = image(),
        b = image()
      pass(bars, a, previous, value, paint, 2.79, 1)
      pass(bars, b, previous, { ...value }, paint, 2.79, 1)
      assert.deepEqual(a.data, b.data, name)
      assert.notDeepEqual(a.data, dry, name)
      assert.ok(a.data.every((v, i) => i % 4 !== 3 || v === 255))
      outputs.add(Buffer.from(a.data).toString('base64'))
    }
    assert.equal(outputs.size, bank.length - 1)
  }
  assert.deepEqual(bars.data, dry)
})

// Give the real SDK listener a sample clock and two opposite-polarity ears.
// There is no destination or sound device. Only elapsed samples are new.
function readTone(hz, refresh, gain = 0.21, end = 1, trace = false, sensitivity = 1) {
  const splitter = { connect() {}, disconnect() {} }
  let ear = 1,
    attached = 0
  const ctx = {
    currentTime: 0,
    sampleRate: 48000,
    createChannelSplitter: () => splitter,
    createAnalyser() {
      ear = -ear
      const sign = ear
      return {
        getFloatTimeDomainData(samples) {
          const first = Math.round(ctx.currentTime * ctx.sampleRate) - samples.length
          for (let i = 0; i < samples.length; i++)
            samples[i] =
              first + i < 0
                ? 0
                : sign *
                  (typeof gain === 'function' ? gain((first + i) / ctx.sampleRate) : gain) *
                  Math.sin((2 * Math.PI * hz * (first + i)) / ctx.sampleRate)
        },
      }
    },
  }
  const listener = new MusicSensors(ctx, {
    connect() {
      attached++
    },
    disconnect() {
      attached--
    },
  })
  let signal
  for (let frame = 1; frame <= refresh * end; frame++) {
    ctx.currentTime = frame / refresh
    signal = listener.read(trace, sensitivity)
  }
  listener.reset()
  assert.deepEqual(listener.read(trace), silence())
  listener.close()
  assert.equal(attached, 0)
  return signal
}
test('tab boost restores a quiet source before Sens0R and keeps silence silent', () => {
  const quiet = readTone(85, 60, 0.0021)
  const boosted = readTone(85, 60, 0.0021, 1, true, 100)
  const reference = readTone(85, 60, 0.21, 1, true)
  assert.ok(quiet.bass < 0.02 && boosted.bass > 0.5)
  for (const band of ['bass', 'mid', 'high', 'bassHit', 'turn'])
    assert.ok(Math.abs(boosted[band] - reference[band]) < 1e-5)
  assert.ok(boosted.trace.every((v, i) => Math.abs(v - reference.trace[i]) < 1e-5))
  const muted = readTone(85, 60, 0, 1, false, 126)
  assert.equal(muted.bass + muted.mid + muted.high + muted.bassHit, 0)
})

test('Boost preserves headroom above full scale, without firing on silence or a stalled display', () => {
  const gain = 10 ** (21 / 20)
  const a = readTone(75, 60, 0.03, 1, false, gain)
  const b = readTone(75, 60, 0.08, 1, false, gain)
  assert.ok(a.bass > 0.7 && b.bass > a.bass + 0.05 && b.bass < 1)
  const stalled = readTone(75, 5, 0.24)
  assert.ok(stalled.bass > 0.6)
  assert.equal(stalled.bassHit, 0)
  assert.equal(stalled.force, 0)
})

test('Ricochet keeps the last Sens0R strike force for one arc, then releases it', () => {
  const model = models.find(m => m.name === 'Ricochet')
  function kick(hit, age = 0.085) {
    const clock = new Phrases()
    const frame = { ...silence(), bass: 1 }
    clock.advance(0.003, { age: 0, level: 1, hit }, 0)
    clock.advance(age, { age, level: 1, hit: 1 }, 0)
    clock.apply(frame, age)
    return respond(model, frame, 100).kick
  }
  assert.ok(kick(1) > kick(0.55) && kick(0.55) > kick(0) && kick(0) > 0)
  assert.equal(kick(1, 0.2), 0)
})

test('the audio clock preserves three distinct bands on a slow display and a stereo null', () => {
  for (const [hz, band] of [
    [65, 'bass'],
    [800, 'mid'],
    [7800, 'high'],
  ]) {
    const slow = readTone(hz, 12),
      fast = readTone(hz, 60)
    assert.ok(slow[band] > 0.2, JSON.stringify(slow))
    for (const k of ['bass', 'mid', 'high']) {
      assert.ok(Math.abs(slow[k] - fast[k]) < 1e-6, k)
      if (k !== band) assert.ok(slow[k] < slow[band] * 0.2, k)
    }
  }
})

test('Phosphor consumes Sens0R level and trigger pairs without the Input detector', () => {
  const files = Object.keys(metafile.inputs)
  assert.ok(files.includes('packages/waterfall-core/src/sim/scene-sensors.ts'))
  for (const f of files)
    assert.doesNotMatch(f, /\/(?:input-detector|music-follow|music-accent|music-looks|sidechain)\.ts$/)
  for (const [name, hz] of [
    ['bass', 65],
    ['mid', 800],
    ['high', 7800],
  ]) {
    const initial = readTone(hz, 60, 0.21, 0.05)
    const held = readTone(hz, 60, 0.21)
    assert.ok(initial[name + 'Hit'] > 0.45)
    assert.equal(held[name + 'Hit'], 0)
    assert.ok(held[name] > 0.65)
    assert.equal(readTone(hz, 60, 0.008, 0.05)[name + 'Hit'], 0)
  }
  const level = readTone(65, 60, 0.07).bass
  assert.ok(Math.abs(2 * level - readTone(65, 60, 0.14).bass) < 1e-5)
})

test('Julia glass turns and travels on a second attack above an already open gate', () => {
  const held = readTone(80, 60, 0.17, 0.45)
  const hit = readTone(80, 60, t => (t < 0.4 ? 0.17 : 0.35), 0.45)
  assert.ok(held.bass > 0.5 && held.bassHit < 0.02)
  assert.ok(hit.bassHit > 0.45)
  const motion = respond(models[0], hit, 92)
  assert.ok(motion.kick > 0.4 && motion.trace > 0.5)
  for (const look of looks.filter(l => l.name.startsWith('Flux '))) {
    const scene = { ...dials.defaults, ...look.values }
    const frame = m => orbitFrame(1080, fractals[scene.fractal].value, scene, m, 2)
    const a = frame(still),
      b = frame(motion)
    assert.ok(Math.hypot(a.centerX - b.centerX, a.centerY - b.centerY) > a.scale * 15)
    assert.ok(b.scale < a.scale && a.si !== b.si)
  }
})

test('every depth path retains texture at 65,536× and has a distinct destination', () => {
  assert.equal(fractals.length, 36)
  const seen = new Set()
  for (const { name, value } of fractals.slice(1)) {
    const dst = image()
    const field = new Float32Array(bars.width)
    refract(bars, dst, field, value, { ...dials.defaults, depth: 16 }, still, 2)
    assert.ok(field.every(Number.isFinite), name)
    assert.ok(new Set(field).size > 1, name)
    assert.ok(new Set(dst.data).size > 32, name)
    seen.add(Buffer.from(dst.data).toString('base64'))
  }
  assert.equal(seen.size, 35)
})

test('insert budget shrinks after sustained stalls and recovers slowly', () => {
  const control = Object.assign(Object.create(Video.prototype), { slow: 0, fast: 0, insertScale: 1 })
  const render = (frames, ms, pixels = 294000) => {
    for (let i = 0; i < frames; i++) control.tuneInserts(ms, pixels)
    return control.insertScale
  }
  assert.equal(render(3, 21), 1)
  assert.equal(render(1, 10), 1)
  assert.equal(render(3, 21), 1)
  assert.equal(render(1, 21), 0.75)
  assert.equal(render(5, 25, 50000), 0.75)
  assert.equal(render(119, 4), 0.75)
  assert.equal(render(1, 4), 1)
  assert.equal(render(240, 4), 1)
})

test('feedback warps displace memory, and dry bypass clears the next return', () => {
  const Image = class {
    constructor(width, height) {
      Object.assign(this, image(width, height))
    }
  }
  const runs = new Set()
  const dark = image()
  for (let i = 3; i < dark.data.length; i += 4) dark.data[i] = 255
  const frame = { ...dials.defaults, toaster: 0, send: 100 }
  const canvas = { width: bars.width, height: bars.height }
  let input = bars,
    output
  const surface = {
    canvas: {},
    drawImage() {},
    getImageData: () => ({ ...input, data: input.data.slice() }),
    putImageData: pic => {
      output = pic.data.slice()
    },
  }
  const ctx = { canvas, save() {}, restore() {}, drawImage() {} }
  const doc = globalThis.document,
    raw = globalThis.ImageData
  try {
    globalThis.document = { createElement: () => ({ getContext: () => surface }) }
    globalThis.ImageData = Image
    for (const [index, program] of toaster.entries()) {
      if (!program.flow) continue
      const chain = new Video()
      const scene = { ...frame, toaster: index }
      input = bars
      chain.draw(ctx, scene, still, 0, 1 / 60, 1)
      input = dark
      chain.draw(ctx, scene, still, 1, 1 / 60, 1)
      assert.notDeepEqual(output, dark.data, program.name)
      runs.add(Buffer.from(output).toString('base64'))
      chain.draw(ctx, { ...scene, send: 0 }, still, 1, 1 / 60, 1)
      chain.draw(ctx, scene, still, 1, 1 / 60, 1)
      assert.deepEqual(output, dark.data, program.name)
    }
    assert.equal(runs.size, 13)
    const seed = row => {
      const data = dark.data.slice()
      for (let x = 12; x < 84; x++) data.fill(255, 4 * (row * 96 + x), 4 * (row * 96 + x + 1))
      return { ...dark, data }
    }
    const spill = new Video()
    const falls = { ...frame, toaster: toaster.findIndex(p => p.name === 'Spillway') }
    input = seed(23)
    spill.draw(ctx, falls, still, 0, 1 / 60, 1)
    input = dark
    spill.draw(ctx, falls, still, 1, 1 / 30, 1)
    const column = Array.from({ length: 54 }, (_, i) => output[4 * (i * 96 + 48)])
    const center = column.reduce((sum, v, i) => sum + v * i, 0) / column.reduce((sum, v) => sum + v, 0)
    assert.ok(center > 24 && center < 25.5, 'A single illuminated row travels downstream')
    const tape = { ...frame, toaster: toaster.findIndex(p => p.name === 'Tape mirror') }
    for (const fps of [30, 60, 120]) {
      const loop = new Video()
      input = { ...dark, data: dark.data.map((_, i) => (i % 4 === 3 ? 255 : 20)) }
      loop.draw(ctx, tape, still, 0, 1 / fps, 1)
      input = dark
      for (let i = 1; i <= fps; i++) loop.draw(ctx, tape, still, i / fps, 1 / fps, 1)
      assert.equal(output[4 * (27 * 96 + 48)], Math.round(20 * 0.98 ** 30), 'Frame-rate independent fade')
    }
    // Switching between mesh programs transports the old light. A cut
    // through a dry stage clears it, including the active transition.
    const shifted = { ...frame, toaster: toaster.findIndex(p => p.name === 'Riptide') }
    spill.draw(ctx, shifted, still, 1.01, 1 / 60, 1)
    assert.notDeepEqual(output, dark.data)
    spill.draw(ctx, { ...shifted, send: 0 }, still, 1.02, 1 / 60, 1)
    spill.draw(ctx, falls, still, 1.03, 1 / 60, 1)
    assert.deepEqual(output, dark.data)
    const mirror = new Video()
    const glass = { ...frame, toaster: toaster.findIndex(p => p.name === 'Looking glass') }
    input = seed(12)
    mirror.draw(ctx, glass, still, 0, 1 / 60, 1)
    input = dark
    mirror.draw(ctx, glass, still, 1, 1 / 60, 1)
    const red = output.filter((_, i) => i % 4 === 0)
    const ratio = Math.max(...red.slice(red.length / 2)) / Math.max(...red.slice(0, red.length / 2))
    assert.ok(ratio > 0.63 && ratio < 0.7, 'The reflection must stay out of the recursive copy')
    assert.deepEqual(dry, bars.data)
  } finally {
    if (doc === undefined) delete globalThis.document
    else globalThis.document = doc
    if (raw === undefined) delete globalThis.ImageData
    else globalThis.ImageData = raw
  }
})

test('Sens0R strike ages advance one phrase per edge and split the echo in time', () => {
  const clock = new Phrases()
  const step = age => {
    clock.advance(0.006, { age, level: 1, hit: 1 }, 0.6)
    const f = { ...silence(), bass: 1, mid: 0.6 }
    clock.apply(f, age)
    return f
  }
  for (let i = 0; i < 7; i++) {
    step(0)
    const a = step(0.085)
    assert.equal(a.first, 1)
    assert.equal(a.answer, 0)
    for (let j = 1; j < 55; j++) step(0.085 + j * 0.006)
    const b = step(0.421)
    assert.equal(b.first, 0)
    assert.ok(b.answer > 0)
    assert.equal(b.turn, 0)
    assert.equal(Math.sign(b.step), i % 2 ? -1 : 1)
    assert.notEqual(b.wheel, a.wheel)
  }
  step(0)
  for (let j = 1; j < 90; j++) step(j * 0.006)
  assert.ok(step(0.55).turn > 0.72)
  clock.reset()
  const silent = silence()
  clock.apply(silent, Infinity)
  assert.deepEqual(silent, silence())
})

test('Stereo glass preserves relative phase and gates its trace through Sens0R', () => {
  const frame = readTone(800, 60, 0.18, 1, true)
  assert.equal(frame.trace.length, 960)
  assert.ok(frame.trace.some(x => x > 0.15))
  for (let i = 0; i < 960; i += 2) assert.equal(frame.trace[i] + frame.trace[i + 1], 0)
  assert.equal(readTone(800, 60).trace, undefined)
  assert.equal(readTone(800, 120, 0.18, 1 / 120, true).trace, undefined)
  const glass = models.find(model => model.name === 'Stereo glass')
  assert.ok(respond(glass, frame, 100).trace > 0)
  assert.equal(respond(glass, frame, 0).trace, 0)
})

test('receiver sharpening stays on the same scanline at the left and right edges', () => {
  const card = image(12, 8),
    result = image(12, 8)
  for (let y = 0; y < 8; y++) card.data.fill(y % 2 ? 160 : 64, y * 48, (y + 1) * 48)
  const values = Object.fromEntries(Object.keys(analog[1].value).map(k => [k, 0]))
  receive(card, result, undefined, { ...values, rackEdge: 50 }, still, 0, 1)
  for (let y = 0; y < 8; y++) {
    const row = result.data.slice(48 * y, 48 * (y + 1))
    assert.ok(row[0] > 50)
    for (let x = 1; x < 12; x++) assert.deepEqual(row.slice(x * 4, x * 4 + 4), row.slice(0, 4))
  }
})

for (const surface of ['browser', undefined]) {
  test(surface ? 'unsharing stops granted audio while resume is pending' : 'an unidentified surface releases both tracks', async t => {
    const track = () => ({ readyState: 'live', stop() { this.readyState = 'ended' } })
    const audio = track(), video = { ...track(), getSettings: () => ({ displaySurface: surface }) }
    const selection = { getVideoTracks: () => [video], getAudioTracks: () => [audio], getTracks: () => [video, audio] }
    const device = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
    const original = Object.getOwnPropertyDescriptor(globalThis, 'MediaStream')
    t.after(() => {
      if (device) Object.defineProperty(navigator, 'mediaDevices', device)
      else delete navigator.mediaDevices
      if (original) Object.defineProperty(globalThis, 'MediaStream', original)
      else delete globalThis.MediaStream
    })
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getDisplayMedia: async () => selection } })
    globalThis.MediaStream = class {
      constructor(tracks) {
        this.active = true
        this.getTracks = () => tracks
      }
    }
    const resume = Promise.withResolvers()
    const player = new Player(() => {})
    player.context = { resume: () => resume.promise }
    const request = player.share()
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(video.readyState, 'ended')
    if (surface) {
      assert.equal(audio.readyState, 'live')
      player.unshare()
    }
    assert.equal(audio.readyState, 'ended')
    resume.resolve()
    await request
    assert.equal(player.picking, false)
    assert.equal(player.listening, false)
    if (!surface) assert.match(player.error, /browser tab/)
  })
}

test('silent video swaps atomically, protects the last good feed and releases a late camera grant', async () => {
  const device = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
  const doc = globalThis.document,
    win = globalThis.window
  const requests = []
  const api = {
    getUserMedia(opts) {
      const { promise, resolve } = Promise.withResolvers()
      requests.push({ opts, resolve })
      return promise
    },
    async getDisplayMedia(opts) {
      assert.equal(opts.audio, false)
      return stream('window')
    },
  }
  const tracks = []
  function stream(surface) {
    const picture = Object.assign(new EventTarget(), {
      readyState: 'live',
      stop() {
        this.readyState = 'ended'
      },
      getSettings() {
        return { displaySurface: surface }
      },
    })
    const extra = {
      readyState: 'live',
      stop() {
        this.readyState = 'ended'
      },
    }
    tracks.push(picture, extra)
    return { getVideoTracks: () => [picture], getTracks: () => [picture, extra] }
  }
  let reads = 0
  const canvas = () => ({
    width: 160,
    height: 90,
    getContext: () => ({
      fillRect() {},
      drawImage() {
        reads++
      },
    }),
  })
  const video = () => ({
    readyState: 4,
    videoWidth: 160,
    videoHeight: 90,
    play: async () => {},
    load() {},
    pause() {},
    removeAttribute() {},
    addEventListener() {},
  })
  try {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: api })
    globalThis.document = { createElement: name => (name === 'video' ? video() : canvas()) }
    globalThis.window = { setTimeout }
    const source = new VideoInput(() => {})
    const opening = source.open('Camera')
    assert.deepEqual(requests[0].opts, { video: true, audio: false })
    requests[0].resolve(stream())
    await opening
    assert.equal(source.feed.element.muted, true)
    assert.equal(tracks[1].readyState, 'ended')
    const old = source.feed
    await source.open('Tab')
    assert.equal(source.feed, old)
    assert.equal(tracks[2].readyState, 'ended')
    const painted = []
    const paper = {
      canvas: canvas(),
      drawImage() {
        painted.push(this.globalAlpha)
      },
    }
    source.setMix(100)
    source.draw(paper, 1 / 60)
    source.setMix(30)
    source.draw(paper, 0)
    assert.deepEqual(painted, [1, 0.3])
    assert.equal(reads, 1, 'Hold keeps the same decoded picture')
    source.fade()
    for (let i = 0; i < 130; i++) source.draw(paper, 1 / 60)
    assert.equal(source.mix, 100)
    source.fade()
    for (let i = 0; i < 130; i++) source.draw(paper, 1 / 60)
    assert.equal(source.mix, 0)
    const pending = source.open('Camera')
    source.stop()
    requests[1].resolve(stream())
    await pending
    assert.equal(source.feed, undefined)
    assert.ok(tracks.every(track => track.readyState === 'ended'))
  } finally {
    if (device) Object.defineProperty(navigator, 'mediaDevices', device)
    else delete navigator.mediaDevices
    if (doc === undefined) delete globalThis.document
    else globalThis.document = doc
    if (win === undefined) delete globalThis.window
    else globalThis.window = win
  }
})

test('picture traps remap input detail and retain the original coordinates at zero refraction', () => {
  for (const { name, value } of fractals.filter(f => f.value?.pictureTrap)) {
    const run = (source, lens) => {
      const output = image()
      refract(
        source,
        output,
        new Float32Array(source.width),
        { ...value, orbitLight: 0, orbitHold: 1 },
        { ...dials.defaults, lens },
        still,
        0.4,
      )
      return output.data
    }
    assert.deepEqual(run(bars, 0), bars.data, name)
    const wet = run(bars, 185)
    assert.notDeepEqual(wet, bars.data, name)
    assert.notDeepEqual(wet, run(previous, 185), name)
    assert.deepEqual(run(previous, 185), previous.data, name)
  }
})

test('standalone output respects manual caps, restores Auto fit and never writes simulator limits', async t => {
  const store = new Map([['cascade.device.v1', 'untouched']])
  const globals = {
    screen: { width: 1920, height: 1080 },
    matchMedia: () => ({ matches: false }),
    localStorage: {
      getItem: key => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
      removeItem: key => store.delete(key),
    },
    navigator: {
      gpu: {
        requestAdapter: async () => ({
          info: { description: 'SwiftShader' },
          limits: { maxTextureDimension2D: 8192 },
        }),
      },
    },
  }
  for (const [key, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() =>
      original ? Object.defineProperty(globalThis, key, original) : Reflect.deleteProperty(globalThis, key),
    )
  }
  let changes = 0
  const create = () => new DisplayControl(() => changes++, 'phosphor.display.v1')
  const d = create()
  const frame = () => d.dimensions(1200, 800, 2)
  assert.equal(d.automatic, true)
  assert.deepEqual(frame(), { width: 1920, height: 1280 })
  d.select('8K')
  assert.equal(d.temporary, true)
  assert.deepEqual(frame(), { width: 7680, height: 4320 })
  assert.equal(create().automatic, true)
  d.select('4K')
  assert.deepEqual(frame(), { width: 3840, height: 2160 })
  d.apply({ ...deviceProfiles.Laptop, renderScale: 50, target: 144 })
  assert.deepEqual(frame(), { width: 640, height: 360 })
  assert.equal(d.limits.target, 30)
  assert.equal(d.allow(0), true)
  assert.equal(d.allow(16), false)
  assert.equal(d.allow(34), true)
  assert.equal(create().size, 'Auto')
  assert.deepEqual(create().limits, d.limits)
  await d.detect()
  assert.match(d.adapter, /Software adapter/)
  assert.equal(d.limits.edge, 1280)
  d.apply(null)
  assert.equal(d.size, 'Auto')
  assert.ok(d.limits.edge <= 960)
  assert.deepEqual([...store], [['cascade.device.v1', 'untouched']])
  assert.ok(changes >= 4)
  const auto = create()
  const canvas = frame()
  for (let i = 0; i < 10; i++) auto.submit(100 + i * 180, performance.now(), canvas, false)
  assert.equal(auto.limits.edge, 1920, 'reduced motion should not train Auto fit')
  auto.suspend()
  for (let i = 0; i < 10; i++) auto.submit(3000 + i * 180, performance.now(), canvas)
  assert.ok(auto.limits.edge < 1920, 'slow draws should reduce the opening quality')
  auto.apply(unrestricted)
  assert.equal(auto.log.recent().length, 0)
  assert.equal(auto.paused, true)
  globals.screen.width = 375
  Object.defineProperty(globalThis, 'matchMedia', { value: () => ({ matches: true }), configurable: true })
  const phone = create()
  assert.ok(!phone.choices.includes('8K'))
  phone.select('8K')
  assert.equal(phone.size, 'Auto')
})

// Hooks run in the order they were added. Keep the first original of each
// name, or a stub over another stub would come back at the end.
const originals = new WeakMap()
function stub(t, globals) {
  let kept = originals.get(t)
  if (!kept) {
    kept = new Map()
    originals.set(t, kept)
    t.after(() => {
      for (const [name, before] of kept) {
        if (before) Object.defineProperty(globalThis, name, before)
        else delete globalThis[name]
      }
    })
  }
  for (const [name, value] of Object.entries(globals)) {
    if (!kept.has(name)) kept.set(name, Object.getOwnPropertyDescriptor(globalThis, name))
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value })
  }
}

const storage = (t, first) => {
  const map = new Map(first ? [['phosphor.scene.v2', JSON.stringify(first)]] : [])
  const store = { full: false, getItem: k => map.get(k) ?? null, setItem(k, v) {
    if (this.full) throw Error('full')
    map.set(k, v)
  }, pins: () => JSON.parse(map.get('phosphor.scene.v2')).pins, scene: () => JSON.parse(map.get('phosphor.scene.v2')).scene }
  stub(t, { localStorage: store })
  return store
}

test('two tabs keep each other’s pinned looks', t => {
  const store = storage(t)
  const one = new Picture(() => {}), two = new Picture(() => {})
  one.edit({ twist: 11 })
  one.pin()
  two.edit({ twist: 22 })
  two.pin()
  one.edit({ fold: 33 })
  assert.deepEqual(store.pins().map(p => p.twist), [11, 22])
  one.edit(one.presets.at(-1).values)
  one.pin()
  two.edit({ fold: 44 })
  assert.deepEqual(store.pins().map(p => p.twist), [11], 'an unpinned look stays unpinned')
  store.full = true
  two.edit({ twist: 55 })
  two.pin()
  two.edit({ fold: 45 })
  assert.ok(two.presets.some(p => p.values.twist === 55), 'a pin survives while storage is full')
})

test('a failed save repeats only its own pin changes', t => {
  const store = storage(t)
  const one = new Picture(() => {}), two = new Picture(() => {})
  const twists = () => store.pins().map(p => p.twist)
  one.edit({ twist: 11 })
  one.pin()
  two.edit({ twist: 22 })
  store.full = true
  two.edit({ fold: 99 })
  assert.match(two.warning, /unavailable/)
  store.full = false
  one.edit({ twist: 33 })
  one.pin()
  two.edit({ fold: 40 })
  assert.deepEqual(twists(), [11, 33], 'a failed edit held no pins')
  store.full = true
  two.pin()
  two.edit(two.presets.find(p => p.values.twist === 11).values)
  two.pin()
  store.full = false
  one.edit({ twist: 44 })
  one.pin()
  assert.deepEqual(twists(), [11, 33, 44])
  two.edit({ fold: 41 })
  assert.deepEqual(twists(), [33, 44, 22], 'the pin and the removal both arrive late')
  assert.equal(two.warning, '')
  one.edit({ fold: 42 })
  two.edit({ fold: 43 })
  assert.deepEqual(twists(), [33, 44, 22], 'and only once')
})

test('a late pin never makes the stored list longer than released versions accept', t => {
  const good = looks[0].values
  const { model, strength } = dials.defaults
  const damaged = { ...good, twist: 'left' }
  const store = storage(t, { scene: { ...good, model, strength }, classic: [80, 65, 75],
    pins: [damaged, ...Array.from({ length: 10 }, (_, i) => ({ ...good, twist: i }))] })
  const one = new Picture(() => {}), two = new Picture(() => {})
  const kept = () => two.presets.some(p => p.values.twist === 55)
  assert.equal(two.full, false)
  store.full = true
  two.edit({ twist: 55 })
  two.pin()
  store.full = false
  one.edit({ twist: 44 })
  one.pin()
  assert.equal(one.full, true, 'an unreadable pin takes a slot')
  const { length } = one.presets
  one.edit({ twist: 45 })
  one.pin()
  assert.equal(one.presets.length, length)
  for (const fold of [40, 41]) {
    two.edit({ fold })
    assert.equal(store.pins().length, 12)
    assert.deepEqual(store.pins().at(-1), damaged)
    assert.ok(kept(), 'the pin stays in its own tab')
    assert.match(two.warning, /slot is taken/)
  }
  // The other tab fills or frees a slot before this one looks again.
  one.edit(one.presets.slice(looks.length).find(p => p.values.twist === 44).values)
  one.pin()
  assert.equal(store.pins().length, 11)
  two.edit({ fold: 42 })
  assert.equal(store.pins().length, 12)
  assert.ok(store.pins().some(p => p.twist === 55), 'a free slot takes it')
  assert.ok(kept())
  assert.equal(two.warning, '')
})

test('unpinning a look that is already gone stores the pin that waited for its slot', t => {
  const good = looks[0].values
  const store = storage(t, { scene: { ...good, model: 0, strength: 80 }, classic: [80, 65, 75],
    pins: Array.from({ length: 10 }, (_, i) => ({ ...good, twist: i })) })
  const one = new Picture(() => {}), two = new Picture(() => {})
  const pin = (book, twist) => { book.edit({ twist }); book.pin() }
  store.full = true
  pin(two, 55)
  pin(two, 56)
  store.full = false
  pin(one, 43)
  pin(one, 44)
  two.edit(one.value)
  assert.match(two.warning, /New pins last until this tab closes/)
  one.pin()
  one.edit({ twist: 77 })
  two.pin()
  assert.deepEqual(store.pins().slice(-2).map(p => p.twist), [43, 55])
  assert.equal(store.scene().twist, 77, 'without its own picture')
  assert.match(two.warning, /slot is taken/)
  one.edit(one.presets.slice(looks.length).find(p => p.values.twist === 43).values)
  two.edit(one.value)
  one.pin()
  // The other tab edits its picture between the two reads.
  const { getItem } = store
  let reads = 0
  store.getItem = key => {
    if (++reads === 2) {
      store.getItem = getItem
      one.edit({ twist: 88 })
    }
    return getItem(key)
  }
  two.pin()
  assert.deepEqual(store.pins().slice(-2).map(p => p.twist), [55, 56])
  assert.equal(store.scene().twist, 88)
  assert.equal(two.warning, '')
})

test('a pin that is already there leaves the other tab’s picture alone', t => {
  const store = storage(t)
  const one = new Picture(() => {}), two = new Picture(() => {})
  one.edit({ twist: 17 })
  two.edit({ twist: 17 })
  one.pin()
  one.edit({ twist: 33 })
  two.pin()
  assert.equal(store.scene().twist, 33)
  assert.equal(store.pins().length, 1)
  assert.equal(two.match, looks.length)
  one.edit(one.presets.at(-1).values)
  one.pin()
  one.edit({ twist: 34 })
  two.pin()
  assert.equal(store.scene().twist, 34)
  assert.deepEqual(store.pins(), [], 'nor does one that is already gone')
})

test('a pin saves the pins and leaves the stored picture alone', t => {
  const good = looks[0].values
  const store = storage(t, { scene: { ...good, model: 0, strength: 80 }, classic: [80, 65, 75],
    pins: Array.from({ length: 10 }, (_, i) => ({ ...good, twist: i })) })
  const one = new Picture(() => {}), two = new Picture(() => {})
  one.edit({ twist: 16 })
  two.edit({ twist: 32 })
  one.pin()
  assert.deepEqual([store.pins().at(-1).twist, store.scene().twist], [16, 32], 'a pin with a free slot')
  one.edit({ twist: 17 })
  two.edit({ twist: 33 })
  two.pin()
  assert.equal(one.full, false, 'this tab still offers its pin')
  one.pin()
  assert.match(one.warning, /slot is taken/)
  assert.deepEqual([store.pins().length, store.scene().twist], [12, 33], 'a pin without one')
  one.edit(one.presets.slice(looks.length).find(p => p.values.twist === 16).values)
  two.edit({ twist: 34 })
  one.pin()
  assert.deepEqual([store.pins().some(p => p.twist === 16), store.scene().twist], [false, 34], 'an unpin')
})

test('a pin brings along the edit that storage refused', t => {
  const store = storage(t)
  const picture = new Picture(() => {})
  picture.edit({ twist: 11 })
  store.full = true
  picture.edit({ twist: 12 })
  assert.match(picture.warning, /unavailable/)
  store.full = false
  picture.pin()
  assert.equal(picture.warning, '')
  assert.equal(new Picture(() => {}).value.twist, 12)
})

test('retrying a refused edit with a pin cannot replace a newer picture', t => {
  const store = storage(t)
  const a = new Picture(() => {}), b = new Picture(() => {})
  a.edit({ twist: 11 })
  store.full = true
  a.edit({ twist: 17 })
  store.full = false
  b.edit({ twist: 33 })
  a.pin()
  assert.equal(store.pins().at(-1).twist, 17)
  assert.equal(store.scene().twist, 33)
  assert.equal(a.value.twist, 17)
  assert.ok(a.warning, 'the unsaved picture is still local to A')
  a.edit({ twist: 18 })
  assert.equal(store.scene().twist, 18)
  assert.equal(a.warning, '')
})

test('a pin waits if storage cannot be read, even when it can be written', t => {
  const store = storage(t)
  const a = new Picture(() => {}), b = new Picture(() => {})
  a.edit({ twist: 17 })
  b.edit({ twist: 33 })
  b.pin()
  const { getItem } = store
  store.getItem = () => { throw Error('blocked') }
  a.pin()
  store.getItem = getItem
  assert.equal(store.scene().twist, 33)
  assert.deepEqual(store.pins().map(p => p.twist), [33])
  a.edit({ twist: 18 })
  assert.deepEqual(store.pins().map(p => p.twist), [33, 17])
})

test('a new edit can replace a damaged document when the store is accessible', t => {
  const store = storage(t)
  for (const raw of ['{', 'false', '0']) {
    store.setItem('phosphor.scene.v2', raw)
    const picture = new Picture(() => {})
    assert.ok(picture.warning)
    picture.edit({ twist: 31 })
    assert.equal(picture.warning, '')
    assert.equal(new Picture(() => {}).value.twist, 31)
  }
})

test('a retry also respects a change to Classic in the saved picture', t => {
  const store = storage(t)
  const picture = new Picture(() => {})
  picture.edit({ twist: 11 })
  store.full = true
  picture.edit({ twist: 12 })
  store.full = false
  const key = 'phosphor.scene.v2', classic = [10, 20, 30]
  store.setItem(key, JSON.stringify({ scene: store.scene(), pins: [], classic }))
  picture.pin()
  assert.deepEqual(JSON.parse(store.getItem(key)).classic, classic)
  assert.equal(store.scene().twist, 11)
  assert.equal(store.pins()[0].twist, 12)
})

test('Undo with nothing to undo leaves the other tab’s picture alone', t => {
  const store = storage(t)
  const one = new Picture(() => {}), two = new Picture(() => {})
  two.edit({ twist: 11 })
  one.travel(false)
  one.travel(true)
  assert.equal(store.scene().twist, 11)
  two.travel(false)
  assert.equal(store.scene().twist, one.value.twist, 'a real undo is saved')
})

test('one damaged pin costs neither the other pins nor its own data', t => {
  const good = looks[0].values
  const damaged = { ...good, twist: 'left' }
  const { model, strength } = dials.defaults
  const store = storage(t, { scene: { ...good, twist: 7, model, strength }, pins: [good, damaged, { ...good, fold: 9 }], classic: [80, 65, 75] })
  const picture = new Picture(() => {})
  assert.equal(picture.value.twist, 7)
  assert.equal(picture.presets.length, looks.length + 2)
  assert.match(picture.warning, /could not be read/)
  picture.edit({ twist: 8 })
  assert.equal(store.pins().length, 3)
  assert.deepEqual(store.pins()[2], damaged)
})

const blank = new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : blank), apply: () => blank, set: () => true })
function page(t) {
  const target = new EventTarget()
  const video = () => Object.assign(new EventTarget(), {
    readyState: 4, videoWidth: 160, videoHeight: 90, async play() {}, load() {}, pause() {}, removeAttribute() {},
  })
  const canvas = () => ({ width: 156, height: 96, getContext: () => blank, toDataURL: () => 'data:' })
  stub(t, {
    document: Object.assign(target, { createElement: name => (name === 'video' ? video() : canvas()) }),
    window: { setTimeout },
    ImageData: class { constructor(w, h) { this.data = new Uint8ClampedArray(w * h * 4) } },
  })
  return target
}

// The handler the page itself would run for a slider.
function moves(template) {
  for (const [i, text] of (template?.strings ?? []).entries()) if (text.endsWith('@input=')) return template.values[i]
  for (const value of template?.values ?? []) {
    const found = moves(value)
    if (found) return found
  }
}
function hold(editor, key, pointerId, run = moves(editor.control(key)), isPrimary = true, focus = () => {}) {
  let captured = false
  const slider = Object.assign(new EventTarget(), {
    value: '', matches: () => true, focus,
    setPointerCapture() { captured = true }, hasPointerCapture: () => captured, releasePointerCapture() { captured = false },
    closest: () => (key ? { dataset: { key } } : null),
  })
  editor.begin({ button: 0, isPrimary, pointerId, target: slider, preventDefault() {} })
  return Object.assign(slider, { move(n) {
    slider.value = String(n)
    slider.valueAsNumber = n
    // Node runs listeners in registration order. The browser runs the
    // range handler after any capture listener on this thumb.
    slider.addEventListener('input', run)
    slider.dispatchEvent(new Event('input'))
    slider.removeEventListener('input', run)
  } })
}
const watched = target => ['pointerup', 'pointercancel', 'pointermove', 'keydown'].reduce((n, type) => n + getEventListeners(target, type).length, 0)

test('a pointer gone before capture cannot leave a picture in preview', t => {
  const store = storage(t)
  const target = page(t)
  const picture = new Picture(() => {})
  const editor = new Editor(picture, {}, {}, () => {}, () => {}, () => {})
  for (const gone of [true, false]) {
    const slider = {
      matches: () => true, closest: () => ({ dataset: { key: 'trail' } }), focus() {},
      setPointerCapture() { if (gone) throw new DOMException('Ended', 'NotFoundError') },
      hasPointerCapture: () => false,
    }
    let stopped = false
    editor.begin({ button: 0, pointerId: 1, isPrimary: true, target: slider, preventDefault() { stopped = true } })
    assert.ok(stopped && !picture.dragging)
    assert.equal(watched(target), 0)
  }
  picture.edit({ twist: 17 })
  assert.equal(store.scene().twist, 17)
})

test('an exact picture entry is independent of a slider press on either side of it', t => {
  const store = storage(t)
  const target = page(t)
  const picture = new Picture(() => {})
  const editor = new Editor(picture, {}, {}, () => {}, () => {}, () => {})
  const { trail } = picture.value
  const enter = n => {
    const field = editor.exact('fold')
    const commit = field.values[field.strings.findIndex(text => text.endsWith('@change='))]
    commit({ currentTarget: { value: String(n), valueAsNumber: n, validity: { valid: true } } })
  }
  const slider = hold(editor, 'trail', 1)
  slider.move(75)
  enter(17)
  slider.move(76)
  editor.end({ type: 'pointerup', pointerId: 1 })
  target.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 1 }))
  assert.deepEqual([store.scene().trail, store.scene().fold], [trail, 17])
  // Focusing a slider hands over a number still being typed before its drag.
  hold(editor, 'trail', 2, undefined, true, () => enter(18)).move(77)
  assert.ok(picture.dragging)
  editor.end({ type: 'pointerup', pointerId: 2 })
  assert.deepEqual([store.scene().trail, store.scene().fold], [77, 18])
  picture.travel(false)
  assert.deepEqual([picture.value.trail, picture.value.fold], [trail, 18])
})

test('a cancelled slider drag stays cancelled until its own pointer lets go', t => {
  storage(t)
  const target = page(t)
  const send = (type, props) => target.dispatchEvent(Object.assign(new Event(type), props))
  const picture = new Picture(() => {})
  picture.edit({ palette: 3 })
  picture.travel(false)
  const { trail } = picture.value
  const editor = new Editor(picture, {}, {}, () => {}, () => {}, () => {})
  const slider = hold(editor, 'trail', 1)
  slider.move(50)
  assert.equal(picture.value.trail, 50)
  editor.finish()
  const still = why => {
    for (const n of [51, 52]) slider.move(n)
    assert.equal(picture.value.trail, trail, why)
    assert.equal(slider.value, String(trail), why)
    assert.equal(picture.history.canUndo, false, why)
    assert.equal(picture.history.canRedo, true, why)
  }
  still('Escape')
  send('keydown', { key: 'Escape' })
  send('keydown', { key: 'Shift' })
  still('another key')
  send('pointerup', { pointerId: 2 })
  send('pointermove', { pointerId: 1, buttons: 1 })
  still('another pointer')
  // A second finger can still use another slider, and cancel that too.
  const { fold } = picture.value
  const other = hold(editor, 'fold', 2, undefined, false)
  other.move(12)
  assert.equal(picture.value.fold, 12)
  editor.finish()
  other.move(13)
  assert.deepEqual([picture.value.fold, other.value], [fold, String(fold)])
  still('a second cancelled drag')
  send('pointerup', { pointerId: 2 })
  still('its release')
  send('pointerup', { pointerId: 1 })
  assert.equal(watched(target), 0)
  slider.move(60)
  assert.equal(picture.value.trail, 60, 'the next change counts')
  hold(editor, 'trail', 1).move(70)
  editor.finish()
  assert.ok(watched(target))
  send('pointermove', { pointerId: 1, buttons: 0 })
  assert.equal(watched(target), 0, 'a release outside the window ends it too')
  const taken = hold(editor, 'trail', 3)
  taken.move(71)
  editor.end({ type: 'pointercancel', pointerId: 3 })
  editor.end({ type: 'lostpointercapture', pointerId: 3 })
  assert.equal(watched(target), 0, 'the browser took the pointer')
  taken.move(72)
  assert.equal(picture.value.trail, 72, 'so the slider is free')
})

test('a cancelled slider leaves the same setting free in the other window', t => {
  const store = storage(t)
  const target = page(t)
  const picture = new Picture(() => {})
  const editor = new Editor(picture, {}, {}, () => {}, () => {}, () => {})
  const before = picture.value.trail
  const sculpt = hold(editor, 'trail', 1)
  sculpt.move(42)
  editor.finish()
  const explorer = hold(editor, 'trail', 2, undefined, false)
  explorer.move(73)
  sculpt.move(50)
  assert.deepEqual([picture.value.trail, sculpt.value], [73, '73'])
  editor.end({ type: 'pointerup', pointerId: 2 })
  sculpt.move(51)
  assert.equal(store.scene().trail, 73)
  target.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 1 }))
  assert.equal(getEventListeners(sculpt, 'input').length, 0)
  picture.travel(false)
  assert.equal(picture.value.trail, before)
  assert.equal(picture.history.canUndo, false)
})

test('a second finger cannot lend its input to an active drag or edit after that drag ends', t => {
  const store = storage(t)
  const target = page(t)
  const picture = new Picture(() => {})
  const { fold } = picture.value
  const editor = new Editor(picture, {}, {}, () => {}, () => {}, () => {})
  const first = hold(editor, 'trail', 1)
  first.move(35)
  const second = hold(editor, 'fold', 2, undefined, false)
  second.move(12)
  first.move(37)
  editor.end({ type: 'pointerup', pointerId: 1 })
  second.move(13)
  target.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 2 }))
  assert.deepEqual([store.scene().trail, store.scene().fold], [37, fold])
  assert.equal(watched(target), 0)
  picture.travel(false)
  assert.equal(picture.history.canUndo, false)
})

test('losing Video mix releases just that drag before the next picture edit', async t => {
  const store = storage(t)
  const target = page(t)
  const track = Object.assign(new EventTarget(), { getSettings: () => ({}), stop() {} })
  const camera = { getTracks: () => [track], getVideoTracks: () => [track] }
  stub(t, { navigator: { mediaDevices: { getUserMedia: async () => camera } } })
  const input = new VideoInput(() => {})
  const picture = new Picture(() => {})
  const editor = new Editor(picture, input, { panel() {} }, () => {}, () => {}, () => {})
  for (const moved of [true, false]) {
    await input.open('Camera')
    const slider = hold(editor, undefined, 1, moves(editor.video()))
    if (moved) slider.move(20)
    track.dispatchEvent(new Event('ended'))
    assert.equal(input.feed, undefined)
    target.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 1 }))
    assert.equal(picture.dragging, false)
    moves(editor.control('damage'))({ currentTarget: { valueAsNumber: moved ? 23 : 24 } })
    assert.equal(store.scene().damage, moved ? 23 : 24)
    assert.equal(watched(target), 0)
  }
  await input.open('Camera')
  hold(editor, 'trail', 3).move(77)
  input.stop()
  assert.equal(picture.dragging, true, 'a picture slider still owns its gesture')
  editor.end({ type: 'pointerup', pointerId: 3 })
  assert.equal(store.scene().trail, 77)
})

test('Escape also cancels a Video mix drag', t => {
  storage(t)
  const target = page(t)
  const input = new VideoInput(() => {})
  input.feed = { element: blank, name: 'Clip' }
  const editor = new Editor(new Picture(() => {}), input, { panel() {} }, () => {}, () => {}, () => {})
  // The first slider of the Video page is its mix.
  const grab = () => hold(editor, undefined, 1, moves(editor.video()))
  const slider = grab()
  slider.move(20)
  slider.move(10)
  assert.equal(input.mix, 10)
  editor.finish()
  assert.equal(input.mix, 62)
  slider.move(11)
  assert.equal(input.mix, 62)
  assert.equal(slider.value, '62')
  target.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 1 }))
  grab().move(30)
  editor.finish(false)
  assert.equal(input.mix, 30)
  input.fade()
  grab()
  editor.finish()
  assert.ok(input.sweep, 'a press that moved nothing leaves the fade running')
  editor.close()
})

test('Undo works from sliders, lists and the page, and leaves nothing behind', async t => {
  const store = storage(t)
  const target = page(t)
  class Element extends EventTarget {
    constructor(tag, type = '') {
      super()
      Object.assign(this, { tag, type })
    }
    matches(selector) {
      return selector.split(',').includes(this.tag)
    }
  }
  const globals = {
    HTMLElement: Element, HTMLInputElement: class extends Element {}, HTMLSelectElement: class extends Element {},
    customElements: { define() {}, get() {} }, screen: { width: 1920, height: 1080 },
    matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
    ResizeObserver: class { observe() {} disconnect() {} }, cancelAnimationFrame() {},
    window: Object.assign(new EventTarget(), { setTimeout }), requestAnimationFrame: () => 0,
  }
  stub(t, globals)
  const { createElement } = target
  Object.assign(target, {
    body: target, createTreeWalker() {}, append() {},
    createElement: name => (name === 'canvas' ? createElement(name) : blank),
  })
  const { outputFiles } = await build({
    stdin: { contents: "export { Phosphor } from '@phosphor/sdk/studio'", resolveDir: phosphor },
    alias: Object.fromEntries([...targets].map(([id, path]) => [id, './' + path])),
    format: 'esm', target: 'es2022', platform: 'node', bundle: true, write: false, loader: { '.css': 'text' },
    plugins: [{ name: 'lit', setup(b) {
      b.onResolve({ filter: /^lit$/ }, () => ({ path: 'lit', namespace: 'lit' }))
      b.onLoad({ filter: /.*/, namespace: 'lit' }, () => ({ contents: `
        export const nothing = Symbol(), noChange = Symbol(), unsafeCSS = String
        export const html = (strings, ...values) => ({ strings, values }), svg = html, css = html
        export class LitElement extends EventTarget { requestUpdate() {} connectedCallback() {} disconnectedCallback() {} }` }))
    } }],
  })
  const { Phosphor } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
  const host = new Phosphor()
  host.renderRoot = { querySelector: () => ({ active: false, focus() {} }) }
  host.connectedCallback()
  const press = (where, from, options = {}) => {
    const event = Object.assign(new Event('keydown', { cancelable: true }), {
      key: 'z', ctrlKey: true, composedPath: () => [from, where], ...options,
    })
    where.dispatchEvent(event)
    return event.defaultPrevented
  }
  const { picture } = host
  const range = new globals.HTMLInputElement('input', 'range')
  for (const [where, from] of [[host, range], [host, new globals.HTMLSelectElement('select')], [target, target]]) {
    const { twist } = picture.value
    picture.edit({ twist: 12 })
    assert.equal(press(where, from), true, from.tag)
    assert.equal(picture.value.twist, twist, from.tag)
  }
  picture.edit({ twist: 13 })
  for (const flags of [{ isComposing: true }, { keyCode: 229 }, { altKey: true }])
    assert.equal(press(host, range, flags), false, JSON.stringify(flags))
  assert.equal(press(host, new globals.HTMLInputElement('input', 'number')), false)
  assert.equal(picture.value.twist, 13, 'a number field keeps its own Undo')
  picture.travel(false)
  const other = new Picture(() => {})
  other.edit({ twist: 14 })
  press(host, range)
  press(target, target)
  assert.equal(store.scene().twist, 14)
  const cancel = () => host.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape', composedPath: () => [range, host] }))
  const { trail } = picture.value
  hold(host.editor, 'trail', 1).move(40)
  assert.equal(picture.value.trail, 40)
  cancel()
  assert.deepEqual([picture.dragging, picture.value.trail], [false, trail])
  target.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 1 }))
  host.showVolume = true
  hold(host.editor, 'trail', 1).move(50)
  assert.equal(picture.value.trail, 50)
  cancel()
  assert.equal(picture.dragging, false)
  assert.equal(picture.value.trail, trail)
  assert.equal(host.showVolume, true, 'the drag comes before the open menu')
  cancel()
  assert.equal(host.showVolume, false)
  target.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 1 }))
  // Only a picture that stops moving is drawn afresh.
  let rests = 0
  host.light = { draw() {}, rest() { rests++ } }
  host.performing = true
  host.player.shared = { sensors: { read: silence, close() {} }, source: { disconnect() {} }, stream: { getTracks: () => [] } }
  const frame = () => {
    host.dirty = true
    host.tick(performance.now())
    return rests
  }
  host.reduce = { matches: true }
  assert.equal(frame(), 0, 'listening')
  host.player.unshare()
  host.held = true
  assert.equal(frame(), 0, 'Hold keeps its frame')
  host.held = false
  assert.equal(frame(), 1, 'stopped')
  // Removing the app during a drag must not listen on without it.
  hold(host.editor, 'trail', 1).move(50)
  host.disconnectedCallback()
  assert.equal(picture.dragging, false)
  assert.equal(watched(target), 0)
})

test('a video that ends takes only itself away', async t => {
  page(t)
  const grants = []
  const ask = () => new Promise(resolve => grants.push(resolve))
  stub(t, { navigator: { mediaDevices: { getUserMedia: ask, getDisplayMedia: ask } } })
  const stream = () => {
    const track = Object.assign(new EventTarget(), {
      readyState: 'live', getSettings: () => ({ displaySurface: 'browser' }), stop() { this.readyState = 'ended' },
    })
    return { track, getTracks: () => [track], getVideoTracks: () => [track] }
  }
  const ended = ({ track }) => {
    track.readyState = 'ended'
    track.dispatchEvent(new Event('ended'))
  }
  const input = new VideoInput(() => {})
  const tab = stream(), camera = stream(), late = stream()
  let opening = input.open('Tab')
  grants.pop()(tab)
  await opening
  // The picture on screen ends while the next source is still being chosen.
  opening = input.open('Camera')
  ended(tab)
  assert.equal(input.feed, undefined)
  assert.ok(input.pending)
  grants.pop()(camera)
  await opening
  assert.equal(input.feed.name, 'Camera')
  // A picture that breaks while its replacement is chosen goes the same way.
  const again = stream()
  const broken = input.feed.element
  opening = input.open('Tab')
  broken.dispatchEvent(new Event('error'))
  assert.equal(input.feed, undefined)
  assert.equal(camera.track.readyState, 'ended')
  assert.ok(input.pending, 'the replacement is still wanted')
  grants.pop()(again)
  await opening
  assert.equal(input.feed.name, 'Tab')
  broken.dispatchEvent(new Event('error'))
  assert.equal(input.feed.name, 'Tab')
  // A replacement ends before its first frame. The picture on screen stays.
  const element = document.createElement
  let fail
  document.createElement = name => Object.assign(element(name), { play: () => new Promise((_, reject) => { fail = reject }) })
  opening = input.open('Camera')
  grants.pop()(late)
  await new Promise(setImmediate)
  ended(late)
  fail(Error('AbortError'))
  await opening
  assert.equal(input.feed.name, 'Tab')
  assert.equal(again.track.readyState, 'live')
  assert.equal(input.pending, undefined)
})

test('closing the player during a load leaves nothing busy', async t => {
  let decode
  stub(t, { OfflineAudioContext: class {
    decodeAudioData() {
      return new Promise(resolve => { decode = resolve })
    }
  } })
  const player = new Player(() => {})
  const loading = player.load({ name: 'two.wav', arrayBuffer: async () => new ArrayBuffer(1) })
  await new Promise(setImmediate)
  assert.equal(player.busy, true)
  player.close()
  assert.equal(player.busy, false)
  decode({ duration: 3, length: 240, numberOfChannels: 1, getChannelData: () => new Float32Array(240) })
  await loading
  assert.equal(player.name, 'Afterglow')
  let read
  void player.load({ name: 'three.wav', arrayBuffer: () => new Promise(resolve => { read = resolve }) })
  player.close()
  decode = undefined
  read(new ArrayBuffer(1))
  await new Promise(setImmediate)
  assert.equal(decode, undefined, 'a cancelled file is not decoded')
})

test('a kick never flips a deep fractal between the two readers', () => {
  let limited = 0
  for (const height of [900, 1080]) for (let fractal = 1; fractal < fractals.length; fractal++) for (const depth of [2, 5, 8, 12, 13]) {
    const scene = { ...dials.defaults, fractal, depth, model: 0, strength: 92 }
    const gate = new DepthGate()
    let last, flips = 0
    // Reduced motion and pauses pass no time step. Only the clock counts.
    for (let i = 0; i < 1200; i++) {
      const age = (i % 30) / 60
      const levels = { ...silence(), bass: .75 * Math.exp(-age / .2), bassHit: Math.exp(-Math.log(20) * age / .26), mid: .3 }
      const t = 1.5 + i / 60 * scene.drift / 48
      const fine = gate.fine(orbitFrame(height, fractals[fractal].value, scene, respond(models[0], levels, scene.strength), t), scene, i * 1000 / 60)
      if (last !== undefined && fine !== last) flips++
      last = fine
    }
    if (last) limited++
    assert.ok(flips <= 1, fractals[fractal].name + ' ' + depth + ' ' + flips)
  }
  assert.ok(limited > 20, 'the sweep reaches the limit')
  const deep = { ...dials.defaults, fractal: 1, depth: 16 }
  const gate = new DepthGate()
  const at = scene => gate.fine({ scale: scene === deep ? 1e-9 : 1e-3, centerX: 0, centerY: 0 }, scene, 0)
  for (const change of [{ depth: 0 }, { zoom: 40 }, { fractal: 2 }]) {
    assert.equal(at(deep), true)
    assert.equal(at({ ...deep }), true, 'the same view waits')
    assert.equal(at({ ...deep, ...change }), false, 'a new ' + Object.keys(change) + ' is judged at once')
  }
  // A view that drifts over the limit again and again changes less and less.
  const changes = []
  let last = true
  gate.fine({ scale: 1e-9, centerX: 0, centerY: 0 }, deep, 0)
  for (let s = 1; s <= 600; s++) {
    const fine = gate.fine({ scale: s % 20 ? 1e-3 : 1e-9, centerX: 0, centerY: 0 }, deep, s * 1000)
    if (fine !== last) changes.push(s)
    last = fine
  }
  assert.deepEqual(changes, [12, 20], 'the second wait outlasts the drift')
  const waits = []
  let now = 0
  for (gate.rest(); waits.length < 6; now += 1e6) {
    let wait = 0
    gate.fine({ scale: 1e-9, centerX: 0, centerY: 0 }, deep, now)
    while (gate.fine({ scale: 1e-3, centerX: 0, centerY: 0 }, deep, now + wait * 1000)) wait++
    waits.push(wait)
  }
  assert.deepEqual(waits, [12, 24, 48, 96, 96, 96])
})

test('the live stage leaves the soft reader after twelve real seconds, also with reduced motion', t => {
  page(t)
  let now = 5000
  t.mock.method(performance, 'now', () => now)
  const sized = (canvas, extra) => new Proxy(extra, { get: (own, key) => (key === 'canvas' ? canvas : key in own ? own[key] : blank[key]), set: () => true })
  const canvas = () => {
    const at = { width: 1920, height: 1080, clientWidth: 1920, clientHeight: 1080 }
    const contexts = {
      '2d': sized(at, { getImageData: (_x, _y, w, h) => new ImageData(w, h) }),
      webgl2: sized(at, {
        getParameter: () => 16384, isContextLost: () => false,
        get drawingBufferWidth() { return at.width }, get drawingBufferHeight() { return at.height },
      }),
    }
    return Object.assign(at, { getContext: name => contexts[name] })
  }
  stub(t, { devicePixelRatio: 1, WebGL2RenderingContext: class {} })
  document.createElement = canvas
  const quiet = respond(models[0], silence(), 92)
  const kick = respond(models[0], { ...silence(), bass: .75, bassHit: 1, mid: .3 }, 92 * .2)
  const edge = f => f.scale / Math.max(1, Math.abs(f.centerX), Math.abs(f.centerY)) * 2 ** 22
  let scene
  for (let fractal = 1; !scene && fractal < fractals.length; fractal++) for (let depth = 1; depth <= 16; depth++) for (let zoom = 100; zoom <= 200; zoom++) {
    const s = { ...dials.defaults, fractal, depth, zoom, drift: 0 }
    const of = m => edge(orbitFrame(1080, fractals[fractal].value, s, m, 1.5))
    if (of(kick) < .999 && of(quiet) > 1.001) scene ??= s
  }
  assert.ok(scene, 'one view lies between a kick and silence')
  for (const reduced of [true, false]) {
    const display = { dimensions: () => ({ width: 1920, height: 1080 }), limits: { quality: 'High' } }
    const light = new Light(canvas(), display)
    const input = { draw() {}, revision: 0, mix: 0 }
    const draw = (motion, after, change) => {
      now += after * 1000
      light.draw({ ...scene, ...change }, motion, .1, reduced, input)
      return display.effects.startsWith('WebGL 2')
    }
    assert.equal(draw(quiet, .2), true, 'sharp')
    assert.equal(draw(kick, .2), false, 'a kick reaches the limit')
    for (let i = 0; i < 4; i++) assert.equal(draw(quiet, 2.9), false, 'and the reader stays on')
    assert.equal(draw(quiet, .5), true, 'until twelve seconds have passed')
    assert.equal(draw(kick, .2), false)
    light.rest()
    assert.equal(draw(quiet, .2), true, 'a stopped picture is sharp at once')
    assert.equal(draw(kick, .2), false)
    draw(quiet, .2, { fractal: 0 })
    assert.equal(draw(quiet, .2), true, 'and so is one that was switched off')
  }
})

test('a palette or form choice survives cancellation of a held slider', t => {
  const store = storage(t)
  const target = page(t)
  const picture = new Picture(() => {})
  const editor = new Editor(picture, {}, {}, () => {}, () => {}, () => {})
  const { trail } = picture.value
  for (const [key, group, pointerId] of [['form', 0, 1], ['palette', 1, 2]]) {
    const original = picture.value[key]
    const pick = original === 0 ? 1 : 0
    const slider = hold(editor, 'trail', pointerId)
    slider.move(75)
    const item = editor.shape().values[group][pick]
    item.values[item.strings.findIndex(text => text.endsWith('@click='))]()
    slider.move(76)
    editor.end({ type: 'pointercancel', pointerId })
    target.dispatchEvent(Object.assign(new Event('pointercancel'), { pointerId }))
    assert.deepEqual([picture.value.trail, picture.value[key]], [trail, pick])
    assert.deepEqual([store.scene().trail, store.scene()[key]], [trail, pick])
    picture.travel(false)
    assert.deepEqual([picture.value.trail, picture.value[key]], [trail, original])
  }
})

test('the reusable Phosphor element owns its frames and readers, never the host player', async t => {
  const { JSDOM } = await import('jsdom')
  const { outputFiles, metafile } = await build({
    stdin: {
      contents: `export * from '@phosphor/sdk/visualizer'
        export { Light } from '@phosphor/sdk/light'`,
      resolveDir: phosphor,
    },
    alias: Object.fromEntries([...targets].map(([id, path]) => [id, './' + path])),
    format: 'iife', globalName: 'picture', platform: 'browser', target: 'es2022',
    bundle: true, write: false, metafile: true,
  })
  for (const file of Object.keys(metafile.inputs)) {
    assert.doesNotMatch(file, /examples\/|packages\/waterfall-core\/(?:music\/|phosphor\/(?:studio|live|editor|player|automation)\.ts)/)
  }
  const { window } = new JSDOM('<main></main>', { runScripts: 'outside-only', pretendToBeVisual: true })
  t.after(() => window.close())
  const { document } = window
  const reduced = Object.assign(new window.EventTarget(), { matches: false })
  window.matchMedia = () => reduced
  window.ResizeObserver = class { observe() {} disconnect() {} }
  window.HTMLCanvasElement.prototype.getContext = () => null
  const queue = new Map()
  let token = 0
  window.requestAnimationFrame = fn => { queue.set(++token, fn); return token }
  window.cancelAnimationFrame = id => queue.delete(id)
  const tick = () => {
    const callbacks = [...queue.values()]
    queue.clear()
    for (const run of callbacks) run(token * 100)
  }
  const { Light } = window.eval(outputFiles[0].text + '\npicture')
  const frames = []
  Light.prototype.draw = (scene, motion, dt, held) => frames.push({ scene, dt, held })
  const view = document.createElement('phosphor-visualizer')
  Object.defineProperties(view, { clientWidth: { value: 640 }, clientHeight: { value: 360 } })
  let opened = 0, closed = 0
  view.openSignal = () => {
    opened++
    return { read: silence, close: () => closed++ }
  }
  document.body.append(view)
  await view.updateComplete
  tick()
  const canvas = view.shadowRoot.querySelector('canvas')
  assert.ok(canvas.hasAttribute('inert'))
  assert.equal(frames.length, 1)
  assert.equal(opened, 1)
  view.scene = { ...view.scene, ...looks[0].values }
  await view.updateComplete
  tick()
  assert.equal(view.shadowRoot.querySelector('canvas'), canvas)
  assert.equal(frames.at(-1).scene, view.scene)
  assert.deepEqual([opened, closed, queue.size], [1, 0, 1])
  reduced.matches = true
  reduced.dispatchEvent(new window.Event('change'))
  tick()
  assert.equal(frames.at(-1).held, true)
  assert.deepEqual([opened, closed, queue.size], [1, 1, 0])
  view.paused = false
  await view.updateComplete
  tick()
  assert.equal(frames.at(-1).dt, 0)
  assert.equal(opened, 2)
  for (const hidden of [true, false]) {
    Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
    document.dispatchEvent(new window.Event('visibilitychange'))
    tick()
    assert.equal(queue.size, hidden ? 0 : 1)
  }
  view.remove()
  assert.deepEqual([opened, closed, queue.size], [3, 3, 0])
  document.body.append(view)
  await view.updateComplete
  tick()
  view.close()
  view.close()
  assert.deepEqual([opened, closed, queue.size], [4, 4, 0])
  view.remove()
  const failure = new Error('Reader unavailable')
  view.openSignal = () => { throw failure }
  let error
  view.addEventListener('phosphor-error', event => { error = event.detail })
  document.body.append(view)
  await view.updateComplete
  tick()
  assert.equal(error, failure)
  assert.equal(queue.size, 0)
})
