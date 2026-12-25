import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export { deerHead, headUniforms, restingHead } from './src/gpu/deer-head'
      export { curve, headForm } from './src/gpu/deer-head-forms'
      export { antlers, antlerPoints } from './src/gpu/deer-antlers'
      export { limbsOf, rackOf, wholeRack } from './src/gpu/deer-antler-limbs'
      export { antlersOf } from './src/gpu/deer-antler-kinds'
      export { defaults } from './src/sim/settings'
      export { DeerMesh, deerStride, Form } from './src/gpu/deer-form'
      export { bodyForms } from './src/gpu/deer-body'
      export { rigOf } from './src/gpu/deer-rig'
      export { deerRoles } from './src/sim/placed-deer'
      export { deerKinds } from './src/sim/deer'`, resolveDir: process.cwd(),
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const animals = m.deerKinds.flatMap((kind) => m.deerRoles.map((role) => ({ kind, role })))
const nameOf = ({ kind, role }) => `${kind}, ${role}`

/** Places, normals and numbers of a mesh whose vertices start with both. */
function read({ vertices, indices }, stride) {
  const view = new DataView(vertices), count = vertices.byteLength / stride
  const at = (i) => [0, 4, 8].map((o) => view.getFloat32(i * stride + o, true))
  const normal = (i) => [12, 14, 16].map((o) => view.getInt16(i * stride + o, true) / 32767)
  return { view, count, at, normal, indices }
}
const minus = (a, b) => a.map((x, i) => x - b[i])
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0)

/** The part of the skin, by area, whose normals point out of its own faces. */
function facing({ at, normal, indices }) {
  let right = 0, all = 0
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3), n = cross(minus(at(b), at(a)), minus(at(c), at(a))), area = Math.hypot(...n)
    all += area
    if (dot(n, normal(a)) + dot(n, normal(b)) + dot(n, normal(c)) > 0) right += area
  }
  return right / all
}

for (const animal of animals)
  test(`the head of a deer is whole and fits its neck: ${nameOf(animal)}`, () => {
    const form = m.headForm(animal), rig = m.rigOf(animal), mesh = m.deerHead(form, 0), skin = read(mesh, 48)
    assert.equal(mesh.hairs.byteLength, 0, 'far away there are no hairs')
    assert.ok(mesh.indices.every((i) => i < skin.count))
    const points = Array.from({ length: skin.count }, (_, i) => skin.at(i))
    assert.ok(points.flat().every(Number.isFinite))
    const reach = (axis, pick) => pick(...points.map((p) => p[axis]))
    // The rig measures a skull from its back, a little behind the atlas.
    assert.ok(Math.abs(reach(2, Math.max) / rig.skull - 1) < 0.06, `nose at ${reach(2, Math.max)} of ${rig.skull}`)
    assert.ok(Math.abs(reach(0, Math.max) + reach(0, Math.min)) < 1e-6, 'both halves are alike')
    assert.ok(facing(skin) > 0.995, `${facing(skin)} of the skin faces outwards`)
    // The nostrils are at the nose.
    const { at, length } = form.nose, nostril = points.filter((_, i) => skin.view.getUint8(48 * i + 28) === 5)
    const far = Math.max(...nostril.map(([x, y, z]) => Math.hypot(1000 * Math.abs(x) - at[0], 1000 * y - at[1], 1000 * z - at[2])))
    assert.ok(nostril.length && far < 5 * length, `a nostril reaches ${far} mm`)
    // The last row lies just under the skin of the neck, so that no edge stands up.
    const neck = new m.Form(m.bodyForms(animal))
    for (const point of form.net.at(-1)) {
      const p = point.map((x, i) => x / 1000 + rig.at.head[i]), deep = -1000 * neck.distance(...p, neck.near(...p, .05))
      assert.ok(deep > 0.4 && deep < 1.2, `the edge lies ${deep.toFixed(2)} mm under the neck`)
    }
  })

test('a curve keeps its last value past its end', () => {
  const line = [[0, 3], [10, 7], [20, 9]]
  for (const [x, y] of [[-5, 3], [0, 3], [10, 7], [20, 9], [20.5, 9]]) assert.ok(Math.abs(m.curve(line, x) - y) < 1e-9, `${m.curve(line, x)} at ${x}`)
})

test('a fawn is no small doe, and a stag no large one', () => {
  const measure = (kind, role) => {
    const { eye, net, ear } = m.headForm({ kind, role }), long = Math.max(...net[0].map((p) => p[2]))
    return { eye: eye.radius / long, muzzle: (long - eye.at[2]) / long, ear: ear.length / long }
  }
  for (const kind of m.deerKinds) {
    const fawn = measure(kind, 'fawn'), doe = measure(kind, 'female'), male = measure(kind, 'male')
    assert.ok(fawn.eye > 1.2 * doe.eye && doe.eye >= male.eye, kind)
    assert.ok(fawn.muzzle < doe.muzzle - 0.02, kind)
  }
  assert.ok(measure('Fallow deer', 'female').muzzle < measure('Red deer', 'female').muzzle)
})

test('hairs grow on the skin and stay as fine as hair', () => {
  const count = 4000, { hairs, ...mesh } = m.deerHead(m.headForm(animals[1]), 1, count), view = new DataView(hairs)
  const skin = read(mesh, 48), cells = new Set(), key = (p) => p.map((x) => Math.round(x / 0.012)).join()
  for (let i = 0; i < skin.count; i++) cells.add(key(skin.at(i)))
  const strands = hairs.byteLength / 32
  assert.ok(strands > count && strands < count + 800, `${strands} with lashes and whiskers`)
  let near = 0
  for (let i = 0; i < strands; i++) {
    const p = [0, 4, 8].map((o) => view.getFloat32(32 * i + o, true)), length = (view.getUint8(32 * i + 27) / 255) ** 2 * 100, width = view.getUint8(32 * i + 31) / 255
    assert.ok(length > 0.5 && length < 60 && width > 0.05 && width < 0.4, `hair ${i} is ${length} by ${width} mm`)
    if (cells.has(key(p))) near++
  }
  assert.ok(near > 0.9 * strands)
})

test('no flap hangs where a head meets its neck', () => {
  for (const animal of animals) {
    const { ring } = m.rigOf(animal), long = Math.hypot(...ring.axis), axis = ring.axis.map((v) => v / long), up = [0, axis[2], -axis[1]]
    for (const row of m.headForm(animal).net.slice(-6, -1)) for (const point of row) {
      const q = minus(point.map((x) => x / 1000), ring.middle), ahead = 1000 * dot(q, axis), high = dot(q, up)
      const out = Math.hypot(q[0], high) * 1000, over = out * (1 - 1 / Math.hypot(q[0] / ring.wide, high / (high > 0 ? ring.nape : ring.throat)))
      if (ahead < 6) assert.ok(over < 3.5, `${nameOf(animal)}: ${over.toFixed(1)} mm over the neck, ${ahead.toFixed(1)} mm before its ring`)
    }
  }
})

test('the hair of a head turns into the hair of its neck', () => {
  for (const animal of animals) {
    const { ring } = m.rigOf(animal), long = Math.hypot(...ring.axis), axis = ring.axis.map((v) => v / long), { view, count, at } = read(m.deerHead(m.headForm(animal), 1), 48)
    for (let i = 0; i < count; i++) {
      const ahead = dot(minus(at(i), ring.middle), axis), lie = [20, 22, 24].map((o) => view.getInt16(i * 48 + o, true) / 32767)
      if (ahead > .008 || view.getUint8(i * 48 + 29) !== 0) continue
      assert.ok(dot(lie, axis) < -.97 * Math.hypot(...lie), `${nameOf(animal)}: hair turns aside ${(1000 * ahead).toFixed(1)} mm before the neck`)
    }
  }
})

test('the same deer always gets the same head', () => {
  const [a, b] = [0, 1].map(() => m.deerHead(m.headForm(animals[1]), 1, 500))
  assert.deepEqual(new Uint8Array(a.hairs), new Uint8Array(b.hairs))
  assert.deepEqual(new Uint8Array(a.vertices), new Uint8Array(b.vertices))
})

test('a resting head has open eyes, a shut mouth and finite numbers', () => {
  const { gaze, lids, jaw } = m.restingHead
  assert.deepEqual([...gaze, ...lids, jaw], [0, 0, 0, 0, 0, 0, 0])
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
  for (const animal of animals) {
    const numbers = m.headUniforms(m.headForm(animal), identity, m.restingHead)
    assert.equal(numbers.length, 56)
    assert.ok(numbers.every(Number.isFinite))
  }
})

const grow = (animal, age, seed = 0.3, level = 1, rack = {}) => {
  const mesh = new m.DeerMesh()
  m.antlers(animal, { ...m.wholeRack, age, ...rack }, seed, level, mesh)
  return read(mesh.done(), m.deerStride)
}
const reachOf = ({ count, at }, pick) => Array.from({ length: count }, (_, i) => pick(at(i))).reduce((a, b) => Math.max(a, b), -Infinity)

for (const kind of m.deerKinds)
  test(`antlers grow with age and no two are alike: ${kind}`, () => {
    const stag = { kind, role: 'male' }
    assert.equal(grow(stag, 0).count, 0, 'shed')
    const ages = [0.1, 0.3, 0.6, 1].map((age) => grow(stag, age))
    for (const mesh of ages) {
      assert.ok(mesh.indices.every((i) => i < mesh.count))
      assert.ok(facing(mesh) > 0.97, `${facing(mesh)} faces outwards`)
    }
    const heights = ages.map((mesh) => reachOf(mesh, (p) => p[1]))
    assert.ok(heights.every((h, i) => !i || h > heights[i - 1]), heights.join())
    assert.ok(ages.every((mesh, i) => !i || mesh.count > ages[i - 1].count), 'older antlers have more points')
    // Left and right differ a little, and so do two animals.
    const full = ages.at(-1), left = reachOf(full, (p) => p[0]), right = reachOf(full, (p) => -p[0])
    assert.ok(Math.abs(left - right) > 1e-4 && Math.abs(left / right - 1) < 0.15, `${left} and ${right}`)
    assert.notEqual(left, reachOf(grow(stag, 1, 0.8), (p) => p[0]))
    assert.ok(grow(stag, 1, 0.3, 3).indices.length < 0.1 * grow(stag, 1, 0.3, 0).indices.length)
  })

for (const kind of m.deerKinds)
  test(`the antlers stand clear of the ears: ${kind}`, () => {
    const stag = { kind, role: 'male' }, atlas = m.rigOf(stag).at.head
    const { view, count, at } = read(m.deerHead(m.headForm(stag), 1, 0), 48), ears = []
    // The outer half of an ear, on the side of the left antler.
    for (let i = 0; i < count; i++) if (view.getUint8(48 * i + 28) === 1 && view.getUint8(48 * i + 30) > 110 && at(i)[0] > 0) ears.push(at(i))
    for (const age of [0.3, 1]) {
      const horn = grow(stag, age), points = Array.from({ length: horn.count }, (_, i) => minus(horn.at(i), atlas)).filter(([x]) => x > 0)
      const gap = Math.min(...points.map((p) => Math.min(...ears.map((ear) => Math.hypot(...minus(p, ear))))))
      assert.ok(ears.length && gap > 0.003, `${gap} m at age ${age}`)
    }
  })

/** The shape sliders at both ends, and mixtures of them. */
const shapes = [
  { points: 0 }, { points: 2 }, { spread: .5 }, { spread: 1.6 }, { thick: .5 }, { thick: 1.6 }, { long: .3 }, { long: 1.8 }, { curve: 0 }, { curve: 1.4 }, { uneven: 0 }, { uneven: 4 },
  { points: 2, spread: .5, thick: 1.6, long: 1.8, curve: 1.4, uneven: 4 }, { points: 2, spread: 1.6, thick: 1.6, long: 1.8, curve: 0, uneven: 4, velvet: 1 }, { spread: .5, long: 1.8, curve: 1.4 }, { spread: .5, long: 1.8, uneven: 4 },
]
for (const kind of m.deerKinds)
  test(`antlers of every shape stay off the head and each other: ${kind}`, () => {
    const stag = { kind, role: 'male' }, atlas = m.rigOf(stag).at.head, head = read(m.deerHead(m.headForm(stag), 0), 48)
    const skin = Array.from({ length: head.count }, (_, i) => ({ p: head.at(i), n: head.normal(i) }))
    for (const shape of shapes) for (const age of [.35, 1]) {
      const horn = grow(stag, age, .3, 3, shape), name = `${JSON.stringify(shape)} at age ${age}`
      for (const side of [1, -1]) for (const [x] of m.antlerPoints(stag, { ...m.wholeRack, ...shape, age }, .3, side).all) assert.ok(x * side > .004, `${name}: ${(1000 * x).toFixed()} mm on side ${side}`)
      for (let i = 0; i < horn.count; i++) {
        // Down at its burr an antler stands in the hair.
        const own = horn.view.getFloat32(m.deerStride * i + 36, true), p = minus(horn.at(i), atlas)
        assert.ok(p.every(Number.isFinite), name)
        if (own < .07) continue
        let far = .03, near
        for (const q of skin) if (Math.abs(p[1] - q.p[1]) < far) {
          const d = Math.hypot(...minus(p, q.p))
          if (d < far) [far, near] = [d, q]
        }
        if (near) assert.ok(dot(minus(p, near.p), near.n) > 0, `${name}: ${(1000 * far).toFixed()} mm in the head at ${p.map((x) => (100 * x).toFixed(1))}, ${(100 * own).toFixed()} cm from the burr`)
      }
    }
  })

test('no antler jumps while a slider moves', () => {
  const ends = { age: [.02, 1], points: [0, 2], spread: [.5, 1.6], thick: [.5, 1.6], long: [.3, 1.8], curve: [0, 1.4], uneven: [0, 4], velvet: [0, 1] }
  for (const kind of m.deerKinds) for (const [key, [low, high]] of Object.entries(ends)) {
    const last = new Map()
    for (let i = 0; i <= 250; i++) {
      const value = low + (high - low) * i / 250
      for (const limb of m.limbsOf(m.antlersOf[kind], { ...m.wholeRack, [key]: value }, .3, 1, 1.1, 1.1)) {
        const end = limb.middle.at(-1), was = last.get(limb.key)
        // Centimetres. A new point starts inside its beam.
        const moved = was ? Math.hypot(...minus(end, was)) : i && limb.s.at(-1)
        assert.ok(moved < 3, `${kind}: limb ${limb.key} moves ${moved.toFixed(2)} cm at ${key} ${value.toFixed(3)}`)
        last.set(limb.key, end)
      }
    }
  }
})

test('the sliders at rest give the natural antlers of a kind', () => {
  assert.deepEqual(m.rackOf({ ...m.defaults, deerAntlers: 1, deerVelvet: 0 }), m.wholeRack)
})

test('no extra points at zero and both sides match when unevenness is off', () => {
  for (const kind of m.deerKinds) {
    const stag = { kind, role: 'male' }
    for (const side of [1, -1]) {
      const rack = { ...m.wholeRack, points: 0, uneven: 4 }
      assert.equal(m.limbsOf(m.antlersOf[kind], rack, .3, side, 1, 2).length, 1, kind)
    }
    const { count, at } = grow(stag, 1, .3, 2, { uneven: 0 })
    for (let i = 0; i < count / 2; i++) {
      const [x, y, z] = at(i)
      assert.deepEqual(at(i + count / 2), [-x, y, z], kind)
    }
  }
})
