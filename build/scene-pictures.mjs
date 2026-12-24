// npm run pictures
// Draws the pictures of the scene and tour libraries with the app itself, so a
// visitor's graphics card doesn't have to. A tour shows its first scene.
//
// It builds the app, then draws what is outdated: a new or edited scene, or
// every scene after a change to how they are drawn. A picture that comes out
// looking the same keeps its file. If it stops early, the next run goes on.
//   -- --seconds=60  stop drawing after a minute
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { chromium } from 'playwright-core'
import { drawingDigest, folder, list, readScenes } from './picture-source.mjs'

const progress = '.cache/pictures.json'
const seconds = Number(process.argv.find((flag) => flag.startsWith('--seconds='))?.split('=')[1] ?? Infinity)
const read = (path, fallback) => readFile(path, 'utf8').then(JSON.parse, () => fallback)

const { scenes, defaults } = await readScenes()
const { digest } = await drawingDigest(defaults)
if (new Set(scenes.map(({ key }) => key)).size !== scenes.length) throw Error('Two scenes have the same key')
await mkdir(folder, { recursive: true })
await mkdir('.cache', { recursive: true })

const before = await read(list, { digest: '', pictures: {} })
const files = new Set(await readdir(folder))
const pictures = Object.fromEntries(scenes.flatMap(({ key }) => {
  const file = before.pictures[key]
  return files.has(file + '.webp') ? [[key, file]] : []
}))
// While a full redraw is unfinished the list keeps its old digest, and
// this file remembers which picture each scene got.
const last = await read(progress, {})
const done = new Map(last.digest === digest ? last.done : [])
const current = ({ key }) => pictures[key] && (before.digest === digest || done.get(key) === pictures[key])
const wanted = scenes.flatMap((scene, index) => (current(scene) ? [] : [{ ...scene, index }]))
const save = async () => {
  const complete = scenes.every(current)
  const kept = scenes.filter(({ key }) => pictures[key]).map(({ key }) => [key, pictures[key]])
  await writeFile(list, JSON.stringify({ digest: complete ? digest : before.digest, pictures: Object.fromEntries(kept) }, null, 1) + '\n')
  await writeFile(progress, JSON.stringify({ digest, done: [...done] }))
  return complete
}

let drew = 0
let changed = 0
if (wanted.length) {
  console.log(`Drawing ${wanted.length} of ${scenes.length} scenes.`)
  // The pixels must come from the same source as the keys.
  if (spawnSync(process.execPath, ['build.mjs'], { stdio: 'inherit' }).status) throw Error('The build failed')
  const built = await readScenes()
  if (JSON.stringify(built.scenes) !== JSON.stringify(scenes) || (await drawingDigest(built.defaults)).digest !== digest)
    throw Error('The source changed during the build. Run this again.')
  const until = performance.now() + seconds * 1000
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' }
  const server = createServer(async (request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname))
    try {
      const body = await readFile(join(path.startsWith('/gallery/') ? 'public' : 'dist', path === '/' ? 'index.html' : path))
      response.writeHead(200, { 'content-type': types[extname(path) || '.html'] ?? 'application/octet-stream' }).end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=vulkan', '--ignore-gpu-blocklist', '--mute-audio'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 360 } })
    const site = `http://127.0.0.1:${server.address().port}/`
    // Chrome can answer the first request without an adapter while its GPU process starts.
    let adapter = false
    for (let i = 0; i < 4 && !adapter; i++) {
      await page.goto(site + 'version.json')
      adapter = await page.evaluate(async () => !!(await navigator.gpu?.requestAdapter()))
    }
    if (!adapter) throw Error('Chrome found no WebGPU adapter')
    await page.goto(site)
    await page.waitForFunction(() => {
      const app = document.querySelector('cascade-lab')
      if (app?.error) throw Error(app.error)
      return app?.lab?.ready
    }, null, { timeout: 45000 })
    // A still scene leaves the card and the shared textures to the pictures.
    await page.evaluate(() => { document.querySelector('cascade-lab').lab.sim.paused = true })
    for (const { index, key, name } of wanted) {
      if (performance.now() > until) break
      const { data, same } = await page.evaluate(async ([index, old]) => {
        const { lab } = document.querySelector('cascade-lab')
        const blob = await lab.drawFinishedPicture(index, AbortSignal.timeout(60000))
        if (!blob) throw Error('No picture of scene ' + index)
        const pixels = async (image) => {
          const bitmap = await createImageBitmap(image)
          const brush = new OffscreenCanvas(256, 144).getContext('2d')
          brush.drawImage(bitmap, 0, 0)
          return brush.getImageData(0, 0, 256, 144).data
        }
        let same = false
        const answer = old && await fetch(`gallery/${old}.webp`)
        if (answer?.ok) {
          const [a, b] = await Promise.all([pixels(blob), pixels(await answer.blob())])
          // Compare 16 × 16 blocks, so a small change in one place counts.
          const blocks = new Float64Array(144)
          for (let i = 0; i < a.length; i++) if (i % 4 < 3) blocks[(i >> 14) * 16 + ((i >> 6) & 15)] += Math.abs(a[i] - b[i]) / 768
          same = Math.max(...blocks) < 3
        }
        const bytes = new Uint8Array(await blob.arrayBuffer())
        return { same, data: btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')) }
      }, [index, pictures[key]]).catch((error) => { throw Error(`${name}: ${error.message}`) })
      if (!same) {
        const image = Buffer.from(data, 'base64')
        pictures[key] = createHash('sha256').update(image).digest('hex').slice(0, 12)
        await writeFile(`${folder}/${pictures[key]}.webp`, image)
        changed++
      }
      done.set(key, pictures[key])
      if (++drew % 20 === 0) await save()
    }
  } finally {
    await browser.close()
    server.close()
    await save()
  }
}
const complete = await save()
const left = scenes.filter((scene) => !current(scene)).length
const kept = new Set(Object.values(pictures).map((file) => file + '.webp'))
for (const file of await readdir(folder)) if (file.endsWith('.webp') && !kept.has(file)) await unlink(`${folder}/${file}`)
console.log(complete ? `Every scene and tour has its picture. Drew ${drew}, of which ${changed} look different.` : `Drew ${drew}. ${left} to go. Run this again.`)
