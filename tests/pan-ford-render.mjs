// Render PAN•FORD through the real sound mixer in Chrome, offline and without
// a speaker. Most checks compare a scene change with the same boom left alone.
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
      window.ford = { SoundMixer, defaults, controls, panFordPresets }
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
  await page.route('**/*', route => new URL(route.request().url()).pathname === '/'
    ? route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }) : route.abort())
  await page.goto('https://cascade.test/')
  await page.addScriptTag({ content: outputFiles[0].text })
  await page.evaluate(install)
  await checkPhrases(page)
  await checkHandoffs(page)
  await checkRepeats(page)
  await checkEndings(page)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

/** `plan` is a list of [seconds, action, ...]. The mixer is driven at 30 Hz
 * on the audio clock, as the app drives it. */
function install() {
  const { SoundMixer, defaults, controls, panFordPresets } = window.ford
  const rate = 24000, frame = 1 / 30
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
  window.play = async (seconds, start, plan = []) => {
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
    const mixer = new SoundMixer(ctx, base => ({ settings: base, time: 0, distance: 10 }))
    const waiting = [...plan], nodes = [], rooms = []
    let scene = start, move
    const step = async t => {
      while (!move && waiting[0]?.[0] <= t) {
        const [at, action, value, mode, length] = waiting.shift()
        if (action === 'go') move = { at, from: scene, to: value, mode, length }
        else if (action === 'seek') { mixer.seek(scene, value); scene = value }
        else if (action === 'set') scene = { ...scene, ...value }
        else mixer[action]()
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

async function checkPhrases(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { preset }, play, level, peak } = window
    // Four bars at 96 BPM last ten seconds, and this phrase rests at the end.
    const dry = await play(40, preset('Small and rare', {
      audioTempo: 96, audioPanFordBars: 4, audioPanFordRest: 30, audioPanFordDecay: 1, audioPanFordHum: 0, audioPanFordSpace: 0,
    }))
    // The round voice makes a pair for each note and must give it back.
    const soft = await play(40, preset('Slow ford', { audioTempo: 200, audioPanFordBars: 8, audioPanFordDecay: 2 }))
    const gap = await play(33, preset('Slow ford', { audioPanFordHum: 0, audioPanFordSpace: 0 }))
    const cycles = [0, 10, 20, 30].map(t => [level(dry.ears, t + 0.5, t + 6), level(dry.ears, t + 9.3, t + 9.9)])
    const loud = []
    for (const { name } of window.ford.panFordPresets) {
      const { ears } = await play(12, preset(name, { audioPanFord: 100, audioPanFordSpace: 200, audioPanFordHum: 100, audioLevel: 100 }))
      loud.push([name, peak(ears)])
    }
    return { cycles, loud, early: dry.nodesAt(8), late: dry.nodesAt(39.9), busiest: soft.busiest, rest: soft.runningAt(0),
      again: [9.6, 19.2, 28.8, 38.4].map(soft.runningAt), notes: level(gap.ears, 17.2, 19), hush: level(gap.ears, 31.5, 32.8) }
  })
  for (const [sound, rest] of rows.cycles) assert.ok(sound > -30 && rest < sound - 35, `phrase ${sound} dB, silence ${rest} dB`)
  assert.equal(rows.late, rows.early, 'a phrase that repeats creates no nodes')
  assert.ok(rows.busiest <= rows.rest + 16, `${rows.busiest - rows.rest} oscillators for round notes`)
  assert.ok(Math.max(...rows.again) <= rows.rest + 6, `round notes stop: ${rows.again} after ${rows.rest}`)
  assert.ok(rows.notes > -40 && rows.hush < rows.notes - 30, `round notes ${rows.notes} dB, gap ${rows.hush} dB`)
  console.log(`Round notes ${rows.notes.toFixed(1)} dB, gap ${rows.hush.toFixed(1)} dB, ${rows.busiest - rows.rest} extra oscillators at most`)
  console.log('PAN•FORD phrase and silence, dB:', rows.cycles.map(pair => pair.map(Math.round).join(' / ')).join(', '))
  console.log('Peak with level, space, hum and master at full:', rows.loud.map(([name, peak]) => `${name} ${peak.toFixed(2)}`).join(', '))
  for (const [name, peak] of rows.loud) assert.ok(peak > 0.01 && peak <= 1, `${name} peaks at ${peak}`)
}

async function checkHandoffs(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { quiet, preset }, play, level } = window
    const out = []
    for (const name of ['Slow ford', 'One boom', 'Low water dub']) {
      const start = preset(name, {
        audioPanFordInterval: 1, audioPanFordNotes: 1, audioPanFordEntry: 5, audioPanFordBars: 16, audioPanFordHum: 0, audioPanFordTailDecay: 16,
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
    const start = preset('One boom', { audioPanFordEntry: 2, audioPanFordBars: 16 })
    const back = await play(16, start, [[4, 'go', quiet, 'Cut', 0], [8, 'go', start, 'Cut', 0]])
    const plan = Array.from({ length: 18 }, (_, i) => [3 * (i + 1), 'go', i % 2 ? start : quiet, 'Cut', 0])
    const loop = await play(58, start, plan)
    const levels = [12, 24, 36, 48].map(t => level(loop.ears, t, t + 6))
    const rapid = await play(9, start, Array.from({ length: 24 }, (_, i) => [2 + i / 8, 'go', i % 2 ? start : quiet, 'Cut', 0]))
    return { gap: level(back.ears, 7, 7.9), again: level(back.ears, 9, 11), levels, peak: peak(rapid.ears),
      rooms: Math.max(...loop.rooms, ...rapid.rooms), last: loop.rooms.at(-1) }
  })
  console.log(`Loop levels ${rows.levels.map(x => x.toFixed(1)).join(', ')} dB. ${rows.rooms} tails at most.`)
  assert.ok(rows.again > rows.gap + 6, 'returning to the instrument plays a new boom')
  assert.ok(Math.max(...rows.levels) - Math.min(...rows.levels) < 2.5, `a loop does not build up: ${rows.levels}`)
  assert.ok(rows.peak < 1, `rapid cuts peak at ${rows.peak}`)
  assert.ok(rows.rooms <= 6 && rows.last <= 4, `${rows.rooms} tails at once`)
}

async function checkEndings(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { quiet, preset }, play, level } = window
    const start = preset('One boom', { audioPanFordEntry: 2, audioPanFordBars: 16 })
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
