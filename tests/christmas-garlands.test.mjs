import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { xmasGarlands, xmasKinds, xmasToppers } from './packages/waterfall-core/src/sim/christmas'
      export { preset } from './packages/waterfall-core/src/sim/settings'
      export { cutLine, garlandLine, garlands, lengthOf } from './packages/waterfall-core/src/gpu/christmas/garlands'
      export { pieceRows } from './packages/waterfall-core/src/gpu/christmas/passes'
      export { bowLines, topper, topperSize } from './packages/waterfall-core/src/gpu/christmas/topper'
      export { skinAt } from './packages/waterfall-core/src/gpu/christmas/shape'
      export { growTree } from './packages/waterfall-core/src/gpu/christmas/sites'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const r = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const base = r.preset(0), tree = (height = 4.2, patch = {}, slot = 0) => r.growTree({ ...base, ...patch }, slot, { height, turn: 0 }, 0, 0, 0, () => 0)
const kinds = r.xmasGarlands.filter((kind) => kind !== 'None')
/** All that one part draws of a tree. */
const drawn = (part, s, one, sight = {}) => {
  const grown = part.create(), list = []
  grown.grow([one], s)
  grown.aim(one, 0, { view: 'camera', pixels: 200, level: 2, ...sight }, (pass, mesh, row) => list.push({ pass, mesh, row }))
  return list
}

test('a garland lies on the foliage and goes around as often as it is told', () => {
  for (const xmasKind of r.xmasKinds) for (const height of [1.2, 4.2, 9]) for (const kind of kinds) for (const turns of [1, 6, 12]) {
    const one = tree(height, { xmasKind }), line = r.garlandLine(one, turns, kind)
    let around = 0, worst = 0
    for (const [i, { at: [x, y, z] }] of line.entries()) {
      assert.ok(y > .5 * one.skirt && y < .96 * height, `${xmasKind} ${height} ${kind}: ${y}`)
      if (i) {
        const [px, , pz] = line[i - 1].at, d = Math.atan2(z, x) - Math.atan2(pz, px)
        around += Math.atan2(Math.sin(d), Math.cos(d))
      }
      // Only the ends go into the tree.
      if (i && i < line.length - 1) worst = Math.max(worst, Math.abs(Math.hypot(x, z) - r.skinAt(one, y, Math.atan2(z, x))) / one.radius)
    }
    assert.ok(worst < .24, `${xmasKind} ${height} ${kind} ${turns}: ${worst} from the skin`)
    assert.ok(Math.abs(around / 2 / Math.PI - turns) < .12, `${around / 2 / Math.PI} turns for ${turns}`)
  }
  assert.deepEqual(r.garlandLine(tree(), 0, 'Beads'), [])
  assert.deepEqual(r.garlandLine(tree(), 6, 'None'), [])
})

test('every swag sinks between its ends, and falls in steeper lines near the top', () => {
  for (const height of [1.2, 4.2, 9]) for (const kind of kinds) {
    const one = tree(height), line = r.garlandLine(one, 6, kind), swags = line.at(-1).swag, slopes = []
    let low = 0, level = 0
    for (let swag = 1; swag < swags; swag++) {
      const marks = line.filter((mark) => mark.swag === swag).map(({ at }) => at), first = marks[0], next = line.find((mark) => mark.swag === swag + 1).at
      const far = r.lengthOf([{ at: first }, { at: next }]), middle = marks[Math.floor(marks.length / 2)]
      assert.ok(middle[1] < .5 * (first[1] + next[1]) - .03 * far, `${height} ${kind} ${swag} of ${swags}`)
      slopes.push((next[1] - first[1]) / far)
      if (first[1] > .5 * height) continue
      level++
      low += Math.min(...marks.map(([, y]) => y)) < Math.min(first[1], next[1]) - .002 * height
    }
    assert.ok(low > .85 * level, `${height} ${kind}: ${low} of ${level}`)
    const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length, half = Math.floor(slopes.length / 2)
    assert.ok(mean(slopes.slice(half)) > 1.4 * mean(slopes.slice(0, half)))
  }
})

test('the rounds are even: no sharp corners and no sudden climbs', () => {
  for (const xmasKind of r.xmasKinds) for (const height of [1.2, 4.2, 9]) {
    const line = r.garlandLine(tree(height, { xmasKind }), 6, 'Beads').slice(1, -1).map(({ at }) => at), bends = [], climbs = []
    for (let i = 1; i < line.length - 1; i++) {
      const [a, b, c] = [line[i - 1], line[i], line[i + 1]], p = b.map((v, k) => v - a[k]), q = c.map((v, k) => v - b[k])
      bends.push(Math.acos(Math.min(1, (p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) / Math.hypot(...p) / Math.hypot(...q))) * 180 / Math.PI)
      if (b[1] < .6 * height) climbs.push(Math.abs(q[1]) / Math.hypot(...q))
    }
    assert.ok(Math.max(...bends) < 50, `${xmasKind} ${height}: a corner of ${Math.max(...bends)} degrees`)
    assert.ok(Math.max(...climbs) < .75, `${xmasKind} ${height}: a climb of ${Math.max(...climbs)}`)
  }
})

test('pieces are of one length and stay within the budget', () => {
  const line = r.garlandLine(tree(), 6, 'Beads'), cuts = r.cutLine(line, 200)
  assert.equal(cuts.length, 201)
  assert.ok(Math.abs(cuts.at(-1).far - r.lengthOf(line)) < 1e-6)
  for (const xmasGarland of kinds) for (const height of [1.2, 9]) {
    const list = drawn(r.garlands, { ...base, xmasGarland, xmasGarlands: 12 }, tree(height))
    assert.ok(list.length > 40 && list.length <= 1500, `${xmasGarland} ${height}: ${list.length}`)
    assert.ok(list.every(({ row }) => row.length === 4 * r.pieceRows && row.every(Number.isFinite)))
  }
})

test('every topper sits on the tip, in proportion to its tree', () => {
  for (const xmasTopper of r.xmasToppers) {
    const list = drawn(r.topper, { ...base, xmasTopper }, tree())
    assert.equal(list.length > 0, xmasTopper !== 'None', xmasTopper)
    assert.ok(list.every(({ row }) => row.every(Number.isFinite)))
  }
  for (const height of [1.2, 4.2, 9]) {
    const one = tree(height), size = r.topperSize(height, 1), lines = r.bowLines(one, size), knot = lines.at(-1).line
    assert.ok(size / height > .045 && size / height < .075, `${size} on ${height}`)
    for (const { at: [x, y, z] } of knot) assert.ok(Math.hypot(x, z) < .5 * size && y > height - .2 * size && y < height + size)
    // The tails run down over the top boughs and stay on them.
    for (const { line } of lines.filter(({ notch }) => notch)) {
      const [x, y, z] = line.at(-1).at
      assert.ok(y < .86 * height && Math.hypot(x, z) < 1.6 * r.skinAt(one, y, Math.atan2(z, x)) + .1 * size + .02, `${height}: ${y}`)
    }
  }
  assert.equal(r.topperSize(4.2, 2), 2 * r.topperSize(4.2, 1))
})
