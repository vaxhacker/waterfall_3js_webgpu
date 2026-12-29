import { parseHex } from '@waterfallsim/studio/scene/color'
import {
  gradeDefaults,
  gradeKeys,
  omission,
  paletteHex,
  palettePatch,
  resetGrade,
  sortedStops,
  stops,
  waterZones,
  zones,
  type Band,
  type GradeSettings,
  type Zone,
  type Stop,
} from '@waterfallsim/studio/scene/zones'

export const paletteLooks = {
  'Blue hour': ['#111331', '#2e4279', '#28a4a2', '#86ddbe', '#fff9d6'],
  'Sun print': ['#131123', '#532554', '#c55246', '#ffb052', '#fff4c8'],
  'Rose ice': ['#13253b', '#47639c', '#d584c8', '#ffbacd', '#ffe4db'],
  Forest: ['#081722', '#114037', '#77974f', '#efc966', '#fff8d3'],
  Ultraviolet: ['#110a22', '#5627be', '#e646b5', '#46e2ed', '#f7ffa8'],
  Silver: ['#040404', '#1f2022', '#797978', '#bdbcb8', '#fffefa'],
} as const satisfies Record<string, readonly [string, string, string, string, string]>

export const maskKeys = gradeKeys.filter(
  (key) => key.startsWith('grade') && key !== 'gradeMix' && key !== 'gradeBypass',
)
const open = resetGrade(maskKeys)
export const maskLooks = {
  'Full range': open,
  'At the brink': { ...open, gradeFloor: 5.65, gradeCeiling: 7.1 },
  'Wet surfaces': { ...open, gradeDry: 60 },
  'Fast water': { ...open, gradeSlow: 4, gradeSpeedSoft: 2 },
  'Near the pool': { ...open, gradeFloor: -0.5, gradeCeiling: 0.5, gradeHeightSoft: 0.65 },
} as const satisfies Record<string, Partial<GradeSettings>>

export type Send = 'Blend' | 'Eq' | 'Palette'
export function zonePatch(send: Send, selection: 'all' | 'water' | 'land' | 'none' | Zone) {
  const patch: Partial<GradeSettings> = {}
  for (const zone of zones) {
    const active =
      selection === 'all' ||
      selection === zone ||
      (selection === 'water' && waterZones.includes(zone)) ||
      (selection === 'land' && (zone === 'Stone' || zone === 'Plants'))
    patch[`zone${zone}${send}`] = active ? 100 : 0
  }
  return patch
}

/** Applying a recipe or a series of HEX values sets all five positions.
 * Editing a single stop with palettePatch leaves positions untouched. */
export function paletteFrom(colors: readonly string[]) {
  if (colors.length !== stops.length || colors.some((color) => !parseHex(color))) return
  const patch: Partial<GradeSettings> = { paletteReverse: false }
  for (const i of stops) {
    Object.assign(patch, palettePatch(i, colors[i - 1]!))
    const key = omission(i)
    if (key) patch[key] = false
    patch[`palette${i}Position`] = gradeDefaults[`palette${i}Position`]
  }
  return patch
}

/** The palette editor and the eyedropper make the same first edit.
 * Respect a routed mix and put an edited omitted stop back in place. */
export function paletteEdit(
  base: GradeSettings,
  routed: boolean,
  changes: Partial<GradeSettings>,
  stop?: Stop,
) {
  const patch = { ...changes }
  const key = stop && omission(stop)
  if (key && base[key] && !(key in patch) && Object.keys(patch).some((k) => k.startsWith('palette' + stop))) {
    patch[key] = false
  }
  if (!base.paletteAmount && !routed) patch.paletteAmount = 70
  return patch
}

/** One sampled color becomes two identical endpoints when sent to a
 * zone. A drag keeps the exact spacing and direction of its five marks. */
export function probePalette(colors: readonly string[], zone?: Zone) {
  if (colors.length === 1 && zone) {
    const hex = parseHex(colors[0]!)
    if (!hex) return
    return { ...readPalette(hex + ', ' + hex), ...zonePatch('Palette', zone) }
  }
  const patch = paletteFrom(colors)
  if (!patch) return
  // A drag samples the whole segment at 0, 25, 50, 75 and 100%. A five-color
  // recipe uses 0, 23, 50, 74 and 100%. Keeping the recipe positions would move
  // two colors away from where the pointer sampled them.
  for (const [i, id] of stops.entries()) patch[`palette${id}Position`] = (100 * i) / (stops.length - 1)
  return zone ? { ...patch, ...zonePatch('Palette', zone) } : patch
}

/** As in the shader, gray samples do not have a meaningful hue. */
export function probeHue(value: string, threshold: number) {
  const hex = parseHex(value)
  if (!hex) return
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]
  const peak = Math.max(r, g, b)
  const delta = peak - Math.min(r, g, b)
  // This threshold is HSV saturation, (max − min) / max. With an 8% cutoff, RGB
  // (100, 93, 93) falls below it and (100, 92, 92) still counts as red. The
  // picture sampler's pickedHue accepts either.
  if (!delta || delta / peak < threshold / 100) return
  const sector = peak === r ? (g - b) / delta : peak === g ? 2 + (b - r) / delta : 4 + (r - g) / delta
  return (360 + 60 * sector) % 360
}

const eq = resetGrade(gradeKeys.filter((k) => k.startsWith('eq') || k.startsWith('neutral')))
function band(
  id: Band,
  center: number,
  width: number,
  shift: number,
  saturation: number,
  vibrance: number,
  brightness: number,
) {
  return {
    [`eq${id}Center`]: center,
    [`eq${id}Width`]: width,
    [`eq${id}Shift`]: shift,
    [`eq${id}Saturation`]: saturation,
    [`eq${id}Vibrance`]: vibrance,
    [`eq${id}Brightness`]: brightness,
  } as Partial<GradeSettings>
}

// These only change EQ settings, preserving all zone sends, palette and routing.
export const bandLooks = {
  Flat: eq,
  Autumn: { ...eq, ...band(2, 85, 128, -49, 12, 42, 0.35), ...band(3, 125, 90, -63, 18, 30, 0.16) },
  Glacier: { ...eq, ...band(4, 168, 150, 27, 13, 60, 0.3), neutralTint: 12, neutralHue: 192 },
  Dusk: { ...eq, ...band(1, 31, 92, -15, 18, 26, 0.25), ...band(5, 205, 155, 39, 14, 50, -0.43) },
  'Copper & teal': {
    ...eq,
    ...band(1, 22, 115, 6, 22, 20, 0.3),
    ...band(3, 108, 158, -62, -22, 0, -0.28),
    ...band(5, 213, 158, -21, 34, 48, -0.2),
  },
} as const satisfies Record<string, Partial<GradeSettings>>

// Exchange only visible swatches in the order shown on the strip.
export function writePalette(s: GradeSettings) {
  const order = sortedStops(s)
  if (s.paletteReverse) order.reverse()
  return order
    .map((id) => {
      const position = s[`palette${id}Position`]
      // Reversing the list alone would leave each color at its original coordinate
      // after sorting on import. Mirroring the positions as well moves a stop at
      // 23% to 77%.
      const visible = +(s.paletteReverse ? 100 - position : position).toFixed(6)
      return paletteHex(s, id) + ' ' + visible + '%'
    })
    .join(', ')
}

// A compact interchange string accepts plain HEX or CSS-style HEX stops.
// Bare colors use the same spacing as the five source bands in the scope.
export function readPalette(text: string) {
  const entries = text.trim().split(/\s*(?:,|\n)\s*|\s+(?=#)/)
  if (entries.length < 2 || entries.length > stops.length) return
  const order: readonly Stop[] =
    entries.length === 2
      ? [1, 5]
      : entries.length === 3
        ? [1, 3, 5]
        : entries.length === 4
          ? [1, 2, 4, 5]
          : stops
  const patch: Partial<GradeSettings> = { paletteReverse: false }
  for (const id of stops) {
    const key = omission(id)
    if (key) patch[key] = !order.includes(id)
  }
  for (const [index, id] of order.entries()) {
    const match = entries[index]!.match(/^(#?[\da-f]{3}(?:[\da-f]{3})?)(?:\s+(\d+(?:\.\d+)?)%)?$/i)
    if (!match) return
    const regular =
      order.length === 5 ? gradeDefaults[`palette${id}Position`] : (100 * index) / (order.length - 1)
    const position = match[2] === undefined ? regular : Number(match[2])
    if (!Number.isFinite(position) || position > 100) return
    Object.assign(patch, palettePatch(id, match[1]!))
    patch[`palette${id}Position`] = position
  }
  return patch
}
