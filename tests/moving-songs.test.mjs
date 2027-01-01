// EQs with moving bands inside a song: their delay on the Master, the first
// Play, and presets from before bands could move. The graph is a fake one with
// the real worklets, see moving-graph.mjs.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { constellation, createInsert, fresh, MusicProject, MusicTransport } from './midi/workstation.mjs'
import { studio } from './moving-graph.mjs'
import { Sound } from './transport/sound-desk.mjs'

// The song finds the simulator by the names in its list of exports.
const names = createRequire(resolve('src/package.json'))
const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { createInsert } from './src/sim/insert'
    export { rackEQs } from './src/sim/insert-path'
    export { readyToMove } from './src/sim/moving-path'
    export { deviceKeys, eqFields } from './src/sim/insert-design'
    export { eqSeconds } from './src/sim/audio-timing'
    export { SoundMixer } from './src/sim/sound-morph'
    export { defaults } from './src/sim/settings'
    export { InsertLibrary } from './src/ui/insert-library'
    export { editRoute } from './src/sim/routing'
    export { MusicProject } from './examples/mixer/waterfallmusic/project'
    export { MusicTransport } from './examples/mixer/waterfallmusic/transport'
    export { dynamicProcessor, spectralProcessor } from './src/sim/moving-names'
  ` },
  plugins: [{ name: 'names', setup(b) {
    b.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: names.resolve(path) }))
    b.onResolve({ filter: /moving-names$/ }, () => ({ path: 'names', namespace: 'names' }))
    b.onLoad({ filter: /.*/, namespace: 'names' }, () => ({ resolveDir: process.cwd(),
      contents: `export { dynamicProcessor } from './src/audio/dynamic-eq'; export { spectralProcessor } from './src/audio/spectral-eq'` }))
  } }],
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', loader: { '.css': 'empty', '.svg': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const rate = 48000, nothing = () => {}
/** Where a click comes out, in frames after it went in, and how loud. */
function clicks(play, input, output, at, length) {
  const x = new Float32Array(length)
  x[at] = .1
  const [y] = play(input, output, [x, x])
  return [...y.entries()].filter(([, v]) => Math.abs(v) > .001).map(([i, v]) => [i - at, Math.round(v * 1000) / 1000])
}

test('a Classic EQ with a spectral band on one deck of a blend gives one attack', async () => {
  // Classic has no delay of its own. The desk once took that for none at all,
  // and each deck played the same click at its own time.
  for (const engine of [0, 1]) {
    const { ctx, play } = studio(rate), source = ctx.createGain(), sum = ctx.createGain(), output = ctx.createGain()
    const master = m.createInsert('Master', sum, output)
    const voices = [0, 1].map(() => {
      const input = ctx.createGain(), level = ctx.createGain()
      level.gain.value = .5
      source.connect(input)
      level.connect(sum)
      const eq = m.createInsert('Master', input, level)
      let order = []
      return {
        eq, get masterSeconds() { return eq.seconds }, get ready() { return eq.ready },
        setMasterOrder(next) { order = next }, updateScene(s) { eq.updateMaster(s, order) },
      }
    })
    const still = { update: nothing }
    const fade = { levels: { blend: nothing, bus: 55 }, limiter: { ...still, seconds: 0 }, dive: still, image: still, move: nothing, master }
    const mixer = Object.assign(Object.create(m.SoundMixer.prototype), {
      ctx, fade, voices, library: {}, changes: [], active: 0, releaseAt: 0, route: { order: [], deck: [], shared: [], crossed: false },
      heldPads: new Map(), beginnings: new Map(), begins: nothing, releaseDetachedPads: nothing, refreshViews: nothing, followPad: nothing,
    })
    const plain = { ...m.defaults, effectChains: { Master: ['EQ'] }, audioPanFord: 0, audioEqEngine: engine, audioEqCRange: -6, audioEqCThreshold: 0 }
    const spectral = { ...plain, audioEqCSpectral: 1 }
    mixer.updateScene(plain, 0, undefined, { side: 'A', reverse: false, shown: side => ({ settings: side === 'A' ? plain : spectral }), audioProgress: .5 })
    await mixer.ready
    const heard = clicks(play, source, output, 4096, 8192)
    assert.equal(heard.length, 1, engine + ' ' + JSON.stringify(heard))
    for (const voice of voices) voice.eq.close()
    master.close()
  }
})

test('a flat Master has the delay of its engine, whether anyone looks at it or not', async () => {
  // Natural phase, and Minimum phase at twice the rate. The linear engines wait
  // in the same way, but seconds of them take this fake graph a minute.
  for (const engine of [{ audioEqEngine: 9 }, { audioEqEngine: 1, audioEqOversample: 1 }]) {
    const { ctx, play } = studio(rate), input = ctx.createGain(), output = ctx.createGain(), rack = m.createInsert('Master', input, output)
    const hear = async settings => {
      rack.updateMaster({ ...m.defaults, audioEqEngine: 0, ...settings }, ['EQ'])
      await rack.ready
      return clicks(play, input, output, 3200, 4096)
    }
    assert.deepEqual(await hear({}), [[0, .1]])
    const wanted = Math.round(m.eqSeconds({ ...m.defaults, ...engine }, m.deviceKeys('Master'), rate) * rate)
    assert.ok(wanted > 0 && wanted < 800, 'the click still comes out: ' + wanted)
    assert.deepEqual((await hear(engine)).map(([at]) => at), [wanted])
    // Another panel once moved it, by listening.
    const view = rack.scope.open(false)
    assert.deepEqual((await hear(engine)).map(([at]) => at), [wanted])
    view.close()
    rack.close()
  }
})

test('the EQs of a song are ready to move before its first note', async () => {
  const { ctx } = studio(rate), loaded = [], install = ctx.audioWorklet.addModule
  ctx.audioWorklet.addModule = async url => { loaded.push(await (await fetch(url)).text()); return install(url) }
  const prepare = s => m.readyToMove(ctx, () => m.rackEQs(s)), racked = { ...m.defaults, effectChains: { Master: ['EQ'] } }
  await prepare(racked)
  assert.equal(loaded.length, 0, 'a song without moving bands loads nothing')
  // An EQ that was taken out keeps its settings, and nobody hears them.
  await prepare({ ...racked, effectChains: { Master: [] }, audioEqCRange: -6, audioEqCSpectral: 1 })
  assert.equal(loaded.length, 0, 'nor does one whose EQ has been taken out')
  // Measuring one strip should not require an unrelated strip's worklet.
  await m.readyToMove(ctx, () => m.rackEQs({ ...racked, audioEqCRange: -6 }, ['TapeA']))
  assert.equal(loaded.length, 0)
  await prepare({ ...racked, audioEqCRange: -6 })
  assert.equal(loaded.length, 1)
  assert.ok(loaded[0].includes(m.dynamicProcessor))
  await prepare({ ...racked, audioEqCRange: -6, audioEqCSpectral: 1 })
  assert.equal(loaded.length, 2)
  assert.ok(loaded[1].includes(m.spectralProcessor))
})

test('a preset from before bands could move leaves them at rest', () => {
  const older = Object.fromEntries(m.eqFields.filter(key => !/(Range|Threshold|Attack|Release|Spectral|Firm)$/.test(key)).map(key => [key, m.defaults[key]]))
  const recall = patch => {
    const library = Object.assign(new m.InsertLibrary('EQ', m.eqFields, nothing), { open: true, rows: [{ name: 'Mine', patch }], selected: 'Mine' })
    let sent
    // The handler of the Recall button. The bundler may put a number after its name.
    const within = part => Array.isArray(part) ? part.flatMap(within) : part?.values ? within(part.values) : [part]
    within(library.render('Master', m.defaults, patch => { sent = patch })).find(value => /^load\d*$/.test(value?.name))()
    return sent
  }
  assert.equal(Object.keys(older).length, 91)
  const old = recall(older)
  const prior = Object.fromEntries(m.eqFields.filter(key => !key.endsWith("Firm")).map(key => [key, m.defaults[key]]))
  const restored = recall({ ...prior, audioEqCRange: -6 })
  assert.equal(restored.audioEqCFirm, 0)
  assert.equal(restored.audioEqCRange, -6)
  assert.equal(old.audioEqCRange, 0)
  assert.equal(old.audioEqSideHSpectral, 0)
  assert.equal(Object.keys(old).length, m.eqFields.length)
  // One that knows them says so itself.
  assert.equal(recall({ ...older, audioEqCRange: -6 }).audioEqCRange, -6)
  assert.equal('audioEqDRange' in recall({ ...older, audioEqCRange: -6 }), false)
  // One that holds a few dials changes those, and a band only when it sets all of it.
  assert.deepEqual(recall({ audioEqTrim: -3 }), { audioEqTrim: -3 })
  const one = { audioEqCHz: 900, audioEqCGain: 2, audioEqCQ: 1 }
  assert.deepEqual(Object.keys(recall(one)).filter(key => !(key in one)).sort(),
    ['Attack', 'Firm', 'Range', 'Release', 'Spectral', 'Threshold'].map(field => 'audioEqC' + field))
})

test('Play waits for a band that only a route opens, and tells when it cannot', async t => {
  // Only the authored settings were looked at. There the Range is 0, and the
  // first notes played before the processor had loaded.
  const before = globalThis.window
  globalThis.window = { setInterval: () => 1, setTimeout: () => 2 }
  t.after(() => { globalThis.window = before })
  const { ctx } = studio(rate), install = ctx.audioWorklet.addModule
  let go, asked = 0, broken = false
  ctx.audioWorklet.addModule = async url => {
    asked++
    await new Promise(done => { go = done })
    if (broken) throw Error('no')
    return install(url)
  }
  const song = new m.MusicProject(), started = []
  const audio = { context: ctx, resume: async () => {}, playbackWindow: at => started.push(at) }
  Object.defineProperty(song, 'audio', { value: new Proxy(audio, { get: (all, key) => key in all || key === 'lost' || key === 'keyTap' ? all[key] : nothing }) })
  song.tune({ effectChains: { Master: ['EQ'] }, shapeA: 'Square', phaseA: 0, depthA: 100, envelopeA: false, routes: {}, routeAmounts: {}, routeRanges: {} })
  song.tune(m.editRoute(song.settings, { key: 'audioEqCRange', bit: 1, amount: -.4 }))
  assert.equal(song.settings.audioEqCRange, 0)
  const transport = new m.MusicTransport(song)
  broken = true
  const failing = transport.play()
  await new Promise(setImmediate)
  assert.deepEqual([asked, started.length], [1, 0])
  go()
  await failing
  assert.deepEqual([transport.playing, transport.error, started.length], [false, 'The EQ could not load', 0])
  transport.close()
  song.close()
})

test('Play waits for a speaker selected while the first EQ loads without a rack', async t => {
  const { window: before, AudioBuffer: buffer } = globalThis
  Object.assign(globalThis, { window: { setInterval: () => 1, setTimeout: () => 2 }, AudioBuffer: Sound })
  t.after(() => Object.assign(globalThis, { window: before, AudioBuffer: buffer }))
  const { ctx } = studio(rate, () => [1, 0, 0, 0, 0]), install = ctx.audioWorklet.addModule
  delete ctx.startRendering
  ctx.addEventListener = nothing
  const song = new MusicProject(), seen = []
  song.tune({ effectChains: { Master: ['EQ'], TapeA: [], TapeB: [] }, audioEqCRange: -12 })
  song.audio = { context: ctx, resume: async () => {}, close: nothing, input: () => ctx.createGain(),
    playbackWindow: at => { if (at < 60) seen.push('sound') } }
  t.mock.method(song, 'update', nothing)
  const transport = new MusicTransport(song)
  t.after(() => { transport.close(); song.close() })
  ctx.setSinkId = async () => {
    await new Promise(setImmediate)
    seen.push('speaker')
  }
  ctx.audioWorklet.addModule = async url => {
    await install(url)
    transport.speakerChosen()
  }
  await transport.play()
  assert.equal(transport.playing, true, transport.error)
  assert.deepEqual(seen, ['speaker', 'sound'])
})

/** Play a song of its own with a moving EQ on the Master. Each processor waits
 * in `loads` until the test lets it through or refuses it. */
function starting(t, eq = {}) {
  const { window: before, AudioBuffer: buffer } = globalThis
  Object.assign(globalThis, { window: { setInterval: () => 1, setTimeout: () => 2 }, AudioBuffer: Sound })
  const { ctx } = studio(rate), install = ctx.audioWorklet.addModule, seen = [], loads = []
  delete ctx.startRendering
  ctx.createStereoPanner = () => Object.assign(ctx.createGain(), { pan: ctx.createGain().gain })
  ctx.addEventListener = nothing
  ctx.audioWorklet.addModule = async url => {
    const code = await (await fetch(url)).text()
    const works = await new Promise(done => loads.push({ spectral: code.includes(m.spectralProcessor), go: done }))
    if (!works) throw Error('no')
    await install(url)
  }
  const song = new MusicProject()
  song.tune({ effectChains: { Master: ['EQ'], TapeA: [], TapeB: [] }, audioEqCRange: -12, ...eq })
  song.audio = { context: ctx, resume: async () => {}, close: nothing, input: () => ctx.createGain(),
    // Only a window with an end lets sound through.
    playbackWindow: (_, end) => { if (end !== undefined) seen.push('sound') }, updateScene: nothing }
  const transport = new MusicTransport(song)
  t.after(() => {
    transport.close()
    song.close()
    Object.assign(globalThis, { window: before, AudioBuffer: buffer })
  })
  const turn = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate) }
  return { song, transport, seen, loads, turn }
}

for (const [what, edit, kept] of [
  ['the EQ', { effectChains: { Master: [], TapeA: [], TapeB: [] } }, []],
  ['its spectral band', { audioEqCSpectral: 0 }, ['whole']],
  ['nothing', {}, undefined],
]) test('a processor that fails after ' + what + ' was removed ' + (kept ? 'lets the song play' : 'is reported'), async t => {
  const { song, transport, seen, loads, turn } = starting(t, { audioEqCSpectral: 1 })
  const playing = transport.play()
  await turn()
  assert.deepEqual(loads.map(load => load.spectral), [false, true])
  song.tune(edit)
  const [whole, spectral] = loads
  spectral.go(false)
  await turn()
  // What is still needed can load longer than the other one took to fail.
  if (kept?.length) assert.deepEqual([transport.starting, seen], [true, []])
  whole.go(!kept || kept.length > 0)
  await playing
  assert.deepEqual([seen, transport.playing, transport.error],
    kept ? [['sound'], true, ''] : [[], false, 'The EQ could not load'])
})

test('Play waits for a band that opens while the speaker changes', async t => {
  // The EQ was looked at before the speaker, and not again. This cut then
  // missed the first notes, or all of them when its processor could not load.
  const { window: before, AudioBuffer: buffer, indexedDB: files } = globalThis
  Object.assign(globalThis, { window: { setInterval: () => 1, setTimeout: () => 2 }, AudioBuffer: Sound })
  t.after(() => Object.assign(globalThis, { window: before, AudioBuffer: buffer, indexedDB: files }))
  t.mock.method(constellation.glaciermill, 'create', () => ({ close: nothing, pulse: nothing, update: nothing }))
  for (const works of [true, false]) {
    const { ctx } = studio(rate, () => [1, 0, 0, 0, 0]), install = ctx.audioWorklet.addModule, seen = []
    delete ctx.startRendering
    ctx.createStereoPanner = () => Object.assign(ctx.createGain(), { pan: ctx.createGain().gain })
    ctx.createWaveShaper = () => ctx.createGain()
    ctx.addEventListener = nothing
    ctx.audioWorklet.addModule = async url => {
      seen.push('load')
      await new Promise(setImmediate)
      if (!works) throw Error('no')
      await install(url)
      seen.push('loaded')
    }
    const song = new MusicProject(), slot = fresh('glaciermill')
    song.setConstellation({ glaciermill: { ...slot, on: true, patch: { ...slot.patch, take: 1, kept: 1 } } })
    song.tune({ effectChains: { Master: ['EQ'], TapeA: [], TapeB: [] }, audioEqCRange: 0 })
    const rack = createInsert('Master', ctx.createGain(), ctx.createGain(), undefined, undefined, undefined, true)
    song.audio = { context: ctx, resume: async () => {}, close: nothing, input: () => ctx.createGain(),
      playbackWindow: at => { if (at < 60) seen.push('sound') }, updateScene: (_, s) => rack.updateMaster(s, ['EQ']) }
    const transport = new MusicTransport(song)
    // The saved take of Glacier Mill is read now, and the listener picks another speaker.
    globalThis.indexedDB = { open() {
      const tx = { objectStore: () => ({ get: () => ({ result: undefined }) }) }, request = { result: { transaction: () => tx, close: nothing } }
      setImmediate(() => {
        request.onsuccess()
        ctx.setSinkId = () => new Promise(done => setImmediate(() => {
          seen.push('speaker')
          song.tune({ audioEqCRange: -12 })
          done()
        }))
        transport.speakerChosen()
        tx.oncomplete()
      })
      return request
    } }
    await transport.play()
    assert.deepEqual([seen.slice(0, works ? 4 : 2), transport.playing, transport.error],
      works ? [['speaker', 'load', 'loaded', 'sound'], true, ''] : [['speaker', 'load'], false, 'The EQ could not load'])
    transport.close()
    song.close()
    rack.close()
  }
})
