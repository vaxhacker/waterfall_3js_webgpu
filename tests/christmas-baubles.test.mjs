import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { baubles, dress, themeColors } from './packages/waterfall-core/src/gpu/christmas/baubles'
      export { growTree } from './packages/waterfall-core/src/gpu/christmas/sites'
      export { skinAt } from './packages/waterfall-core/src/gpu/christmas/shape'
      export { xmasKinds, xmasThemes } from './packages/waterfall-core/src/sim/christmas'
      export { preset } from './packages/waterfall-core/src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const r = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const base = r.preset(0)
/** A tree with its settings, on level ground or on a slope. */
function dressed(patch = {}, height = 4.2, ground = () => 0) {
  const s = { ...base, ...patch }, tree = r.growTree(s, 0, { height, turn: 0 }, 0, 0, 0, ground)
  return { s, tree, hung: r.dress(tree, s) }
}
const reach = ({ at }) => Math.hypot(at[0], at[2])

test('a tree carries as many baubles and small ornaments as asked for', () => {
  for (const [xmasBaubles, xmasFigures] of [[0, 0], [1, 0], [0, 1], [90, 28], [200, 80]]) {
    const { hung } = dressed({ xmasBaubles, xmasFigures })
    assert.equal(hung.filter(({ figure }) => !figure).length, xmasBaubles)
    assert.equal(hung.filter(({ figure }) => figure).length, xmasFigures)
  }
})

test('nothing lies in the ground, cuts the trunk or stands off the tree, for every kind, height and size', () => {
  const slope = (x, z) => .12 * x - .08 * z
  for (const xmasKind of r.xmasKinds) for (const height of [1.2, 4.2, 9]) for (const xmasBaubleSize of [.5, 2]) {
    const { tree, hung } = dressed({ xmasKind, xmasBaubleSize, xmasBaubles: 160, xmasFigures: 60 }, height, slope)
    for (const one of hung) {
      const { at: [x, y, z], low, wide } = one, name = `${xmasKind} ${height} m, ×${xmasBaubleSize}: ${one.figure?.name ?? 'glass'}`
      assert.ok(y - low > slope(x, z), `${name} in the ground`)
      assert.ok(reach(one) - wide > tree.trunk * (1 - .9 * (y - low) / height), `${name} in the trunk`)
      assert.ok(reach(one) < 1.25 * r.skinAt(tree, y, Math.atan2(z, x)) + .06 * height, `${name} off the tree`)
      assert.ok(y < height, `${name} above the tip`)
    }
  }
})

test('they cover the tree on every side, large ones below and small ones above', () => {
  const { tree, hung } = dressed(), glass = hung.filter(({ figure }) => !figure)
  const sides = Array.from({ length: 6 }, (_, i) => glass.filter(({ at }) => Math.floor((Math.atan2(at[2], at[0]) / (2 * Math.PI) + 1) * 6) % 6 === i).length)
  assert.ok(Math.min(...sides) > .45 * glass.length / 6, `sides ${sides}`)
  const mean = (list) => list.reduce((sum, { size }) => sum + size, 0) / list.length
  const low = glass.filter(({ at }) => at[1] < .35 * tree.height), high = glass.filter(({ at }) => at[1] > .6 * tree.height)
  assert.ok(low.length > 10 && high.length > 5)
  assert.ok(mean(low) > 1.25 * mean(high))
})

test('hardly any are buried in the needles', () => {
  for (const xmasKind of r.xmasKinds) for (const height of [4.2, 7]) {
    const { tree, hung } = dressed({ xmasKind }, height)
    const buried = hung.filter((one) => reach(one) < .85 * r.skinAt(tree, one.at[1], Math.atan2(one.at[2], one.at[0]))).length
    assert.ok(buried <= .08 * hung.length, `${xmasKind} ${height} m: ${buried} of ${hung.length}`)
  }
})

test('hardly any two hang inside one another', () => {
  const { hung } = dressed()
  let inside = 0
  for (const [i, a] of hung.entries()) for (const b of hung.slice(0, i)) {
    const y = Math.abs(a.at[1] - .5 * (a.neck + a.low) - b.at[1] + .5 * (b.neck + b.low))
    if (Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]) < .8 * (a.wide + b.wide) && y < .4 * (a.low - a.neck + b.low - b.neck)) inside++
  }
  assert.ok(inside <= .04 * hung.length, `${inside} of ${hung.length}`)
})

test('the shine goes from matte and glitter to all mirror glass, and changes nothing else', () => {
  const [matte, mixed, bright] = [0, .5, 1].map((xmasShine) => dressed({ xmasShine }).hung.filter(({ figure }) => !figure))
  const mirrors = (list) => list.filter(({ finish }) => finish < .3).length / list.length
  assert.equal(mirrors(matte), 0)
  assert.ok(mirrors(mixed) > .3 && mirrors(mixed) < .7)
  assert.equal(mirrors(bright), 1)
  assert.deepEqual(matte.map(({ at, size }) => [at, size]), bright.map(({ at, size }) => [at, size]))
})

test('every theme has colors of its own and small ornaments of several kinds', () => {
  assert.deepEqual(Object.keys(r.themeColors), [...r.xmasThemes])
  const sets = r.xmasThemes.map((xmasTheme) => {
    for (const color of r.themeColors[xmasTheme]) assert.ok(color.every((c) => c > 0 && c <= 1))
    return [...new Set(dressed({ xmasTheme }).hung.flatMap(({ figure }) => figure ? [figure.name] : []))].sort()
  })
  assert.ok(sets.every((names) => names.length >= 3))
  assert.equal(new Set(sets.map(String)).size, sets.length)
})

test('no ball looks like an eye: a dent holds bright foil and never sits in a white ball', () => {
  for (const xmasTheme of r.xmasThemes) {
    const dented = [2.4, 4.2, 6].flatMap((height) => dressed({ xmasTheme }, height).hung.filter(({ figure, kind }) => !figure && kind === 3))
    assert.ok(dented.length > 3, xmasTheme)
    for (const { paint, accent } of dented) {
      assert.ok(Math.min(...paint) < .6, `${xmasTheme}: white around a dent`)
      assert.ok(.2126 * accent[0] + .7152 * accent[1] + .0722 * accent[2] > .65, `${xmasTheme}: dark in a dent`)
    }
  }
})

test('one look stays far below 1500 instances, and small on screen means few triangles', () => {
  const { s, tree } = dressed({ xmasBaubles: 200, xmasFigures: 80 }), part = r.baubles.create()
  part.grow([tree], s)
  const look = (pixels, view = 'camera') => {
    let instances = 0, triangles = 0
    part.aim(tree, 0, { view, pixels, level: 2 }, (pass, mesh, row) => {
      assert.equal(row.length, 4 * r.baubles.passes[pass].rows)
      assert.ok(row.every(Number.isFinite))
      instances++
      triangles += 2 * ('quads' in mesh ? mesh.quads : mesh.grid[0] * mesh.grid[1])
    })
    return { instances, triangles }
  }
  for (const pixels of [20, 100, 400, 2000]) assert.ok(look(pixels).instances <= 560)
  assert.ok(look(100).triangles < 90_000, `${look(100).triangles} triangles far away`)
  assert.ok(look(60, 'sun').triangles < 90_000)
})
