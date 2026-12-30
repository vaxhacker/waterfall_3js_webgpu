import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { pathToFileURL } from 'node:url'
import { observeStartupFrames, startupOutcome, startupRequests } from './startup-requests.mjs'
import { gzipSync } from 'node:zlib'
import { launchChrome } from './launch-chrome.mjs'

const types = {
  html: 'text/html',
  js: 'text/javascript',
  json: 'application/json',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  webm: 'video/webm',
  png: 'image/png',
}

// Warm and cold visits need a real browser cache. Route interception disables
// that cache, and the dev server would measure uncompressed source bytes.
export async function serveBuild(root, shouldDrop) {
  const files = new Map()
  const requests = []
  const manifest = JSON.parse(await readFile(root + '/site.json', 'utf8'))
  await Promise.all(
    manifest
      .filter((f) => !f.startsWith('audio/') && f !== 'offline.html')
      .map(async (file) => {
        const ext = file.split('.').at(-1)
        const compress = ['html', 'svg', 'js', 'json'].includes(ext)
        const data = await readFile(root + '/' + file)
        const bytes = compress ? gzipSync(data) : data
        files.set('/' + file, {
          bytes,
          headers: {
            'content-type': types[ext] ?? 'application/octet-stream',
            'content-length': bytes.length,
            'cache-control': ext === 'html' || ext === 'json' ? 'no-store' : 'public, max-age=600',
            ...(compress && { 'content-encoding': 'gzip' }),
          },
        })
      }),
  )
  const server = createServer((req, res) => {
    const path = req.url.split('?')[0]
    const data = files.get(path === '/' ? '/index.html' : path)
    if (!data) return res.writeHead(404).end()
    requests.push({ path, bytes: data.bytes.length })
    if (shouldDrop(path)) return res.destroy()
    res.writeHead(200, data.headers).end(data.bytes)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return { server, requests, url: 'http://127.0.0.1:' + server.address().port + '/' }
}

export function measure() {
  const now = () => Math.round(performance.now())
  const profile = { frames: [], longest: 0, workers: [], gpu: {} }
  window.boot = profile
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries())
      profile.longest = Math.max(profile.longest, Math.round(entry.duration))
  }).observe({ type: 'longtask' })
  customElements.whenDefined('cascade-lab').then(() => {
    profile.app = now()
  })
  const gpu = profile.gpu
  for (const [type, method] of [
    [GPU, 'requestAdapter'],
    [GPUAdapter, 'requestDevice'],
  ]) {
    const request = type.prototype[method]
    type.prototype[method] = function (...args) {
      gpu[method] = now()
      const result = request.apply(this, args)
      result.then(() => {
        gpu[method + 'Done'] = now()
      })
      return result
    }
  }
  for (const method of ['createShaderModule', 'createRenderPipeline', 'createRenderPipelineAsync']) {
    const f = GPUDevice.prototype[method]
    if (!f) continue
    GPUDevice.prototype[method] = function (...args) {
      gpu[method] ??= now()
      return f.apply(this, args)
    }
  }
  const WorkerCtor = window.Worker
  window.Worker = class extends WorkerCtor {
    constructor(...args) {
      super(...args)
      const s = { opened: now() }
      profile.workers.push(s)
      this.addEventListener(
        'message',
        () => {
          s.reply = now()
        },
        { once: true },
      )
    }
  }
  document.addEventListener('DOMContentLoaded', () => {
    const cover = document.querySelector('launch-status')
    const observer = new MutationObserver(() => {
      if (cover.hidden) {
        profile.reveal = now()
        observer.disconnect()
      }
    })
    observer.observe(cover, { attributes: true, attributeFilter: ['hidden'] })
  })
}

export async function throttle(page, mbps) {
  const network = await page.context().newCDPSession(page)
  await network.send('Network.enable')
  await network.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 45,
    downloadThroughput: mbps * 125000,
    uploadThroughput: mbps * 125000,
  })
}

export async function waitForStartup(page, issues, visit) {
  const result = await page.waitForFunction(startupOutcome, undefined, { timeout: 180000 })
  const outcome = await result.jsonValue()
  await result.dispose()
  issues.check(visit, outcome.error)
}

export async function transferTest(root = 'dist', mbps = 24) {
  const starter = (path) => path.startsWith('/assets/start-')
  let interrupt = false
  const { server, requests, url } = await serveBuild(root, (path) => interrupt && starter(path))
  const card = process.argv.includes('--card')
  const browser = await launchChrome({
    channel: 'chrome',
    headless: true,
    ignoreDefaultArgs: card ? ['--enable-unsafe-swiftshader'] : [],
    args: card ? [
      '--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=vulkan', '--use-vulkan=native',
      '--enable-features=Vulkan', '--disable-vulkan-surface', '--disable-software-rasterizer', '--disable-dev-shm-usage',
    ] : [
      '--enable-unsafe-webgpu',
      '--use-angle=swiftshader',
      '--use-vulkan=swiftshader',
      '--enable-features=Vulkan',
    ],
  })
  try {
    const viewport = card ? { width: 1280, height: 720 } : { width: 384, height: 216 }
    const page = await browser.newPage({ viewport })
    const errors = []
    const networkIssues = startupRequests(page, url)
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript(measure)
    await page.addInitScript(observeStartupFrames)
    if (mbps) await throttle(page, mbps)
    console.log('Chrome', browser.version(), card ? 'Vulkan 1280×720' : 'SwiftShader 384×216', mbps || 'local', 'Mbit/s')
    for (const visit of ['cold', 'repeat']) {
      requests.length = 0
      networkIssues.reset()
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 })
      await waitForStartup(page, networkIssues, visit)
      const data = await page.evaluate(() => {
        const el = document.querySelector('cascade-lab')
        const at = (name) => Math.round(performance.getEntriesByName(name)[0]?.startTime ?? 0)
        const resources = performance
          .getEntriesByType('resource')
          .filter((r) => r.startTime < window.boot.frames[0]?.submit)
          .map((r) => [
            r.name.split('/').at(-1),
            Math.round(r.startTime),
            Math.round(r.responseEnd),
            r.transferSize,
          ])
        return {
          ...window.boot,
          paint: at('first-contentful-paint'),
          terrain: at('landscape-opening'),
          adapter: el.lab?.adapterLabel,
          active: el.lab?.ready && !el.lab.sim.paused,
          tour: !!el.tour,
          error: el.error,
          resources,
        }
      })
      const terrainRequests = requests.filter((r) => r.path.startsWith('/terrain-'))
      console.log(visit, JSON.stringify({ ...data, terrainRequests }))
      // A failed download can tear down the device before the first frame.
      // Report the cause before trying to drain a missing GPU queue.
      networkIssues.check(visit, data.error)
      await page.evaluate(async () => {
        const { lab } = document.querySelector('cascade-lab')
        lab.sim.paused = true
        lab.camera.reducedMotion = true
        await lab.device.queue.onSubmittedWorkDone()
      })
      assert.deepEqual(errors, [])
      if (card) assert.match(data.adapter, /^WebGPU/, 'The hardware test requires a hardware adapter')
      assert.ok(data.active && !data.tour)
      assert.ok(data.frames.at(-1).clock > data.frames[0].clock)
      assert.ok(data.terrain && data.reveal)
      // The one that asks for fonts starts later, two seconds after the reveal.
      assert.equal(data.workers.filter((w) => w.opened < data.reveal).length, 1)
      assert.ok(data.workers[0].opened < data.app)
      assert.ok(data.gpu.requestAdapter < data.app)
      // Counting one request alone also passes when Lab starts the only
      // download itself, after all the application code has arrived.
      const mesh = data.resources.find(([name]) => name.endsWith('.bin'))
      assert.ok(mesh && mesh[1] < data.app, 'Preload the landscape before the app starts')
      assert.match(mesh[0], /^field-delta-/, 'Use the packed geometry on this browser')
      const atlas = data.resources.filter(([name]) => name.startsWith('start-') && name.endsWith('.webp'))
      assert.equal(atlas.length, 1, 'The renderer must consume the one early texture request')
      assert.ok(atlas[0][1] < data.app, 'Start the texture download before the app starts')
      assert.equal(requests.filter(({ path }) => starter(path)).length, visit === 'cold' ? 1 : 0)
      const studios = data.resources.find(([name]) => name.startsWith('instrument-studios-'))
      if (studios) assert.ok(data.previews?.[0]?.done <= studios[1], 'Leave the first picture ahead of editor warmup')
      assert.ok(!requests.some(({ path }) => path.includes('mp3-export-')), 'Start without the MP3 encoder')
      assert.ok(!requests.some(({ path }) => path.startsWith('/assets/field-stage-')))
      assert.equal(terrainRequests.length, visit === 'cold' ? 1 : 0)
      assert.equal(requests.filter((r) => r.path.endsWith('.bin')).length, visit === 'cold' ? 1 : 0)
      assert.ok(!requests.some(r => r.path.includes('encascada-book-')), 'the book must not download at startup')
    }
    assert.equal(await page.evaluate(() => !!customElements.get('encascada-book')), false)
    const { checkInstrumentLoading, checkSlowInstruments } = await import('./instrument-loading.mjs')
    await checkInstrumentLoading(page)
    const { checkBookWindow, checkBookOffline } = await import('./encascada-window.mjs')
    await checkBookWindow(page)
    assert.equal(requests.filter(r => r.path.includes('encascada-book-')).length, 1)
    assert.deepEqual(errors, [])
    await page.close()
    await checkSlowInstruments(browser, url)
    await checkBookOffline(browser, pathToFileURL(`${root}/offline.html`).href)

    // A fresh context needs both the mesh and the starter atlas. With two
    // preloads, Chrome could receive a 200 on retry and still lose the body.
    const retry = await browser.newPage({ viewport })
    const retryIssues = startupRequests(retry, url)
    retry.on('pageerror', (e) => errors.push(e.message))
    // The raw scans remain available to browsers without a gzip stream.
    await retry.addInitScript(() => Object.defineProperty(window, 'DecompressionStream', { value: undefined }))
    await retry.addInitScript(measure)
    await retry.addInitScript(observeStartupFrames)
    await throttle(retry, 6)
    requests.length = 0
    interrupt = true
    const scene = '#p=cblhfl' // Carmine Returns
    await retry.goto(url + scene, { waitUntil: 'domcontentloaded' })
    const button = retry.locator('launch-status').getByRole('button', { name: 'Try again' })
    await button.waitFor({ timeout: 90000 })
    assert.ok(requests.some(({ path }) => starter(path)), 'Expected a dropped starter request')
    assert.ok(!requests.some(({ path }) => path.includes('/field-delta-')), 'Skip unsupported packed scans')
    requests.length = 0
    interrupt = false
    retryIssues.reset() // Exclude the deliberately broken download.
    await Promise.all([retry.waitForEvent('domcontentloaded'), button.click()])
    await waitForStartup(retry, retryIssues, 'retry')
    const recovered = await retry.evaluate(() => {
      const el = document.querySelector('cascade-lab')
      const frames = window.boot.frames
      return {
        hash: location.hash,
        scene: el.agentHost.scene,
        meshes: performance.getEntriesByType('resource').filter(r => r.name.endsWith('.bin')).map(r => r.name),
        moving: el.lab?.ready && frames[3]?.clock > frames[0]?.clock,
      }
    })
    assert.equal(recovered.meshes.length, 1)
    assert.match(recovered.meshes[0], /\/assets\/field-[A-Z0-9]+\.bin$/)
    assert.equal(recovered.hash, scene)
    assert.equal(recovered.scene, 'Carmine Returns')
    assert.ok(recovered.moving, 'The retried scene should be running')
    assert.equal(requests.filter(({ path }) => starter(path)).length, 1)
    assert.deepEqual(errors, [])
    await retry.close()
    console.log('Immediate retry restored Carmine Returns after an interrupted starter download')
  } finally {
    await browser.close()
    server.close()
  }
}
