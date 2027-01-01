// node tests/sdk-music-notes-audio.mjs [device ...]
// Renders notes on the Constellation instruments in Chrome and measures the sound: peaks, voices that give way,
// notes that are taken back, Stop and a change from the pattern to a channel. Takes about a minute.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'

const ids = [
  'floodbell', 'eightings', 'foldwater', 'facets', 'mouthriver', 'confluence',
  'ripplewell', 'watershed', 'rainradarbox', 'junglegymbox', 'notemotelbox',
]
const studio = createRequire(resolve('packages/waterfall-core/src/package.json'))
const { outputFiles } = await build({
  stdin: {
    contents: `
      export { devices, fresh } from '@waterfallmusic/sdk/constellation/bank'
      export { createRack } from '@waterfallmusic/sdk/constellation/host'
    `,
    resolveDir: resolve('packages/waterfall-core/music'),
  },
  plugins: [{
    name: 'studio-exports',
    setup(builder) {
      builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
    },
  }],
  loader: { '.css': 'text', '.svg': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
  bundle: true, write: false, format: 'iife', globalName: 'Rack',
})

const browser = await launchChrome({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu'] })
let failed = 0
try {
  const page = await browser.newPage()
  await page.evaluate(outputFiles[0].text + ';window.Rack = Rack')
  const only = process.argv.slice(2)
  for (const id of ids.filter(id => !only.length || only.includes(id))) {
    const programs = await page.evaluate(measure, id)
    for (const r of programs) {
      const line = `${id} / ${r.name}`
      try {
        for (const [what, peak] of Object.entries(r.peaks)) assert.ok(peak < 1, what + ' peaks at ' + peak)
        assert.ok(r.peaks.one > .003, 'one note is silent')
        assert.ok(r.taken < .01, 'a note that is taken back changes the rest by ' + r.taken)
        // -60 dB. The one voice of Faucet Facets glides, which leaves -79 dB.
        assert.ok(r.oldest < 1e-3, 'the oldest of too many notes still sounds: ' + r.oldest)
        assert.equal(r.stopped, 0, 'sound after Stop')
        // What the pattern struck rings out, as when the device leaves. Nothing else sounds.
        assert.ok(r.switched < 1e-4, 'the pattern sounds on under a channel: ' + r.switched)
        assert.ok(r.left < 1e-4, 'the pattern still sounds eight seconds later: ' + r.left)
        console.log('ok   ' + line + '  ' + Object.entries(r.peaks).map(([k, v]) => k + ' ' + v.toFixed(3)).join(', '))
      } catch (error) {
        failed++
        console.log('FAIL ' + line + ': ' + error.message)
      }
    }
  }
} finally { await browser.close() }
if (failed) process.exitCode = 1

/** Runs in the page. */
async function measure(id) {
  const { devices, fresh, createRack } = Rack
  const rate = 48000
  const limit = { floodbell: 8, eightings: 16, foldwater: 16, mouthriver: 16, facets: 1 }[id] ?? 64
  /** Play straight into a device. `acts` run at their time on the audio clock. */
  async function solo(patch, seconds, acts) {
    const ctx = new OfflineAudioContext(2, rate * seconds, rate)
    const unit = devices[id].create(ctx, ctx.destination)
    const press = (time, note, velocity = 127, duration = .4) =>
      unit.trigger(patch, { step: 0, time, seconds: .125, root: 110 }, note, velocity, duration)
    unit.update(patch, 110, 120)
    for (const [time, act] of acts) {
      if (time) void ctx.suspend(time).then(() => { act(press, unit, time); return ctx.resume() })
      else act(press, unit, 0)
    }
    return ctx.startRendering()
  }
  /** Play through the rack host, as the scheduler does. */
  async function rack(slotAt, seconds, stop) {
    const ctx = new OfflineAudioContext(2, rate * seconds, rate)
    const buses = Object.fromEntries(['Synth', 'Falls', 'Wf33', 'Drums', 'Field', 'Drone', 'Bells', 'Grains'].map(k => [k, ctx.createGain()]))
    buses.Synth.connect(ctx.destination)
    const host = createRack(ctx, buses)
    const empty = { length: 16, channels: new Map() }
    let next = 0
    const pump = now => {
      if (now >= stop) return host.stop()
      const slot = slotAt(now)
      host.update(slot ? { [id]: { ...fresh(id), on: true, level: 100, ...slot } } : {}, now * 8, 110, 120, empty)
      for (; next / 8 < now + .08; next++) host.pulse(next, next / 8, .125, 110)
    }
    pump(0)
    for (let t = .032; t < seconds; t += .032) void ctx.suspend(t).then(() => { pump(t); return ctx.resume() })
    return ctx.startRendering()
  }
  const both = b => [b.getChannelData(0), b.getChannelData(1)]
  const top = (b, from = 0) => {
    let max = 0
    for (const data of both(b)) for (let i = from * rate | 0; i < data.length; i++) {
      if (!Number.isFinite(data[i])) return NaN
      max = Math.max(max, Math.abs(data[i]))
    }
    return max
  }
  /** The highest difference from this second on. */
  const differ = (a, b, from) => {
    let max = 0
    both(a).forEach((data, c) => {
      const other = b.getChannelData(c)
      for (let i = from * rate | 0; i < data.length; i++) max = Math.max(max, Math.abs(data[i] - other[i]))
    })
    return max
  }
  /** Energy of the difference, as a share of the first. */
  const apart = (a, b) => {
    let all = 0, gap = 0
    both(a).forEach((data, c) => {
      const other = b.getChannelData(c)
      for (let i = 0; i < data.length; i++) { all += data[i] ** 2; gap += (data[i] - other[i]) ** 2 }
    })
    return Math.sqrt(gap / all)
  }
  const out = []
  for (const { name, patch: program } of [{ name: 'default', patch: {} }, ...devices[id].presets]) {
    // One vowel, so that a note of the choir is one voice.
    const patch = { ...fresh(id).patch, ...program, ...(id === 'mouthriver' && { cell0: 40 }) }
    const chords = count => [[0, press => {
      for (let i = 0; i < 12; i++) for (let k = 0; k < count; k++) press(i / 8, 36 + (5 * k + i) % 60)
    }]]
    const full = press => { for (let i = 0; i < limit; i++) press(0, 40 + i % 40, 100, 1.5) }
    // The first note is one too many. Without a sound of its own it can't be told from its absence.
    const crowd = extra => solo(patch, 1.5, [[0, press => {
      if (extra) press(0, 91, 127, 1)
      for (let i = 0; i < limit; i++) press(0, 40 + i % 40, 100, 1)
    }]])
    const alone = await solo(patch, 2, [[0, full]])
    const back = await solo(patch, 2, [
      [0, full],
      [.256, press => { press(.31, 71); press(.32, 74) }],
      [.288, (_, unit, now) => unit.recall(now)],
    ])
    const pattern = { patch: { ...patch, drone: 1, held: 1 } }
    const followed = await rack(now => ({ ...pattern, channel: now < .5 ? 0 : 3 }), 9, 10)
    const removed = await rack(now => now < .5 && pattern, 9, 10)
    out.push({
      name,
      peaks: {
        one: top(await solo(patch, 2, [[0, press => press(0, 57)]])),
        chords: top(await solo(patch, 3, chords(8))),
        wall: top(await solo(patch, 3, chords(40))),
      },
      taken: apart(alone, back),
      oldest: apart(await crowd(false), await crowd(true)),
      stopped: top(await rack(() => ({ patch }), 1.5, .5), .52),
      switched: differ(followed, removed, .5),
      left: top(followed, 8.5),
    })
  }
  return out
}
