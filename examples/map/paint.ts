import { cellAddress, type Atlas } from '@mapsimulator/sdk/model'

type Brush = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
type Cell = Atlas['cells'][number]
type Unit = Atlas['units'][number]
type Point = { x: number; y: number }
export type View = {
  width: number
  height: number
  selected?: number
  grid: boolean
  labels: boolean
  motion?: { id: string; progress: number }
  /** Preview only in an editor, never persisted as the unit's last journey. */
  preview?: { id: string; route: readonly number[] }
}

const ink = '#142832'
const ivory = '#fff6d9'
const tau = Math.PI * 2
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))
const mix = (a: number, b: number, t: number) => a + (b - a) * t

// Each tile gets its own stream so painting a new forest never moves a distant tree.
function stream(seed: number) {
  let n = seed | 0
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}

function stroke(ctx: Brush, color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

function disk(ctx: Brush, x: number, y: number, r: number, color: string) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, tau)
  ctx.fillStyle = color
  ctx.fill()
}

function glow(ctx: Brush, x: number, y: number, r: number, color: string) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, color)
  light.addColorStop(1, 'transparent')
  ctx.fillStyle = light
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
}

const cuts = new Map<string, Path2D>()
function cut(ctx: Brush, path: string, fill: string, outline?: string, weight = 0.6) {
  let shape = cuts.get(path)
  if (!shape) {
    shape = new Path2D(path)
    cuts.set(path, shape)
  }
  ctx.fillStyle = fill
  ctx.fill(shape)
  if (outline) {
    ctx.strokeStyle = outline
    ctx.lineWidth = weight
    ctx.stroke(shape)
  }
}

// Woodcut symbols in a 32-unit square. Position, size and density vary by tile.
function reliefMark(ctx: Brush, cell: Cell, random: () => number) {
  if (cell.terrain === 'forest') {
    for (let i = 0; i < 5; i++) {
      ctx.save()
      ctx.translate(((i % 3) - 1) * 8 + (i > 2 ? 4 : 0) + random() * 3 - 1.5, (i > 2 ? 9 : 3) + random() * 3)
      const scale = 0.64 + random() * 0.48
      ctx.scale(scale, scale)
      cut(ctx, 'M-4 0L1 2L10 1L1-5Z', '#0c393a59')
      cut(ctx, 'M0-17L-3-10H-2L-5-5H-3L-6 0H6L3-5H5L2-10H3Z', '#174941', '#0d3c38')
      cut(ctx, 'M0-16L-3-10L0-11L-4-5L0-6L-5 0L0-2Z', '#8cad69')
      ctx.restore()
    }
  } else if (cell.terrain === 'rock' || cell.terrain === 'snow') {
    ctx.translate((random() - 0.5) * 3, 1)
    ctx.scale(1, 0.78 + random() * 0.32)
    cut(ctx, 'M-15 8L-8-4L-5-3L0-14L4-9L6-5L9-6L15 7L9 6L3 10L-5 8Z', '#dfc189', '#554939', 0.9)
    cut(ctx, 'M0-14L4-9L6-5L9-6L15 7L9 6L3 10L-1 1L2 2L-1-7Z', '#595951')
    cut(ctx, 'M-8-4L-4 0L-6 0L-3 7L-8 1L-10 4Z M2-5L7 1L4 0L9 6Z', '#8e8065')
    cut(ctx, 'M-5-3L0-14L4-9L6-5L3-7L2-4L0-7L-3-2L-2-6Z', ivory)
    if (cell.terrain === 'snow')
      cut(ctx, 'M-15 8L-8-4L-5-3L-1-10L-3 0L-5 4L-5 0L-10 5L-9 2Z M6-5L9-6L13 2L9-2L8 0Z', ivory)
  } else if (cell.terrain === 'sand' && random() < 0.7) {
    cut(ctx, 'M-14 4Q-4-7 2-6L13 1Q6-1-14 4M-6 8Q4 0 10 4L14 7Q6 4-6 8', '#b7814c')
    cut(ctx, 'M-14 4Q-4-7 2-6Q-1 0-14 4M-6 8Q4 0 10 4Z', '#fff0b4')
  } else if (cell.terrain === 'ocean' && random() < 0.38) {
    ctx.translate(random() * 8 - 4, random() * 10 - 5)
    cut(ctx, 'M-11-2Q-8 1-5-2Q-2 1 1-2Q4 1 7-2M-4 3Q-1 6 2 3Q5 6 8 3', 'transparent', '#c5fbec78', 1.05)
  } else if (cell.terrain === 'grass' && random() < 0.5) {
    ctx.translate(random() * 15 - 7, random() * 14 - 7)
    cut(ctx, 'M-2 3L-5-2L-1 1L0-5L1 1L5-2L3 3ZM6 6L4 2L7 4L9 1L8 6Z', '#49664080')
  }
}

type Vertex = Point & { neighbor: number }
type Tile = Point & { corners: Vertex[] }
type Sheet = { tiles: Tile[]; dx: number; dy: number; size: number }

// Measure in lattice units so the regular hexagons still tessellate in a wide
// or tall preview. A star and its nearest neighbor use screen distance.
function metric(atlas: Atlas, width: number, height: number) {
  if (atlas.kind === 'stars' || atlas.kind === 'provinces') return { x: width, y: height }
  const hex = atlas.kind === 'hex'
  return { x: atlas.columns + (hex ? 0.5 : 0), y: atlas.rows * (hex ? Math.sqrt(0.75) : 1) }
}

export function hitTest(
  atlas: Atlas,
  width: number,
  height: number,
  x: number,
  y: number,
): number | undefined {
  if (!(width > 0 && height > 0 && x >= 0 && y >= 0 && x < width && y < height)) return
  const scale = metric(atlas, width, height)
  let nearest: number | undefined
  let distance = Infinity
  atlas.cells.forEach((cell, i) => {
    const d = ((x / width - cell.x) * scale.x) ** 2 + ((y / height - cell.y) * scale.y) ** 2
    if (d < distance) {
      distance = d
      nearest = i
    }
  })
  return nearest
}

// Clip the sheet against the perpendicular bisectors. Carry the owner across
// each incoming edge so a coast or district boundary can be inked exactly once.
function territory(points: Point[], i: number, width: number, height: number) {
  const center = points[i]!
  let polygon: Vertex[] = [
    { x: 0, y: 0, neighbor: -1 },
    { x: width, y: 0, neighbor: -1 },
    { x: width, y: height, neighbor: -1 },
    { x: 0, y: height, neighbor: -1 },
  ]
  let bound = width ** 2 + height ** 2
  for (let offset = 1; offset < points.length; offset++) {
    // Visit adjacent indices first to shrink the bounding circle quickly.
    const delta = offset % 2 ? (offset + 1) / 2 : -offset / 2
    const j = (i + delta + points.length) % points.length
    const other = points[j]!
    const dx = other.x - center.x
    const dy = other.y - center.y
    const d2 = dx * dx + dy * dy
    if (d2 > 4 * bound || d2 === 0) continue
    const limit = center.x * dx + center.y * dy + d2 / 2
    const side = (p: Point) => p.x * dx + p.y * dy - limit
    if (!polygon.some(p => side(p) > 0)) continue
    const next: Vertex[] = []
    let a = polygon[polygon.length - 1]!
    let da = side(a)
    for (const b of polygon) {
      const db = side(b)
      if (da > 0 !== db > 0) {
        const t = da / (da - db)
        next.push({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), neighbor: da > 0 ? j : b.neighbor })
      }
      if (db <= 0) next.push(b)
      a = b
      da = db
    }
    polygon = next
    bound = 0
    for (const p of polygon) bound = Math.max(bound, (p.x - center.x) ** 2 + (p.y - center.y) ** 2)
  }
  return polygon
}

function layOut(atlas: Atlas, width: number, height: number): Sheet {
  const scale = metric(atlas, width, height)
  const centers = atlas.cells.map(c => ({ x: c.x * scale.x, y: c.y * scale.y }))
  const tiles = atlas.cells.map((cell, i) => {
    const corners = atlas.kind === 'stars' ? [] : territory(centers, i, scale.x, scale.y)
    for (const p of corners) {
      p.x *= width / scale.x
      p.y *= height / scale.y
    }
    return { x: cell.x * width, y: cell.y * height, corners }
  })
  const dx = width / (atlas.columns + (atlas.kind === 'hex' ? 0.5 : 0))
  const dy = height / atlas.rows
  return { tiles, dx, dy, size: Math.min(dx, dy) }
}

function outline(ctx: Brush, tile: Tile, size: number) {
  ctx.beginPath()
  if (!tile.corners.length) ctx.arc(tile.x, tile.y, size * 0.48, 0, tau)
  else {
    for (const p of tile.corners) ctx.lineTo(p.x, p.y)
    ctx.closePath()
  }
}

const pigments: Record<string, string> = {
  ocean: '#388a9d',
  sand: '#e8c582',
  forest: '#5a996c',
  grass: '#b8c879',
  rock: '#be986d',
  snow: '#e7efe7',
  floor: '#d8bf95',
  wall: '#363942',
}
const lights: Record<string, string> = {
  ocean: '#70beff',
  grass: '#66f5d4',
  rock: '#ffad6c',
  sand: '#ffe793',
  forest: '#a2e5c8',
  snow: '#f4f5ff',
  floor: '#dfc8ec',
  wall: ink,
}

/** Match the tool swatch to the rendered material before shading. */
export function brushColor(kind: Atlas['kind'], terrain: string) {
  if (kind === 'stars') return lights[terrain] ?? '#dfc8ec'
  if (kind === 'board' && terrain === 'grass') return '#286361'
  if (kind === 'board' && terrain === 'sand') return '#ead8ac'
  return pigments[terrain] ?? '#939b8d'
}
const provinces = ['#c6c5ae', '#e8b278', '#8ebdb3', '#d4aaad', '#a6be80', '#b3b0d3', '#ecd682']

function groundColor(atlas: Atlas, cell: Cell) {
  if (atlas.kind === 'provinces' && cell.terrain !== 'ocean' && cell.terrain !== 'wall')
    return provinces[cell.region % provinces.length]!
  return brushColor(atlas.kind, cell.terrain)
}

// A fine, shared height field keeps isolines continuous between cells. Perturb
// only the printed relief, never the elevations read back by the editor.
function relief(ctx: Brush, atlas: Atlas, width: number, height: number) {
  if (typeof OffscreenCanvas === 'undefined') return
  const scale = Math.min(1.5, Math.sqrt(1100000 / (width * height)))
  const w = Math.ceil(width * scale)
  const h = Math.ceil(height * scale)
  const layer = new OffscreenCanvas(w, h)
  const brush = layer.getContext('2d')
  if (!brush) return
  const image = brush.createImageData(w, h)
  const rgba = image.data
  const { columns, rows, cells } = atlas
  const planet = atlas.kind === 'planet'
  const hex = atlas.kind === 'hex'
  const random = stream(atlas.seed)
  const step = 12
  const nx = step * (columns + (hex ? 0.5 : 0))
  const ny = step * rows
  const stride = nx + 1
  const field = new Float32Array(stride * (ny + 1))
  function line(row: number, x: number) {
    const r = clamp(row, 0, rows - 1)
    const u = x - 0.5 - (hex && r % 2 ? 0.5 : 0)
    const a = Math.floor(u)
    const index = (c: number) => r * columns + (planet ? (c + columns) % columns : clamp(c, 0, columns - 1))
    return mix(cells[index(a)]!.elevation, cells[index(a + 1)]!.elevation, u - a)
  }
  for (let y = 0; y <= ny; y++) {
    const row = y / step - 0.5
    const r = Math.floor(row)
    for (let x = 0; x <= nx; x++) {
      const k = y * stride + x
      const z = mix(line(r, x / step), line(r + 1, x / step), row - r)
      field[k] = planet && x === nx ? field[k - nx]! : z + (random() - 0.5) * 0.012
    }
  }
  for (let y = 0; y < h; y++) {
    const v = ((y + 0.5) * ny) / h
    const fy = v - Math.floor(v)
    for (let x = 0; x < w; x++) {
      const u = ((x + 0.5) * nx) / w
      const fx = u - Math.floor(u)
      const k = Math.floor(v) * stride + Math.floor(u)
      const a = field[k]!
      const b = field[k + 1]!
      const c = field[k + stride]!
      const d = field[k + stride + 1]!
      const z = mix(mix(a, b, fx), mix(c, d, fx), fy)
      const sx = mix(b - a, d - c, fy) * step
      const sy = mix(c - a, d - b, fx) * step
      const light = clamp((sx + sy) * 0.64, -0.32, 0.32) + (random() - 0.5) * 0.085
      const level = Math.round(z * 20)
      const slope = (Math.abs(sx) * columns) / w + (Math.abs(sy) * rows) / h
      const contour = clamp(1.15 - Math.abs(z - level / 20) / Math.max(0.0003, slope), 0, 1)
      const tone = light - contour * (level % 2 ? 0.13 : 0.26)
      const index = (y * w + x) * 4
      if (planet) {
        const color = worldRamp[clamp(Math.round(z * 255), 0, 255)]!
        rgba[index] = color[0]! + tone * 150
        rgba[index + 1] = color[1]! + tone * 150
        rgba[index + 2] = color[2]! + tone * 150
        rgba[index + 3] = 198
      } else {
        rgba[index] = tone > 0 ? 255 : 17
        rgba[index + 1] = tone > 0 ? 245 : 48
        rgba[index + 2] = tone > 0 ? 186 : 56
        rgba[index + 3] = Math.abs(tone) * (atlas.kind === 'provinces' ? 155 : 220)
      }
    }
  }
  brush.putImageData(image, 0, 0)
  ctx.drawImage(layer, 0, 0, width, height)
}

// Bathymetry, shallow shelf, dune line, lowlands, uplands and permanent ice.
const stops = [
  [0, 12, 31, 69],
  [63, 24, 90, 133],
  [92, 62, 176, 176],
  [94, 175, 230, 209],
  [95, 236, 216, 148],
  [113, 118, 172, 104],
  [148, 60, 122, 94],
  [180, 184, 163, 94],
  [207, 160, 106, 78],
  [232, 225, 206, 182],
  [255, 243, 254, 255],
]
const worldRamp = Array.from({ length: 256 }, (_, i) => {
  const k = stops.findIndex(stop => stop[0]! >= i)
  const a = stops[Math.max(0, k - 1)]!
  const b = stops[k]!
  return [1, 2, 3].map(c => mix(a[c]!, b[c]!, (i - a[0]!) / Math.max(1, b[0]! - a[0]!)))
})

function material(ctx: Brush, board: boolean, wall: boolean, random: () => number) {
  if (board) {
    // Inlaid maple and stained wood, both cut across the grain.
    for (let i = 0; i < 8; i++) {
      const y = random() * 34 - 17
      ctx.beginPath()
      ctx.moveTo(-18, y)
      ctx.bezierCurveTo(-9, y + random() * 4, 6, y - 3, 18, y)
      stroke(ctx, i % 2 ? '#fff0b72c' : '#37260e23', random() * 0.7 + 0.2)
    }
    ctx.strokeStyle = '#fff6cb7a'
    ctx.lineWidth = 0.55
    ctx.strokeRect(-15, -15, 30, 30)
    ctx.strokeStyle = '#22190854'
    ctx.strokeRect(-14, -14, 28, 28)
  } else if (wall) {
    for (let i = -32; i <= 32; i += 4) {
      ctx.beginPath()
      ctx.moveTo(i - 16, -16)
      ctx.lineTo(i + 16, 16)
      stroke(ctx, '#10142773', 1.3)
    }
    cut(ctx, 'M-16 0H16M-7-16V0M8 0V16', 'transparent', '#1d2029', 1.5)
    cut(ctx, 'M-16 1H16M-6-16V0M9 1V16', 'transparent', '#84908d6b', 0.75)
  } else {
    cut(ctx, 'M-16-13L-13-16H13L16-12V13L13 16H-14L-16 13Z', '#ffe8b01c', '#67513f91', 0.85)
    cut(ctx, 'M-15 12V-12L-12-15H12', 'transparent', '#fff1bfaf', 0.85)
    if (random() < 0.28) cut(ctx, 'M-9 16L-6 11L-8 7L-3 4L-2-2M-8 7L-12 5', 'transparent', '#674c3970', 0.7)
  }
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? '#fff4d828' : '#110b182c'
    ctx.fillRect(random() * 32 - 16, random() * 32 - 16, random() * 1.4 + 0.4, 0.75)
  }
}

function land(ctx: Brush, atlas: Atlas, sheet: Sheet, view: View) {
  const { tiles, size, dx, dy } = sheet
  const { kind, cells } = atlas
  const board = kind === 'board'
  const dungeon = kind === 'dungeon'
  const planet = kind === 'planet'
  const districts = kind === 'provinces'
  tiles.forEach((tile, i) => {
    const cell = cells[i]!
    outline(ctx, tile, size)
    const color = groundColor(atlas, cell)
    ctx.fillStyle = color
    ctx.fill()
    stroke(ctx, color, 1)
    // Sea gets progressively darker towards the deep. On land the highest
    // contours catch the most sunlight.
    const depth = cell.terrain === 'ocean' ? (cell.elevation - 0.31) * 1.65 : (cell.elevation - 0.56) * 0.55
    ctx.fillStyle = depth < 0 ? '#082d4d' : '#fff0b3'
    ctx.globalAlpha = Math.min(0.72, Math.abs(depth))
    ctx.fill()
    ctx.globalAlpha = 1
    if (board || dungeon) {
      ctx.save()
      ctx.clip()
      ctx.translate(tile.x, tile.y)
      ctx.scale(dx / 32, dy / 32)
      material(ctx, board, cell.terrain === 'wall', stream(atlas.seed + Math.imul(i, 7919)))
      ctx.restore()
    }
  })
  if (!board && !dungeon) relief(ctx, atlas, view.width, view.height)
  const coast = new Path2D()
  const boundary = new Path2D()
  const mesh = new Path2D()
  const ramparts = new Path2D()
  tiles.forEach((tile, i) => {
    const cell = cells[i]!
    const { corners } = tile
    for (let k = 0; k < corners.length; k++) {
      const a = corners[(k + corners.length - 1) % corners.length]!
      const b = corners[k]!
      if (b.neighbor <= i) continue
      const other = cells[b.neighbor]!
      const edge = (path: Path2D) => {
        path.moveTo(a.x, a.y)
        path.lineTo(b.x, b.y)
      }
      if (view.grid) edge(mesh)
      if ((cell.terrain === 'wall') !== (other.terrain === 'wall')) edge(ramparts)
      else if (!planet && (cell.terrain === 'ocean') !== (other.terrain === 'ocean')) edge(coast)
      else if (districts && cell.region !== other.region && cell.terrain !== 'ocean') edge(boundary)
    }
    if (!planet && !board && !dungeon && size >= 10) {
      ctx.save()
      ctx.translate(tile.x, tile.y)
      const scale = size * (districts ? 0.018 : 0.028)
      ctx.scale(scale, scale)
      if (districts) ctx.globalAlpha = 0.55
      reliefMark(ctx, cell, stream(atlas.seed + Math.imul(i, 7919)))
      ctx.restore()
    }
  })
  const trace = (path: Path2D, color: string, weight: number) => {
    ctx.strokeStyle = color
    ctx.lineWidth = weight
    ctx.stroke(path)
  }
  const line = clamp(size / 36, 0.55, 1.8)
  trace(coast, '#8ee1cb72', 6 * line)
  trace(coast, '#fff1bc', 2.8 * line)
  trace(coast, '#254945', 1 * line)
  trace(boundary, '#fff4d687', 4 * line)
  trace(boundary, '#422f33df', 1.8 * line)
  trace(ramparts, '#110f1b55', size * 0.29)
  trace(ramparts, '#211927', size * 0.16)
  trace(ramparts, '#9d8464', size * 0.057)
  trace(mesh, planet ? '#e6fcff5b' : districts ? '#34251938' : '#14282c7a', clamp(size / 40, 0.55, 1.2))
  if (view.grid && planet) {
    ctx.setLineDash([6, 4])
    ctx.beginPath()
    ctx.moveTo(0, view.height / 2)
    ctx.lineTo(view.width, view.height / 2)
    stroke(ctx, '#ffffe5aa', 1.3)
    ctx.setLineDash([])
  }
}

function cosmos(ctx: Brush, atlas: Atlas, view: View) {
  const { width, height, grid } = view
  const random = stream(atlas.seed)
  const r = Math.min(width, height)
  const cx = width * 0.34
  const cy = height * 0.56
  glow(ctx, cx, cy, r * 0.95, '#14446d')
  glow(ctx, width * 0.84, height * 0.32, r * 0.7, '#322455')
  for (let i = 0; i < 56; i++) {
    const x = random() * width
    const y = height * (0.86 - (0.65 * x) / width + (random() - 0.5) * 0.46)
    glow(ctx, x, y, r * (0.07 + 0.18 * random()), i % 2 ? '#249abb20' : '#aa72c21f')
  }
  for (let i = 0; i < Math.min(4500, (width * height) / 185); i++) {
    ctx.fillStyle = i % 3 ? '#c2d2ff66' : '#a9ebff3d'
    const s = 0.35 + random()
    ctx.fillRect(random() * width, random() * height, s, s)
  }
  if (grid) {
    ctx.beginPath()
    for (let j = 1; j <= 10; j++) {
      const radius = r * 0.13 * j
      ctx.moveTo(cx + radius, cy)
      ctx.arc(cx, cy, radius, 0, tau)
    }
    for (let j = 0; j < 24; j++) {
      const theta = (j * tau) / 24
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + Math.cos(theta) * width * 2, cy + Math.sin(theta) * height * 2)
    }
    stroke(ctx, '#9ed3ff36', 0.7)
  }
}

function stars(ctx: Brush, atlas: Atlas, sheet: Sheet) {
  const { tiles, size } = sheet
  tiles.forEach(({ x, y }, i) => {
    const { elevation, terrain } = atlas.cells[i]!
    const color = terrain === 'wall' ? '#dfc8ec' : brushColor('stars', terrain)
    const r = clamp(size * (0.041 + elevation * 0.086), 1.35, 7)
    glow(ctx, x, y, r * 4, color + '88')
    if (elevation > 0.76) {
      ctx.beginPath()
      ctx.moveTo(x - r * 2.7, y)
      ctx.lineTo(x + r * 2.7, y)
      ctx.moveTo(x, y - r * 2.7)
      ctx.lineTo(x, y + r * 2.7)
      stroke(ctx, color + 'ae', 0.85)
    }
    disk(ctx, x, y, r, terrain === 'wall' ? ink : color)
    stroke(ctx, color, 0.85)
    if (terrain !== 'wall') disk(ctx, x, y, r * 0.55, '#ffffff')
  })
}

// Use the same seam for charted lanes, the route tracer and the moving token.
function crossing(planet: boolean, width: number, a: Point, b: Point) {
  return planet && Math.abs(b.x - a.x) > width / 2 ? Math.sign(a.x - b.x) * width : 0
}

function segment(ctx: Brush, planet: boolean, width: number, a: Point, b: Point) {
  const wrap = crossing(planet, width, a, b)
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x + wrap, b.y)
  if (wrap) {
    ctx.moveTo(a.x - wrap, a.y)
    ctx.lineTo(b.x, b.y)
  }
}

function lanes(ctx: Brush, atlas: Atlas, sheet: Sheet, width: number) {
  const space = atlas.kind === 'stars'
  const weight = clamp(sheet.size / 30, 0.75, 1.7)
  ctx.save()
  for (const [a, b] of atlas.links) {
    const start = sheet.tiles[a]!
    const end = sheet.tiles[b]!
    const closed = atlas.cells[a]!.terrain === 'wall' || atlas.cells[b]!.terrain === 'wall'
    ctx.beginPath()
    segment(ctx, atlas.kind === 'planet', width, start, end)
    if (!space) stroke(ctx, '#25232ad1', weight * 3.4)
    if (!space || closed) ctx.setLineDash([weight * 3, weight * 3])
    stroke(ctx, closed ? '#dd7763' : space ? '#8ccef790' : ivory, weight * (space ? 1 : 1.6))
    ctx.setLineDash([])
    if (!space) {
      for (const p of [start, end]) {
        disk(ctx, p.x, p.y, weight * 3.4, ink)
        disk(ctx, p.x, p.y, weight * 1.75, ivory)
      }
    }
  }
  ctx.restore()
}

function printSheet(ctx: Brush, atlas: Atlas, sheet: Sheet, view: View) {
  const { width, height } = view
  ctx.fillStyle = atlas.kind === 'stars' ? '#080e26' : ink
  ctx.fillRect(0, 0, width, height)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  if (atlas.kind === 'stars') cosmos(ctx, atlas, view)
  else land(ctx, atlas, sheet, view)
  lanes(ctx, atlas, sheet, width)
  if (atlas.kind === 'stars') stars(ctx, atlas, sheet)
  ctx.strokeStyle = '#07152466'
  ctx.lineWidth = 2
  ctx.strokeRect(1, 1, width - 2, height - 2)
}

type Print = {
  atlas: Atlas
  width: number
  height: number
  density: number
  grid: boolean
  sheet: Sheet
  layer: OffscreenCanvas
}
const prints = new WeakMap<CanvasRenderingContext2D, Print>()

// Each surface owns at most one sheet. Immutable document snapshots share the
// cells and links through piece edits. No artwork is kept alive by undo history.
function background(ctx: CanvasRenderingContext2D, atlas: Atlas, view: View) {
  const { width, height, grid } = view
  const density = Math.min(Math.abs(ctx.getTransform().a) || 1, Math.sqrt(4500000 / (width * height)))
  const prior = prints.get(ctx)
  const same =
    prior &&
    prior.width === width &&
    prior.height === height &&
    prior.atlas.kind === atlas.kind &&
    prior.atlas.columns === atlas.columns &&
    prior.atlas.rows === atlas.rows
  if (
    same &&
    prior.grid === grid &&
    prior.density === density &&
    prior.atlas.seed === atlas.seed &&
    prior.atlas.cells === atlas.cells &&
    prior.atlas.links === atlas.links
  ) {
    ctx.drawImage(prior.layer, 0, 0, width, height)
    return prior.sheet
  }
  const sheet =
    same && atlas.cells.every((c, i) => c.x === prior.atlas.cells[i]!.x && c.y === prior.atlas.cells[i]!.y)
      ? prior.sheet
      : layOut(atlas, width, height)
  if (typeof OffscreenCanvas !== 'undefined' && Object.isFrozen(atlas)) {
    const layer =
      same && prior.density === density
        ? prior.layer
        : new OffscreenCanvas(Math.ceil(width * density), Math.ceil(height * density))
    const brush = layer.getContext('2d')
    if (brush) {
      brush.setTransform(layer.width / width, 0, 0, layer.height / height, 0, 0)
      printSheet(brush, atlas, sheet, view)
      prints.set(ctx, { atlas, width, height, density, grid, sheet, layer })
      ctx.drawImage(layer, 0, 0, width, height)
      return sheet
    }
  }
  printSheet(ctx, atlas, sheet, view)
  return sheet
}

function journey(
  ctx: Brush,
  unit: { route: readonly number[]; color: string },
  planet: boolean,
  sheet: Sheet,
  view: View,
  progress: number,
) {
  const { width } = view
  const { route, color } = unit
  const path = route.map(index => sheet.tiles[index]!)
  const weight = clamp(sheet.size / 26, 1, 2)
  ctx.beginPath()
  for (let i = 1; i < path.length; i++) segment(ctx, planet, width, path[i - 1]!, path[i]!)
  stroke(ctx, '#102132d9', weight * 4)
  ctx.setLineDash([weight * 4, weight * 4])
  stroke(ctx, color, weight * 2)
  ctx.setLineDash([])
  for (const point of path) {
    disk(ctx, point.x, point.y, weight * 2.8, color)
    stroke(ctx, ink, 1)
  }
  const t = clamp(progress, 0, 1) * (path.length - 1)
  const index = Math.min(Math.floor(t), path.length - 2)
  const a = path[index]!
  const b = path[index + 1]!
  const x = mix(a.x, b.x + crossing(planet, width, a, b), t - index)
  return { x: (x + width) % width, y: mix(a.y, b.y, t - index) }
}

function citadel(ctx: Brush, color: string) {
  cut(ctx, 'M-15 8L-12 14H12L16 8L0 4Z', '#14212e80')
  cut(ctx, 'M-3 4V-16', ivory, ink, 2.5)
  cut(ctx, 'M-3-16Q1-19 6-16L14-16L10-12L13-9Q6-7 2-10L-3-10Z', color, ink, 1.65)
  cut(ctx, 'M-13 11L-11-2H-7V-6H4V-1H11L13 11Z', ivory, ink, 2.1)
  cut(ctx, 'M-11 0H-7V9H-11ZM5 0H10V9H5Z', color)
  cut(ctx, 'M-6-7H-4V-4H-1V-7H2V-4H5V-7H7V-2H-6Z', ivory, ink, 1.5)
  cut(ctx, 'M-3 11V6A3 3 0 0 1 3 6V11Z M-10 1H-8V5H-10Z M7 1H9V5H7Z', ink)
}

const emblems: Record<string, string> = {
  scout: 'M0-10L8 8L0 4L-8 8Z',
  guard: 'M0-9L8-6L7 2Q5 7 0 10Q-5 7-7 2L-8-6Z',
  ship: 'M-10 3H10L6 8H-6ZM-1-10V1H-8ZM1-7V1H8Z',
  knight: 'M-7 8L-5 3Q3-2-1-3L-7 0L-9-4L-4-8L-5-11Q8-11 7 8Z',
}

function token(ctx: Brush, unit: Unit, stack: Unit[]) {
  const { color, symbol } = unit
  const value = Number.parseInt(color.slice(1), 16)
  const bright = (value >> 16) * 0.25 + ((value >> 8) & 255) * 0.6 + (value & 255) * 0.15 > 146
  const crest = bright ? ink : ivory
  disk(ctx, 1, 2, 16, '#0714216b')
  for (let i = Math.min(2, stack.length - 1); i > 0; i--) {
    disk(ctx, -3 * i, 2 * i, 14, stack[stack.length - i - 1]!.color)
    stroke(ctx, ink, 1.65)
  }
  disk(ctx, 0, 0, 15, ivory)
  stroke(ctx, ink, 2)
  disk(ctx, 0, 0, 12.7, color)
  stroke(ctx, ink, 1.15)
  if (Object.hasOwn(emblems, symbol)) cut(ctx, emblems[symbol]!, crest)
  else {
    ctx.fillStyle = crest
    ctx.font = 'bold 17px system-ui, sans-serif'
    ctx.fillText(symbol, 0, -0.2, 19)
  }
  if (stack.length > 1) {
    disk(ctx, 11, 10, 8.8, ink)
    stroke(ctx, ivory, 1.1)
    ctx.fillStyle = ivory
    ctx.font = 'bold 12px system-ui, sans-serif'
    ctx.fillText(String(stack.length), 11, 10, 14)
  }
}

type Box = Point & { w: number; h: number }
type Caption = Point & { size: number; name: string; color: string; city: boolean }

// Try four anchor positions, reserving the counters before placing any type.
function captions(ctx: Brush, items: Caption[], view: View) {
  const reserved: Box[] = items.map(p => ({ x: p.x, y: p.y, w: p.size, h: p.size }))
  for (const item of items) {
    const { x, y, size, name, color, city } = item
    const font = clamp(size * 0.54, 10, city ? 17 : 14)
    ctx.font = city ? `bold ${font}px Georgia, serif` : `600 ${font}px system-ui, sans-serif`
    let title = name
    const limit = Math.min(view.width * 0.45, 180)
    while (title.length > 2 && ctx.measureText(title).width > limit) title = title.slice(0, -2) + '…'
    const w = Math.min(limit, ctx.measureText(title).width) + 18
    const h = Math.ceil(font * 1.5)
    if (w > view.width - 6 || h > view.height - 6) continue
    const offset = (size + h) / 2 + 2
    const side = (w + size) / 2 + 2
    const center = clamp(x, w / 2 + 3, view.width - w / 2 - 3)
    const place = [
      { x: center, y: y + offset },
      { x: center, y: y - offset },
      { x: x + side, y },
      { x: x - side, y },
    ].find(
      p =>
        p.x - w / 2 >= 2 &&
        p.x + w / 2 <= view.width - 2 &&
        p.y - h / 2 >= 2 &&
        p.y + h / 2 <= view.height - 2 &&
        !reserved.some(
          b => Math.abs(b.x - p.x) < (b.w + w) / 2 + 1 && Math.abs(b.y - p.y) < (b.h + h) / 2 + 1,
        ),
    )
    if (!place) continue
    reserved.push({ ...place, w, h })
    const left = place.x - w / 2
    const top = place.y - h / 2
    ctx.beginPath()
    ctx.roundRect(left, top, w, h, city ? 3 : h / 2)
    ctx.fillStyle = city ? '#10212ef2' : '#142833dc'
    ctx.fill()
    stroke(ctx, city ? color : '#fff2cb94', city ? 1.3 : 0.8)
    if (city) {
      ctx.fillStyle = color
      ctx.fillRect(left + 4, top + 4, 2, h - 8)
    } else disk(ctx, left + 7, place.y, 2.2, color)
    ctx.fillStyle = ivory
    ctx.fillText(title, place.x + 2, place.y + 0.4, w - 14)
  }
}

// Keep the selected district visible while assigning region numbers in an editor.
function district(ctx: Brush, atlas: Atlas, sheet: Sheet, selected: number) {
  const region = atlas.cells[selected]!.region
  ctx.beginPath()
  sheet.tiles.forEach(({ x, y, corners }, i) => {
    if (atlas.cells[i]!.region !== region) return
    if (atlas.kind === 'stars') {
      const r = sheet.size * 0.23
      ctx.moveTo(x + r, y)
      ctx.arc(x, y, r, 0, tau)
      return
    }
    corners.forEach((p, k) => {
      if (p.neighbor < 0 || atlas.cells[p.neighbor]!.region === region) return
      const prev = corners[(k + corners.length - 1) % corners.length]!
      ctx.moveTo(prev.x, prev.y)
      ctx.lineTo(p.x, p.y)
    })
  })
  stroke(ctx, '#1423338a', 2)
  ctx.setLineDash([4, 3])
  stroke(ctx, '#fff6ccba', 1.2)
  ctx.setLineDash([])
}

function ranks(ctx: Brush, atlas: Atlas, sheet: Sheet) {
  if (sheet.size < 20) return
  const { columns, rows } = atlas
  const font = clamp(sheet.size * 0.2, 9, 15)
  ctx.font = `bold ${font}px Georgia,serif`
  ctx.textBaseline = 'bottom'
  ctx.textAlign = 'right'
  for (let col = 0; col < columns; col++) {
    const text = cellAddress(atlas, col).column
    ctx.fillStyle = (rows - 1 + col) % 2 ? ivory : ink
    ctx.fillText(text, (col + 1) * sheet.dx - 4, rows * sheet.dy - 3)
  }
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  for (let row = 0; row < rows; row++) {
    ctx.fillStyle = row % 2 ? ivory : ink
    ctx.fillText(String(cellAddress(atlas, row * columns).row), 4, row * sheet.dy + 3)
  }
}

function pieces(ctx: Brush, atlas: Atlas, sheet: Sheet, view: View) {
  const { size, tiles } = sheet
  const { selected, motion, width } = view
  const captionsToDraw: Caption[] = []
  const cityCells = new Set(atlas.cities.map(city => city.cell))
  const stacks = new Map<number, Unit[]>()
  let moving: { unit: Unit; point: Point } | undefined

  for (const city of atlas.cities) {
    if (!city.radius || (selected !== city.cell && atlas.kind !== 'provinces')) continue
    const { x, y } = tiles[city.cell]!
    ctx.beginPath()
    ctx.ellipse(x, y, city.radius * sheet.dx, city.radius * sheet.dy, 0, 0, tau)
    ctx.fillStyle = city.color + '25'
    ctx.fill()
    ctx.setLineDash([4, 4])
    stroke(ctx, '#132d3688', 2.8)
    stroke(ctx, city.color, 1.35)
    ctx.setLineDash([])
  }
  const target = !motion && view.preview ? atlas.units.find(unit => unit.id === view.preview!.id) : undefined
  if (target && view.preview) {
    const route = view.preview.route
    if (route.length > 1 && route[0] === target.cell && route.every(index => tiles[index]))
      journey(ctx, { route, color: target.color }, atlas.kind === 'planet', sheet, view, 1)
    const origin = tiles[target.cell]!
    ctx.beginPath()
    ctx.arc(origin.x, origin.y, Math.max(9, size * 0.54), 0, tau)
    stroke(ctx, ink, 4)
    stroke(ctx, target.color, 2)
  }
  for (const unit of atlas.units) {
    const active =
      motion !== undefined && motion.id === unit.id && motion.progress < 1 && unit.route.length > 1
    if (active || (!motion && !target && unit.cell === selected && unit.route.length > 1)) {
      const point = journey(ctx, unit, atlas.kind === 'planet', sheet, view, active ? motion.progress : 1)
      if (active) {
        moving = { unit, point }
        continue
      }
    }
    const stack = stacks.get(unit.cell) ?? []
    stack.push(unit)
    stacks.set(unit.cell, stack)
  }
  if (selected !== undefined && tiles[selected]) {
    if (view.grid && atlas.kind !== 'provinces') district(ctx, atlas, sheet, selected)
    outline(ctx, tiles[selected]!, size)
    ctx.fillStyle = '#ffc64230'
    ctx.fill()
    stroke(ctx, '#142333d9', 4)
    stroke(ctx, '#fff29e', 2.2)
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const diameter = clamp(size * 0.76, 12, 48)
  function emblem(
    point: Point,
    shared: boolean,
    city: boolean,
    piece: Unit | Atlas['cities'][number],
    stack?: Unit[],
  ) {
    const d = shared ? diameter * 0.73 : diameter
    const x = point.x + (shared ? (city ? -0.26 : 0.26) * diameter : 0)
    const y = point.y
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(d / 32, d / 32)
    if (stack) token(ctx, stack[stack.length - 1]!, stack)
    else citadel(ctx, piece.color)
    ctx.restore()
    const name =
      'population' in piece && size >= 36
        ? piece.name + ' · ' + piece.population.toLocaleString('en-US')
        : piece.name
    captionsToDraw.push({ x, y, size: d, name, color: piece.color, city })
  }
  for (const city of atlas.cities) emblem(tiles[city.cell]!, stacks.has(city.cell), true, city)
  for (const [cell, stack] of stacks)
    emblem(tiles[cell]!, cityCells.has(cell), false, stack[stack.length - 1]!, stack)
  if (moving) {
    const { point, unit } = moving
    emblem(point, false, false, unit, [unit])
    if (atlas.kind === 'planet' && Math.min(point.x, width - point.x) < diameter / 2) {
      const x = point.x + (point.x > width / 2 ? -width : width)
      ctx.save()
      ctx.translate(x, point.y)
      ctx.scale(diameter / 32, diameter / 32)
      token(ctx, unit, [unit])
      ctx.restore()
    }
  }
  if (view.labels) captions(ctx, captionsToDraw, view)
}

/** Draw in CSS pixels under the surface's existing display-density transform. */
export function paintMap(ctx: CanvasRenderingContext2D, atlas: Atlas, options: View): void {
  const { width, height } = options
  if (!(width > 0 && height > 0)) return
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.clip()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const sheet = background(ctx, atlas, options)
  if (atlas.kind === 'board' && options.labels) ranks(ctx, atlas, sheet)
  pieces(ctx, atlas, sheet, options)
  ctx.restore()
}
