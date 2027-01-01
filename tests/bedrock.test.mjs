import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { presetIndex, formerScene } from './packages/waterfall-core/src/sim/config'
      export { default as formerSettings } from './packages/waterfall-core/src/sim/removed-scenes.json'
      export { landscape } from './packages/waterfall-core/src/gpu/landscape'
      export { bedrock } from './packages/waterfall-core/src/gpu/bedrock'
      export { presets, preset } from './packages/waterfall-core/src/sim/settings'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { Terrain } from './packages/waterfall-core/src/sim/terrain'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const scene = (name, patch) => ({ ...regressionScene(m, name), ...patch })

/** The arch is the only cut stone, material 6, in these scenes. */
function stone(s, compact = false, preview = false) {
  const { vertices } = m.landscape(s, preview, undefined, compact), out = []
  for (let i = 0; i < vertices.length; i += 24) if (Math.floor(vertices[i + 6]) === 6) out.push(vertices.subarray(i, i + 24))
  return out
}
function check(triangles, name) {
  for (const t of triangles) for (let v = 0; v < 24; v += 8) {
    assert.ok(t.subarray(v, v + 8).every(Number.isFinite), name)
    assert.ok(Math.abs(Math.hypot(t[v + 3], t[v + 4], t[v + 5]) - 1) < 1e-3, name + ' normal')
    assert.ok(t[v + 7] > .1 && t[v + 7] < 2.8, name + ' shade ' + t[v + 7])
  }
}
/** Whether a triangle crosses the line from `a` to `b`. */
function blocks(t, a, b) {
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]]
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
  const [p, q, r] = [0, 8, 16].map((v) => [t[v], t[v + 1], t[v + 2]])
  const d = sub(b, a), e = sub(q, p), f = sub(r, p), h = cross(d, f), k = dot(e, h)
  if (Math.abs(k) < 1e-9) return false
  const s = sub(a, p), u = dot(s, h) / k, c = cross(s, e), v = dot(d, c) / k, w = dot(f, c) / k
  return u >= 0 && v >= 0 && u + v <= 1 && w >= 0 && w <= 1
}

test('a meshed solid is closed, its beds and corners stay near the form given, and no crumb floats beside it', () => {
  const edges = new Map(), far = []
  const ball = (x, y, z) => Math.hypot(x, y - 3, z) - 2, crumb = (x, y, z) => Math.hypot(x - 2.4, y - 5.4, z - 2.4) - .35
  m.bedrock((...corners) => {
    for (let i = 0; i < 3; i++) {
      const [p, q] = [corners[i], corners[(i + 1) % 3]].map((c) => c.map((v) => v.toFixed(5)).join())
      if (p === q) continue
      edges.set(p + '|' + q, (edges.get(p + '|' + q) ?? 0) + 1)
      far.push(Math.abs(ball(...corners[i])))
    }
  }, (x, y, z) => Math.min(ball(x, y, z), crumb(x, y, z)), [-3, 0, -3], [3, 6, 3], .2, 1, 4, 1.3, .4, .07, .1, 0)
  assert.ok(edges.size > 1000)
  for (const [edge, count] of edges) assert.equal(edges.get(edge.split('|').reverse().join('|')), count, 'every edge has two sides')
  assert.ok(Math.max(...far) < .6, 'furthest block ' + Math.max(...far))
})

test('the sea arch stands on both banks around an open window, for every ground shape', () => {
  for (const terrainSeed of [1, 2, 3, 4, 5, 6]) for (const compact of [false, true]) {
    const name = `ground ${terrainSeed}${compact ? ' Low' : ''}`
    const arch = stone(scene('Red Maple Pass', { foliage: 0, terrainSeed }), compact)
    assert.ok(arch.length > (compact ? 12e3 : 2e4) && arch.length < (compact ? 5e4 : 8e4), `${name}: ${arch.length} triangles`)
    check(arch, name)
    const feet = [0, 0]
    for (const t of arch) {
      assert.ok(t[0] > -40 && t[0] < 40 && t[1] > -3.6 && t[1] < 13 && t[2] > -4.5 && t[2] < 2.7, name + ' bounds')
      if (t[1] < 1) feet[t[0] < 0 ? 0 : 1]++
    }
    assert.ok(feet[0] && feet[1], name + ' feet')
    for (const y of [3, 4.5, 6]) assert.ok(!arch.some((t) => blocks(t, [-.78, y, 5], [-.78, y, -5])), `${name} is open at ${y} m`)
    assert.ok(arch.some((t) => blocks(t, [-.78, 20, -.9], [-.78, 5, -.9])), name + ' has a crown')
  }
})

test('the arch is closed down to the floor of the pool, however the banks are set', () => {
  for (const [name, patch, compact, preview] of [
    ['Red Maple Pass', { terrainSeed: 966, opening: 3, bankStart: 0 }], ['Red Maple Pass', { terrainSeed: 45, opening: 3, bankStart: 0 }],
    ['Red Maple Pass', { terrainSeed: 21, opening: 3, bankStart: 0 }, true], ['Red Maple Pass', { terrainSeed: 966, opening: .8, bankStart: 0 }, false, true],
    ['The Bottomless Deep End', {}], ['The Bottomless Deep End', {}, true],
  ]) {
    const edges = new Map(), s = scene(name, { foliage: 0, ...patch }), floor = Math.fround(-s.depth - .6)
    for (const t of stone(s, compact, preview)) for (let v = 0; v < 24; v += 8) {
      const w = (v + 8) % 24, p = t.subarray(v, v + 3).join(), q = t.subarray(w, w + 3).join()
      if (p !== q && (t[v + 1] > floor || t[w + 1] > floor)) edges.set(p + '|' + q, (edges.get(p + '|' + q) ?? 0) + 1)
    }
    for (const [edge, count] of edges) assert.equal(edges.get(edge.split('|').reverse().join('|')), count, `${name} ${JSON.stringify(patch)} at ${edge}`)
  }
})

/** Calls `paint(pixel, vertex)` for each pixel a triangle covers. `at` puts a
 * vertex in the picture: x, y and distance. All below `floor` is left out. */
function draw(vertices, end, at, W, H, paint, floor = -Infinity) {
  for (let o = 0; o < end; o += 24) {
    if (vertices[o + 1] < floor && vertices[o + 9] < floor && vertices[o + 17] < floor) continue
    const [a, b, c] = [at(vertices, o), at(vertices, o + 8), at(vertices, o + 16)]
    if (Math.min(a[2], b[2], c[2]) < .1) continue
    const k = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    const x0 = Math.ceil(Math.min(a[0], b[0], c[0])), x1 = Math.max(a[0], b[0], c[0]), y0 = Math.ceil(Math.min(a[1], b[1], c[1])), y1 = Math.max(a[1], b[1], c[1])
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
      const u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / k, v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / k
      if (u >= -.01 && v >= -.01 && u + v <= 1.01) paint(x + W * y, o)
    }
  }
}
/** The pieces of `open` that do not reach the picture's border, as lists of
 * pixels. Empties `open`. */
function pieces(open, W) {
  const all = []
  for (let start = 0; start < open.length; start++) {
    if (!open[start]) continue
    const piece = [start]
    let edge = false
    open[start] = 0
    for (const o of piece) {
      edge ||= o < W || o >= open.length - W || o % W === 0 || o % W === W - 1
      for (const n of [o - 1, o + 1, o - W, o + W]) if (open[n]) {
        open[n] = 0
        piece.push(n)
      }
    }
    if (!edge) all.push(piece)
  }
  return all
}

/** Pixels of sky that cut stone closes in on every side, seen from over the
 * pool at height `eye`. A gap with a bank or cliff behind it is not sky. */
function specks({ vertices, solidCount }, eye) {
  const W = 480, H = 270, open = new Uint8Array(W * H).fill(1), sky = new Uint8Array(W * H).fill(1)
  draw(vertices, solidCount * 8, (d, o) => [W / 2 + 300 * d[o] / (13 - d[o + 2]), H / 2 - 300 * (d[o + 1] - eye) / (13 - d[o + 2]), 13 - d[o + 2]], W, H, (p, o) => {
    sky[p] = 0
    if (Math.floor(vertices[o + 6]) === 6) open[p] = 0
  })
  // The window is open at the pool, so it is no piece.
  return pieces(open, W).flat().filter((p) => sky[p]).length
}

test('the sky under the arch is as wide and high as between the boulders it replaces, in every scene', () => {
  // Fine enough that one row of the smallest window is under 5 % of it.
  const W = 960, H = 540, small = []
  let seen = 0
  // Existing links to retired arches still open with their original framing.
  const former = Object.entries(m.formerSettings).map(([name, options]) => ({ name, options }))
  for (const { name, options } of [...m.presets, ...former]) {
    if (options.region !== 'Sea arch') continue
    // A forge still builds the arch from boulders. They come before its own stone.
    const s = scene(name, { foliage: 0 }), { vertices, solidCount } = m.landscape({ ...s, oreForge: 1e-9 })
    const cut = (d, o) => Math.floor(d[o + 6]) === 6
    let start = 0
    while (!cut(vertices, start)) start += 24
    let end = start
    while (cut(vertices, end)) end += 24
    const rig = new m.CameraRig()
    rig.frame(s)
    rig.update(W / H, s.fov, 0, s, new m.Terrain(vertices, solidCount, s.basin, s.depth), undefined)
    const e = rig.vp.elements, { elements: p } = rig.camera.projectionMatrix, { elements: w } = rig.camera.matrixWorld
    const at = (d, o) => {
      const [x, y, z] = [d[o], d[o + 1], d[o + 2]], far = e[3] * x + e[7] * y + e[11] * z + e[15]
      return [W / 2 * (1 + (e[0] * x + e[4] * y + e[8] * z + e[12]) / far), H / 2 * (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / far), far]
    }
    // Sky begins at the horizon, and nothing lower than the camera hides it.
    const sky = new Uint8Array(W * H).fill(1, 0, W * Math.max(0, Math.min(H, Math.round(H / 2 * (1 + p[9] - w[9] * p[5] / w[5])))))
    const hide = (open, d, from, to) => draw(d.subarray(from, to), to - from, at, W, H, (p) => { open[p] = 0 }, w[13])
    hide(sky, vertices, 0, start)
    hide(sky, vertices, end, solidCount * 8)
    const window = (d, from, to) => {
      const open = sky.slice()
      hide(open, d, from, to)
      const largest = pieces(open, W).sort((a, b) => b.length - a.length)[0] ?? [], size = (of) => new Set(largest.map(of)).size
      return [size((p) => p % W), size((p) => Math.floor(p / W)), largest.length]
    }
    const old = window(vertices, start, end)
    if (old[2] < 700) continue
    seen++
    const rock = m.landscape(s).vertices
    let last = start
    while (cut(rock, last)) last += 24
    const now = window(rock, start, last)
    if (now[0] < .95 * old[0] || now[1] < .95 * old[1]) small.push(`${name}: ${now[0]} x ${now[1]} pixels, was ${old[0]} x ${old[1]}`)
  }
  assert.deepEqual(small, [])
  assert.ok(seen > 25, seen + ' windows')
})

test('no speck of sky shows through the arch', () => {
  for (const name of ['Red Maple Pass', 'October Narrows', 'Lantern Hollow', 'Under the Mango Trees', 'The Manta Garden', 'The Second Arch']) {
    for (const compact of [false, true]) {
      const land = m.landscape(scene(name, { foliage: 0 }), false, undefined, compact)
      for (const eye of [5, 2.5]) assert.ok(specks(land, eye) < 3, `${name}${compact ? ' Low' : ''} from ${eye} m`)
    }
  }
})
