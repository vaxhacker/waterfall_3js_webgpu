import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { launchChrome } from './launch-chrome.mjs'
import { build } from 'esbuild'

// Use the two packaged terrain workers and the real decoded scans.
// No adapter is requested and animation callbacks do not measure GPU FPS.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { LandscapeCache } from './packages/waterfall-core/src/gpu/cache'
      import { Miniatures } from './packages/waterfall-core/src/gpu/landscape-worker'
      import { preset, presets } from './packages/waterfall-core/src/sim/settings'
      window.modules = { LandscapeCache, Miniatures, preset, presets }
    `,
  },
  bundle: true,
  write: false,
  target: 'es2022',
  loader: { '.bin': 'binary' },
})
const index = await readFile('dist/index.html', 'utf8')
const offline = await readFile('dist/offline.html', 'utf8')
const meta = index.match(/<meta name="terrain-worker" content="[^"]+">/)[0]
const worker = meta.match(/content="([^"]+)"/)[1]
const blobScript = offline.match(/<script type="text\/plain" id="terrain-code">.*?<\/script>/s)[0]
const browser = await launchChrome({ channel: 'chrome', headless: true })
try {
  for (const local of [false, true]) {
    const page = await browser.newPage()
    const errors = []
    const workers = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('worker', (w) => workers.push(w.url()))
    if (local) {
      await page.goto(pathToFileURL(resolve('dist/LICENSE.txt')).href)
      await page.setContent('<!DOCTYPE html>' + blobScript)
    } else {
      await page.route('https://cascade.test/**', async (route) => {
        const path = new URL(route.request().url()).pathname
        if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html>' + meta })
        if (path === '/' + worker)
          return route.fulfill({ contentType: 'text/javascript', path: 'dist/' + worker })
        return route.abort()
      })
      await page.goto('https://cascade.test/')
    }
    await page.addScriptTag({ content: outputFiles[0].text })
    if (process.argv.includes('--opening')) {
      const result = await page.evaluate(async (local) => {
        const { LandscapeCache, preset } = window.modules
        const s = preset(0)
        const jobs = []
        let first
        for (const worker of [local, !local]) {
          const cache = new LandscapeCache()
          let frames = 0, id
          const frame = () => {
            frames++
            id = requestAnimationFrame(frame)
          }
          try {
            await new Promise(requestAnimationFrame)
            id = requestAnimationFrame(frame)
            const start = performance.now()
            if (worker) await cache.opening(s)
            const scheduled = performance.now()
            const cached = cache.has(s)
            const data = cache.read(s)
            const finish = performance.now()
            cancelAnimationFrame(id)
            jobs.push({ worker, cached, frames, readMs: finish - scheduled, totalMs: finish - start })
            if (first) {
              for (const [a, b] of [[first.vertices, data.vertices], [first.architecture.bounds, data.architecture.bounds],
                [first.terrain.heights, data.terrain.heights], [first.field.values, data.field.values]]) {
                if (a.length !== b.length || !a.every((v, i) => v === b[i])) throw Error('Terrain mismatch')
              }
            }
            first = data
          } finally {
            cache.dispose()
          }
        }
        return jobs
      }, local)
      console.log(local ? 'file opening' : 'hosted opening', result)
      assert.deepEqual(errors, [])
      assert.equal(workers.length, 1)
      assert.ok(result.every((job) => job.cached === job.worker))
      await page.close()
      continue
    }
    const result = await page.evaluate(async () => {
      const { LandscapeCache, Miniatures, preset, presets } = window.modules
      const cache = new LandscapeCache()
      const preview = new Miniatures()
      const scene = (name) => preset(presets.findIndex((s) => s.name === name))
      const first = scene('Three Windows Past Midnight')
      const rain = scene('Rain on the Desktop')
      const superseded = scene('Grand Canyon · The Lost Spillway')
      const switches = [first, rain, superseded, rain]
      const jobs = []
      const send = Worker.prototype.postMessage
      Worker.prototype.postMessage = function (message, ...args) {
        if (message.settings) jobs.push(message.miniature ? 'miniature' : 'full')
        return send.call(this, message, ...args)
      }
      try {
        const started = performance.now()
        cache.prefetch(first)
        const requests = switches.map((s) => cache.request(s))
        // A background hover cannot displace the latest explicit selection.
        cache.prefetch(superseded)
        const wait = requests.at(-1)
        let frames = 0
        while (wait?.()) {
          frames++
          await new Promise(requestAnimationFrame)
        }
        const duration = performance.now() - started
        const hits = switches.map((s) => cache.has(s))
        const t = performance.now()
        const full = cache.read(rain)
        const readMs = performance.now() - t
        const quick = cache.request(rain) === undefined
        const skipped = full.vertices.length / 8 - full.withoutHemp
        const compact = full.vertices.byteLength === full.vertices.buffer.byteLength
        const live = new AbortController()
        const obsolete = new AbortController()
        const still = preview.build(rain, live.signal)
        const old = preview.build(superseded, obsolete.signal)
        const tile = preview.build(rain, live.signal)
        obsolete.abort()
        const [a, b, c] = await Promise.all([still, old, tile])
        const shared = a === c && !!a && b === undefined && a.vertices.length < full.vertices.length
        const isolated = a?.terrain !== full.terrain && a?.vertices.buffer !== full.vertices.buffer
        const discarded = requests.every((pending) => !pending?.())
        return { frames, duration, readMs, hits, quick, skipped, compact, discarded, jobs, shared, isolated }
      } finally {
        Worker.prototype.postMessage = send
        preview.dispose()
        cache.dispose()
      }
    })
    console.log(local ? 'file worker' : 'hosted worker', result)
    assert.deepEqual(errors, [])
    assert.equal(workers.length, 2)
    assert.ok(workers.every((url) => url.startsWith('blob:') === local))
    assert.ok(result.frames > 0)
    assert.deepEqual(result.hits, [true, true, false, true])
    assert.deepEqual(result.jobs, ['full', 'full', 'miniature'])
    assert.ok(result.quick && result.compact && result.discarded)
    assert.ok(result.skipped > 0 && result.shared && result.isolated)
    await page.close()
  }
} finally {
  await browser.close()
}
