import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/gpu/christmas/shape'
      export { forksOf, padsOf, shade } from './packages/waterfall-core/src/gpu/christmas/fir'
      export { growTree } from './packages/waterfall-core/src/gpu/christmas/sites'
      export { xmasKinds } from './packages/waterfall-core/src/sim/christmas'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const grow = (kind, height = 4.2, width = 1, slot = 0) => m.growTree({ xmasKind: kind, xmasWidth: width }, slot, { height, turn: 30 }, 0, 0, 0, () => 0)
/** All kinds, sizes and widths, each at two of the places a tree can have in the list. */
const each = (check) => {
  let place = 0
  for (const kind of m.xmasKinds) for (const height of [1.2, 2.2, 9]) for (const width of [.6, 1, 1.5]) for (let i = 0; i < 2; i++) {
    place = (place + 1) % 7
    check(grow(kind, height, width, place), `${kind}, ${height} m, width ${width}, place ${place}`)
  }
}
const away = ([x, , z]) => Math.hypot(x, z)

test('a tree is always the same one, and another place in the list grows another', () => {
  assert.deepEqual(grow('Nordmann fir').boughs, grow('Nordmann fir').boughs)
  assert.notDeepEqual(grow('Nordmann fir').boughs, grow('Nordmann fir', 4.2, 1, 1).boughs)
})

test('a tree that is put elsewhere keeps its twigs, and its hooks look at the new ground', () => {
  const tree = grow('Nordmann fir'), room = (one) => m.hooks(one, .11, 60).reduce((sum, hook) => sum + hook.room, 0), before = room(tree)
  const moved = { ...tree, x: 3, ground: () => .4 * tree.height }
  assert.equal(m.twigsOf(moved), m.twigsOf(tree))
  assert.ok(room(moved) < .9 * before, `${room(moved)} against ${before}`)
})

test('boughs leave the trunk, keep to the outline and stay between the presents and the leader', () => {
  each((tree, name) => {
    for (const bough of tree.boughs) {
      const root = m.boughPoint(bough, 0), tip = m.boughPoint(bough, 1)
      assert.deepEqual(root, [...bough.root], name)
      assert.ok(Math.abs(away(tip) - bough.length) < 1e-6, name)
      assert.ok(tip[1] > .999 * tree.skirt && tip[1] < .99 * tree.height, `${name}: a tip at ${tip[1]}`)
      assert.ok(away(tip) < 1.45 * tree.radius * m.outline(tree.kind, tip[1] / tree.height) + .02 * tree.height, `${name}: ${away(tip)} at ${tip[1]}`)
    }
    for (const twig of m.twigsOf(tree)) assert.ok(m.twigPoint(twig, 1)[1] > .85 * tree.skirt, name)
  })
})

test('the skin lies at the ends of the twigs, all around and without steps', () => {
  each((tree, name) => {
    const { height, radius, kind } = tree
    let share = 0, count = 0
    for (let h = .15; h < .9; h += .05) for (let a = -7; a < 7; a += .37) {
      const r = m.skinAt(tree, h * height, a), rough = radius * m.outline(kind, h)
      assert.ok(r > .3 * rough && r < 1.4 * rough, `${name}: ${r} against ${rough} at ${h}`)
      assert.ok(Math.abs(r - m.skinAt(tree, h * height, a + 2 * Math.PI)) < 1e-6, name)
      assert.ok(Math.abs(r - m.skinAt(tree, h * height, a + .001)) < .01 * radius, name)
      share += r / rough
      count++
    }
    assert.ok(share / count > .8 && share / count < 1.02, `${name}: ${share / count}`)
  })
})

test('hooks are on twigs near the outside, spread out, with air below them', () => {
  each((tree, name) => {
    const list = m.hooks(tree, .11, 90), { height } = tree
    assert.equal(list.length, 90, name)
    assert.deepEqual(list.slice(0, 40), m.hooks(tree, .11, 40), name)
    assert.notDeepEqual(list.slice(0, 5), m.hooks(tree, .37, 5), name)
    for (const { at, out, bough, room } of list) {
      assert.ok(away(at) > .4 * bough.length && at[1] > .8 * tree.skirt && at[1] < .95 * height, name)
      assert.ok(Math.abs(out[0] * at[2] - out[2] * at[0]) < 1e-6 && out[0] * at[0] + out[2] * at[2] > 0, name)
      assert.ok(room >= 0 && room <= at[1], name)
    }
    const rooms = list.map(({ room }) => room / height).sort((a, b) => a - b)
    assert.ok(rooms[45] > .035, `${name}: ${rooms[45]}`)
    const near = list.map(({ at }, i) => Math.min(...list.map((other, j) => i === j ? 9 : Math.hypot(...at.map((v, k) => v - other.at[k])))))
    assert.ok(Math.min(...near) > .012 * height, `${name}: ${Math.min(...near) / height}`)
  })
})

test('it is dark at the trunk and light outside, and snow lies thicker on more twigs the more there is', () => {
  const mean = (list) => list.reduce((sum, x) => sum + x, 0) / list.length
  for (const kind of m.xmasKinds) for (const height of [1.2, 4.2]) {
    const tree = grow(kind, height), forks = m.forksOf(tree, 0, .75), shade = m.shade(tree, forks), name = `${kind}, ${height} m`
    // Light at the ends of all shoots between two shares of the way to the skin.
    const light = (from, to) => mean(forks.flatMap(({ row: [x, y, z, long, ax, , az, , , , end] }) => {
      const out = [x + ax * long, y, z + az * long], share = away(out) / m.skinAt(tree, y, Math.atan2(out[2], out[0]))
      return y < .7 * height && share >= from && share < to ? [end] : []
    }))
    assert.ok(light(0, .4) < .5 * light(.8, 2), `${name}: ${light(0, .4)} inside, ${light(.8, 2)} outside`)
    const [none, dusting, half, all] = [0, .25, .6, 1].map((snow) => m.padsOf(tree, 0, snow, shade)), thick = (pads) => mean(pads.map((row) => row[13]))
    assert.equal(none.length, 0, name)
    assert.ok(dusting.length < .15 * half.length && half.length < all.length, `${name}: ${[dusting, half, all].map((pads) => pads.length)}`)
    assert.ok(thick(all) > 1.3 * thick(half), `${name}: ${thick(half)}, ${thick(all)}`)
    for (const row of all) assert.ok(Math.abs(row[9] - row[1]) < Math.hypot(row[8] - row[0], row[10] - row[2]) + .02 * height, `${name}: snow on a steep twig`)
  }
})
