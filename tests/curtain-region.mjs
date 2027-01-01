import { build } from 'esbuild'
import { Vector4 } from 'three'

// Use the same flight stations as Waterfall Designer and the beam monitor.
// Import no renderer or GPU device. A saved rig.vp.elements and the frame's
// time and transit profile suffice to replay the search on a saved image.
const { outputFiles } = await build({
  stdin: {
    contents: `
      export { designSurface, smooth } from './packages/waterfall-core/src/sim/designer-flow'
      export { designerUniforms } from './packages/waterfall-core/src/sim/designer'
      export { bindWorks } from './packages/waterfall-core/src/sim/headworks'
      export { worksRunning } from './packages/waterfall-core/src/sim/headworks-design'
      export { LIP } from './packages/waterfall-core/src/sim/nappe'
      export { slides } from './packages/waterfall-core/src/sim/rock-slide'
      export { shareOf } from './packages/waterfall-core/src/sim/liquid-mix'
      export { poolStage } from './packages/waterfall-core/src/sim/ripples'
    `,
    resolveDir: process.cwd(),
  },
  platform: 'node', format: 'esm', target: 'es2022', bundle: true, write: false,
})
const { designSurface, smooth, designerUniforms, bindWorks, worksRunning, LIP, slides, shareOf, poolStage } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

const { sin, cos, hypot, PI } = Math

// common.wgsl warp() moves the whole scene before the camera transform.
function warp(s, time, bends, level) {
  const lava = shareOf(s, 'Magma') * (1 - s.freeze / 100)
  const phase = 2 * (time * s.rate * s.pi + PI * bends)
  const f = s.frequency * s.pi / PI
  return (x, y, z) => {
    const radius = hypot(x, z)
    const strength = s.amplitude * (1 - smooth(5, 12, radius))
    if (strength && s.pattern !== 'None') {
      if (s.pattern === 'Helix') {
        const a = (y * .22 * f + sin(phase + y) * .51) * strength * (1 - smooth(2.5, 5.3, radius))
        const across = x * cos(a) - z * sin(a)
        z = x * sin(a) + z * cos(a)
        x = across
      } else if (s.pattern === 'Breathing') {
        const scale = 1 + strength * .21 * sin(phase + y * f * .61)
        x *= scale
        y *= scale
        z *= scale
      } else if (s.pattern === 'Lissajous') {
        const rise = .21 * sin(x * f + phase) * strength
        x += sin(phase * 2 + y * f) * strength
        z += cos(phase * s.folds + y * f) * strength
        y += rise
      } else if (s.pattern === 'Kaleidoscope') {
        const angle = Math.atan2(z, x) * s.folds + phase
        const scale = 1 + .12 * strength * cos(angle)
        x *= scale
        y = (y + strength * sin(angle) * sin(radius * f)) * scale
        z *= scale
      } else if (s.pattern === 'Ripple tunnel') {
        y += sin(radius * 2.7 * f + phase) * strength * .54
      } else if (s.pattern === 'Origami') {
        const fold = (x + z) * f * .53 + phase * .06
        const slope = 1 - .8 * lava * (1 - smooth(.2, 2.6, Math.abs(y - level)))
        y += strength * slope * (Math.abs(fold - Math.floor(fold) - .5) - .25) * 1.92
      }
    }
    const k = s.warp * (1 - smooth(4, 11, hypot(x, z)))
    if (s.space === 'Saddle') y += (x * x - z * z) * .045 * k
    if (s.space === 'Vortex') {
      const a = k * y * .12 * (1 - smooth(3, 6, radius))
      return new Vector4(x * cos(a) - z * sin(a), y, z * cos(a) + x * sin(a), 1)
    }
    if (s.space === 'Klein bottle' || s.space === 'Möbius strip') {
      const strip = s.space === 'Möbius strip'
      const a = strip ? sin(z * .54 + time * .4) * .52 * k : sin(z * .47 + time * .26) * .42 * k
      return new Vector4(x * cos(a) - y * sin(a), y * cos(a) + x * sin(a), z + (strip ? sin(x * .8) * k : 0), 1)
    }
    return new Vector4(x, y, z, 1)
  }
}

// Clip in homogeneous WebGPU coordinates before dividing by w. A camera
// inside the fall can see a triangle with all three vertices off screen.
function clip(points, planes) {
  for (const distance of planes) {
    let a = points.at(-1), da = distance(a)
    const next = []
    for (const b of points) {
      const db = distance(b)
      if ((da < 0) !== (db < 0)) next.push(a.clone().lerp(b, da / (da - db)))
      if (db >= 0) next.push(b)
      a = b
      da = db
    }
    if (!next.length) return []
    points = next
  }
  return points
}

// Clip the lip and toe segments themselves. The first visible cell may
// enter the picture just below the crest or start below an interrupted jet.
function rowVisible(points, planes) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    if ((a.wet || b.wet) && clip([a.point, b.point], planes).length) return true
  }
  return false
}

// Keep the already projected mesh available to an optional curved search.
// This stays out of serialized reports and leaves polygon clipping unchanged.
const flights = new WeakMap()

// Settings are context for reviewers. Even an intentionally pleated scene
// is measured, and no style or shape grants a pass.
export function curtainSettings(s) {
  const [strength, , , , bands, gap, , pleat] = designerUniforms(s)
  const { waterfallShape, freeze, liquid, look, flow, sideJets, pattern, space, grain } = s
  return { waterfallShape, freeze, liquid, look, flow, sideJets, pattern, space, grain,
    bands, gap: strength * gap, pleat: strength * pleat }
}

// Mean flight geometry. This does not test for occlusion. Foreground rocks, fine turbulence,
// optical filters and post-processing can change which pixels show water.
// Coordinates are pixels from the top left. Bounds are half-open. The centre
// anchors can be offscreen, and refer to the nearest row in front of the
// near plane if a camera crosses the sheet. Visibility is for the whole row.
export function curtainRegions(s, rig, width, height, sim = {}) {
  if (rig?.vp?.elements?.length !== 16 || !Array.from(rig.vp.elements).every(Number.isFinite))
    throw new TypeError('Expected the rendered CameraRig view-projection matrix')
  // This analysis bundle has its own headworks WeakMap. Only bind a
  // private frame and leave the caller's controls and live state alone.
  if (sim.works && worksRunning(s)) s = bindWorks(Object.create(s), sim.works)
  const time = sim.time ?? 0
  const sheet = designSurface(s, time, sim.transit)
  const { bands, gap } = curtainSettings(s)
  const level = poolStage(s, time)
  const slide = slides(s)
  const transform = warp(s, time, sim.bends ?? sim.paces?.apart(s, rig.pictureTime).bends ?? 0, level)
  const half = s.bars && !rig.inspectingMask ? .788 : 1
  const planes = [p => p.z, p => p.w - p.z, p => p.w + p.x, p => p.w - p.x,
    p => half * p.w + p.y, p => half * p.w - p.y]
  const screen = p => ({ x: .5 * width * (1 + p.x / p.w), y: .5 * height * (1 - p.y / p.w) })
  const rows = slide ? 48 : 24
  const stations = Array.from({ length: rows + 1 }, (_, i) => sheet.station(i / rows))
  const regions = []
  let wet = false
  for (let slot = 0; slot < (sheet.side ? 5 : 1); slot++) {
    // Keep at least two samples inside a typical dry cut. A cell with
    // even one wet corner covers the whole cell during rasterisation.
    const columns = slot ? 8 : gap > 0 ? Math.max(40, 16 * bands) : 40
    // landing.wgsl freeOutlet. The Designer approximates each spring's
    // height relative to the main one, and a slide returns absolute metres.
    const top = [6.48, 6.39, 6.32, 6.43, 2.64][slot]
    const depth = [0, .01, -.02, .09, .68][slot]
    const lanes = Array.from({ length: columns + 1 }, (_, i) => sheet.filament(i / columns - .5, slot))
    const polygons = [], centres = [], mesh = []
    let x0 = width, y0 = height, x1 = 0, y1 = 0
    let lipVisible = false, impactVisible = false
    let previous
    for (const row of stations) {
      const points = lanes.map(path => {
        const p = path(row)
        const x = p.x - .72
        const y = slide ? LIP - p.y : top * (1 - row.drop) + level * row.h
        const sill = s.riverEnabled || s.region === 'Power station'
          ? (.115 * sin(2.11 * x) + .053 * sin(5.18 * x)) * (1 - row.t)
          : depth
        return { point: transform(x, y, p.z - 3.26 + sill).applyMatrix4(rig.vp), wet: p.cover >= .04 || s.freeze > 0 }
      })
      mesh.push(points)
      if (row.t === 0) lipVisible = rowVisible(points, planes)
      if (row.t === 1) impactVisible = rowVisible(points, planes)
      const centre = points[columns / 2].point
      if (centre.z >= 0 && centre.w > 0) centres.push(screen(centre))
      if (previous) {
        for (let i = 0; i < columns; i++) {
          const cell = [previous[i], previous[i + 1], points[i + 1], points[i]]
          if (!cell.some(p => p.wet)) continue
          wet = true
          const polygon = clip(cell.map(p => p.point), planes).map(screen)
          if (polygon.length < 3) continue
          polygons.push(polygon)
          for (const p of polygon) {
            p.x = Math.max(0, Math.min(width, p.x))
            p.y = Math.max(0, Math.min(height, p.y))
            x0 = Math.min(x0, Math.floor(p.x))
            x1 = Math.max(x1, Math.ceil(p.x))
            y0 = Math.min(y0, Math.floor(p.y))
            y1 = Math.max(y1, Math.ceil(p.y))
          }
        }
      }
      previous = points
    }
    if (!polygons.length || x1 <= x0 || y1 <= y0) continue
    const lip = centres[0] ?? { x: (x0 + x1) / 2, y: y0 }
    const impact = centres.at(-1) ?? { x: lip.x, y: y1 }
    const dx = impact.x - lip.x, dy = impact.y - lip.y
    const length = hypot(dx, dy)
    const down = length ? { x: dx / length, y: dy / length } : { x: 0, y: 1 }
    const region = { slot, divided: slot === 0 && gap > 0, x0, y0, x1, y1, lip, impact, down, lipVisible, impactVisible, polygons }
    flights.set(region, { mesh, width, height })
    regions.push(region)
  }
  return { regions, reason: regions.length ? null : wet ? 'out-of-view' : 'no-flow' }
}

// Rasterise at pixel centres. Keep each stream separate and retain openings
// in split or interrupted falls rather than filling the bounding rectangle.
export function curtainMask(region, width, height) {
  const mask = new Uint8Array(width * height)
  for (const polygon of region.polygons) {
    const ys = polygon.map(p => p.y)
    const end = Math.ceil(Math.max(...ys) - .5)
    for (let y = Math.ceil(Math.min(...ys) - .5); y < end; y++) {
      const hits = []
      let a = polygon.at(-1)
      for (const b of polygon) {
        if ((a.y > y + .5) !== (b.y > y + .5))
          hits.push(Math.ceil(a.x + (b.x - a.x) * (y + .5 - a.y) / (b.y - a.y) - .5))
        a = b
      }
      hits.sort((a, b) => a - b)
      for (let i = 1; i < hits.length; i += 2)
        mask.fill(1, y * width + hits[i - 1], y * width + hits[i])
    }
  }
  return mask
}

// Paths in the detector's frame. v counts rows from the lip end of the
// bounds, even on an inverted or rolled camera. path[v] is the integer
// column across the fall, or -1 where that lane has no sample. The detector
// still checks the wet mask across the *whole* width of each contrast test.
export function curtainPaths(region) {
  const flight = flights.get(region)
  if (!flight) return []
  const { mesh, width, height } = flight
  const { x0, y0, x1, y1, down } = region
  const turned = Math.abs(down.x) > Math.abs(down.y)
  const direction = turned ? down.x : down.y
  const across = turned ? y1 - y0 : x1 - x0
  const drop = turned ? x1 - x0 : y1 - y0
  if (drop < 18 || across < 9) return []

  // Hold the transverse parameter fixed over the entire descent. Interpolate
  // in clip space between adjacent filaments before dividing by w. Sample
  // each projected segment at pixel centres, skipping folds that turn back.
  const columns = mesh[0].length - 1
  const p = new Vector4()
  function trace(lane) {
    const path = new Int32Array(drop).fill(-1)
    const i = Math.floor(lane), fraction = lane - i
    let u0, v0
    for (const row of mesh) {
      const left = row[i], right = row[i + 1]
      p.lerpVectors(left.point, right.point, fraction)
      if (p.z < 0 || p.z > p.w || p.w <= 0 || !(left.wet || right.wet)) {
        v0 = undefined
        continue
      }
      const x = .5 * width * (1 + p.x / p.w) - x0
      const y = .5 * height * (1 - p.y / p.w) - y0
      const u1 = turned ? y : x
      const along = turned ? x : y
      const v1 = direction < 0 ? drop - along : along
      if (v1 > v0) {
        const end = Math.min(drop, Math.ceil(v1 - .5))
        const slope = (u1 - u0) / (v1 - v0)
        for (let v = Math.max(0, Math.ceil(v0 - .5)); v < end; v++) {
          const u = Math.floor(u0 + slope * (v + .5 - v0))
          if (u >= 0 && u < across && path[v] < 0) path[v] = u
        }
      }
      u0 = u1
      v0 = v1
    }
    return path
  }

  // Test both flanks as well as the centre. An hourglass can have a
  // perfectly straight middle, and a fan can have straight but diverging
  // sides outside the detector's ordinary slope search.
  const lean = (turned ? down.y : down.x) / Math.abs(direction)
  function bends(lane) {
    const path = trace(lane)
    const a = path.findIndex(u => u >= 0), b = path.findLastIndex(u => u >= 0)
    if (b - a < 15) return false
    const slope = (path[b] - path[a]) / (b - a)
    if (Math.abs(slope - lean) > .24) return true
    const tolerance = Math.max(3, .055 * (b - a))
    for (let v = a + 1; v < b; v++) {
      if (path[v] >= 0 && Math.abs(path[v] - path[a] - slope * (v - a)) > tolerance) return true
    }
    return false
  }
  if (![columns / 8, columns / 2, 7 * columns / 8].some(bends)) return []
  // At ordinary sizes sample about every two pixels. Bound the extra
  // searches on close crops and large frames.
  const steps = Math.min(6, Math.ceil(across / (2 * columns)))
  const paths = []
  for (let k = 1; k < steps * columns; k++) {
    const path = trace(k / steps)
    if (path.findLastIndex(u => u >= 0) - path.findIndex(u => u >= 0) >= 15) paths.push(path)
  }
  return paths
}
