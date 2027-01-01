// The Loupe steps aside for windows on the move. Counts of its work, never its time.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

let calls = [], windows = []
class Watch {
  constructor(read) { this.read = read }
  observe(target) { if (target.watchers) target.watchers.push(this) }
  disconnect() {}
}
Object.assign(globalThis, {
  devicePixelRatio: 2, MutationObserver: Watch, ResizeObserver: class { observe() {} disconnect() {} },
  requestAnimationFrame: call => calls.push(call), cancelAnimationFrame: id => { calls[id - 1] = undefined },
})
const frame = () => {
  const due = calls
  calls = []
  for (const call of due) call?.(0)
}

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: { resolveDir: process.cwd(), contents: "export { SceneLoupe, loupeDefaults } from './packages/waterfall-core/src/ui/loupe'" },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', loader: { '.wgsl': 'text', '.webp': 'dataurl' },
})
const { SceneLoupe, loupeDefaults } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

/** A window that counts how often its place is read. */
function pane(left, top, width, height) {
  const box = {
    localName: 'studio-window', watchers: [], reads: 0, left, top, width, height,
    getBoundingClientRect() {
      this.reads++
      return { left: this.left, top: this.top, right: this.left + width, bottom: this.top + height, width, height }
    },
    move(x, y = this.top) {
      this.left = x
      this.top = y
      for (const watcher of this.watchers) watcher.read([{ target: this }])
    },
  }
  return box
}

/** The Loupe over a stage of this size, looking at its middle. */
function loupe(width, height, options, ...panes) {
  windows = panes
  const style = new Map(), marks = new Map(), lens = new SceneLoupe()
  let drawn = 0
  Object.defineProperties(lens, {
    isConnected: { value: true }, clientWidth: { value: width }, clientHeight: { value: height },
    style: { value: { setProperty: (name, value) => { style.set(name, value) } } },
    toggleAttribute: { value: (name, on) => { marks.set(name, on) } },
  })
  lens.options = { ...loupeDefaults, pinned: true, ...options }
  lens.obstacles = () => windows
  lens.source.refresh = () => { drawn++ }
  lens.updated(new Map([['options', undefined], ['obstacles', undefined]]))
  frame()
  frame()
  drawn = 0
  const pixels = name => Number.parseFloat(style.get(name))
  return {
    lens, get drawn() { return drawn }, view: () => lens.source.view(),
    get x() { return pixels('--loupe-x') }, get y() { return pixels('--loupe-y') }, get size() { return pixels('--loupe-size') },
  }
}
const step = () => { frame(); frame() }
const covers = (box, { x, y, size }) => box.left < x + size / 2 && box.left + box.width > x - size / 2 && box.top < y + size / 2 && box.top + box.height > y - size / 2

test('the Loupe steps aside for a window at every step and comes back behind it', () => {
  const window = pane(1100, 300, 340, 330), seen = loupe(1440, 900, {}, window), places = new Set()
  assert.deepEqual([seen.x, seen.y, seen.size], [720, 450, 248])
  for (let x = 1096; x > 20; x -= 4) {
    window.move(x)
    step()
    assert.ok(!covers(window, seen), `covered with the window at ${x}`)
    assert.equal(seen.size, 248)
    places.add(`${seen.x} ${seen.y}`)
  }
  assert.ok(places.size > 60, `${places.size} places`)
  assert.deepEqual([seen.x, seen.y], [720, 450])
})

test('a lens with less room shrinks at every step and keeps one display texture', () => {
  const window = pane(900, 300, 340, 330), seen = loupe(1440, 900, { size: 480 }, pane(0, 0, 400, 900), pane(1240, 0, 200, 900), window)
  const sizes = new Set(), textures = new Set([seen.view().resolution])
  assert.equal(seen.view().resolution, 960)
  for (let x = 896; x > 400; x -= 4) {
    window.move(x)
    step()
    assert.ok(!covers(window, seen), `covered with the window at ${x}`)
    const view = seen.view()
    sizes.add(seen.size)
    textures.add(view.resolution)
    // One texel for each device pixel, whatever the size of the lens.
    assert.equal(view.width * 1440 * seen.lens.options.zoom, view.resolution / devicePixelRatio)
  }
  assert.ok(sizes.size > 20, `${sizes.size} sizes`)
  assert.deepEqual([...textures], [960])
})

test('a held picture is drawn again for a new aim, not for a new place', () => {
  const window = pane(1100, 300, 340, 330), seen = loupe(1440, 900, { mode: 'Freeze' }, window)
  for (let x = 1096; x > 20; x -= 4) {
    window.move(x)
    step()
  }
  assert.equal(seen.drawn, 0)
  seen.lens.aimAt(.4, .5)
  step()
  assert.equal(seen.drawn, 1)
})

test('several moves in one frame read each window once', () => {
  const window = pane(1100, 300, 340, 330), other = pane(20, 20, 300, 200), seen = loupe(1440, 900, {}, other, window)
  window.reads = other.reads = 0
  for (let i = 0; i < 8; i++) window.move(1000 - 20 * i)
  step()
  assert.deepEqual([window.reads, other.reads], [1, 1])
  assert.ok(!covers(window, seen))
})
