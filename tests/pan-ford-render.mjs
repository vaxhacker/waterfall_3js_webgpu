// Render PAN•FORD through the real sound mixer in Chrome, offline and without
// a speaker.
//   node tests/pan-ford-render.mjs
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { flowIntensity } from './packages/waterfall-core/src/sim/deck-level'
      import { flowSensor } from './packages/waterfall-core/src/sim/scene-detectors'
      import { guardKnee } from './packages/waterfall-core/src/sim/limiter'
      import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
      import { defaults, controls } from './packages/waterfall-core/src/sim/settings'
      import { panFordPresets } from './packages/waterfall-core/src/sim/pan-ford-design'
      import { fordPhrase } from './packages/waterfall-core/src/sim/pan-ford-score'
      window.ford = { flowIntensity, flowSensor, guardKnee, SoundMixer, defaults, controls, panFordPresets, fordPhrase }
    `,
  },
  loader: { '.bin': 'binary', '.webp': 'dataurl' },
  bundle: true, write: false, minify: true, target: 'es2022',
})
const browser = await launchChrome({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu'] })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', route => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })
    return route.abort()
  })
  await page.goto('https://cascade.test/')
  await page.addScriptTag({ content: outputFiles[0].text })
  await page.evaluate(install)
  await checkStarts(page)
  await checkPhrases(page)
  await checkHandoffs(page)
  await checkRepeats(page)
  await checkEndings(page)
  await checkDecks(page)
  await checkMaster(page)
  await checkSolo(page)
  await checkReturn(page)
  await checkHeadroom(page)
  await checkLimit(page)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

/** `plan` is a list of [seconds, action, ...]. The mixer is driven at 30 Hz
 * on the audio clock, as the app drives it. */
function install() {
  const { SoundMixer, defaults, controls, panFordPresets } = window.ford
  const frame = 1 / 30
  const rate = 24000
  // A sound module loads in its own time, while an offline render runs at
  // full speed. Count the processors, to wait for each one to be built.
  let processors = 0
  const Processor = AudioWorkletNode
  window.AudioWorkletNode = class extends Processor {
    constructor(...args) {
      super(...args)
      processors++
    }
  }
  const answer = URL.createObjectURL(new Blob([`registerProcessor('answer', class extends AudioWorkletProcessor {
    constructor() { super(); this.port.postMessage(0) }
    process() { return false }
  })`], { type: 'text/javascript' }))
  const quiet = { ...defaults, audioField: 0, audioRoar: 0, audioSpray: 0, audioDrops: 0, audioResponse: 0, audioSwell: 0 }
  const preset = (name, patch) => ({ ...quiet, ...panFordPresets.find(p => p.name === name).patch, audioPanFord: 60, ...patch })
  const between = (from, to, x) => {
    const s = { ...from }
    for (const key in controls) {
      if (from[key] === to[key]) continue
      const value = from[key] + (to[key] - from[key]) * x
      s[key] = controls[key][3] === 1 ? Math.round(value) : value
    }
    return s
  }
  window.play = async (seconds, start, plan = [], limit, renderRate = rate) => {
    // The same noise in every render, so two can be compared.
    let seed = 7
    Math.random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }
    const ctx = new OfflineAudioContext(2, seconds * renderRate, renderRate)
    let made = 0, running = 0, busiest = 0
    for (const kind of ['Gain', 'BiquadFilter', 'Oscillator', 'Delay', 'WaveShaper', 'ConstantSource', 'BufferSource', 'Analyser']) {
      const create = ctx['create' + kind].bind(ctx)
      ctx['create' + kind] = (...args) => {
        made++
        const node = create(...args)
        if (kind === 'Oscillator') {
          busiest = Math.max(busiest, ++running)
          node.addEventListener('ended', () => running--)
        }
        return node
      }
    }
    await ctx.audioWorklet.addModule(answer)
    let answered = 0
    /** The audio thread builds its processors in order, so all are there once
     * one made after them answers. */
    const settle = async mixer => {
      await mixer.ready
      while (answered !== processors) {
        answered = processors
        const { port } = new Processor(ctx, 'answer')
        await new Promise(done => { port.onmessage = done })
        port.close()
        await mixer.ready
      }
    }
    const sounding = []
    const mixer = new SoundMixer(ctx, base => ({ settings: base, time: 0, distance: 10 }), undefined, undefined, () => limit)
    const waiting = [...plan], nodes = []
    let scene = start, move
    const step = async t => {
      while (waiting[0]?.[0] <= t && (!move || waiting[0][1] === 'clearTail')) {
        const [at, action, value, mode, length] = waiting.shift()
        if (action === 'go') move = { at, from: scene, to: value, mode, length }
        else if (action === 'set') scene = { ...scene, ...value }
        else if (action === 'solo') mixer.eqScope.monitor(value)
        else mixer[action](value, mode, length)
      }
      if (move) {
        const { at, from, to, mode, length } = move
        const x = length ? Math.min(1, (t - at) / length) : 1, progress = x * x * (3 - 2 * x)
        const settings = x < 1 ? between(from, to, progress) : to
        mixer.transition(scene, {
          mode, swap: mode === 'Cut' || x >= 1, target: to, progress, complete: x >= 1, incoming: progress > 0.5, settings,
        })
        scene = settings
        if (x >= 1) move = undefined
      }
      mixer.update(10, 10, scene, t)
      await settle(mixer)
      mixer.schedule(ctx.currentTime)
      nodes.push(made)
      sounding.push(running)
    }
    await step(0)
    const next = t => {
      if (t >= seconds - 0.01) return
      ctx.suspend(Math.ceil(t * renderRate / 128) * 128 / renderRate).then(async () => {
        await step(t)
        next(t + frame)
        ctx.resume()
      })
    }
    next(frame)
    const audio = await ctx.startRendering()
    mixer.close()
    const ears = [audio.getChannelData(0), audio.getChannelData(1)]
    const at = t => nodes[Math.min(nodes.length - 1, Math.round(t / frame))]
    return { ears, nodesAt: at, busiest, runningAt: t => sounding[Math.min(sounding.length - 1, Math.round(t / frame))] }
  }
  window.level = ([a, b], from, to, other) => {
    let sum = 0
    for (let i = Math.round(from * rate); i < Math.round(to * rate); i++)
      sum += (a[i] - (other?.[0][i] ?? 0)) ** 2 + (b[i] - (other?.[1][i] ?? 0)) ** 2
    return 10 * Math.log10(sum / (2 * (to - from) * rate) + 1e-20)
  }
  window.peak = ears => ears.reduce((p, ear) => ear.reduce((q, x) => Math.max(q, Math.abs(x)), p), 0)
  window.scenes = { quiet, preset }
}

/** Switching on plays at once, whatever the phrase was doing. A scene change
 * keeps the timing the scene was given. */
async function checkStarts(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { quiet, preset }, play, level, ford } = window
    const dry = { audioPanFordSpace: 0, audioPanFordHum: 0 }
    const first = (ears, from) => {
      for (let t = from; t < from + 10; t += 0.005) if (level(ears, t, t + 0.005) > -40) return t - from
    }
    const on = preset('Slow ford', { audioPanFord: 80, ...dry }), out = {}
    // Late enough that the running clock is far from the start of a phrase.
    for (const [name, patch] of Object.entries({ plain: {}, entry: { audioPanFordEntry: 50 }, rest: { audioPanFordNotes: 0 } })) {
      const { ears } = await play(16, { ...on, ...patch, audioPanFord: 0 }, [[7.3, 'set', { audioPanFord: 80 }], [7.3, 'beginVoice', 'PanFord']])
      out[name] = [level(ears, 0, 7.2), first(ears, 7.3)]
    }
    const { ears } = await play(16, { ...on, audioPanFord: 0 }, [[7.3, 'set', { audioPanFord: 80 }], [7.3, 'beginVoice', 'PanFord']])
    // The first note starts as hard as one on a voice that has long been open.
    const one = { ...on, audioPanFordPulse: 0, audioPanFordBars: 32, audioPanFordNotes: 1, audioPanFordInterval: 1 }
    const opening = (ears, from) => {
      let i = Math.round(from * 24000)
      while (Math.abs(ears[0][i]) < 1e-5) i++
      return [0.005, 0.01, 0.02].map(t => level(ears, i / 24000, i / 24000 + t) - level(ears, i / 24000 + 0.06, i / 24000 + 0.15))
    }
    const begin = at => [at, 'beginVoice', 'PanFord']
    out.opened = opening((await play(20, { ...one, audioPanFordRest: 0, audioPanFordEntry: 48 }, [begin(18)])).ears, 17.9)
    out.switched = opening((await play(9, { ...one, audioPanFord: 0 }, [[7.3, 'set', { audioPanFord: 80 }], begin(7.3)])).ears, 7.2)
    out.fresh = opening((await play(2, one, [begin(0)])).ears, 0)
    const { notes } = ford.fordPhrase(on), second = 7.3 + notes[1].step * 15 / 96
    out.second = [level(ears, second - 0.15, second), level(ears, second + 0.1, second + 0.25)]
    const later = { ...on, audioPanFordEntry: 10 }
    out.scene = first((await play(16, quiet, [[5, 'go', later, 'Cut', 0]])).ears, 5)
    // Root bends the note that sounds.
    const hz = async plan => {
      const [ear] = (await play(4, { ...on, audioPanFordNotes: 1, audioPanFordInterval: 1, audioPanFordHarmonics: 0 }, plan)).ears
      let count = 0
      for (let i = 24000; i < 36000; i++) if (ear[i - 1] < 0 && ear[i] >= 0) count++
      return 2 * count
    }
    out.pitch = [await hz([]), await hz([[0.6, 'set', { audioPanFordRoot: 9 }]])]
    return out
  })
  console.log('Starts:', JSON.stringify(rows))
  for (const name of ['plain', 'entry', 'rest']) {
    assert.ok(rows[name][0] < -150, `${name}: silent while off`)
    assert.ok(rows[name][1] < 0.1, `${name}: heard after ${rows[name][1]} s`)
  }
  for (const name of ['switched', 'fresh']) rows[name].forEach((db, i) => {
    assert.ok(Math.abs(db - rows.opened[i]) < 1, `${name}: the start is ${db} dB against ${rows.opened[i]}`)
  })
  assert.ok(rows.second[1] > rows.second[0] + 3, `the phrase carries on from its first note: ${rows.second}`)
  assert.ok(Math.abs(rows.scene - 3) < 0.15, `a scene change waits for its entry: ${rows.scene} s`)
  assert.ok(Math.abs(rows.pitch[0] - 123.5) < 3 && Math.abs(rows.pitch[1] - 185) < 4, `${rows.pitch} Hz`)
}

/** The listener's own volume limit holds the bass and its echo. */
async function checkLimit(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { preset }, play, level } = window
    const run = async (audioLevel, limit) => {
      const { ears } = await play(9, preset('Slow ford', { audioLevel, audioPanFordHum: 0 }), [[4, 'set', { audioPanFord: 0 }]], limit)
      return [level(ears, 0, 3), level(ears, 5, 8)]
    }
    return { low: await run(20), held: await run(80, 20), loud: await run(80) }
  })
  console.log('Volume limit, bass and its last echo, dB:', JSON.stringify(rows))
  for (const i of [0, 1]) {
    assert.ok(rows.low[i] > -90, `heard: ${rows.low}`)
    assert.ok(Math.abs(rows.held[i] - rows.low[i]) < .3, `held to the limit: ${rows.held} against ${rows.low}`)
    assert.ok(rows.loud[i] > rows.low[i] + 6)
  }
}

async function checkPhrases(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { preset }, play, level, peak } = window
    const dry = await play(62, preset('Slow ford', { audioPanFordDrift: 0, audioPanFordSpace: 0, audioPanFordHum: 0 }))
    const cycles = [level(dry.ears, 0, 30), level(dry.ears, 30, 60)]
    // A click is a jump that a sine this low cannot make.
    let bend = 0
    const [ear] = dry.ears
    for (let i = 2; i < ear.length; i++) bend = Math.max(bend, Math.abs(ear[i] - 2 * ear[i - 1] + ear[i - 2]))
    const busy = await play(20, preset('Slow ford', { audioTempo: 200, audioPanFordBars: 1, audioPanFordNotes: 8, audioPanFordEntry: 0 }))
    const loud = [], echoes = []
    for (const { name, patch } of window.ford.panFordPresets) {
      const { ears } = await play(12, preset(name, {
        audioPanFord: 100, audioPanFordSpace: 200, audioPanFordHum: 100, audioPanFordEcho: 100, audioPanFordTouch: 100, audioPanFordDepth: 100,
        audioPanFordHarmonics: 100, audioLevel: 100,
      }))
      loud.push([name, peak(ears)])
      // How far the tail of this preset sits below its note.
      const one = { audioPanFordBars: 32, audioPanFordNotes: 1, audioPanFordHum: 0 }
      const [wet, plain] = [await play(12, preset(name, { ...one, audioPanFordEcho: 100 })), await play(12, preset(name, { ...one, audioPanFordEcho: 0 }))]
      echoes.push([name, patch.audioPanFordEcho, level(plain.ears, 0, 2), level(wet.ears, 0, 12, plain.ears), level(wet.ears, 6, 9)])
    }
    return { cycles, bend, loud, echoes, busiest: busy.busiest, rest: busy.runningAt(0) }
  })
  assert.ok(rows.cycles[0] > -30 && Math.abs(rows.cycles[0] - rows.cycles[1]) < 1, `two passes at ${rows.cycles} dB`)
  assert.ok(rows.bend < 0.003, `a jump of ${rows.bend}`)
  // Five oscillators to a note, eight notes and the ones that fade for them.
  assert.ok(rows.busiest <= rows.rest + 5 * 12, `${rows.busiest - rows.rest} oscillators at once`)
  console.log(`PAN•FORD phrase ${rows.cycles.map(Math.round).join(' / ')} dB, sharpest bend ${rows.bend.toFixed(5)}`)
  console.log('Peak with everything at full:', rows.loud.map(([name, peak]) => `${name} ${peak.toFixed(2)}`).join(', '))
  console.log('Note, tail, and what is left after the note, dB:', rows.echoes.map(([name, , ...db]) => `${name} ${db.map(Math.round).join(' / ')}`).join(', '))
  for (const [name, peak] of rows.loud) assert.ok(peak > 0.01 && peak <= 1, `${name} peaks at ${peak}`)
}

async function checkHandoffs(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { quiet, preset }, play, level } = window
    // The note starts on beat 3 of 16 bars at 96 BPM and is over before the cut.
    const start = preset('Slow ford', {
      audioPanFordInterval: 1, audioPanFordNotes: 1, audioPanFordEntry: 3, audioPanFordLength: 15, audioPanFordHum: 0, audioPanFordBars: 16, audioPanFordEcho: 100, audioPanFordTailDecay: 16,
    })
    const alone = await play(12, start), out = []
    for (const [mode, length] of [['Cut', 0], ['Soft morph', 4], ['Fade', 1.5]]) {
      const moved = await play(12, start, [[5, 'go', quiet, mode, length]])
      out.push({ mode, tail: level(alone.ears, 6, 12), left: level(moved.ears, 5.5 + length, 12) })
    }
    return out
  })
  for (const { mode, tail, left } of rows) {
    console.log(`${mode}: echo ${tail.toFixed(1)} dB in its scene, ${left.toFixed(1)} dB in the next`)
    assert.ok(tail > -60, `${mode}: there is an echo (${tail} dB)`)
    assert.ok(left < -120, `${mode}: the echo left with its scene (${left} dB)`)
  }
}

async function checkRepeats(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { quiet, preset }, play, level, peak } = window
    const start = preset('Far bank', { audioPanFordEntry: 2, audioPanFordBars: 16, audioPanFordLength: 15 })
    const plan = Array.from({ length: 8 }, (_, i) => [3 * (i + 1), 'go', i % 2 ? start : quiet, 'Cut', 0])
    const loop = await play(28, start, plan)
    const rapid = await play(9, start, Array.from({ length: 24 }, (_, i) => [2 + i / 8, 'go', i % 2 ? start : quiet, 'Cut', 0]))
    return { gaps: [5, 11, 17].map(t => level(loop.ears, t, t + 0.9)), levels: [6, 12, 18, 24].map(t => level(loop.ears, t, t + 3)), peak: peak(rapid.ears) }
  })
  console.log(`Loop levels ${rows.levels.map(x => x.toFixed(1)).join(', ')} dB`)
  assert.ok(Math.max(...rows.gaps) < -120, `silence between: ${rows.gaps}`)
  assert.ok(Math.min(...rows.levels) > -60, 'returning to the instrument plays a new note')
  assert.ok(Math.max(...rows.levels) - Math.min(...rows.levels) < 2.5, `a loop does not build up: ${rows.levels}`)
  assert.ok(rows.peak < 1, `rapid cuts peak at ${rows.peak}`)
}

/** Stop echo also reaches the scene that a morph is leaving. */
async function checkDecks(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { quiet, preset }, play, level } = window
    const start = preset('Far bank', { audioPanFordEntry: 2, audioPanFordBars: 32, audioPanFordLength: 15 })
    const run = async plan => level((await play(9, start, [[4, 'go', quiet, 'Soft morph', 6], ...plan])).ears, 7.8, 8.8)
    return { ringing: await run([]), stopped: await run([[7.3, 'clearTail']]) }
  })
  console.log('Echo of the scene a morph is leaving, dB:', JSON.stringify(rows))
  assert.ok(rows.ringing > -70, `heard: ${rows.ringing}`)
  assert.ok(rows.stopped < rows.ringing - 60, `stopped: ${rows.stopped}`)
}

/** Master Tape and EQ shape the bass and its echo as they do the rest. */
async function checkMaster(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { quiet, preset }, play, level } = window
    const start = preset('Slow ford', { audioPanFordHum: 0 }), trim = { audioEqTrim: -12 }
    const run = async (scene, plan = []) => {
      const { ears } = await play(9, scene, plan)
      return [level(ears, 0.5, 3), level(ears, 6, 9)]
    }
    const off = [4, 'set', { audioPanFord: 0 }]
    return { flat: await run(start, [off]), cut: await run({ ...start, ...trim }, [off]),
      tour: await run({ ...quiet, ...trim }, [[0.2, 'go', { ...start, ...trim }, 'Cut', 0]]), plain: await run(quiet, [[0.2, 'go', start, 'Cut', 0]]) }
  })
  console.log('Bass and echo, flat and with Master EQ 12 dB down, dB:', JSON.stringify(rows))
  for (const [flat, cut] of [[rows.flat, rows.cut], [rows.plain, rows.tour]])
    for (const i of [0, 1]) assert.ok(Math.abs(flat[i] - cut[i] - 12) < 0.5, `${flat[i]} dB flat, ${cut[i]} with the EQ`)
}

/** Listening to Air isolates the top of the spectrum even on a flat EQ.
 * Compare the low end of the note, its echo alone, and the released echo. */
async function checkSolo(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { preset }, play, level } = window
    const start = preset('Far bank', { audioPanFordHarmonics: 0, effectChains: { Master: ['EQ'] } })
    const listen = [.3, 'solo', { lane: 0, band: 5 }]
    const stop = [2, 'set', { audioPanFord: 0 }]
    const run = async (audioEqTrim, solo) => {
      const { ears } = await play(5, { ...start, audioEqTrim }, solo ? [listen, stop, [3.5, 'solo']] : [stop])
      // Two 300 Hz low-pass stages on each ear of the 24 kHz render.
      const k = 1 - Math.exp(-2 * Math.PI * 300 / 24000)
      for (const ear of ears) {
        let a = 0, b = 0
        for (let i = 0; i < ear.length; i++) {
          a += k * (ear[i] - a)
          b += k * (a - b)
          ear[i] = b
        }
      }
      return [level(ears, .7, 1.7), level(ears, 2.6, 3.4), level(ears, 4, 5)]
    }
    return { flat: await run(0, false), solo: await run(0, true), trim: await run(-.1, true) }
  })
  console.log('PAN•FORD bass during Air audition, echo and release, dB:', JSON.stringify(rows))
  for (const i of [0, 1]) {
    assert.ok(rows.flat[i] > -80 && rows.solo[i] < rows.flat[i] - 40, 'Air removes the bass')
    assert.ok(Math.abs(rows.solo[i] - rows.trim[i]) < 1, 'small trim keeps the same audition')
  }
  assert.ok(Math.abs(rows.flat[2] - rows.solo[2]) < .5, 'the last echo returns on release')
}

/** Tape and EQ move for the bass, and go back once its last echo is over. */
async function checkReturn(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { quiet }, play, level } = window
    // Tape drives the water hard and Master is low, so the place of Tape shows.
    const water = { ...quiet, audioRoar: 60, audioSpray: 30, audioLevel: 30, audioTapeBypass: 0, audioTapeMix: 100, audioTapeSaturation: 80 }
    const still = { audioPanFordNotes: 0, audioPanFordHum: 0, audioPanFordTailDecay: 0.5 }
    const run = async plan => {
      const { ears } = await play(11, { ...water, ...still }, plan)
      return [level(ears, 1.5, 3), level(ears, 6, 11)]
    }
    const on = [1, 'set', { audioPanFord: 60 }], cut = [3, 'go', { ...water, audioSpray: 31 }, 'Cut', 0]
    return {
      off: [await run([on, [3, 'set', { audioPanFord: 0 }]]), await run([])],
      cut: [await run([on, cut]), await run([cut])],
    }
  })
  console.log('Water under a hard Master Tape, while PAN•FORD is on and after it, with it and without, dB:', JSON.stringify(rows))
  for (const [name, [[, after], [, never]]] of Object.entries(rows))
    assert.ok(Math.abs(after - never) < 0.5, `${name}: ${after} dB after it, ${never} without`)
}

/** Master at full turns the bass down before the output guard would clip it. */
async function checkHeadroom(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { preset }, play, level, ford } = window
    const water = { audioRoar: ford.defaults.audioRoar, audioSpray: ford.defaults.audioSpray }
    const run = async (audioLevel, patch, rate) =>
      (await play(12, preset('Slow ford', { audioPanFord: 80, audioLevel, ...patch }), [], undefined, rate)).ears
    // Count the samples reaching the nonlinear part of the output guard.
    const guarded = ears => 100 * ears.reduce((sum, ear) => sum + ear.filter(x => Math.abs(x) > ford.guardKnee).length, 0) / ears[0].length / 2
    const loud = { audioPanFord: 100 }
    // Feed the resolved Sens0R reading for the original 10 / 10 scene.
    // The offline mixer's legacy positional arguments no longer supply it.
    const follow = { ...water, audioResponse: 100 }
    const linked = {
      ...follow, audioWaterInput: 100 * ford.flowIntensity(10, 10),
      routes: { audioWaterInput: 16 }, routeAmounts: { audioWaterInput: { 16: 1 } },
      chainLanes: { audioWaterInput: ford.flowSensor.level },
    }
    const flood = await run(100, water)
    const waterOnly = await run(100, { ...water, audioMixPanFordMute: 1 })
    const difference = flood.map((ear, i) => ear.map((sample, j) => sample - waterOnly[i][j]))
    return {
      alone: guarded(await run(100)), over: guarded(await run(100, linked)), flood: guarded(flood),
      unlinked: guarded(await run(100, follow)),
      flood44100: guarded(await run(100, water, 44100)), flood48000: guarded(await run(100, water, 48000)),
      bassDbfs: level(difference, 0, 11),
      usual: level(await run(55, loud), 0, 11) - level(await run(40, loud), 0, 11),
    }
  })
  console.log('Master 100 above guard knee (%), audible difference from muted bass (dBFS), Master 55 against 40 (dB)', JSON.stringify(rows))
  assert.ok(rows.bassDbfs > -30, 'the bass remains audible over the water')
  assert.ok(rows.alone < 0.05 && rows.over < 0.05, 'the bass fits alone and with water response enabled')
  assert.ok(rows.unlinked < 1 && rows.unlinked > rows.over, 'without a Flow connection the loud water stays up')
  for (const [rate, percent] of [[24000, rows.flood], [44100, rows.flood44100], [48000, rows.flood48000]])
    assert.ok(percent < 1, `${rate} Hz with loud water reached the guard on ${percent}% of samples`)
  assert.ok(Math.abs(rows.usual - 20 * Math.log10(55 / 40)) < 0.05, `Master 55 plays it as it is: ${rows.usual} dB`)
}

async function checkEndings(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { preset }, play, level } = window
    const start = preset('Far bank', { audioPanFordEntry: 2, audioPanFordBars: 16, audioPanFordLength: 15 })
    const out = {}
    for (const [name, plan] of Object.entries({
      kept: [],
      cleared: [[6, 'clearTail']],
      paused: [[6, 'silence']],
      dry: [[6, 'set', { audioPanFordSpace: 0 }]],
      muted: [[6, 'set', { audioMixPanFordMute: 1 }]],
      lowered: [[6, 'set', { audioPanFord: 0 }]],
    })) out[name] = level((await play(10, start, plan)).ears, 7.5, 9.5)
    return out
  })
  const { kept } = rows
  console.log('Echo after each ending, dB:', Object.entries(rows).map(([name, db]) => `${name} ${db.toFixed(0)}`).join(', '))
  assert.ok(kept > -60, `echo ${kept} dB`)
  for (const name of ['cleared', 'paused', 'dry', 'muted']) assert.ok(rows[name] < kept - 60, `${name}: ${rows[name]} dB`)
  // Volume at zero stops the notes. The last echo rings out.
  assert.ok(Math.abs(rows.lowered - kept) < 1.5, `lowered: ${rows.lowered} dB against ${kept}`)
}
