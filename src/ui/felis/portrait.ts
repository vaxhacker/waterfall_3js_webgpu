import { clamp, shade, tint } from '../../sim/felis/coat'
import { between, point, shift, sides, type Point } from '../../sim/felis/pose'
import type { Vertex } from './plate'
import { Skin, unit, type SkinPoint } from './skin'

const { sin, cos, hypot, max, abs, exp, PI, sqrt, floor, imul } = Math
const gauss = (v: number) => exp(-v * v)
// Texture in head coordinates keeps each freckle attached during a turn.
function grain(x: number, y: number) {
  let h = imul(x, 374761393) + imul(y, 668265263)
  h = imul(h ^ (h >>> 13), 1274126177)
  return (h ^ (h >>> 16)) / 2147483648
}
function noise(x: number, y: number) {
  const i = floor(x), j = floor(y), u = x - i, v = y - j
  return (1 - v) * ((1 - u) * grain(i, j) + u * grain(i + 1, j)) +
    v * ((1 - u) * grain(i, j + 1) + u * grain(i + 1, j + 1))
}
export const eyeColors = { Jade: 0x97b668, Copper: 0xd38b37, Ice: 0x8bcbdd, Hazel: 0xc2ae52 }
export function eyeCenter(head: Point, side: number) { return shift(head, 3.08, .37, side * 1.7) }

// Stretch a mottled pigment field along the iris fibres. Using the normalised
// direction here avoids a texture seam where the polar angle wraps.
function irisColor(color: number, side: number, x: number, y: number, detail: number) {
  const r = hypot(x, y), scale = 1 / max(.07, r)
  const a = x * scale, b = y * scale
  const cloud = noise(9 * x + side, 9 * y)
  const streak = noise(17 * a + 3 * r, 17 * b + side + cloud)
  const fibres = noise(44 * a + 4 * r, 44 * b - 7 * r + streak)
  const speck = noise(62 * x, 62 * y + side)
  const edge = .731 + .018 * streak + .014 * cloud - r
  const collar = clamp((.48 + streak * .1 + .08 * cloud - r) * 4.2)
  const base = tint(color, color === eyeColors.Ice ? 0x487786 : 0xa06024, .73 * collar)
  const gold = color === eyeColors.Ice ? 0xc0e5f6 : 0xffc35b
  const glow = clamp(.13 - y * .25 + .19 * cloud + .15 * streak)
  const pigment = tint(base, gold, glow)
  const marks = .21 * cloud + .2 * streak + detail * (.21 * fibres + .19 * speck)
  return shade(pigment, (.24 + .76 * clamp(8 * edge)) * (1 + marks))
}

// The aperture, tear corners and black rims belong to the skull. Iris detail
// is expressed relative to the pupil. All rows converge on the same lid seam.
function eye(skin: Skin, head: Point, side: number) {
  const { plate, study } = skin
  const globe = eyeCenter(head, side)
  const center = plate.project(globe), margin = 4 * plate.scale
  if (center.x < -margin || center.x > plate.width + margin ||
    center.y < -margin || center.y > plate.height + margin) return
  const dark = 1 - study.light, rx = .017 + .54 * dark ** .87, ry = .339 + dark * .22
  const halfWidth = .738
  const width = Math.min(218, max(18, Math.ceil(plate.scale * 2)))
  const rows = study.close === 1 ? 1 : Math.ceil(width * .82)
  const relax = .031 * sin(study.time * 1.83 + .25 * side) + .014 * side * study.gaze
  const delta = (study.gaze * 21 - side * 1.7) / 58.6
  // The apparent entrance pupil is offset from the geometric axis by
  // the curved front surface. This offset is an art-direction parameter.
  const aim = (side * .94 * delta - .16) / hypot(1, delta)
  const key = unit(.64 + plate.facing(point(1, 0)), .415 + plate.facing(point(0, 1)), .31 + plate.facing(point(0, 0, 1)))
  const projectedWidth = max(rx, .65 / plate.scale)
  const columns = Array.from({ length: width + 1 }, (_, i) => i * 2 / width - 1)
  for (const x of [aim - projectedWidth, aim, aim + projectedWidth]) {
    if (abs(x) < halfWidth) columns.push(x / halfWidth)
  }
  columns.sort((a, b) => a - b)
  const exposure = clamp((plate.facing(point(.94, 0, side * .341)) - .16) * 5)
  if (!exposure) return
  let previous: Vertex[] = []
  for (let j = 0; j <= rows; ++j) {
    const row: Vertex[] = []
    let lid: SkinPoint[] = []
    for (let i = 0; i < columns.length; ++i) {
      // The inner corner sits low. The flatter upper lid shades the iris,
      // while the lower margin curves up towards the temple.
      const u = columns[i]!, v = j / rows, z = halfWidth * u
      const opening = (1 - u * u) ** .64
      const seam = .141 * u - .126 * opening
      const upper = (.524 + .023 * u + relax) * opening
      const lower = (.37 - .056 * u) * opening
      const y = seam + (v * (upper + lower) - lower) * (1 - study.close)
      const x = Math.sqrt(max(.001, 1 - z * z - y * y))
      const n = point(x * .94 - z * .341, y, side * (.341 * x + z * .94))
      const p = shift(globe, n.x, n.y, n.z)
      const pupilX = z - aim, pupilY = y + .019
      const apex = clamp(1 - (pupilY / ry) ** 2)
      const aperture = projectedWidth * apex ** (.5 + .35 * study.light)
      const dist = max(abs(pupilX) - aperture, abs(pupilY) - ry)
      const iris = irisColor(study.eyes, side, pupilX, pupilY, clamp(width / 108 - .27))
      const shadow = .26 + .74 * clamp((1 - v) * opening * 2.86)
      const base = shade(iris, (.87 - .34 * y) * (.66 + .39 * study.light) * shadow)
      const pigment = tint(0x080911, base, clamp(.5 + dist * Math.min(60, plate.scale * .65)))
      // A broad, cool reflection with a soft-edged window and a narrow mullion.
      // Both eyes reflect the same light source, independent of gaze.
      const dx = n.z - key.z + .15 * (y - key.y)
      const dy = y - key.y - .12 * dx + .65 * dx * dx
      const pane = clamp((.129 - abs(dx)) * 24) * clamp((.091 - abs(dy)) * 28)
      const window = pane * (.72 - .53 * gauss((dx + .022) / .009))
      const glint = .39 * gauss((dx - .083) / .047) * gauss((dy - .05) / .023)
      const sky = tint(pigment, 0x97bde4, .19 * gauss(dx / .39) * gauss(dy / .25))
      const glass = tint(sky, 0xf3fbff, clamp((glint + window) * (.55 + .55 * study.light) * shadow))
      const rim = j ? 0x190f0f : 0x392121
      const wet = .33 * gauss((v - .025) / .014) * gauss((u + .23) / .39)
      const c = j === 0 || j === rows ? rim : tint(glass, 0xffe4ca, wet)
      const color = study.view === 'Coat' ? tint(0x201517, c, exposure) : skin.light(c, n, plate.project(p))
      const visible = plate.facing(n) > .08
      const vertex = plate.project(p, skin.wire ? 0xb5e2da : visible ? color : 0)
      row.push(vertex)
      if (i && j && !skin.wire && visible && previous[i]!.c && row[i - 1]!.c && previous[i - 1]!.c) {
        plate.triangle(row[i - 1]!, previous[i - 1]!, previous[i]!)
        plate.triangle(vertex, row[i - 1]!, previous[i]!)
      }
      if (!j || j === rows || (skin.wire && j % 5 === 0)) {
        if (!skin.wire) {
          // A strip of short fur follows each lid between the fixed orbital
          // boundary and the moving seam, including when the eye is shut.
          const rise = .141 * u + sqrt(1 - u * u) * (j ? 1.05 : -.98)
          const spread = side * (1.98 + u * 1.08)
          const anchor = shift(head, muzzle(.37 + rise, spread), .37 + rise, spread)
          const lidNormal = unit(1, rise * .4, side * (.36 + u * .6))
          const next: SkinPoint[] = []
          const groom = point(-.31, j ? .78 - .46 * u : -.65 + .61 * u, side * (.72 + .33 * u))
          const bands = width > 70 ? 10 : 6
          for (let band = 0; band <= bands; ++band) {
            const f = band / bands, fold = f * (1 - f) * opening
            const q = shift(between(p, anchor, f), .38 * fold, 0, .11 * side * fold)
            // Rejoin the cheek at its own depth and slope. Blending albedo
            // alone leaves a distinct crescent across the short facial fur.
            const h = q.y - head.y, w = q.z - head.z
            const t = clamp((f - .32) / .68), mix = t * t * (3 - 2 * t)
            if (mix) q.x += mix * (head.x + muzzle(h, w) - .017 - q.x)
            const normal = mix ? between(lidNormal, muzzleNormal(h, w), mix) : lidNormal
            const v = plate.project(q)
            const local = faceColor(skin, q.x - head.x, h, w)
            const soft = tint(rim, local, clamp(f * 4.8))
            const color = shade(soft, 1 + .14 * (1 - mix) * noise(u * 61 + side, 7 * f))
            v.c = skin.light(color, normal, v)
            next.push({ p: q, n: normal, v, color: v.c })
            // Keep the rest of the face's fibre seeds independent of varying
            // lid tessellation, pupil width and which eyes are in frame.
            if (band && i) skin.patch(lid[band - 1]!, next[band - 1]!, next[band]!, lid[band]!,
              groom, band === 1 ? 0 : .125 + .054 * mix, 32000 + 8000 * side + (j ? 4096 : 0) + 16 * i + band)
          }
          lid = next
        }
        if (i && visible && row[i - 1]!.c)
          plate.line(row[i - 1]!, vertex, vertex.c, 1, skin.wire ? 1 : max(1, plate.scale * (j ? .032 : .018)))
      }
    }
    previous = row
  }
}

const widthAt = (y: number) =>
  (4.59 + .14 * gauss(y + 1) - .26 * clamp(-y - 1.88)) * sqrt(max(0, 1 - ((y - .1) / 4.03) ** 2))

// One shell from occiput through cheeks, nose bridge, whisker pads and jaw.
// The same surface locates each follicle, including the roots under the fur.
function muzzle(y: number, z: number) {
  const w = widthAt(y)
  const centre = .12 + .71 * gauss((y + 3.38) / 1.12)
  const f = sqrt(max(0, 1 - (z / max(.001, w)) ** 2))
  const side = abs(z)
  const skull = .813 * w * f
  const cheek = (.39 + .16 * clamp(side - 1)) * gauss((side - 2.32) / 1.46) * gauss((y + 1) / 1.62)
  const orbit = .52 * gauss((side - 2) / .87) * gauss((y - .35) / .671)
  const bridge = (.83 * gauss((y + 1.27) / 1.26) + .17 * gauss((y + .2) / 1.7)) * gauss(z / .86)
  const pad = 1.65 * gauss((side - .92) / 1.13) * gauss((y + 1.81) / .83)
  const chin = 1.14 * gauss(z / 1.74) * gauss((y + 2.95) / .62)
  const lip = .16 * gauss((y + 2.29 + .14 * side) / .14) * gauss(z / 1.41)
  return centre + skull + f * (cheek + bridge + pad - orbit + chin - lip)
}

function muzzleNormal(y: number, z: number) {
  return unit(.072, muzzle(y - .036, z) - muzzle(y + .036, z), muzzle(y, z - .036) - muzzle(y, z + .036))
}

function faceColor(s: Skin, x: number, y: number, z: number) {
  const coat = s.study.coat
  const side = abs(z), tabby = coat.pattern === 'Mackerel' || coat.pattern === 'Marble' || coat.pattern === 'Spotted'
  const pale = coat.marking === 'Bib' || coat.marking === 'Piebald'
  const cream = 0xfff1d9
  const local = s.color(point(21 + x, 25 + y, z))
  const fleck = noise(z * 6 + .4 * x, y * 5)
  const jitter = .1 * fleck + .12 * noise(z * 2, y * 2)
  const orbit = hypot(side - 1.98, (y - .34 - .18 * (side - 1.98)) * 1.31)
  let c = local
  if (tabby) {
    const t = side + jitter, h = y + jitter
    const crown = clamp((h - 1.02) * 2.37)
    const stripes = max(gauss((t - .35 - .28 * (y - 1.15)) / .207),
      gauss((t - 1.28 - .23 * sin(y * 2.56)) / .23), gauss((t - 2.75 + y * .14) / .3))
    const stripe = gauss((h - .69 + .27 * (side - 2.7) - .14 * cos(x * 1.4)) / .172)
    const streak = gauss((h + .85 - .34 * (side - 2.2) - .21 * cos(x * 1.54)) / .235)
    const cheek = gauss((h + 1.82 - .38 * (side - 2.23) + .18 * sin(x * 2.9)) / .18)
    const bars = max(crown * stripes, clamp((side - 2.32) * 3) * stripe,
      clamp((side - 1.4) * 1.2) * (.86 * streak + .69 * cheek))
    const tone = tint(coat.base, coat.ink, clamp(.8 * bars + .19 * fleck))
    c = tint(local, tone, clamp((x + .88) * .81))
  }
  const mask = gauss((orbit - .96 + .54 * jitter) / .373) * clamp((3.19 - side) * 1.84)
  const liner = gauss((orbit - .59) / .169)
  const milk = clamp((3.45 - side + jitter) * .73) * clamp((-.71 - y - .128 * side + jitter) * 2.14)
  const bib = pale ? .8 * clamp((-y - 2.03) * 1.37) : 0
  const light = clamp((tabby ? .62 : .19) * mask + max(milk * (pale ? .99 : tabby ? .87 : .45), bib))
  const front = clamp((x - .84) * .7)
  c = tint(c, cream, light * front)
  const mouth = gauss((y + 2.29 + .14 * side) / .13) * gauss(z / 1.25)
  const tear = gauss((side - .98 + jitter) / .21) * gauss((y + .55) / .46)
  const accent = clamp(.51 * liner + .52 * tear + .66 * mouth)
  return shade(tint(c, coat.ink, accent * front), 1 + .11 * fleck)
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
        ? muzzleNormal(y, z)
        : unit(cos(a) * cos(lat), sin(lat), sin(a) * cos(lat))
      const p = shift(head, x, y, z), v = s.plate.project(p)
      v.c = s.light(faceColor(s, x, y, z), n, v)
      row.push({ p, n, v, color: v.c })
    }
    if (j) for (let i = 0; i < segments; ++i) {
      const k = (i + 1) % segments, p = row[i]!.p, x = p.x - head.x, z = p.z - head.z
      const temple = clamp((abs(z) - 2.18) * .66)
      const ruff = max(temple, clamp((2.39 - x) * .35))
      const brow = clamp((y - .26) * 1.6)
      const bridge = gauss(z / .88) * clamp(y + 1.43)
      const jaw = clamp(-y - 1.6)
      const hair = .155 + .29 * ruff + .096 * brow - .055 * bridge
      const comb = point(-.48, -.4 + 1.31 * brow + 1.35 * bridge - .56 * jaw + .19 * sin(z * 3),
        z * (.78 - .49 * jaw - .38 * brow))
      s.patch(last[i]!, row[i]!, row[k]!, last[k]!, comb, hair)
    }
    last = row
  }
}

function ear(s: Skin, h: Point, side: number) {
  // Fold the pinna along both margins, leaving a concave pink interior.
  const rows = 32, cols = 48
  const flick = .24 * sin(2.36 * s.study.time + side)
  const local = (v: number, a: number) => {
    // Embed the root under the temples, then open the cup outwards. The
    // rotation leaves the moving ear tip on the same skull landmark.
    const root = (1 - v) ** 10
    const taper = sqrt(max(0, 1 - v)) * (1 + .15 * sin(v * PI * 1.2) - .39 * root)
    const cup = max(0, cos(a))
    const fold = .49 * cup * gauss((v - .31 - .09 * sin(a * 3)) / .081)
    const depth = 1.34 * cos(a) - 1.27 * cup ** 4 + fold
    const x = -.62 - .39 * v + v * flick + taper * (.9 * depth - .81 * sin(a))
    const z = 2.79 + 1.74 * v + taper * (.435 * depth + 1.67 * sin(a))
    return shift(h, x, 1.49 + 4.95 * v - .39 * root + .18 * taper * sin(a), side * z)
  }
  let last: SkinPoint[] = []
  for (let j = 0; j <= rows; ++j) {
    const row: SkinPoint[] = [], v = j / rows
    for (let i = 0; i < cols; ++i) {
      const a = i * PI * 2 / cols, p = local(v, a)
      const lateral = sin(a) * (1 - 1.96 * max(0, cos(a)) ** 2)
      const n = unit(.9 * cos(a) - .435 * lateral, .24, side * (.435 * cos(a) + .9 * lateral))
      const front = clamp((cos(a) - .38) * 3.7) * clamp((.98 - v) * 13)
      const valley = gauss((v - .338 - .092 * sin(a * 3)) / .085)
      const skin = .04 + .8 * v + .28 * abs(sin(a)) - .24 * valley + .071 * noise(sin(a) * 10, v * 18)
      const rose = tint(0x672625, 0xffccad, clamp(skin))
      const edge = tint(s.study.coat.base, 0xffedd5, .47 * gauss((cos(a) - .44) * 7))
      const color = tint(edge, rose, front)
      const vertex = s.plate.project(p)
      vertex.c = s.light(color, n, vertex)
      row.push({ p, n, color: vertex.c, v: vertex })
    }
    if (j) for (let i = 0; i < cols; ++i) {
      const k = (i + 1) % cols, a = i * PI * 2 / cols
      const rim = gauss((cos(a) - .49) * 6.5)
      const lining = clamp((cos(a) - .32) * 3.4)
      s.patch(last[i]!, row[i]!, row[k]!, last[k]!, point(.47, .62, -side * sin(a) * 1.53),
        .13 + rim * .47 + .24 * lining * (1 - v))
    }
    last = row
  }
  if (s.study.view === 'Coat' && s.study.length > 0) for (let i = 0; i < 148; ++i) {
    const t = .18 + .66 * (i / 148) + .053 * grain(i, side)
    const a = (i % 2 ? 1.01 : -.98) + .23 * grain(i, 7 * side)
    const root = local(t, a)
    const l = (1 + .76 * grain(i, 3)) * s.study.length * (1 - .67 * t) * (1 - .31 * s.study.wet)
    const rise = .55 + .38 * grain(i, 17)
    let prev = root
    for (let j = 1; j <= 4; ++j) {
      const u = j / 4, d = l * u
      const tip = shift(root, d * (.46 - .33 * u), d * (rise - .32 * u), -d * side * sin(a))
      s.stroke(prev, tip, 0xffefdc, 1, (.49 - .36 * u) * (.55 + .45 * s.study.light))
      prev = tip
    }
  }
}

function feelers(s: Skin, head: Point, side: number) {
  const { study, plate } = s
  for (let i = 0; i < 16; ++i) {
    const brow = i >= 12, row = i % 4, col = Math.floor(i / 4)
    const z = brow ? 1.29 + .31 * row : 1.09 + col * .364 + .098 * sin(i * 2.3)
    const y = brow ? 1.68 + .12 * row : -1.38 - row * .211 - .08 * col + .047 * sin(i * 4)
    const root = shift(head, muzzle(y, z) + .021, y, side * z)
    if (!brow) s.oval(root, .027, .049, .086, tint(study.coat.ink, 0xe3c197, .55), 0, 8)
    const length = (brow ? 2.83 : 6.32) - .24 * row + 1.15 * grain(i, 5 * side)
    const opacity = (brow ? .31 : .46) * (.45 + .55 * study.light) * (.62 + .38 * clamp(plate.scale / 26))
    const flick = sin(study.time * 2.4 + .14 * i) * .12
    let last = plate.project(root)
    for (let j = 1; j <= 14; ++j) {
      const u = j / 14, t = u * length
      const p = shift(root, t * (brow ? .34 : .43 - col * .2 + flick - .52 * u - study.wind * u * .22),
        t * (brow ? .89 - u * .24 : .137 - row * .111 - u * (.227 + .101 * cos(i)) + .073 * grain(i, side)),
        side * t * (brow ? .27 + row * .18 : .91))
      const v = plate.project(p)
      plate.line(last, v, i % 5 ? 0xfff4dc : 0x806d5a, opacity * (1 - .84 * u), max(1, plate.scale * .017 * (1 - u)))
      last = v
    }
  }
}

// The leathery nose sits flush against the bridge. The wings curl over
// each nostril and the central groove continues into the upper lip.
function nose(s: Skin, head: Point) {
  const dark = s.study.coat.tone === 'Smoke' || s.study.coat.pattern === 'Point'
  const rose = dark ? 0x504042 : 0xe98773
  const rows = s.plate.scale > 20 ? 30 : 14, cols = rows * 2
  let last: SkinPoint[] = []
  for (let j = 0; j <= rows; ++j) {
    const t = j / rows, y = -1.83 + .9 * t
    const radius = .72 * sqrt(max(0, 1 - (2 * t - 1) ** 2)) * (.26 + .83 * clamp(t * 1.61))
    const row: SkinPoint[] = []
    for (let i = 0; i <= cols; ++i) {
      const a = PI * (i / cols - .5), z = radius * sin(a), side = abs(z)
      const h = y - .061 * gauss(z / .15) * t ** 3
      const slit = h + 1.442 + 1.7 * (side - .43) ** 2
      const hollow = gauss(slit / .073) * gauss((side - .406) / .174)
      const groove = gauss(z / .052) * (1 - t)
      const wing = .075 * gauss((slit - .1) / .118) * gauss((side - .49) / .27)
      const bulge = .51 * sin(PI * t) ** .61 * cos(a) + wing - .17 * hollow - .074 * groove
      const x = muzzle(h, z) + bulge - .048
      const p = shift(head, x, h, z), v = s.plate.project(p)
      const n = unit(cos(a), (t - .54) * 1.84, sin(a) * .73)
      const sheen = gauss((t - .72) / .113) * gauss((z - .14) / .46)
      const base = tint(rose, 0xffdfca, .21 * sheen)
      const color = tint(base, 0x210f11, clamp(hollow * 1.78 + .58 * groove))
      v.c = shade(s.light(color, n, v), 1 + .088 * grain(i, j))
      row.push({ p, n, v, color: v.c })
      if (i && j) s.patch(last[i - 1]!, row[i - 1]!, row[i]!, last[i]!, n, 0)
    }
    last = row
  }
}

export function portrait(s: Skin, h: Point) {
  face(s, h)
  const onFace = (y: number, z: number) => shift(h, muzzle(y, z) + .061, y, z)
  for (const side of sides) {
    ear(s, h, side)
    eye(s, h, side)
    if (s.study.view === 'Coat' || s.wire) feelers(s, h, side)
    let last = onFace(-2.26, 0)
    for (let i = 1; i <= 15; ++i) {
      const t = i / 15, next = onFace(-2.26 - .215 * sin(t * PI * .73), side * t * 1.35)
      s.stroke(last, next, 0x582f2c, max(1, .054 * s.plate.scale), .88 - .8 * t)
      last = next
    }
  }
  for (let i = 0; i < 12; ++i) {
    s.stroke(onFace(-1.6 - .055 * i, 0), onFace(-1.655 - .055 * i, 0), 0x813e39, max(1, .048 * s.plate.scale), .81)
  }
  nose(s, h)
}
