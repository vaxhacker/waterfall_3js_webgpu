import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './packages/waterfall-core/src/sim/christmas'
      export * from './packages/waterfall-core/src/sim/placed-trees'
      export { validateSettings } from './packages/waterfall-core/src/sim/config'
      export { landOf } from './packages/waterfall-core/src/gpu/deer-sites'
      export { placeTree } from './packages/waterfall-core/src/gpu/christmas/monitor'
      export { boughPoint, habits } from './packages/waterfall-core/src/gpu/christmas/shape'
      export { dress } from './packages/waterfall-core/src/gpu/christmas/baubles'
      export { fieldOf } from './packages/waterfall-core/src/gpu/christmas/heap'
      export { carriesTrain, gifts, heapReach } from './packages/waterfall-core/src/gpu/christmas/gifts'
      export { tracksOf } from './packages/waterfall-core/src/gpu/christmas/train'
      export { Planting } from './packages/waterfall-core/src/ui/planting'
      export { openingShot, screens } from './packages/waterfall-core/src/ui/herd-view'
      export { TrainGround } from './packages/waterfall-core/src/ui/train-ground'
      export * from './packages/waterfall-core/src/ui/tinsel-settings'
      export * from './packages/waterfall-core/src/ui/trees-in-view'
      export { growTree } from './packages/waterfall-core/src/gpu/christmas/sites'
      export { treePlaces } from './packages/waterfall-core/src/ui/tree-places'
      export { apart, finish, groupFor } from './packages/waterfall-core/src/ui/sites'
      export { otherLocations } from './packages/waterfall-core/src/ui/setting-locations'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const h = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const scene = (name) => {
  const s = m.preset(m.presets.findIndex((p) => p.name === name))
  return { s, terrain: m.landscapes.read(s).terrain }
}
const { s: base } = scene('Golden Hour')

test('TINSEL holds every setting of the Christmas trees once', () => {
  const all = ['xmasTrees', ...Object.keys(h.xmas.controls), ...Object.keys(h.xmasChoices)].sort()
  assert.deepEqual([...h.tinselKeys].sort(), all)
  assert.deepEqual(Object.keys(h.otherLocations).filter((key) => h.otherLocations[key].includes('Apps › TINSEL')).sort(), all)
})

test('every look sets everything but where the trees stand, and no two are alike', () => {
  const looks = Object.entries(h.tinselLooks), choices = Object.keys(h.xmasChoices)
  assert.deepEqual(looks.map(([name]) => name), ['Town square', 'Grandmother’s parlor', 'Nordic farmhouse', 'Candy shop', 'Silver forest', 'Midnight mass'])
  for (const [name, look] of looks) {
    assert.deepEqual([...Object.keys(look), 'xmasTrees'].sort(), [...h.tinselKeys].sort(), name)
    const there = h.validateSettings({ ...base, ...look })
    for (const key of Object.keys(look)) assert.equal(there[key], look[key], `${name}: ${key} is a value the setting can have`)
    for (const [other, its] of looks) if (other !== name)
      assert.ok(choices.filter((key) => look[key] !== its[key]).length >= 3, `${name} and ${other} make the same choices`)
  }
})

/** What a look brings to a scene without trees. */
function dressed(at, name, screen = h.screens.computer) {
  const { s, terrain } = scene(at), there = h.validateSettings({ ...s, ...h.tinselLooks[name] }), offer = h.finish(h.treePlaces(there, terrain, screen))
  return { terrain, offer, there: { ...there, xmasTrees: h.groupFor(offer, h.tinselTrees[name])?.text ?? '' } }
}

test('every look stands whole in the opening picture on a computer', () => {
  for (const at of ['Golden Hour', 'The Drowned Arcade', 'Silver Meadow', 'Caldera', 'Paper Canyon', 'Lunar Falls', 'Four Stacks', 'Ice Cathedral', 'First Snow', 'Hailstone', 'Milkweed at Noon']) for (const name of Object.keys(h.tinselLooks)) {
    const { there, terrain } = dressed(at, name), { all, slots } = new h.Planting(there, terrain), shot = h.openingShot(there, terrain, h.screens.computer), land = h.landOf(there, terrain)
    assert.ok(all.length, `${name}: no tree in ${at}`)
    assert.equal(all.length, slots.filter(Boolean).length, `${name}: a tree is missing in ${at}`)
    for (const tree of all) assert.ok(h.isWhole(shot, tree, land), `${name}: tree ${tree.slot + 1} is cut off in ${at}`)
  }
})

test('with the toy train on, the first tree stands where it can run', () => {
  for (const at of ['Golden Hour', 'The Drowned Arcade', 'Caldera', 'Paper Canyon', 'Lunar Falls', 'First Snow']) for (const name of ['Grandmother’s parlor', 'Candy shop']) {
    const { there, terrain } = dressed(at, name), [first] = new h.Planting(there, terrain).all
    assert.ok(h.carriesTrain(first, there.xmasGifts), `${name}: no train in ${at}`)
  }
})

test('trees are added on one free place after the other, and nothing else moves', () => {
  const { there, terrain, offer } = dressed('Paper Canyon', 'Nordic farmhouse'), at = (xmasTrees) => new h.Planting({ ...there, xmasTrees }, terrain), wish = { x: 0, z: 0, height: 2.4, turn: 0 }
  let text = ''
  for (let i = 0; i < 5; i++) {
    const before = h.readTrees(text).filter(Boolean), added = at(text).add(wish, offer)
    assert.equal(added.slot, i)
    text = added.text
    assert.equal(at(text).count, i + 1, `tree ${i + 1} has a place`)
    assert.ok(offer.sites.some((site) => h.apart(site, at(text).at(i)) < .7), `tree ${i + 1} stands on a good place`)
    assert.deepEqual(h.readTrees(text).slice(0, i), before, 'the others stay')
  }
  const without = at(at(text).remove(3)), again = without.add(wish, offer)
  assert.equal(without.at(3), undefined)
  assert.equal(again.slot, 3)
  assert.equal(without.chosen(3), 0, 'the first one takes over the ring')
})

test('a hand moves a tree a little, or on to another good place, and it turns and grows where it stands', () => {
  const { there, terrain, offer } = dressed('Paper Canyon', 'Nordic farmhouse'), at = (xmasTrees) => new h.Planting({ ...there, xmasTrees }, terrain), wish = { x: 0, z: 0, height: 2.4, turn: 0 }
  const two = at(at('').add(wish, offer).text).add(wish, offer).text, start = at(two), [a, b] = start.all, held = start.hold(0, offer)
  assert.equal(held.before, two)
  for (const [x, z] of [[.3, 0], [0, .3], [2, 2], [-40, 3], [900, 900]]) {
    const move = held.to({ x: a.x + x, z: a.z + z }), now = at(move.text).at(0), place = Math.min(...offer.sites.map((site) => h.apart(site, now)))
    assert.ok(place < 1.3, `${x}, ${z}: ${place.toFixed(2)} m from the nearest good place`)
  }
  const traded = at(held.to(b).text)
  assert.ok(h.apart(traded.at(0), b) < .7 && h.apart(traded.at(1), a) < .7, 'both trade places')
  let turned
  for (let angle = 0; angle <= 360; angle += 15) turned = held.face(held.heading + angle)
  assert.equal(turned, held.face(held.heading))
  assert.equal(at(held.face(90)).heading(0), 90)
  const tall = start.change(0, { height: h.treeHeight(3.4) })
  assert.equal(h.readTrees(tall)[0].height, h.treeHeight(3.4))
  assert.ok(h.apart(at(tall).at(0), a) < 1.3, 'it grows where it stands')
  // No tree stands under the falls.
  const falls = { x: -.7, z: -2 }, move = held.to(falls)
  assert.ok(h.apart(at(move.text).at(0), falls) > 1 && move.why)
})

test('the picture keeps the middle of every topper between the two halves of the word', () => {
  for (const xmasKind of h.xmasKinds) for (const xmasWidth of [.6, 1, 1.5]) for (const xmasTopper of h.xmasToppers) for (const xmasTopperSize of [.5, 1, 2]) for (const wide of [.55, .9]) {
    const frame = { topper: .11, foot: .84, wide }, { tip, foot } = h.placeTree({ xmasKind, xmasWidth, xmasTopper, xmasTopperSize, xmasBaubleSize: 1 }, frame), tall = foot - tip, what = `${xmasKind} ${xmasWidth} ${xmasTopper} ${xmasTopperSize} in ${wide}`
    assert.ok(tall > .3 && foot <= frame.foot + 1e-9, what)
    assert.ok(tip >= frame.topper - .05 && tip - frame.topper < .16, `${what}: the tip is at ${tip}`)
  }
})

test('nothing on a tree or under it is cut off at the side of the picture', () => {
  const frame = { topper: .11, foot: .84, wide: .55 }, level = () => 0, out = ([x, , z], more = 0) => Math.hypot(x, z) + more
  for (const xmasKind of h.xmasKinds) for (const xmasWidth of [.6, 1, 1.5]) for (const height of [1.2, 2.6, 9]) {
    const look = { ...base, ...h.tinselLooks['Candy shop'], xmasKind, xmasWidth, xmasGifts: 0, xmasTrain: 0 }, tree = h.growTree(look, 0, { height, turn: 0 }, 0, 1, 0, level)
    const fits = (patch, reaches) => {
      const s = { ...look, ...patch }, { tip, foot } = h.placeTree(s, frame, h.heapReach(tree, s) / height), what = `${xmasKind} ${xmasWidth}, ${height} m, ${JSON.stringify(patch)}`
      assert.ok(2 * Math.max(...reaches) / height * (foot - tip) <= frame.wide + 1e-9, what)
      assert.ok(foot - tip > .4, `${what}: a small tree`)
    }
    for (const xmasBaubleSize of [.5, 2]) fits({ xmasBaubleSize }, h.dress(tree, { ...look, xmasBaubleSize }).map((one) => out(one.at, one.wide)))
    const floor = h.fieldOf(2.2 * tree.radius + 1, .1, level), [{ radius, wide }] = h.tracksOf(tree, floor), small = { xmasBaubleSize: .5 }
    // Sleepers are 1.2 cars wide.
    fits({ ...small, xmasTrain: .4 }, [radius + .6 * wide, ...tree.boughs.map((bough) => out(h.boughPoint(bough, 1)))])
    for (const [xmasGifts, xmasTrain] of [[14, 0], [30, 0], [30, .4]]) {
      const heap = h.gifts.create(), reaches = []
      heap.grow([tree], { ...look, xmasGifts, xmasTrain })
      heap.aim(tree, 0, { view: 'camera', pixels: 400 }, (pass, _, [x, , z, , ux, uy, uz, , sx, sy, sz, , wide, , deep]) => {
        // The four corners that a present lies on.
        const [fx, fz] = [sy * uz - sz * uy, sx * uy - sy * ux]
        if (pass === 'gift') reaches.push(Math.max(...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([u, v]) => out([x + u * wide * sx + v * deep * fx, 0, z + u * wide * sz + v * deep * fz]))))
      })
      assert.ok(reaches.length >= (xmasTrain ? 1 : .6 * xmasGifts), `${xmasKind} ${xmasWidth}, ${height} m: ${reaches.length} of ${xmasGifts} presents`)
      fits({ ...small, xmasGifts, xmasTrain }, reaches)
    }
  }
})

test('a slider that does nothing says why', () => {
  const still = { ...base, xmasLights: 0, xmasBaubles: 0, xmasGarland: 'None', xmasTopper: 'None', routes: {} }
  for (const key of ['xmasGlow', 'xmasBulb', 'xmasTempo']) assert.match(h.tinselIdle(key, still), /Raise Lights/)
  for (const key of ['xmasBaubleSize', 'xmasShine']) assert.match(h.tinselIdle(key, still), /Raise Baubles/)
  assert.match(h.tinselIdle('xmasGarlands', still), /Choose a garland/)
  for (const key of ['xmasTopperGlow', 'xmasTopperSize']) assert.match(h.tinselIdle(key, still), /Choose a topper/)
  assert.equal(h.tinselIdle('xmasGlow', { ...still, routes: { xmasLights: 1 } }), undefined)
  assert.match(h.tinselIdle('xmasTempo', { ...still, xmasLights: 100, xmasLightShow: 'Steady' }), /Steady/)
  for (const key of h.tinselKeys) assert.equal(h.tinselIdle(key, { ...base, ...h.xmas.defaults, ...h.xmasChoices, routes: {} }), undefined, key)
  assert.match(h.tinselIdle('xmasTrain', base, false), /level ground/)
})

test('the window finds out once whether a train has room, a tree at a time and only while they rest', () => {
  const { there, terrain } = dressed('Golden Hour', 'Candy shop'), ground = new h.TrainGround()
  const at = (xmasTrees) => new h.Planting({ ...there, xmasTrees }, terrain), level = at(there.xmasTrees)
  // On the ledges beside the falls there is no room for a track.
  const steep = at(h.writeTrees([{ x: 3.4, z: -1.6, height: 5, turn: 0 }, { x: 5.2, z: -.4, height: 5, turn: 0 }]))
  assert.equal(steep.count, 2)
  assert.ok(steep.all.every((tree) => !h.carriesTrain(tree, 14)))
  assert.deepEqual([1, 2, 3, 4].map(() => [ground.look(steep, 14), ground.level]), [[false, true], [false, true], [true, false], [false, false]])
  assert.deepEqual([1, 2, 3].map(() => [ground.look(level, 14), ground.level]), [[false, false], [true, true], [false, true]])
  assert.equal(ground.look(undefined, 14), false)
})
