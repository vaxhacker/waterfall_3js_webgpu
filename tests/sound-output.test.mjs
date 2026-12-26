import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { checkoutImports } from '../build/checkout-paths.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

// Whole scenes as they leave the app, without a sound device. The other Node
// tests see single parts and stayed green with a silent, broken or 3 dB
// louder output. Compare both paths with the same scenes in 1.10.2.
// Editing the playing deck keeps its state. A cut starts a fresh deck.
const pairs = [
  { names: ['First World.wrl', 'Into K-Space'], edit: [-22.9, -26], cut: [-22.9, -26.4] },
  { names: ['Radio at the Narrows', 'Sodium Over the Cut'], edit: [-21.5, -24.8], cut: [-21.5, -23.6] },
]
const rate = 48000, half = 2.5

/** A page with the sound of the app, or nothing: the unit tests stay usable without Chrome. */
async function soundPage(t, dir = process.cwd()) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] }).catch((error) => {
    if (!/is not found|Executable doesn't exist/.test(error.message)) throw error
  })
  if (!browser) return void t.skip('Chrome is not installed')
  t.after(() => browser.close())
  const source = await soundSource(dir)
  const page = await browser.newPage()
  await page.route('https://cascade.test/**', async (route) => {
    const file = new URL(route.request().url()).pathname
    if (file === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Sound</title>' })
    return route.fulfill({ contentType: 'audio/wav', body: await readFile(join(dir, 'public', file)) })
  })
  await page.goto('https://cascade.test/')
  return { page, source }
}

async function soundSource(dir) {
  const { outputFiles } = await build({
    stdin: {
      contents: checkoutImports(dir, `
        export { SoundMixer } from './src/simulation/sound/sound-morph'
        export { SlideTrack } from './src/simulation/tours/transitions/slides'
        export { rooms as reverbRooms } from './src/simulation/effects/reverb/reverb-design'
        export { eventLog } from './src/simulation/events/event-log'
        export { liveSettings } from './src/simulation/modulation/modulation'
        export { riverFlow } from './src/simulation/water/discharge'
        export { areaResponse } from './src/simulation/sound/rooms/environmental-acoustics'
        export { defaults, preset, presets } from './src/simulation/settings/settings'
      `),
      resolveDir: dir,
    },
    bundle: true, target: 'es2022', write: false, format: 'esm',
  })
  return outputFiles[0].text
}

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
async function renderPair({ source, names, rate, half, jump, measure = false }) {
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
  const scenes = names.map((name) => {
    const index = presets.findIndex((scene) => scene.name === name)
    if (index < 0) throw Error('Missing audio fixture ' + name)
    return preset(index)
  })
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
  if (measure) {
    // Measure each ear separately, including the fade and the cut. Keep the
    // samples in Chrome. Only the peak and RMS of each 5 ms window leave it.
    return ears.map(ear => {
      const windows = []
      for (let at = 0; at < ear.length; at += step) {
        let sum = 0, peak = 0
        for (const sample of ear.subarray(at, at + step)) {
          if (!Number.isFinite(sample)) throw Error('Invalid audio sample near ' + at / rate)
          sum += sample * sample
          peak = Math.max(peak, Math.abs(sample))
        }
        windows.push([Math.sqrt(sum / step), peak])
      }
      return windows
    })
  }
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

// Compare the energy envelope, allowing floating point noise near silence.
// A lost channel or a short dropout can disappear in a five-second average.
function compareEars(reference, actual, label) {
  assert.equal(reference.length, 2)
  assert.equal(actual.length, 2)
  let worst = 0
  for (const [ear, windows] of reference.entries()) {
    const side = ear ? 'right' : 'left'
    assert.ok(windows.some(([rms]) => rms > 0.001), label + ' silent reference ' + side)
    assert.equal(actual[ear].length, windows.length)
    for (const [i, expected] of windows.entries()) {
      for (const [j, name] of ['RMS', 'peak'].entries()) {
        const value = actual[ear][i][j]
        const delta = Math.abs(value - expected[j])
        worst = Math.max(worst, delta)
        assert.ok(delta <= 0.00001 + expected[j] * 0.01,
          `${label} ${side} at ${i * 5} ms ${name} expected ${expected[j]}, got ${value}`)
      }
    }
  }
  return worst
}

test('stereo comparison catches a missing channel and a 5 ms dropout', () => {
  const both = [[[0.2, 0.3], [0.2, 0.3]], [[0.1, 0.2], [0.1, 0.2]]]
  assert.equal(compareEars(both, both, 'control'), 0)
  assert.throws(() => compareEars(both, [both[0], [[0, 0], [0, 0]]], 'mute'), /right at 0 ms RMS/)
  assert.throws(() => compareEars(both, [[[0.2, 0.3], [0, 0]], both[1]], 'gap'), /left at 5 ms RMS/)
  assert.throws(() => compareEars(both, [both[0], [[0.1, 1], [0.1, 0.2]]], 'spike'), /right at 0 ms peak/)
})

if (process.env.WATERFALL_AUDIO_BASE) {
  test('both channels follow the reference through edits and scene cuts', async t => {
    const { page, source } = await soundPage(t) ?? {}
    if (!page) return
    const reference = await soundPage(t, process.env.WATERFALL_AUDIO_BASE)
    if (!reference) return
    for (const { names } of pairs) for (const jump of [false, true]) {
      const label = (jump ? 'cut ' : 'edit ') + names.join(' to ')
      const options = { names, jump, rate, half, measure: true }
      const before = await reference.page.evaluate(renderPair, { ...options, source: reference.source })
      const after = await page.evaluate(renderPair, { ...options, source })
      const delta = compareEars(before, after, label)
      t.diagnostic(`${label} — ${before[0].length} windows per channel, maximum difference ${delta}`)
    }
  })
}

test('a solo WF-33 reaches both output channels and its strip mute silences them', async t => {
  const { page, source } = await soundPage(t) ?? {}
  if (!page) return
  const ears = await page.evaluate(async ({ source, rate }) => {
    const { SoundMixer, defaults } =
      await import(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })))
    const ctx = new OfflineAudioContext(2, 2 * rate, rate)
    const mixer = new SoundMixer(ctx)
    const scene = { ...defaults, audioLevel: 75, audioWf33: 85, audioMixWf33Solo: 1, audioResponse: 0 }
    async function tick(time) {
      mixer.update(0, 10, { ...scene, audioMixWf33Mute: Number(time >= 1) }, time)
      await mixer.ready
      mixer.schedule(time)
    }
    await tick(0)
    const ticks = Array.from({ length: 49 }, (_, i) => {
      const time = (i + 1) / 25
      return ctx.suspend(time).then(() => tick(time)).finally(() => ctx.resume())
    })
    const [pcm] = await Promise.all([ctx.startRendering(), ...ticks])
    mixer.close()
    return [0, 1].map(channel => {
      const samples = pcm.getChannelData(channel)
      const peak = (start, end) => samples.subarray(start * rate, end * rate)
        .reduce((level, value) => Math.max(level, Math.abs(value)), 0)
      return { playing: peak(0.1, 1), muted: peak(1.8, 2) }
    })
  }, { source, rate })
  for (const { playing, muted } of ears) {
    assert.ok(playing > 0.001 && playing < 1, JSON.stringify(ears))
    assert.ok(muted < 0.0001, JSON.stringify(ears))
  }
})
