// Opening a window must never make the page, and the falls behind it, wait for the graphics driver.
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { HallView } from './src/ui/hall-view'
      export { defaults } from './src/sim/settings'
      export { fonts, warmFonts } from './src/ui/warm-fonts'
    `,
  },
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

/** A context that takes `builds` questions to finish its programs, and notes every call that would have waited. */
function driver({ builds = 3, parallel = true, fails = false } = {}) {
  const COMPLETION_STATUS_KHR = 0x91b1
  const seen = { asked: 0, waited: 0, links: 0, draws: 0 }
  const done = () => seen.asked > builds
  const wait = () => {
    if (!done()) seen.waited++
  }
  const calls = {
    getExtension: (name) => (parallel && name === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR } : null),
    getProgramParameter(_, name) {
      if (name !== COMPLETION_STATUS_KHR) {
        wait()
        return !fails
      }
      seen.asked++
      return done()
    },
    linkProgram: () => void seen.links++,
    getUniformLocation: wait,
    useProgram: wait,
    drawArrays: () => void seen.draws++,
    drawArraysInstanced: () => void seen.draws++,
    getAttachedShaders: () => [1],
    getShaderInfoLog: () => 'no such tile',
    clientWaitSync: () => 0,
    canvas: {},
  }
  const gl = new Proxy(calls, { get: (all, name) => all[name] ?? (name === name.toUpperCase() ? name : () => ({})) })
  return { gl, seen }
}

test('Liminal Spaces draws when its shaders are built, and asks for nothing that would wait for them', () => {
  const { gl, seen } = driver()
  const view = new m.HallView(gl)
  let frames = 0
  while (!view.ready && frames < 99) frames++
  assert.ok(frames > 1 && frames < 99)
  assert.deepEqual([seen.links, seen.waited, seen.draws], [2, 0, 0])
  view.paint(m.defaults, 0, 0, 0, true, 300, 150)
  assert.deepEqual([seen.links, seen.waited, seen.draws], [2, 0, 2])
  const { asked } = seen
  assert.ok(view.ready)
  assert.equal(seen.asked, asked, 'a finished build is not asked about again')
})

test('Liminal Spaces works without the extension, and says why a shader failed', () => {
  const plain = driver({ parallel: false })
  assert.ok(new m.HallView(plain.gl).ready)
  const broken = driver({ builds: 0, fails: true })
  const view = new m.HallView(broken.gl)
  assert.throws(() => view.ready || view.ready, /no such tile/)
})

/** Run the warm-up as this browser would, and list what its worker asks for. */
async function warmed(userAgent) {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  const urls = [], workers = [], asked = []
  const { createObjectURL, revokeObjectURL } = URL, { setTimeout } = globalThis
  URL.createObjectURL = blob => urls.push(blob) && 'blob:' + urls.length
  URL.revokeObjectURL = () => urls.pop()
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent }, configurable: true })
  globalThis.window = { OffscreenCanvas: class {} }
  globalThis.Worker = class {
    constructor() { workers.push(this) }
    terminate() { this.gone = true }
  }
  try {
    globalThis.setTimeout = call => call()
    m.warmFonts()
    const [worker] = workers
    if (!worker) return { asked, workers }
    const c = { measureText: () => asked.push(c.font) }
    runInNewContext(await urls[0].text(), { OffscreenCanvas: class { getContext = () => c }, postMessage: () => worker.onmessage() })
    return { asked, workers, urls }
  } finally {
    Object.assign(URL, { createObjectURL, revokeObjectURL })
    globalThis.setTimeout = setTimeout
    for (const name of ['navigator', 'window', 'Worker']) delete globalThis[name]
    if (saved) Object.defineProperty(globalThis, 'navigator', saved)
  }
}

test('Linux looks up the fonts of closed windows in a worker, once, and lets it go', async () => {
  const { asked, workers, urls } = await warmed('Mozilla/5.0 (X11; Linux x86_64) Chrome/154.0.0.0')
  assert.equal(workers.length, 1)
  assert.ok(workers[0].gone)
  assert.equal(urls.length, 0)
  assert.deepEqual(asked, m.fonts)
  assert.ok(asked.includes('400 13px "Georgia"') && asked.includes('italic 700 13px "Georgia"'))
  // Chrome keeps 128 answers and drops the oldest. A longer list would push out its own first ones.
  assert.equal(new Set(asked).size, asked.length)
  assert.ok(asked.length <= 80, `${asked.length} questions`)
  for (const other of ['(Windows NT 10.0; Win64; x64)', '(Macintosh; Intel Mac OS X 10_15_7)', '(Linux; Android 10; K)'])
    assert.equal((await warmed(`Mozilla/5.0 ${other} Chrome/154.0.0.0`)).workers.length, 0, other)
})

test('Every font that is looked up early is one the windows use', async () => {
  const files = (await readdir('src/ui', { recursive: true })).filter(name => /\.(css|ts)$/.test(name) && basename(name) !== 'warm-fonts.ts')
  const styles = (await Promise.all(files.map(name => readFile(join('src/ui', name), 'utf8')))).join('\n')
  for (const font of m.fonts) {
    const name = font.split('"')[1]
    assert.ok(new RegExp(`['"\\s:,]${name}\\b`).test(styles), name)
  }
})
