import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'

// The good places of a scene for deer and Christmas trees, and the arrangements on them.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { landOf } from './packages/waterfall-core/src/gpu/deer-sites'
      export { carriesTrain } from './packages/waterfall-core/src/gpu/christmas/gifts'
      export * from './packages/waterfall-core/src/sim/placed-deer'
      export * from './packages/waterfall-core/src/sim/placed-trees'
      export { arrangements as herds, deerKey, deerPlaces } from './packages/waterfall-core/src/ui/deer-places'
      export { arrangements as groves, treePlaces, treesKey } from './packages/waterfall-core/src/ui/tree-places'
      export { Herding } from './packages/waterfall-core/src/ui/herding'
      export { Planting } from './packages/waterfall-core/src/ui/planting'
      export { hushHerds, hushLooks } from './packages/waterfall-core/src/ui/hush-settings'
      export { tinselLooks, tinselTrees } from './packages/waterfall-core/src/ui/tinsel-settings'
      export { clearIn, contrastOf, coverOf, fallsIn, frameOf, heightIn, inPicture, lightOf, openingShot, screenOf, screens, seenIn } from './packages/waterfall-core/src/ui/herd-view'
      export { hides, isWhole, outline } from './packages/waterfall-core/src/ui/trees-in-view'
      export { apart, bankTop, finish, groupFor, reaches, slide, spread } from './packages/waterfall-core/src/ui/sites'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const h = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const scene = (name, patch = {}) => {
  const s = { ...regressionScene(m, name), ...patch }
  return { s, terrain: m.landscapes.read(s).terrain }
}
const scenes = ['Hidden Sanctuary', 'Golden Hour', 'The Drowned Arcade', 'First Snow', 'Jade Monsoon', 'Caldera', 'Paper Canyon', 'Lunar Falls', 'Silver Meadow', 'Hailstone']
const { computer, phone } = h.screens, buck = { deerSize: 1.25, deerAntlers: .8 }
const deerIn = (name, screen, patch) => { const { s, terrain } = scene(name, { ...buck, ...patch }); return { s, terrain, offer: h.finish(h.deerPlaces(s, terrain, screen)) } }
const treesIn = (name, screen, patch) => { const { s, terrain } = scene(name, patch); return { s, terrain, offer: h.finish(h.treePlaces(s, terrain, screen)) } }

test('a scene has a few good places, the same ones every time', () => {
  for (const name of scenes) for (const [what, find, most, room] of [['deer', deerIn, 12, 1.4], ['trees', treesIn, 10, 1.4]]) {
    const { offer: { sites, groups } } = find(name, computer), again = find(name, computer).offer, said = `${what} in ${name}`
    assert.ok(sites.length >= 1 && sites.length <= most, `${said}: ${sites.length} places`)
    assert.ok(groups.length >= 1, `${said}: no arrangement`)
    assert.deepEqual([again.sites, again.groups], [sites, groups], said)
    for (const [i, site] of sites.entries()) for (const other of sites.slice(i + 1)) assert.ok(h.apart(site, other) >= room, `${said}: two places at once`)
    assert.equal(new Set(sites.map((site) => site.name)).size, sites.length, `${said}: two places of the same name`)
    assert.equal(new Set(groups.map(({ text }) => text)).size, groups.length, `${said}: two pictures of the same arrangement`)
  }
})

// Visit all screens while this terrain is still in the landscape cache.
// Each screen gets its own settings and placement search.
const devices = [['computer', computer], ['phone', phone]]
test('every deer of an arrangement stands where it was put, whole, clear of plants and beside the falls', () => {
  for (const name of scenes) for (const [device, screen] of devices) {
    const { s, terrain, offer } = deerIn(name, screen)
    if (offer.aside) { assert.equal(device, 'phone'); continue }
    for (const { id, text } of offer.groups) {
      const said = `${id} in ${name} on a ${device}`, there = { ...s, deer: text }, wishes = h.readDeer(text).filter(Boolean), { herd } = new h.Herding(there, terrain)
      const land = h.landOf(there, terrain), shot = h.openingShot(there, terrain, screen), cover = h.finish(h.coverOf(there, terrain, land)), falls = h.fallsIn(shot, land), middle = (falls.left + falls.right) / 2
      assert.equal(herd.length, wishes.length, `${said}: somebody is missing`)
      assert.ok(wishes.length >= h.herds.find((one) => one.id === id).core, said)
      for (const [i, deer] of herd.entries()) {
        assert.ok(h.apart(deer, wishes[i]) < .006, `${said}: the ${deer.animal.role} went ${h.apart(deer, wishes[i]).toFixed(2)} m away`)
        assert.equal(deer.stance, wishes[i].stance, said)
        const seen = h.seenIn(shot, deer, land), clear = h.clearIn(shot, deer, cover), box = h.frameOf(shot, deer)
        assert.ok(seen >= .8 && clear >= .75, `${said}: ${seen.toFixed(2)} of the ${deer.animal.role} shows, ${clear.toFixed(2)} clear of plants`)
        assert.ok(box.left > -1 && box.right < 1 && box.bottom > -1 && box.top < 1, `${said}: the ${deer.animal.role} is cut off`)
        assert.ok(box.right < middle || box.left > middle || box.top < falls.bottom || box.bottom > falls.top, `${said}: the ${deer.animal.role} stands before the falls`)
      }
      for (const [i, one] of herd.entries()) for (const other of herd.slice(i + 1)) assert.ok(h.apart(one, other) > .5, `${said}: two in one place`)
    }
  }
})

test('every tree of an arrangement stands where it was put, whole and beside the falls', () => {
  for (const name of scenes) for (const [device, screen] of devices) {
    const { s, terrain, offer } = treesIn(name, screen)
    if (offer.aside) { assert.equal(device, 'phone'); continue }
    for (const { id, text } of offer.groups) {
      const said = `${id} in ${name} on a ${device}`, there = { ...s, xmasTrees: text }, wishes = h.readTrees(text).filter(Boolean), { all } = new h.Planting(there, terrain)
      const land = h.landOf(there, terrain), shot = h.openingShot(there, terrain, screen)
      assert.equal(all.length, wishes.length, `${said}: a tree is missing`)
      assert.ok(wishes.length >= h.groves.find((one) => one.id === id).core, said)
      for (const [i, tree] of all.entries()) {
        assert.ok(h.apart(tree, wishes[i]) < .006 && tree.height === wishes[i].height, `${said}: tree ${i + 1} is not where it was put`)
        assert.ok(h.isWhole(shot, tree, land), `${said}: tree ${i + 1} is cut off`)
        for (const other of all.slice(i + 1)) assert.ok(h.hides(shot, tree, h.outline(other)) < .3 && h.hides(shot, other, h.outline(tree)) < .3, `${said}: one tree hides another`)
      }
    }
  }
})

test('what an upright picture has no place for stands beside it, never half in it', () => {
  let aside = 0
  // A phone, the same one with the bars of its browser, another one, and a tablet.
  const sizes = [[390, 844], [390, 664], [412, 785], [3, 4]]
  for (const name of [...scenes, 'Rain at the Narrows', 'Sky Circuit', 'Latourell Falls', 'Silver Nitrate']) for (const [width, height] of sizes) {
    const screen = h.screenOf(width, height), { s, terrain, offer } = deerIn(name, screen)
    const { s: treeSettings, offer: trees } = treesIn(name, screen)
    const shot = h.openingShot(s, terrain, width / height), land = h.landOf(s, terrain)
    for (const { groups, sites } of [offer, trees].filter((one) => one.aside)) {
      aside++
      assert.ok(sites.length && groups.length, `${name} has a place beside the picture`)
    }
    if (offer.aside) for (const { id, text } of offer.groups) for (const deer of new h.Herding({ ...s, deer: text }, terrain).herd) assert.ok(!h.reaches(h.frameOf(shot, deer)), `${id} in ${name}: the ${deer.animal.role} is cut off at the edge`)
    if (trees.aside) for (const { id, text } of trees.groups) for (const tree of new h.Planting({ ...treeSettings, xmasTrees: text }, terrain).all) {
      const outline = h.outline(tree)
      const across = outline.map((point) => h.inPicture(shot, point).x)
      assert.ok(Math.min(...across) >= 1 || Math.max(...across) <= -1 || outline.every((point) => Math.abs(h.inPicture(shot, point).y) > 1), `${id} in ${name}: a tree is cut off at the edge`)
    }
    for (const [found, whole] of [[offer, 'deer'], [trees, 'xmasTrees']]) if (!found.aside) for (const { id, text } of found.groups) {
      const said = `${id} in ${name} at ${width} × ${height}`
      if (whole === 'deer') for (const deer of new h.Herding({ ...s, deer: text }, terrain).herd) { const box = h.frameOf(shot, deer); assert.ok(box.left > -1 && box.right < 1, `${said}: the ${deer.animal.role} is cut off`) }
      else for (const tree of new h.Planting({ ...treeSettings, xmasTrees: text }, terrain).all) assert.ok(h.isWhole(shot, tree, land), `${said}: a tree is cut off`)
    }
  }
  assert.ok(aside > 0, 'none stands beside the picture')
  for (const name of scenes) for (const find of [deerIn, treesIn]) assert.ok(!find(name, computer).offer.aside)
})

test('every look has an arrangement of its own, and a scene without it gets another', () => {
  assert.deepEqual(Object.keys(h.hushHerds), Object.keys(h.hushLooks))
  assert.deepEqual(Object.keys(h.tinselTrees), Object.keys(h.tinselLooks))
  for (const id of Object.values(h.hushHerds).flat()) assert.ok(h.herds.some((one) => one.id === id), id)
  for (const id of Object.values(h.tinselTrees).flat()) assert.ok(h.groves.some((one) => one.id === id), id)
  const groups = [{ id: 'Alone', text: 'a' }, { id: 'Family', text: 'b' }]
  assert.equal(h.groupFor({ groups }, ['Family']).text, 'b')
  assert.equal(h.groupFor({ groups }, ['Grazing', 'Family']).text, 'b')
  assert.equal(h.groupFor({ groups }, ['Grazing', 'Family'], h.screens.phone).text, 'a')
  assert.equal(h.groupFor({ groups }, ['Resting']).text, 'a')
  assert.equal(h.groupFor({ groups: [] }, ['Resting']), undefined)
})

test('the toy train finds an arrangement whose first tree it can run around', () => {
  for (const name of ['Golden Hour', 'The Drowned Arcade', 'Caldera', 'Paper Canyon', 'Lunar Falls', 'First Snow']) {
    const { s, terrain, offer } = treesIn(name, computer, h.tinselLooks['Grandmother’s parlor'])
    const [first] = new h.Planting({ ...s, xmasTrees: offer.groups[0].text }, terrain).all
    assert.ok(h.carriesTrain(first, s.xmasGifts), `no train in ${name}`)
  }
})

test('the places follow the size of the deer, the land and the shape of the picture, not the deer that stand there', () => {
  const { s, terrain } = scene('Golden Hour', buck), key = (patch, screen = computer) => h.deerKey({ ...s, ...patch }, terrain, screen), trees = (patch, screen = computer) => h.treesKey({ ...s, ...patch }, terrain, screen)
  assert.equal(key({ deer: '1abcdef' }), key({}))
  assert.equal(key({ deerMovement: .1, deerAntlers: .2 }), key({}))
  assert.notEqual(key({ deerSize: 2 }), key({}))
  assert.notEqual(key({}, phone), key({}))
  assert.equal(trees({ xmasLights: 7, xmasTheme: 'Candy' }), trees({}))
  assert.notEqual(trees({ xmasWidth: 1.4 }), trees({}))
  assert.equal(h.screenOf(1440, 900), computer)
  assert.equal(h.screenOf(390, 844), phone)
  assert.equal(h.screenOf(1024, 768), h.screens.tablet)
  for (const [width, height] of [[390, 664], [412, 785], [360, 800], [768, 1024], [900, 800]]) assert.ok(h.screenOf(width, height) <= width / height && h.screenOf(width, height) > width / height - .0101, `${width} × ${height}`)
})

test('a slide follows the hand in small steps, goes around, and never jumps', () => {
  const free = () => true, wall = ({ x }) => x < 1
  assert.ok(h.apart(h.slide({ x: 0, z: 0 }, { x: .6, z: .3 }, free), { x: .6, z: .3 }) < .02)
  const stopped = h.slide({ x: 0, z: 0 }, { x: 2, z: 0 }, wall)
  assert.ok(stopped.x < 1 && stopped.x > .85, `it stops before the wall, at ${stopped.x}`)
  assert.deepEqual(h.slide({ x: 0, z: 0 }, { x: 2, z: 0 }, () => false), { x: 0, z: 0 })
})
