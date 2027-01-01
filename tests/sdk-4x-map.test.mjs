import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { MapCamera } from '@4xsimulator/sdk/navigation'
      export { generate } from '@4xsimulator/sdk/genesis'
      export { chart } from '@4xsimulator/sdk/chart'
    `,
    resolveDir: resolve('packages/waterfall-core/extensions/4x'),
  },
  alias: {
    '@mapsimulator/sdk': resolve('packages/waterfall-core/extensions/map'),
    '@4xsimulator/sdk': resolve('packages/waterfall-core/extensions/4x'),
    '@waterfallsim/studio': resolve('packages/waterfall-core/src'),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  footer: { js: '//# sourceURL=4x-map.js' },
})
const { MapCamera, generate, chart } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

const sizes = [[1440, 900], [320, 640], [844, 390]]

function close(a, b) {
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-7, `(${a.x}, ${a.y}) vs (${b.x}, ${b.y})`)
}

test('the overview recovers star positions at their own height and on the chart plane after resize', () => {
  const camera = new MapCamera()
  camera.resize(1200, 800)
  camera.center({ x: 0.36, y: 0.58 })
  camera.magnify(1.7)
  for (const [w, h] of sizes) {
    camera.resize(w, h)
    for (const tilt of [0, 2, -2]) {
      camera.rotate(0.73, tilt - camera.tilt)
      for (const z of [-1, 0, 1]) {
        const star = { x: 0.56, y: 0.47, z }
        const p = camera.project(star)
        close(camera.unproject(p, z), star)
        close(camera.unproject(p.plane), star)
      }
    }
  }
})

test('pointer zoom stays anchored at both zoom limits above and below the chart', () => {
  for (const [w, h] of sizes) {
    for (const direction of [-1, 1]) {
      const camera = new MapCamera()
      camera.resize(w, h)
      camera.rotate(0.71, direction * 2)
      const star = { x: 0.52, y: 0.48, z: 0.35 * direction }
      const pivot = camera.project(star)
      for (const [factor, limit] of [[100, 12], [0.001, 0.55]]) {
        camera.magnify(factor, pivot, star.z)
        assert.equal(camera.zoom, limit)
        close(camera.project(star), pivot)
        close(camera.unproject(pivot, star.z), star)
      }
    }
  }
})

test('dragging beyond the overview stops at its edges and keeps orientation and zoom', () => {
  const camera = new MapCamera()
  camera.resize(1200, 800)
  camera.rotate(-0.48, 0.3)
  camera.magnify(3)
  const { angle, tilt, zoom } = camera
  const pivot = camera.project({ x: 0.5, y: 0.5, z: 0 })
  for (const [x, y] of [[-1, 2], [1.4, -0.1], [0.78, 0.31]]) {
    camera.center({ x, y })
    const expected = { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) }
    close(camera, expected)
    close(camera.unproject(pivot), expected)
    close(camera.project({ ...expected, z: 0 }), pivot)
    assert.deepEqual([camera.angle, camera.tilt, camera.zoom], [angle, tilt, zoom])
  }
})

// Record canvas calls without a DOM. The low graphics path must work without
// allocating star sprites, including on a dense chart with a fleet selected.
function pen(text) {
  return new Proxy({ globalAlpha: 1 }, {
    get: (target, key) => target[key] ?? ((...args) => {
      for (const value of args) {
        if (typeof value === 'number') assert.ok(Number.isFinite(value), String(key))
      }
      if (key === 'measureText') return { width: 7 * String(args[0]).length }
      if (key === 'fillText') text.push(String(args[0]))
      if (key === 'createLinearGradient' || key === 'createRadialGradient') return { addColorStop() {} }
    }),
  })
}

function mockPaths(t) {
  const original = globalThis.Path2D
  globalThis.Path2D = class {
    moveTo(x, y) { assert.ok(Number.isFinite(x) && Number.isFinite(y)) }
    lineTo(x, y) { this.moveTo(x, y) }
    closePath() {}
    addPath() {}
  }
  t.after(() => {
    if (original === undefined) delete globalThis.Path2D
    else globalThis.Path2D = original
  })
}

test('hovering shows the fleet name without moving the hit target or changing the campaign', t => {
  mockPaths(t)
  const g = generate(7329, 20, 12, 12)
  const fleet = g.fleets[0]
  fleet.name = 'Sparrow'
  const before = structuredClone(g)
  const camera = new MapCamera()
  for (const [w, h] of sizes) {
    camera.resize(w, h)
    camera.focus(g.systems[fleet.at])
    const points = g.systems.map(s => camera.project(s))
    const text = []
    const draw = hover => chart(pen(text), w, h, g, points, fleet.at, -1, 0, true, false, fleet.id, hover)
    const mark = draw(-1).find(m => m.id === fleet.id)
    assert.ok(mark && mark.x > 0 && mark.x < w && mark.y > 0 && mark.y < h)
    assert.doesNotMatch(text.join(' '), /sparrow/i)
    assert.deepEqual(draw(fleet.id).find(m => m.id === fleet.id), mark)
    assert.match(text.join(' '), /sparrow/i)
    points[fleet.at].scale = 0
    assert.ok(!draw(-1).some(m => m.id === fleet.id), 'no hit target behind the camera')
  }
  assert.deepEqual(g, before)
})

test('hovering over an uncharted system keeps its name private in player view', t => {
  mockPaths(t)
  const g = generate(117)
  g.observer = false
  const id = g.systems.findIndex(s => !s.surveyed.includes(g.player) && s.planets.every(p => p.owner < 0))
  const target = g.systems[id]
  target.name = 'Nightgarden'
  const camera = new MapCamera()
  camera.resize(1440, 900)
  camera.focus(target)
  const text = []
  chart(pen(text), 1440, 900, g, g.systems.map(s => camera.project(s)), id, id, 0, false, false)
  assert.match(text.join(' '), /uncharted/i)
  assert.doesNotMatch(text.join(' '), /nightgarden/i)
})

test('reduced render scale keeps a separate label hit area and layer filters remove hidden targets', t => {
  mockPaths(t)
  const g = generate(7329)
  const camera = new MapCamera()
  camera.resize(1440, 900)
  const points = g.systems.map(s => camera.project(s))
  const art = [], ink = [], hits = []
  const draw = layers => chart(pen(art), 1440, 900, g, points, 0, -1, 0, false, false,
    -1, -1, layers, [], pen(ink), hits)
  assert.ok(draw({links:true, borders:true, fleets:true, labels:'all'}).length)
  assert.ok(hits.length >= g.factions.length)
  for (const {system, x, y, halfWidth, halfHeight} of hits) {
    const name = g.systems[system].name
    assert.ok(ink.some(label=>label.includes(name)))
    assert.ok(!art.includes(name))
    assert.ok(x-halfWidth >= 0 && y-halfHeight > 60 && x+halfWidth <= 1440 && y+halfHeight < 840)
  }
  ink.length=0
  assert.deepEqual(draw({links:false, borders:false, fleets:false, labels:'none'}), [])
  assert.deepEqual(hits, [])
  assert.deepEqual(ink, [])
})
