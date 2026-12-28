export const waterfallShapes = [
  'Natural',
  'Veil',
  'Horsetail',
  'Split fan',
  'Curtain',
  'Corkscrew',
  'Hourglass',
  'Serpentine',
  'Bell',
  'Horseshoe',
  'Victoria',
  'Multnomah',
  'Latourell',
] as const
export type WaterfallShape = (typeof waterfallShapes)[number]

export const designerDefaults = {
  waterfallShape: 'Natural' as WaterfallShape,
  fallStrength: 100,
  fallFlare: 1,
  fallWaist: 1,
  fallFocus: 45,
  fallBands: 0,
  fallGap: 0,
  fallIrregularity: 0,
  fallNotch: 0,
  fallFray: 0,
  fallTrickle: 0,
  fallTwist: 0,
  fallPleat: 0,
  fallBend: 0,
  fallArch: 0,
  fallWave: 0,
  fallGather: 0,
}
export const designerControls = {
  fallStrength: ['Shape mix', 0, 100, 1, '%'],
  fallFlare: ['Landing width', 0.12, 2, 0.01, '×'],
  fallWaist: ['Waist width', 0.1, 2, 0.01, '×'],
  fallFocus: ['Waist position', 12, 88, 1, '%'],
  fallBands: ['Ribbon count', 0, 10, 1, ''],
  fallGap: ['Gap adjustment', -80, 80, 1, '%'],
  fallIrregularity: ['Uneven spacing', 0, 100, 1, '%'],
  fallNotch: ['Notch pattern', 0, 360, 1, '°'],
  fallFray: ['Frayed edges', 0, 100, 1, '%'],
  fallTrickle: ['Thread flow', 0, 100, 1, '%'],
  fallTwist: ['Extra twist', -720, 720, 1, '°'],
  fallPleat: ['Pleat depth', 0, 0.72, 0.01, 'm'],
  fallBend: ['Side bend', -3, 3, 0.01, 'm'],
  fallArch: ['Forward bow', -1, 3, 0.01, 'm'],
  fallWave: ['S-curve', -2, 2, 0.01, 'm'],
  fallGather: ['Gather side jets', 0, 100, 1, '%'],
} as const
export const designerAdvice: Record<keyof typeof designerDefaults, string> = {
  waterfallShape: 'Choose the shape of the falling sheet. Your slider adjustments carry across shapes.',
  fallStrength: 'Blend the complete design with the original cascade. Zero restores the natural flow.',
  fallFlare: 'Scale the width of the sheet where it reaches the pool. The lip stays fixed.',
  fallWaist: 'Pinch the middle of the sheet inward or flare it outward.',
  fallFocus: 'Place the waist at this percentage of the vertical drop, measured from the lip.',
  fallBands: 'Zero uses the shape’s own ribbon count. One closes the gaps for a solid sheet.',
  fallGap: 'Widen or close the space between ribbons. Set a count above one to split a solid sheet.',
  fallTwist: 'Add signed rotation around the descending stream. A full turn is 360 degrees.',
  fallIrregularity:
    'Offset the gaps and vary their width as if the lip were worn. Use two or more ribbons with open gaps. The landing pressure follows each stream.',
  fallNotch:
    'Slide the pattern across the lip without changing the number of ribbons. Turn up Uneven spacing or Thread flow to see it. A full turn repeats.',
  fallFray:
    'Let moving ridges tear into the sides of each ribbon. The top stays joined at the lip. Open the gaps between two or more ribbons first.',
  fallTrickle:
    'Leave a fine, broken thread in the open gaps. Increase it to join the fragments and send a little pressure into the quiet water between jets.',
  fallPleat: 'Fold the water toward and away from you. Ribbon count sets the number of folds.',
  fallBend: 'Bend the middle of the fall left or right while keeping both ends in place.',
  fallArch: 'Bow the sheet away from the cliff or pull it closer without moving the landing.',
  fallWave: 'Sweep the upper and lower halves in opposite directions.',
  fallGather: 'Draw the smaller side streams in toward the main fall.',
}

// Each profile is a starting surface. The sliders are relative adjustments so
// a shape change can keep a tuned waist, a twist or a live modulation route.
type Profile = {
  waist?: number
  width?: number
  bands?: number
  gap?: number
  turns?: number
  pleat?: number
  bow?: number
  curve?: number
  gather?: number
}
const profiles: Record<WaterfallShape, Profile> = {
  Natural: {},
  Veil: { waist: 1.32, width: 1.58, pleat: 0.13, bands: 8, gather: 0.43 },
  Horsetail: { waist: 0.33, width: 0.46, bow: -0.54, gather: 0.94 },
  'Split fan': { waist: 1.18, width: 1.65, bands: 2, gap: 0.58, bow: 0.32, gather: 0.9 },
  Curtain: { waist: 1.08, width: 1.08, bands: 6, gap: 0.53, pleat: 0.24, gather: 0.9 },
  Corkscrew: { waist: 0.83, width: 0.78, bands: 2, gap: 0.56, turns: 1, bow: 0.56, gather: 0.98 },
  Hourglass: { waist: 0.12, width: 1.24, gather: 0.96 },
  Serpentine: { waist: 0.51, width: 0.64, curve: 1.44, bow: 0.56, gather: 0.85 },
  Bell: { waist: 0.64, width: 1.92, bow: 1.08, gather: 0.72 },
  Horseshoe: { waist: 0.98, width: 0.87, bands: 9, pleat: 0.045, gather: 1 },
  Victoria: { waist: 1.16, width: 1.11, bands: 8, pleat: 0.09, gather: 1 },
  Multnomah: { waist: 0.54, width: 0.83, gather: 1 },
  Latourell: { waist: 0.41, width: 0.64, gather: 1 },
}

/** Share of each band that stays open, 0 to .85. */
function gapShare(s: typeof designerDefaults) {
  const profile = profiles[s.waterfallShape]
  if ((Math.round(s.fallBands) || profile.bands || 1) === 1) return 0
  return Math.max(0, Math.min(0.85, (profile.gap ?? (s.fallBands > 1 ? 0.42 : 0)) + s.fallGap / 100))
}
/** Whether the falls come down as separate jets, and not as one sheet with thin slits. */
export const fallsParted = (s: typeof designerDefaults) => s.fallStrength > 0 && gapShare(s) > .12

// Ordered like fallShape, fallRibbons, fallPath and fallSite in Globals.
export function designerUniforms(s: typeof designerDefaults & { region?: string }) {
  const profile = profiles[s.waterfallShape]
  const bands = Math.round(s.fallBands) || profile.bands || 1
  const gap = gapShare(s)
  const width = (profile.width ?? 1) * s.fallFlare
  const waist = (profile.waist ?? 1) * s.fallWaist
  const turns = (profile.turns ?? 0) + s.fallTwist / 360
  const pleat = (profile.pleat ?? 0) + s.fallPleat
  const arch = (profile.bow ?? 0) + s.fallArch
  const wave = (profile.curve ?? 0) + s.fallWave
  // A setting of 50% gathers half of what the profile left free. Curtain starts at
  // 90%, so the combined value is 95%. Multiplying the two free fractions keeps
  // the result within 1.
  const gather = 1 - (1 - (profile.gather ?? 0)) * (1 - s.fallGather / 100)
  const shaped = width !== 1 || waist !== 1 || gap || turns || pleat || s.fallBend || arch || wave || gather
  // The land leads both falls of a gorge at any strength. The four shapes with
  // a path of their own have none there.
  const gorge = s.region === 'Basalt gorge', own = (shape: WaterfallShape) => Number(s.waterfallShape === shape && !gorge)
  return [
    gorge ? 1 : shaped ? s.fallStrength / 100 : 0,
    width,
    waist,
    s.fallFocus / 100,
    bands,
    gap,
    turns,
    pleat,
    s.fallBend,
    arch,
    wave,
    gather,
    own('Horseshoe') * 3.7,
    own('Victoria'),
    own('Multnomah'),
    own('Latourell'),
  ] as const
}

/** How the waist and the flare of the main sheet scale the distance of a side
 * stream from it. By itself a stream falls straight down. One that has gathered
 * narrows and widens with the sheet, but never lands farther out than below its
 * spring, so its foot only moves inward with Gather. landing.wgsl repeats it. */
export function besideScale(scale: number, gather: number, strength: number) {
  const t = Math.min(1, gather / 0.4)
  const joined = t * t * (3 - 2 * t)
  return (1 + joined * (Math.min(1, scale) - 1)) *
    Math.min(Math.max(1, scale), 1 / Math.max(0.01, 1 - strength * gather))
}

// Shaping recipes deliberately leave the cliff, trajectory and liquid alone.
export const ribbonRecipes = {
  'Worn lip': {
    fallStrength: 100,
    fallBands: 5,
    fallGap: -11,
    fallIrregularity: 94,
    fallNotch: 127,
    fallFray: 73,
    fallTrickle: 49,
  },
  'Rock cleft': {
    fallStrength: 100,
    fallBands: 3,
    fallGap: 9,
    fallIrregularity: 76,
    fallNotch: 255,
    fallFray: 47,
    fallTrickle: 28,
  },
  'Silk rain': {
    fallStrength: 100,
    fallBands: 9,
    fallGap: 17,
    fallIrregularity: 56,
    fallNotch: 33,
    fallFray: 94,
    fallTrickle: 96,
  },
  Even: { fallIrregularity: 0, fallNotch: 0, fallFray: 0, fallTrickle: 0 },
} as const

// Shared by the landing solver and renderer. Keep the last three frame
// vectors in their existing positions for the tiled photo path.
export function dividerUniforms(s: typeof designerDefaults) {
  return [s.fallIrregularity / 100, s.fallNotch / 360, s.fallFray / 100, s.fallTrickle / 100] as const
}
