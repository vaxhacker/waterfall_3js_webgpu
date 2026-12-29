import { riverFlow, riverVelocity } from '@waterfallsim/studio/scene/environment'
import { riverCut, stationWidth } from '@waterfallsim/studio/scene/channel'
import { center } from '@waterfallsim/studio/scene/river-line'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { clamp, ease, mix, type Point, wash } from '@waterfallsim/studio/ui/plate-brush'

/** Drawing units of the whole plate. */
export const sheetWidth = 628
export const sheetHeight = 460
/** The front corner of the lip, and the far corner of the land beyond it. */
export const corner: Point = [406, 320]
const count = 96
const axis = -.72

/** The far corner of the lip, and the point a straight river runs toward. */
export const beyond: Point = [573, 237]
const horizon: Point = [196, 8]
/** Metres upstream that stand halfway to the horizon. */
const middle = 6.5
/** The edge of the land behind the lip, as the x it reaches at each y. */
const shoulder = (y: number) => y > 192 ? 554 + (y - 192) * .42 : y > 145 ? 507 + (y - 145) : y > 105 ? 484 + (y - 105) * .57 : 457 + (y - 87) * 1.5
/** Reaches of the drawing, 0 at the source and 4 at the lip, as stations. */
const reaches = [1, .85, .314, .14, 0] as const
export const stationOf = (t: number) => {
  const i = Math.min(3, Math.floor(clamp(t, 0, 4)))
  return mix(reaches[i] ?? 0, reaches[i + 1] ?? 0, clamp(t, 0, 4) - i)
}

/** Where the cut lets go of the near bank. */
const detach = .155
const frontAt = (far: number) => corner[0] - 860 * far
const sliceOf = (length: number) => Math.min(.5, detach * middle / (1 - detach) / length)
const soundings = 24
/** Water depth in drawing units at one of the soundings along the cut. */
function sound(s: Settings, i: number) {
  const cut = riverCut(s, i / (soundings - 1) * sliceOf(s.riverLength) * s.riverLength, -.5)
  return 44 * Math.max(.02, cut.surface - cut.bed) ** .75
}
/** The bed under the cut. It answers to the falls as well as to the river. */
export const soundBed = (s: Settings) => Array.from({ length: soundings }, (_, i) => sound(s, i))

/**
 * The rendered channel laid out on the plate. Bends, widths, length and bed
 * come from channel.ts in metres and go through one perspective, so a straight
 * river is straight and a bend sits where it does in the scene. Only the near
 * bank departs from it, beside the lip, where the block is cut away.
 */
function layRiver(s: Settings, narrow: boolean, bed: readonly number[] = []) {
  const length = s.riverLength
  /** The falls of the water surface along the front face. */
  const tilt = .004 + 2 * s.riverGrade
  const cutY = (x: number) => corner[1] - (corner[0] - x) * tilt
  const lift = (tilt - .178) * 202
  // Land behind the lip keeps its height. The rest rises with the slope.
  const rise = (x: number, y: number) => lift * (1 - ease((x - 380) / 150)) * mix(.25, 1, clamp((y - 60) / 130))
  // Drag inversion only needs the two stations bracketing the chosen stop.
  // The finished illustration reuses the same samples along both banks.
  const stations: (readonly [number, number, number, number])[] = []
  const mouth = stationWidth(s, 0), ratio = s.riverWidth / mouth
  // A river much wider than its lip keeps growing on the plate, more slowly.
  const room = ratio > 1.6 ? s.riverWidth / (1.6 + .35 * Math.log(1 + (ratio - 1.6) / .35)) : mouth
  const across = [beyond[0] - corner[0], beyond[1] - corner[1]] as const
  // Match the taper in riverSection, including channels shorter than 9 m.
  const taper = Math.min(4.5, length * .51)
  const sample = (i: number) => {
    const d = i / count * length, far = d / (d + middle)
    // A narrow lip still spans the block. Limit its magnification of bends
    // so the source and the meander grip both stay within reach.
    const span = mix(mouth, room, ease(d / taper)), metre = (1 - far) / span
    const bend = (center(s, d) - axis) * (1 - far) / Math.max(span, 2.25), half = stationWidth(s, d) / 2 * metre
    const x = mix((corner[0] + beyond[0]) / 2, horizon[0], far), y = mix((corner[1] + beyond[1]) / 2, horizon[1], far)
    const bank = (u: number): [number, number] => {
      const a = x + u * across[0], b = y + u * across[1]
      return [a, b - rise(a, b) * ease(far / .12)]
    }
    // A sharp bend stays on the land. Its stop still answers there.
    const past = (u: number) => { const [a, b] = bank(u); return a + 24 > shoulder(b) }
    let edge = bend + half
    if (past(edge)) {
      let low = Math.min(0, bend - half) - .5
      for (let step = 0; step < 12; step++) {
        const u = (low + edge) / 2
        if (past(u)) edge = u
        else low = u
      }
    }
    const over = .85 * (bend + half - edge) * ease(far / .15)
    const right = bank(bend + half - over), left = bank(bend - half - over)
    // Slice the near bank away along the front of the block, then let it go.
    const hold = 1 - ease((far - detach) / .22), front = frontAt(far)
    if (hold) {
      left[0] = mix(left[0], Math.min(front, left[0]), hold)
      left[1] = mix(left[1], cutY(left[0]), hold)
    }
    left[1] = Math.min(left[1], cutY(left[0]) - 12 * (1 - hold))
    return [(right[0] + left[0]) / 2, (right[1] + left[1]) / 2,
      (right[0] - left[0]) / 2, (right[1] - left[1]) / 2] as const
  }
  const stationAt = (i: number) => {
    stations[i] ??= sample(i)
    return stations[i]
  }
  const slice = sliceOf(length)
  /** `across` is 0 on the right bank as you look upstream and 1 on the left. */
  const point = (station: number, across: number, jag = 0): Point => {
    const n = clamp(station) * count, i = Math.min(count - 1, Math.floor(n)), t = n - i
    const a = stationAt(i), b = stationAt(i + 1)
    const w = 1 - 2 * across
    const x = mix(a[0], b[0], t) + w * mix(a[2], b[2], t), y = mix(a[1], b[1], t) + w * mix(a[3], b[3], t)
    if (!jag) return [x, y]
    const size = jag * mix(.5, 1.5, clamp((y - 60) / 150)) * clamp((station - slice) * 14)
    return [x + size * wash(station * 60, across * 3) * 2.7, y + size * wash(station * 45, 50 + across * 3) * 2.2]
  }
  const at = (t: number, across: number, jag = 0) => point(stationOf(t), across, jag)
  const reach = (from: number, to: number, across: number, steps = 100, jag = 0, drift = 0) =>
    Array.from({ length: steps + 1 }, (_, k) => at(mix(from, to, k / steps), across + Math.sin(Math.PI * k / steps) * drift, jag))

  /** Where the water leaves the front face, and the ground beyond it. */
  // The cut is fixed unless the bank actually extends past it. Interpolation
  // between stations otherwise moves the entire hillside by fractions of a pixel.
  const end = Math.min(frontAt(detach), point(slice, 1)[0])
  const topY = (x: number): number => x < 144
    ? topY(144) - (144 - x) * .102 + wash(x / 14, 9) * 2.5
    : cutY(x) - 17 * ease((end - x) / 58) + (x < end - 6 ? wash(x / 12, 3) * 2 : 0)
  const depths = [...bed]
  const deep = (i: number) => depths[i] ??= sound(s, i)
  const bedY = (x: number) => {
    const n = clamp((corner[0] - x) / Math.max(1, corner[0] - end)) * (soundings - 1), i = Math.min(soundings - 2, Math.floor(n))
    return cutY(x) + mix(deep(i), deep(i + 1), n - i) * ease((x - end + 26) / 68) + wash(x / 12, 5) * 1.4
  }
  const back = point(0, 0), slopeX = mix(end, corner[0], .19), depthX = mix(end, corner[0], .62)
  const stops = {
    get riverLength() { return point(.995, .5) },
    get meander() { return point(.33, .5) },
    get riverWidth() { return point(.62, 1) },
    get far() { return point(.62, 0) },
    get riverGrade(): Point { return [slopeX, bedY(slopeX) + 3] },
    get riverDepth(): Point { return [depthX, bedY(depthX)] },
  }
  return { s, narrow, point, at, reach, cutY, topY, bedY, end, back, corner, stops, rise, slopeX }
}
export type Stop = keyof ReturnType<typeof layRiver>['stops']
/** Where one stop would stand. A dragged stop asks many times over. */
export const layStop = (s: Settings, narrow: boolean, name: Stop) => layRiver(s, narrow).stops[name]

export function layBlock(s: Settings, narrow = false, bed?: readonly number[]) {
  const river = layRiver(s, narrow, bed), { reach, cutY, topY, end, back, rise, slopeX } = river
  const face: Point[] = []
  for (let x = 46; x < end; x += 3) face.push([x, topY(x)])
  face.push([end, cutY(end)], corner)
  const hill = (x: number, y: number): Point => [x, y - rise(x, y)]
  const ridge = [[72, 208], [92, 193], [119, 148], [110, 128], [153, 103], [172, 91], [235, 67], [269, 59], [335, 54],
    [421, 68], [457, 87], [484, 105], [507, 145], [554, 192]].map(([x = 0, y = 0]) => hill(x, y))
  const cut: Point[] = [...face, back, beyond]
  const land: Point[] = [face[0] ?? [46, 246], ...ridge, beyond, back, corner, ...[...face].reverse()]
  const right = reach(0, 4, 0, 180, .72), left = reach(4, 0, 1, 180, .72)
  const speed = riverVelocity(s)
  return {
    ...river, speed, flow: riverFlow(s), hill, face, cut, land,
    right, left, river: right.concat(left), foot: [[46, 328], [144, 370], [406, 418], [573, 338]] as Point[],
    tail: slopeX + 65,
  }
}
export type Block = ReturnType<typeof layBlock>
