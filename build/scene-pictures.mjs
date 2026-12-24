// Draws the scene library's pictures with the app itself, so a visitor's
// graphics card doesn't have to. Run `npm run build` first, and again after.
//   npm run pictures                 the scenes that are new or were edited
//   npm run pictures -- --all        every scene, after a change to the renderer
//   npm run pictures -- --seconds=60 stop after a minute. The next run goes on.
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const folder = 'public/gallery'
const list = 'src/sim/shipped-pictures.json'
const all = process.argv.includes('--all')
const seconds = Number(process.argv.find((flag) => flag.startsWith('--seconds='))?.split('=')[1] ?? Infinity)
const until = performance.now() + seconds * 1000

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: "export { pictureKey } from './src/sim/shipped-pictures'; export { presets } from './src/sim/settings'",
  },
  bundle: true, write: false, format: 'esm', target: 'es2022', loader: { '.bin': 'empty' },
})
const { pictureKey, presets } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const keys = presets.map((_, index) => pictureKey(index))
if (new Set(keys).size !== keys.length) throw Error('Two scenes have the same key')

await mkdir(folder, { recursive: true })
const before = JSON.parse(await readFile(list, 'utf8'))
const files = new Set(await readdir(folder))
const drawn = Object.fromEntries(keys.filter((key) => files.has(before[key] + '.webp')).map((key) => [key, before[key]]))
const wanted = keys.flatMap((key, index) => (all || !drawn[key] ? [index] : []))
const save = () => writeFile(list, JSON.stringify(Object.fromEntries(keys.filter((key) => drawn[key]).map((key) => [key, drawn[key]])), null, 1) + '\n')

const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' }
const server = createServer(async (request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname))
  try {
    const body = await readFile(join('dist', path === '/' ? 'index.html' : path))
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
let count = 0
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
  for (const index of wanted) {
    if (performance.now() > until) break
    const data = await page.evaluate(async (index) => {
      const { lab } = document.querySelector('cascade-lab')
      const blob = await lab.drawFinishedPicture(index, AbortSignal.timeout(60000))
      if (!blob) throw Error('No picture of scene ' + index)
      const bytes = new Uint8Array(await blob.arrayBuffer())
      return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
    }, index)
    const image = Buffer.from(data, 'base64')
    const name = createHash('sha256').update(image).digest('hex').slice(0, 12)
    await writeFile(`${folder}/${name}.webp`, image)
    drawn[keys[index]] = name
    if (++count % 20 === 0) await save()
  }
} finally {
  await save()
  await browser.close()
  server.close()
}
// Keep only what the list names.
const kept = new Set(Object.values(drawn).map((name) => name + '.webp'))
for (const file of await readdir(folder)) if (file.endsWith('.webp') && !kept.has(file)) await unlink(`${folder}/${file}`)
const left = keys.filter((key) => !drawn[key]).length
console.log(`Drew ${count} pictures. ${left ? left + ' scenes have none yet.' : 'Every scene has one.'}`)
