import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: "export * from './src/ui/window-regions'; export * from './src/ui/meter-regions'",
  },
  bundle: true,
  format: 'esm',
  write: false,
})
const { windowRegions, viewportRegions, glassBounds, windowCoverage, MeterRegions } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const box = (left, top, right, bottom) => ({ left, top, right, bottom })
const sheet = box(0, 0, 100, 100)
const area = ({ left, top, right, bottom }) => (right - left) * (bottom - top)
const contains = ({ left, top, right, bottom }, x, y) => x >= left && x < right && y >= top && y < bottom

test('an exposed edge keeps only its own meters, even with windows on opposing sides', () => {
  assert.equal(windowRegions(sheet, [box(-50, -10, 0, 110)], 10)[0], sheet)
  assert.deepEqual(windowRegions(sheet, [box(-12, 0, 60, 110), box(60, 0, 140, 110)], 0), [])
  const strips = windowRegions(sheet, [box(10, -20, 75, 120)], 5)
  assert.equal(strips.reduce((sum, rect) => sum + area(rect), 0), 3500)
  assert.deepEqual(strips.filter(rect => contains(rect, 51, 30)), [])
  assert.ok(strips.some(rect => contains(rect, 4, 45)))
  assert.ok(strips.some(rect => contains(rect, 83, 65)))
  assert.equal(windowRegions(sheet, [box(10, 10, 90, 90)], 0).length, 4)
})

test('rounded corners and inherited DOMRect edges stay visible without a meter in the centre', () => {
  const top = Object.create(box(20, 20, 80, 80))
  const visible = windowRegions(sheet, [top], 12)
  for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) {
    const expected = !(contains(box(32, 20, 68, 80), x, y) || contains(box(20, 32, 80, 68), x, y))
    assert.equal(visible.filter(r => contains(r, x, y)).length, Number(expected))
  }
})

test('intersection observers never grow without bound, overscan and fractional edges stay conservative', () => {
  const stack = Array.from({ length: 20 }, (_, i) => box(1 + 4 * i, 0, 3 + 4 * i, 100))
  assert.deepEqual(windowRegions(sheet, stack, 0), [sheet])
  assert.deepEqual(viewportRegions([box(-10, 0, 0, 10), box(1, 101, 98, 200)], 100, 100), [])
  assert.deepEqual(viewportRegions([box(-3.6, 4.8, 18.2, 40.3)], 100, 100), [
    { ...box(0, 4, 19, 41), margin: '-4px -81px -59px 0px' },
  ])
  assert.deepEqual(viewportRegions([box(2, -3, 12, 108), box(81, -5, 150, 130)], 100, 100), [
    { ...box(2, 0, 12, 100), margin: '0px -88px 0px -2px' },
    { ...box(81, 0, 100, 100), margin: '0px 0px 0px -81px' },
  ])
})

test('two or more layers agree with the union of occluding rectangles at every sample', () => {
  const scene = box(0, 0, 31, 23)
  let seed = 765
  const next = (size) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor(seed / 2 ** 32 * size)
  }
  for (let i = 0; i < 100; i++) {
    const above = Array.from({ length: 2 + next(8) }, () => {
      const x = next(41) - 6, y = next(33) - 5
      return box(x, y, x + 1 + next(31), y + 1 + next(23))
    })
    const pieces = windowRegions(scene, above, 0)
    if (pieces[0] === scene) continue
    for (let x = 0; x < 31; x++) for (let y = 0; y < 23; y++) {
      assert.equal(pieces.filter(p => contains(p, x, y)).length, +!above.some(p => contains(p, x, y)))
    }
  }
})

test('paint order distinguishes a clear window, a shared cover and a partial filter apron', () => {
  const desktop = { width: 100, height: 100, opacity: .8, blur: 16, radius: 0 }
  const left = box(-5, -4, 80, 107), right = box(80, -3, 140, 105)
  const panes = [sheet, left, right]
  assert.equal(windowCoverage(panes, 0, desktop).covered, true)
  assert.equal(windowCoverage(panes, 1, desktop), undefined)
  assert.equal(windowCoverage(panes, 2, desktop), undefined)
  const partial = windowCoverage([sheet, left], 0, desktop)
  assert.equal(partial.inset, '0px 0px 0px 30px')
  assert.deepEqual(partial.areas, viewportRegions([box(80, 0, 100, 100)], 100, 100))
  assert.deepEqual(windowCoverage([sheet, left], 0, { ...desktop, opacity: 1 }), { ...partial, inset: '' })
  const middle = windowCoverage([sheet, box(5, 0, 90, 100)], 0, desktop)
  assert.equal(middle.inset, '')
  assert.equal(middle.areas.length, 2)
  assert.equal(windowCoverage([sheet, sheet], 0, { ...desktop, radius: 12 }).covered, true)
  assert.equal(windowCoverage([sheet, left], 0, { ...desktop, width: 60 }).covered, true)
})

test('glass keeps the last coincident outline, removes nested panes and ignores offscreen layers', () => {
  const outside = box(-40, 0, 0, 100), corner = box(75, 75, 180, 200)
  const tiny = box(20, 20, 30, 32), copy = { ...sheet }
  assert.deepEqual(glassBounds([outside, tiny], 100, 100), { bounds: [tiny], layered: false })
  assert.deepEqual(glassBounds([sheet, tiny], 100, 100), { bounds: [sheet], layered: true })
  const result = glassBounds([tiny, sheet, outside, corner, copy], 100, 100)
  assert.equal(result.layered, true)
  assert.deepEqual(result.bounds, [corner, copy])
  assert.equal(result.bounds[1], copy)
  assert.equal(glassBounds([tiny, box(30, 0, 80, 65)], 100, 100).layered, false)
})

function captureObservers(t) {
  const previous = globalThis.IntersectionObserver
  t.after(() => {
    if (previous) globalThis.IntersectionObserver = previous
    else delete globalThis.IntersectionObserver
  })
  const observers = []
  globalThis.IntersectionObserver = class {
    targets = new Set()
    samples = 0
    pending = []
    constructor(report, options) {
      this.margin = options.rootMargin
      this.report = report
      observers.push(this)
    }
    takeRecords() { return this.pending.splice(0) }
    observe(target) { this.samples++; this.targets.add(target) }
    unobserve(target) { this.targets.delete(target) }
  }
  return observers
}

test('shared observers wait for every edge and release each meter independently', t => {
  const observers = captureObservers(t)
  const readings = []
  const left = {}, right = {}
  const clips = new MeterRegions(viewportRegions([box(0, 0, 10, 100), box(90, 0, 100, 100)], 100, 100))
  const watch = (target, name) => clips.watch(target, (shown, fraction) => readings.push([name, shown, fraction]))
  const a = watch(left, 'a'), b = watch(right, 'b')
  assert.equal(observers.length, 2)
  const hit = (target, intersectionRatio) => ({ target, intersectionRatio, isIntersecting: intersectionRatio > 0 })
  observers[0].report([hit(right, 0), hit(left, .25)])
  assert.deepEqual(readings, [])
  observers[1].report([hit(right, .75), hit(left, .5)])
  assert.deepEqual(readings, [['b', true, .75], ['a', true, .75]])
  const c = watch(left, 'c')
  assert.deepEqual(readings.at(-1), ['c', true, .75])
  a()
  b()
  for (const observer of observers) assert.deepEqual([...observer.targets], [left])
  for (const observer of observers) observer.report([hit(right, 1), hit(left, 0)])
  assert.deepEqual(readings.slice(3), [['c', true, .5], ['c', false, 0]])
  c()
  for (const observer of observers) assert.equal(observer.targets.size, 0)
})

function captureFrames(t) {
  const frames = new Map()
  let id = 0
  const previous = { requestAnimationFrame: globalThis.requestAnimationFrame, cancelAnimationFrame: globalThis.cancelAnimationFrame }
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value) globalThis[key] = value
      else delete globalThis[key]
    }
  })
  globalThis.requestAnimationFrame = f => { frames.set(++id, f); return id }
  globalThis.cancelAnimationFrame = key => frames.delete(key)
  return {
    get count() { return frames.size },
    advance() {
      const callbacks = [...frames.values()]
      frames.clear()
      for (const f of callbacks) f()
    },
  }
}

test('a moving outline samples a whole meter bank once, including scroll clips and disjoint edges', t => {
  const observers = captureObservers(t)
  const frames = captureFrames(t)
  const clip = new MeterRegions(viewportRegions([box(0, 0, 10.2, 100), box(80.7, 0, 100, 100)], 100, 100), true)
  assert.equal(frames.count, 0)
  const meters = Array.from({ length: 32 }, () => ({}))
  const readings = []
  const releases = meters.map((meter, i) => clip.watch(meter, (visible, fraction) => readings.push([i, visible, fraction])))
  assert.equal(frames.count, 1)
  assert.equal(observers.length, 1)
  const [view] = observers
  assert.equal(view.targets.size, meters.length)
  const hit = (i, intersectionRect, isIntersecting = true) => ({
    target: meters[i], boundingClientRect: { width: 100, height: 100 }, intersectionRect, isIntersecting,
  })
  view.report([hit(0, sheet), hit(1, box(10, 0, 85, 50)), hit(2, box(11, 0, 80, 100)), hit(3, sheet, false)])
  assert.deepEqual(readings, [[0, true, .31], [1, true, .03], [2, false, 0], [3, false, 0]])
  const other = clip.watch(meters[0], (visible, fraction) => readings.push(['other', visible, fraction]))
  assert.deepEqual(readings.at(-1), ['other', true, .31])
  for (const release of releases) release()
  assert.deepEqual([...view.targets], [meters[0]])
  frames.advance()
  assert.equal(frames.count, 1)
  other()
  assert.equal(frames.count, 0, 'last release cancels the pending switch')
  view.report([hit(0, sheet)])
  assert.equal(readings.length, 5)
  assert.equal(view.targets.size, 0)
})

test('after motion, only surviving displays follow the individual edges and stale readings are ignored', t => {
  const observers = captureObservers(t)
  const frames = captureFrames(t)
  const edges = [box(0, 0, 12, 100), box(85, 0, 100, 100)]
  const clip = new MeterRegions(viewportRegions(edges, 100, 100), true)
  assert.ok(clip.matches(viewportRegions(edges, 100, 100)))
  assert.ok(!clip.matches(viewportRegions(edges, 120, 100)))
  assert.ok(!clip.matches(viewportRegions([box(0, 0, 32, 100), box(85, 0, 120, 100)], 120, 100)),
    'identical margins in a wider viewport have different absolute edges')
  const meter = {}, readings = []
  const stop = clip.watch(meter, (shown, ratio) => readings.push([shown, ratio]))
  const retire = clip.watch({}, () => assert.fail('retired display'))
  frames.advance()
  retire()
  frames.advance()
  assert.equal(observers.length, 1)
  frames.advance()
  assert.equal(frames.count, 0)
  assert.equal(observers.length, 3)
  const [moving, left, right] = observers
  assert.equal(moving.targets.size, 0)
  for (const edge of [left, right]) assert.deepEqual([...edge.targets], [meter])
  const hit = { target: meter, isIntersecting: true, intersectionRatio: .3 }
  moving.report([hit])
  left.report([hit])
  assert.deepEqual(readings, [])
  right.report([hit])
  assert.deepEqual(readings, [[true, .6]])
  stop()
  for (const observer of observers) assert.equal(observer.targets.size, 0)
})

test('a continuous drag reuses the bank, skips scrolled-out meters and settles on the latest edges', t => {
  const observers = captureObservers(t)
  const frames = captureFrames(t)
  const outline = (...boxes) => viewportRegions(boxes, 100, 100)
  const clip = new MeterRegions(outline(box(0, 0, 25, 100)), true)
  const a = {}, b = {}, readings = []
  const hit = (target, isIntersecting) => ({
    target, isIntersecting, boundingClientRect: { width: 100, height: 100 }, intersectionRect: sheet,
  })
  const watch = (meter, key) => clip.watch(meter, (_, ratio) => readings.push([key, ratio]))
  const stopA = watch(a, 'a'), stopB = watch(b, 'b')
  const [view] = observers
  view.report([hit(a, true), hit(b, false)])
  assert.deepEqual(readings, [['a', .25], ['b', 0]])
  for (let i = 1; i <= 6; i++) {
    frames.advance()
    assert.ok(clip.move(outline(box(0, 0, i, 100))))
    view.report([hit(a, true)])
    assert.deepEqual(readings.at(-1), ['a', i / 100])
  }
  assert.equal(observers.length, 1)
  assert.equal(view.samples, 8, 'the offscreen meter is still observed but needs no new samples')
  assert.ok(view.targets.has(b))
  view.pending.push(hit(b, true))
  const last = outline(box(0, 0, 10, 100), box(80, 0, 100, 100))
  assert.ok(clip.move(last))
  assert.equal(view.samples, 10, 'refresh a pending reentry as well')
  const again = watch(a, 'c')
  assert.equal(readings.length, 8, 'a new listener never sees the old outline')
  view.report([hit(a, true), hit(b, true)])
  assert.deepEqual(readings.slice(-3), [['a', .3], ['c', .3], ['b', .3]])
  for (let i = 0; i < 3; i++) frames.advance()
  assert.deepEqual(observers.slice(1).map(o => o.margin), last.map(a => a.margin))
  assert.equal(view.targets.size, 0)
  assert.equal(clip.move(outline(sheet)), false)
  stopA()
  stopB()
  again()
  for (const observer of observers) assert.equal(observer.targets.size, 0)
  assert.equal(frames.count, 0)
})
