import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/ui/designer-programs'
      export {designSurface} from './src/ui/designer-flow'
    export {filaments} from './src/ui/designer-filaments'
      export {projection,home,orbit,zoomAt,fit} from './src/ui/designer-view'
      export {defaults,controls} from './src/sim/settings'
      export {cascadeDefaults,envelope} from './src/sim/cascade'
      export {designerDefaults,waterfallShapes} from './src/sim/designer'
      export {LIP,jetSection} from './src/sim/nappe'
      export {nozzle} from './src/sim/nozzle'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  target: 'es2022',
  write: false,
  platform: 'node',
  format: 'esm',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { defaults, designSurface, LIP, waterfallPrograms, nozzlePrograms, home } = m
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, [a, b].join(' vs '))

test('each designer field appears once, with complete, reproducible presets of exactly its own scope', () => {
  const keys = Object.keys({ ...m.designerDefaults, ...m.cascadeDefaults, ...m.nozzle.defaults }).concat(
    'flow',
    'lip',
    'reach',
    'breakup',
    'pulse',
    'attack',
    'hold',
    'decay',
  )
  assert.deepEqual([...m.designerKeys].sort(), keys.sort())
  assert.equal(keys.length, new Set(m.designerKeys).size)
  for (const [programs, scope] of [
    [nozzlePrograms, Object.keys(m.nozzle.defaults)],
    [waterfallPrograms, keys],
  ]) {
    const patches = new Set()
    for (const [name, patch] of Object.entries(programs)) {
      assert.deepEqual(Object.keys(patch).sort(), scope.sort(), name)
      for (const [key, value] of Object.entries(patch)) {
        if (key === 'waterfallShape') assert.ok(m.waterfallShapes.includes(value))
        else {
          const [, min, max, step] = m.controls[key]
          assert.ok(value >= min && value <= max, `${name} / ${key}`)
          close((value - min) / step, Math.round((value - min) / step))
        }
      }
      patches.add(JSON.stringify(patch))
    }
    assert.equal(patches.size, Object.keys(programs).length)
  }
})

test('designer uses the shared nappe and preserves delayed, signed flow and the live phase', () => {
  const s = { ...defaults, ...waterfallPrograms['Glass helix'], pulse: 80, sputter: 35, fallDirection: -1.2 }
  const transit = { seconds: -3.05, cycles: -1.6, profile: Float32Array.from({ length: 16 }, (_, i) => i) }
  const surface = designSurface(s, 123, transit)
  const t = 0.75
  close(
    surface.feed(t),
    (s.flow + (15 * t - s.flow) * s.fallDelay) * m.envelope(transit.seconds - t * surface.flight, s),
  )
  close(surface.cycles, transit.cycles)
  assert.deepEqual(surface.landing, m.jetSection(s, 1))
  assert.deepEqual(surface.lip, m.jetSection(s, 0))
  const dry = designSurface({ ...s, flow: 0 }, 1)
  assert.equal(dry.filament(0.1)(dry.station(0.5)).cover, 0)
  assert.ok(designSurface({ ...s, flow: 0 }, 1, transit).feed(1) > 0)
  assert.deepEqual(
    designSurface({ ...s, fallDirection: 0 }, 1).station(0.5),
    designSurface({ ...s, fallDirection: 0 }, 10).station(0.5),
  )
})

test('wireframe tracks designed widths, focus, clear length, gaps and the stepped descent', () => {
  const base = { ...defaults, pulse: 0, breakup: 0, wind: 0 }
  const plain = designSurface(base, 0)
  const at = (surface, x, h) => surface.filament(x)(surface.station(Math.sqrt(h)))
  const width = (s, h) => at(s, 0.5, h).x - at(s, -0.5, h).x
  close(width(plain, 0), plain.lip.width)
  const pinched = designSurface({ ...base, fallFocus: 60, fallWaist: 0.3, fallFlare: 1.5 }, 0)
  close(width(pinched, 0.6), 0.3 * width(plain, 0.6))
  close(width(pinched, 1), 1.5 * width(plain, 1))
  close(
    width(designSurface({ ...base, waterfallShape: 'Horseshoe' }, 0), 0),
    plain.lip.width + 7.4 * (Math.sin(1.365) - 0.875 + 0.55),
  )
  const split = designSurface({ ...base, waterfallShape: 'Split fan' }, 0)
  assert.equal(at(split, 0, 1).cover, 0)
  assert.equal(at(split, 0.25, 1).cover, 1)
  const glass = designSurface({ ...base, ...nozzlePrograms['Optical glass'] }, 0)
  assert.equal(glass.station(0.9).clear, 1)
  const tier = designSurface({ ...base, waterfallShape: 'Multnomah' }, 0)
  assert.ok(at(tier, 0, 0.36).y > LIP * 0.7)
  close(at(tier, 0, 1).z, 3.02)
})

test('local camera zoom retains its pointer anchor, and Fit frames the selected fall from any side', () => {
  const x = 146,
    y = 97,
    w = 550,
    h = 280
  const c = m.orbit(home, 85, -20)
  const before = m.projection(w, h, c)
  const after = m.projection(w, h, m.zoomAt(c, 1.8, x / w, y / h))
  close((x - before.cx) / before.scale, (x - after.cx) / after.scale)
  close((y - before.cy) / before.scale, (y - after.cy) / after.scale)
  for (const program of Object.values(waterfallPrograms)) {
    const surface = designSurface({ ...defaults, ...program }, 0.7)
    for (const pose of [home, c, m.orbit(c, 110, 85)]) {
      const camera = m.fit(surface, w, h, pose)
      const view = m.projection(w, h, camera)
      for (let i = 0; i <= 8; i++) {
        const trace = surface.filament(i / 8 - 0.5)
        for (let r = 0; r <= 18; r++) {
          const p = view.project(trace(surface.station(r / 18)))
          assert.ok(p.x > 0 && p.x < w && p.y > 0 && p.y < h, program.waterfallShape)
        }
      }
    }
  }
})

test('filaments keep the illuminated core, soft beams, gaps and clipped joins at backing resolution', () => {
  const canvas = { width: 140, height: 120 }
  let allocations = 0
  const output = new Uint8ClampedArray(canvas.width * canvas.height * 4)
  const ctx = {
    canvas,
    createImageData(w, h) {
      allocations++
      return { data: new Uint8ClampedArray(w * h * 4) }
    },
    putImageData({ data }, x, y, left, top, width, height) {
      assert.equal(x, 0)
      assert.equal(y, 0)
      assert.ok(left >= 0 && top >= 0 && left + width <= canvas.width && top + height <= canvas.height)
      for (let row = top; row < top + height; ++row) {
        const start = (row * canvas.width + left) * 4
        output.set(data.subarray(start, start + 4 * width), start)
      }
    },
  }
  const render = (...lines) => {
    output.fill(0)
    const layer = m.filaments(ctx, 70, 60, 1)
    for (const [group, x, y, ...points] of lines) {
      const line = layer.group(group)
      line.moveTo(x, y)
      for (let i = 0; i < points.length; i += 2) line.lineTo(points[i], points[i + 1])
      line.end()
    }
    layer.paint(ctx)
  }
  const alpha = (x, y) => output[4 * (y * canvas.width + x) + 3]
  // Coordinates at pixel centres put the centreline on column 40.
  const wire = [1, 20.25, 5.25, 20.25, 55.25]
  render(wire)
  const centre = alpha(40, 62)
  assert.ok(centre > 100 && centre > alpha(42, 62))
  assert.ok(alpha(42, 62) > alpha(48, 62) && alpha(48, 62) > 0)
  assert.equal(alpha(53, 62), 0)
  render(wire, wire)
  assert.equal(alpha(40, 62), centre, 'one stroke per group, including intersections')
  render(wire, [0, -300, 31.25, 500, 31.25])
  assert.ok(alpha(40, 62) > centre)
  assert.ok(alpha(0, 62) > 0 && alpha(139, 62) > 0)
  render([2, 20.25, 15.25, 20.25, 3.25], [2, 20.25, 55.25, 20.25, 42.25])
  assert.equal(alpha(40, 62), 0, 'a new frame clears the old intersection inside a gap')
  assert.ok(alpha(40, 30) > 0 && alpha(40, 87) > 0)
  render([1, 32.25, 31.25, 20.25, 31.25, 20.25, 10.25])
  assert.equal(alpha(40, 62), centre, 'horizontal to vertical reversal stays joined')
  assert.equal(allocations, 1, 'reuse the same image across frames')
  canvas.width = 120
  render([1, -200, -200, -10, -10])
  assert.ok(output.every(n => n === 0))
  assert.equal(allocations, 2, 'resize the backing store with the view')
})
