import { riverFlow, riverVelocity } from '../sim/environment'
import { riverCut, riverPoint, stationWidth } from '../sim/channel'
import type { Settings } from '../sim/settings'
import { clamp, ease, mix, type Point, wash } from './plate-brush'

/** Drawing units of the whole plate. */
export const sheetWidth = 628
export const sheetHeight = 460
/** The front corner of the lip, and the far corner of the land beyond it. */
const corner: Point = [406, 320]
const count = 96
const axis = -.72

/** Where an ordinary river lies on the plate, from the lip at 0 to the source at 1. */
const route: readonly (readonly [station: number, x: number, y: number])[] = [
  [0, 455, 285], [.07, 385, 272], [.14, 326, 257], [.22, 290, 237], [.314, 281, 210], [.45, 292, 172], [.55, 305, 151],
  [.65, 315, 136], [.75, 325, 123], [.85, 332, 108], [.93, 320, 85], [1, 288, 64],
]
function along(station: number, column: 1 | 2) {
  let i = 1
  while (i < route.length - 1 && (route[i]?.[0] ?? 1) < station) i++
  const p = (n: number) => route[clamp(n, 0, route.length - 1)] ?? [1, 288, 64]
  const a = p(i - 2), b = p(i - 1), c = p(i), d = p(i + 1), span = c[0] - b[0], t = (station - b[0]) / span
  const into = i === 1 ? (c[column] - b[column]) : (c[column] - a[column]) / (c[0] - a[0]) * span
  const out = i === route.length - 1 ? (c[column] - b[column]) : (d[column] - b[column]) / (d[0] - b[0]) * span
  const t2 = t * t, t3 = t2 * t
  return b[column] * (2 * t3 - 3 * t2 + 1) + into * (t3 - 2 * t2 + t) + c[column] * (3 * t2 - 2 * t3) + out * (t3 - t2)
}
/** Reaches of the drawing, 0 at the source and 4 at the lip, as stations. */
const reaches = [1, .85, .314, .14, 0] as const
export const stationOf = (t: number) => {
  const i = Math.min(3, Math.floor(clamp(t, 0, 4)))
  return mix(reaches[i] ?? 0, reaches[i + 1] ?? 0, clamp(t, 0, 4) - i)
}

/**
 * The rendered channel laid out on the plate. Every station, width, bed height
 * and bend comes from channel.ts. The eye stands before the falls and looks
 * upstream. Bends are drawn wider than life and distance is foreshortened.
 */
function layRiver(s: Settings, narrow: boolean) {
  const length = s.riverLength
  /** The falls of the water surface along the front face. */
  const tilt = .004 + 2 * s.riverGrade
  const cutY = (x: number) => corner[1] - (corner[0] - x) * tilt
  const lift = (tilt - .178) * 202
  // Land behind the lip keeps its height. The rest rises with the slope.
  const rise = (x: number, y: number) => lift * (1 - ease((x - 380) / 150)) * mix(.25, 1, clamp((y - 60) / 130))
  const X = new Float64Array(count + 1), Y = new Float64Array(count + 1)
  const U = new Float64Array(count + 1), V = new Float64Array(count + 1), wide = new Float64Array(count + 1)
  for (let i = 0; i <= count; i++) {
    const station = i / count, d = station * length
    const bend = riverPoint(s, d).x - axis
    const y = along(station, 2) + (18 - length) * 5 * ease((station - .16) / .95)
    const depth = clamp((y - 56) / 46)
    const right = bend > 0, low = 1 - ease((station - .5) / .25)
    const swing = mix(right ? 124 : 130, right ? 92 * ease(station / .42) : 150, low) * Math.tanh(bend / 1.2) * mix(.1, 1, depth)
    wide[i] = 55 * stationWidth(s, d) ** .56 * (station < .314
      ? mix(1.82, 1, ease(station / .314) * .35 + station / .314 * .65) : mix(.17, 1, clamp((y - 60) / 150) ** .72))
    X[i] = along(station, 1) + swing + (narrow ? 12 * ease((station - .2) / .1) * (1 - ease((station - .6) / .2)) : 0)
    Y[i] = y - rise(X[i] ?? 0, y) * Math.min(1, station / .1)
  }
  for (let i = 0; i <= count; i++) {
    const a = Math.max(0, i - 3), b = Math.min(count, i + 3)
    const dx = (X[a] ?? 0) - (X[b] ?? 0), dy = (Y[a] ?? 0) - (Y[b] ?? 0)
    // Turn a quarter on the ground, which is seen at a low angle.
    const ground = Math.hypot(dx, dy / .36) || 1, size = (wide[i] ?? 0) / 2
    const free = ease((i / count - .06) / .16)
    U[i] = mix(98 / 215, dy / .36 / ground, free) * size
    V[i] = mix(-69 / 215, -dx * .36 / ground, free) * size
  }
  // The near bank is sliced away along the front of the block.
  const slice = .14
  for (let i = 0; i <= count; i++) {
    const station = i / count
    if (station < .12) X[i] = mix(corner[0] + (U[i] ?? 0), X[i] ?? 0, ease(station / .12))
    const hold = 1 - ease((station - slice) / .14)
    if (hold) Y[i] = mix(Y[i] ?? 0, cutY((X[i] ?? 0) - (U[i] ?? 0)) + (V[i] ?? 0), hold)
  }
  // Leave the widest river a strip of land on its left.
  for (let i = 0; i <= count; i++) {
    const edge = (X[i] ?? 0) - (U[i] ?? 0), room = mix(84, 130, clamp((190 - (Y[i] ?? 0)) / 90))
    if (edge < room + 12) X[i] = (X[i] ?? 0) + (room + 12 - edge) * .8
  }

  const read = (list: Float64Array, station: number) => {
    const n = clamp(station) * count, i = Math.min(count - 1, Math.floor(n))
    return mix(list[i] ?? 0, list[i + 1] ?? 0, n - i)
  }
  /** `across` is 0 on the right bank as you look upstream and 1 on the left. */
  const point = (station: number, across: number, jag = 0): Point => {
    const w = 1 - 2 * across
    const x = read(X, station) + w * read(U, station), y = read(Y, station) + w * read(V, station)
    if (!jag) return [x, y]
    const size = jag * mix(.5, 1.5, clamp((y - 60) / 150)) * clamp((station - slice) * 14)
    return [x + size * wash(station * 60, across * 3) * 2.7, y + size * wash(station * 45, 50 + across * 3) * 2.2]
  }
  const at = (t: number, across: number, jag = 0) => point(stationOf(t), across, jag)
  const reach = (from: number, to: number, across: number, steps = 100, jag = 0, drift = 0) =>
    Array.from({ length: steps + 1 }, (_, k) => at(mix(from, to, k / steps), across + Math.sin(Math.PI * k / steps) * drift, jag))

  /** Where the water leaves the front face, and the ground beyond it. */
  const end = point(slice, 1)[0]
  const topY = (x: number): number => x < 144
    ? topY(144) - (144 - x) * .102 + wash(x / 14, 9) * 2.5
    : cutY(x) - 17 * ease((end - x) / 58) + (x < end - 6 ? wash(x / 12, 3) * 2 : 0)
  const depths: number[] = []
  const deep = (i: number) => {
    const known = depths[i]
    if (known !== undefined) return known
    const cut = riverCut(s, i / 23 * slice * length, -.5)
    const depth = 44 * Math.max(.02, cut.surface - cut.bed) ** .75
    depths[i] = depth
    return depth
  }
  const bedY = (x: number) => {
    const n = clamp((corner[0] - x) / Math.max(1, corner[0] - end)) * 23, i = Math.min(22, Math.floor(n))
    return cutY(x) + mix(deep(i), deep(i + 1), n - i) * ease((x - end + 26) / 68) + wash(x / 12, 5) * 1.4
  }
  const back = point(0, 0), slopeX = mix(end, corner[0], .19), depthX = mix(end, corner[0], .62)
  const stops = {
    riverLength: point(.995, .5), meander: point(.85, .5), riverWidth: point(.314, 1), far: point(.314, 0),
    riverGrade: [slopeX, bedY(slopeX) + 3] as Point, riverDepth: [depthX, bedY(depthX)] as Point,
  }
  return { s, narrow, point, at, reach, cutY, topY, bedY, end, back, corner, stops, rise, slopeX }
}
export type Stop = keyof ReturnType<typeof layRiver>['stops']
/** Where one stop would stand. A dragged stop asks many times over. */
export const layStop = (s: Settings, narrow: boolean, name: Stop) => layRiver(s, narrow).stops[name]

export function layBlock(s: Settings, narrow = false) {
  const river = layRiver(s, narrow), { reach, cutY, topY, end, back, rise, slopeX } = river
  const face: Point[] = []
  for (let x = 46; x < end; x += 3) face.push([x, topY(x)])
  face.push([end, cutY(end)], corner)
  const far: Point = [573, 237]
  const hill = (x: number, y: number): Point => [x, y - rise(x, y)]
  const ridge = [[72, 208], [92, 193], [119, 148], [110, 128], [153, 103], [172, 91], [235, 67], [269, 59], [335, 54],
    [421, 68], [457, 87], [484, 105], [507, 145], [554, 192]].map(([x = 0, y = 0]) => hill(x, y))
  const cut: Point[] = [...face, back, far]
  const land: Point[] = [face[0] ?? [46, 246], ...ridge, far, back, corner, ...[...face].reverse()]
  const right = reach(0, 4, 0, 420, 1.05), left = reach(4, 0, 1, 420, 1.05)
  const speed = riverVelocity(s)
  return {
    ...river, speed, flow: riverFlow(s), hill, face, cut, land,
    right, left, river: right.concat(left), foot: [[46, 328], [144, 370], [406, 418], [573, 338]] as Point[],
    tail: slopeX + 65,
  }
}
export type Block = ReturnType<typeof layBlock>
