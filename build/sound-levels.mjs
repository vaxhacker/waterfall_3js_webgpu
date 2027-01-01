// Measures how loud every ready-made sound is by itself, in LUFS, and writes the
// table that packages/waterfall-core/src/sim/arrival.ts reads. Nothing is played: Chrome renders offline.
//   node build/sound-levels.mjs                measure what is missing, then write the table
//   node build/sound-levels.mjs --fresh        measure everything again
//   node build/sound-levels.mjs --only=audioSteel,audioCity
//   node build/sound-levels.mjs --minutes=4    stop in time and go on in the next run
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { launchChrome } from '../tests/launch-chrome.mjs'

const cache = '.cache/sound-levels.json'
const table = 'packages/waterfall-core/src/sim/arrival-levels.json'
/** Half way up, where the master's soft limit does not bend the reading yet. */
export const measuredAt = 50
const pages = 6
/** Long phrases and pauses need longer to show their usual loudness. */
const slow = { audioPanFord: 96, audioBrin: 96, audioScripture: 72, audioApollo: 72, audioSankyoku: 40 }
export const secondsFor = (key) => slow[key] ?? 24

/** A page with the app's own mixer, instruments and recordings, and no speakers. */
export async function soundPage(browser, contents) {
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), contents }, bundle: true, write: false, target: 'es2022',
  })
  const page = await browser.newPage()
  await page.route('https://cascade.test/', (route) => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><script type="application/json" id="cascade-audio"></script>',
  }))
  await page.route(/^https:\/\/cascade\.test\/audio\/(?:apollo|aviary|scripture|field)\/[a-z0-9-]+\.(?:mp3|ogg)$/, (route) =>
    route.fulfill({ path: `packages/waterfall-core/public${new URL(route.request().url()).pathname}`, contentType: route.request().url().endsWith('.ogg') ? 'audio/ogg' : 'audio/mpeg' }))
  await page.goto('https://cascade.test/')
  const files = {}
  for (const name of await readdir('packages/waterfall-core/public/audio'))
    if (name.endsWith('.wav'))
      files[`audio/${name}`] = `data:audio/wav;base64,${(await readFile(`packages/waterfall-core/public/audio/${name}`)).toString('base64')}`
  await page.evaluate((source) => {
    document.querySelector('#cascade-audio').textContent = JSON.stringify(source)
  }, files)
  await page.addScriptTag({ content: outputFiles[0].text })
  await page.evaluate(meter)
  return page
}

/** Runs in Chrome. Renders settings through the whole mixer with the same dice
 * every time and reads them like a loudness meter (ITU-R BS.1770). */
export function meter() {
  const rate = 48000
  // The two filters of the standard at 48 kHz.
  const filters = [
    [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585],
    [1, -2, 1, -1.99004745483398, 0.99007225036621],
  ]
  function weighted(samples) {
    let from = samples
    for (const [b0, b1, b2, a1, a2] of filters) {
      const to = new Float64Array(from.length)
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0
      for (let i = 0; i < from.length; i++) {
        const x = from[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        to[i] = y
        x2 = x1; x1 = x; y2 = y1; y1 = y
      }
      from = to
    }
    return from
  }
  const lufs = (power) => power > 0 ? -0.691 + 10 * Math.log10(power) : -Infinity
  const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length
  window.loudness = (buffer, from = 0.5) => {
    const step = rate / 10, tenths = []
    let peak = 0
    for (let ear = 0; ear < 2; ear++) {
      const raw = buffer.getChannelData(ear), heard = weighted(raw)
      for (const x of raw) {
        if (!Number.isFinite(x)) throw Error('Not a number in the sound')
        peak = Math.max(peak, Math.abs(x))
      }
      for (let at = from * rate, n = 0; at + step <= heard.length; at += step, n++) {
        let sum = 0
        for (let i = at; i < at + step; i++) sum += heard[i] ** 2
        tenths[n] = (tenths[n] ?? 0) + sum / step
      }
    }
    const windows = (size) => tenths.slice(0, Math.max(0, tenths.length - size + 1)).map((_, i) => mean(tenths.slice(i, i + size)))
    const loud = windows(4).filter((power) => lufs(power) > -70)
    const gate = loud.length ? lufs(mean(loud)) - 10 : -70
    const kept = loud.filter((power) => lufs(power) > gate)
    const short = windows(30)
    return {
      whole: kept.length ? lufs(mean(kept)) : -Infinity,
      short: lufs(Math.max(...short)),
      peak: 20 * Math.log10(peak),
    }
  }
  /** `act` may change the settings or play a note before each step of 40 ms. */
  window.renderSound = async (settings, seconds, act) => {
    let seed = 911
    const { random } = Math
    Math.random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }
    const ctx = new OfflineAudioContext(2, rate * seconds, rate), mixer = new window.SoundMixer(ctx)
    const tick = async (i) => {
      const now = act?.(mixer, i, settings) ?? settings
      mixer.update(13.6, 10, now, i / 25)
      mixer.schedule(i / 25)
      if (!(await mixer.ready)) throw Error('Could not decode the water recording')
    }
    try {
      await tick(0)
      const steps = []
      for (let i = 1; i < 25 * seconds; i++) steps.push(ctx.suspend(i / 25).then(() => tick(i)).finally(() => ctx.resume()))
      const [buffer] = await Promise.all([ctx.startRendering(), ...steps])
      return buffer
    } finally {
      Math.random = random
      mixer.close()
    }
  }
  const strings = { audioSteel: 'Steel', audioSankyoku: 'Sankyoku' }
  window.measureSound = async (index, level, seconds) => {
    const { key, name, patch } = window.bank[index]
    // Three sounds wait for a hand.
    const hand = name === 'By hand' && strings[key], pour = name === 'Hand pour'
    const buffer = await window.renderSound(window.alone(key, patch, level), seconds, (mixer, i, s) => {
      if (hand && !(i % 20)) mixer.playVoice(hand, key === 'audioSteel' ? 2 * (i / 20 % 12) : i / 20 % 13, .85)
      return pour ? { ...s, audioRainmakerTilt: Math.floor(i / 40) % 2 ? -10 : 10 } : s
    })
    return window.loudness(buffer)
  }
}

export const quiet = { channel: 'chrome', headless: true, args: ['--mute-audio'] }
const option = (name) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.split('=')[1]

async function measure() {
  const started = Date.now(), minutes = Number(option('minutes') ?? Infinity), only = option('only')?.split(',')
  const known = process.argv.includes('--fresh') ? {} : JSON.parse(await readFile(cache, 'utf8').catch(() => '{}'))
  await mkdir('.cache', { recursive: true })
  const browser = await launchChrome(quiet)
  let bank
  try {
    const open = () => soundPage(browser, `
      import { alone, bank } from './build/ready-sounds.mjs'
      import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
      Object.assign(window, { alone, bank, SoundMixer })`)
    const first = await open()
    // Two names for the same settings are one sound.
    bank = await first.evaluate((level) => window.bank.map(({ key, name, patch }, index) => ({ key, name, index,
      audio: Object.entries(window.alone(key, patch, level)).filter(([setting]) => setting.startsWith('audio')) })), measuredAt)
    bank = bank.map(({ audio, ...sound }) => ({ ...sound, id: `${sound.key} ${createHash('sha1').update(JSON.stringify(audio)).digest('hex').slice(0, 12)}` }))
    const left = bank.filter(({ id, key }, i) => !known[id] && (!only || only.includes(key)) && bank.findLastIndex((sound) => sound.id === id) === i)
      .sort((a, b) => secondsFor(b.key) - secondsFor(a.key))
    await Promise.all(Array.from({ length: Math.min(pages, left.length) }, async (_, i) => {
      const page = i ? await open() : first
      for (let sound = left.shift(); sound && Date.now() - started < minutes * 60000; sound = left.shift()) {
        const at = Date.now()
        const found = await page.evaluate(([index, level, seconds]) => window.measureSound(index, level, seconds),
          [sound.index, measuredAt, secondsFor(sound.key)]).catch((error) => { console.error(sound.id, String(error).slice(0, 300)) })
        if (!found) continue
        known[sound.id] = found
        await writeFile(cache, JSON.stringify(known, null, 1))
        console.log(sound.key.slice(5).padEnd(12), (sound.name || '—').padEnd(24),
          ...['whole', 'short', 'peak'].map((name) => String(found[name]?.toFixed(1)).padStart(6)), `${((Date.now() - at) / 1000).toFixed(1)} s`)
      }
    }))
  } finally {
    await browser.close()
  }
  const missing = bank.filter(({ id }) => !known[id])
  if (missing.length) return console.log(`${missing.length} of ${bank.length} still to measure. Run it again.`)
  // At full level: every fader but the two of the water is a straight gain.
  const full = Math.round(10 * 20 * Math.log10(100 / measuredAt)) / 10
  const levels = {}
  for (const { key, name, id } of bank) {
    levels[key] ??= {}
    levels[key][name] = Math.round(10 * (known[id].whole + full)) / 10
  }
  await writeFile(table, `${JSON.stringify(levels, null, 2)}\n`)
  console.log(`Wrote ${bank.length} sounds to ${table}`)
}
if (import.meta.main ?? process.argv[1]?.endsWith('sound-levels.mjs')) await measure()
