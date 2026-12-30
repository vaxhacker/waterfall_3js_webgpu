import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { clamp, mix } from '@waterfallsim/studio/ui/ice-brush'
import type { IcicleKey } from '@waterfallsim/studio/ui/ice-forms'

interface Point { x: number; y: number }
/** A round control turns. A lever travels up from `from` to `to`, or to the
 * right when it lies down. */
export type Part = Point & { name: Point; value: Point } & (
  { kind: 'knob' | 'thermometer'; r: number } | { kind: 'lever' | 'slide'; from: number; to: number })
export type PanelKey = 'airTemp' | 'iceHours' | 'iceGrowth' | (typeof knobs)[number]

const knobs = ['translucency', 'iceFissure', 'iceScatter', 'iceGlaze', 'iceVeins', 'iceDrip', 'iceGrain', 'frost',
  'iceColumn', 'iceCone', 'iceConeWidth', 'iceSeeps'] as const

/** What hangs behind the glass, measured from the corner of the glass. */
function falls(width: number, height: number, phone: boolean) {
  const pool = Math.min(phone ? 38 : 48, height * .24), scale = width / 640
  const roof = 1, sea = height - pool, span = sea - roof
  return {
    width, height, phone, scale, roof, sea, span, foot: height - pool * .35, pool,
    /** The tip travels from the lip down to the cubes. */
    stem: { x: width * .326, from: roof, to: sea + 4 },
    /** Half the distance between the two radius grips. */
    belly: { x: width * .706, y: roof + span * (phone ? .52 : .42), from: 16 * (.5 + scale * .5), to: 66 * (.4 + scale * .6) },
  }
}
export type Falls = ReturnType<typeof falls>

/** Where everything is on the ice chest. The paint and the controls on top
 * of it read the same numbers, so a painted grip is under its slider. A low
 * window takes height from the sign first and then from the door. */
export function chest(width: number, height: number) {
  // The narrow case reserves one more row. A short embedded preview
  // still needs four columns to leave the entire glass usable.
  const columns = width < 378 && height >= 616 ? 3 : 4, extra = columns === 3 ? 56 : 0
  const phone = width < 632, tall = phone ? clamp((height - extra - 580) / 96) : clamp((height - 560) / 196), m = phone ? 8 : 14
  const sign = Math.round(phone ? mix(96, 146, tall) : mix(118, 204, tall))
  const top = sign + (phone ? 35 : 49), bottom = height - (phone ? 300 + extra : Math.round(mix(282, 306, tall))), frame = phone ? 11 : 15
  const door = { x: m, y: top, width: width - m * 2 - (phone ? 14 : 24), height: bottom - top }
  const glass = { x: door.x + frame, y: door.y + frame, width: door.width - frame * 2, height: door.height - frame * 2 }
  const panel = { y: bottom + (phone ? 6 : 9), height: height - bottom - (phone ? 12 : 17) }, y = panel.y
  const knob = (i: number): Part => {
    const column = i % columns, row = Math.floor(i / columns), r = phone ? 12 : Math.round(mix(11.6, 15, tall))
    const x = phone ? m + 4 + (width - m * 2 - 8) * (column + .5) / columns : m + 312 + (width - m * 2 - 316) * (column + .5) / 4
    if (phone) {
      // Tight rows leave no height for a value below its knob.
      const at = y + 118 + row * 56
      return { kind: 'knob', x: x - 20, y: at, r, name: { x, y: at - r - 11 }, value: { x: x + 21, y: at + 2 } }
    }
    // The rows share the height between the first name and the strip.
    const at = y + 43 + r + row * (panel.height - 104 - r * 2) / 2
    return { kind: 'knob', x, y: at, r, name: { x, y: at - r - 11 }, value: { x, y: at + r + 11 } }
  }
  const lever = (i: number): Part => {
    if (!phone) {
      const x = m + 186 + i * 80
      return { kind: 'lever', x, y: y + 110, from: y + 162, to: y + 59, name: { x, y: y + 41 }, value: { x, y: y + 187 } }
    }
    const at = y + 30 + i * 40
    return { kind: 'slide', x: 0, y: at, from: m + 126, to: width - m - 88, name: { x: m + 118, y: at - 11 }, value: { x: width - m - 42, y: at } }
  }
  const dial = phone ? { x: m + 60, y: y + 53, r: 31 } : { x: m + 73, y: y + 118, r: 65 }
  const parts = {
    airTemp: { kind: 'thermometer', ...dial, name: { x: dial.x, y: dial.y - dial.r - (phone ? 3 : 15) }, value: { x: dial.x, y: dial.y + dial.r * .64 } },
    iceHours: lever(0),
    iceGrowth: lever(1),
    ...Object.fromEntries(knobs.map((key, i) => [key, knob(i)])),
  } as Record<PanelKey, Part>
  return {
    width, height, phone, margin: m, sign, door, frame, glass, panel, parts,
    falls: falls(glass.width, glass.height, phone),
    letters: { x: phone ? 26 : 48, y: Math.round(phone ? 21 : mix(26, 30, tall)), width: width - (phone ? 60 : 110), height: Math.round(phone ? mix(33, 64, tall) : mix(46, 98, tall)) },
    slogan: { x: width / 2, y: sign - (phone ? 21 : 24), size: phone ? 16 : Math.round(mix(19, 24, tall)) },
    rail: { from: phone ? 122 : 206, to: width - (phone ? 86 : 122), y: sign + (phone ? 16 : 22) },
    badge: { x: width - (phone ? 40 : 60), y: sign + (phone ? 10 : 14), r: phone ? 35 : 52 },
    /** The routes and the pin of the control last touched. */
    strip: { y: panel.y + panel.height - (phone ? 20 : 19), height: phone ? 25 : 28 },
  }
}
export type Chest = ReturnType<typeof chest>

export const panelKeys = ['airTemp', 'iceHours', 'iceGrowth', ...knobs] as const satisfies readonly Parameter[]

export function fraction(key: Parameter, value: number) {
  const [, min, max] = controls[key]
  return clamp((value - min) / (max - min))
}
/** Where the tickets with the two big settings hang, clear of the grips. */
export function ticketsOf(at: Falls, s: Settings) {
  const { phone, stem, belly, width, height } = at, tip = tipOf(at, s), half = phone ? 73 : 86, inside = (y: number) => Math.max(17, Math.min(height - 17, y))
  const beside = tip > belly.y + 36 ? stem.x + 31 + half : stem.x - 97
  const radius = Math.min(belly.x, width - half)
  const left = Math.max(half, Math.min(stem.x - 15, radius - 146))
  const leftY = inside(tip + 52 > height ? tip - 36 : tip + 34)
  const above = inside(belly.y - (phone ? 33 : 40))
  // Keep the length ticket tied to the tip. If the tickets would meet,
  // move the radius ticket to the other side of its grip instead.
  const rightY = phone && radius - left < 146 && leftY < above + 34 ? inside(belly.y + 33) : above
  return {
    icicles: phone ? { x: left, y: leftY } : { x: beside, y: inside(tip) },
    iceRidge: { x: radius, y: rightY },
  }
}
/** The box around a setting's name, control and value, for a jump to ring. */
export function boundsOf({ falls: at, glass, rail, margin, phone, parts }: Chest, key: IcicleKey, s: Settings) {
  const box = (left: number, top: number, right: number, bottom: number) => ({ x: left, y: top, width: right - left, height: bottom - top })
  if (key === 'freeze') return box(margin + 2, rail.y - 20, rail.to + 8, rail.y + (phone ? 23 : 18))
  if (key === 'icicles' || key === 'iceRidge') {
    const { x, y } = ticketsOf(at, s)[key], [w, h] = phone ? [72, 16] : [84, 19]
    return box(glass.x + x - w, glass.y + y - h, glass.x + x + w, glass.y + y + h)
  }
  const part = parts[key], { name, value } = part
  if (part.kind === 'slide') return box(name.x - 4, name.y - 14, value.x + 33, part.y + 14)
  const half = part.kind === 'thermometer' ? Math.max(part.r + 2, 50) : phone && part.kind === 'knob' ? 43 : 37
  return box(name.x - half, name.y - (key === 'translucency' && !phone ? 25 : 14), name.x + half, Math.max(value.y + 11, 'r' in part ? part.y + part.r : 0))
}
export const tipOf = ({ stem }: Falls, s: Settings) => mix(stem.from, stem.to, fraction('icicles', s.icicles))
export const halfOf = ({ belly }: Falls, s: Settings) => mix(belly.from, belly.to, fraction('iceRidge', s.iceRidge))
