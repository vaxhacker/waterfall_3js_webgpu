import { clamp, shade, tint } from '../../sim/felis/coat'
import { point, shift, sides, type Point } from '../../sim/felis/pose'
import type { Vertex } from './plate'
import { Skin, unit, type SkinPoint } from './skin'

const { sin, cos, hypot, max, abs, exp, PI, sqrt } = Math
export const eyeColors = { Jade: 0x97b668, Copper: 0xd38b37, Ice: 0x8bcbdd, Hazel: 0xc2ae52 }
export function eyeCenter(head: Point, side: number) { return shift(head, 3.01, .37, side * 1.7) }

// The aperture, tear corners and black rims belong to the skull. Iris detail
// is expressed relative to the pupil. All rows converge on the same lid seam.
function eye(skin: Skin, head: Point, side: number) {
  const { plate, study } = skin
  const globe = eyeCenter(head, side)
  const dark = 1 - study.light, rx = .012 + .655 * dark ** .72, ry = .5 + dark * .19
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
      const opening = (1 - u * u) ** .57
      const y = .115 * u - .1 * opening + (v * 1.32 - .54) * opening * (1 - study.close)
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
      const iris = tint(study.eyes, 0x915529, clamp(1.28 - radius * 1.65))
      const edge = .37 + .63 * clamp((.85 - radius) * 6)
      const base = shade(iris, (.84 + .62 * strokes - .47 * y) * (.71 + .39 * study.light) * edge)
      const reflection = max(0, n.x * key.x + n.y * key.y + n.z * key.z)
      const edgeWidth = max(.05, .72 / plate.scale / projectedWidth)
      const pigment = tint(0x080e10, base, clamp(.5 + (aperture - 1) / edgeWidth))
      const sky = tint(pigment, 0x96b6bf, clamp((y + .02) * .38) * (.16 + .4 * study.light))
      const glint = 1.27 * reflection ** 290 + .082 * reflection ** 16
      const window = .67 * clamp(reflection - .048 * side * (z - aim)) ** 146 * gauss((y - .28) / .036)
      const glass = tint(sky, 0xf8fdff, clamp((glint + window) * (.7 + .48 * study.light)))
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
            const y = .15 * k + w * (j ? 1.23 : -1.08)
            const anchor = shift(globe, -.07 - .35 * k, y, side * (k * .97 + .19))
            const v = plate.project(anchor)
            const normal = unit(1, y * .62, side * (.36 + k * .6))
            const local = faceColor(skin, 3.62, y + .37, anchor.z - head.z)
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

const gauss = (v: number) => exp(-v * v)
const widthAt = (y: number) => (4.59 + .14 * gauss(y + 1)) * sqrt(max(0, 1 - ((y - .1) / 4.03) ** 2))

// One shell from occiput through cheeks, nose bridge, whisker pads and jaw.
// The same surface locates each follicle, including the roots under the fur.
function muzzle(y: number, z: number) {
  const w = widthAt(y)
  const centre = .12 + .71 * gauss((y + 3.38) / 1.12)
  const f = sqrt(max(0, 1 - (z / max(.001, w)) ** 2))
  const side = abs(z)
  const skull = .813 * w * f
  const cheek = .39 * gauss((side - 2.32) / 1.46) * gauss((y + 1) / 1.62)
  const orbit = .52 * gauss((side - 2) / .87) * gauss((y - .35) / .671)
  const bridge = (.83 * gauss((y + 1.27) / 1.26) + .17 * gauss((y + .2) / 1.7)) * gauss(z / .86)
  const pad = 1.59 * gauss((side - 1.06) / 1.05) * gauss((y + 1.86) / .92)
  const chin = 1.01 * gauss(z / 1.81) * gauss((y + 3.07) / .65)
  return centre + skull + f * (cheek + bridge + pad - orbit + chin)
}

function faceColor(s: Skin, x: number, y: number, z: number) {
  const coat = s.study.coat
  const side = abs(z), tabby = coat.pattern === 'Mackerel' || coat.pattern === 'Marble'
  const pale = coat.marking === 'Bib' || coat.marking === 'Piebald'
  const cream = 0xfff1d9
  const local = s.color(point(21 + x, 25 + y, z))
  let c = local
  if (tabby) {
    const crown = clamp((y - 1.13) * 1.73)
    const stripes = max(gauss((side - .32 - .21 * (y - 1.15)) / .24),
      gauss((side - 1.22 - .32 * cos(y * 1.61)) / .27), gauss((side - 2.45 + y * .12) / .29))
    const cheek = clamp((side - 2.33) * 1.88)
    const stripe = gauss((y - .79 + .48 * (side - 2.7) - .18 * cos(x * 1.4)) / .235)
    const streak = gauss((y + .57 + .29 * (side - 2.7) - .39 * sin(x * 1.35)) / .23)
    const bars = max(crown * stripes, cheek * (stripe + .76 * streak))
    const tone = tint(coat.base, coat.ink, clamp(.83 * bars + .06 * sin(7 * y - 2 * x)))
    c = tint(local, tone, clamp((x + .88) * .81))
  }
  const mask = gauss((side - 1.99) / 1.37) * gauss((y - .28) / 1.07)
  const liner = gauss((side - 2) / 1.04) * gauss((y - .35) / .67)
  const milk = clamp((2.97 - side) * .74) * clamp((-1.08 - y + .15 * cos(z * 4)) * 1.84)
  const bib = pale ? .8 * clamp((-y - 2.03) * 1.37) : 0
  const light = clamp(.86 * mask + max(milk * (pale ? .98 : .81), bib))
  const front = clamp((x - .84) * .7)
  c = tint(c, cream, light * front)
  return tint(c, coat.ink, clamp(.98 * liner) * front)
}

function face(s: Skin, head: Point) {
  const detail = s.plate.scale > 20
  const slices = detail ? 84 : 40, segments = detail ? 140 : 68
  let last: SkinPoint[] = []
  for (let j = 0; j <= slices; ++j) {
    const lat = PI * (j / slices - .5), y = .1 + 4.03 * sin(lat)
    const w = widthAt(y), row: SkinPoint[] = []
    for (let i = 0; i < segments; ++i) {
      const a = (i / segments - .5) * PI * 2, z = w * sin(a)
      const x = cos(a) > 0 ? muzzle(y, z) : .12 + .71 * gauss((y + 3.38) / 1.12) + 1.037 * w * cos(a)
      const n = cos(a) > .14 && w > .3
        ? unit(.072, muzzle(y - .036, z) - muzzle(y + .036, z), muzzle(y, z - .036) - muzzle(y, z + .036))
        : unit(cos(a) * cos(lat), sin(lat), sin(a) * cos(lat))
      const p = shift(head, x, y, z), v = s.plate.project(p)
      v.c = s.light(faceColor(s, x, y, z), n, v)
      row.push({ p, n, v, color: v.c })
    }
    if (j) for (let i = 0; i < segments; ++i) {
      const k = (i + 1) % segments, p = row[i]!.p, x = p.x - head.x, z = p.z - head.z
      const temple = clamp((abs(z) - 2.18) * .66)
      const ruff = max(temple, clamp((2.39 - x) * .35))
      const hair = .074 + .35 * ruff + .08 * clamp(y - 1.48)
      const comb = point(-.82, clamp(y - .63) * 1.24 - .78, z * .53)
      s.patch(last[i]!, row[i]!, row[k]!, last[k]!, comb, hair)
    }
    last = row
  }
}

function ear(s: Skin, h: Point, side: number) {
  // Fold the pinna along both margins, leaving a concave pink interior.
  const rows = 24, cols = 38
  const flick = .24 * sin(2.36 * s.study.time + side)
  const local = (v: number, a: number) => {
    const taper = sqrt(max(0, 1 - v)) * (1 + .26 * sin(v * PI * 1.29))
    const z = 2.79 + 1.74 * v + 1.86 * taper * sin(a)
    const cup = max(0, cos(a))
    const x = -.62 - .39 * v + v * flick + taper * (1.45 * cos(a) - 1.48 * cup ** 4 - .27 * sin(a))
    return shift(h, x, 1.49 + 5.34 * v + .18 * taper * sin(a), side * z)
  }
  let last: SkinPoint[] = []
  for (let j = 0; j <= rows; ++j) {
    const row: SkinPoint[] = [], v = j / rows
    for (let i = 0; i < cols; ++i) {
      const a = i * PI * 2 / cols, p = local(v, a)
      const n = unit(cos(a), .24, side * (sin(a) - 1.96 * sin(a) * max(0, cos(a)) ** 2))
      const front = clamp((cos(a) - .33) * 3.7) * clamp((.98 - v) * 13)
      const rose = tint(0x613633, 0xffc4ad, clamp(.14 + .77 * v + .24 * abs(sin(a))))
      const color = tint(s.study.coat.base, rose, front)
      const vertex = s.plate.project(p)
      vertex.c = s.light(color, n, vertex)
      row.push({ p, n, color: vertex.c, v: vertex })
    }
    if (j) for (let i = 0; i < cols; ++i) {
      const k = (i + 1) % cols, a = i * PI * 2 / cols
      const rim = gauss((cos(a) - .49) * 6.5)
      s.patch(last[i]!, row[i]!, row[k]!, last[k]!, point(.47, .82, -side * sin(a)), .12 + rim * .32)
    }
    last = row
  }
  if (s.study.view === 'Coat' && s.study.length > 0) for (let i = 0; i < 58; ++i) {
    const t = .18 + .69 * (i / 58) + .04 * sin(i * 12.03), a = (i % 2 ? 1.01 : -.98) + .11 * sin(i * 4.66)
    const root = local(t, a)
    const l = (.68 + .61 * cos(i * 3.94)) * s.study.length * (1 - .61 * t)
    s.stroke(root, shift(root, l * .28, l * .5, -l * side * sin(a)), 0xffefdc, 1, .46)
  }
}

function feelers(s: Skin, head: Point, side: number) {
  const { study, plate } = s
  for (let i = 0; i < 16; ++i) {
    const brow = i >= 12, row = i % 4, col = Math.floor(i / 4)
    const z = brow ? 1.29 + .31 * row : 1.15 + col * .36 + .093 * sin(i * 2.3)
    const y = brow ? 1.68 + .12 * row : -1.34 - row * .231 - .06 * col + .054 * sin(i * 4)
    const root = shift(head, muzzle(y, z) + .021, y, side * z)
    if (!brow) s.oval(root, .047, .052, .05, tint(study.coat.ink, 0xe3c197, .48), 0, 6)
    const length = (brow ? 2.91 : 7.63) - .38 * row + .89 * sin(i * 7)
    const flick = sin(study.time * 2.4 + .14 * i) * .12
    let last = plate.project(root)
    for (let j = 1; j <= 14; ++j) {
      const u = j / 14, t = u * length
      const p = shift(root, t * (brow ? .34 : .48 - col * .18 + flick - .43 * u - study.wind * u * .22),
        t * (brow ? .74 - u * .25 : .21 - row * .116 - u * (.29 + .14 * cos(i))), side * t * (brow ? .51 + row * .19 : .91))
      const v = plate.project(p)
      plate.line(last, v, i % 5 ? 0xfff4dc : 0x806d5a, .61 - u * .43, max(1, plate.scale * .021 * (1 - u)))
      last = v
    }
  }
}

export function portrait(s: Skin, h: Point) {
  const here = (x: number, y: number, z = 0) => shift(h, x, y, z)
  face(s, h)
  const onFace = (y: number, z: number) => here(muzzle(y, z) + .067, y, z)
  for (const side of sides) {
    ear(s, h, side)
    eye(s, h, side)
    if (s.study.view === 'Coat' || s.wire) feelers(s, h, side)
    let last = onFace(-2.22, 0)
    for (let i = 1; i <= 15; ++i) {
      const t = i / 15, next = onFace(-2.22 - .19 * sin(t * PI * .81), side * t * 1.35)
      s.stroke(last, next, 0x805248, max(1, .042 * s.plate.scale), 1 - .78 * t)
      last = next
    }
  }
  for (let i = 0; i < 12; ++i) {
    s.stroke(onFace(-1.44 - .065 * i, 0), onFace(-1.505 - .065 * i, 0), 0x784239, max(1, .039 * s.plate.scale))
  }
  const rose = s.study.coat.tone === 'Smoke' || s.study.coat.pattern === 'Point' ? 0x3f3231 : 0xd58379
  s.loft([[here(5.08, -1.79), .12, .051], [here(5.16, -1.64), .251, .18],
    [here(5.16, -1.38), .47, .61], [here(5.08, -1.18), .54, .73],
    [here(5.01, -1.04), .5, .55], [here(4.87, -.97), .29, .15]], 'y', rose, 0, 32)
  for (const side of sides) {
    let last = here(5.63, -1.455, .21 * side)
    for (let i = 1; i <= 12; ++i) {
      const f = i / 12
      const next = here(5.63 - .129 * f, -1.455 + .12 * sin(f * 2.09), (.21 + .29 * f) * side)
      s.stroke(last, next, 0x662f2c, max(1, s.plate.scale * (.05 + .056 * sin(PI * f))))
      last = next
    }
  }
}
