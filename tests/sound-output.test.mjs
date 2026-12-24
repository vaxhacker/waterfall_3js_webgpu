import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

// Whole scenes as they leave the app, without a sound device. The other Node
// tests see single parts and stayed green with a silent, broken or 3 dB
// louder output. Pairs of scenes play with a cut between them, so that the
// first one has to let go. Update a level when a scene is changed on purpose.
const pairs = [
  [['First World.wrl', -22.9], ['Into K-Space', -26]],
  [['Radio at the Narrows', -21.5], ['Sodium Over the Cut', -24.8]],
]
const rate = 48000, half = 2.5

test('whole scenes play without a hole or a bad sample, at their level, and stop with their scene', async (t) => {
  // The unit tests stay usable without Chrome.
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] }).catch((error) => {
    if (!/is not found|Executable doesn't exist/.test(error.message)) throw error
  })
  if (!browser) return t.skip('Chrome is not installed')
  t.after(() => browser.close())
  const { outputFiles } = await build({
    stdin: {
      contents: `
        export { SoundMixer } from './src/sim/sound-morph'
        export { liveSettings } from './src/sim/modulation'
        export { riverFlow } from './src/sim/discharge'
        export { areaResponse } from './src/sim/environmental-acoustics'
        export { preset, presets } from './src/sim/settings'
      `,
      resolveDir: process.cwd(),
    },
    bundle: true, target: 'es2022', write: false, format: 'esm',
  })
  const page = await browser.newPage()
  await page.route('https://cascade.test/**', async (route) => {
    const file = new URL(route.request().url()).pathname
    if (file === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Sound</title>' })
    return route.fulfill({ contentType: 'audio/wav', body: await readFile(`public${file}`) })
  })
  await page.goto('https://cascade.test/')
  for (const pair of pairs) {
    const result = await page.evaluate(renderPair, { source: outputFiles[0].text, names: pair.map(([name]) => name), rate, half })
    const info = `${pair.map(([name]) => name).join(', then ')}: ${JSON.stringify(result)}`
    assert.equal(result.bad, 0, `Samples that are not numbers in ${info}`)
    assert.deepEqual(result.holes, [], `Silence at these seconds in ${info}`)
    for (const [i, [name, level]] of pair.entries())
      assert.ok(Math.abs(result.levels[i] - level) < 1, `${name} plays at ${result.levels[i]} dBFS, not ${level}. ${info}`)
    assert.ok(result.started > 20, info)
    assert.equal(result.running, 0, `Sources that never stop in ${info}`)
    t.diagnostic(info)
  }
})

/** Runs in the page. */
async function renderPair({ source, names, rate, half }) {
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
  let started = 0
  for (const make of ['createOscillator', 'createConstantSource', 'createBufferSource']) {
    const native = ctx[make].bind(ctx)
    ctx[make] = () => {
      const node = native(), { start, stop } = node
      node.start = (...when) => {
        started++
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
  async function tick(i) {
    const time = i / 25, base = scenes[+(time >= half)]
    if (i === half * 25) mixer.jump(...scenes)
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
  return { levels, bad, holes: holes.slice(0, 5), started, running: running.size }
}
