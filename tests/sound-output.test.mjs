import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, test as register } from 'node:test'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'

// Whole scenes as they leave the app, without a sound device. The other Node
// tests see single parts and stayed green with a silent, broken or 3 dB
// louder output. Compare both paths with the same scenes in 1.10.2.
// Editing the playing deck keeps its state. A cut starts a fresh deck.
const pairs = [
  { names: ['First World.wrl', 'Into K-Space'], edit: [-22.9, -26], cut: [-22.9, -26.4] },
  { names: ['Radio at the Narrows', 'Sodium Over the Cut'], edit: [-21.5, -24.8], cut: [-21.5, -23.6] },
]
const rate = 48000, half = 2.5

// Load the same app bundle and browser once for this file. Give each test
// a fresh context so routes, audio worklets and patched globals stay local.
let browser, source
const finished = []
function test(name, check) {
  finished.push(register(name, check))
}

async function soundSource() {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        export { SoundMixer } from './src/sim/sound-morph'
        export { HapticMix } from './src/sim/haptic-mix'
        export { audioNodes } from './src/sim/audio-nodes'
        export { dryDSP } from './src/sim/dry-dsp'
        export { SlideTrack } from './src/sim/slides'
        export { rooms as reverbRooms } from './src/sim/reverb-design'
        export { eventLog } from './src/sim/event-log'
        export { liveSettings } from './src/sim/modulation'
        export { riverFlow } from './src/sim/discharge'
        export { areaResponse } from './src/sim/environmental-acoustics'
        export { defaults, preset, presets } from './src/sim/settings'
      `,
      resolveDir: process.cwd(),
    },
    bundle: true, target: 'es2022', write: false, format: 'esm',
  })
  return outputFiles[0].text
}

async function soundPage(t) {
  browser ??= await launchChrome({ channel: 'chrome', headless: true, args: ['--mute-audio'] }).catch((error) => {
    if (!/is not found|Executable doesn't exist/.test(error.message)) throw error
  })
  if (!browser) return void t.skip('Chrome is not installed')
  source ??= await soundSource()
  const context = await browser.newContext()
  t.after(() => context.close())
  const page = await context.newPage()
  await page.route('https://cascade.test/**', async (route) => {
    const file = new URL(route.request().url()).pathname
    if (file === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Sound</title>' })
    return route.fulfill({ contentType: 'audio/wav', body: await readFile(`public${file}`) })
  })
  await page.goto('https://cascade.test/')
  return { page, source }
}

test('Haptics processes only the send, follows the fade and lets either device be removed', async t => {
  const { page, source } = await soundPage(t) ?? {}
  if (!page) return
  const rows = await page.evaluate(async code => {
    const { HapticMix } = await import(URL.createObjectURL(new Blob([code], {type:'text/javascript'})))
    const mix = new HapticMix()
    const chain = mix.chain
    const rows = []
    for (const [hz, devices, db = 0, level = 1] of [
      [90,chain], [12,chain], [1400,chain], [1400,['Limiter']], [90,['EQ']], [90,[]], [90,[],-12], [90,[],0,0],
    ]) {
      const ctx = new OfflineAudioContext(2,24000,48000)
      const source = ctx.createOscillator(), weight = ctx.createConstantSource()
      source.frequency.value = hz
      weight.offset.value = level
      source.start()
      weight.start()
      mix.setChain(devices)
      mix.setSend('Falls',0)
      mix.setLevel(db)
      mix.update(ctx, (_, connect) => connect(source,weight,.5))
      const graph = mix.graph
      await Promise.all([graph.eq?.ready,graph.limiter?.ready])
      const rendered = await ctx.startRendering()
      const data = new Float32Array(graph.meter.fftSize)
      graph.meter.getFloatTimeDomainData(data)
      const leaked = [0,1].some(channel => rendered.getChannelData(channel).some(sample => sample !== 0))
      rows.push({peak:Math.max(...data.map(Math.abs)), leaked, limiter:graph.limiter?.meter?.state})
      mix.stop()
    }
    return rows
  },source)
  assert(rows.every(row => !row.leaked))
  const [bass,sub,high,noEQ,noLimiter,raw,attenuated,closed] = rows
  assert.equal(bass.limiter,'active')
  assert(bass.peak > .25 && bass.peak < .37)
  assert(sub.peak < .01 && high.peak < .01)
  assert(noEQ.peak > .25 && noLimiter.peak > .45)
  assert(raw.peak > .49 && attenuated.peak < .14)
  assert.equal(closed.peak,0)
})

test('Haptics takes the real deck after pan and before Dry, respecting source mute and solo', async t => {
  const { page, source } = await soundPage(t) ?? {}
  if (!page) return
  const result = await page.evaluate(async code => {
    const { HapticMix, SoundMixer, defaults } =
      await import(URL.createObjectURL(new Blob([code], {type:'text/javascript'})))
    const ctx = new OfflineAudioContext(2,24000,48000)
    const mixer = new SoundMixer(ctx), mix = new HapticMix()
    mix.setChain([])
    mix.setSend('Falls',-6)
    const scene = { ...defaults, audioLevel:75, audioRoar:0, audioDrops:0, audioSpray:0,
      audioMixFallsDry:-60, audioMixFallsMute:0, audioMixFallsSolo:0 }
    const inputs = []
    for (const options of [{audioMixFallsMute:1}, {audioMixDrumsSolo:1}, {}]) {
      mixer.update(0,9,{...scene,...options},0)
      mix.update(ctx,mixer.hapticSources)
      inputs.push(mix.graph.feeds.size)
    }
    const deck = mixer.lead
    const tone = ctx.createOscillator()
    tone.frequency.value = 90
    tone.connect(deck.inputs.Falls)
    tone.start()
    await mixer.ready
    const postPan = mix.graph.feeds.has(deck.hapticStrip('Falls').balance)
    await ctx.startRendering()
    const data = new Float32Array(mix.graph.meter.fftSize)
    mix.graph.meter.getFloatTimeDomainData(data)
    mix.stop()
    return { inputs, postPan, peak:Math.max(...data.map(Math.abs)) }
  },source)
  assert.deepEqual(result.inputs,[0,0,1])
  assert(result.postPan && result.peak > .4, JSON.stringify(result))
})

test('saved Dry bypass passes both channels unchanged from the first sample', async (t) => {
  const { page, source } = await soundPage(t) ?? {}
  if (!page) return
  const measurements = await page.evaluate(async (source) => {
    const { audioNodes, defaults, dryDSP } =
      await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })))
    const rows = []
    for (const rate of [32000, 44100, 48000, 96000]) {
      // Allow the echo and both trails enough time to come back if a tap leaks.
      const ctx = new OfflineAudioContext(2, Math.round(1.6 * rate), rate)
      const bus = dryDSP(audioNodes(ctx))
      const input = ctx.createBuffer(2, ctx.length, rate)
      const player = ctx.createBufferSource()
      for (const ear of [0, 1]) {
        const signal = input.getChannelData(ear)
        for (let i = 0; i < .2 * rate; i++) signal[i] = (ear ? -.4 : .6) * Math.cos(i * (ear ? .21 : .037))
      }
      player.buffer = input
      player.connect(bus.input)
      bus.output.connect(ctx.destination)
      bus.update({ ...defaults, audioDrive: 43, audioCutoff: 3310, audioOrbit: 65, audioEcho: 48, audioTempo: 119,
        audioDriveOff: 1, audioCutoffOff: 1, audioOrbitOff: 1, audioEchoOff: 1 })
      player.start()
      const output = await ctx.startRendering()
      for (const ear of [0, 1]) {
        const reference = input.getChannelData(ear)
        const error = output.getChannelData(ear).reduce((peak, x, i) => Math.max(peak, Math.abs(x - reference[i])), 0)
        rows.push({ rate, ear, error })
      }
    }
    return rows
  }, source)
  for (const row of measurements) assert.ok(row.error < 1e-6, JSON.stringify(row))
})

test('Dry uses the saved tone on attack and keeps bypassed notes out of Dotted echo', async (t) => {
  const { page, source } = await soundPage(t) ?? {}
  if (!page) return
  const rows = await page.evaluate(async (source) => {
    const { audioNodes, defaults, dryDSP } =
      await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })))
    const rows = []
    for (const rate of [32000, 44100, 48000, 96000]) {
      const ctx = new OfflineAudioContext(2, rate, rate)
      const nodes = audioNodes(ctx)
      const bus = dryDSP(nodes)
      const signal = ctx.createBuffer(2, rate, rate)
      const player = ctx.createBufferSource()
      player.buffer = signal
      player.connect(bus.input)
      bus.output.connect(ctx.destination)
      const settings = { ...defaults, audioDriveOff: 1, audioCutoff: 500, audioCutoffOff: 0,
        audioOrbitOff: 1, audioEchoOff: 1, audioEcho: 100, audioTempo: 120 }
      bus.update(settings)
      // The two pulses are one dotted eighth (375 ms) away from
      // each corresponding repeat. The right ear checks the low pass.
      const left = signal.getChannelData(0), right = signal.getChannelData(1)
      for (const at of [.06, .30]) {
        for (let i = 0; i < .04 * rate; i++)
          left[Math.round(at * rate) + i] = .2 * Math.sin(2 * Math.PI * 200 * i / rate)
      }
      for (let i = 0; i < .04 * rate; i++)
        right[i] = .2 * Math.sin(2 * Math.PI * 5000 * i / rate)
      player.start()
      const change = ctx.suspend(.2).then(() => {
        bus.update({ ...settings, audioEchoOff: 0 })
        return ctx.resume()
      })
      const [out] = await Promise.all([ctx.startRendering(), change])
      const peak = (ear, a, b) => out.getChannelData(ear).subarray(Math.round(rate * a), Math.round(rate * b))
        .reduce((max, sample) => Math.max(max, Math.abs(sample)), 0)
      rows.push({ rate, high: peak(1, .008, .03), direct: peak(0, .06, .10),
        ghost: peak(0, .43, .49), repeat: peak(0, .67, .73) })
    }
    return rows
  }, source)
  for (const row of rows) {
    assert.ok(row.high < .005, JSON.stringify(row))
    assert.ok(row.direct > .15 && row.repeat > .1, JSON.stringify(row))
    assert.ok(row.ghost < 1e-6, JSON.stringify(row))
  }
})

test('whole scenes play without a hole or a bad sample, at their level, and stop with their scene', async (t) => {
  const { page, source } = await soundPage(t) ?? {}
  if (!page) return
  for (const { names, edit, cut } of pairs) for (const jump of [false, true]) {
    const result = await page.evaluate(renderPair, { source, names, rate, half, jump })
    const info = `${jump ? 'Cut' : 'Edit'} · ${names.join(', then ')}: ${JSON.stringify(result)}`
    assert.equal(result.cuts, jump ? 1 : 0, info)
    assert.equal(result.bad, 0, `Samples that are not numbers in ${info}`)
    assert.deepEqual(result.holes, [], `Silence at these seconds in ${info}`)
    for (const [i, level] of (jump ? cut : edit).entries())
      assert.ok(Math.abs(result.levels[i] - level) < 1, `${names[i]} plays at ${result.levels[i]} dBFS, not ${level}. ${info}`)
    assert.ok(result.started > 20, info)
    assert.equal(result.endless, 0, `Firefox and Safari ignore the start of a loop without an end. ${info}`)
    assert.equal(result.running, 0, `Sources that never stop in ${info}`)
    t.diagnostic(info)
  }
})

test('a part that fails is left out while the rest plays on, and Mute still works', async (t) => {
  const { page, source } = await soundPage(t) ?? {}
  if (!page) return
  const result = await page.evaluate(async (source) => {
    const { SoundMixer, defaults, eventLog } =
      await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })))
    const ctx = new OfflineAudioContext(2, 48000, 48000), mixer = new SoundMixer(ctx)
    // Web Audio refuses a time that is not a number, so the drums fail.
    const s = { ...defaults, audioLevel: 75, audioResponse: 0, audioCarrier: 100, audioEuclid: 50, audioHumanize: NaN }
    mixer.update(0, 9, s, 0)
    mixer.schedule(0)
    await mixer.ready
    const ticks = Array.from({ length: 20 }, (_, i) => ctx.suspend((i + 1) * 0.04).then(() => {
      if (i === 19) return mixer.silence()
      mixer.update(0, 9, s, i)
      mixer.schedule((i + 1) * 0.04)
    }).finally(() => ctx.resume()))
    const [pcm] = await Promise.all([ctx.startRendering(), ...ticks])
    const loudest = (from, to) =>
      pcm.getChannelData(0).slice(from * 48000, to * 48000).reduce((most, v) => Math.max(most, Math.abs(v)), 0)
    const faults = eventLog.events.map(({ message, detail }) => `${message}: ${detail.split('\n')[0]}`)
    return { playing: loudest(0.5, 0.8), muted: loudest(0.95, 1), faults }
  }, source)
  assert.ok(result.playing > 0.01, JSON.stringify(result))
  assert.ok(result.muted < 0.001, JSON.stringify(result))
  assert.deepEqual(result.faults, ['A part of the sound failed. The rest of it plays on: Rings'])
})

test('what could not be loaded is asked for again in the next scene, and never with each frame', async (t) => {
  const { page, source } = await soundPage(t) ?? {}
  if (!page) return
  const result = await page.evaluate(async (source) => {
    const { SoundMixer, defaults, reverbRooms } =
      await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })))
    const ctx = new OfflineAudioContext(2, 48000, 48000), { audioWorklet } = ctx, load = audioWorklet.addModule.bind(audioWorklet)
    let online = false
    const asked = { modules: 0, room: 0, master: 0 }
    const files = { [reverbRooms[2].file]: 'room', [reverbRooms[3].file]: 'master' }
    audioWorklet.addModule = async (url) => {
      asked.modules++
      if (!online) throw Error('offline')
      return load(url)
    }
    const { fetch } = window
    window.fetch = async (url, ...rest) => {
      if (!files[url]) return fetch(url, ...rest)
      asked[files[url]]++
      if (!online) throw TypeError('offline')
      return fetch(url, ...rest)
    }
    const mixer = new SoundMixer(ctx)
    const s = {
      ...defaults, audioLevel: 60, audioRoom: 2, audioArea: 0, audioLimiterBypass: 0, audioConverterBypass: 0, audioConverterMix: 100,
      audioTapeBypass: 0, audioTapeMix: 100, audioGlueBypass: 0, audioGlueMix: 100, audioFxMasterHoleBypass: 0,
      audioFxMasterReverbBypass: 0, audioFxMasterRoom: 3,
      effectChains: { Master: ['Tape', 'EQ', 'Glue', 'Converter', 'Reverb', 'BLKH0LE'] },
    }
    const state = () => ({
      limiter: mixer.limiter?.state, glue: mixer.glue?.state, tape: mixer.tapeMeter('Tape')?.state,
      converter: mixer.converter?.state, hole: mixer.hole?.read().state, ...asked,
    })
    async function play(scene) {
      for (let i = 0; i < 40; i++) {
        mixer.update(9, 9, scene, i / 60)
        await mixer.ready
      }
      return state()
    }
    const next = { ...s, audioTempo: 140 }, seen = [await play(s)]
    online = true
    seen.push(await play(s))
    // A room rests for 0.32 s before it looks for another one.
    await new Promise((resolve) => setTimeout(resolve, 400))
    mixer.jump(s, next)
    seen.push(await play(next))
    mixer.close()
    window.fetch = fetch
    return seen
  }, source)
  // The Master has a room too, and stays when the scene changes.
  const all = (state, modules, room) => ({ limiter: state, glue: state, tape: state, converter: state, hole: state, modules, room, master: room })
  const [refused, sameScene, nextScene] = result
  assert.deepEqual(refused, all('unavailable', 5, 1))
  assert.deepEqual(sameScene, refused)
  // The room has a module of its own, which it needs now that it is here.
  assert.deepEqual(nextScene, all('active', 11, 2))
})

test('a water recording that did not load is asked for once in each scene until it is there', async (t) => {
  const { page, source } = await soundPage(t) ?? {}
  if (!page) return
  const result = await page.evaluate(async (source) => {
    const { fetch } = window
    // A cut to a new scene every 0.4 s, with a frame every 40 ms.
    async function play(network) {
      const { SoundMixer, defaults } =
        await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })))
      const ctx = new OfflineAudioContext(2, 24000 * (0.4 * network.length + 0.1), 24000)
      const asked = { water: 0, take: 0 }, seen = []
      let online
      window.fetch = async (url, ...rest) => {
        if (/water.wav$/.test(url)) asked.water++
        if (/field/.test(url)) asked.take++
        if (!online) throw TypeError('offline')
        return fetch(url, ...rest)
      }
      const mixer = new SoundMixer(ctx)
      const scene = (i) => ({ ...defaults, audioTempo: 100 + 10 * i, audioField: 60, audioFieldTake: i ? 1 : 0 })
      const ticks = Array.from({ length: 10 * network.length }, (_, k) => ctx.suspend((k + 1) * 0.04).then(async () => {
        const i = Math.floor(k / 10)
        // The first scene is still offline when it opens.
        online = network[i] && k > 4
        if (i && k % 10 === 0) mixer.jump(scene(i - 1), scene(i))
        mixer.update(9, 9, scene(i), k * 0.04)
        await mixer.ready
        if (k % 10 === 9) seen.push({ field: mixer.readField().state, ...asked })
      }).finally(() => ctx.resume()))
      await Promise.all([ctx.startRendering(), ...ticks])
      mixer.close()
      return seen
    }
    const hosted = await play([true, false, true, true])
    const data = Object.assign(document.createElement('script'), { type: 'application/json', id: 'cascade-audio', textContent: '{}' })
    document.body.append(data)
    const singleFile = await play([false, false])
    data.remove()
    window.fetch = fetch
    return { hosted, singleFile: singleFile.map(({ water }) => water) }
  }, source)
  assert.deepEqual(result, {
    hosted: [
      { field: 'fallback', water: 1, take: 0 },
      { field: 'fallback', water: 2, take: 1 },
      { field: 'loop', water: 3, take: 2 },
      { field: 'loop', water: 3, take: 2 },
    ],
    singleFile: [0, 0],
  })
})

/** Runs in the page. */
async function renderPair({ source, names, rate, half, jump }) {
  const { SoundMixer, areaResponse, liveSettings, preset, presets, riverFlow } =
    await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })))
  let seed = 77
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const ctx = new OfflineAudioContext(2, 2 * half * rate, rate)
  // Notes end by themselves. What plays on until it is told to stop has to be told.
  const running = new Set()
  let started = 0, endless = 0, cuts = 0
  for (const make of ['createOscillator', 'createConstantSource', 'createBufferSource']) {
    const native = ctx[make].bind(ctx)
    ctx[make] = () => {
      const node = native(), { start, stop } = node
      node.start = (...when) => {
        started++
        if (node.loop && node.loopStart && !node.loopEnd) endless++
        if (make !== 'createBufferSource' || node.loop) running.add(node)
        return start.apply(node, when)
      }
      node.stop = (...when) => {
        running.delete(node)
        return stop.apply(node, when)
      }
      return node
    }
  }
  const mixer = new SoundMixer(ctx)
  const scenes = names.map((name) => preset(presets.findIndex((scene) => scene.name === name)))
  const clock = { value: 0, readTick: mixer.readTick }
  // At 25 ticks/s the 2.5 s boundary lies between two ticks.
  // Cut on the same tick that first reads the second scene.
  const cut = Math.ceil(half * 25)
  async function tick(i) {
    const time = i / 25, base = scenes[+(i >= cut)]
    if (jump && i === cut) {
      mixer.jump(...scenes)
      cuts++
    }
    const s = liveSettings(base, { signalTime: time, time: time * base.timeScale }, clock)
    mixer.update(riverFlow(s) * (1 - s.freeze / 100), s.frameRadius || 10, s, time * base.timeScale,
      base.audioArea ? areaResponse(base) : undefined)
    mixer.schedule(time)
    await mixer.ready
  }
  await tick(0)
  const ticks = Array.from({ length: 2 * half * 25 - 1 }, (_, i) => ctx.suspend((i + 1) / 25).then(async () => {
    try {
      await tick(i + 1)
    } finally {
      await ctx.resume()
    }
  }))
  const [pcm] = await Promise.all([ctx.startRendering(), ...ticks])
  mixer.close()
  const ears = [pcm.getChannelData(0), pcm.getChannelData(1)]
  let bad = 0
  for (const ear of ears) for (const value of ear) if (!Number.isFinite(value)) bad++
  // Loudness in steps of 5 ms. The fades at the start and at the cut are left out.
  const step = rate / 200, power = []
  for (let at = 0; at < pcm.length; at += step) {
    let sum = 0
    for (const ear of ears) for (let i = at; i < at + step; i++) sum += ear[i] ** 2
    power.push(sum / (2 * step))
  }
  const levels = names.map((_, i) => {
    const part = power.slice((i * half + 0.75) * 200, (i + 1) * half * 200)
    return Math.round(100 * Math.log10(part.reduce((sum, v) => sum + v, 0) / part.length)) / 10
  })
  // A hole is 40 dB below the loudest 20 ms on either side of it.
  const holes = power.flatMap((level, i) => {
    if (i < 150 || i > power.length - 5) return []
    const side = Math.min(Math.max(...power.slice(i - 4, i)), Math.max(...power.slice(i + 1, i + 5)))
    return side > 1e-7 && level < side * 1e-4 ? [i / 200] : []
  })
  return { levels, bad, holes: holes.slice(0, 5), cuts, started, endless, running: running.size }
}

test('a video transition keeps both listeners on their own stages until B takes over', async (t) => {
  const { page, source } = await soundPage(t) ?? {}
  if (!page) return
  const trace = await page.evaluate(async (source) => {
    const { SoundMixer, SlideTrack, defaults } =
      await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })))
    const a = { ...defaults, audioLevel: 75, audioCarrier: 100, audioCarrierHz: 110, audioMixCarrierSolo: 1 }
    const b = { ...a, audioCarrierHz: 165 }
    const ctx = new OfflineAudioContext(2, 48000, 48000)
    const visits = []
    const mixer = new SoundMixer(ctx, (s, other) => { visits.push([s.audioCarrierHz, other]) })
    const track = new SlideTrack()
    const exit = { mode: 'Video transition', video: { name: 'Page peel' }, hold: 0, out: .125, in: .375 }
    mixer.update(0, 6, a, 0)
    await mixer.ready
    const updates = [0, .125, .25, .375, .5].map((offset, i) => ctx.suspend(.2 + offset).then(async () => {
      const frame = track.advance(i ? .125 : 0, 0, a, exit, 1, b)
      mixer.transition(a, frame)
      mixer.update(0, 6, frame.settings, .2 + offset)
      await mixer.ready
      return ctx.resume()
    }))
    const [pcm] = await Promise.all([ctx.startRendering(), ...updates])
    mixer.close()
    const signal = pcm.getChannelData(0)
    const peaks = Array.from({ length: 8 }, (_, i) =>
      signal.slice((i + 2) * 4800, (i + 3) * 4800).reduce((peak, v) => Math.max(peak, Math.abs(v)), 0))
    return { visits, peaks }
  }, source)
  const pair = [[110, false], [165, true]]
  assert.deepEqual(trace.visits, [...pair, ...pair, ...pair, ...pair, [165, false]])
  assert.ok(trace.peaks.every(peak => peak > .001), JSON.stringify(trace.peaks))
})

// In an --eval worker the root after hook can wait for beforeExit. Close
// Chrome as soon as these tests settle, including filtered and failed cases.
// Do not block module evaluation while the other suites are registering.
const closed = Promise.all(finished).then(() => browser?.close())
after(() => closed)
