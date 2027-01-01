import type { Wallpaper } from '@waterfallsim/studio/scene/macro-look'
import { grit } from '@waterfallsim/studio/ui/hardware/lathe'

/** Something to paint on, measured in CSS pixels. No control ever stands in
 * the foot, so only there may a picture be as light or as dark as it likes.
 * Everywhere else print has to stay readable on it. */
interface Sheet {
  readonly c: CanvasRenderingContext2D
  readonly w: number
  readonly h: number
  readonly foot: number
  /** 1 on a panel as wide as the window opens, less on a smaller one. */
  readonly s: number
}
type Point = readonly [x: number, y: number]

const spread = (seed: number, from: number, to: number) => from + (to - from) * grit(seed)
const deep = Math.PI / 180

function shape(c: CanvasRenderingContext2D, fill: string, points: readonly Point[]) {
  c.fillStyle = fill
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.closePath()
  c.fill()
}
function disc(c: CanvasRenderingContext2D, fill: string, x: number, y: number, radius: number) {
  c.fillStyle = fill
  c.beginPath()
  c.arc(x, y, radius, 0, 2 * Math.PI)
  c.fill()
}
/** Draw something of length 1 that grows upwards from the origin. */
function placed(c: CanvasRenderingContext2D, x: number, y: number, turn: number, size: number, draw: () => void) {
  c.save()
  c.translate(x, y)
  c.rotate(turn * deep)
  c.scale(size, size)
  draw()
  c.restore()
}

/** Half of a monstera leaf, split between its veins. */
const half = 'C.04 .12 .14 .2 .26 .18C.42 .16 .56 .04 .59 -.1Q.4 -.05 .2 -.1Q.42 -.13 .61 -.2C.64 -.28 .62 -.36 .57 -.42Q.38 -.27 .17 -.26Q.38 -.35 .55 -.49C.53 -.58 .48 -.65 .42 -.7Q.3 -.52 .13 -.44Q.28 -.59 .37 -.76C.32 -.84 .27 -.88 .22 -.91' +
  'Q.17 -.74 .08 -.62Q.14 -.81 .17 -.95C.1 -1.02 .05 -1.07 0 -1.12Z'
const veins = 'M0 .3V-1.08M0 -.02Q.2 .02 .42 .06M0 -.06Q.28 -.1 .56 -.24M0 -.2Q.26 -.3 .5 -.54M0 -.4Q.2 -.56 .34 -.78M0 -.62Q.12 -.78 .15 -.92'
function monstera(c: CanvasRenderingContext2D, fill: string, vein: string) {
  const leaf = new Path2D(`M0 0${half}`), ribs = new Path2D(veins)
  for (const side of [1, -1]) {
    c.save()
    c.scale(side, 1)
    c.fillStyle = fill
    c.fill(leaf)
    c.strokeStyle = vein
    c.lineWidth = 0.013
    c.stroke(ribs)
    c.restore()
  }
}
function palm(c: CanvasRenderingContext2D, fill: string, vein: string) {
  c.fillStyle = fill
  const pairs = 17
  for (let i = 0; i < pairs; i++) {
    const t = 0.1 + 0.9 * i / pairs, x = 0.22 * t * t, y = -t
    const reach = 0.46 * Math.sin(Math.PI * (0.16 + 0.8 * t)) ** 0.8 + 0.05
    for (const side of [1, -1]) placed(c, x, y, side * (74 - 48 * t) + 22 * t, reach, () => {
      c.beginPath()
      c.moveTo(0, 0.04)
      c.quadraticCurveTo(0.075, -0.42, side * 0.09, -1)
      c.quadraticCurveTo(-0.075, -0.42, 0, 0.04)
      c.fill()
    })
  }
  c.strokeStyle = vein
  c.lineWidth = 0.012
  c.beginPath()
  c.moveTo(0, 0.2)
  c.quadraticCurveTo(0, -0.5, 0.22, -1)
  c.stroke()
}
function hibiscus(c: CanvasRenderingContext2D) {
  for (let i = 0; i < 5; i++) placed(c, 0, 0, i * 72 + 10, 1, () => {
    c.fillStyle = i % 2 ? '#d41c5c' : '#e0245e'
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(-0.3, -0.2, -0.62, -0.62, -0.4, -0.86)
    c.bezierCurveTo(-0.3, -1.02, -0.16, -0.9, -0.06, -1)
    c.bezierCurveTo(0.06, -1.08, 0.18, -0.92, 0.32, -0.94)
    c.bezierCurveTo(0.62, -0.84, 0.4, -0.24, 0, 0)
    c.fill()
    c.strokeStyle = '#a80f45'
    c.lineWidth = 0.022
    c.beginPath()
    for (const lean of [-0.2, 0, 0.2]) {
      c.moveTo(0, -0.1)
      c.quadraticCurveTo(lean * 0.5, -0.4, lean, -0.7)
    }
    c.stroke()
  })
  disc(c, '#7d0a35', 0, 0, 0.17)
  // The one bright spot. Both flowers have their hearts in the foot.
  c.strokeStyle = '#ffd23f'
  c.lineWidth = 0.06
  c.beginPath()
  c.moveTo(0, 0)
  c.quadraticCurveTo(0.12, -0.02, 0.34, 0.12)
  c.stroke()
  for (const [x, y] of [[0.2, -0.06], [0.24, 0.12], [0.31, 0], [0.33, 0.21], [0.41, 0.1]] as const) disc(c, '#ffd23f', x, y, 0.045)
}

function tropical({ c, w, h, s }: Sheet) {
  c.fillStyle = '#007d72'
  c.fillRect(0, 0, w, h)
  const leaf = (kind: typeof palm, x: number, y: number, turn: number, size: number, fill: string, vein: string) =>
    placed(c, x, y, turn, size * s, () => kind(c, fill, vein))
  leaf(palm, w + 20 * s, h * 0.3, -62, 330, '#006a5e', '#007d72')
  leaf(palm, -30 * s, h * 0.52, 48, 340, '#006a5e', '#007d72')
  leaf(monstera, w * 0.98, -24 * s, -136, 210, '#00563f', '#0b7a58')
  leaf(palm, -10 * s, -30 * s, 128, 300, '#004a3a', '#006a50')
  leaf(monstera, -26 * s, h - 40 * s, 38, 230, '#00563f', '#0b7a58')
  leaf(palm, w * 0.42, h + 40 * s, 64, 300, '#003f35', '#006a50')
  leaf(monstera, w + 24 * s, h - 8 * s, -46, 270, '#0f7a3a', '#0a5c2c')
  leaf(monstera, w * 0.62, h + 74 * s, -14, 170, '#00563f', '#0b7a58')
  placed(c, w - 74 * s, h - 34 * s, 0, 62 * s, () => hibiscus(c))
  placed(c, 34 * s, h - 16 * s, 40, 44 * s, () => hibiscus(c))
}

function space({ c, w, h, s }: Sheet) {
  c.fillStyle = '#080a12'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < w * h / 1300; i++)
    disc(c, i % 7 ? '#4d5670' : '#6c7384', grit(i * 3) * w, grit(i * 3 + 1) * h, spread(i * 3 + 2, 0.4, i % 7 ? 0.9 : 1.5))
  const R = 232 * s, x = w * 0.75, y = h - 26 * s, tilt = -11 * deep
  const rings = [[1.24, 4, '#5a4d3a'], [1.32, 8, '#857050'], [1.4, 4, '#5a4d3a'], [1.47, 11, '#857050'], [1.58, 8, '#6d5c42'], [1.65, 3, '#857050']] as const
  const ring = (from: number, to: number) => {
    for (const [at, wide, colour] of rings) {
      c.lineWidth = wide * s
      c.strokeStyle = colour
      c.beginPath()
      c.ellipse(x, y, R * at, R * at * 0.2, tilt, from, to)
      c.stroke()
    }
  }
  ring(0, Math.PI)
  c.save()
  c.beginPath()
  c.arc(x, y, R, 0, 2 * Math.PI)
  c.clip()
  c.translate(x, y)
  c.rotate(tilt)
  // Belts of cloud, as flat as print. Each lies over the one above it.
  for (const [top, colour, wave] of [
    [-1, '#7b2c12', 0], [-0.86, '#a03c17', 1], [-0.7, '#b05f18', 2], [-0.62, '#8a3415', 1], [-0.5, '#a8551a', 3], [-0.34, '#6d2611', 2],
    [-0.27, '#a03c17', 2], [-0.14, '#b05f18', 3], [0.02, '#7b2c12', 2], [0.14, '#5c1f0f', 1],
  ] as const) {
    c.fillStyle = colour
    c.beginPath()
    c.moveTo(-R, R)
    for (let across = -R; across <= R + 8; across += 8 * s) c.lineTo(across, top * R + wave * 1.3 * s * Math.sin(across / (58 * s) + top * 9))
    c.lineTo(R, R)
    c.fill()
  }
  for (const [wide, colour] of [[1.35, '#a8551a'], [1, '#6d2611'], [0.62, '#b05f18']] as const) {
    c.fillStyle = colour
    c.beginPath()
    c.ellipse(-0.3 * R, -0.35 * R, 0.16 * R * wide, 0.065 * R * wide, 0, 0, 2 * Math.PI)
    c.fill()
  }
  c.restore()
  // The night side.
  c.save()
  c.beginPath()
  c.arc(x, y, R + 1, 0, 2 * Math.PI)
  c.arc(x - 26 * s, y - 16 * s, R * 1.02, 0, 2 * Math.PI)
  c.clip('evenodd')
  c.beginPath()
  c.arc(x, y, R + 0.5, 0, 2 * Math.PI)
  c.fillStyle = '#1c0a08'
  c.fill()
  c.restore()
  // Seen from a little below, so the near side of the rings passes in front.
  ring(Math.PI, 2 * Math.PI)
}

function ice({ c, w, h, foot, s }: Sheet) {
  c.fillStyle = '#a5d6e8'
  c.fillRect(0, 0, w, h)
  const sea = h - foot * 0.72
  disc(c, '#bce2ef', w * 0.3, sea - 230 * s, 150 * s)
  disc(c, '#e3f4fa', w * 0.3, sea - 230 * s, 96 * s)
  // One berg after another, as flat faces of light and shade.
  const berg = (left: number, wide: number, high: number, faces: readonly (readonly [string, ...Point[]])[]) => {
    for (const [fill, ...points] of faces) shape(c, fill, points.map(([x, y]) => [left + x * wide, sea - y * high]))
  }
  berg(w * -0.08, w * 0.62, 150 * s, [
    ['#86c1da', [0, 0], [0.06, 0.4], [0.2, 0.62], [0.3, 1], [0.44, 0.74], [0.6, 0.82], [0.76, 0.4], [0.94, 0.26], [1, 0]],
    ['#d9eff6', [0.3, 1], [0.44, 0.74], [0.4, 0.3], [0.26, 0.42]],
    ['#62a8c9', [0.2, 0.62], [0.3, 1], [0.26, 0.42], [0.12, 0]],
    ['#d9eff6', [0.6, 0.82], [0.76, 0.4], [0.7, 0.2], [0.58, 0.36]],
  ])
  berg(w * 0.36, w * 0.76, 330 * s, [
    ['#8cc6dd', [0, 0], [0.05, 0.2], [0.16, 0.3], [0.24, 0.62], [0.34, 0.74], [0.46, 1], [0.58, 0.8], [0.66, 0.86], [0.84, 0.5], [1, 0.4], [1, 0]],
    ['#f3fafd', [0.46, 1], [0.58, 0.8], [0.5, 0.46], [0.36, 0.52], [0.34, 0.74]],
    ['#62a8c9', [0.24, 0.62], [0.34, 0.74], [0.36, 0.52], [0.26, 0.2], [0.16, 0.3]],
    ['#dff1f8', [0.36, 0.52], [0.5, 0.46], [0.56, 0.12], [0.42, 0], [0.26, 0.2]],
    ['#5a9fc3', [0.58, 0.8], [0.66, 0.86], [0.7, 0.4], [0.5, 0.46]],
    ['#f3fafd', [0.66, 0.86], [0.84, 0.5], [0.78, 0.3], [0.7, 0.4]],
    ['#76b6d2', [0.7, 0.4], [0.78, 0.3], [0.74, 0], [0.56, 0.12], [0.5, 0.46]],
    ['#dff1f8', [0.05, 0.2], [0.16, 0.3], [0.26, 0.2], [0.18, 0], [0.04, 0]],
  ])
  c.fillStyle = '#0a4a72'
  c.fillRect(0, sea, w, h - sea)
  shape(c, '#2f80ab', [[w * 0.42, sea], [w * 1.1, sea], [w * 0.98, h], [w * 0.6, h]])
  shape(c, '#2f80ab', [[w * -0.06, sea], [w * 0.42, sea], [w * 0.3, sea + foot * 0.5], [w * 0.08, sea + foot * 0.5]])
  c.fillStyle = '#8fd0e8'
  for (let i = 0; i < 22; i++) {
    const y = sea + 5 + (i % 5) * foot * 0.14, long = spread(i, 18, 90) * s
    c.fillRect(spread(i + 60, -0.1, 1) * w, y, long, 2)
  }
}

/** The part of a polygon on the near side of a line. */
function cut(points: readonly Point[], nx: number, ny: number, limit: number) {
  const kept: Point[] = []
  points.forEach(([x, y], i) => {
    const [u, v] = points[(i + 1) % points.length]!, a = x * nx + y * ny - limit, b = u * nx + v * ny - limit
    if (a <= 0) kept.push([x, y])
    if (a < 0 !== b < 0) kept.push([x + (u - x) * a / (a - b), y + (v - y) * a / (a - b)])
  })
  return kept
}
function lava({ c, w, h, foot, s }: Sheet) {
  const melt = c.createLinearGradient(0, 0, 0, h), line = (h - foot) / h
  melt.addColorStop(0, '#6e1c0a')
  melt.addColorStop(line * 0.7, '#b8340c')
  melt.addColorStop(line, '#cb3f0e')
  melt.addColorStop(line + (1 - line) * 0.4, '#ff7a1a')
  melt.addColorStop(1, '#ffc93c')
  c.fillStyle = melt
  c.fillRect(0, 0, w, h)
  const pitch = 74 * s, across = Math.ceil(w / pitch) + 2, down = Math.ceil(h / pitch) + 2
  const seed = (i: number, j: number): Point => [
    (i - 0.5 + (j % 2) * 0.5 + spread(i * 91 + j * 17, -0.36, 0.36)) * pitch, (j - 0.5 + spread(i * 53 + j * 29 + 7, -0.36, 0.36)) * pitch,
  ]
  for (let j = 0; j <= down; j++) for (let i = 0; i <= across; i++) {
    const [x, y] = seed(i, j), near = Math.max(0, Math.min(1, y / h))
    const gap = (1.1 + 1.9 * near ** 2 + 5 * Math.max(0, (y - h + foot * 2) / (foot * 2))) * s
    let cell: Point[] = [[x - 2 * pitch, y - 2 * pitch], [x + 2 * pitch, y - 2 * pitch], [x + 2 * pitch, y + 2 * pitch], [x - 2 * pitch, y + 2 * pitch]]
    for (let v = j - 2; v <= j + 2; v++) for (let u = i - 2; u <= i + 2; u++) {
      if (u === i && v === j) continue
      const [a, b] = seed(u, v), far = Math.hypot(a - x, b - y), nx = (a - x) / far, ny = (b - y) / far
      cell = cut(cell, nx, ny, x * nx + y * ny + far / 2 - gap)
    }
    if (cell.length < 3) continue
    c.lineJoin = 'round'
    const tone = Math.floor(grit(i * 7 + j * 131) * 3)
    c.strokeStyle = ['#1a1110', '#231614', '#2c1b18'][tone]!
    c.lineWidth = 5 * s
    shape(c, c.strokeStyle, cell)
  }
}

function ruins({ c, w, h, foot, s }: Sheet) {
  c.fillStyle = '#e2c28a'
  c.fillRect(0, 0, w, h)
  const ground = h - foot, steps = 6, top = ground * 0.24, rise = (ground - top) / steps
  disc(c, '#efd9ab', w * 0.5, top, 170 * s)
  const reach = (i: number) => w * (0.2 + 0.09 * i)
  // The temple house on top, then one terrace after another.
  c.fillStyle = '#cda163'
  c.fillRect(w * 0.5 - 62 * s, top - 62 * s, 124 * s, 62 * s)
  c.fillStyle = '#e8cd9a'
  c.fillRect(w * 0.5 - 72 * s, top - 72 * s, 144 * s, 12 * s)
  c.fillStyle = '#b58850'
  c.fillRect(w * 0.5 - 15 * s, top - 42 * s, 30 * s, 42 * s)
  for (let i = 0; i < steps; i++) {
    const y = top + i * rise, left = w / 2 - reach(i), wide = reach(i) * 2, slope = rise * 0.12
    shape(c, i % 2 ? '#c89b5c' : '#cfa468', [[left + slope, y], [left + wide - slope, y], [left + wide, y + rise], [left, y + rise]])
    c.fillStyle = '#b58850'
    for (let row = 1; row < 3; row++) c.fillRect(left, y + row * rise / 3, wide, 1)
    for (let row = 0; row < 3; row++) for (let x = left + (row % 2 ? 22 : 44) * s; x < left + wide; x += 46 * s) c.fillRect(x, y + row * rise / 3, 1, rise / 3)
    c.fillStyle = '#ecd3a2'
    c.fillRect(left + slope - 4 * s, y, wide - 2 * slope + 8 * s, 5 * s)
    c.fillStyle = '#b0824b'
    c.fillRect(left + slope - 4 * s, y + 5 * s, wide - 2 * slope + 8 * s, 3 * s)
  }
  const stair = 46 * s
  c.fillStyle = '#d9b57a'
  c.fillRect(w / 2 - stair, top, stair * 2, ground - top)
  c.fillStyle = '#c69c5f'
  for (let y = top; y < ground; y += 10 * s) c.fillRect(w / 2 - stair, y, stair * 2, 2 * s)
  c.fillStyle = '#ecd3a2'
  c.fillRect(w / 2 - stair - 9 * s, top, 9 * s, ground - top)
  c.fillRect(w / 2 + stair, top, 9 * s, ground - top)
  // A carved band of stepped frets along the ground.
  c.fillStyle = '#6b4120'
  c.fillRect(0, ground, w, foot)
  c.fillStyle = '#ecd3a2'
  c.fillRect(0, ground, w, 4 * s)
  const unit = foot / 9, count = Math.max(3, Math.round(w / (unit * 11))), wide = w / count
  c.fillStyle = '#d5aa6b'
  for (let i = 0; i < count; i++) {
    const x = i * wide, at = (a: number, b: number, l: number, t: number) => c.fillRect(x + a * wide / 11, ground + b * unit, l * wide / 11 + 0.3, t * unit + 0.3)
    at(0, 7, 11, 1)
    at(0, 6, 5, 1)
    at(0, 5, 4, 1)
    at(0, 4, 3, 1)
    at(0, 3, 2, 1)
    at(0, 2, 1, 1)
    at(4, 2, 6, 1)
    at(9, 2, 1, 4)
    at(6, 4, 1, 2)
    at(6, 5, 4, 1)
  }
}

/** A lit glass tube on the wall, with its own light around it. */
function tube(c: CanvasRenderingContext2D, colour: string, run: Path2D, wide: number, core?: string) {
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.strokeStyle = colour
  for (const [more, light] of [[8, 0.07], [5, 0.1], [2.8, 0.17], [1, 1]] as const) {
    c.globalAlpha = light
    c.lineWidth = wide * more
    c.stroke(run)
  }
  if (!core) return
  c.strokeStyle = core
  c.lineWidth = wide * 0.36
  c.stroke(run)
}
function neon({ c, w, h, foot, s }: Sheet) {
  c.fillStyle = '#0c1119'
  c.fillRect(0, 0, w, h)
  const brick = 14 * s
  c.fillStyle = '#121a25'
  for (let row = 0; row * brick < h; row++) for (let x = -(row % 2) * 18 * s; x < w; x += 36 * s) c.fillRect(x + 1, row * brick + 1, 36 * s - 2, brick - 2)
  // A sun going down behind three waves. Red and blue are what neon and argon
  // burn like, and both are dark enough to print on.
  const sea = h - foot * 0.86, x = w * 0.74, R = 118 * s, wide = 4.4 * s
  const level = (up: number) => {
    const half = Math.sqrt(R * R - up * up)
    return `M${x - half} ${sea - up}H${x + half}`
  }
  tube(c, '#df2f1e', new Path2D(`M${x - R} ${sea}A${R} ${R} 0 0 1 ${x + R} ${sea}`), wide)
  tube(c, '#df2f1e', new Path2D([0.16, 0.34, 0.54, 0.76].map(up => level(up * R)).join('')), wide * 0.8)
  let rays = ''
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * i / 10, from = R * 1.2, to = R * (i % 2 ? 1.36 : 1.55)
    rays += `M${x - from * Math.cos(a)} ${sea - from * Math.sin(a)}L${x - to * Math.cos(a)} ${sea - to * Math.sin(a)}`
  }
  tube(c, '#a86400', new Path2D(rays), wide * 0.8)
  const long = 46 * s
  for (let row = 0; row < 3; row++) {
    const y = sea + foot * (0.17 + row * 0.26), rise = foot * 0.13
    let run = `M${-long * (1 + row * 0.33)} ${y}`
    for (let at = -long * (1 + row * 0.33); at < w + long; at += long) run += `q${long * 0.25} ${-rise * 1.6} ${long * 0.5} 0t${long * 0.5} 0`
    tube(c, ['#1f8fff', '#12b4ff', '#2ad4ff'][row]!, new Path2D(run), wide, '#e4fbff')
  }
}

const scenes: Partial<Record<Wallpaper, (sheet: Sheet) => void>> = {
  Tropical: tropical, Space: space, Ice: ice, Lava: lava, Ruins: ruins, Neon: neon,
}
export const isPainted = (kind: Wallpaper | undefined) => !!kind && Object.hasOwn(scenes, kind)

/** Paints a wallpaper once, for one size of panel. */
export function paint(canvas: HTMLCanvasElement, kind: Wallpaper, w: number, h: number, density: number) {
  canvas.width = Math.round(w * density)
  canvas.height = Math.round(h * density)
  const c = canvas.getContext('2d')!
  c.scale(canvas.width / w, canvas.height / h)
  scenes[kind]?.({ c, w, h, foot: Math.min(52, h * 0.16), s: Math.max(0.42, Math.min(1.1, w / 554)) })
}
