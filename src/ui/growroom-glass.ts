import { clamp } from '@waterfallsim/studio/ui/growroom-ink'
import { sequence, turn, type Brush } from '@waterfallsim/studio/ui/growroom-leaf'

/** The room is drawn in a plate 280 units high, so round things stay round. */
export const plate = 280
/** The eye is one unit above the soil. At depth 1 a unit spans this much. */
const near = 150
export const horizon = 116

/** Project the glasshouse floor: x across, y above the eye, z away. */
export const stand = (axis: number, x: number, y: number, z: number) =>
  [axis + x * near / z, horizon - y * near / z] as const

type Stops = readonly (readonly [number, string])[]
function gradient(fill: CanvasGradient, stops: Stops) {
  for (const [at, color] of stops) fill.addColorStop(at, color)
  return fill
}
function glow(c: Brush, x: number, y: number, radius: number, stops: Stops) {
  c.fillStyle = gradient(c.createRadialGradient(x, y, 0, x, y, radius), stops)
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

function hills(c: Brush, width: number, axis: number) {
  const rand = sequence(41)
  for (const [i, [top, bottom]] of ([['#9fc6a4', '#cfe0b4'], ['#5f9f8b', '#a9cfae'], ['#2f7468', '#6fae98']] as const).entries()) {
    const line = (x: number) => 92 + i * 13 - 30 * Math.exp(-(((x - axis) / width - 0.33 + i * 0.29) ** 2) * 26)
      - 24 * Math.exp(-(((x - axis) / width + 0.36 - i * 0.12) ** 2) * 18) + 5 * Math.sin(x * 0.03 + i * 2) + 3 * Math.sin(x * 0.083 + i)
    c.fillStyle = gradient(c.createLinearGradient(0, 50, 0, 150), [[0, top], [1, bottom]])
    c.beginPath()
    c.moveTo(0, 160)
    // Conifers crowd the skyline and thin out toward the haze.
    for (let x = 0; x <= width + 4;) {
      const tree = (2 + i * 2.6) * (0.5 + rand()), step = tree * 0.34 + 0.5
      c.lineTo(x, line(x))
      c.lineTo(x + step * 0.5, line(x) - tree * 1.5)
      c.lineTo(x + step, line(x))
      x += step
    }
    c.lineTo(width + 4, 160)
    c.fill()
  }
}

function waterfall(c: Brush, axis: number) {
  const rand = sequence(7), top = 63, foot = 141
  for (const side of [-1, 1]) {
    c.save()
    c.translate(axis, 0)
    c.scale(side, 1)
    c.fillStyle = gradient(c.createLinearGradient(20, 0, 96, 0), [[0, '#16413f'], [0.5, '#24605a'], [1, '#3d8172']])
    c.beginPath()
    c.moveTo(21, top)
    for (const [x, y] of [[30, 57], [41, 60], [52, 67], [66, 71], [80, 84], [97, 96], [104, 118], [118, 146], [24, 146], [27, 118], [22, 92]]) c.lineTo(x!, y!)
    c.fill()
    for (let i = 0; i < 46; i++) {
      const x = 23 + rand() ** 1.5 * 66, y = top + 6 + rand() * 74
      if (y < 58 + (x - 21) * 0.52) continue
      c.fillStyle = side < 0 === rand() > 0.35 ? '#8cc3a22e' : '#062c2e52'
      c.fillRect(x, y, 3 + rand() * 11, 0.8 + rand() * 2.2)
    }
    c.restore()
  }
  c.fillStyle = gradient(c.createLinearGradient(0, top, 0, foot), [[0, '#f4fff6'], [0.3, '#bfeee9'], [1, '#e9fffb']])
  c.beginPath()
  c.moveTo(axis - 20, top)
  c.quadraticCurveTo(axis, top - 3, axis + 20, top)
  c.bezierCurveTo(axis + 27, top + 16, axis + 24, foot - 20, axis + 29, foot)
  c.lineTo(axis - 29, foot)
  c.bezierCurveTo(axis - 24, foot - 20, axis - 27, top + 16, axis - 20, top)
  c.fill()
  c.lineCap = 'round'
  for (let i = 0; i < 74; i++) {
    const x = (rand() * 2 - 1) * 20, start = top + rand() ** 2 * 46, long = 14 + rand() * 48
    c.strokeStyle = i % 3 ? `rgba(255,255,255,${0.35 + rand() * 0.5})` : 'rgba(45,140,150,.34)'
    c.lineWidth = 0.4 + rand() * 1.7
    c.beginPath()
    c.moveTo(axis + x, start)
    c.quadraticCurveTo(axis + x * 1.2, start + long * 0.4, axis + x * 1.32, Math.min(foot, start + long))
    c.stroke()
  }
}

function water(c: Brush, axis: number) {
  const rand = sequence(19)
  const [, back] = stand(axis, 0, -1, 6), edge = (y: number) => 0.4 * (y - horizon)
  c.fillStyle = gradient(c.createLinearGradient(0, back, 0, plate), [[0, '#c6ebdd'], [0.16, '#58a9a2'], [0.6, '#1d706f'], [1, '#0c4749']])
  c.beginPath()
  c.moveTo(axis - edge(back) - 20, back)
  c.lineTo(axis + edge(back) + 20, back)
  c.lineTo(axis + edge(plate) + 6, plate)
  c.lineTo(axis - edge(plate) - 6, plate)
  c.fill()
  // Long glints of sun, wider as they come closer.
  for (let i = 0; i < 230; i++) {
    const y = back + (plate - back) * rand() ** 1.5, spread = edge(y) + 3
    const x = axis + (rand() + rand() - 1) * spread, far = (y - back) / (plate - back)
    c.fillStyle = i % 4 ? `rgba(214,247,232,${0.16 + 0.34 * rand()})` : `rgba(255,214,130,${0.3 + 0.4 * rand()})`
    c.fillRect(x, y, (2 + rand() * 13) * (0.35 + far), 0.35 + far * 1.3 * rand())
  }
}

/** A worn stone with moss on the side that stays damp. */
function stone(c: Brush, x: number, y: number, w: number, h: number, rand: () => number) {
  const ring = Array.from({ length: 7 }, (_, i) => {
    const angle = i / 7 * turn + rand() * 0.5, far = 0.82 + rand() * 0.3
    return [x + Math.cos(angle) * w * far, y + Math.sin(angle) * h * far * (Math.sin(angle) > 0 ? 0.72 : 1.1)] as const
  })
  const between = (i: number) => {
    const a = ring[i % 7]!, b = ring[(i + 1) % 7]!
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const
  }
  const shape = new Path2D()
  shape.moveTo(...between(0))
  for (let i = 1; i <= 7; i++) shape.quadraticCurveTo(...ring[i % 7]!, ...between(i))
  c.fillStyle = 'rgba(2,20,20,.5)'
  c.beginPath()
  c.ellipse(x, y + h * 0.62, w * 1.14, h * 0.4, 0, 0, turn)
  c.fill()
  c.save()
  c.fillStyle = gradient(c.createLinearGradient(x - w * 0.4, y - h, x + w * 0.4, y + h * 0.8), [[0, '#c3cdb0'], [0.35, '#7d9080'], [0.75, '#33524b'], [1, '#12302e']])
  c.fill(shape)
  c.clip(shape)
  c.fillStyle = `rgba(104,150,62,${0.25 + rand() * 0.5})`
  c.beginPath()
  c.ellipse(x + w * (rand() - 0.3) * 0.8, y - h * 0.86, w * 0.9, h * 0.62, 0.2, 0, turn)
  c.fill()
  c.restore()
}

/** The planted floor on one side of the stream. It is mirrored for the other. */
function floor(c: Brush, width: number, rand: () => number) {
  const far = 6.4, near = 0.9
  const strip = (from: number, to: number, stops: Stops, rise = 0) => {
    const [x0, back] = stand(0, from, -1, far), [x1, y1] = stand(0, to, -1 + rise, far), [x2, y2] = stand(0, to, -1 + rise, near), [x3, front] = stand(0, from, -1, near)
    c.fillStyle = gradient(c.createLinearGradient(0, back, 0, plate), stops)
    c.beginPath()
    c.moveTo(x0, back)
    c.lineTo(x1, y1)
    c.lineTo(x2, y2)
    c.lineTo(x3, front)
    c.fill()
  }
  const [bank, back] = stand(0, 0.4, -1, far), [edge, front] = stand(0, 0.4, -1, near)
  c.fillStyle = gradient(c.createLinearGradient(0, back, 0, plate), [[0, '#8fae85'], [0.2, '#54795a'], [1, '#1f3a2c']])
  c.beginPath()
  c.moveTo(bank, back)
  c.lineTo(width, back)
  c.lineTo(width, front)
  c.lineTo(edge, front)
  c.fill()
  // Moss by the water, tilled soil, a plank, then a gravel path to the wall.
  strip(0.4, 0.62, [[0, '#7fae6a'], [0.3, '#47743f'], [1, '#234426']])
  strip(0.62, 1.96, [[0, '#6d7a56'], [0.25, '#4a4630'], [0.6, '#33291c'], [1, '#1d1711']])
  for (let i = 0; i < 9; i++) strip(0.67 + i * 0.145, 0.74 + i * 0.145, [[0, '#0f1a1200'], [0.3, '#0d120c70'], [1, '#080a07a0']])
  strip(2.02, 2.38, [[0, '#c2c39c'], [0.3, '#93926d'], [1, '#4b4f3b']])
  for (let i = 0; i < 520; i++) {
    const z = near + (far - near) * rand() ** 2.2, k = stand(0, 1, 0, z)[0], across = 0.42 + rand() ** 0.8 * 1.95
    const [x, y] = stand(0, across, -1, z), path = across > 2.02
    c.fillStyle = (path ? ['#e6e2bd', '#5f6349', '#aaa67d', '#2e382b'] : across < 0.66 ? ['#a9cf6e', '#1d3a1e', '#7fb155', '#4c7b3a'] : ['#7a6240', '#120d08', '#4f3d27', '#6f8a4a'])[i & 3]! + '8c'
    c.beginPath()
    c.ellipse(x, y, (path ? 0.012 : 0.02) * k * (0.5 + rand()), 0.008 * k * (0.5 + rand()), 0, 0, turn)
    c.fill()
  }
  strip(1.95, 1.95, [[0, '#d9bf86'], [0.3, '#a07a45'], [1, '#5b3f20']], 0.085)
  // A low wall carries the glass.
  strip(2.38, 2.38, [[0, '#93b7a2'], [0.3, '#4c7a6d'], [1, '#1c443f']], 0.4)
  for (let row = 1; row < 4; row++) {
    c.beginPath()
    c.moveTo(...stand(0, 2.38, -1 + row * 0.1, far))
    c.lineTo(...stand(0, 2.38, -1 + row * 0.1, near))
    c.lineWidth = 0.7
    c.strokeStyle = 'rgba(8,40,38,.5)'
    c.stroke()
  }
  for (let z = 5.8, i = 0; z > near; z *= 0.93, i++) for (let row = 0; row < 4; row++) if ((row + i) & 1) {
    c.beginPath()
    c.moveTo(...stand(0, 2.38, -1 + row * 0.1, z))
    c.lineTo(...stand(0, 2.38, -0.9 + row * 0.1, z))
    c.stroke()
  }
  c.beginPath()
  c.moveTo(...stand(0, 2.38, -0.6, far))
  c.lineTo(...stand(0, 2.38, -0.6, near))
  c.lineWidth = 2
  c.strokeStyle = '#d9c48c'
  c.stroke()
}

function soil(c: Brush, width: number, axis: number) {
  const rand = sequence(83)
  for (const side of [-1, 1]) {
    c.save()
    c.translate(axis, 0)
    c.scale(side, 1)
    floor(c, width, rand)
    for (let z = 5.8; z > 0.84; z *= 0.905) {
      const [k] = stand(0, 1, 0, z), [x, y] = stand(0, 0.43 + rand() * 0.05, -1, z)
      const size = (0.04 + rand() * 0.04) * k
      if (rand() < 0.5) stone(c, x + size * 1.7, y - size * 0.5, size * 0.7, size * 0.5, rand)
      stone(c, x, y - size * 0.2, size, size * (0.6 + rand() * 0.25), rand)
    }
    c.restore()
  }
}

/** Iron hoops that step away toward the falls, with a lamp under each one. */
function ironwork(c: Brush, axis: number) {
  const hoops = [5.4, 4.1, 3.1, 2.35, 1.78, 1.32]
  const rim = (z: number, angle: number) => stand(axis, 2.35 * Math.cos(angle), 0.02 + 1.12 * Math.sin(angle) ** 0.86, z)
  c.lineJoin = 'round'
  for (let i = 1; i < hoops.length; i++) for (let j = 1; j < 10; j++) {
    const angle = j * Math.PI / 10, [x0, y0] = rim(hoops[i - 1]!, angle), [x1, y1] = rim(hoops[i]!, angle)
    c.beginPath()
    c.moveTo(x0, y0)
    c.lineTo(x1, y1)
    c.lineWidth = 0.5 + i * 0.22
    c.strokeStyle = `rgba(12,52,48,${0.35 + i * 0.08})`
    c.stroke()
    // A few panes catch the sky.
    if ((i * 7 + j * 5) % 6) continue
    const [x2, y2] = rim(hoops[i]!, angle + Math.PI / 10), [x3, y3] = rim(hoops[i - 1]!, angle + Math.PI / 10)
    c.fillStyle = 'rgba(244,255,226,.13)'
    c.beginPath()
    c.moveTo(x0, y0)
    c.lineTo(x1, y1)
    c.lineTo(x2, y2)
    c.lineTo(x3, y3)
    c.fill()
  }
  for (const [i, z] of hoops.entries()) {
    const path = new Path2D(), k = near / z
    path.moveTo(...stand(axis, 2.35, -1, z))
    for (let j = 0; j <= 30; j++) path.lineTo(...rim(z, j / 30 * Math.PI))
    path.lineTo(...stand(axis, -2.35, -1, z))
    c.strokeStyle = `rgba(8,40,38,${0.55 + i * 0.09})`
    c.lineWidth = 0.034 * k + 0.6
    c.stroke(path)
    c.strokeStyle = `rgba(236,197,118,${0.35 + i * 0.09})`
    c.lineWidth = 0.008 * k + 0.25
    c.stroke(path)
  }
}

export function growLamp(c: Brush, x: number, y: number, size: number, lit: number) {
  c.strokeStyle = '#0b2f2c'
  c.lineWidth = size * 0.07
  c.beginPath()
  c.moveTo(x, y - size * 4)
  c.lineTo(x, y - size * 0.7)
  c.stroke()
  if (lit) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    glow(c, x, y + size * 0.3, size * 6, [[0, `rgba(255,214,138,${0.5 * lit})`], [0.16, `rgba(255,190,92,${0.2 * lit})`], [1, 'rgba(255,180,80,0)']])
    c.restore()
  }
  c.fillStyle = gradient(c.createLinearGradient(x - size, y, x + size, y), [[0, '#2f7a6b'], [0.32, '#a4d9bf'], [0.55, '#2c7567'], [1, '#0b3632']])
  c.beginPath()
  c.moveTo(x - size * 0.2, y - size * 0.74)
  c.lineTo(x + size * 0.2, y - size * 0.74)
  c.quadraticCurveTo(x + size * 0.3, y - size * 0.2, x + size, y + size * 0.1)
  c.lineTo(x - size, y + size * 0.1)
  c.quadraticCurveTo(x - size * 0.3, y - size * 0.2, x - size * 0.2, y - size * 0.74)
  c.fill()
  c.fillStyle = lit ? '#fff3cf' : '#8fa79a'
  c.beginPath()
  c.ellipse(x, y + size * 0.12, size * 0.94, size * 0.17, 0, 0, turn)
  c.fill()
}

/** Everything behind the plants. It changes only with the size and the power. */
export function* glasshouse(c: Brush, width: number, axis: number, lit: boolean) {
  c.fillStyle = gradient(c.createLinearGradient(0, 0, 0, 150), [[0, '#2c7f86'], [0.4, '#8cc9a8'], [0.74, '#ffe0a0'], [1, '#fff0c8']])
  c.fillRect(0, 0, width, plate)
  const sun = axis + Math.min(60, width * 0.1)
  glow(c, sun, 56, 190, [[0, '#fffbe0'], [0.1, '#ffe9adf0'], [0.32, '#ffd48a8c'], [1, '#ffd48a00']])
  c.fillStyle = '#fffdf0'
  c.beginPath()
  c.arc(sun, 56, 17, 0, turn)
  c.fill()
  hills(c, width, axis)
  yield
  waterfall(c, axis)
  water(c, axis)
  yield
  soil(c, width, axis)
  yield
  // Mist lies over the far beds. Spray hangs over the pool.
  c.fillStyle = gradient(c.createLinearGradient(0, 112, 0, 182), [[0, 'rgba(226,245,214,0)'], [0.32, 'rgba(226,245,214,.55)'], [1, 'rgba(206,238,214,0)']])
  c.fillRect(0, 112, width, 70)
  for (const [x, radius, alpha] of [[-16, 46, 0.75], [22, 52, 0.7], [0, 84, 0.42]] as const)
    glow(c, axis + x, 142, radius, [[0, `rgba(240,255,246,${alpha})`], [0.5, `rgba(224,250,238,${alpha * 0.36})`], [1, 'rgba(224,250,238,0)']])
  ironwork(c, axis)
  for (const z of [4.6, 3.3, 2.4, 1.75]) for (const side of [-1, 1]) {
    const [x, y] = stand(axis, side * 1.02, 0.56, z)
    growLamp(c, x, y, 0.115 * near / z, lit ? 1 : 0)
  }
  // Slanted light, then a quiet edge so the controls below stay in front.
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (let i = -3; i < 4; i++) {
    const x = sun + i * 34
    c.fillStyle = gradient(c.createLinearGradient(x, 0, x - 90, 240), [[0, 'rgba(255,238,180,.075)'], [1, 'rgba(255,238,180,0)']])
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x + 13, 0)
    c.lineTo(x - 104, plate)
    c.lineTo(x - 142, plate)
    c.fill()
  }
  c.restore()
  if (!lit) {
    c.fillStyle = 'rgba(6,34,36,.42)'
    c.fillRect(0, 0, width, plate)
  }
  c.fillStyle = gradient(c.createRadialGradient(axis, 130, 120, axis, 130, clamp(width * 0.62, 200, 420)), [[0, 'rgba(3,26,24,0)'], [1, 'rgba(3,26,24,.6)']])
  c.fillRect(0, 0, width, plate)
}
