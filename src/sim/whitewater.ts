import { defineDials } from './dials'
import type { Settings } from './settings'
import { shareOf } from './liquid-mix'
import { designerUniforms } from './designer'
import { riverFlow } from './discharge'
import { jetReach } from './nappe'
import { syrupDraw } from './syrup'

export const whitewater = defineDials({
  sheetTessellation: [
    1,
    'Sheet tessellation',
    0.5,
    2,
    0.25,
    '×',
    'Subdivide the falling sheet for smoother curves. Double spacing at the low end saves work. The device quality ceiling limits the densest grids.',
  ],
  crestRoll: [
    0.54,
    'Crest roll',
    0,
    1.6,
    0.01,
    '×',
    'Carry the flow over small ridges at the lip before gravity pulls it down.',
  ],
  crestClarity: [
    0.69,
    'Clear lip',
    0,
    1,
    0.01,
    '',
    'Keep the first turn of water transparent. Bubbles progressively scatter light farther down.',
  ],
  crestRefract: [
    0.81,
    'Sheet refraction',
    0,
    1.6,
    0.01,
    '×',
    'Bend the real background through the falling sheet. Uses refraction tracing in Photo and Ultra on Medium or High.',
  ],
  crestGlint: [
    0.73,
    'Crest glints',
    0,
    2,
    0.01,
    '×',
    'Catch sky reflections and a narrow sun glint on the rounded faces.',
  ],
  fallThickness: [
    0.084,
    'Water thickness',
    0.005,
    0.38,
    0.001,
    'm',
    'Set the optical depth and ray displacement of a full ribbon. Thin edges transmit more light.',
  ],
  fallChunks: [
    0.8,
    'Large stream breakup',
    0,
    1.8,
    0.01,
    '×',
    'Gather water into traveling lobes that stretch and split as the stream accelerates.',
  ],
  fallLace: [
    0.73,
    'Lace edges',
    0,
    1.6,
    0.01,
    '×',
    'Tear strands from the silhouette in the lower part of the flight.',
  ],
  fallGrain: [
    0.79,
    'Fine aeration',
    0,
    1.5,
    0.01,
    '×',
    'Break smooth white streaks into tiny moving threads. Unresolved detail softens in the distance.',
  ],
  fallRoll: [
    0.72,
    'Cross currents',
    0,
    1.5,
    0.01,
    '×',
    'Displace strands sideways in coherent eddies rather than fluttering the whole sheet.',
  ],
  fallBells: [
    0.57,
    'Bell pockets',
    0,
    1.6,
    0.01,
    '×',
    'Open dark recesses between adjacent pillows of whitewater.',
  ],
  fallScatter: [
    0.71,
    'Spray backlight',
    0,
    2,
    0.01,
    '×',
    'Scatter light toward the camera through the thin, backlit edges of each jet.',
  ],
  fallScale: [1, 'Breakup scale', 0.22, 3, 0.01, '×', 'Set how far apart the main traveling ridges are.'],
  foamDrift: [
    0.86,
    'Bubble drift',
    0,
    3,
    0.01,
    'm/s',
    'Move simulated foam away from the landing line across the pool. Obstacles block its path.',
  ],
  foamCurl: [
    0.74,
    'Foam eddies',
    0,
    2,
    0.01,
    '×',
    'Twist the outward current into small curls in the wave solver.',
  ],
  foamRaft: [
    0.73,
    'Foam rafts',
    0,
    2,
    0.01,
    '×',
    'Gather bubbles at the edge of the plume and pull them into broken floating islands.',
  ],
  impactSurge: [
    0.71,
    'Plunge surge',
    0,
    1.6,
    0.01,
    '×',
    'Send irregular pulses through the pressure field. The strongest billows follow the landing jets.',
  ],
  toeLift: [
    0.89,
    'Return spray',
    0,
    2,
    0.01,
    '×',
    'Throw small ballistic fans up from the foot of the waterfall. Uses incoming speed and gravity.',
  ],
  toeReach: [
    1,
    'Splash reach',
    0.1,
    2.4,
    0.01,
    '×',
    'Widen the fan of rebounding drops without changing the main jet.',
  ],
  sprayGrain: [
    0.56,
    'Spray fineness',
    0,
    1,
    0.01,
    '',
    'Favor smaller, translucent beads near the cascade while leaving the interactive droplet distribution alone.',
  ],
  plumeDensity: [
    0.76,
    'Mist opacity',
    0,
    2,
    0.01,
    '×',
    'Soften the mist so the waterline remains visible through the moving cloud.',
  ],
  threadScale: [
    1,
    'Thread frequency',
    0.12,
    3,
    0.01,
    '×',
    'Pack more narrow streams across the same lip. The smallest strands soften as the camera moves away.',
  ],
  fallShear: [
    0.71,
    'Velocity variation',
    0,
    2,
    0.01,
    '×',
    'Offset travel between adjacent paths. Set zero to make the falling bands arrive together.',
  ],
  threadSoftness: [
    1,
    'Thread softness',
    0,
    3,
    0.01,
    '×',
    'Blend fine strands where many cross a pixel to reduce flicker. Raise this for a silkier look.',
  ],
  rollWater: [
    0.85,
    'Turbulent curl',
    0,
    2,
    0.01,
    '×',
    'Roll moving streaks into small billows as the water breaks up.',
  ],
  airPath: [
    0.77,
    'Aeration distance',
    0.05,
    1.8,
    0.01,
    '×',
    'Set the fraction of flight needed to build an opaque white cascade. A long path keeps the crest clearer.',
  ],
  airPockets: [
    0.91,
    'Air pockets',
    0,
    2,
    0.01,
    '×',
    'Vary entrained air in traveling patches of the falling sheet.',
  ],
  frothSize: [1, 'Froth size', 0.15, 3, 0.01, '×', 'Grow the bright patches within the moving whitewater.'],
  sideJets: [
    1,
    'Side jets',
    0,
    1,
    0.01,
    '',
    'Fade secondary streams without narrowing the main lip. Gathering still brings them together in shaped falls.',
  ],
  plumeHeight: [
    1.09,
    'Plume height',
    0,
    3,
    0.01,
    '×',
    'Lift mist above the impact line. Mist density and Spray control its visibility.',
  ],
  plumeSpread: [1, 'Plume spread', 0.05, 2.5, 0.01, '×', 'Expand the spray sideways as it leaves the pool.'],
  impactWidth: [
    1,
    'Impact depth',
    0.2,
    3,
    0.01,
    '×',
    'Broaden the pressure band and impact foam along the current. The same footprint feeds the wave solver.',
  ],
  foamVeins: [
    0.8,
    'Foam streaks',
    0,
    1.6,
    0.01,
    '×',
    'Open gaps between streaks of whitewater in the plunge pool.',
  ],
})
export const waterRecipes = {
  'Crystal brink': {
    crestClarity: 0.93,
    crestRefract: 1.27,
    crestGlint: 1.17,
    fallThickness: 0.118,
    airPath: 1.33,
    fallGrain: 0.48,
    fallChunks: 0.48,
  },
  'Boiling plunge': {
    foamDrift: 1.33,
    foamCurl: 1.2,
    foamRaft: 1.25,
    impactSurge: 1.3,
    toeLift: 1.32,
    toeReach: 1.36,
    plumeSpread: 1.28,
    fallChunks: 1.03,
  },
  'Fine lace': {
    threadScale: 1.86,
    fallShear: 0.51,
    threadSoftness: 1.14,
    airPath: 0.87,
    airPockets: 1.08,
    frothSize: 0.5,
    foamVeins: 1.35,
  },
  'Flood mist': {
    airPath: 0.45,
    airPockets: 1.37,
    frothSize: 1.55,
    plumeHeight: 2.17,
    plumeSpread: 1.61,
    impactWidth: 1.57,
    foamVeins: 0.47,
  },
  'Silk veil': {
    threadScale: 0.48,
    threadSoftness: 2.57,
    rollWater: 0.18,
    fallShear: 0.12,
    sideJets: 0.07,
    airPockets: 0.25,
    airPath: 1.14,
    plumeHeight: 0.45,
    plumeSpread: 0.54,
  },
  'Broken glass': {
    threadScale: 0.78,
    rollWater: 1.7,
    fallShear: 1.51,
    airPath: 1.48,
    airPockets: 1.82,
    impactWidth: 0.71,
    foamVeins: 1.15,
  },
  'Natural spray': {},
} satisfies Record<string, Partial<typeof whitewater.defaults>>

// Reduced form of sculptFall at the pool. For a twisted jet, rotate
// the impact axes and compress the span with the same bounded z travel.
export function landingShape(s: Settings, shape = designerUniforms(s)) {
  const mix = shape[0]
  const turn = shape[6] * Math.PI * 2
  const dx = 1 + mix * (Math.cos(turn) - 1)
  const dz = mix * Math.sin(turn)
  const length = Math.hypot(dx, dz)
  const scale = 1 + (Math.min(2.5, shape[1]) - 1) * mix
  const reach = jetReach(s) * (1 - 0.48 * Math.sqrt(s.freeze / 100))
  const draw = syrupDraw(s, reach * (1.48 + 0.75 * Math.sqrt(riverFlow(s) / 10.5)))
  const half = (s.riverEnabled ? 1.95 : 1.815) * s.lip * (0.94 + s.fallSpread) * scale * draw
  return [
    half * length,
    shape[12] * mix,
    shape[13] * mix,
    shape[14] * mix,
    length < 0.001 ? 1 : dx / length,
    length < 0.001 ? 0 : dz / length,
    s.impactWidth,
    reach,
  ] as const
}
export function primaryOnly(s: Settings, shape = designerUniforms(s)) {
  return shape[0] * shape[11] >= 0.87 || !s.sideJets
}
export function sprayUniforms(s: Settings, shape = designerUniforms(s)) {
  return [
    s.threadScale,
    s.fallShear,
    s.threadSoftness,
    s.rollWater,
    s.airPath,
    s.airPockets,
    s.frothSize,
    s.sideJets,
    s.plumeHeight,
    s.plumeSpread,
    Number(primaryOnly(s, shape)),
    s.foamVeins,
    ...landingShape(s, shape),
  ]
}
export function traceCurtain(s: Settings, miniature = false) {
  if (
    miniature ||
    !s.trace ||
    s.quality === 'Low' ||
    s.freeze >= 100 ||
    s.crestRefract <= 0 ||
    s.crestClarity <= 0
  )
    return false
  return (
    (s.look === 'Photorealistic' || s.look === 'Ultra photorealistic') &&
    shareOf(s, 'Water') +
      shareOf(s, 'Methane') +
      shareOf(s, 'Liquid metal') +
      shareOf(s, 'Honey') +
      shareOf(s, 'Molasses') +
      shareOf(s, 'Maple syrup') >
      0
  )
}
export function sheetUniforms(s: Settings, miniature = false) {
  return [
    s.crestRoll,
    s.crestClarity,
    traceCurtain(s, miniature) ? s.crestRefract : 0,
    s.crestGlint,
    s.fallThickness,
    s.fallChunks,
    s.fallLace,
    s.fallGrain,
    s.fallRoll,
    s.fallBells,
    s.fallScatter,
    s.fallScale,
    s.foamDrift,
    s.foamCurl,
    s.foamRaft,
    s.impactSurge,
    s.toeLift,
    s.toeReach,
    s.sprayGrain,
    s.plumeDensity,
  ]
}

/** Quantize even continuously modulated inputs. At most seven index
 * buffers per quality tier are cached for the active renderer. */
export function sheetGrid(s: Settings, miniature = false) {
  if (miniature) return 32
  const base = s.quality === 'Low' ? 44 : s.quality === 'High' ? 88 : 152
  const cap = s.quality === 'Low' ? 44 : s.quality === 'High' ? 152 : 304
  const rate = Math.min(8, Math.max(2, Math.round(s.sheetTessellation * 4)))
  return Math.min(cap, Math.round((base * rate) / 8) * 2)
}
