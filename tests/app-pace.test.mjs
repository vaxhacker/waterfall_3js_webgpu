// What an open app draws, and when: counts of the work, never its time.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

/** A page without a layout. `see(element, share)` says how much of it shows. */
const saved = new Map()
const swap = (name, value) => {
  if (!saved.has(name)) saved.set(name, Object.getOwnPropertyDescriptor(globalThis, name))
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
}
let calls = [], time = 0
const sights = new Set()
class Sight {
  targets = new Set()
  constructor(read) {
    this.read = read
    sights.add(this)
  }
  observe(target) {
    this.targets.add(target)
    this.read([{ target, isIntersecting: target.share > 0, intersectionRatio: target.share }])
  }
  unobserve(target) { this.targets.delete(target) }
  disconnect() { this.targets.clear() }
}
const see = (element, share) => {
  element.share = share
  for (const sight of sights) if (sight.targets.has(element)) sight.observe(element)
}
class Resize {
  observe() {}
  unobserve() {}
  disconnect() {}
}
swap('IntersectionObserver', Sight)
swap('ResizeObserver', Resize)
const motion = { matches: false, addEventListener() {}, removeEventListener() {} }
swap('matchMedia', () => motion)
swap('requestAnimationFrame', call => calls.push(call))
swap('cancelAnimationFrame', id => { calls[id - 1] = undefined })
/** Sixty frames are a second. */
const frames = count => {
  for (let i = 0; i < count; i++) {
    time += 1000 / 60
    const due = calls
    calls = []
    for (const call of due) call?.(time)
  }
}

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { MovingPicture } from './packages/waterfall-core/src/ui/moving-picture'
      export { framing } from './packages/waterfall-core/src/ui/shot-scope'
      export { travel } from './packages/waterfall-core/src/ui/hall-view'
      export { poolHall } from './packages/waterfall-core/src/gpu/liminal'
      export { galleryData } from './packages/waterfall-core/src/sim/ballast'
      export { OpticalClock } from './packages/waterfall-core/src/sim/optics'
      export { envelope } from './packages/waterfall-core/src/sim/cascade'
      export { copySettings, defaults, draftFrame } from './packages/waterfall-core/src/sim/settings'
      import './packages/waterfall-core/src/ui/transport-controls'
      import './packages/waterfall-core/src/ui/hall-screen'
      import './packages/waterfall-core/src/ui/orbit-display'
    `,
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', loader: { '.webp': 'dataurl' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

/** An app window, as far as its meters can tell. */
function pane() {
  const at = new Map(), listeners = new Set()
  return {
    localName: 'studio-window',
    hasAttribute: name => at.has(name),
    addEventListener: (_, listener) => listeners.add(listener),
    removeEventListener: (_, listener) => listeners.delete(listener),
    cover(on) {
      if (on) at.set('covered', '')
      else at.delete('covered')
      for (const listener of listeners) listener()
    },
    listeners,
  }
}

test('a moving picture keeps its pace in sight and rests behind another window', () => {
  const pen = new Proxy({}, { get: () => () => {}, set: () => true })
  const canvas = { width: 0, height: 0, getContext: () => pen }
  const window = pane()
  const host = {
    share: 1, clientWidth: 320, clientHeight: 45, renderRoot: { querySelector: () => canvas },
    addController() {}, getRootNode: () => ({}), closest: name => name === 'studio-window' ? window : null,
  }
  swap('devicePixelRatio', 1)
  let drawn = 0
  const picture = new m.MovingPicture(host, () => { drawn++ })
  const second = () => {
    drawn = 0
    frames(60)
    return drawn
  }
  picture.hostConnected()
  assert.ok(second() >= 29, `${drawn} pictures in a second`)
  window.cover(true)
  assert.equal(second(), 0, 'it still draws behind an opaque window')
  assert.equal(calls.filter(Boolean).length, 0, 'it still asks for frames behind an opaque window')
  window.cover(false)
  assert.ok(second() >= 29)
  see(host, 0)
  assert.equal(second(), 0, 'it draws while folded or scrolled away')
  see(host, .3)
  assert.ok(second() >= 29, 'a partly covered picture moves as before')
  motion.matches = true
  try {
    window.cover(true)
    assert.equal(second(), 0)
    window.cover(false)
    assert.equal(second(), 0, 'less motion was asked for')
    window.cover(true)
    drawn = 0
    window.cover(false)
    assert.equal(drawn, 1, 'a still picture is drawn when it comes into view again')
  } finally {
    motion.matches = false
  }
  picture.hostDisconnected()
  assert.equal(second(), 0)
  assert.equal(window.listeners.size, 0)
})

test('the ORBIT dials and a resting gallery read the settings without copying them', () => {
  let copies = 0
  const watched = patch => new Proxy({ ...m.defaults, ...patch }, {
    ownKeys(target) {
      copies++
      return Reflect.ownKeys(target)
    },
  })
  /** What the bindings of a template show, nested templates included. */
  const values = part => Array.isArray(part) ? part.flatMap(values)
    : part?.values ? part.values.flatMap(values) : [part]

  const orbit = new (customElements.get('orbit-controls'))()
  orbit.settings = watched({ frameYaw: 12, framePitch: 20, frameRadius: 9 })
  const shown = values(orbit.render())
  const start = m.framing(orbit.settings)
  for (const key of ['frameYaw', 'framePitch', 'frameRadius']) {
    const at = shown.indexOf(key)
    assert.ok(at >= 0 && shown.includes(start[key], at), key)
  }
  assert.equal(copies, 0, 'ORBIT copies every setting while it renders')

  const hall = new (customElements.get('hall-screen'))()
  hall.settings = watched({ hallBypass: true, hallBays: 0, hallWidth: 5.5 })
  const room = hall.preview
  assert.equal(room.hallBypass, false)
  assert.ok(room.hallBays > 0)
  assert.equal(room.hallWidth, 5.5)
  assert.equal(hall.settings.hallBays, 0, 'the preview wrote into the scene')
  hall.render()
  assert.equal(copies, 0, 'HALL copies every setting while its gallery is off')
})

// A draft holds only its changes. Whatever spreads one on the way loses the
// rest of the scene, so each reader must see what it sees in a full copy.
test('the gallery, the framing and the envelope read a draft like a full copy', () => {
  const scene = { ...m.defaults, hallBypass: true, hallBays: 0, hallWidth: 5.5, resortEnabled: true, attack: .3, sputter: 40,
    frameYaw: 12, framePitch: 20, frameRadius: 9 }
  const triangles = s => {
    const all = []
    m.poolHall(s, (a, b, c, material) => all.push(...a, ...b, ...c, material), true)
    return all
  }
  const readers = {
    room: triangles, travel: m.travel, framing: s => m.framing(s),
    lamps: s => [...m.galleryData(s, new m.OpticalClock())],
    envelope: s => [0, .1, .4, 1.3].map(time => m.envelope(time, s)),
  }
  const changes = { hallBays: 4, hallBypass: false, resortEnabled: false, pulse: 100, sputter: 0 }
  for (const [name, read] of Object.entries(readers)) {
    const whole = read({ ...scene, ...changes })
    assert.deepEqual(read(Object.assign(m.draftFrame(scene), changes)), whole, name)
    assert.notDeepEqual(read({ ...changes }), whole, `${name} would hide an empty scene`)
  }
})

test('JUL1A shows an edit once it is drawn, and turns at a pace set by the drawing', () => {
  let job, later
  swap('Worker', class {
    postMessage(data) { job = data }
    answer(spent) {
      const { width, height } = job
      job = undefined
      this.onmessage({ data: { pixels: new Uint8ClampedArray(4 * width * height), spent } })
    }
    terminate() {}
    constructor() { swap('thread', this) }
  })
  swap('ImageData', class {
    constructor(data, width, height) {
      if (typeof data === 'number') [data, width, height] = [new Uint8ClampedArray(4 * data * width), data, width]
      Object.assign(this, { data, width, height: height ?? data.length / 4 / width })
    }
  })
  swap('document', { hidden: false })
  swap('window', { setTimeout: call => { later = call } })
  const shown = [], canvas = { getContext: () => ({ canvas, putImageData: image => shown.push(image.width) }) }
  const display = new (customElements.get('orbit-display'))()
  Object.defineProperties(display, { isConnected: { value: true }, renderRoot: { value: { querySelector: () => canvas } } })
  Object.assign(display, { source: { ...m.defaults, julia: 1, detailDrift: 1 }, running: true, readTime: () => time, visible: true })
  display.sync()
  frames(2)
  assert.deepEqual([shown.splice(0), job.width], [[160], 480], 'a rough picture at once, and a sharp one on its way')
  // A worker that has just started draws slowly.
  thread.answer(300)
  frames(1)
  assert.deepEqual(shown.splice(0), [480], 'an edit waits after its picture is drawn')

  later()
  frames(2)
  assert.ok(job.width < 480, 'the turning plane is drawn smaller')
  thread.answer(30)
  frames(8)
  assert.deepEqual(shown, [], 'the plane turns faster than one frame for 3 ms of drawing')
  frames(2)
  assert.equal(shown.length, 1)
  assert.equal(job, undefined, 'the worker rests until the picture is shown')
})

test.after(() => {
  for (const [name, before] of saved) {
    if (before) Object.defineProperty(globalThis, name, before)
    else delete globalThis[name]
  }
})
