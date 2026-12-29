import { siteAt, type Course } from '../sim/dive-course'
import { diverPose, diveTiming, launch, path, type DiverPose } from '../sim/diver'
import { SwimmerMesh } from '../sim/swimmer-mesh'
import type { Terrain } from '../sim/terrain'
import { DiverView, viewAt, type View } from './diver-view'

const paper = '#fff2c5',
  dark = '#102f34',
  yellow = '#ffcf48'
const random = (n: number) => (((Math.sin(n * 17.93 + 1.1) * 43758.5453) % 1) + 1) % 1
const width = 840,
  height = 372
type Paint = CanvasRenderingContext2D
function line(g: Paint, points: number[][], color: string, size = 1) {
  g.beginPath()
  for (const p of points) g.lineTo(p[0]!, p[1]!)
  g.lineWidth = size
  g.strokeStyle = color
  g.stroke()
}
function polygon(g: Paint, points: number[][], color: string) {
  g.beginPath()
  for (const p of points) g.lineTo(p[0]!, p[1]!)
  g.fillStyle = color
  g.fill()
}
function dot(g: Paint, x: number, y: number, r: number, color: string) {
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fillStyle = color
  g.fill()
}

function backdrop(g: Paint) {
  g.fillStyle = '#f4b65a'
  g.fillRect(0, 0, width, height)
  dot(g, 675, 88, 57, paper)
  for (let i = 0; i < 65; i++) {
    g.fillStyle = i % 2 ? '#ffd278' : '#fff3c075'
    g.fillRect(width * random(i), random(i + 9) * 159, random(i - 11) * 120, 1 + random(i + 2) * 3)
  }
  for (const [k, shade] of ['#db7950', '#a95242', '#506962', '#284c49'].entries()) {
    const points = [[0, height]]
    for (let i = 0; i <= 110; i++) {
      const x = i * 8
      const y =
        76 +
        k * 43 +
        45 * Math.sin(x * 0.009 + 2 * k) +
        26 * Math.cos(x * 0.021 + k) +
        38 * random(k + Math.floor(i / 9)) +
        14 * random(i)
      points.push([x, y])
      if (k > 1) {
        const h = 10 + (8 + k * 6) * random(i + 123)
        for (let j = 0; j < 3; j++) {
          const away = 5 + 2 * j
          polygon(
            g,
            [
              [x, y - h + j * h * 0.22],
              [x - away, y - h * 0.4 + j * h * 0.26],
              [x + away, y - h * 0.4 + j * h * 0.26],
            ],
            shade,
          )
        }
      }
    }
    polygon(g, [...points, [width, height]], shade)
  }
  polygon(
    g,
    [
      [0, 50],
      [73, 28],
      [116, 41],
      [205, 63],
      [213, 181],
      [256, 222],
      [222, 372],
      [0, 372],
    ],
    '#193f43',
  )
  for (let j = 0; j < 22; j++) {
    const x = 107 + random(j + 3) * 96,
      y = 41 + (x - 107) * 0.21
    g.fillStyle = ['#77b6ad', '#a2d6bf', '#f7e4b5', '#4c9c99'][j % 4]!
    const w = 4 + random(23 + j) * 16
    polygon(
      g,
      [
        [x, y],
        [x + w, y],
        [x + w + 10, 206],
        [x + 33, 372],
        [x - 17, 372],
        [x + 6, 187],
      ],
      String(g.fillStyle),
    )
    g.fillStyle = '#f8eec1'
    g.fillRect(x + 3, y + random(j) * 168, 1.8, 18 + random(j) * 67)
  }
  for (let j = 0; j < 55; j++)
    dot(g, 152 + random(j + 39) * 167, 346 + random(j + 21) * 60, 6 + random(j) * 31, '#bcd9c56b')
  for (let j = 0; j < 5; j++) {
    const x = 537 + 15 * j,
      y = 39 + 6 * Math.cos(j)
    line(
      g,
      [
        [x, y],
        [x + 5, y + 3],
        [x + 11, y - 1],
      ],
      dark,
      1.6,
    )
  }
}

function rock(g: Paint, x: number, y: number, sign: number) {
  const pt = (a: number, b: number) => [x + sign * a, y + b]
  polygon(g, [pt(0, 0), pt(900, 0), pt(900, 440), pt(45, 440), pt(37, 110), pt(13, 75)], dark)
  for (let i = 0; i < 28; i++) {
    const left = 8 + (i % 3) * 9,
      top = 7 + i * 14
    polygon(
      g,
      [pt(left + top * 0.16, top), pt(900, top), pt(900, top + 9), pt(left + 49 + top * 0.15, top + 8)],
      ['#245358', '#42645b', '#37605b', '#315050'][i % 4]!,
    )
  }
  line(g, [pt(1, 1), pt(900, 1)], '#d1bd72', 5)
  line(g, [pt(2, 6), pt(900, 6)], '#976241', 4)
}

function guides(g: Paint, p: DiverPose, v: View) {
  for (const a of [p.far, p.near]) {
    const col = a === p.far ? '#82fafa' : yellow
    const chain = [
      a.toe,
      a.ankle,
      a.knee,
      a.hip,
      p.pelvis,
      p.waist,
      p.chest,
      p.head,
      p.chest,
      a.shoulder,
      a.elbow,
      a.wrist,
      a.hand,
    ]
    const pts = chain.map(a => [...v.mark(a)])
    line(g, pts, dark, 4)
    line(g, pts, col, 1.8)
    for (const [x, y] of pts) {
      dot(g, x!, y!, 4.2, dark)
      dot(g, x!, y!, 2.4, col)
    }
  }
  // These angles live in the picture plane. They change with orbit, just
  // as they do when measuring a camera frame with a protractor.
  type Point = DiverPose['head']
  function angle(a: Point, b: Point, c: Point) {
    const [x, y] = v.mark(b)
    const direction = (point: Point) => {
      const [u, w] = v.mark(point)
      return Math.hypot(u - x, w - y) < 1 ? NaN : Math.atan2(w - y, u - x)
    }
    const start = direction(a),
      delta = direction(c) - start
    if (!Number.isFinite(delta)) return '—'
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
    const radius = Math.max(6, Math.min(38, v.scale * 0.114))
    g.beginPath()
    g.arc(x, y, radius, start, start + turn, turn < 0)
    g.lineWidth = 5
    g.strokeStyle = dark
    g.stroke()
    g.lineWidth = 2.5
    g.strokeStyle = paper
    g.stroke()
    return Math.round((Math.abs(turn) * 180) / Math.PI) + '°'
  }
  const { shoulder, elbow, wrist, hip, knee, ankle } = p.near
  const labels = [
    ['Elbow', angle(shoulder, elbow, wrist)],
    ['Hip', angle(p.chest, hip, knee)],
    ['Knee', angle(hip, knee, ankle)],
  ] as const
  g.save()
  g.fillStyle = '#092d30e8'
  g.fillRect(14, 14, 158, 127)
  g.fillStyle = yellow
  g.font = 'bold 17px monospace'
  g.fillText('NEAR · VIEW', 26, 40)
  g.font = 'bold 21px monospace'
  for (const [i, [name, value]] of labels.entries()) {
    g.textAlign = 'left'
    g.fillStyle = paper
    g.fillText(name, 26, 69 + i * 29)
    g.textAlign = 'right'
    g.fillStyle = yellow
    g.fillText(value, 161, 69 + i * 29)
  }
  const cm = v.scale > 500 ? 10 : v.scale < 65 ? 100 : 50
  const pixels = (cm * v.scale) / 100
  g.fillStyle = '#092d30e8'
  g.fillRect(14, 302, Math.max(112, pixels + 28), 57)
  g.fillStyle = paper
  g.fillRect(28, 323, pixels, 2)
  for (let i = 0; i <= 10; i++) g.fillRect(27 + (i * pixels) / 10, 325, 2, i % 5 === 0 ? -14 : -7)
  g.textAlign = 'left'
  g.font = 'bold 19px monospace'
  g.fillText(cm + ' cm', 27, 349)
  g.restore()
}

// Lengths here are orthographic projections in the current camera plane.
// The middle mark is the angle vertex, or a point on the desired circle arc.
export type Mark = [number, number]
export type Tool = 'Ruler' | 'Angle' | 'Arc'

export function measure(tool: Tool, points: Mark[], scale: number, g?: Paint) {
  const [a, b, c] = points
  const pen = '#83ffe4'
  if (g && points.length) {
    line(g, points, dark, 5)
    line(g, points, pen, 2)
    for (const [x, y] of points) {
      dot(g, x, y, 6, dark)
      dot(g, x, y, 3.5, pen)
    }
  }
  if (!a) return 'Tap start on figure'
  if (!b) return tool === 'Angle' ? 'Tap vertex' : tool === 'Arc' ? 'Tap point on arc' : 'Tap end'
  const cm = (pixels: number) => ((pixels * 100) / scale).toFixed(1)
  const dx = b[0] - a[0],
    dy = b[1] - a[1]
  const length = Math.hypot(dx, dy)
  if (tool === 'Ruler') return cm(length) + ' cm'
  if (!c) return 'Tap end'
  const x = c[0] - a[0],
    y = c[1] - a[1]
  const area = dx * y - dy * x
  let centre: Mark, radius: number, start: number, sweep: number, result: string
  if (tool === 'Angle') {
    const second = Math.hypot(x - dx, y - dy)
    if (Math.min(length, second) < 1) return 'Marks overlap'
    centre = b
    radius = Math.min(length / 2, second / 2, 42)
    start = Math.atan2(-dy, -dx)
    sweep = Math.atan2(-area, dx * (dx - x) + dy * (dy - y))
    result = ((Math.abs(sweep) * 180) / Math.PI).toFixed(1) + '°'
  } else {
    if (Math.abs(area) < 1) return 'No circle'
    const u = length * length,
      v = x * x + y * y
    const cx = (u * y - v * dy) / (2 * area),
      cy = (v * dx - u * x) / (2 * area)
    centre = [a[0] + cx, a[1] + cy]
    radius = Math.hypot(cx, cy)
    start = Math.atan2(-cy, -cx)
    const end = Math.atan2(y - cy, x - cx)
    const circle = 2 * Math.PI
    const direction = Math.sign(area)
    sweep = direction * ((direction * (end - start) + circle) % circle)
    result = 'Arc ' + cm(radius * Math.abs(sweep)) + ' cm'
  }
  if (g) {
    g.beginPath()
    g.arc(...centre, radius, start, start + sweep, sweep < 0)
    g.strokeStyle = dark
    g.lineWidth = 6
    g.stroke()
    g.strokeStyle = pen
    g.lineWidth = 3
    g.stroke()
  }
  return result
}

export const cameras = ['Follow', 'Course', 'Face', 'Feet', 'Hands']
export class DivePicture {
  private readonly mesh = new SwimmerMesh()
  private readonly view = new DiverView(width, height)
  private readonly figure = document.createElement('canvas')
  private readonly plate = document.createElement('canvas')

  constructor() {
    for (const canvas of [this.figure, this.plate]) {
      canvas.width = width
      canvas.height = height
    }
    backdrop(this.plate.getContext('2d')!)
  }

  paint(
    target: HTMLCanvasElement,
    c: Course,
    t: number,
    suit: number,
    angle: number,
    mode: number,
    rig: boolean,
    gravity: number,
  ) {
    const g = target.getContext('2d')!
    const timing = diveTiming(c, gravity, 0, suit),
      p = diverPose(c, t, timing)
    const wide = mode === 1
    const focus = [p.pelvis, p.pelvis, p.head, p.near.ankle, p.near.wrist][mode]!
    const scale = wide
      ? Math.min(750 / (c.distance + 4), 320 / (c.height + 4))
      : mode === 0
        ? 143
        : mode === 2
          ? 895
          : 665
    const v = wide
      ? viewAt((c.distance - 1.8) * 0.5, c.height * 0.5, scale, 420, 215, 0)
      : viewAt(focus.x, focus.y, scale, 420 + focus.z * scale * Math.sin((angle * Math.PI) / 180), 191, angle)
    const water = v.project(0, 0, 0)[1]
    if (mode < 2) g.drawImage(this.plate, 0, 0)
    else {
      g.fillStyle = '#265256'
      g.fillRect(0, 0, width, height)
      for (let j = 0; j < width; j += 36)
        line(
          g,
          [
            [j, 0],
            [j, height],
          ],
          '#376769',
        )
      for (let j = 0; j < height; j += 36)
        line(
          g,
          [
            [0, j],
            [width, j],
          ],
          '#376769',
        )
    }
    if (mode < 2) {
      const left = v.project(0, c.height, 0),
        right = v.project(c.distance, c.shore, 0)
      const sign = Math.cos((angle * Math.PI) / 180) < 0 && !wide ? -1 : 1
      if (wide || Math.abs(Math.cos((angle * Math.PI) / 180)) > 0.23) {
        if (t < timing.surface || wide)
          rock(
            g,
            left[0],
            v.project(
              0,
              t < launch && !wide ? c.approach[Math.max(0, Math.round(-10 * p.pelvis.x))]! : c.height,
              0,
            )[1],
            -sign,
          )
        if (t > timing.surface || wide) rock(g, right[0], right[1], sign)
      }
      if (water < height) {
        g.fillStyle = '#11727cde'
        g.fillRect(0, water, width, height - water)
        for (let i = 0; i < 210; i++) {
          g.fillStyle = ['#8bc6ae', '#329597', '#185869', '#49a19d'][i % 4]!
          g.fillRect(
            (random(i) * width + t * 17) % width,
            water + random(i + 202) * Math.max(500, height - water),
            3 + random(i + 99) * 66,
            1 + random(i) * 2,
          )
        }
        g.fillStyle = '#faf2c4'
        g.fillRect(0, water, width, 2.4)
      }
      if (wide) {
        for (let i = 0; i < 99; i++) {
          const at = path(c, (i * timing.end) / 99, timing)
          const [x, y] = v.project(at.x, at.y, 0)
          dot(g, x, y, 1.7, paper)
        }
      }
    }
    const draw = this.figure.getContext('2d')!
    draw.putImageData(
      new ImageData(
        this.view.draw(this.mesh.build(p, suit, !wide), v, mode < 2 ? water : Infinity),
        width,
        height,
      ),
      0,
      0,
    )
    g.drawImage(this.figure, 0, 0)
    const splash = t - timing.entry,
      lifetime = 1.05
    if (mode < 2 && splash >= 0 && splash < lifetime) {
      for (let i = 0; i < 110; i++) {
        const dy = splash * (1.4 + random(i) * 3.55 - 4.9 * splash)
        if (dy < 0) continue
        const [x, y] = v.project(4.06 + splash * (random(i + 123) - 0.45) * 3, dy, 0)
        dot(g, x, y, (1.25 + random(i) * 3.5) * (1 - splash / lifetime), paper)
      }
    }
    if (rig) guides(g, p, v)
    return scale
  }
}

export function chartWidth(paths: (Course | null)[]) {
  let extent = 7
  for (const c of paths) if (c) extent = Math.max(extent, Math.abs(siteAt(c, c.distance).x))
  return 2 * (extent + 1)
}

export function courseMap(
  canvas: HTMLCanvasElement,
  t: Terrain,
  paths: (Course | null)[],
  selected: number,
  divers: string,
) {
  const g = canvas.getContext('2d')!
  const w = canvas.width,
    h = canvas.height
  const span = chartWidth(paths)
  const x = (p: number) => w * (0.5 + p / span),
    y = (p: number) => (h * (p + 6)) / 22
  for (let i = 0; i < w; i += 3)
    for (let j = 0; j < h; j += 3) {
      const alt = t.at((i / w - 0.5) * span, (j / h) * 22 - 6)
      g.fillStyle =
        alt < 0
          ? alt < -1.35
            ? '#236d75'
            : '#5c9d92'
          : alt < 1
            ? '#d8bf87'
            : alt < 3
              ? '#93a476'
              : alt < 6
                ? '#59795f'
                : '#365847'
      g.fillRect(i, j, 3, 3)
    }
  for (const [i, c] of paths.entries()) {
    if (!c) continue
    const a = siteAt(c, -1.7),
      b = siteAt(c, c.distance),
      hit = siteAt(c, 4.07)
    const color = i === selected ? yellow : Number(divers[i]) ? paper : '#bbd7c499'
    const pts = [[x(a.x), y(a.z)]]
    for (let j = 0; j <= 12; j++) {
      const q = siteAt(c, 4.45 + (1.29 * j) / 12)
      pts.push([x(q.x), y(q.z)])
    }
    pts.push([x(b.x), y(b.z)])
    line(g, pts, color, i === selected ? 4 : 1.75)
    dot(g, x(hit.x), y(hit.z), 5, dark)
    dot(g, x(hit.x), y(hit.z), 3, color)
    dot(g, x(b.x), y(b.z), 7, color)
    dot(g, x(a.x), y(a.z), 6, color)
  }
}
