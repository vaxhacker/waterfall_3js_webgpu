import type { Settings } from '@waterfallsim/studio/scene/settings'
import { masonry, type Point, type Triangle } from '@waterfallsim/studio/graphics/architecture'

const ashlar = 240,
  slate = 241,
  brass = 242,
  tile = 243,
  glass = 244,
  recess = 245,
  highlight = 246
const { sin, cos, PI } = Math
const tau = PI * 2

// The gate saddles the source at (-.72, 6.38, -3.26). Only the piers
// have contact caps. The open passage under each vault stays navigable.
export function stoneObservatory(s: Settings, tri: Triangle, miniature: boolean) {
  const lift = s.palaceHeight
  if (!lift) return
  const { block, face } = masonry(tri)
  const bulb = s.palaceBulb
  const centre = -0.72,
    lip = -3.84,
    clear = s.palaceSpan / 2
  const bays = Math.round(s.palaceBays)
  type Profile = [height: number, radius: number, finish?: number]
  function turn(x: number, z: number, facets: number, rings: Profile[]) {
    const step = tau / facets
    const slice = (y: number, radius: number): Point[] =>
      Array.from({ length: facets }, (_, i) => [
        x + radius * sin((i - 0.5) * step),
        y,
        z + radius * cos((i - 0.5) * step),
      ])
    let last: Point[] = []
    for (const [height, radius, finish] of rings) {
      const row = slice(height, radius)
      if (finish !== undefined)
        for (let i = 0; i < facets; i++) {
          const next = (i + 1) % facets
          const a = last[i],
            b = last[next],
            c = row[next],
            d = row[i]
          if (!a || !b || !c || !d) throw new Error('A palace finish needs two complete rings')
          if (radius === 0) tri(a, b, d, 5.125, finish)
          else face(a, b, c, d, finish)
        }
      last = row
    }
  }

  // A pointed light is built in nested layers on the flat face of a bay.
  function lancet(x: number, y: number, z: number, angle: number, w: number, h: number) {
    const at = (u: number, v: number, d: number): Point => [
      x + w * u * cos(angle) + d * sin(angle),
      y + h * v,
      z - w * u * sin(angle) + d * cos(angle),
    ]
    function pane(r: number, base: number, depth: number, finish: number) {
      const a = at(-r, 0.71, depth),
        b = at(r, 0.71, depth)
      face(at(-r, base, depth), at(r, base, depth), b, a, finish)
      tri(a, b, at(0, 0.71 + r * 0.56, depth), 5.125, finish)
    }
    pane(0.5, 0, 0.008, recess)
    pane(0.39, 0.07, 0.015, brass)
    pane(0.314, 0.11, 0.021, glass)
    if (!miniature) {
      face(at(-0.04, 0.1, 0.025), at(0.04, 0.1, 0.025), at(0.04, 0.9, 0.025), at(-0.04, 0.9, 0.025), recess)
      face(
        at(-0.315, 0.59, 0.025),
        at(0.315, 0.59, 0.025),
        at(0.315, 0.63, 0.025),
        at(-0.315, 0.63, 0.025),
        recess,
      )
    }
  }
  function windows(x: number, z: number, count: number, r: number, y: number, h: number) {
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count
      const d = r * cos(PI / count)
      lancet(x + sin(a) * d, y, z + cos(a) * d, a, 1.36 * r * sin(PI / count), h)
    }
  }
  function spire(x: number, z: number, y: number, r: number, h: number, sides: number) {
    const rings: Profile[] = [
      [y - 0.18 * r, 0.91 * r],
      [y - 0.045 * r, 1.02 * r, slate],
      [y, 1.025 * r, brass],
      [y + 0.05 * r, 0.9 * r, tile],
    ]
    const count = miniature ? 7 : 14
    for (let k = 1; k <= count; k++) {
      const t = k / count
      const arc = 0.87 * (1 - t) ** 1.5 + 0.039 + bulb * 0.41 * sin(PI * t ** 0.82) ** 2
      rings.push([y + 0.05 * r + t * h, arc * r, tile])
    }
    const pole = y + 0.05 * r + h
    rings.push(
      [pole + r * 0.045, r * 0.081, brass],
      [pole + r * 0.13, r * 0.085, highlight],
      [pole + r * 0.19, r * 0.032, brass],
      [pole + r * 0.58, 0, brass],
    )
    turn(x, z, sides, rings)
  }
  function tower(
    x: number,
    z: number,
    r: number,
    y: number,
    h: number,
    count: number,
    foot: boolean,
    base = -3.5,
  ) {
    const sill = y - 1.64 * r
    const rings: Profile[] = [
      [base, r],
      [sill - 0.37 * r, r, ashlar],
      [sill - 0.19 * r, 1.14 * r, slate],
      [sill - 0.12 * r, 1.14 * r, brass],
      [sill, 1.08 * r, ashlar],
      [sill + 0.08 * r, 0.91 * r, slate],
      [y - 0.34 * r, 0.91 * r, ashlar],
      [y - 0.29 * r, r, brass],
      [y - 0.15 * r, 1.08 * r, ashlar],
    ]
    turn(x, z, count, rings)
    windows(x, z, count, 0.91 * r, sill + 0.134 * r, 1.09 * r)
    if (foot) {
      // Water uses the same buried cap as the rest of the masonry.
      for (let i = 0; i < count; i++) {
        const p = (a: number): Point => [x + 1.07 * r * sin(a), 0.316, z + 1.07 * r * cos(a)]
        tri([x, 0.316, z], p(((i - 0.5) * tau) / count), p(((i + 0.5) * tau) / count), 4, 0.74)
      }
      turn(x, z, count, [
        [-0.24, 1.08 * r],
        [0.33, 1.08 * r, slate],
        [0.43, r, brass],
      ])
      if (sill > 2.4) {
        windows(x, z, count, r, 0.96, Math.min(sill - 1.72, 2.26))
        turn(x, z, count, [
          [0.51, r * 1.008],
          [0.655, r * 1.022, ashlar],
          [0.71, r * 1.022, brass],
          [0.813, r, slate],
        ])
      }
    }
    spire(x, z, y, 1.22 * r, h, count)
  }
  // Continuous intrados, individual rim voussoirs and filled spandrels.
  // u follows the facade, d goes out of it.
  function vault(
    x: number,
    z: number,
    side: number,
    span: number,
    spring: number,
    rise: number,
    depth: number,
  ) {
    const count = miniature ? 12 : 24
    const at = (u: number, y: number, d: number): Point =>
      side ? [x - side * d, y, z + side * u] : [x + u, y, z + d]
    const top = spring + rise + 0.39
    const point = (k: number, size: number, d: number): Point => {
      const theta = (PI * k) / count
      const t = sin(theta)
      return at(-cos(theta) * (span * 0.5 + size), spring + (rise + size) * t * (0.72 + 0.28 * t ** 7), d)
    }
    for (let i = 0; i < count; i++) {
      face(point(i, 0, -depth), point(i + 1, 0, -depth), point(i + 1, 0, depth), point(i, 0, depth), slate)
      for (const d of [-depth, depth]) {
        const a = d > 0 ? i : i + 1,
          b = d > 0 ? i + 1 : i
        const p = point(a, 0, d),
          q = point(b, 0, d)
        const up = (v: Point): Point => [v[0], top, v[2]]
        face(p, q, up(q), up(p), ashlar)
        const forward = d * 1.034
        face(
          point(a, -0.013, forward),
          point(b, -0.013, forward),
          point(b, 0.175, forward),
          point(a, 0.175, forward),
          i % 3 === 1 ? brass : slate,
        )
        face(
          point(a, 0.174, forward),
          point(b, 0.174, forward),
          point(b, 0.224, forward),
          point(a, 0.224, forward),
          brass,
        )
      }
    }
    const beam = (h: number, thick: number, d: number, ink: number) =>
      block(x, h, z, side ? d : span + 0.08, thick, side ? span + 0.08 : d, ink)
    beam(top + 0.045, 0.1, 2.22 * depth, brass)
    beam(top + 0.184, 0.18, 2.16 * depth, slate)
  }

  // A brass armillary hangs in the opening. Keep its bottom above
  // the water lip even when the tower slider is at its shortest.
  const gateY = 7.1 + 2.6 * lift
  const radius = Math.min(0.79, 0.287 * (gateY - 6.52))
  const hubY = gateY - radius * 1.29
  const hubZ = lip + 0.19
  function hoop(turn: number, tilt: number, r: number, width: number) {
    const at = (angle: number, side: number): Point => {
      const a = cos(angle) * (r + side * width)
      const b = sin(angle) * (r + side * width)
      const v = a * cos(turn)
      return [
        centre + v * cos(tilt) + b * sin(tilt),
        hubY + b * cos(tilt) - v * sin(tilt),
        hubZ + a * sin(turn),
      ]
    }
    const count = miniature ? 18 : 40
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count,
        b = (tau * (i + 1)) / count
      face(at(a, -1), at(a, 1), at(b, 1), at(b, -1), highlight)
    }
  }
  block(centre, gateY - 0.1 * radius, hubZ, 0.084, 0.52 * radius, 0.081, brass)
  hoop(0, 0, radius, 0.055)
  hoop(1.12, 0.54, radius * 0.82, 0.043)
  hoop(-1.15, -0.54, radius * 0.66, 0.032)
  turn(centre, hubZ, 10, [
    [hubY - radius, 0.025],
    [hubY - radius * 0.24, 0.029, brass],
    [hubY - radius * 0.19, radius * 0.176, highlight],
    [hubY, radius * 0.257, glass],
    [hubY + radius * 0.19, radius * 0.176, glass],
    [hubY + radius * 0.24, 0.029, highlight],
    [hubY + radius, 0.025, brass],
  ])
  vault(centre, lip - 1.08, 0, clear * 2 + 0.44, 6.58, gateY - 6.58, 1.64)
  for (const side of [-1, 1]) {
    const col = centre + side * (clear + 0.86)
    tower(col, lip, 1.18, gateY + 1.46, 3.4 * lift, 12, true)
    const offset = centre + side * (clear + 4.04)
    tower(offset, lip - 2.4, 1.44, 7.42 + 1.48 * lift, 2.67 * lift, 12, false)
    block((col + offset) / 2, 5.82, lip - 1.67, 3.6, 4.56, 2.5, ashlar)
    spire((col + offset) / 2, lip - 1.42, 8.12, 0.86, 1.51 * lift, 10)
    for (let i = 0; i < bays; i++) {
      const a = lip + 3 * i
      const z = a + 3
      const height = 4.2 + 0.6 * lift
      if (i + 1 === bays) tower(col, z, 0.79, height + 0.56, 1.83 * lift, 10, true)
      else {
        block(col, (height - 3.5) / 2, z, 0.67, height + 3.5, 0.66, ashlar, true)
        for (const y of [0.28, 2.59, height - 0.11]) block(col, y, z, 0.86, 0.18, 0.85, slate)
        spire(col, z, height, 0.56, 1.33 * lift, 8)
      }
      vault(col, a + 1.5, side, 3, 2.56, height - 3.21, 0.32)
    }
  }
  tower(centre, lip - 1.08, 1.55, gateY + 3.48, 3.89 * lift, 16, false, gateY + 0.25)
  for (const side of [-1, 1])
    tower(centre + side * 1.78, lip - 2.03, 0.47, gateY + 2.08, 1.9 * lift, 8, false, gateY + 0.28)
}
