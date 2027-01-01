import { compactShader } from '../build/shader-text.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { nativeGpu } from './native-gpu.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { pipelinePlan } from './packages/waterfall-core/src/gpu/pipelines'
      export { basaltGorgeMesh } from './packages/waterfall-core/src/gpu/basalt-gorge'
      export { seatAt } from './packages/waterfall-core/src/sim/basalt-gorge'
      export { prepare } from './packages/waterfall-core/src/gpu/preparation'
      export { bensonBridge, bridgeParts, concrete, masonry, railShade, railVertices } from './packages/waterfall-core/src/gpu/benson-bridge'
      export { gorgeBridgePlace } from './packages/waterfall-core/src/sim/gorge-places'
      export { hasMasonry } from './packages/waterfall-core/src/sim/growth'
      export { presets, preset } from './packages/waterfall-core/src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text', '.webp': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const scene = m.preset(m.presets.findIndex(({ name }) => name === 'Multnomah Falls'))
const place = m.gorgeBridgePlace(scene), { middle } = place, parts = m.bridgeParts

function build3d(light, settings = scene) {
  const faces = []
  m.bensonBridge(settings, (a, b, c, material, shade, normal) => faces.push({ corners: [a, b, c], material, shade, normal }), light)
  return faces
}
const faces = build3d(false), drawn = faces.filter(({ material }) => material === m.concrete), local = ([x, y, z]) => [x - middle.x, y - middle.y, z - middle.z]

/** The drawn rock above and below a place, from the stone of the land itself. */
function rockHeights(near) {
  return (x, z) => near.flatMap(([a, b, c]) => {
    const area = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])
    if (Math.abs(area) < 1e-9) return []
    const u = ((x - a[0]) * (c[2] - a[2]) - (z - a[2]) * (c[0] - a[0])) / area, w = ((b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0])) / area
    return u < 0 || w < 0 || u + w > 1 ? [] : [a[1] + u * (b[1] - a[1]) + w * (c[1] - a[1])]
  })
}
const ground = (() => {
  const { vertices: v, solidCount } = m.prepare(scene), near = []
  for (let i = 0; i < solidCount * 8; i += 24) {
    if (v[i + 6] !== 0.25) continue
    const t = [0, 8, 16].map((k) => local([v[i + k], v[i + k + 1], v[i + k + 2]]))
    if (t.every(([x]) => Math.abs(x) < 1.7) && t.some(([, , z]) => Math.abs(z) < 0.8)) near.push(t)
  }
  const heights = rockHeights(near)
  return (x, z) => Math.max(...heights(x, z))
})()

test('the shader and the mesh have the same sizes', async () => {
  const text = compactShader(await readFile('packages/waterfall-core/src/gpu/benson-bridge.wgsl', 'utf8'))
  const read = (name) => text.match(new RegExp(`const ${name}=(?:vec\\df\\()?([^;)]*)\\)?;`))[1].split(',').map(Number)
  const same = (name, wanted) => {
    const values = read(name)
    assert.equal(values.length, wanted.length)
    for (const [i, v] of values.entries()) assert.ok(Math.abs(v - wanted[i]) < 1e-5, `${name} ${v} and ${wanted[i]}`)
  }
  same('BRIDGE', [middle.x, middle.y, middle.z])
  same('BRIDGE_CONCRETE', [m.concrete])
  same('BRIDGE_STONE', [m.masonry])
  assert.match(text, /const BRIDGE_RAIL=6\.\+26\.\/256\.;/)
  assert.equal(m.railShade, 6 + 26 / 256)
  same('BRIDGE_SLAB', [parts.slab])
  same('BRIDGE_RAILS', [parts.pillars.at[0], parts.pillars.at.at(-1)])
  same('RAIL', [parts.rail.height, parts.rail.middle, parts.rail.half, parts.rail.cap])
  same('RAIL_OPEN', [parts.open.plinth, parts.open.lower, parts.open.upper, parts.open.to])
  // The bays are written out in railBay().
  const bays = text.slice(text.indexOf('fn railBay'), text.indexOf('fn railGaps'))
  for (const [from, to, count] of parts.bays) {
    assert.ok(bays.includes(String(Math.abs(from)).replace(/^0/, '')), `a bay from ${from}`)
    const pitch = (to - from) / count
    assert.ok(pitch > 0.0225 && pitch < 0.0245, `balusters ${pitch.toFixed(4)} m apart`)
    assert.ok(bays.includes(`${count}./${String(+(to - from).toFixed(3)).replace(/^0/, '')}`), `${count} openings`)
  }
  assert.equal(parts.bays[0][2], 16)
  // The rail terminates at pillars. Only the retaining walls continue.
  const { at, half } = parts.pillars
  const [[a, b], [c, d]] = parts.bays
  for (const [i, [from, to]] of [[-d, -c], [a, b], [c, d]].entries()) {
    assert.ok(Math.abs(at[i] + half - from) < 1e-7)
    assert.ok(Math.abs(at[i + 1] - half - to) < 1e-7)
  }
  assert.match(text, /let far=id<30u;/)
  assert.match(text, /let part=\(id\/6u\)%5u;/)
  assert.match(text, /gorgeSample\(q,face,vec2f\(0\.,1\.\),14\.,pixel\)/)
})

test('the scale preserves the deck, barrel arch and precast rail measurements', () => {
  const foot = place.length / 52
  const feet = (distance, expected) => assert.ok(Math.abs(distance / foot - expected) < 1e-6, `${distance / foot} ft, expected ${expected}`)
  feet(place.depth, 7)
  feet(2 * place.half, 45)
  for (const side of [-1, 1]) {
    const anchor = drawn.flatMap(({ corners }) => corners.map(local)).filter(([x]) => Math.abs(x - side * place.half) < 1e-7)
    const underside = place.crown - middle.y - (place.crown - place.spring) * (place.half / place.open) ** 2
    assert.ok(anchor.some(([, y]) => Math.abs(y - underside) < 1e-7), 'the barrel reaches each anchor on the parabola')
  }
  feet(parts.rail.height, 3.5)
  feet(2 * parts.rail.half, 5 / 12)
  feet(parts.pillars.at.at(-1) - parts.pillars.at[0] + 2 * parts.pillars.half, 52)
  const deck = drawn.filter(({ corners, normal }) => normal[1] === 1 && corners.every((p) => Math.abs(local(p)[1]) < 1e-7))
  const across = deck.flatMap(({ corners }) => corners.map((p) => local(p)[2]))
  feet(Math.max(...across) - Math.min(...across), 7)
  const caps = drawn.filter(({ corners }) => corners.some((p) => Math.abs(local(p)[1] - parts.rail.height - parts.pillars.over) < 1e-7))
  assert.equal(caps.length, 4 * 2 * 4, 'four pitched faces on each of eight pillar caps')
  assert.ok(caps.every(({ normal }) => normal[1] > 0.9 && normal[1] < 1))
  // The small outlet on the downstream side stops above the open arch.
  const outlet = drawn.filter(({ normal, shade }) => normal[1] === -1 && shade === 0.13)
  assert.equal(outlet.length, 10)
  for (const { corners } of outlet) for (const [x, y, z] of corners.map(local)) {
    assert.ok(Math.abs(x) < 0.003 && y < -parts.slab && y > place.crown - middle.y && z > 0.07 && z < place.depth / 2)
  }
})

test('every face is whole and uses the bridge materials', () => {
  assert.ok(faces.length > 1500 && faces.length < 8000, `${faces.length} triangles`)
  assert.ok(build3d(true).length < 0.85 * faces.length, 'a phone gets a lighter one')
  for (const { corners, material, shade, normal } of faces) {
    assert.ok(material === m.concrete || material === m.masonry || material === m.railShade)
    for (const v of [corners, shade, normal].flat(3)) assert.ok(Number.isFinite(v))
    const [a, b, c] = corners
    const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i])
    const area = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0])
    assert.ok(area > 1e-12, 'no collapsed triangles where posts meet the arch')
    assert.ok([shade].flat().every((v) => v > 0.1 && v <= 1), `shade ${shade}`)
    assert.ok(Math.abs(Math.hypot(...normal) - 1) < 1e-6)
    const [, y, z] = [0, 1, 2].map((k) => Math.max(...corners.map((p) => Math.abs(local(p)[k])))), x = corners.map((p) => local(p)[0])
    assert.ok(Math.min(...x) > parts.ends[0] - 1e-6 && Math.max(...x) < parts.ends[1] + 1e-6 && y < 0.45 && z < 0.1, `a corner at ${x}, ${y}, ${z}`)
  }
})

test('it is as slim as the real one, and the falls are seen under it', () => {
  const face = (x) => drawn.flatMap(({ corners }) => corners.map(local)).filter((p) => Math.abs(p[0] - x) < 0.02).map((p) => p[1])
  const low = Math.min(...face(0)), high = Math.max(...face(parts.pillars.at[2]))
  assert.ok(Math.abs(low - (place.crown - middle.y)) < 0.002)
  assert.ok(high - low < 0.145 && high > parts.rail.height)
  // From the pool one sees through below the arch, all the way to the high wall.
  const across = ([ax, ay], [bx, by], [cx, cy], x, y) => {
    const s = (px, py, qx, qy) => (qx - px) * (y - py) - (qy - py) * (x - px), a = s(ax, ay, bx, by), b = s(bx, by, cx, cy), c = s(cx, cy, ax, ay)
    return (a > 0 && b > 0 && c > 0) || (a < 0 && b < 0 && c < 0)
  }
  const covered = (x, y) => drawn.some(({ corners }) => across(...corners.map(local), x, y))
  for (let x = -0.36; x <= 0.36; x += 0.04) assert.ok(!covered(x, place.crown - middle.y - 0.005 - (place.crown - place.spring) * (x / place.open) ** 2), `open under the arch at ${x.toFixed(2)}`)
  // Three of the small arches on each side are open too, and the fourth on the rock.
  for (const side of [-1, 1]) for (let i = 1; i < parts.posts.count; i++) {
    const x = side * (parts.posts.first + parts.posts.wide + (i + 0.44) * parts.posts.apart)
    assert.ok(!covered(x, -0.045), `an opening beside the arch at ${x.toFixed(2)}`)
    assert.ok(covered(side * (parts.posts.first + i * parts.posts.apart + parts.posts.wide / 2 + 1e-4), -0.0451), 'a post beside it')
  }
})

test('no end hangs in the air or comes out of the rock', (t) => {
  for (const z of [-0.09, 0, 0.09]) t.diagnostic(`rock over the deck at z ${z}: ${Array.from({ length: 27 }, (_, i) => (i - 13) / 10).map((x) => `${x}: ${ground(x, z).toFixed(2)}`).join(', ')}`)
  const { ends: [left, right], rail, slab, pillars } = parts, foot = -0.42
  for (const z of [-0.09, 0, 0.09]) {
    // The path meets both ends without coming up through the deck or railing.
    for (const end of [left, right]) for (let d = -0.06; d <= 0.06; d += 0.01) {
      const y = ground(end + d, z)
      assert.ok(y > -0.035 && y < 0.018, `step of ${y.toFixed(3)} at ${(end + d).toFixed(2)}, ${z}`)
    }
    // The approach on the left reaches the path beyond the first pillar.
    assert.ok(left < pillars.at[0])
    for (const x of [left - 0.03, left, left + 0.017]) {
      const there = ground(x, z)
      assert.ok(there > -0.06, `the deck ends ${(-there).toFixed(2)} m over the path at ${x.toFixed(2)}, ${z}`)
    }
    // Beyond the small arches a solid wall goes down into the rock.
    for (const side of [-1, 1]) {
      for (let x = 0.56; x < (side < 0 ? -left : right); x += 0.05) assert.ok(ground(side * x, z) > foot + 0.1, `the foot of the wall is in sight at ${(side * x).toFixed(2)}`)
      assert.ok(ground(side * (place.open + 0.12), z) > place.spring - middle.y - 0.1, 'the arch springs from the rock')
    }
  }
  assert.ok(ground(0, 0) < place.spring - middle.y - 0.2 && slab < rail.height, 'the gap under it is free')
})

test('both arch bearings penetrate rock and no bank rises through the walkway at any detail level', () => {
  for (const [preview, light] of [[false, false], [false, true], [true, true]]) {
    for (const [bridgeSeat, bridgeRise] of [[.7, 125], [1, 100], [1.3, 75]]) {
      const model = { ...scene, bridgeSeat, bridgeRise }, seat = m.seatAt(model)
      const near = []
      m.basaltGorgeMesh(model, (a, b, c, material) => {
        if (material !== .25) return
        const t = [a, b, c].map(local)
        if (t.every(([x, y, z]) => Math.abs(z) < .46 && y > -.38 && Math.abs(x) < .73)) {
          const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])
          assert.ok(up >= -1e-9, 'no folded faces along the cut')
        }
        if (t.some(([x, y, z]) => Math.abs(x) < 1.3 && Math.abs(z) < .22 && y > -.51)) near.push(t)
      }, preview, light)
      const heights = rockHeights(near)
      const blocks = build3d(light, model).filter(t => t.material === m.masonry).flatMap(t => t.corners.map(local))
      for (const side of [-1, 1]) {
        const inside = blocks.filter(([x]) => Math.abs(x - side * seat) < 1e-6).map(p => p[1])
        assert.ok(inside.length, 'the bearing follows the footing control')
        const bottom = Math.min(...inside), top = Math.max(...inside)
        const underside = place.crown - middle.y - .141 * bridgeRise / 100 * (seat / place.open) ** 2
        assert.ok(top > underside && top < underside + .02, 'the arch enters the seat')
        for (const z of [-.077, 0, .077]) {
          const rock = Math.max(...heights(side * seat, z))
          assert.ok(rock > bottom + .06 && rock < top + .025, 'the foot is set into rock')
          for (let x = .33; x < .78; x += .02) {
            assert.ok(heights(side * x, z).every(y => y < 0), 'the deck and rails stay clear')
          }
        }
      }
    }
  }
})

test('the rail stands in the mesh once, for the sun, with every baluster', () => {
  const shade = faces.filter(({ material }) => material === m.railShade)
  const balusters = parts.bays.reduce((sum, [, , count], i) => sum + (i ? 2 : 1) * (count + 1), 0)
  assert.equal(shade.length, 2 * 12 * (balusters + 1))
  const { height, middle: at, half } = parts.rail
  for (const { corners } of shade) for (const [, y, z] of corners.map(local)) assert.ok(y > -1e-9 && y < height && Math.abs(Math.abs(z) - at) < half)
  assert.equal(m.railVertices(scene), 60)
  assert.equal(m.railVertices(m.preset(0)), 0)
})

test('only the gorge has a bridge, and moss on buildings knows it', () => {
  assert.ok(m.hasMasonry({ ...scene, waterfallShape: 'Natural' }))
  const kinds = (s) => {
    const { vertices, solidCount } = m.prepare(s, true), found = new Set()
    for (let i = 6; i < solidCount * 8; i += 8) found.add(vertices[i])
    return found
  }
  const own = kinds(scene), other = kinds(m.preset(0)), lost = kinds({ ...scene, cityBasin: 1 })
  assert.ok(own.has(m.concrete) && own.has(m.masonry) && own.has(Math.fround(m.railShade)))
  for (const land of [other, lost]) assert.ok(!land.has(m.concrete) && !land.has(m.masonry) && !land.has(Math.fround(m.railShade)))
})

test('the browser compiles the concrete and the rail', { skip: !process.env.CASCADE_DAWN }, async (t) => {
  // Only the compiler runs. Nothing is drawn, so no graphics card is asked.
  const { gpu, globals } = nativeGpu(['backend=null'])
  Object.assign(globalThis, globals)
  const device = await (await gpu.requestAdapter()).requestDevice(), errors = [], sizes = {}
  device.addEventListener('uncapturederror', (e) => errors.push(e.error.message.slice(0, 1200)))
  const make = device.createShaderModule.bind(device)
  device.createShaderModule = (spec) => {
    if (spec.code.includes('fn bridgeConcrete(')) sizes[spec.label] = Math.max(sizes[spec.label] ?? 0, spec.code.length)
    return make(spec)
  }
  const library = m.pipelinePlan(device, 'bgra8unorm').now()
  library.bank('rocks', ['gorge'])
  assert.ok(library.bridgeRail)
  await device.queue.onSubmittedWorkDone()
  await new Promise((done) => setTimeout(done, 1000))
  t.diagnostic(JSON.stringify(sizes))
  assert.deepEqual([...new Set(errors)], [])
  assert.ok(Object.keys(sizes).some((label) => label.startsWith('Rail')) && Object.keys(sizes).length > 1)
  device.destroy()
})

test('the crossing works on a second landscape and can be removed with its shadow', () => {
  const here = { ...m.preset(0), region: 'Basalt gorge' }
  const bare = { ...here, bridgeModel: 'None' }
  assert.equal(m.railVertices(bare), 0)
  m.bensonBridge(bare, () => assert.fail('unexpected stone or shadow'))
  assert.equal(m.railVertices(here), 60)
  for (const bridgeBays of [2, 3, 4, 5, 6]) for (const bridgeRing of [70, 125]) for (const bridgeRise of [75, 125]) {
    const model = { ...here, bridgeBays, bridgeRing, bridgeRise }
    const { spring, crown } = m.gorgeBridgePlace(model)
    assert.ok(Math.abs(crown - spring - .141 * bridgeRise / 100) < 1e-9)
    let drawn = 0
    m.bensonBridge(model, (a, b, c) => {
      const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i])
      const area = Math.hypot(...u.map((v, i) => v * w[(i + 1) % 3] - w[i] * u[(i + 1) % 3]))
      assert.ok(area > 1e-12, JSON.stringify({ bridgeBays, bridgeRing, bridgeRise, a, b, c }))
      drawn++
    })
    assert.ok(drawn > 1500 && drawn < 8000)
  }
})
