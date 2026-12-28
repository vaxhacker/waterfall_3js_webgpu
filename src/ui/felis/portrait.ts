import { clamp, shade, tint } from '../../sim/felis/coat'
import { point, shift, sides, type Point } from '../../sim/felis/pose'
import type { Vertex } from './plate'
import { Skin, unit } from './skin'

const { sin, cos, hypot, max, abs } = Math
export const eyeColors = { Jade: 0x97b668, Copper: 0xd38b37, Ice: 0x8bcbdd, Hazel: 0xc2ae52 }
export function eyeCenter(head: Point, side: number) { return shift(head, 3.01, .37, side * 1.7) }

// The aperture, tear corners and black rims belong to the skull. Iris detail
// is expressed relative to the pupil. All rows converge on the same lid seam.
function eye(skin: Skin, head: Point, side: number) {
  const { plate, study } = skin
  const globe = eyeCenter(head, side)
  const dark = 1 - study.light, rx = .009 + .616 * dark ** 2, ry = .30 + dark * .325
  const width = Math.min(148, max(18, Math.ceil(plate.scale * 1.8)))
  const rows = Math.ceil(width * .72)
  const delta = (study.gaze * 21 - side * 1.7) / 58.6
  // The apparent entrance pupil is offset from the geometric axis by
  // the curved front surface. This offset is an art-direction parameter.
  const aim = (side * .94 * delta - .16) / hypot(1, delta)
  const key = unit(.64 + plate.facing(point(1, 0)), .69 + plate.facing(point(0, 1)), .31 + plate.facing(point(0, 0, 1)))
  const projectedWidth = max(rx, .65 / plate.scale)
  const columns = Array.from({ length: width + 1 }, (_, i) => i * 2 / width - 1)
  for (const x of [aim - projectedWidth, aim, aim + projectedWidth]) if (abs(x) < .85) columns.push(x / .85)
  columns.sort((a, b) => a - b)
  const exposure = clamp((plate.facing(point(.94, 0, side * .341)) - .16) * 5)
  if (!exposure) return
  let previous: Vertex[] = []
  for (let j = 0; j <= rows; ++j) {
    const row: Vertex[] = []
    for (let i = 0; i < columns.length; ++i) {
      const u = columns[i]!, v = j / rows, z = .85 * u
      const opening = (1 - u * u) ** .74
      const y = .15 * u - .1 * opening + (v * 1.31 - .5) * opening * (1 - study.close)
      const x = Math.sqrt(max(.001, 1 - z * z - y * y))
      const n = point(x * .94 - z * .341, y, side * (.341 * x + z * .94))
      const p = shift(globe, n.x, n.y, n.z)
      const pupilX = z - aim
      const radius = hypot(pupilX, y), theta = Math.atan2(y, pupilX)
      const aperture = hypot(pupilX / projectedWidth, y / ry)
      const fine = clamp(radius * width / 48 - .36)
      const sector = sin(theta * 5 + side + radius * .83) + .43 * cos(theta * 9 + side)
      const strokes = .1 * sector + fine * (.12 * sin(theta * 61 + 1.9 * sin(13 * theta + side) + radius * 8) +
        .08 * sin(theta * 87 - radius * 16 + side)) + .06 * sin(theta * 14 + 4 * sin(radius * 4 + theta * 4))
      const iris = tint(study.eyes, 0x67451d, clamp(1 - radius * 2.2))
      const edge = .54 + .46 * clamp((.88 - radius) * 6)
      const base = shade(iris, (.93 + strokes - .43 * y) * (.58 + .55 * study.light) * edge)
      const reflection = max(0, n.x * key.x + n.y * key.y + n.z * key.z)
      const edgeWidth = max(.05, .72 / plate.scale / projectedWidth)
      const pigment = tint(0x080e10, base, clamp(.5 + (aperture - 1) / edgeWidth))
      const glass = tint(pigment, 0xd8f4ff, clamp((reflection ** 210 + .14 * reflection ** 11) * (.6 + .55 * study.light)))
      const c = j === 0 || j === rows || study.close === 1 ? 0x251b19 : glass
      const color = study.view === 'Coat' ? tint(study.coat.base, c, exposure) : skin.light(c, n, plate.project(p))
      const visible = plate.facing(n) > .08
      const vertex = plate.project(p, skin.wire ? 0xb5e2da : visible ? color : 0)
      row.push(vertex)
      if (i && j && !skin.wire && visible && previous[i]!.c && row[i - 1]!.c && previous[i - 1]!.c) {
        plate.triangle(row[i - 1]!, previous[i - 1]!, previous[i]!)
        plate.triangle(vertex, row[i - 1]!, previous[i]!)
      }
      if (i && (!j || j === rows || (skin.wire && j % 5 === 0)) && visible && row[i - 1]!.c) {
        if (!skin.wire) {
          const rim = study.view === 'Clay' ? 0x938878 : tint(study.coat.ink, study.coat.base, .5)
          const lid = (q: Vertex, k: number, f: number) => {
            // Connect the moving rim to a fixed orbital boundary. The border
            // narrows to the tear corners and the inner fold follows the globe.
            const w = (1 - k * k) ** .77
            const y = .15 * k + w * (j ? .99 : -.91)
            const anchor = shift(globe, -.05 - .35 * k, y, side * (k * .97 + .19))
            const v = plate.project(anchor)
            const normal = unit(1, y * .62, side * (.36 + k * .6))
            const local = skin.color(point(23.9, 25.4 + y, anchor.z - head.z))
            const hair = skin.light(local, normal, v)
            const grain = .95 + .05 * sin(83 * k + 8 * f + side + 4 * cos(26 * k))
            const base = tint(rim, hair, Math.sqrt(f))
            const arch = plate.project(shift(globe, .64 * w, 0, .22 * w * side))
            const o = plate.project(globe)
            const blend = (a: number, b: number, c: number) => a + f * (b - a) + f * (1 - f) * c
            return { x: blend(q.x, v.x, arch.x - o.x), y: blend(q.y, v.y, arch.y - o.y),
              z: blend(q.z, v.z, arch.z - o.z) - .06, c: shade(base, grain) }
          }
          let left = { ...row[i - 1]!, c: rim }, right = { ...vertex, c: rim }
          for (let band = 1; band <= 5; ++band) {
            const l = lid(row[i - 1]!, columns[i - 1]!, band / 5)
            const r = lid(vertex, u, band / 5)
            plate.triangle(left, right, r)
            plate.triangle(left, l, r)
            left = l
            right = r
          }
        }
        plate.line(row[i - 1]!, vertex, vertex.c, 1, skin.wire ? 1 : max(1.25, plate.scale * .06))
      }
    }
    previous = row
  }
}

function feelers(skin: Skin, head: Point, side: number) {
  const { study, plate } = skin
  for (let i = 0; i < 16; ++i) {
    const brow = i >= 12, row = i % 4, col = Math.floor(i / 4)
    const y = .48 - row * .264 - .07 * col, z = .31 + col * .33 + .053 * sin(i * 2.3)
    const root = brow ? shift(head, 2.79 - .16 * row, 1.77 + row * .17, side * (1.45 + .19 * row))
      : shift(head, 4.1 + 1.61 * Math.sqrt(1 - (y / 1.12) ** 2 - (z / 1.33) ** 2), -1.68 + y, side * (1.02 + z))
    if (!brow) skin.oval(root, .044, .046, .05, 0x613c28, 0, 6)
    const length = (brow ? 3.7 : 7.5) - .46 * row + .64 * sin(i * 7)
    const flick = sin(study.time * 2.4 + .14 * i) * .17
    let last = plate.project(root)
    for (let j = 1; j <= 10; ++j) {
      const u = j / 10, t = u * length
      const p = shift(root, t * (brow ? .46 : .55 - col * .19 + flick - .36 * u - study.wind * u * .22),
        t * (brow ? .98 - u * .25 : .32 - row * .145 - u * .26), side * t * (brow ? .47 : .91))
      const v = plate.project(p)
      plate.line(last, v, i % 5 ? 0xfff4dc : 0x806d5a, (.86 - u * .44), max(1, plate.scale * .023 * (1 - u)))
      last = v
    }
  }
}

export function portrait(s: Skin, h: Point) {
  const here = (x: number, y: number, z = 0) => shift(h, x, y, z)
  const face = (_u: number, _a: number, p: Point) =>
    s.color(point(p.x - h.x + 21, p.y - h.y + 25, p.z - h.z))
  const pale = s.study.coat.marking === 'Bib' || s.study.coat.marking === 'Piebald'
  const chin = tint(s.study.coat.base, 0xfff1d7, pale ? .82 : .37)
  s.loft([
    [here(-4.7, .1), 0, 0], [here(-4, .25), 2.38, 2.75], [here(-2.6, .28), 3.54, 3.93],
    [here(-1, .18), 4, 4.57], [here(.6, .12), 4, 4.5], [here(1.9, .04), 3.57, 4],
    [here(2.8, -.08), 3.05, 3.33], [here(3.36, -.15), 2.46, 2.48], [here(3.64, -.3), 1.73, .93],
    [here(3.8, -.66), 0, 0],
  ], 'x', face, .36, 40)
  s.oval(here(3.54, -2.54), 1.8, .87, 1.9, chin, .22, 20)
  s.loft([[here(4.58, -1.5), .23, .41], [here(4.48, -.87), .86, .98],
    [here(3.91, -.25), .67, .84], [here(3.26, .82), .59, 1.06], [here(2.79, 1.89), .19, .44]], 'y', face, .09, 20)
  for (const side of sides) {
    const ear = (x: number, y: number, z: number) => here(x, y, side * z)
    const twitch = .18 * sin(s.study.time * 3 + side)
    s.loft([
      [ear(-.85, 1.7, 2.5), 1.65, 1.79], [ear(-.78, 3.2, 2.92), 1.44, 1.96],
      [ear(-.9, 4.7, 3.43), 1.01, 1.43], [ear(-1.11, 6.16, 3.93), .56, .81],
      [ear(-1.34 + twitch, 7.08, 4.54), .15, .19], [ear(-1.41 + twitch, 7.21, 4.59), 0, 0],
    ], 'y', (u, a, p) => cos(a) > .65 && u > .1 && u < .81 ? tint(0x512d29, 0xf4b097, clamp(u * .73 + (1 - cos(a)) * 1.4)) : face(u, a, p),
    .17, 24, point(0, 1, side * .34))
    s.oval(ear(1.45, -1.17, 2.23), 2.07, 1.9, 1.89, face, .33, 20, point(-1, -.72, side * .3))
    eye(s, h, side)
    s.oval(ear(4.1, -1.68, 1.02), 1.61, 1.12, 1.33,
      tint(s.study.coat.base, chin, .76), .12, 24, point(-.29, -.32, side))
    s.stroke(ear(5.46, -2.21, 0), ear(5.39, -2.46, .54), 0x4d3025, max(1, .05 * s.plate.scale))
    s.stroke(ear(5.39, -2.46, .54), ear(5.23, -2.4, 1.22), 0x523324, max(1, .05 * s.plate.scale))
    if (s.study.view === 'Coat' || s.wire) feelers(s, h, side)
  }
  s.loft([[here(5.46, -1.67), .06, .08], [here(5.48, -1.19), .43, .8],
    [here(5.36, -.85), .43, .97], [here(5.29, -.75), .13, .38]], 'y', 0xbf7162)
  for (const side of sides) s.oval(here(5.83, -1.08, .48 * side), .1, .11, .24, 0x3b1c18)
  s.stroke(here(5.65, -1.38), here(5.37, -2.38), 0x502923, max(1, s.plate.scale * .05))
}
