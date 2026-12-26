import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'

// Exercise the panels and their maps with the same settings round trip as the
// window. Keep the window size and browser stubs inside this bundle.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { applyPatch } from './src/sim/recipe'
      export { HushStudio } from './src/ui/hush'
      export { TinselStudio } from './src/ui/tinsel'
      export { DeerMap } from './src/ui/deer-map'
      export { Session } from './src/placement/session'
      export { patchBoard } from './src/ui/placement/patches'
      export { sphereBoard } from './src/ui/placement/spheres'
      export { PlacementMap } from './src/ui/placement/map'
      export { TreeMap } from './src/ui/tree-map'
      export { Herding } from './src/ui/herding'
      export { Planting } from './src/ui/planting'
      export { Placing } from './src/ui/placing'
      export { deerPlaces, deerKey, deerSpace } from './src/ui/deer-places'
      export { treePlaces, treesKey, treeSpace } from './src/ui/tree-places'
      export { poolArea } from './src/ui/deer-land'
      export { hushLooks } from './src/ui/hush-settings'
      export { tinselLooks } from './src/ui/tinsel-settings'
      export { apart, finish, groupFor } from './src/ui/sites'
      export { fitsFrame, openingShot, screens, seenIn, tallOf } from './src/ui/herd-view'
      export { landOf } from './src/gpu/deer-sites'
      export const resize = (width, height) => { innerWidth = width; innerHeight = height }
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
  banner: { js: `
    let innerWidth, innerHeight
    const window = {}, customElements = { define() {} }, ResizeObserver = class {},
      HTMLElement = class {}, HTMLInputElement = class {}, matchMedia = () => ({ matches: false }),
      requestAnimationFrame = () => 0, cancelAnimationFrame = () => {}
  ` },
})
const h = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const { phone, computer } = h.screens
const hush = { field: 'deer', Studio: h.HushStudio, Map: h.DeerMap, Set: h.Herding, places: h.deerPlaces, looks: h.hushLooks }
const tinsel = { field: 'xmasTrees', Studio: h.TinselStudio, Map: h.TreeMap, Set: h.Planting, places: h.treePlaces, looks: h.tinselLooks }

function scene(name, patch = {}) {
  const index = m.presets.findIndex(p => p.name === name)
  assert.ok(index >= 0, name)
  const settings = m.validateSettings({ ...m.preset(index), ...patch })
  return { settings, land: m.landscapes.read(settings).terrain }
}
function studio(app, name, screen = computer) {
  const { settings, land } = scene(name), ui = new app.Studio()
  if (screen === phone) h.resize(390, 844)
  else h.resize(1440, 900)
  Object.assign(ui, { settings, live: settings, land, terrain: land, pins: [], requestUpdate() {} })
  ui.addEventListener('tune', ({ detail }) => {
    ui.settings = ui.live = h.applyPatch(ui.settings, detail)
  })
  return ui
}

test('the survey follows the highest water, the shape of space and the width of a neighbouring tree', () => {
  const { settings, land } = scene('Hidden Sanctuary')
  for (const key of [h.deerKey, h.treesKey]) {
    const at = patch => key(h.applyPatch(settings, patch), land, computer)
    assert.notEqual(at({ floodEnabled: true, floodBase: 1.4, floodPulse: 0 }), at({}))
    assert.notEqual(at({ pattern: 'Lissajous', amplitude: 2, frequency: 3 }), at({}))
  }
  const xmasTrees = h.finish(h.treePlaces(settings, land, computer)).groups[0].text
  const withTree = xmasWidth => h.deerKey({ ...settings, xmasTrees, xmasWidth }, land, computer)
  assert.notEqual(withTree(.6), withTree(1.5))
})

for (const [app, name, screen] of [
  [hush, 'At Grass Height', phone], [hush, 'The Violet Bank', phone],
  [hush, 'Burning through the Glass', computer], [hush, 'Burning through the Glass', phone],
  [tinsel, 'Last Window Awake', phone],
]) {
  test(`a mark in ${name} on ${screen === phone ? 'phone' : 'desktop'} accepts the first Add`, () => {
    const ui = studio(app, name, screen)
    ui.offer = h.finish(app.places(ui.settings, ui.land, screen))
    assert.ok(ui.offer.sites.length)
    ui.add()
    const first = new app.Set(ui.settings, ui.land).at(0)
    assert.ok(first, ui.refused?.why)
    assert.equal(ui.offer.flaw(first), undefined)
  })
}

for (const [name, screen, count] of [
  ['Amber Thread', computer, 6], ['Gold at the Outcrop', computer, 4], ['Helical Spring', phone, 3],
]) {
  test(`automatic Add finds visible footing for each doe in ${name} without moving the herd`, () => {
    const ui = studio(hush, name, screen)
    ui.offer = h.finish(h.deerPlaces(ui.settings, ui.land, screen))
    assert.equal(ui.offer.sites.length, count)
    const shot = h.openingShot(ui.settings, ui.land, screen), ground = h.landOf(ui.settings, ui.land)
    const headings = ui.offer.sites.map(site => site.heading)
    for (let slot = 0; slot < count; slot++) {
      const before = ui.herding.slots
      ui.add()
      const saved = new h.Herding(ui.settings, ui.land), deer = saved.at(slot)
      assert.ok(deer, ui.refused?.why)
      assert.equal(deer.animal.role, slot ? 'female' : 'male')
      assert.ok(ui.offer.sites.some(site => h.apart(site, deer) <= .61))
      assert.equal(ui.offer.flaw(deer), undefined)
      assert.ok(h.seenIn(shot, deer, ground) >= .8)
      assert.deepEqual(saved.slots.slice(0, slot), before.slice(0, slot))
      for (const other of saved.herd) assert.equal(h.apart(other, saved.slots[other.slot]), 0)
    }
    assert.deepEqual(ui.offer.sites.map(site => site.heading), headings)
  })
}

// Actual placements saved in 1.12.1. Restoring an existing herd must not
// move it to different footing or hide it behind a reshaped cliff.
for (const [name, deer, count] of [
  ['Amber Thread', '1jNeI1gakdeTJYtiUVJX_fyRJTvbyVJmNkQwp', 6],
  ['Paper Canyon', '1pxfErA', 1],
]) {
  test(`the saved herd keeps its ground and sight lines in ${name}`, () => {
    const { settings, land } = scene(name, { deer })
    const saved = new h.Herding(settings, land)
    const offer = h.finish(h.deerPlaces(settings, land, computer))
    assert.equal(saved.herd.length, count)
    for (const animal of saved.herd) {
      assert.equal(h.apart(animal, saved.slots[animal.slot]), 0)
      assert.equal(offer.flaw(animal), undefined)
    }
  })
}

test('Walking before Add requires a real path or a refusal in HUSH', () => {
  for (const name of ['Hidden Sanctuary', 'Lunar Falls']) {
    const ui = studio(hush, name)
    ui.offer = h.finish(h.deerPlaces(ui.settings, ui.land, computer))
    ui.become({ stance: 'Walking' })
    ui.add()
    if (name === 'Lunar Falls') {
      assert.ok(ui.herding.at(0)?.route.length)
    } else {
      assert.equal(ui.settings.deer, '')
      assert.equal(ui.refused?.why, 'There is no room to walk here.')
    }
  }
})

test('moving the first walker keeps the next deer in place after a reload', () => {
  const { settings, land } = scene('Lunar Falls'), offer = h.finish(h.deerPlaces(settings, land, computer))
  const read = deer => new h.Herding({ ...settings, deer }, land)
  const herd = read('1msaepkZpbDQJ'), mark = offer.sites.find(site => h.apart(site, { x: -5.75, z: -3.3 }) < .01)
  assert.ok(mark && herd.free(0, offer).includes(mark))
  const next = read(herd.go(0, mark, offer))
  assert.ok(next.at(0).route.length)
  assert.ok(h.apart(next.at(0), mark) <= .61)
  assert.ok(h.apart(next.at(1), herd.at(1)) < .01)
  const held = next.hold(0, offer), move = held.to({ x: held.x - .2, z: held.z - .2 }, false)
  const nudged = read(move.text)
  assert.notEqual(move.text, held.before)
  assert.ok(nudged.at(0).route.length)
  assert.ok(Math.cos(nudged.at(0).heading - nudged.heading(0) * Math.PI / 180) > .999999)
  assert.ok(h.apart(nudged.at(1), herd.at(1)) < .01)
})

test('explicit height edits keep their height and show a warning until the tree fits again', () => {
  const ui = studio(tinsel, 'Hidden Sanctuary')
  ui.offer = h.finish(h.treePlaces(ui.settings, ui.land, computer))
  ui.arrange({ detail: 'One tall tree' })
  const height = ui.planting.at(0).height
  assert.equal(ui.warning, undefined)
  ui.grow(0, 6.94)
  assert.equal(ui.planting.at(0).height, 6.94)
  assert.equal(ui.warning, 'Out of sight here')
  ui.grow(0, height)
  assert.equal(ui.warning, undefined)
})

test('a second tree can use the marked height when the shorter default is hidden', () => {
  const ui = studio(tinsel, 'Lunar Falls', phone)
  ui.offer = h.finish(h.treePlaces(ui.settings, ui.land, phone))
  ui.add()
  const first = ui.planting.at(0)
  ui.add()
  assert.equal(ui.planting.count, 2, ui.refused?.why)
  assert.equal(h.apart(ui.planting.at(0), first), 0)
  assert.equal(ui.offer.flaw(ui.planting.at(1)), undefined)
})

// A level bank with two overlapping capture areas at 20 CSS px/m. The
// second piece cannot stand at the first one's home, so they cannot swap.
const mark = x => ({ x, z: 0, y: 1, heading: 0, count: 80, name: String(x) })
const home = mark(0), occupied = mark(2), vacant = mark(3.3)
const bankOffer = { sites: [home, occupied, vacant], flaw: () => undefined }
class LevelBank extends h.Placing {
  constructor(x = 0) {
    const slots = [mark(x), occupied]
    const land = { ground: () => 1, water: 0, wades: 0, clear: () => true, splash: { left: -10, right: -9, front: 0 } }
    super(slots, slots.map((p, slot) => ({ ...p, slot, size: 1 })), land, JSON.stringify(slots))
  }
  stand(wish, slot, others) {
    if (slot === 1 && wish.x === 0 || others.some(other => h.apart(other, wish) < .8)) return
    return { ...wish, slot }
  }
  suited(wish) { return [wish] }
  saved(wish) { return wish }
  headingOf() { return 0 }
  write(slots) { return JSON.stringify(slots) }
}

test('a blocked swap cannot capture an adjacent free slot or strand Shift + Arrow', () => {
  const bank = new LevelBank(), held = bank.hold(0, bankOffer), overlap = mark(2.58)
  assert.equal(held.accepts(occupied, 20), false)
  assert.equal(held.to(occupied, true, 20).site, undefined)
  assert.equal(held.accepts(overlap, 20), true)
  assert.equal(held.to(overlap, true, 20).site, vacant)
  assert.equal(bank.beside(0, 1, 0, bankOffer).site, vacant)
})

test('an inset mobile mark attracts the hand at its visible center and lands at the surveyed site', () => {
  const edge = mark(-7.85), center = mark(-7.1)
  const bank = new LevelBank(), offer = { ...bankOffer, sites: [home, edge] }
  const held = bank.hold(0, offer, home, site => site === edge ? center : site)
  const hand = mark(center.x + 9 / 20) // touch slop consumed by PressDrag
  assert.equal(held.accepts(hand, 20), true)
  const move = held.to(hand, true, 20)
  assert.equal(move.site, edge)
  assert.equal(move.x, edge.x)
})

test('a local grab keeps its footing and can snap back to its visibly empty home', () => {
  const bank = new LevelBank(1.1), held = bank.hold(0, bankOffer, home)
  assert.ok(bank.free(0, bankOffer).includes(home))
  assert.equal(held.to(mark(1.12), true, 18).site, undefined)
  assert.equal(held.to(mark(.25), true, 18).site, home)
  assert.equal(held.to(mark(.25), false, 18).site, undefined)
})

for (const app of [hush, tinsel]) {
  // Hold back the parent update until after pointerup, as when a final
  // queued frame is flushed synchronously on release.
  const grab = () => {
    const map = new app.Map(), placing = new LevelBank(), edits = []
    const before = placing.write(placing.slots)
    Object.assign(map, {
      offer: bankOffer, placing, settings: { [app.field]: before }, size: { w: 308, h: 280 },
      getBoundingClientRect: () => ({ left: 0, top: 0, right: 308, bottom: 280 }),
      requestUpdate() {}, toggleAttribute() {},
    })
    map.addEventListener('tune', ({ detail }) => edits.push(detail[app.field]))
    const pointer = clientX => ({
      pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, clientX, clientY: 88,
      currentTarget: { dataset: { slot: '0' }, setPointerCapture() {} },
    })
    map.grab(pointer(160))
    return { map, edits, before, pointer }
  }
  test(`${app.field} restores a captured mark when the window loses focus`, () => {
    const { map, edits, before, pointer } = grab()
    map.drag.move(pointer(225))
    map.flushDrag()
    assert.notEqual(edits.at(-1), before)
    map.drag.abort()
    map.release(pointer(225))
    assert.equal(edits.at(-1), before)
    assert.equal(map.drag.active, false)
    assert.equal(map.snapped, undefined)
  })
  test(`${app.field} uses the release point even when the browser skipped the move`, () => {
    const { map, edits, before, pointer } = grab()
    map.release(pointer(225))
    assert.ok(edits.length)
    assert.notEqual(edits.at(-1), before)
    assert.equal(map.drag.active, false)
  })
  test(`${app.field} rolls back a rejected last frame before the parent reflects it`, () => {
    const { map, edits, before, pointer } = grab()
    map.drag.move(pointer(65))
    map.release(pointer(65))
    assert.notEqual(edits[0], before)
    assert.equal(edits.at(-1), before)
    assert.equal(map.drag.active, false)
  })
  test(`${app.field} centers the captured piece and cancels a release outside the map`, () => {
    const { map, edits, before, pointer } = grab()
    map.drag.move(pointer(225))
    map.flushDrag()
    assert.equal(map.snapped, vacant)
    assert.equal(Math.abs(map.pulled.across), 0)
    assert.notEqual(edits.at(-1), before)
    map.release(pointer(340))
    assert.equal(edits.at(-1), before)
    assert.equal(map.snapped, undefined)
  })
}

// Reconstruct from the setting after *each* gesture, including a new grab.
const target = { dataset: { slot: '0' }, setPointerCapture() {} }
const key = (map, key, shiftKey = false) => map.keys({ key, shiftKey, currentTarget: target, preventDefault() {}, stopPropagation() {} })
function mapOf(app, name, start, patch) {
  const { settings, land } = scene(name, patch), map = new app.Map()
  const offer = h.finish(app.places(settings, land, computer))
  Object.assign(map, { land, offer, size: { w: 440, h: 340 }, requestUpdate() {}, toggleAttribute() {} })
  const show = text => {
    assert.ok(text)
    const old = map.settings
    map.settings = { ...settings, [app.field]: text }
    map.willUpdate(new Map([['settings', old]]))
  }
  map.addEventListener('tune', ({ detail }) => show(detail[app.field]))
  show(start(offer, new app.Set(settings, land)))
  return map
}

for (const [app, x, z] of [[hush, 6.25, -.6], [tinsel, 6.85, -1.2]]) {
  test(`${app.field} nudges stay local even when old scenes have no nearby marks`, () => {
    const wish = app === hush ? { role: 'male', stance: 'Standing', heading: 0 } : { height: 3.2, turn: 0 }
    const map = mapOf(app, 'Paper Canyon', (offer, set) => {
      const site = offer.sites.find(p => h.apart(p, { x, z }) < .01)
      assert.ok(site)
      return set.add({ ...wish, x, z }, offer, site).text
    })
    const before = map.settings, offer = map.offer
    for (const sites of [offer.sites, []]) {
      map.settings = before
      map.offer = { ...offer, sites }
      map.willUpdate(new Map([['settings', undefined], ['offer', offer]]))
      const start = map.placing.at(0)
      for (let i = 0; i < 24; i++) {
        key(map, 'ArrowRight')
        const distance = h.apart(start, map.placing.at(0))
        assert.ok(distance > .05 && distance <= 1.200001, distance)
      }
    }
    assert.equal(map.inside.capture, true)
    map.getBoundingClientRect = () => ({ top: 20, left: 20, bottom: 320, right: 420 })
    for (const [clientX, clientY, inside] of [[110, 90, true], [19, 50, false], [100, 19, false], [420, 70, false], [80, 320, false]]) {
      let reachedHandle = true
      map.inside({ clientX, clientY, buttons: 1, stopPropagation() { reachedHandle = false } })
      assert.equal(reachedHandle, inside)
    }
  })
}

for (const [app, group] of [[hush, 'With a fawn'], [tinsel, 'Big and small']]) {
  test(`a mouse keeps its grip on ${app.field} when a pen, touch or key selects another mark`, () => {
    const map = mapOf(app, 'Golden Hour', offer => offer.groups.find(g => g.id === group).text)
    const captures = []
    const pointer = (slot, pointerType, clientX) => ({
      pointerId: slot + 1, isPrimary: true, pointerType, button: 0, clientX, clientY: 100,
      currentTarget: { dataset: { slot: String(slot) }, setPointerCapture(id) { captures.push(id) } },
    })
    for (const moved of [false, true]) {
      for (const input of ['pen', 'touch', 'keyboard']) {
        const other = map.placing.at(1)
        const mouse = pointer(0, 'mouse', 100), next = pointer(1, input, 250)
        map.grab(mouse)
        if (moved) map.drag.move({ ...mouse, clientX: 118 })
        if (input === 'keyboard') map.keys({ ...next, key: 'ArrowRight', preventDefault() {}, stopPropagation() {} })
        else map.grab(next)
        assert.equal(map.ring.slot, 0, input)
        map.drag.move({ ...mouse, clientX: 128 })
        map.drag.end(mouse)
        assert.equal(h.apart(other, map.placing.at(1)), 0, input)
        assert.deepEqual(captures.splice(0), [1])
      }
    }
    const pen = pointer(1, 'pen', 250)
    map.grab(pen)
    assert.deepEqual(captures, [2], 'a new press works after release')
    assert.equal(map.ring.slot, 1)
    map.drag.end(pen)
  })

  test(`a ${app.field} drag keeps Delete and Backspace on the held mark`, () => {
    for (const key of ['Delete', 'Backspace']) {
      for (const moved of [false, true]) {
        const map = mapOf(app, 'Golden Hour', offer => offer.groups.find(g => g.id === group).text)
        const first = {
          pointerId: 1, isPrimary: true, pointerType: 'mouse', button: 0, clientX: 100, clientY: 100,
          currentTarget: { dataset: { slot: '0' }, setPointerCapture() {} },
        }
        const second = { key, currentTarget: { dataset: { slot: '1' } }, preventDefault() {}, stopPropagation() {} }
        map.grab(first)
        if (moved) map.drag.move({ ...first, clientX: 118 })
        const settings = map.settings[app.field]
        map.keys(second)
        assert.equal(map.settings[app.field], settings, key)
        assert.equal(map.drag.active, true)
        map.drag.end(first)
        const released = map.settings[app.field]
        map.keys(second)
        assert.notEqual(map.settings[app.field], released, key)

        const held = mapOf(app, 'Golden Hour', offer => offer.groups.find(g => g.id === group).text)
        held.grab(first)
        if (moved) held.drag.move({ ...first, clientX: 118 })
        const before = held.settings[app.field]
        held.keys({ ...second, currentTarget: first.currentTarget })
        assert.notEqual(held.settings[app.field], before, key)
        assert.equal(held.drag.active, false)
        const after = held.settings[app.field]
        held.drag.move({ ...first, clientX: 139 })
        held.drag.end(first)
        assert.equal(held.settings[app.field], after, key)
      }
    }
  })

  test(`a touch starting during a ${app.field} drag cannot click a button after the mouse comes up`, () => {
    const map = mapOf(app, 'Golden Hour', offer => offer.groups.find(g => g.id === group).text)
    const mouse = {
      pointerId: 1, isPrimary: true, pointerType: 'mouse', button: 0, clientX: 100, clientY: 100,
      currentTarget: { dataset: { slot: '0' }, setPointerCapture() {} },
    }
    const blocked = type => {
      const event = Object.assign(new Event(type, { cancelable: true }), { pointerId: 2, pointerType: 'touch', isPrimary: true })
      let stopped = false
      event.stopPropagation = () => { stopped = true }
      map.dispatchEvent(event)
      if (type === 'pointerdown') assert.equal(event.defaultPrevented, stopped, 'a blocked press must not move keyboard focus')
      return stopped
    }
    map.grab(mouse)
    assert.equal(blocked('pointerdown'), true)
    map.drag.move({ ...mouse, clientX: 128 })
    map.drag.end(mouse)
    assert.equal(blocked('click'), true)
    assert.equal(blocked('pointerdown'), false, 'the next touch can reuse the pointer ID')
    assert.equal(blocked('click'), false)
  })
}

for (const [app, name, id, dx] of [[tinsel, 'Hailstone', 'One tall tree', -1], [hush, 'Lunar Falls', 'On the edge', 1]]) {
  test(`successive drags stay within the same mark in ${name}`, () => {
    const map = mapOf(app, name, offer => offer.groups.find(g => g.id === id).text)
    const start = map.placing.at(0)
    for (let i = 0; i < 10; i++) {
      const at = map.placing.at(0)
      const pointer = offset => ({
        pointerId: 1, pointerType: 'mouse', currentTarget: target, isPrimary: true, button: 0,
        clientX: (at.x - h.poolArea.x) * map.unit + offset * dx,
        clientY: (at.z - h.poolArea.z) * map.unit - offset,
      })
      const hand = pointer(.2 * map.unit + 5 / Math.SQRT2)
      map.grab(pointer(0))
      map.drag.move(hand)
      map.drag.end(hand)
      const distance = h.apart(start, map.placing.at(0))
      assert.ok(distance > .05 && distance <= 1.200001, distance)
    }
  })
}

test('nudging a tree towards the pool preserves the six centimetres over high water', () => {
  const map = mapOf(tinsel, 'Hidden Sanctuary', offer => offer.groups.find(g => g.id === 'One tall tree').text,
    { floodEnabled: true, floodBase: .3, floodPulse: 0 })
  for (let i = 0; i < 8; i++) {
    key(map, 'ArrowLeft')
    assert.ok(map.placing.at(0).y >= map.placing.water + .06)
  }
})

for (const [app, name, screen, look] of [
  [hush, 'Shift Change', phone, 'Buck in the mist'],
  [tinsel, 'The Wheel Strikes Twelve', computer, 'Town square'],
]) {
  test(`${look} brings an arrangement whenever ${name} has a usable mark`, () => {
    const ui = studio(app, name, screen)
    ui.dressed({ detail: look })
    ui.settings = ui.live = h.applyPatch(ui.settings, app.looks[look])
    ui.offer = h.finish(app.places(ui.settings, ui.land, screen))
    assert.ok(ui.offer.sites.length)
    ui.updated(new Map())
    assert.ok(ui.settings[app.field], ui.refused?.why)
  })
}

test('a look can use its first choice early, but must wait for a fallback and respect Undo', () => {
  const ui = studio(hush, 'Magnetic Coast'), before = ui.settings, look = 'Velvet summer'
  ui.dressed({ detail: look })
  ui.settings = ui.live = h.applyPatch(before, hush.looks[look])
  const steps = h.deerPlaces(ui.settings, ui.land, computer)
  for (const offer of steps) {
    if (!offer) continue
    ui.offer = offer
    ui.updated(new Map())
    if (ui.settings.deer) break
  }
  assert.equal(ui.offer.done, false)
  assert.equal(ui.settings.deer, ui.offer.groups.find(g => g.id === 'Alone').text)
  assert.equal(h.groupFor(ui.offer, ['Family', 'Alone'], computer), undefined)
  assert.equal(h.groupFor({ ...ui.offer, done: true }, ['Family', 'Alone'], computer).id, 'Alone')

  ui.settings = ui.live = before
  ui.dressed({ detail: look })
  ui.updated(new Map())
  assert.equal(ui.coming, undefined)
  assert.equal(ui.settings.deer, '')
})

test('narrow portrait banks can still show a whole buck before asking to turn the phone', () => {
  for (const name of ['Kaieteur Falls', 'Seven Names Under Water', 'Boiling Mud Flats', 'Thundersnow', 'Everest · The White Stair', 'Broken Orbit Club', 'The Last Bend']) {
    const { settings, land } = scene(name), offer = h.finish(h.deerPlaces(settings, land, phone))
    assert.equal(offer.aside, false, name)
    const deer = offer.groups.find(g => g.id === 'Alone')?.text
    assert.ok(deer, name)
    const buck = new h.Herding({ ...settings, deer }, land).at(0), shot = h.openingShot(settings, land, phone)
    assert.ok(h.fitsFrame(shot, buck), name)
    assert.ok(h.seenIn(shot, buck, h.landOf(settings, land)) >= .8, name)
    assert.equal(offer.flaw(buck), undefined, name)
  }
})

test('a resting doe needs room at the bottom of the frame for her folded legs', () => {
  const { settings, land } = scene('Liquid Mandala'), shot = h.openingShot(settings, land, computer)
  const old = new h.Herding({ ...settings, deer: '1lllN0omVmh1LoHmjzz' }, land)
  assert.equal(h.fitsFrame(shot, old.at(1)), false)
  const offer = h.finish(h.deerPlaces(settings, land, computer)), deer = offer.groups.find(g => g.id === 'Resting').text
  const now = new h.Herding({ ...settings, deer }, land)
  assert.equal(now.at(1).stance, 'Lying down')
  assert.ok(h.fitsFrame(shot, now.at(1)))
})

test('a downhill hoof stays in the picture when adding a grazing doe', () => {
  const ui = studio(hush, 'Weathering Yard'), shot = h.openingShot(ui.settings, ui.land, computer)
  const old = new h.Herding({ ...ui.settings, deer: '1axi0MgaxaYNpcNk-uJmBa2sJYdaqOppfeKtJY5mGLJ' }, ui.land)
  assert.equal(h.fitsFrame(shot, old.at(6)), false)
  ui.offer = h.finish(h.deerPlaces(ui.settings, ui.land, computer))
  for (let i = 0; i < 9; i++) {
    ui.add()
    assert.equal(ui.herding.count, i + 1)
    assert.ok(h.fitsFrame(shot, ui.herding.at(i)))
  }
  assert.equal(ui.herding.at(6).stance, 'Grazing')
})

test('a site that crowds a tree in TINSEL also crowds it in HUSH', () => {
  const { settings, land } = scene('Paper Canyon', { deer: '1oLgcHg', xmasTrees: '1n5jwoA', xmasWidth: 1.5 })
  const buck = new h.Herding(settings, land).at(0), tree = new h.Planting(settings, land).at(0)
  assert.ok(h.apart(buck, tree) > .8 * tree.radius + .5 * h.tallOf(buck))
  assert.ok(h.apart(buck, tree) < .7 * tree.radius + .8 * buck.size)
  assert.equal(h.treeSpace(settings, land)(tree), 'Too close together')
  assert.equal(h.deerSpace(settings, land)(buck), 'Too close together')
})

test('a local drag respects the space reserved by the other app', () => {
  for (const [app, deer, xmasTrees] of [[hush, '1lFmktg', '1n5jwoA'], [tinsel, '1aTZ6OA', '1Y5bySA']]) {
    const { settings, land } = scene('Paper Canyon', { deer, xmasTrees, xmasWidth: 1.5 })
    const offer = h.finish(app.places(settings, land, computer))
    const buck = new h.Herding(settings, land).at(0), tree = new h.Planting(settings, land).at(0)
    const other = app === hush ? tree : buck
    const held = new app.Set(settings, land).hold(0, offer)
    const moved = held.to(other, false)
    const after = new app.Set({ ...settings, [app.field]: moved.text }, land).at(0)
    assert.ok(h.apart(after, other) <= h.apart(buck, tree))
    assert.equal(offer.flaw(after, 'space'), undefined)
    assert.ok(h.apart(after, other) >= .8 * buck.size + .7 * tree.radius)
    assert.ok(h.apart(after, other) >= .8 * tree.radius + .5 * h.tallOf(buck))
  }
})

test('both apps reserve the full walking loop, and HUSH tries a nearby path when one crosses a tree', () => {
  const { settings, land } = scene('Lunar Falls', { deer: '1VJg8uE', xmasTrees: '1YbeIuA', xmasWidth: 1.5 })
  const buck = new h.Herding(settings, land).at(0), tree = new h.Planting(settings, land).at(0)
  const gap = Math.max(.8 * tree.radius + .5 * h.tallOf(buck), .8 * buck.size + .7 * tree.radius)
  assert.ok(h.apart(tree, buck) > gap)
  let nearest = Infinity
  for (const way of buck.route) for (let at = 0; at < way.length; at += .05) nearest = Math.min(nearest, h.apart(tree, way.at(at)))
  assert.ok(nearest < gap)
  const offer = h.finish(h.deerPlaces(settings, land, computer))
  assert.equal(offer.flaw(buck, 'space'), 'Too close together')
  assert.equal(h.finish(h.treePlaces(settings, land, computer)).flaw(tree, 'space'), 'Too close together')
  const start = new h.Herding({ ...settings, deer: '1VJg8WA' }, land)
  const deer = start.change(0, { stance: 'Walking' }, offer)
  assert.ok(deer)
  const moved = new h.Herding({ ...settings, deer }, land).at(0)
  assert.ok(moved.route.length && h.apart(moved, buck) <= 1.2)
  for (const way of moved.route) for (let at = 0; at < way.length; at += .05) assert.ok(h.apart(tree, way.at(at)) >= gap)
})

test('changing a pose or tree height while the survey runs still respects the other app', () => {
  const animals = studio(hush, 'Lunar Falls')
  animals.settings = animals.live = h.applyPatch(animals.settings, { deer: '1VJg8WA', xmasTrees: '1YbeIuA', xmasWidth: 1.5 })
  assert.equal(animals.offer, undefined)
  animals.become({ stance: 'Walking' })
  const buck = animals.herding.at(0)
  assert.ok(buck.route.length)
  assert.equal(h.finish(h.deerPlaces(animals.settings, animals.land, computer)).flaw(buck, 'space'), undefined)

  const forest = studio(tinsel, 'Paper Canyon')
  forest.settings = forest.live = h.applyPatch(forest.settings, { deer: '1aTZ6OA', xmasTrees: '1Y5bySA', xmasWidth: 1.5 })
  assert.equal(forest.offer, undefined)
  forest.grow(0, 9)
  assert.equal(forest.settings.xmasTrees, '1Y5bySA')
  assert.equal(forest.refused?.why, 'There is no room for it to grow.')
  forest.grow(0, 1.2)
  assert.equal(forest.planting.at(0).height, 1.2)
})

// Drive the real Lit event handlers with synchronous settings reflection,
// including releases with no intervening pointermove. Browser checks cover
// native capture, hit testing, masks and inert page controls separately.
function surface(width, pointerType, delayed = false) {
  const el = new h.PlacementMap()
  const area = { x: 0, z: 0, across: width }, terrain = {}, owner = {}
  const patch = { orbX: 35, orbZ: 55 }
  const edits = []
  const set = value => {
    Object.assign(patch, value)
    el.board = {
      owner, terrain, area, selected: 0, select() {}, start: { ...patch },
      pieces: [{ id:0, x:patch.orbX, z:patch.orbZ }], sites: [{ x:35, z:55 },{ x:125, z:55 }],
      snap: 12, glide: 14, resolve: q => q.z < 100 ? { ...q, value: { orbX:q.x, orbZ:q.z } } : undefined,
    }
    el.updated(new Map([['board', undefined]]))
  }
  const target = {
    setPointerCapture() {}, focus() {},
    getBoundingClientRect: () => ({ width, height:width, left:0, top:0, right:width, bottom:width }),
  }
  Object.assign(el, {renderRoot:{querySelector:()=>target},requestUpdate(){}})
  set({})
  el.addEventListener('tune', e => {
    edits.push(e.detail)
    if (delayed) el.updated(new Map([['ghost', undefined]]))
    set(e.detail)
  })
  const pointer = (x,z,id=1) => ({
    pointerId:id, pointerType, button:0, isPrimary:true, target:{closest:()=>target},currentTarget:target,
    clientX:x, clientY:z, preventDefault(){},
  })
  el.grab(pointer(35,55))
  return {el,patch,pointer,edits}
}
for (const [width, pointerType] of [[216,'touch'],[320,'pen'],[440,'mouse']]) {
  test(`${pointerType} can cross refused ground and cancel even if the ghost redraws before settings arrive`, () => {
    const { el, patch, pointer } = surface(width, pointerType, true)
    el.motion(pointer(80, 144))
    assert.ok(el.ghost)
    el.motion(pointer(80, 55))
    assert.equal(el.drag.active, true)
    el.motion(pointer(125, 55))
    assert.equal(patch.orbX, 125)
    assert.ok(el.hasAttribute('data-snap'))
    el.drag.abort()
    assert.deepEqual(patch, { orbX: 35, orbZ: 55 })
  })
  test(`${pointerType} lands on the last sample even with no pointermove`, () => {
    const { el,patch,pointer }=surface(width,pointerType)
    el.release(pointer(123,55))
    assert.deepEqual(patch, {orbX:125,orbZ:55})
    assert.equal(el.drag.active,false)
    assert.equal(el.hasAttribute('data-snap'),false)
  })
  test(`${pointerType} crosses a valid slot, brushes a wall and recovers without regrabbing`, () => {
    const { el,patch,pointer }=surface(width,pointerType)
    el.motion(pointer(125,55))
    assert.ok(el.hasAttribute('data-snap'))
    el.motion(pointer(120,99))
    el.motion(pointer(124,106))
    assert.ok(el.hasAttribute('data-slide'))
    assert.ok(patch.orbZ<100)
    el.motion(pointer(160,144))
    assert.ok(el.ghost)
    el.motion(pointer(150,55))
    assert.equal(el.ghost,undefined)
    el.release(pointer(150,55))
    assert.deepEqual(patch,{orbX:150,orbZ:55})
  })
  for (const why of ['outside','blur','cancel','second pointer','new context']) {
    test(`${pointerType} handles ${why} during a live edit`, () => {
      const {el,patch,pointer,edits}=surface(width,pointerType)
      el.motion(pointer(69,55))
      assert.equal(patch.orbX,69)
      if (why==='outside') el.release(pointer(width+1,55))
      if (why==='blur') el.cancelGesture()
      if (why==='cancel') el.drag.cancel(pointer(69,55))
      if (why==='second pointer') {
        el.motion(pointer(width+10,55,2))
        el.release(pointer(width+10,55,2))
        assert.equal(el.drag.active,true)
        assert.equal(edits.length,1)
        el.release(pointer(69,55))
      }
      if (why==='new context') {
        el.board={...el.board, context:'different tool'}
        el.updated(new Map([['board', undefined]]))
      }
      assert.equal(el.drag.active,false)
      el.motion(pointer(125,55))
      assert.equal(patch.orbX,why==='second pointer'||why==='new context'?69:35)
      assert.equal(el.ghost,undefined)
    })
  }
}

// Sweep every painted seat on real terrain. The same session crosses the
// entire row in both directions so any sticky predecessor is observable.
for (const name of ['Lunar Falls', 'Golden Hour']) {
  for (const variant of ['pool', 'bend', 'six caps', 'full grove']) {
    test(`${name} · ${variant} · every visible seat can take the hand on small and large maps`, t => {
      const bend = variant === 'bend', grove = variant.endsWith('caps') || variant === 'full grove'
      const { settings, land } = scene(name, {
        fungi: variant === 'full grove' ? 16 : 6, mushroomPatches: '',
        orbCount: 4, orbLead: 1, orbRadius: .35, orbWidth: 2.2, orbHeight: 1, orbX: 0, orbZ: 4, orbY: 3,
        orbAnchor: bend ? 2 : 0, ...(bend ? { riverEnabled: true, riverLength: 20, orbRide: 0, orbAlong: 14, orbClear: 3, orbCount: 1, orbDrift: 0, orbPulse: 0, orbRadius: .25 } : {}),
      })
      const sim = { time: 1, riverTravel: 0, terrain: land, spheres: { responses: [] } }
      const board = grove ? h.patchBoard(settings, land, 0, () => {}).board : h.sphereBoard(settings, sim, 'Follow')
      const area = board.area ?? h.poolArea
      const counts = []
      for (const width of [216, 320, 440]) {
        const el = new h.PlacementMap(), unit = width / area.across
        Object.assign(el, { width, ratio: 1, board, requestUpdate() {} })
        el.render()
        const { slots } = el
        counts.push(slots.length)
        assert.ok(slots.length >= 2, 'enough visible suggestions for a transfer')
        const session = new h.Session({ ...board, sites: slots }, unit, board.start)
        for (const [i, site] of slots.entries()) {
          assert.ok(site.x >= area.x && site.x <= area.x + area.across)
          assert.ok(site.z >= area.z && site.z <= area.z + area.across)
          for (const prior of slots.slice(0, i)) {
            assert.ok(Math.hypot(site.x-prior.x, site.z-prior.z) * unit >= board.snap * 1.6)
          }
        }
        for (const site of [...slots, ...slots.toReversed()]) {
          const fit = board.resolve(site)
          assert.ok(fit)
          const hit = session.move(site)
          assert.equal(hit.snapped, true)
          assert.deepEqual(hit.result.value, fit.value)
        }
      }
      t.diagnostic(`Visible seats at 216, 320 and 440 px = ${counts.join(', ')}`)
    })
  }
}
