// Render PAN•FORD through the real sound mixer in Chrome, offline and without
// a speaker. Most checks compare a scene change with the same note left alone.
//   node tests/pan-ford-render.mjs
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { SoundMixer } from './src/sim/sound-morph'
      import { defaults, controls } from './src/sim/settings'
      import { panFordPresets } from './src/sim/pan-ford-design'
      import { fordPhrase } from './src/sim/pan-ford-score'
      window.ford = { SoundMixer, defaults, controls, panFordPresets, fordPhrase }
    `,
  },
  loader: { '.bin': 'binary', '.webp': 'dataurl' },
  bundle: true, write: false, minify: true, target: 'es2022',
})
const browser = await chromium.launch({ channel: 'chrome', headless: true })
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
  window.play = async (seconds, start, plan = [], limit) => {
    const ctx = new OfflineAudioContext(2, seconds * rate, rate)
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
    const sounding = []
    const mixer = new SoundMixer(ctx, base => ({ settings: base, time: 0, distance: 10 }), undefined, undefined, () => limit)
    const waiting = [...plan], nodes = [], rooms = []
    let scene = start, move
    const step = async t => {
      while (!move && waiting[0]?.[0] <= t) {
        const [at, action, value, mode, length] = waiting.shift()
        if (action === 'go') move = { at, from: scene, to: value, mode, length }
        else if (action === 'seek') { mixer.seek(scene, value); scene = value }
        else if (action === 'set') scene = { ...scene, ...value }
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
      if (!t) {
        await mixer.ready
        await new Promise(done => setTimeout(done, 80))
      }
      mixer.schedule(ctx.currentTime)
      nodes.push(made)
      sounding.push(running)
      rooms.push(mixer.tailCount)
    }
    await step(0)
    const next = t => {
      if (t >= seconds - 0.01) return
      ctx.suspend(Math.ceil(t * rate / 128) * 128 / rate).then(async () => {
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
    return { ears, nodesAt: at, rooms, busiest, runningAt: t => sounding[Math.min(sounding.length - 1, Math.round(t / frame))] }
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

/** The listener's own volume limit holds the bass, its echo and an echo left
 * by an earlier scene. */
async function checkLimit(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { preset, quiet }, play, level } = window
    const run = async (audioLevel, limit) => {
      const from = preset('Slow ford', { audioLevel, audioPanFordHum: 0 }), to = { ...quiet, audioLevel }
      const { ears } = await play(9, from, [[4, 'go', to, 'Cut', 0]], limit)
      return [level(ears, 0, 3), level(ears, 5, 8)]
    }
    return { low: await run(20), held: await run(80, 20), loud: await run(80) }
  })
  console.log('Volume limit, bass and echo left behind, dB:', JSON.stringify(rows))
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
    const out = []
    for (const name of ['Slow ford', 'Far bank']) {
      // The note starts on beat 3 of 16 bars at 96 BPM and is over before the cut.
      const start = preset(name, {
        audioPanFordInterval: 1, audioPanFordNotes: 1, audioPanFordEntry: 3, audioPanFordLength: 15, audioPanFordHum: 0, audioPanFordBars: 16, audioPanFordEcho: 100, audioPanFordTailDecay: 16,
      })
      const alone = await play(20, start)
      for (const [mode, length] of [['Cut', 0], ['Soft morph', 4], ['Fade', 1.5]]) {
        const moved = await play(20, start, [[5, 'go', quiet, mode, length]])
        out.push({ name: `${name}, ${mode}`, tail: level(alone.ears, 5, 20), error: level(moved.ears, 5, 20, alone.ears),
          early: level(moved.ears, 5, 9), late: level(moved.ears, 14, 18) })
      }
    }
    return out
  })
  for (const { name, tail, error, early, late } of rows) {
    console.log(`${name}: tail ${tail.toFixed(1)} dB, difference from no cut ${error.toFixed(1)} dB`)
    assert.ok(tail > -60, `${name}: there is a tail (${tail} dB)`)
    assert.ok(error < tail - 60, `${name}: the tail changed by ${error} dB under ${tail} dB`)
    assert.ok(late < early - 15, `${name}: it keeps falling`)
  }
}

async function checkRepeats(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { quiet, preset }, play, level, peak } = window
    const start = preset('Far bank', { audioPanFordEntry: 2, audioPanFordBars: 16, audioPanFordLength: 15 })
    const back = await play(16, start, [[4, 'go', quiet, 'Cut', 0], [8, 'go', start, 'Cut', 0]])
    const plan = Array.from({ length: 18 }, (_, i) => [3 * (i + 1), 'go', i % 2 ? start : quiet, 'Cut', 0])
    const loop = await play(58, start, plan)
    const levels = [12, 24, 36, 48].map(t => level(loop.ears, t, t + 6))
    const rapid = await play(9, start, Array.from({ length: 24 }, (_, i) => [2 + i / 8, 'go', i % 2 ? start : quiet, 'Cut', 0]))
    return { gap: level(back.ears, 7, 7.9), again: level(back.ears, 9, 11), levels, peak: peak(rapid.ears),
      rooms: Math.max(...loop.rooms, ...rapid.rooms), last: loop.rooms.at(-1) }
  })
  console.log(`Loop levels ${rows.levels.map(x => x.toFixed(1)).join(', ')} dB. ${rows.rooms} tails at most.`)
  assert.ok(rows.again > rows.gap + 6, 'returning to the instrument plays a new note')
  assert.ok(Math.max(...rows.levels) - Math.min(...rows.levels) < 2.5, `a loop does not build up: ${rows.levels}`)
  assert.ok(rows.peak < 1, `rapid cuts peak at ${rows.peak}`)
  assert.ok(rows.rooms <= 6 && rows.last <= 4, `${rows.rooms} tails at once`)
}

async function checkEndings(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { quiet, preset }, play, level } = window
    const start = preset('Far bank', { audioPanFordEntry: 2, audioPanFordBars: 16, audioPanFordLength: 15 })
    const out = {}
    const cut = [4, 'go', quiet, 'Cut', 0]
    for (const [name, plan] of Object.entries({
      kept: [cut],
      cleared: [cut, [6, 'clearTail']],
      paused: [cut, [6, 'silence']],
      sought: [[6, 'seek', quiet]],
      lowered: [[6, 'set', { audioPanFord: 0 }]],
      muted: [[6, 'set', { audioMixPanFordMute: 1 }]],
      mutedLater: [[4, 'go', { ...quiet, audioRoar: 0 }, 'Cut', 0], [6, 'set', { audioMixPanFordMute: 1 }]],
      soloed: [[4, 'go', { ...quiet, audioMixFallsSolo: 1 }, 'Cut', 0]],
    })) out[name] = level((await play(10, start, plan)).ears, 7.5, 9.5)
    return out
  })
  const { kept } = rows
  console.log('Tail after each ending, dB:', Object.entries(rows).map(([name, db]) => `${name} ${db.toFixed(0)}`).join(', '))
  assert.ok(kept > -60, `tail ${kept} dB`)
  for (const name of ['cleared', 'paused', 'sought', 'muted', 'mutedLater']) assert.ok(rows[name] < kept - 60, `${name}: ${rows[name]} dB`)
  // Level at zero stops the source. A solo in the next scene belongs to that scene.
  for (const name of ['lowered', 'soloed']) assert.ok(Math.abs(rows[name] - kept) < 1.5, `${name}: ${rows[name]} dB against ${kept}`)
}
