import { reliefOrder, reliefZoom, type Relief } from '@waterfallsim/studio/scene/reliefs'
import type { Finish, Point, Triangle } from '@waterfallsim/studio/graphics/architecture'

// Exact binary ID in the masonry range. The finish fits into 24 integer
// bits of a float: 10 bits each for U and V, face/bevel, three for layer.
export const reliefSetting = 6 + 2 / 256
export const reliefMaterial = 6 + 3 / 256
type Draw = Triangle<Finish>
type Place = (x: number, y: number, relief: number) => Point
type Vertex = [Point, number, normal?: Point]
type Pixel = [number, number]

function painter(tri: Draw, name: Relief, width: number, height: number) {
  const id = reliefOrder.indexOf(name)
  const layer = id << 21
  const zoom = reliefZoom(id)
  function vertex(point: Point, x: number, y: number, face: boolean): Vertex {
    const u = Math.round(1023 * (0.5 + zoom * (x / width - 0.5)))
    const v = Math.round(1023 * (0.5 + zoom * (y / height - 0.5)))
    return [point, layer | (+face << 20) | (v << 10) | u]
  }
  function draw(a: Vertex, b: Vertex, c: Vertex) {
    const data = [a[1], b[1], c[1]] as const
    if (a[2] && b[2] && c[2]) tri(a[0], b[0], c[0], reliefMaterial, data, a[2], b[2], c[2])
    else tri(a[0], b[0], c[0], reliefMaterial, data)
  }
  return { draw, vertex }
}

// Clockwise contours in the museum's web JPEGs, inside the studio
// background. Use the broken silhouette, including the lost corner at
// Lisht. Map image space onto stone in metres, never onto adjacent bays.
interface Slab {
  image: Pixel
  bounds: [number, number, number, number]
  outline: Pixel[]
  size: [number, number, number]
}
const slabs: Record<Exclude<Relief, 'column'>, Slab> = {
  brow: {
    image: [599, 359],
    bounds: [72, 65, 526, 289],
    size: [0.3683, 0.1651, 0.105],
    outline: [
      [80, 78],
      [98, 70],
      [223, 68],
      [342, 65],
      [506, 70],
      [517, 73],
      [522, 98],
      [520, 131],
      [526, 229],
      [524, 278],
      [512, 284],
      [423, 289],
      [398, 280],
      [351, 284],
      [326, 289],
      [253, 289],
      [224, 281],
      [121, 284],
      [81, 276],
      [75, 242],
      [74, 154],
      [77, 130],
      [72, 107],
    ],
  },
  lintel: {
    image: [600, 606],
    bounds: [12, 10, 590, 592],
    size: [0.876, 0.889, 0.07],
    outline: [
      [19, 13],
      [194, 12],
      [440, 10],
      [584, 12],
      [590, 29],
      [588, 190],
      [582, 310],
      [579, 406],
      [583, 497],
      [580, 586],
      [443, 585],
      [249, 592],
      [24, 591],
      [17, 579],
      [21, 556],
      [12, 511],
      [14, 343],
      [19, 190],
      [21, 136],
    ],
  },
  ship: {
    image: [600, 480],
    bounds: [116, 25, 555, 455],
    size: [0.7, 0.8, 0.011],
    outline: [
      [116, 43],
      [133, 40],
      [190, 48],
      [220, 78],
      [274, 56],
      [350, 31],
      [385, 25],
      [471, 36],
      [524, 37],
      [527, 50],
      [555, 130],
      [536, 163],
      [506, 191],
      [485, 203],
      [462, 246],
      [472, 282],
      [462, 304],
      [442, 337],
      [406, 372],
      [390, 395],
      [363, 432],
      [347, 441],
      [312, 449],
      [214, 446],
      [188, 455],
      [160, 452],
      [128, 385],
      [123, 255],
      [120, 233],
    ],
  },
  cornice: {
    image: [600, 330],
    bounds: [204, 185, 418, 241],
    size: [1.14, 0.31, 0.088],
    outline: [
      [208, 186],
      [284, 186],
      [392, 185],
      [417, 186],
      [418, 237],
      [411, 241],
      [297, 240],
      [217, 241],
      [209, 239],
      [207, 228],
      [207, 212],
      [204, 200],
    ],
  },
}

export function insetRelief(tri: Draw, name: keyof typeof slabs, place: Place) {
  const { image, bounds, size, outline } = slabs[name]
  const { vertex, draw } = painter(tri, name, ...image)
  const [l, t, r, b] = bounds
  const [w, h, depth] = size
  const cx = (l + r) / 2,
    cy = (t + b) / 2
  const center = vertex(place(0, 0, depth), cx, cy, true)
  if (name === 'ship') {
    // Return a beveled edge into the broken outline. Seat
    // the photographed face 13 mm below its lip, with a dark mortar seam.
    const socket = outline.map(([x, y], i) => {
      const u = (w * (x - cx)) / (r - l),
        v = (h * (cy - y)) / (b - t)
      const half = 1 / Math.max(Math.abs(u) / 0.74, Math.abs(v) / 0.56)
      const chip = Math.sin(4.78 * i)
      return [
        place(u, v, 0.003),
        place(u * 1.015, v * 1.015, 0.004),
        place(u * 1.027, v * 1.027, 0.016 + chip * 0.002),
        place(u * 1.043, v * 1.043, 0.024),
        place(u * 1.102, v * 1.102, 0.021 + chip * 0.002),
        place(u * half * 0.9, v * half * 0.9, 0.003),
        place(u * half, v * half, -0.003),
      ]
    })
    // The seat returns to the same sloping plane as the marker. Share
    // its normal to keep the light continuous across the outer seam.
    const rise = place(0, 0, 0)[2] - place(0, 1, 0)[2]
    const unit = 1 / Math.hypot(1, rise)
    const slope: Point = [0, rise * unit, unit]
    const occlusion = [0.39, 0.48, 0.81, 0.92, 0.94, 0.96, 0.96]
    let last = socket.at(-1)
    for (const edge of socket) {
      for (let i = 1; i < edge.length; i++) {
        const a = last?.[i - 1],
          b = edge[i - 1],
          c = edge[i],
          d = last?.[i]
        const inside = occlusion[i - 1],
          outside = occlusion[i]
        if (!a || !b || !c || !d || !inside || !outside) continue
        const normal = i >= 4 ? slope : undefined
        tri(a, b, c, reliefSetting, [inside, inside, outside], normal)
        tri(a, c, d, reliefSetting, [inside, outside, outside], normal)
      }
      last = edge
    }
  }
  // Taper the exposed rim through two profiles. The back intersects
  // the supporting wall even where the masonry underneath is uneven.
  const ring = outline.map(([x, y], i) => {
    const u = (w * (x - cx)) / (r - l),
      v = (h * (cy - y)) / (b - t)
    const chip = Math.sin(7.51 * i + 0.42)
    const k = 0.971 + 0.012 * chip
    return [
      vertex(place(u * k, v * k, depth), cx + k * (x - cx), cy + k * (y - cy), true),
      vertex(place(u, v, depth - Math.min(depth * 0.63, 0.016 - chip * 0.006)), x, y, false),
      vertex(place(1.013 * u, 1.013 * v, -0.007), x, y, false),
    ] as const
  })
  let prev = ring.at(-1)
  for (const next of ring) {
    if (prev) {
      draw(center, next[0], prev[0])
      draw(prev[0], next[0], next[1])
      draw(prev[0], next[1], prev[1])
      draw(prev[1], next[1], next[2])
      draw(prev[1], next[2], prev[2])
    }
    prev = next
  }
}

// The seated back of this half-column stays in the gateway jamb.
// Use the frontal photograph's projected X, not a panoramic wrap.
export function engagedColumn(tri: Draw, place: Place, preview: boolean) {
  const { vertex, draw } = painter(tri, 'column', 397, 624)
  const sections = [
    [37, 108, 270, 0.291],
    [69, 104, 278, 0.32],
    [235, 98, 292, 0.357],
    [304, 96, 294, 0.369],
    [514, 109, 287, 0.334],
    [566, 116, 277, 0.316],
    [588, 139, 253, 0.283],
  ] as const
  const count = preview ? 8 : 14
  let previous: Vertex[] = []
  for (const [i, [y, left, right, radius]] of sections.entries()) {
    const height = 1.734 * (0.5 - (y - 37) / 551)
    const end = i === 0 || i === sections.length - 1
    const center = vertex(place(0, height, 0), (left + right) / 2, y, false)
    const row: Vertex[] = []
    for (let j = 0; j <= count; j++) {
      const theta = (j / count - 0.5) * Math.PI
      const u = Math.sin(theta)
      const x = left + (right - left) * (u + 1) * 0.5
      const point = place(radius * u, height, radius * Math.cos(theta))
      const b = vertex(point, x, y, !end && j > 0 && j < count)
      // Split the end-cap normals, but blend the radial normals along
      // the barrel. The original flutes survive even on a small mesh.
      const dx = point[0] - center[0][0],
        dz = point[2] - center[0][2]
      const scale = 1 / Math.hypot(dx, dz)
      b[2] = [dx * scale, 0, dz * scale]
      const a = row[j - 1],
        c = previous[j],
        d = previous[j - 1]
      if (a && c && d) {
        draw(d, a, b)
        draw(d, b, c)
      }
      if (a && end) {
        if (i === 0) draw(center, [a[0], a[1]], [b[0], b[1]])
        else draw(center, [b[0], b[1]], [a[0], a[1]])
      }
      row.push(b)
    }
    previous = row
  }
}
