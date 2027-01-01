import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { deer } from './packages/waterfall-core/src/sim/deer'
      export * from './packages/waterfall-core/src/sim/placed-deer'
      export { validateSettings } from './packages/waterfall-core/src/sim/config'
      export { groundUnder, landOf } from './packages/waterfall-core/src/gpu/deer-sites'
      export { walk } from './packages/waterfall-core/src/gpu/deer-gait'
      export { deerMotion } from './packages/waterfall-core/src/gpu/deer-motion'
      export { poseFloats, solvePose } from './packages/waterfall-core/src/gpu/deer-pose'
      export { rigOf } from './packages/waterfall-core/src/gpu/deer-rig'
      export { drawLand, poolArea } from './packages/waterfall-core/src/ui/deer-land'
      export { DeerMap } from './packages/waterfall-core/src/ui/deer-map'
      export { Herding, herdingOf } from './packages/waterfall-core/src/ui/herding'
      export { deerPlaces, firstPlaces } from './packages/waterfall-core/src/ui/deer-places'
      export { clearIn, contrastOf, coverOf, frameOf, heightIn, lightOf, openingShot, screens, seenIn } from './packages/waterfall-core/src/ui/herd-view'
      export { antlers, coat, hushIdle, hushHerds, hushKeys, hushLooks, watching } from './packages/waterfall-core/src/ui/hush-settings'
      export { apart, finish, groupFor } from './packages/waterfall-core/src/ui/sites'
      export { otherLocations } from './packages/waterfall-core/src/ui/setting-locations'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  // What the map asks a page for when it loads and when a hand lets go.
  banner: { js: `
    const customElements = { define() {} }, ResizeObserver = class {}, HTMLInputElement = class {}
    const matchMedia = () => ({ matches: false })
    const pendingMapFrames = new Map()
    let frameNumber = 0
    const requestAnimationFrame = fn => { pendingMapFrames.set(++frameNumber, fn); return frameNumber }
    const cancelAnimationFrame = id => pendingMapFrames.delete(id)
    export function paintMapFrame() {
      const work = [...pendingMapFrames.values()]
      pendingMapFrames.clear()
      for (const fn of work) fn()
    }
  ` },
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const h = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const scene = (name) => {
  const s = m.preset(m.presets.findIndex((p) => p.name === name))
  return { s, terrain: m.landscapes.read(s).terrain }
}
const { s: base, terrain } = scene('Golden Hour')
const herding = (deer) => new h.Herding({ ...base, deer }, terrain)
const buck = { role: 'male', stance: 'Standing' }
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

test('HUSH holds every deer setting once', () => {
  const all = ['deer', ...Object.keys(h.deer.controls), ...Object.keys(h.deerChoices)].sort()
  assert.deepEqual([...h.hushKeys].sort(), all)
  assert.deepEqual(Object.keys(h.otherLocations).filter((key) => h.otherLocations[key].includes('Apps › HUSH')).sort(), all)
})

/** What a look brings to a scene without deer. */
function dressed(at, name, screen = h.screens.computer) {
  const { s, terrain } = scene(at), there = h.validateSettings({ ...s, ...h.hushLooks[name] }), offer = h.finish(h.deerPlaces(there, terrain, screen))
  return { terrain, offer, there: { ...there, deer: h.groupFor(offer, h.hushHerds[name], screen)?.text ?? '' } }
}

test('every look sets every deer setting but where they stand, and brings deer to very different scenes', () => {
  for (const at of ['Golden Hour', 'Hidden Sanctuary', 'Milkweed at Noon']) for (const [name, look] of Object.entries(h.hushLooks)) {
    assert.deepEqual([...Object.keys(look), 'deer'].sort(), [...h.hushKeys].sort(), name)
    const { there, terrain } = dressed(at, name), { herd, slots } = new h.Herding(there, terrain)
    assert.ok(herd.length, `${name}: no deer in ${at}`)
    assert.equal(herd.length, slots.filter(Boolean).length, `${name}: every deer finds a place in ${at}`)
    for (const deer of herd) assert.equal(deer.stance, slots[deer.slot].stance, `${name}: ${deer.animal.role} in ${at}`)
  }
})

/** The herd of a look on a screen, and what the opening picture shows of its first deer. */
function shown(at, name, screen) {
  const { there, terrain, offer } = dressed(at, name, screen), { herd } = new h.Herding(there, terrain), land = h.landOf(there, terrain), shot = h.openingShot(there, terrain, screen), first = herd.find(({ slot }) => !slot)
  return !first ? {} : { aside: offer.aside, there, herd, land, shot, first, high: h.heightIn(shot, first), share: h.seenIn(shot, first, land), clear: h.clearIn(shot, first, h.finish(h.coverOf(there, terrain, land))) }
}

test('the first deer of every look is large and in plain sight on a computer', () => {
  const { computer } = h.screens
  let large = 0, all = 0
  for (const at of ['Hidden Sanctuary', 'Golden Hour', 'The Drowned Arcade', 'First Snow', 'Jade Monsoon', 'Caldera', 'Paper Canyon']) for (const name of Object.keys(h.hushLooks)) {
    const { herd, shot, first, high, share, clear } = shown(at, name, computer), said = `${name} in ${at}`
    assert.ok(share > .8 && clear > .5, `${said}: ${share.toFixed(2)} of it shows, ${clear.toFixed(2)} clear of plants`)
    assert.equal(first.stance, 'Standing')
    all++
    // A doe that leads a family is a head shorter than a buck, and has room for the others.
    large += +(high >= (first.animal.role === 'male' ? 1 / 8 : 1 / 10))
    const { left, right, top, bottom } = h.frameOf(shot, first)
    for (const other of herd) if (other !== first) {
      const box = h.frameOf(shot, other), over = Math.min(right, box.right) - Math.max(left, box.left)
      assert.ok(over < .3 * Math.min(right - left, box.right - box.left) || box.bottom >= top || box.top <= bottom, `${said}: the ${other.animal.role} runs into the outline of the first deer`)
    }
  }
  assert.equal(large, all, `${large} of ${all} are large enough`)
})

test('on an upright phone the first deer shows its head and shoulders wherever the picture has a place', () => {
  let large = 0, all = 0
  const without = []
  for (const at of ['Hidden Sanctuary', 'Golden Hour', 'The Drowned Arcade', 'First Snow', 'Red Maple Pass', 'The Sunken Forum', 'Paper Canyon', 'Lunar Falls']) for (const name of ['Buck in the mist', 'Red stag', 'Doe at dawn']) {
    const { aside, first, shot, high, share } = shown(at, name, h.screens.phone)
    if (aside) {
      // It stands beside the picture then, never half in it.
      const { left, right } = h.frameOf(shot, first)
      assert.ok(left > 1 || right < -1, `${name} in ${at} is cut off at the edge`)
      without.push(`${name} in ${at}`)
      continue
    }
    assert.ok(share > .8, `${name} in ${at}: only ${share.toFixed(2)} of it shows`)
    assert.ok(Math.sin(first.heading - Math.atan2(shot.camera.position.x - first.x, shot.camera.position.z - first.z)) ** 2 > .4, `${name} in ${at}: it does not stand across the picture`)
    all++
    large += +(high >= 1 / 8.5)
  }
  assert.ok(large > .8 * all, `${large} of ${all} are about an eighth of the height`)
  assert.ok(all >= 9, `an upright picture has no place for ${without.join(', ')}`)
})

test('a place against the water beats a larger deer against rock, and nobody stands before the middle of the falls', () => {
  for (const at of ['Jade Monsoon', 'Hidden Sanctuary', 'First Snow', 'Golden Hour']) {
    const { there, land, shot, first } = shown(at, 'Velvet summer', h.screens.computer), tone = h.contrastOf(shot, first, there, land, h.lightOf(there, land))
    assert.ok(tone > .65, `${at}: the buck stands out by ${tone.toFixed(2)}`)
    const { left, right, front } = land.splash, box = h.frameOf(shot, first), foot = { ...first, x: (left + right) / 2, z: front, y: 0 }, middle = h.frameOf(shot, foot)
    assert.ok(box.right < (middle.left + middle.right) / 2 || box.left > (middle.left + middle.right) / 2, `${at}: the buck stands before the falls`)
  }
})

test('deer are added on one free place after the other, and nobody else moves', () => {
  const { terrain, offer } = dressed('Paper Canyon', 'Velvet summer'), { s } = scene('Paper Canyon'), at = (deer) => new h.Herding({ ...s, ...h.hushLooks['Velvet summer'], deer }, terrain)
  let text = ''
  for (let i = 0; i < 6; i++) {
    const before = h.readDeer(text).filter(Boolean), added = at(text).add({ ...buck, x: 0, z: 0, heading: 0 }, offer)
    assert.equal(added.slot, i)
    text = added.text
    const herd = at(text).herd
    assert.equal(herd.length, i + 1, `deer ${i + 1} has a place`)
    assert.ok(offer.sites.some((site) => h.apart(site, herd[i]) < .7), `deer ${i + 1} stands on a good place`)
    assert.deepEqual(h.readDeer(text).slice(0, i), before, 'the others stay')
  }
  // The place of one that left goes to the next, and the others stay.
  const without = at(at(text).remove(4)), again = without.add({ ...buck, x: 0, z: 0, heading: 0 }, offer)
  assert.equal(without.at(4), undefined)
  assert.equal(again.slot, 4)
  assert.equal(without.chosen(4), 0, 'the first one takes over the ring')
  assert.equal(at('').chosen(3), -1)
  assert.equal(at('').add({ ...buck, x: 0, z: 0, heading: 0 }, { ...offer, sites: [] }), undefined, 'without places nobody comes')
})

test('a hand moves a deer a little, or on to another good place, and two trade theirs', () => {
  const { there, terrain, offer } = dressed('Paper Canyon', 'Velvet summer'), at = (deer) => new h.Herding({ ...there, deer }, terrain), wish = { ...buck, x: 0, z: 0, heading: 0 }
  const one = at('').add(wish, offer).text, two = at(one).add(wish, offer).text, start = at(two), [a, b] = start.herd, held = start.hold(0, offer)
  assert.equal(held.before, two)
  assert.equal(held.to(a).text, two, 'back where it was, nothing has changed')
  for (const [x, z] of [[.3, 0], [0, .3], [-.3, 0], [0, -.3], [2, 2], [-40, 3], [900, 900]]) {
    const move = held.to({ x: a.x + x, z: a.z + z }), now = at(move.text).at(0), place = Math.min(...offer.sites.map((site) => h.apart(site, now)))
    assert.ok(h.apart(now, move) < .05, 'it stands where the move says')
    assert.ok(place < 1.3, `${x}, ${z}: ${place.toFixed(2)} m from the nearest good place`)
    if (h.apart(move, { x: a.x + x, z: a.z + z }) > .6) assert.ok(move.why, `${x}, ${z}: it stays behind and says why`)
  }
  const traded = at(held.to(b).text)
  assert.ok(h.apart(traded.at(0), b) < .7 && h.apart(traded.at(1), a) < .7, 'both trade places')
  const free = offer.sites.find((site) => start.herd.every((deer) => h.apart(deer, site) > 1)), gone = at(held.to(free).text)
  assert.ok(h.apart(gone.at(0), free) < .7 && h.apart(gone.at(1), b) < .01, 'a free place takes it, and the other one stays')
  // Every step counts from the start, so a full turn comes back to where it was.
  let turned
  for (let angle = 0; angle <= 360; angle += 15) turned = held.face(held.heading + angle) ?? turned
  assert.equal(turned, held.face(held.heading))
  assert.ok(h.apart(at(turned).at(0), a) < .15)
})

test('an old deer in a place of its own stays there until somebody moves it', () => {
  const { there, terrain, offer } = dressed('Golden Hour', 'Velvet summer'), at = (deer) => new h.Herding({ ...there, deer }, terrain), old = h.writeDeer([{ ...buck, x: 4.4, z: 3.2, heading: 270 }]), { herd: [deer] } = at(old)
  const added = at(old).add({ ...buck, x: 0, z: 0, heading: 0 }, offer)
  if (added) assert.deepEqual(h.readDeer(added.text)[0], h.readDeer(old)[0])
  const move = at(old).hold(0, offer).to({ x: deer.x + .2, z: deer.z })
  assert.ok(h.apart(at(move.text).at(0), deer) < 1.3, 'a small pull is a small step')
})

let bank
const golden = () => bank ??= dressed('Golden Hour', 'Velvet summer')
/** The map without a page, on the bank of Golden Hour. Every change it asks for is made, as the app does. */
function mapWith(deer) {
  const { there, terrain, offer } = golden(), map = new h.DeerMap(), sent = []
  const show = (deer) => {
    map.settings = { ...there, deer }
    map.willUpdate(new Map([['settings', undefined]]))
  }
  const pointer = (clientX, clientY = 150) => ({ currentTarget: { dataset: { slot: '0' }, setPointerCapture() {} }, isPrimary: true, button: 0, pointerId: 1, pointerType: 'mouse', clientX, clientY })
  Object.assign(map, { land: terrain, offer, size: { w: 440, h: 300 }, requestUpdate() {}, toggleAttribute() {} })
  map.addEventListener('tune', ({ detail }) => { sent.push(detail.deer); show(detail.deer) })
  show(deer)
  const queue = (x, y) => map.drag.move(pointer(x, y))
  return { map, sent, show, offer, queue, end: () => map.drag.end(pointer(0)), first: () => map.placing.at(0), take: (x, y) => map.grab(pointer(x, y)),
    second: () => map.grab({ ...pointer(100), currentTarget: { dataset: { slot: '1' }, setPointerCapture() {} }, isPrimary: false, pointerId: 2 }), pull: (x, y) => { queue(x, y); h.paintMapFrame() } }
}

test('a deer that stands beside the map walks on from its own place', () => {
  const { x, across } = h.poolArea, there = { ...buck, x: 7.8, z: 2.4, heading: 0 }, near = (a, b) => assert.ok(h.apart(a, b) < .05, `${a.x}, ${a.z} is not ${b.x}, ${b.z}`)
  assert.ok(there.x > x + across)
  const { map, first, take, pull } = mapWith(h.writeDeer([there])), step = .2 * map.unit
  near(first(), there)
  // The first five pixels only tell a drag from a press.
  take(430, 150)
  pull(430, 150 - 5 - step)
  near(first(), { x: 7.8, z: 2.2 })
  pull(430 - step, 150 - 5 - step)
  near(first(), { x: 7.6, z: 2.2 })
})

test('multiple pointer events use one frame and release keeps the last position', () => {
  const start = h.writeDeer([{ ...buck, x: 7.8, z: 2.4, heading: 0 }])
  const { map, sent, first, take, queue, end } = mapWith(start)
  const step = .2 * map.unit
  take(430, 150)
  queue(430, 144)
  queue(430, 145 - step)
  assert.equal(sent.length, 0)
  h.paintMapFrame()
  assert.equal(sent.length, 1)
  assert.ok(Math.abs(first().z - 2.2) < .05)
  queue(430 - step, 145 - step)
  end()
  assert.ok(Math.abs(first().x - 7.6) < .05)
  assert.equal(sent.length, 2)
  h.paintMapFrame()
  assert.equal(sent.length, 2)
})

test('a hand that still holds a deer of the last scene changes nothing in the next', () => {
  const [mine, other] = [0, 1].map((i) => {
    const { x, z, heading } = golden().offer.sites[i]
    return h.writeDeer([{ ...buck, x, z, heading }])
  })
  const { map, sent, show, take, pull, queue } = mapWith(mine)
  take(200)
  pull(230)
  assert.ok(sent.length && sent.at(-1) !== mine, 'the deer follows the hand')
  queue(245)
  show(other)
  sent.length = 0
  h.paintMapFrame()
  assert.deepEqual(sent, [], 'a pending move cannot follow the deer into another scene')
  assert.equal(map.pulled, undefined, 'the deer of the new scene does not swing back for it')
  pull(260)
  assert.deepEqual(sent, [], 'the herd of the scene before stays there')
  // A scene without deer takes the mark away, and nobody hears the pointer come up.
  show(mine)
  take(200)
  pull(230)
  show('')
  show(other)
  const theirs = map.placing.heading(0)
  sent.length = 0
  pull(260)
  assert.deepEqual(sent, [])
  take(200)
  for (const x of [215, 235, 260]) pull(x)
  assert.ok(sent.length, 'the next press takes a deer')
  assert.equal(map.placing.heading(0), theirs, 'the one of this scene')
})

test('a second finger on another deer takes nothing from the first', () => {
  const herd = golden().offer.sites.slice(0, 2).map(({ x, z, heading }) => ({ ...buck, x, z, heading }))
  const { map, take, pull, second } = mapWith(h.writeDeer(herd)), others = () => { const { x, z } = map.placing.herd.find(({ slot }) => slot === 1); return [x, z] }
  const before = others()
  take(200)
  pull(230)
  second()
  pull(260)
  assert.deepEqual(others(), before)
})

test('new redwoods move the deer on the map as they do in the scene', () => {
  const deer = h.writeDeer([[3.1, 2.6], [5.6, 2.4], [-4.3, 3.2], [6.9, 5]].map(([x, z]) => ({ ...buck, x, z, heading: 0 })))
  const bare = { ...base, redwoods: 0, deer }, grown = { ...bare, redwoods: 9 }, places = ({ herd }) => herd.map(({ slot, x, z }) => [slot, x, z])
  const before = places(h.herdingOf(bare, terrain)), there = places(new h.Herding(grown, terrain))
  assert.notDeepEqual(there, before, 'the trunks need room')
  assert.deepEqual(places(h.herdingOf(grown, terrain)), there)
})

test('the map shows water, land and white water where the scene has them', () => {
  const { x, z, across } = h.poolArea, w = 100, tall = 96, pixels = h.drawLand(terrain, h.poolArea, w, tall), ground = h.groundUnder(terrain)
  const mean = { water: [0, 0, 0, 0], land: [0, 0, 0, 0] }
  for (let j = 0; j < tall; j++) for (let i = 0; i < w; i++) {
    const at = 4 * (j * w + i), wx = x + (i + .5) * across / w, wz = z + (j + .5) * across / w, y = ground(wx, wz)
    assert.equal(pixels[at + 3], 255)
    if (wz < 1 || Math.abs(y) < .2) continue
    const sum = mean[y < 0 ? 'water' : 'land']
    for (let k = 0; k < 3; k++) sum[k] += pixels[at + k]
    sum[3]++
  }
  const [r, , b] = mean.water.map((v) => v / mean.water[3]), [lr, , lb] = mean.land.map((v) => v / mean.land[3])
  assert.ok(mean.water[3] > 500 && mean.land[3] > 500, 'both are on it')
  assert.ok(b >= r && lr > lb + 20, `water ${r.toFixed()}/${b.toFixed()}, land ${lr.toFixed()}/${lb.toFixed()}`)
  const foot = 4 * (Math.floor((-2.7 - z) / across * w) * w + Math.floor((-.72 - x) / across * w))
  assert.ok(pixels[foot] > 190, 'the falls are white')
})

test('a slider that does nothing says why', () => {
  const still = { ...base, deerMovement: 0, deerAntlers: 0, routes: {} }
  assert.match(h.hushIdle('deerAlert', still), /Raise Movement/)
  assert.match(h.hushIdle('deerVelvet', still), /Raise Antler age/)
  assert.equal(h.hushIdle('deerAlert', { ...still, routes: { deerMovement: 1 } }), undefined)
  for (const key of [...h.watching, ...h.antlers, ...h.coat]) assert.equal(h.hushIdle(key, { ...still, deerMovement: .4, deerAntlers: .5 }), undefined)
})

test('the pictures of the heads and poses stay small', async () => {
  for (const name of ['deer-heads', 'deer-poses']) assert.ok((await stat(`packages/waterfall-core/src/ui/samples/${name}.webp`)).size < 90_000, name)
})

test('The first HUSH draw already offers usable marks on both wide and upright screens', () => {
  for (const name of ['Hidden Sanctuary', 'Golden Hour', 'The Drowned Arcade', 'First Snow', 'Jade Monsoon', 'Caldera', 'Paper Canyon']) {
    const { s, terrain } = scene(name)
    for (const shape of [1.6, 390 / 844]) {
      const offer = h.firstPlaces(s, terrain, shape)
      assert.ok(offer.sites.length > 0 && offer.sites.length <= 8, name)
      const herd = new h.Herding({ ...s, deer: '' }, terrain)
      assert.ok(herd.add({ ...buck, x: 0, z: 0, heading: 0 }, offer, offer.sites[0]), name)
    }
  }
})

for (const cancel of ['Escape', 'pointercancel']) {
  test(`HUSH · ${cancel} rolls back the visible move and discards the queued one`, () => {
    const start = h.writeDeer([{ ...buck, x: 7.8, z: 2.4, heading: 0 }])
    const { map, take, queue, pull, end, sent } = mapWith(start)
    take(430)
    pull(430, 132)
    assert.ok(sent.length && sent.at(-1) !== start)
    queue(400, 112)
    if (cancel === 'Escape') map.drag.escape({ key: cancel, preventDefault() {}, stopPropagation() {} })
    else map.drag.cancel({ pointerId: 1 })
    end()
    h.paintMapFrame()
    assert.deepEqual(sent.slice(1), [start])
    assert.equal(map.drag.dragging, false)
  })
}

test('HUSH · changing terrain with identical deer cancels a pending move', () => {
  const start = h.writeDeer([{ ...buck, x: 7.8, z: 2.4, heading: 0 }])
  const { map, take, queue, end, sent } = mapWith(start)
  take(430)
  queue(411, 129)
  const old = map.land
  map.land = scene('First Snow').terrain
  map.willUpdate(new Map([['land', old]]))
  end()
  h.paintMapFrame()
  assert.deepEqual(sent, [])
  assert.equal(map.pulled, undefined)
})

test('HUSH · a released deer cannot spring back into a different scene', () => {
  const start = h.writeDeer([{ ...buck, x: 7.8, z: 2.4, heading: 0 }])
  const { map, take, pull, end, show } = mapWith(start)
  take(430)
  pull(280, 80)
  end()
  assert.ok(map.pulled)
  show('')
  h.paintMapFrame()
  assert.equal(map.pulled, undefined)
})
