import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export * from './src/ui/window-places'; export { shiftInto, FreeView } from './src/sim/free-view'
      export { CameraRig } from './src/sim/camera'; export { waterMark } from './src/sim/shot'
      export { presets, presetView } from './src/sim/settings'`,
  },
  bundle: true,
  format: 'esm',
  write: false,
})
const { placeWindows, freeBox, shiftInto, FreeView, CameraRig, waterMark, presets, presetView } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

/** Opens windows one after the other. Returns where each stands. */
function open(layout, width, height, ids, side) {
  let windows = [], used = 0
  for (const id of ids) {
    windows.push({ id, used: ++used })
    windows = settle(layout, width, height, windows, side)
  }
  return windows
}
function settle(layout, width, height, windows, side) {
  const { places, leaving } = placeWindows(layout, width, height, windows, side)
  return windows.filter(({ id }) => !leaving.includes(id)).map((window) => ({ ...window, place: places.get(window.id) }))
}
const places = (windows) => Object.fromEntries(windows.map(({ id, place }) => [id, place]))

test('a computer keeps every window floating', () => {
  assert.deepEqual(places(open('desktop', 1440, 900, ['explorer', 'mixer', 'caldera'])), { explorer: undefined, mixer: undefined, caldera: undefined })
})

test('a phone has one app open, in a sheet or on its right half', () => {
  assert.deepEqual(places(open('phone', 393, 659, ['explorer', 'mixer', 'caldera'])), { caldera: 'sheet' })
  assert.deepEqual(places(open('phone', 734, 343, ['caldera', 'explorer'])), { explorer: 'side' })
  // The app in use stays when a tablet's window becomes narrow.
  assert.deepEqual(places(settle('phone', 390, 900, [{ id: 'foam', used: 5, place: 'right' }, { id: 'explorer', used: 2, place: 'left' }])), { foam: 'sheet' })
})

test('a tablet docks one app, two where 360 pixels stay free, and moves none', () => {
  assert.deepEqual(places(open('tablet', 820, 1180, ['caldera'])), { caldera: 'right' })
  assert.deepEqual(places(open('tablet', 820, 1180, ['explorer', 'caldera'])), { caldera: 'right' })
  assert.deepEqual(places(open('tablet', 1180, 820, ['caldera', 'foam'])), { caldera: 'right', foam: 'left' })
  assert.deepEqual(places(open('tablet', 1180, 820, ['explorer', 'foam'])), { explorer: 'left', foam: 'right' })
  // The third takes the place of the one left alone longest.
  assert.deepEqual(places(open('tablet', 1180, 820, ['caldera', 'foam', 'fire'])), { foam: 'left', fire: 'right' })
  assert.deepEqual(places(open('tablet', 1180, 820, ['caldera'], 'left')), { caldera: 'left' })
  assert.deepEqual(places(open('tablet', 1180, 820, ['mixer', 'foam', 'timeline'])), { foam: 'right', timeline: 'bottom' })
  assert.deepEqual(places(open('tablet', 1180, 820, ['foam', 'encascada'])), { encascada: 'page' })
  assert.deepEqual(places(open('tablet', 1180, 820, ['encascada', 'foam'])), { foam: 'right' })
})

test('turning a tablet keeps the panels, as far as they fit', () => {
  const both = open('tablet', 1180, 820, ['caldera', 'foam'])
  assert.deepEqual(places(settle('tablet', 1180, 820, both)), places(both))
  assert.deepEqual(places(settle('tablet', 820, 1180, both)), { foam: 'left' })
  // One that was pulled off its edge floats on, beside a docked one.
  assert.deepEqual(places(settle('tablet', 820, 1180, [{ id: 'fire', floating: true, used: 1 }, { id: 'foam', used: 2 }])), { fire: undefined, foam: 'right' })
})

const layouts = [
  ['iPhone with its bars', 393, 659, 62, 581, [{ place: 'sheet', left: 0, top: 330, right: 393, bottom: 659 }]],
  ['small iPhone with its bars', 375, 547, 62, 470, [{ place: 'sheet', left: 0, top: 227, right: 375, bottom: 547 }]],
  ['phone sideways', 734, 343, 62, 270, [{ place: 'side', left: 367, top: 0, right: 734, bottom: 343 }]],
  ['tablet', 820, 1180, 70, 1090, [{ place: 'right', left: 412, top: 70, right: 812, bottom: 1090 }]],
  ['tablet sideways with two', 1180, 820, 70, 730, [{ place: 'right', left: 772, top: 70, right: 1172, bottom: 730 }, { place: 'left', left: 8, top: 70, right: 408, bottom: 730 }]],
  ['tablet with the mixer', 1180, 820, 70, 730, [{ place: 'bottom', left: 8, top: 353, right: 1172, bottom: 730 }]],
]

test('the falls get what docked windows leave, unless it is too little to look at', () => {
  assert.deepEqual(freeBox(...layouts[0].slice(1, 5), layouts[0][5]), { left: 0, top: 62, right: 393, bottom: 330 })
  assert.deepEqual(freeBox(...layouts[4].slice(1, 5), layouts[4][5]), { left: 408, top: 70, right: 772, bottom: 730 })
  assert.equal(freeBox(393, 659, 62, 581, [{ place: 'sheet', left: 0, top: 8, right: 393, bottom: 659 }]), undefined)
  assert.equal(freeBox(1180, 820, 70, 730, [{ place: 'page', left: 8, top: 70, right: 1172, bottom: 730 }]), undefined)
})

test('lip and foot of every scene stand in the free part, as large as they fit', () => {
  const wrong = []
  for (const [name, w, h, top, bottom, windows] of layouts) {
    const box = freeBox(w, h, top, bottom, windows)
    const free = { left: box.left / w, right: box.right / w, top: box.top / h, bottom: box.bottom / h }
    const missed = []
    let both = 0, small = 0, least = 1
    for (let i = 0; i < presets.length; i++) {
      const s = presetView(i), rig = new CameraRig()
      rig.reducedMotion = true
      rig.frame(s)
      const rest = rig.atRest(w / h, s)
      const px = (vp, kind) => { const p = waterMark(s, kind).applyMatrix4(vp); return { x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, z: p.z } }
      const on = ({ x, y, z }) => z > 0 && z < 1 && x >= 0 && y >= 0 && x <= w && y <= h
      const shift = shiftInto(rest, s, free)
      assert.ok(shift.scale >= .45 && shift.scale <= 1, presets[i].name)
      if (!['Lip', 'Impact'].every((kind) => on(px(rest.vp, kind)))) {
        assert.equal(shift.scale, 1, `${presets[i].name} is a close-up`)
        continue
      }
      both++
      if (shift.scale === .45) small++
      rest.shiftFilm(shift.scale, shift.x, shift.y)
      const inside = ({ x, y }) => x >= box.left - 1 && x <= box.right + 1 && y >= box.top - 1 && y <= box.bottom + 1
      const lip = px(rest.vp, 'Lip'), foot = px(rest.vp, 'Impact')
      if (shift.scale > .45) {
        if (!inside(lip) || !inside(foot)) missed.push(presets[i].name)
        continue
      }
      // The tallest falls would shrink to a detail. How much of them shows then?
      const steps = Array.from({ length: 101 }, (_, i) => i / 100)
      least = Math.min(least, steps.filter((t) => inside({ x: lip.x + (foot.x - lip.x) * t, y: lip.y + (foot.y - lip.y) * t })).length / steps.length)
    }
    // A small iPhone keeps only 165 pixels free, too little for many of the tallest
    // falls. A tablet held sideways keeps 283 above the mixer.
    const most = name.startsWith('small') ? .45 : name.endsWith('mixer') ? .1 : .05
    if (both <= presets.length * .7) wrong.push(`${name}: lip and foot are on screen in ${both} of ${presets.length} scenes`)
    if (small > both * most) wrong.push(`${name}: ${small} of ${both} scenes would have to be smaller still`)
    if (least < .8) wrong.push(`${name}: only ${Math.round(100 * least)} % of the falls show in one of them`)
    if (missed.length > both * .01) wrong.push(`${name}: outside the free part in ${missed.join(', ')}`)
  }
  assert.deepEqual(wrong, [])
})

test('the shift is set once, slides, comes back and leaves photos alone', () => {
  const plan = { width: 8, height: 8, passWidth: 8, passHeight: 8, stride: 1 }
  const s = presetView(0), rig = new CameraRig(), view = new FreeView(), aspect = 393 / 659
  rig.frame(s)
  rig.arrival = 100
  const draw = (dt = 1 / 60) => { const moving = view.step(rig, s, aspect, dt); rig.update(aspect, s.fov, 0, s); return moving }
  assert.equal(draw(), false)
  assert.equal(rig.shift, undefined)
  const plain = rig.vp.clone(), whole = rig.exposure(plan, { x: 0, y: 0 }).vp.elements

  view.area = { left: 0, top: .1, right: 1, bottom: .5 }
  assert.equal(draw(), true)
  assert.ok(Math.abs(rig.shift.y) < .02, 'it starts where the picture was')
  let frames = 1
  while (draw()) frames++
  assert.ok(frames > 12 && frames < 30, `${frames} frames`)
  const there = { ...rig.shift }
  assert.ok(there.y > .1)
  // Neither another view nor another value moves it.
  rig.rotate(120, 40)
  rig.zoom(200)
  assert.equal(draw(), false)
  assert.deepEqual({ ...rig.shift }, there)
  rig.rotate(-120, -40)
  rig.zoom(-200)
  draw()
  const photo = rig.exposure(plan, { x: 0, y: 0 }).vp.elements
  assert.ok(photo.every((v, i) => Math.abs(v - whole[i]) < 1e-9), 'a photo takes the whole picture')
  rig.whole = true
  rig.update(aspect, s.fov, 0, s)
  assert.ok(rig.vp.elements.every((v, i) => Math.abs(v - plain.elements[i]) < 1e-12), 'a recording takes the whole picture')
  rig.whole = false

  // The next scene opens in its place.
  rig.frame(presetView(1))
  assert.equal(draw(), false)
  view.area = undefined
  assert.equal(draw(), true)
  while (draw());
  assert.equal(rig.shift, undefined)
  // Without motion it is there at once.
  rig.reducedMotion = true
  view.area = { left: 0, top: .1, right: 1, bottom: .5 }
  view.step(rig, s, aspect, 1 / 60)
  assert.ok(rig.shift.scale < 1 || rig.shift.y > .1)
})

test('a settled phone view needs no new transform until rotation, and returns after paused capture', () => {
  const s = presetView(0), rig = new CameraRig(), view = new FreeView()
  rig.frame(s)
  rig.reducedMotion = true
  rig.arrival = 100
  const draw = (aspect = 393 / 659) => {
    const refresh = view.step(rig, s, aspect, 1 / 60)
    if (refresh || !rig.shift) rig.update(aspect, s.fov, 0, s)
    return refresh
  }
  draw()
  const plain = rig.vp.clone()
  view.area = { left: 0, top: .1, right: 1, bottom: .5 }
  draw()
  rig.update(393 / 659, s.fov, 0, s)
  const settled = rig.shift, docked = rig.vp.clone()
  assert.notDeepEqual(docked.elements, plain.elements)
  view.area = { ...view.area }
  for (let i = 0; i < 120; i++) {
    assert.equal(draw(), false)
    assert.equal(rig.shift, settled)
  }
  view.whole = true
  assert.equal(draw(), true)
  assert.deepEqual(rig.vp.elements, plain.elements)
  assert.equal(draw(), false)
  view.whole = false
  assert.equal(draw(), true)
  assert.deepEqual(rig.vp.elements, docked.elements)
  assert.equal(draw(), false)
  view.area = { left: 0, top: .1, right: .5, bottom: .9 }
  draw(734 / 343)
  assert.notEqual(rig.shift, settled)
  assert.ok(rig.shift.x < 0)
})

test('a sheet respects an existing keyboard and releases the space when closed', async () => {
  const { outputFiles } = await build({
    entryPoints: ['src/ui/window-desk.ts'], bundle: true, write: false, format: 'iife', globalName: 'windows',
  })
  const viewport = Object.assign(new EventTarget(), { height: 399, offsetTop: 0, scale: 1 })
  class Observer {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  const { WindowDesk } = runInNewContext(outputFiles[0].text + '\nwindows', {
    visualViewport: viewport, innerHeight: 659, AbortController, ResizeObserver: Observer, MutationObserver: Observer,
    addEventListener() {}, queueMicrotask() {}, requestAnimationFrame() {}, matchMedia: () => new EventTarget(),
  })
  const values = new Map()
  const style = { setProperty: values.set.bind(values), removeProperty: values.delete.bind(values), getPropertyValue: values.get.bind(values) }
  const desk = new WindowDesk({ host: { style } })
  const leave = desk.add({ host: {} })
  assert.equal(values.get('--keyboard'), '260px')
  viewport.offsetTop = 20
  viewport.dispatchEvent(new Event('scroll'))
  assert.equal(values.get('--keyboard'), '240px')
  leave()
  assert.equal(values.has('--keyboard'), false)
  viewport.dispatchEvent(new Event('resize'))
  assert.equal(values.has('--keyboard'), false, 'closing the last window stops viewport callbacks')
  viewport.height = 659
  const close = desk.add({ host: {} })
  assert.equal(values.has('--keyboard'), false, 'the next editor gets the full height')
  close()
})
