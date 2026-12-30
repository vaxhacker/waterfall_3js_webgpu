import { launchChrome } from '../tests/launch-chrome.mjs'
import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { build } from 'esbuild'
const dest = process.argv[2],
  only = process.argv[3],
  replay = process.argv.includes('--replay')
const code = (
  await build({
    stdin: {
      resolveDir: resolve('.cache'),
      contents: "export * from './strip-dsp.mjs';export * from './strip-combos.mjs'",
    },
    format: 'iife',
    globalName: 'lab',
    bundle: true,
    write: false,
  })
).outputFiles[0].text
const b = await launchChrome({
  channel: 'chrome',
  headless: true,
  args: ['--disable-gpu', '--mute-audio', '--disable-webgl', '--disable-dev-shm-usage'],
})
const page = await b.newPage({ offline: true })
const errors = []
page.on('pageerror', e => errors.push(e.message.slice(0, 160)))
try {
  if (replay) {
    await page.goto(pathToFileURL(resolve('.cache/sdk/waterfallmusic.html')).href)
    await page.waitForFunction(() => window.waterfallMusic?.desktop)
    await page.evaluate(() => {
      const w = window.waterfallMusic
      w.sequence.clock(200, 4)
      w.project.tune({ audioLevel: 100, audioMixFallsMute: 0 })
      const proto = OfflineAudioContext.prototype,
        render = proto.startRendering
      proto.startRendering = async function (...args) {
        const b = await render.apply(this, args)
        window.printed = b
        return b
      }
    })
  }
  await page.addScriptTag({ content: code })
  const ids = await page.evaluate(() =>
    Object.values(lab.devices)
      .filter(d => d.create)
      .map(d => d.id),
  )
  let count = 0,
    batches = 0,
    steps = 0,
    bad = 0,
    over = 0,
    mx = 0,
    frames = 0
  for (const id of ids) {
    if (only && only !== '--replay' && id !== only) continue
    console.log('Rendering', id)
    const rows = await page.evaluate(async id => {
      const { devices, random, patches, probes, source, measure, validate } = lab,
        d = devices[id]
      const seed = (1973 + [...id].reduce((n, c) => n * 31 + c.charCodeAt(0), 0)) >>> 0
      const all = [...patches(d, random(seed), 60)]
      const fixed = all.slice(0, d.presets.length + 5)
      const jobs = []
      for (const rate of [44100, 48000, 96000])
        for (const [i, probe] of probes.entries()) {
          const combo = all.slice(fixed.length + i * 6, fixed.length + i * 6 + 6)
          jobs.push({
            rate,
            probe,
            chunk: 128 * Math.ceil((rate * 0.085) / 128),
            changes: [...fixed, ...combo, fixed[0]],
          })
        }
      for (let i = 0; i < all.length; i += 40)
        jobs.push({ rate: 48000, probe: 'zipper', chunk: 768, changes: all.slice(i, i + 40) })
      const results = []
      for (const { changes, chunk, probe, rate } of jobs) {
        const n = changes.length,
          active = (n * chunk) / rate
        const input = source({ rate, seed, probe, field: 'stereo', active, seconds: active + 0.32 })
        const info = {
          id,
          seed,
          probe,
          rate,
          frames: input.l.length,
          chunk,
          n,
          first: changes[0][0],
          last: changes.at(-1)[0],
        }
        let label
        try {
          const ctx = new OfflineAudioContext(2, input.l.length, rate)
          const send = ctx.createGain()
          send.connect(ctx.destination)
          const unit = d.create(ctx, send)
          let src,
            armed = false
          if (unit.input) {
            src = ctx.createBufferSource()
            src.buffer = ctx.createBuffer(2, input.l.length, rate)
            src.buffer.copyToChannel(input.l, 0)
            src.buffer.copyToChannel(input.r, 1)
            src.start()
          }
          const beats = Math.ceil((rate * 0.05) / chunk)
          function update(i) {
            const [mode, patch] = changes[i]
            label = mode
            if (src) {
              const on = d.capture?.(patch) ?? true
              if (on !== armed) {
                if (on) src.connect(unit.input)
                else src.disconnect(unit.input)
                armed = on
              }
            }
            const seconds = (chunk * beats) / rate,
              root = i % 2 ? 432 : 444
            unit.update(patch, root, 15 / seconds)
            if (i % beats === 0)
              unit.pulse(patch, { step: i / beats, time: ctx.currentTime + 0.001, seconds, root })
          }
          update(0)
          const waits = changes.slice(1).map((_, i) => ctx.suspend(((i + 1) * chunk + 0.5) / rate))
          const render = ctx.startRendering()
          for (let i = 1; i < n; i++) {
            await waits[i - 1]
            update(i)
            await ctx.resume()
          }
          const buffer = await render
          unit.close()
          const row = measure(
            input,
            { l: buffer.getChannelData(0), r: buffer.getChannelData(1), stop: input.stop },
            rate,
          )
          info.row = row
          // Four Otters also has a built-in sine source, exercised by the all-high patch.
          validate(row, d.kind === 'effect' && id !== 'fourotters' ? probe : 'active')
          if (row[0] > 1 && window.waterfallMusic) {
            const w = window.waterfallMusic
            w.project.clips.loadBuffer(0, buffer)
            window.printed = null
            const { blob } = await w.encode(),
              rendered = window.printed
            const pcm = new Int16Array(await blob.arrayBuffer(), 44)
            if (!rendered || rendered.length !== pcm.length / 2) throw Error('missing output')
            let peak = 0,
              rail = 0,
              raw = 0
            for (const v of pcm) {
              peak = Math.max(peak, Math.abs(v))
              if (v === 32767 || v === -32768) rail++
            }
            for (let c = 0; c < rendered.numberOfChannels; c++)
              for (const v of rendered.getChannelData(c)) raw = Math.max(raw, Math.abs(v))
            info.replay = { peak, rail, raw, frames: rendered.length }
            w.project.clips.clearClip(0)
            if (!raw || !peak || raw > 1 || rail) throw Error('bad print ' + JSON.stringify(info.replay))
          }
        } catch (e) {
          info.error = label + ' ' + String(e).slice(0, 180)
          info.stack = String(e.stack).split('\n')[1]?.slice(0, 120)
        }
        results.push(info)
      }
      return results
    }, id)
    count++
    batches += rows.length
    for (const r of rows) {
      steps += r.n
      frames += r.frames
      if (r.error) {
        bad++
        if (bad < 12) console.log('FAIL', id, r.probe, r.rate, r.error, r.stack)
      }
      if (r.row) {
        mx = Math.max(mx, r.row[0])
        if (r.row[0] > 1 && r.probe !== 'overload') over++
      }
      appendFileSync(dest, JSON.stringify(r) + '\n')
    }
    console.log(
      'Complete',
      id,
      rows.length,
      'peak',
      Math.max(...rows.map(r => r.row?.[0] ?? 0)),
      'faults',
      rows.filter(r => r.error).length,
    )
  }
  const result = { count, batches, steps, bad, over, mx, frames, errors }
  console.log(JSON.stringify(result))
  appendFileSync(dest, JSON.stringify(result) + '\n')
  if (bad || errors.length || (!only && count !== 25)) process.exitCode = 1
} finally {
  await b.close()
}
