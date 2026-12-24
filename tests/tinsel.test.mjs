import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './src/sim/christmas'
      export * from './src/sim/placed-trees'
      export { validateSettings } from './src/sim/config'
      export { landOf } from './src/gpu/deer-sites'
      export { placeTree } from './src/gpu/christmas/monitor'
      export { boughPoint, habits } from './src/gpu/christmas/shape'
      export { dress } from './src/gpu/christmas/baubles'
      export { fieldOf } from './src/gpu/christmas/heap'
      export { carriesTrain, gifts, heapReach } from './src/gpu/christmas/gifts'
      export { tracksOf } from './src/gpu/christmas/train'
      export { Planting } from './src/ui/planting'
      export { openingShot, screens } from './src/ui/herd-view'
      export { TrainGround } from './src/ui/train-ground'
      export * from './src/ui/tinsel-settings'
      export * from './src/ui/trees-in-view'
      export { growTree, treeSpot } from './src/gpu/christmas/sites'
      export { otherLocations } from './src/ui/setting-locations'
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
const { s: base, terrain } = scene('Golden Hour')
const planting = (xmasTrees) => new h.Planting({ ...base, xmasTrees }, terrain)
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const one = (tree = {}) => h.writeTrees([{ x: -3.9, z: 1.2, height: 2.4, turn: 0, ...tree }])

test('TINSEL holds every setting of the Christmas trees once', () => {
  const all = ['xmasTrees', ...Object.keys(h.xmas.controls), ...Object.keys(h.xmasChoices)].sort()
  assert.deepEqual([...h.tinselKeys].sort(), all)
  assert.deepEqual(Object.keys(h.otherLocations).filter((key) => h.otherLocations[key].includes('Apps › TINSEL')).sort(), all)
})

test('every look sets everything, and no two are alike', () => {
  const looks = Object.entries(h.tinselLooks), choices = Object.keys(h.xmasChoices)
  assert.deepEqual(looks.map(([name]) => name), ['Town square', 'Grandmother’s parlor', 'Nordic farmhouse', 'Candy shop', 'Silver forest', 'Midnight mass'])
  for (const [name, look] of looks) {
    assert.deepEqual(Object.keys(look).sort(), [...h.tinselKeys].sort(), name)
    const there = h.validateSettings({ ...base, ...look })
    for (const key of h.tinselKeys) assert.equal(there[key], look[key], `${name}: ${key} is a value the setting can have`)
    for (const [other, its] of looks) if (other !== name)
      assert.ok(choices.filter((key) => look[key] !== its[key]).length >= 3, `${name} and ${other} make the same choices`)
  }
})

test('every look stands in the opening picture, on a phone held upright and on a computer', () => {
  // An upright phone opens some of these on the falls and the pool. A look can
  // be cut off, or out of sight, only where not even the smallest tree has a better place.
  const height = h.treeHeights[0]
  const nowhere = (shot, land, look, shows) => {
    const radius = h.habits[look.xmasKind].wide * height * look.xmasWidth
    for (let x = -6.7; x < 5.4; x += .3) for (let z = -3.6; z < 8.5; z += .3) {
      const y = land.ground(x, z), tree = { x, y, z, height, radius }
      if (y > .03 && y < 2.4 && shows(shot, tree, land) && h.treeSpot(land, tree, [], .1)) return false
    }
    return true
  }
  for (const at of ['Golden Hour', 'The Drowned Arcade', 'Silver Meadow', 'Caldera', 'Paper Canyon', 'Lunar Falls', 'Four Stacks', 'Ice Cathedral', 'First Snow', 'Hailstone', 'Milkweed at Noon']) {
    const { s, terrain } = scene(at)
    for (const [name, look] of Object.entries(h.tinselLooks)) for (const [device, screen] of Object.entries(h.screens)) {
      const dressed = { ...s, ...look }, there = h.validateSettings({ ...dressed, xmasTrees: h.treesInView(dressed, terrain, screen) }), { all } = new h.Planting(there, terrain)
      assert.equal(all.length, h.readTrees(look.xmasTrees).filter(Boolean).length, `${name}: a tree is missing in ${at}`)
      const shot = h.openingShot(there, terrain, screen.aspect), land = h.landOf(there, terrain), where = `on a ${device} in ${at}`
      if (all.some((tree) => h.isWhole(shot, tree, land))) continue
      assert.equal(device, 'phone', `${name}: no whole tree ${where}`)
      assert.ok(nowhere(shot, land, look, h.isWhole), `${name}: no whole tree ${where}, and there is ground for one`)
      if (!all.some((tree) => h.glimpse(shot, tree, land))) assert.ok(nowhere(shot, land, look, h.glimpse), `${name}: no tree ${where}, and there is ground for one`)
    }
  }
})

test('with the toy train on, the first tree stands where it can run', () => {
  for (const at of ['Golden Hour', 'The Drowned Arcade', 'Caldera', 'Paper Canyon', 'Lunar Falls', 'First Snow']) {
    const { s, terrain } = scene(at)
    for (const look of ['Grandmother’s parlor', 'Candy shop']) {
      const dressed = { ...s, ...h.tinselLooks[look] }, there = { ...dressed, xmasTrees: h.treesInView(dressed, terrain) }, [first] = new h.Planting(there, terrain).all
      assert.ok(h.carriesTrain(first, there.xmasGifts), `${look}: no train in ${at}`)
      assert.ok(h.isWhole(h.openingShot(there, terrain, h.screens.computer.aspect), first, h.landOf(there, terrain)), `${look}: cut off in ${at}`)
    }
  }
})

test('trees are added beside each other until the scene is full', () => {
  let text = '', chosen = -1
  for (let i = 0; i < h.treeLimit; i++) {
    const added = planting(text).add(i % 2 ? 2 : 3, chosen, i ? undefined : { x: -3.9, z: 1.2 })
    assert.equal(added.slot, i)
    ;({ slot: chosen, trees: text } = added)
    assert.equal(planting(text).count, i + 1, `tree ${i + 1} has a place`)
  }
  assert.equal(planting(text).full, true)
  assert.equal(planting(text).add(2, chosen), undefined)
  // The place of one that left goes to the next, and the others stay.
  const without = planting(planting(text).remove(4)), again = without.add(2, 0)
  assert.equal(without.at(4), undefined)
  assert.equal(again.slot, 4)
  assert.equal(without.chosen(4), 0, 'the first one takes over the ring')
  assert.deepEqual(h.readTrees(again.trees).filter((_, i) => i !== 4), h.readTrees(text).filter((_, i) => i !== 4))
})

test('a tree goes where the hand puts it, turns on the spot and grows', () => {
  const start = planting(one()), held = start.hold(0)
  assert.equal(held.before, one())
  assert.ok(apart(planting(held.to(4.4, 3.2)).at(0), { x: 4.4, z: 3.2 }) < .8)
  // Every step counts from the start, so a full turn comes back to where it was.
  let turned
  for (let angle = 0; angle <= 360; angle += 15) turned = held.face(held.heading + angle)
  assert.equal(turned, held.face(held.heading))
  assert.equal(planting(held.face(90)).heading(0), 90)
  const far = held.to(900, 900)
  assert.ok(far === undefined || h.readTrees(far)[0])
  const tall = start.change(0, { height: 9 })
  assert.equal(h.readTrees(tall)[0].height, 9)
  assert.ok(apart(planting(tall).at(0), start.at(0)) < 1.5, 'it grows where it stands')
  // No tree stands under the falls.
  const falls = { x: -.7, z: -2 }, there = planting(held.to(falls.x, falls.z))
  assert.ok(apart(there.at(0), falls) > 1)
  assert.equal(there.missed(0, falls), falls)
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
  const { s, terrain } = scene('Golden Hour'), look = h.tinselLooks['Candy shop'], ground = new h.TrainGround()
  const at = (xmasTrees) => new h.Planting({ ...s, ...look, xmasTrees }, terrain), level = at(h.treesInView({ ...s, ...look }, terrain))
  // On the ledges beside the falls there is no room for a track.
  const steep = at(h.writeTrees([{ x: 3.4, z: -1.6, height: 5, turn: 0 }, { x: 5.2, z: -.4, height: 5, turn: 0 }]))
  assert.equal(steep.count, 2)
  assert.ok(steep.all.every((tree) => !h.carriesTrain(tree, 14)))
  assert.deepEqual([1, 2, 3, 4].map(() => [ground.look(steep, 14), ground.level]), [[false, true], [false, true], [true, false], [false, false]])
  assert.deepEqual([1, 2, 3].map(() => [ground.look(level, 14), ground.level]), [[false, false], [true, true], [false, true]])
  assert.equal(ground.look(undefined, 14), false)
})
