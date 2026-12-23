// Render PAN•FORD through the real sound mixer in Chrome, offline and without
// a speaker. Most checks compare a scene change with the same note left alone.
//   node tests/pan-ford-render.mjs [--approved FOLDER] [--write FOLDER]
// --approved also compares the first preset with low-d.wav and eight-bars.wav.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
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
const option = name => process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined
const approved = option('--approved'), folder = option('--write')
const fetched = []
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', route => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })
    if (!pathname.startsWith('/audio/pan-ford/')) return route.abort()
    fetched.push(basename(pathname))
    return route.fulfill({ contentType: 'audio/flac', path: `public${pathname}` })
  })
  await page.goto('https://cascade.test/')
  await page.addScriptTag({ content: outputFiles[0].text })
  await page.evaluate(install)
  if (approved) await checkApproved(page)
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
  const frame = 1 / 30
  let rate = 24000
  window.setRate = hz => { rate = hz }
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
        if (kind === 'BufferSource') {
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

/** The approved clips at unity gain, against the first preset in the engine
 * at the default 96 BPM. */
async function checkApproved(page) {
  for (const [name, seconds, lead] of [['low-d', 6, 2], ['eight-bars', 30, 0]]) {
    const wav = await readFile(join(approved, `${name}.wav`))
    const result = await page.evaluate(async ({ name, seconds, lead, wav }) => {
      const { setRate, play, scenes: { preset } } = window
      setRate(44100)
      const bytes = Uint8Array.from(atob(wav), c => c.charCodeAt(0))
      const wanted = (await new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes.buffer)).getChannelData(0)
      const start = preset('Slow ford', { audioPanFord: 100, ...(name === 'low-d' ? { audioPanFordNotes: 0 } : {}) })
      const { ears } = await play(seconds, start, name === 'low-d' ? [[lead, 'playVoice', 'PanFord', 0, 1]] : [])
      setRate(24000)
      const [left, right] = ears
      // Find the shift with the least error, then the one gain that fits best.
      const at = (shift, gain) => {
        let error = 0, energy = 0, cross = 0, own = 0
        for (let i = 0; i < wanted.length; i++) {
          const x = wanted[i], y = left[i + shift] ?? 0
          error += (y - gain * x) ** 2; energy += x * x; cross += x * y; own += y * y
        }
        return { error, energy, gain: cross / energy, match: cross / Math.sqrt(energy * own || 1) }
      }
      const middle = Math.round(lead * 44100), span = name === 'low-d' ? 3000 : 800
      let best = { shift: 0, match: -1 }
      for (let shift = Math.max(0, middle - span); shift < middle + span; shift++) {
        const { match } = at(shift, 1)
        if (match > best.match) best = { shift, match }
      }
      const { gain } = at(best.shift, 1), { error, energy } = at(best.shift, gain)
      const shape = name === 'low-d' ? [best.shift, best.shift + wanted.length] : [0, seconds * 44100]
      const cut = left.slice(...shape)
      let sides = 0, silence = 0
      for (let i = 0; i < left.length; i++) {
        sides = Math.max(sides, Math.abs(left[i] - right[i]))
        if (i < best.shift + (name === 'low-d' ? 0 : 15 * 44100)) silence = Math.max(silence, Math.abs(left[i]))
      }
      const text = new Uint8Array(cut.buffer)
      let out = ''
      for (let i = 0; i < text.length; i += 32768) out += String.fromCharCode(...text.subarray(i, i + 32768))
      return { shift: best.shift - middle, gain: 20 * Math.log10(gain), error: 10 * Math.log10(error / energy), match: best.match, sides, silence, cut: btoa(out) }
    }, { name, seconds, lead, wav: wav.toString('base64') })
    const { cut, ...numbers } = result
    console.log(`Approved ${name}: ${JSON.stringify(numbers)}`)
    if (folder) {
      const pcm = new Float32Array(Uint8Array.from(Buffer.from(cut, 'base64')).buffer), wide = Buffer.alloc(44 + pcm.length * 3)
      wide.write('RIFF', 0); wide.writeUInt32LE(wide.length - 8, 4); wide.write('WAVEfmt ', 8); wide.writeUInt32LE(16, 16)
      wide.writeUInt16LE(1, 20); wide.writeUInt16LE(1, 22); wide.writeUInt32LE(44100, 24); wide.writeUInt32LE(132300, 28)
      wide.writeUInt16LE(3, 32); wide.writeUInt16LE(24, 34); wide.write('data', 36); wide.writeUInt32LE(pcm.length * 3, 40)
      for (const [i, x] of pcm.entries()) wide.writeIntLE(Math.round(Math.max(-1, Math.min(1, x)) * 0x7fffff), 44 + 3 * i, 3)
      await writeFile(join(folder, `engine-${name}.wav`), wide)
    }
    assert.ok(result.error < -40, `${name} differs by ${result.error} dB`)
  }
  assert.ok(fetched.every(file => file.startsWith('d-')), `only one pitch is needed: ${fetched}`)
}

async function checkPhrases(page) {
  const rows = await page.evaluate(async () => {
    const { scenes: { preset }, play, level, peak } = window
    // Four bars at 96 BPM last ten seconds.
    const dry = await play(40, preset('Slow ford', { audioTempo: 96, audioPanFordBars: 4, audioPanFordEntry: 0, audioPanFordEcho: 0 }))
    const cycles = [0, 10, 20, 30].map(t => [level(dry.ears, t, t + 2), level(dry.ears, t + 6, t + 9.9)])
    // Pushed far past any preset, one note still ends the one before it.
    const busy = await play(20, preset('Slow ford', { audioTempo: 200, audioPanFordBars: 1, audioPanFordNotes: 8, audioPanFordEntry: 0 }))
    const loud = [], echoes = []
    for (const { name, patch } of window.ford.panFordPresets) {
      const { ears } = await play(12, preset(name, {
        audioPanFord: 100, audioPanFordSpace: 200, audioPanFordHum: 100, audioPanFordEcho: 100, audioPanFordTouch: 100, audioPanFordDepth: 100,
        audioPanFordHarmonics: 100, audioPanFordEntry: 0, audioLevel: 100,
      }))
      loud.push([name, peak(ears)])
      // How far the tail of this preset sits below its note.
      const one = { audioPanFordEntry: 0, audioPanFordBars: 16, audioPanFordNotes: 1, audioPanFordHum: 0 }
      const [wet, plain] = [await play(12, preset(name, { ...one, audioPanFordEcho: 100 })), await play(12, preset(name, { ...one, audioPanFordEcho: 0 }))]
      echoes.push([name, patch.audioPanFordEcho, level(plain.ears, 0, 2), level(wet.ears, 0, 12, plain.ears), level(wet.ears, 2.6, 5)])
    }
    return { cycles, loud, echoes, early: dry.nodesAt(9), late: dry.nodesAt(39.9), busiest: busy.busiest, rest: busy.runningAt(0) }
  })
  for (const [sound, rest] of rows.cycles) assert.ok(sound > -36 && rest < -150, `phrase ${sound} dB, silence ${rest} dB`)
  // Eight notes in four passes, each one source and one gain.
  assert.ok(rows.late - rows.early <= 16, `${rows.late - rows.early} new nodes in three repeats`)
  assert.ok(rows.busiest <= rows.rest + 3, `${rows.busiest - rows.rest} plucks at once`)
  console.log('PAN•FORD phrase and silence, dB:', rows.cycles.map(pair => pair.map(Math.round).join(' / ')).join(', '))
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
        audioPanFordInterval: 1, audioPanFordNotes: 1, audioPanFordEntry: 3, audioPanFordBars: 16, audioPanFordEcho: 100, audioPanFordTailDecay: 16,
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
    const start = preset('Far bank', { audioPanFordEntry: 2, audioPanFordBars: 16 })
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
    const start = preset('Far bank', { audioPanFordEntry: 2, audioPanFordBars: 16 })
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
