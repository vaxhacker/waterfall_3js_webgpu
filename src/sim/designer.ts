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

// Ordered like fallShape, fallRibbons, fallPath and fallSite in Globals.
export function designerUniforms(s: typeof designerDefaults) {
  const profile = profiles[s.waterfallShape]
  const bands = Math.round(s.fallBands) || profile.bands || 1
  const gap =
    bands === 1
      ? 0
      : Math.max(0, Math.min(0.85, (profile.gap ?? (s.fallBands > 1 ? 0.42 : 0)) + s.fallGap / 100))
  const width = (profile.width ?? 1) * s.fallFlare
  const waist = (profile.waist ?? 1) * s.fallWaist
  const turns = (profile.turns ?? 0) + s.fallTwist / 360
  const pleat = (profile.pleat ?? 0) + s.fallPleat
  const arch = (profile.bow ?? 0) + s.fallArch
  const wave = (profile.curve ?? 0) + s.fallWave
  const gather = 1 - (1 - (profile.gather ?? 0)) * (1 - s.fallGather / 100)
  const shaped = width !== 1 || waist !== 1 || gap || turns || pleat || s.fallBend || arch || wave || gather
  return [
    shaped ? s.fallStrength / 100 : 0,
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
    s.waterfallShape === 'Horseshoe' ? 3.7 : 0,
    Number(s.waterfallShape === 'Victoria'),
    Number(s.waterfallShape === 'Multnomah'),
    Number(s.waterfallShape === 'Latourell'),
  ] as const
}
