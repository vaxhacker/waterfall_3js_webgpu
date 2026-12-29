import { Color, SRGBColorSpace } from 'three'
import { parseHex } from '@waterfallsim/studio/scene/color'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { paletteHex, sortedStops } from '@waterfallsim/studio/scene/zones'

export const dyeFeeds = ['Continuous', 'Pulse', 'Manual'] as const
export const pigments = ['A', 'B', 'C'] as const
export type Pigment = (typeof pigments)[number]

export const dye = defineDials({
  dyeLead: [0,'Dye lead-in',0,8,.05,'s',
    'Set how long the feed runs before a fresh scene opens. Use Fill now to apply this length to the current river without advancing the water clock.'],
  dyeStation: [26, 'Source upstream', 0, 100, .1, '%',
    'Place the dye source along the channel. Zero puts it on the lip. A hundred percent puts it at the head of the river.'],
  dyeAcross: [0, 'Source across', -50, 50, .1, '%',
    'Move across the channel in fractions of its width. Zero is the center. The two ends follow the banks around bends.'],
  dyeDose: [1, 'Dye dose', 0, 3, .01, '×',
    'Concentration of new dye. Turn down to zero to let it clear, or route a beat to the dose. A manual pulse over an open feed doubles the dose up to 3×.'],
  dyeWidth: [.78, 'Dye width', .05, 1.6, .01, 'm',
    'Widen the three outlets together at the source. Their spacing follows the local channel width as they travel.'],
  dyeMix: [37, 'Dye mixing', 0, 100, .1, '%',
    'Diffuse neighboring filaments and dilute their centers. Zero keeps the original width and the strongest color separation.'],
  dyeStir: [78, 'Dye eddies', 0, 100, .1, '%',
    'Turn fine eddies in the moving filaments. Stronger stirring folds the edges back into the current. Zero keeps a smooth traced path.'],
  dyeCurls: [0, 'Landing eddies', 0, 100, .1, '%',
    'Roll the edges of the dye into small eddies where the falls land. They wind up as they drift away. Zero leaves the filaments unbroken.'],
  dyeSplash: [70, 'Splash eddies', 0, 100, .1, '%',
    'Crowd the foot of the falls with small eddies. They start where the stream meets the pool and travel out from it.'],
  dyeSplashSize: [.06, 'Splash size', .02, .2, .001, 'm',
    'Set the radius of a typical eddy at the splash. Small ones make fine lace. Large ones make bold hooks.'],
  dyeThrow: [.22, 'Splash throw', 0, 1, .01, 'm',
    'Push the splash eddies out from the stream by this distance before the current takes them.'],
  dyeSplashReach: [1.7, 'Splash reach', .3, 5, .01, 'm',
    'How far the splash eddies travel before they close.'],
  dyePairs: [60, 'Mushroom pairs', 0, 100, .1, '%',
    'Send splash eddies out in pairs that turn against each other. Each pair pulls a small mushroom of dye along. Zero sends out single curls.'],
  dyeFoot: [0, 'Foot swing', 0, 100, .1, '%',
    'Let the dye land where each syrup cord touches the pool as it swings. The trail records the loops. Zero lands it on a steady line. New dye only.'],
  dyeCurlCount: [44, 'Pool eddies', 0, 100, .1, '%',
    'How many eddies ride the dye across the pool. They roll up along its edges and between the colors.'],
  dyeCurlSize: [1, 'Eddy size', .3, 2.5, .01, '×',
    'Scale the eddies that ride across the pool. Splash size sets the ones at the foot of the falls.'],
  dyeCurlReach: [12, 'Eddy reach', 1, 20, .1, 'm',
    'How far from the falls the pool eddies last before they close.'],
  dyeCurlTurns: [1, 'Winding', 0, 2, .01, '×',
    'Wind every eddy tighter or looser. Low values make soft hooks. High values make spirals with many turns.'],
  dyeCurlStart: [1, 'Wind-up distance', .2, 4, .01, '×',
    'How far an eddy travels while it winds up. Low values roll it up right beside the stream.'],
  dyeFolds: [50, 'Folds', 0, 100, .1, '%',
    'Share of the eddies between two colors that fold over like thick syrup. The others curl round.'],
  dyeCrisp: [0, 'Crisp borders', 0, 100, .1, '%',
    'Keep pigments apart where they meet, on the falls and in the pool. Zero lets them blend.'],
  dyeDecay: [8, 'Dye half-life', .25, 30, .01, 's',
    'Time for the pigment concentration to halve in moving water. Raise this to keep a trace through a slow reach.'],
  dyeInterval: [2.4, 'Pulse interval', .25, 12, .01, 's',
    'Time from the start of one automatic dye pulse to the next. Leave space between pulses to see the trip over the falls.'],
  dyeDuration: [.42, 'Pulse duration', .06, 4, .01, 's',
    'Open the source for this long per pulse or manual dose. Overlapping pulses form a continuous stream.'],
  dyeSweep: [19, 'Source sweep', 0, 45, .1, '%',
    'Swing the source either side of the picked point by this fraction of the channel width. Zero keeps the nozzle fixed.'],
  dyePeriod: [4.6, 'Sweep period', .2, 30, .01, 's',
    'Time for a round trip across the current. Use a slow sweep for ribbons or a short period for close folds.'],
  dyeSplit: [76, 'Pigment separation', 0, 100, .1, '%',
    'Pull A and C away from the middle pigment B. Zero releases the three pigments together.'],
  dyeVeins: [27, 'Marble veins', 0, 100, .1, '%',
    'Trace narrow veins along the folds of equal pigment concentration. Zero gives a smooth tracer for following the current.'],
  dyeOpacity: [86, 'Dye opacity', 0, 100, .1, '%',
    'How much of the water to stain. Lower both dye opacity and paper finish to zero to hide the pigment and paper.'],
  dyeMask: [0, 'Dye mask', -100, 100, .1, '%',
    'Confine Color adjustments in Pool & river and Waterfall to dyed water. Negative values select the clear water. Zero removes this extra mask.'],
  dyePaper: [0, 'Paper finish', 0, 100, .1, '%',
    'Lay matte ivory beneath the pigments. Turn up for a marbled print, or down to keep the reflections and foam.'],
  dyeAHue: [197, 'Pigment A hue', 0, 360, .1, '°', 'Rotate the hue of the first pigment, including its existing trace.'],
  dyeASaturation: [96, 'Pigment A saturation', 0, 100, .1, '%', 'Adjust the purity of pigment A. At zero it is gray.'],
  dyeALightness: [38, 'Pigment A lightness', 0, 100, .1, '%', 'Lighten pigment A from black through its color to white.'],
  dyeBHue: [33, 'Pigment B hue', 0, 360, .1, '°', 'Set the hue of the middle filament, including any held print.'],
  dyeBSaturation: [100, 'Pigment B saturation', 0, 100, .1, '%', 'Set the color strength of the middle pigment without changing its dose.'],
  dyeBLightness: [52, 'Pigment B lightness', 0, 100, .1, '%', 'Choose a pale or dark line at the center of the source.'],
  dyeCHue: [166, 'Pigment C hue', 0, 360, .1, '°', 'Set the hue of the third pigment in live water and held prints.'],
  dyeCSaturation: [87, 'Pigment C saturation', 0, 100, .1, '%', 'Desaturate the third filament for a neutral edge.'],
  dyeCLightness: [62, 'Pigment C lightness', 0, 100, .1, '%', 'Make pigment C a dark edge or a bright highlight.'],
})

/** The eddies came after dye scenes were already being shared. */
export const dyeEddyKeys = [
  'dyeCurls', 'dyeCurlTurns', 'dyeCurlStart', 'dyeCrisp',
  'dyeSplash', 'dyeSplashSize', 'dyeThrow', 'dyeSplashReach', 'dyePairs',
  'dyeCurlCount', 'dyeCurlSize', 'dyeCurlReach', 'dyeFolds', 'dyeFoot',
] as const
export const dyeEddyDefaults = Object.fromEntries(dyeEddyKeys.map(key => [key, dye.defaults[key]])) as
  Record<typeof dyeEddyKeys[number], number>

export const dyeDefaults = {
  ...dye.defaults,
  dyeEnabled: false,
  dyeHold: false,
  dyeFeed: dyeFeeds[0],
}
export const dyeAdvice = {
  ...dye.advice,
  dyeEnabled: 'Release three pigments into the upstream river. Switch off to bypass and keep your print. Enable Upstream river to supply the source.',
  dyeHold: 'Hold the pigment in place while water, lighting and the camera continue. Switch off to resume the flow.',
  dyeFeed: 'Choose a continuous line, repeating pulses or manual doses. Use Dose now to add a pulse even while paused.',
}

const start = { ...dyeDefaults, dyeEnabled: true, riverEnabled: true }
export const dyeRecipes = {
  Kingfisher: { ...start },
  Madder: {
    ...start, dyeFeed: 'Pulse', dyeStation: 42, dyeAcross: -6, dyeSweep: 19,
    dyeWidth: .92, dyeDose: 1.35, dyeStir: 89, dyeSplit: 65, dyeMix: 48, dyeDecay: 5.9,
    dyeInterval: 1.56, dyeDuration: .58, dyePeriod: 4.83, dyeVeins: 11, dyeOpacity: 84,
    dyeAHue: 327, dyeASaturation: 95, dyeALightness: 48,
    dyeBHue: 9, dyeBSaturation: 94, dyeBLightness: 49,
    dyeCHue: 46, dyeCSaturation: 97, dyeCLightness: 61,
  },
  Porcelain: {
    ...start, dyeStation: 15, dyeAcross: 2, dyeSweep: 31, dyePeriod: 3.87,
    dyeWidth: 1.17, dyeDose: 1.55, dyeStir: 71, dyeSplit: 93, dyeMix: 34, dyeDecay: 15.8,
    dyeVeins: 92, dyeOpacity: 98, dyePaper: 86,
    dyeAHue: 224, dyeASaturation: 92, dyeALightness: 24,
    dyeBHue: 38, dyeBSaturation: 73, dyeBLightness: 59,
    dyeCHue: 204, dyeCSaturation: 88, dyeCLightness: 39,
  },
} satisfies Record<string, Partial<Settings>>

export function dyeColor(s: Settings, id: Pigment) {
  return new Color().setHSL(
    s[`dye${id}Hue`] / 360, s[`dye${id}Saturation`] / 100, s[`dye${id}Lightness`] / 100, SRGBColorSpace,
  )
}
export function dyePatch(id: Pigment, value: string): Partial<Settings> {
  const hex = parseHex(value)
  if (!hex) return {}
  const { h, s, l } = new Color(hex).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
  return {
    [`dye${id}Hue`]: 360 * h,
    [`dye${id}Saturation`]: Math.min(100, 100 * s),
    [`dye${id}Lightness`]: Math.min(100, 100 * l),
  }
}
export function dyeRamp(s: Settings): [string, string, string, string, string] {
  const a = dyeColor(s, 'A'), b = dyeColor(s, 'B'), c = dyeColor(s, 'C')
  const hex = (color: typeof a) => '#' + color.getHexString()
  return [hex(a), hex(a.clone().lerp(b, .5)), hex(b), hex(b.clone().lerp(c, .5)), hex(c)]
}
/** Probe lines and Color ramps share a three-stop transfer. If two
 * stops straddle the center, interpolate in linear light. */
export function pigmentRamp(ramp: readonly string[]) {
  const first = ramp[0], last = ramp.at(-1)
  if (!first || !last) return {}
  const mid = Math.floor(ramp.length / 2)
  const right = ramp[mid] ?? last
  const middle = ramp.length % 2 ? right :
    `#${new Color(ramp[mid - 1] ?? first).lerp(new Color(right), .5).getHexString()}`
  return { ...dyePatch('A', first), ...dyePatch('B', middle), ...dyePatch('C', last) }
}
export function loadPigments(s: Settings) {
  return pigmentRamp(sortedStops(s).map(id => paletteHex(s, id)))
}
