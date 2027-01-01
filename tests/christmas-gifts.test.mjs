import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/gpu/christmas/heap'
      export * from './packages/waterfall-core/src/gpu/christmas/skirt'
      export * from './packages/waterfall-core/src/gpu/christmas/train'
      export { ChristmasTrees } from './packages/waterfall-core/src/gpu/christmas/trees'
      export { growTree } from './packages/waterfall-core/src/gpu/christmas/sites'
      export { defaults } from './packages/waterfall-core/src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const r = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const grounds = {
  flat: () => 0,
  sloped: (x, z) => .27 * x - .16 * z,
  stepped: (x) => .22 * Math.round(x / .8),
  cliff: (x, z) => z > .9 ? -3 : x > 1 ? 2.4 : .05 * Math.sin(9 * x) * Math.cos(7 * z),
}
const settings = { xmasKind: 'Nordmann fir', xmasWidth: 1 }
function footOf(ground, height, slot = 0) {
  const tree = r.growTree(settings, slot, { height, turn: 0 }, 0, 1, 0, ground), field = r.groundOf(tree), skirt = r.laySkirt(tree, field, -.96), floor = r.floorOf(field, skirt)
  return { tree, field, skirt, floor, gifts: r.layGifts(tree, { floor, air: -.96, stand: r.standReach(tree) * (skirt ? .6 : 1) }) }
}
const cases = Object.entries(grounds).flatMap(([name, ground]) => [1.2, 2.4, 4.2, 9].map((height, slot) => ({ name: `${name} ground, ${height} m`, ...footOf(ground, height, slot) })))
/** The trunk as a square post that turns one side to a present. */
const trunkBehind = ({ side }, { trunk }) => ({ at: [0, -2, 0], up: [0, 1, 0], side, wide: 2 * trunk, deep: 2 * trunk, tall: 4 })
/** The underside of a present, as a grid of points. */
function underside({ at, up, side, wide, deep }) {
  const front = r.cross(side, up), points = []
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) points.push(at.map((c, k) => c + side[k] * wide * i / 4 + front[k] * deep * j / 4))
  return points
}

test('no present cuts into another one or into the trunk', () => {
  for (const { name, gifts, tree } of cases) for (const [i, gift] of gifts.entries()) {
    for (let k = 0; k < i; k++) assert.ok(r.giftGap(gift, gifts[k]) > 0, `${name}: ${k} and ${i}, ${r.giftGap(gift, gifts[k])}`)
    const trunk = { at: [0, 0, 0], up: [0, 1, 0], side: [1, 0, 0], wide: 2 * tree.trunk, deep: 2 * tree.trunk, tall: 2 }
    if (gift.rest !== -1 || gift.on !== 'lean') assert.ok(r.giftGap(gift, trunk) > 0, `${name}: ${i} stands in the trunk`)
  }
})

test('every present rests on something', () => {
  for (const { name, gifts, floor, tree } of cases) for (const [i, gift] of gifts.entries()) {
    const over = underside(gift).map(([x, y, z]) => y - r.heightIn(floor, x, z)), least = Math.min(...over)
    if (gift.on === 'floor') {
      assert.ok(least > -.025 && least < .012, `${name}: ${i} lies ${least} over the ground`)
      assert.ok(Math.max(...over) < .075, `${name}: ${i} hangs ${Math.max(...over)} over a hollow`)
    } else if (gift.on === 'gift') {
      const under = gifts[gift.rest], front = r.cross(under.side, under.up)
      for (const p of underside(gift)) {
        const d = p.map((c, k) => c - under.at[k]), dot = (a) => d[0] * a[0] + d[1] * a[1] + d[2] * a[2]
        assert.ok(Math.abs(dot(under.up) - under.tall) < .002, `${name}: ${i} floats over ${gift.rest}`)
        assert.ok(Math.abs(dot(under.side)) < under.wide / 2 && Math.abs(dot(front)) < under.deep / 2, `${name}: ${i} hangs over the edge of ${gift.rest}`)
      }
    } else {
      assert.ok(least > -.025 && least < .012, `${name}: the foot of ${i} is ${least} over the ground`)
      const back = gift.rest < 0 ? trunkBehind(gift, tree) : gifts[gift.rest], air = r.giftGap(gift, back)
      assert.ok(air > 0 && air < .005, `${name}: ${i} is ${air} from what it leans on`)
    }
  }
})

test('good ground carries nearly all of them, in every way', () => {
  for (const { name, gifts, tree } of cases) {
    if (name.startsWith('flat')) assert.ok(gifts.length >= (tree.height > 2 ? 26 : 18), `${name}: ${gifts.length}`)
    assert.ok(gifts.length >= 5, `${name}: ${gifts.length}`)
  }
  const [one] = cases.filter(({ name }) => name === 'flat ground, 4.2 m')
  for (const way of ['floor', 'gift', 'lean']) assert.ok(one.gifts.some(({ on }) => on === way), way)
})

test('the skirt lies on the ground, and steep ground has none', () => {
  for (const { name, skirt, field } of cases) {
    if (!skirt) { assert.ok(!name.startsWith('flat') && !name.startsWith('sloped'), name); continue }
    for (let k = 0; k < skirt.out.length; k++) {
      const a = 2 * Math.PI * (k % skirt.columns) / skirt.columns, y = r.heightIn(field, skirt.out[k] * Math.cos(a), skirt.out[k] * Math.sin(a))
      assert.ok(skirt.up[k] > y, `${name}: the ground comes through`)
    }
  }
  assert.equal(footOf((x, z) => 1.6 * x + z, 3).skirt, undefined)
})

test('presents stay out of the pool', () => {
  const { gifts, tree } = footOf((x, z) => -.5 * z, 4.2)
  for (const { at } of gifts) assert.ok(tree.y + at[1] > 0)
})

test('the track is gentle, clear of the ground, and presents leave it free', () => {
  for (const { name, tree, floor, skirt } of cases) {
    const crest = r.crests(floor), [track] = r.tracksOf(tree, crest), at = (k) => 2 * Math.PI * k / 180
    if (name.startsWith('flat')) assert.ok(track, `${name} carries a train`)
    if (!track) continue
    let before = r.trackHeight(track, 0)
    for (let k = 1; k <= 180; k++) {
      const y = r.trackHeight(track, at(k))
      assert.ok(y > r.underTrack(crest, track, at(k)) - .02, `${name}: the track dips into the ground`)
      assert.ok(Math.abs(y - before) < .4 * track.radius * at(1), `${name}: too steep`)
      assert.ok(y - r.underTrack(crest, track, at(k)) < .6 * tree.radius, `${name}: too tall a trestle`)
      before = y
    }
    // Every train is back where it began when its clock starts again.
    const laps = r.lap * track.wide / (2 * Math.PI * track.radius)
    assert.ok(Math.abs(laps - Math.round(laps)) < 1e-6, name)
    const gifts = r.layGifts(tree, { floor, air: -.96, stand: r.standReach(tree) * (skirt ? .6 : 1), track })
    assert.ok(gifts.length >= 5, `${name}: ${gifts.length} presents beside the track`)
    for (const gift of gifts) {
      const front = r.cross(gift.side, gift.up), out = []
      for (const a of [-.5, 0, .5]) for (const b of [-.5, 0, .5]) for (const c of [0, 1]) out.push(Math.hypot(...[0, 2].map((k) => gift.at[k] + gift.side[k] * gift.wide * a + front[k] * gift.deep * b + gift.up[k] * gift.tall * c - track[k ? 'z' : 'x'])))
      assert.ok(Math.max(...out) < track.radius - .6 * track.wide || Math.min(...out) > track.radius + .6 * track.wide, `${name}: a present stands on the track`)
    }
  }
})

test('the heap grows again when the train goes on or off, not when it goes faster', () => {
  globalThis.GPUBufferUsage ??= { UNIFORM: 64, COPY_DST: 8, VERTEX: 32, INDEX: 16 }
  const device = { createBuffer: () => ({ destroy() {} }), createBindGroup: () => ({}), queue: { writeBuffer() {} } }
  const trees = new r.ChristmasTrees(device, {}), run = (xmasTrain, time) => { trees.update({ ...r.defaults, xmasTrain }, time, true); return trees.revision }
  trees.stand([r.growTree({ ...r.defaults }, 0, { height: 2.4, turn: 0 }, 0, 1, 0, grounds.flat)])
  const still = run(0, 0), on = run(.1, .02)
  assert.ok(on > still)
  for (const [i, speed] of [.2, .5, 1, .01].entries()) assert.equal(run(speed, .1 * i + .1), on, `at ${speed}`)
  assert.ok(run(0, 1) > on)
})
