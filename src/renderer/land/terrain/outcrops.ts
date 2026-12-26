import type { Settings } from '../../../simulation/settings/settings'

type Point = [number, number, number]
type Triangle = (a: Point, b: Point, c: Point, material: number, shade: number) => void
type Section = readonly [height: number, radius: number]

// A material edit only invalidates geometry when the landform changes.
// Leave old terrains and the engineered spillways alone.
export function formation(s: Settings) {
  if (!Math.round(s.terrainSeed)) return ''
  if (s.region === 'Open highlands') {
    if (s.bed === 'Slate' && s.riverEnabled && s.waterfallShape === 'Split fan') return 'stack'
    if (s.bed === 'Marble') return 'granite'
    if (s.bed === 'Copper' || s.bed === 'Jade') return 'terraces'
    if (s.bed === 'Sandstone' || s.bed === 'Clay') return 'mesa'
  }
  if (s.region === 'Redwall canyon') {
    if (s.bed === 'Marble') return 'salt'
    if (s.bed === 'Sandstone' || s.bed === 'Clay') return 'mesa'
  }
  if (s.bed === 'Glacial ice' && (s.region === 'Open highlands' || s.region === 'Frozen moon')) return 'ice'
  return ''
}

// Tapered rings of fractured rock. Each footprint starts below the bed and
// feeds the same collision raster, shadow map and reflection as the banks.
export function outcrops(s: Settings, tri: Triangle, preview: boolean) {
  const kind = formation(s)
  if (!kind) return
  const { sin, cos, PI } = Math
  const cx = -0.72
  const phase = Math.round(s.terrainSeed) * PI * (3 - Math.sqrt(5))
  const ringSize = preview ? 16 : 40
  function block(x: number, z: number, rx: number, rz: number, layers: Section[], lean = 0) {
    const seed = phase + 3.7 * x + 1.9 * z
    const top = layers.at(-1)?.[0]
    if (!top) return
    const fault = Math.min(kind === 'mesa' ? 0.21 : 0.084, top * 0.13)
    const sections: Section[] = [[-s.depth - 0.2, 1], ...layers]
    let prev: Point[] = []
    for (const [y, scale] of sections) {
      const shift = (lean * Math.max(0, y)) / top
      const ring: Point[] = []
      for (let i = 0; i < ringSize; i++) {
        const a = (2 * PI * i) / ringSize
        const seam = sin(3 * a + seed + 0.17 * y) + 0.67 * cos(7 * a - seed)
        const edge = 0.086 * seam + 0.029 * cos(13 * a + y * 3.4)
        // Wind and running water eat into exposed faces at different rates.
        // Vary the recess along the joint to break up concentric ledges.
        const recess = kind === 'mesa' ? 0.071 * sin(4 * a + 2.2 * y + seed) : 0
        const r = scale * (1 + edge + recess)
        ring.push([
          x + shift + rx * r * cos(a),
          y + fault * (sin(a + seed) + 0.28 * seam + 0.6 * cos(2 * a + 0.47 * y)),
          z + rz * r * sin(a),
        ])
      }
      const shade = 0.86 + 0.11 * cos(y * 2.1 + seed)
      for (const [i, a] of ring.entries()) {
        const j = (i + 1) % ringSize
        const b = ring[j],
          start = prev[i],
          end = prev[j]
        if (!b) continue
        if (start && end) {
          tri(start, a, b, 0, shade)
          tri(start, b, end, 0, shade)
        }
        if (y === top) tri([x + shift, top, z], b, a, 0, 1.09)
      }
      prev = ring
    }
  }
  if (kind === 'stack') {
    // The Rhine's outcrop divides the foot of the two jets.
    block(
      cx + 0.21,
      -1.32,
      1.15,
      1.2,
      [
        [0.21, 1.16],
        [0.64, 1],
        [0.69, 0.75],
        [1.53, 0.61],
        [1.61, 0.51],
        [2.84, 0.49],
        [3.31, 0.34],
        [3.53, 0.21],
      ],
      -0.17,
    )
    return
  }
  for (const side of [-1, 1]) {
    if (kind === 'ice' || kind === 'salt' || kind === 'terraces') {
      // Scalloped mineral rims and the broken shelves along a lead. A
      // submerged toe and short undercut catch light just above the water.
      for (let i = 0; i < 6; i++) {
        const q = phase + 2.36 * i + side
        const z = 0.25 + i * 1.29 + 0.36 * cos(q)
        const x = cx + side * (3.94 + 0.53 * sin(q))
        const r = 1.99 + 0.29 * cos(q)
        const h = (kind === 'ice' ? 0.47 : kind === 'salt' ? 0.12 : 0.27) * (1 + 0.46 * sin(q))
        block(x, z, r, r * 0.69, [
          [-0.15, 0.84],
          [h * 0.57, 1.05],
          [h, 1],
          [h + 0.24, 0.69],
          [h + 0.28, 0.54],
        ])
      }
      if (kind !== 'ice') continue
    }
    for (let i = 0; i < 5; i++) {
      const q = phase + i * 2.31 + side
      const x = cx + side * (5.37 + i * 1.83 + 0.43 * sin(q))
      const z = -5.18 + 1.34 * cos(q)
      const h = (6.92 + 1.76 * sin(q) + 0.89 * cos(2 * q)) * s.rockHeight
      const r = (2.73 + 0.31 * cos(q)) * s.rockWidth
      if (kind === 'granite') {
        block(
          x,
          z,
          r,
          r * 1.08,
          [
            [0.1, 1.12],
            [h * 0.35, 1.03],
            [h * 0.65, 0.92],
            [h * 0.81, 0.87],
            [h * 0.94, 0.62],
            [h, 0.27],
          ],
          side * (0.36 + s.rockTilt),
        )
      } else if (kind === 'ice') {
        block(
          x,
          z,
          r * 0.86,
          r,
          [
            [0.8, 1.15],
            [h * 0.67, 1],
            [h * 0.91, 0.86],
            [h, 0.53],
          ],
          0.79 * sin(q),
        )
      } else {
        const ledges: Section[] = [[0.06, 1.11]]
        const n = 5 + Math.round(1.4 * sin(q))
        for (let j = 1; j <= n; j++) {
          const t = j === n ? 1 : (j + 0.21 * sin(3.83 * j + q)) / n
          const scale = 1.1 - t * 0.31 + 0.067 * sin(2.9 * j + q)
          const erosion = 0.051 + 0.027 * sin(q * 2.4 + j)
          ledges.push([h * (t - 0.2 / n), scale - erosion], [h * t, scale])
        }
        block(x, z, r, r, ledges, side * (0.5 + s.rockTilt))
      }
    }
  }
}
