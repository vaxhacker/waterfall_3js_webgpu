// Opening a window must never make the page, and the falls behind it, wait for the graphics driver.
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { HallView } from './packages/waterfall-core/src/ui/hall-view'
      export { defaults } from './packages/waterfall-core/src/sim/settings'
      export { fonts, warmFonts } from './packages/waterfall-core/src/ui/warm-fonts'
      export { askProgram, GlBuild } from './packages/waterfall-core/src/ui/gl-build'
      export { BoulderPainter } from './packages/waterfall-core/src/ui/boulder-painter'
      export { cobaltWater, waterComes } from './packages/waterfall-core/src/ui/cobalt-water'
      export { foamPrint } from './packages/waterfall-core/src/ui/foam-slice'
      export { stoneWord } from './packages/waterfall-core/src/ui/stone-word'
      export { readyRenderer } from './packages/waterfall-core/src/ui/world-gl'
      export { paintDisc } from './packages/waterfall-core/src/ui/lunar-disc'
    `,
  },
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
})
const code = `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
const m = await import(code)
/** The same code with nothing drawn yet. */
const fresh = name => import(`${code}#${name}`)

/** A context that takes `builds` questions to finish its programs, and notes every call that would have waited. */
function driver({ builds = 3, parallel = true, fails = false } = {}) {
  const COMPLETION_STATUS_KHR = 0x91b1
  const seen = { asked: 0, waited: 0, links: 0, draws: 0 }
  // Chrome watches a build only if the extension was asked for before it started.
  let watched = false, blind = false
  const done = () => seen.asked > builds
  const wait = () => {
    if (!done()) seen.waited++
  }
  const calls = {
    getExtension(name) {
      if (name === 'EXT_color_buffer_float') return {}
      if (name !== 'KHR_parallel_shader_compile' || !parallel) return null
      watched = true
      return { COMPLETION_STATUS_KHR }
    },
    getProgramParameter(_, name) {
      if (name !== COMPLETION_STATUS_KHR) {
        wait()
        return !fails
      }
      if (blind) wait()
      seen.asked++
      return done()
    },
    linkProgram() {
      seen.links++
      if (!watched) blind = true
    },
    getShaderParameter: wait,
    getActiveUniform: wait,
    getUniformLocation: wait,
    useProgram: wait,
    isContextLost: () => false,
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

/** Gives every new canvas a driver of its own, and returns them in order. */
async function withCanvases(options, run) {
  const drivers = []
  class Canvas {
    width = 1
    height = 1
    listeners = []
    addEventListener(name, call) {
      if (name === 'webglcontextlost') this.listeners.push(call)
    }
    getContext(kind) {
      if (kind !== 'webgl2') return new Proxy({}, { get: (_, name) => (_x, _y, w, h) => name === 'getImageData' ? { data: new Uint8ClampedArray(4 * w * h) } : {} })
      if (!this.driver) {
        this.driver = driver(options)
        this.driver.lose = () => {
          this.driver.gl.isContextLost = () => true
          for (const call of this.listeners) call({ preventDefault() {} })
        }
        drivers.push(this.driver)
      }
      return this.driver.gl
    }
  }
  const { warn } = console
  Object.assign(globalThis, { OffscreenCanvas: Canvas, document: { createElement: () => new Canvas() } })
  console.warn = () => {}
  try {
    return await run(drivers, Canvas)
  } finally {
    console.warn = warn
    delete globalThis.OffscreenCanvas
    delete globalThis.document
  }
}

test('A build is ready when the driver says so, asks nothing else before, and gives its words on a failure', () => {
  const { gl, seen } = driver(), build = new m.GlBuild(gl, [m.askProgram(gl, '', ''), m.askProgram(gl, '', '')])
  let looks = 0
  while (!build.ready && looks < 99) looks++
  assert.ok(looks > 1 && looks < 99)
  assert.equal(seen.waited, 0)
  const { asked } = seen
  assert.ok(build.ready)
  assert.equal(seen.asked, asked, 'a finished build is not asked about again')
  // Without the extension each look waits for one program, not for all of them.
  const plain = new m.GlBuild(driver({ parallel: false, builds: -1 }).gl, [1, 2])
  assert.deepEqual([plain.ready, plain.ready], [false, true])
  const broken = new m.GlBuild(driver({ builds: -1, fails: true }).gl, [1])
  assert.throws(() => broken.ready, /no such tile/)
  assert.equal(new m.GlBuild({ getExtension: () => null, isContextLost: () => true }, [1]).ready, false, 'lost')
})

const drawings = {
  'Boulder': (_drivers, Canvas) => {
    const painter = new m.BoulderPainter(new Canvas())
    return () => painter.ready
  },
  'The word in Boulder': () => () => !!m.stoneWord(300, 1),
  'Foam': () => () => !!m.foamPrint()?.ready,
  'WHITEWATER': () => () => !!m.cobaltWater(),
  'WRLDS': () => {
    const steps = m.readyRenderer()
    return () => steps.next().done
  },
}
for (const [name, start] of Object.entries(drawings))
  test(`${name} waits for its programs without holding up the page`, () => withCanvases({ builds: 9 }, (drivers, Canvas) => {
    const look = start(drivers, Canvas)
    let looks = 0
    while (!look() && looks < 99) {
      looks++
      assert.equal(drivers[0].seen.waited, 0, 'asked something that waits')
      assert.equal(drivers[0].seen.draws, 0, 'drew too early')
    }
    assert.ok(looks > 0 && looks < 99, `${looks} looks`)
    assert.equal(drivers[0].seen.waited, 0)
    assert.equal(drivers.length, 1, 'one context')
  }))

test('Two pictures of Boulder that wait for the word share one build, whatever their sizes', () => withCanvases({ builds: 9 }, drivers => {
  let window, preview, looks = 0
  while (!(window && preview) && looks < 99) {
    looks++
    window ??= m.stoneWord(411, 1)
    preview ??= m.stoneWord(902, 1)
  }
  assert.ok(looks < 99, 'neither got its word')
  assert.notEqual(window, preview)
  assert.ok(drivers.length <= 2, `${drivers.length} contexts`)
}))

test('A word that cannot be built says why, and is tried afresh the next time', () => withCanvases({ builds: -1, fails: true }, drivers => {
  for (const contexts of [1, 2]) {
    assert.throws(() => { while (!m.stoneWord(777, 1)); }, /no such tile/)
    assert.equal(drivers.length, contexts)
  }
}))

test('Letters that could not be cut are cut afresh, and never hold the page for good', () => withCanvases({ builds: -1 }, async (_, Canvas) => {
  const { stoneWord } = await fresh('letters'), read = Canvas.prototype.getContext
  Canvas.prototype.getContext = function (kind) {
    if (kind === 'webgl2') return read.call(this, kind)
    throw new Error('no memory')
  }
  assert.throws(() => stoneWord(300, 1), /no memory/)
  assert.throws(() => stoneWord(300, 1), /no memory/)
  Canvas.prototype.getContext = read
  let looks = 0
  while (!stoneWord(300, 1) && looks < 99) looks++
  assert.ok(looks < 99)
}))

test('WRLDS and WHITEWATER start again when their context is lost while it is being built', () => withCanvases({ builds: 9 }, async drivers => {
  const { readyRenderer, cobaltWater } = await fresh('lost'), steps = readyRenderer()
  for (const look of [() => steps.next().done, cobaltWater]) {
    const before = drivers.length
    let looks = 0
    while (!look() && looks < 99) if (++looks === 3) drivers.at(-1).lose()
    assert.ok(looks > 9 && looks < 99, `${looks} looks`)
    assert.equal(drivers.length - before, 2)
  }
}))

test('The moon in Moonbeamz is drawn in many small steps, and only shows once it is whole', () => {
  const shown = [], canvas = {
    width: 9,
    getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(4 * w * h) }), putImageData: ({ data }) => shown.push(data) }),
  }
  const full = { sun: [0, 0, 1], shadow: 0, star: 0, radius: 0 }
  let steps = 0
  for (const _ of m.paintDisc(canvas, full)) {
    steps++
    assert.deepEqual([canvas.width, shown.length], [9, 0], 'a half-drawn moon')
  }
  assert.ok(steps > 1000, `${steps} steps`)
  assert.equal(shown.length, 1)
  const { width } = canvas, middle = 4 * (width / 2 * width + width / 2)
  assert.ok(shown[0][middle] > 100 && shown[0][middle + 3] === 255)
  // The map is kept. A later moon only needs its light.
  assert.ok([...m.paintDisc(canvas, full)].length < 60)
  assert.deepEqual(shown[1], shown[0])
})

/** Run the warm-up as this browser would, and list what its worker asks for. */
async function warmed(userAgent) {
  const saved = ['navigator', 'window', 'Worker'].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)])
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
    // A pad test in this process may already have set up a browser window.
    for (const [name, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else delete globalThis[name]
    }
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
  const files = (await readdir('packages/waterfall-core/src/ui', { recursive: true })).filter(name => /\.(css|ts)$/.test(name) && name !== 'warm-fonts.ts')
  const styles = (await Promise.all(files.map(name => readFile('packages/waterfall-core/src/ui/' + name, 'utf8')))).join('\n')
  for (const font of m.fonts) {
    const name = font.split('"')[1]
    assert.ok(new RegExp(`['"\\s:,]${name}\\b`).test(styles), name)
  }
})
