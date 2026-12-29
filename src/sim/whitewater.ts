import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { gorgeImpact } from '@waterfallsim/studio/scene/gorge-flow'
import { slides } from '@waterfallsim/studio/scene/rock-slide'
import { slideLanding } from '@waterfallsim/studio/scene/slide-flow'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { besideFalls } from '@waterfallsim/studio/scene/side-springs'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { designerUniforms } from '@waterfallsim/studio/scene/designer'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { jetReach } from '@waterfallsim/studio/scene/nappe'
import { syrupDraw } from '@waterfallsim/studio/scene/syrup'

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
  sheetLocal: [
    0, 'Sheet reflections', 0, 1, 0.01, '',
    'Reflect real banks, foliage, pool and lamps on the falling liquid. Zero uses the distant sky. Local reflections cost a small extra camera pass while flowing.',
  ],
  sheetBlur: [
    .15, 'Reflection softness', 0, 1, .01, '',
    'Soften local reflections on the sheet. A low value keeps rock edges readable at the lip. Fine spray still scatters light.',
  ],
  sheetRipple: [
    .72, 'Reflection breakup', 0, 2, .01, '×',
    'Break the reflected landscape into moving streaks along the stream. Low values keep the crest smooth. Requires Sheet reflections.',
  ],
  sheetHaze: [
    .85, 'Bubble diffusion', 0, 1, .01, '',
    'Scatter the local reflection as water takes in air. At zero you can follow the mirror farther into the plunge. Pure metal has no air fringe.',
  ],
  sheetLuster: [
    1, 'Sheet reflection gain', 0, 3, .01, '×',
    'Change the brightness of local reflections without changing the sun or pool. One retains the captured brightness and the liquid’s Fresnel response.',
  ],
  sheetBeam: [
    0, 'Waterfall backlight', 0, 3, .01, '×',
    'Let the existing Key, Fill and Rim lights shine through the moving sheet. Position a lamp upstream of the falling water and aim it toward the pool.',
  ],
  beamFog: [
    1, 'Light diffusion in water', 0, 4, .01, '×',
    'Scatter more of the incident beam from entrained bubbles and spray. Large values cloud the centre of thick ribbons.',
  ],
  beamFocus: [
    .4, 'Forward light bias', 0, .86, .01, '',
    'Concentrate scattered light around the direction of the lamp. With a light behind the waterfall, orbit to see its colour brighten and fade.',
  ],
  beamRibs: [
    .84, 'Light through strands', 0, 2, .01, '×',
    'Let moving folds and air pockets modulate the transmitted beam. Zero lights an even sheet, high values separate bright shafts and dark channels.',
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
  foamFeed: [
    1,
    'Air entrainment',
    0,
    3,
    0.01,
    '×',
    'Set the supply of fresh bubbles at the foot of the fall, in secondary jets and after a splash. Existing rafts can drift and drain after you turn it down.',
  ],
  foamDrain: [
    0.72,
    'Drain time',
    0.04,
    6,
    0.01,
    's',
    'Time for a raft to retain about 37% of its trapped water. Short times open clear holes quickly. Foam lifetime sets how long the bubbles survive.',
  ],
  foamBreak: [
    0.44,
    'Breaking crests',
    0,
    3,
    0.01,
    '×',
    'Inject air on steep, rising wave crests and along a rebound after an impact. The threshold follows the wave speed.',
  ],
  foamRenew: [
    2.8,
    'Bubble turnover',
    0,
    15,
    0.01,
    '/s',
    'Replace old cells with wet, small bubbles while the jet drives air into an existing raft.',
  ],
  foamCell: [
    17,
    'Bubble diameter',
    1.5,
    95,
    0.5,
    'mm',
    'Set the spacing of visible cell walls in fresh foam. Unresolved bubbles merge into soft scatter instead of sparkling between frames.',
  ],
  foamSpread: [
    62,
    'Cell size variation',
    0,
    100,
    1,
    '%',
    'Mix small beads into an irregular network of larger bubbles. At zero the diameters cluster around a single size.',
  ],
  foamGrowth: [
    1.6,
    'Cell growth',
    1,
    5,
    0.01,
    '×',
    'Broaden drained cells as smaller bubbles disappear. This scale is reached at the dry end of a raft.',
  ],
  foamStretch: [
    1.23,
    'Cell elongation',
    0.25,
    5,
    0.01,
    '×',
    'Stretch individual bubbles along the direction of the impact current. Lower values pull them across the stream.',
  ],
  foamLace: [
    0.68,
    'Lace openings',
    0,
    2,
    0.01,
    '×',
    'Cut clear patches between clusters as liquid drains. A thick core stays intact at the center of the impact.',
  ],
  foamCluster: [
    0.58,
    'Raft span',
    0.05,
    4,
    0.01,
    'm',
    'Size the linked patches of drifting foam. Large spans make continuous bands around the smaller bubbles.',
  ],
  foamShear: [
    0.81,
    'Raft shear',
    0,
    2.5,
    0.01,
    '×',
    'Twist the edges of the traveling clusters with the surface current and small eddies.',
  ],
  foamCoast: [
    1,
    'Bank retention',
    0,
    2.5,
    0.01,
    '×',
    'Collect more foam where the pool folds against the bank or a grounded object. Shore foam sets the overall bank contribution.',
  ],
  foamWall: [
    0.83,
    'Bubble rims',
    0,
    2.5,
    0.01,
    '×',
    'Catch the light along the thicker rims of individual cells. Rims thin out when the camera pulls back.',
  ],
  foamGlint: [
    0.66,
    'Wet glints',
    0,
    3,
    0.01,
    '×',
    'Reflect the sun from the wet side of fine curved films. Direct glints fade in shadow and as a raft dries.',
  ],
  foamScatter: [
    1,
    'Whitewater scatter',
    0,
    2.5,
    0.01,
    '×',
    'Change how much light a mass of bubbles returns at the surface, in the falling water and on the impact rollers.',
  ],
  foamShade: [
    0.77,
    'Cavity shade',
    0,
    2,
    0.01,
    '×',
    'Shade hollows between raised lobes of foam and along their contact with rock.',
  ],
  foamUnder: [
    0.37,
    'Submerged air',
    0,
    2,
    0.01,
    '×',
    'Let pale aerated water show through the open gaps in the foam. It fades as air escapes.',
  ],
  foamCool: [
    0.18,
    'Water pickup',
    0,
    1,
    0.01,
    '',
    'Tint shadowed froth with the liquid beneath. Lit bubble rims keep the color of the incident light.',
  ],
  foamRise: [
    0.014,
    'Surface lift',
    0,
    0.124,
    0.001,
    'm',
    'Raise the free surface under freshly aerated foam. Height falls away with coverage and trapped water.',
  ],
  foamJets: [
    1,
    'Seam breakup',
    0,
    2.5,
    0.01,
    '×',
    'Break continuous horizontal bands at the waterfall foot into separately advancing fingers of foam.',
  ],
  foamFilm: [
    0.74,
    'Surface foam',
    0,
    1,
    0.01,
    '',
    'Blend the wet cell and drainage model into the whitewater. At zero the older smooth surface is preserved.',
  ],
  foamJoin: [
    0.61,
    'Falling froth',
    0,
    1,
    0.01,
    '',
    'Carry irregular aerated seams down the lower curtain into the impact roller. Keeps the lip clear.',
  ],
  foamImpact: [
    1,
    'Impact fabric',
    0,
    2,
    0.01,
    '×',
    'Thicken or thin the delicate skin of froth covering the top of each turbulent roller.',
  ],
  foamBurst: [
    1,
    'Splash entrainment',
    0,
    3,
    0.01,
    '×',
    'Control the foam made by thrown objects, rain and water striking the pool independently of their wave strength.',
  ],
  foamSort: [
    0.82,
    'Size sorting',
    0,
    1.5,
    0.01,
    '×',
    'Gather large bubbles into drifting patches. Turn down to spread them evenly through each raft.',
  ],
  foamPores: [
    0.86,
    'Microbubbles',
    0,
    2,
    0.01,
    '×',
    'Resolve a second field of pin-sized bubbles in gaps between larger cells. Move in close enough to see individual rims.',
  ],
  foamThickness: [
    0.94,
    'Film thickness',
    0.21,
    2.5,
    0.01,
    '×',
    'Thicken the bright walls between air pockets. Drained cells keep a thinner film than fresh froth.',
  ],
  foamChop: [
    0.79,
    'Impact ripples',
    0,
    2.5,
    0.01,
    '×',
    'Break up clear reflections where a stream hits the pool. The rippled film follows the pressure front even with the bubble supply turned down.',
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
    sheetLocal: .8,
    sheetBlur: .07,
    fallThickness: 0.118,
    airPath: 1.33,
    fallGrain: 0.48,
    fallChunks: 0.48,
  },
  'Silver veil': {
    sheetLocal: 1, sheetBlur: .04, sheetRipple: .42, sheetHaze: .64, sheetLuster: 1.8,
    crestClarity: .96, crestGlint: 1.3, crestRefract: 1.1, airPath: 1.59,
    fallChunks: .49, fallGrain: .36, fallLace: .51, fallThickness: .112,
  },
  Spindrift: {
    foamSort: 1.23,
    foamPores: 1.06,
    foamThickness: 0.78,
    foamChop: 1.41,
    foamFeed: 1.09,
    foamDrain: 0.4,
    foamLife: 2.34,
    foamDrift: 1.13,
    foamCurl: 1.36,
    foamGrowth: 2.15,
    foamLace: 1.21,
    foamBreak: 0.86,
    foamCell: 14.5,
    foamGlint: 1.27,
    foamFilm: 1,
    foamStretch: 2.27,
    foamJets: 1.56,
    foamCluster: 0.74,
  },
  'Sea glass': {
    foamSort: 0.91,
    foamPores: 1.51,
    foamThickness: 0.67,
    foamChop: 0.31,
    foamDrain: 1.52,
    foamLife: 3.46,
    foamDrift: 1.09,
    foamFeed: 0.76,
    foamUnder: 0.62,
    foamGlint: 1.29,
    foamWall: 1.26,
    foamCool: 0.52,
    foamScatter: 1.11,
    foamStretch: 0.81,
    foamCell: 26,
    foamFilm: 1,
    foamLace: 1.1,
    foamRenew: 1.94,
  },
  'Fresh snow': {
    foamSort: 0.32,
    foamPores: 0.61,
    foamThickness: 1.31,
    foamChop: 0.92,
    foamCell: 6,
    foamSpread: 43,
    foamShade: 0.84,
    foamScatter: 1.17,
    foamGrowth: 1.62,
    foamRise: 0.042,
    foamDrain: 2.07,
    foamLace: 0.41,
    foamBreak: 0.58,
    foamFilm: 0.95,
    foamJoin: 0.78,
    foamJets: 1.31,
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
} satisfies Record<string, Partial<typeof whitewater.defaults & Pick<Settings, 'foamLife'>>>

/** The falling sheet and its impact. WHITEWATER edits these. */
export const curtainKeys = [
  'crestRoll', 'crestClarity', 'crestRefract', 'crestGlint', 'fallThickness', 'fallScatter',
  'sheetLocal', 'sheetBlur', 'sheetRipple', 'sheetHaze', 'sheetLuster', 'sheetTessellation',
  'airPath', 'airPockets', 'frothSize', 'foamJoin',
  'fallChunks', 'fallLace', 'fallGrain', 'fallRoll', 'fallBells', 'fallScale',
  'threadScale', 'fallShear', 'threadSoftness', 'rollWater', 'sideJets',
  'plumeHeight', 'plumeSpread', 'impactWidth', 'impactSurge',
  'toeLift', 'rockSpray', 'toeReach', 'sprayGrain', 'plumeDensity',
  'stainTannin', 'stainSilt', 'stainClay', 'stainStreaks',
] as const satisfies readonly (keyof Settings)[]
/** Foam floating on the pool. The Foam app edits these. */
export const foamKeys = [
  'foamDrift', 'foamCurl', 'foamRaft', 'foamLife', 'foamVeins',
  'foamFilm', 'foamFeed', 'foamDrain', 'foamRenew', 'foamBreak', 'foamBurst',
  'foamCell', 'foamSpread', 'foamGrowth', 'foamStretch', 'foamCluster', 'foamRise',
  'foamSort', 'foamPores', 'foamThickness', 'foamChop',
  'foamJets', 'foamImpact', 'foamLace', 'foamShear', 'foamCoast',
  'foamScatter', 'foamWall', 'foamGlint', 'foamShade', 'foamUnder', 'foamCool',
] as const satisfies readonly (keyof Settings)[]

function recipesFor(keys: readonly (keyof Settings)[], names: readonly (keyof typeof waterRecipes)[]) {
  return Object.fromEntries(names.map((name) => {
    // Rock spray depends on the rocks of a scene, and the stain on its river, so
    // they have no default here.
    const full: Partial<Settings> = { ...whitewater.defaults, foamLife: 1, ...waterRecipes[name] }
    return [name, Object.fromEntries(keys.filter((key) => key in full).map((key) => [key, full[key]]))]
  })) as Record<string, Partial<Settings>>
}
/** WHITEWATER's recipes set every value of the falls and leave the foam on the
 * pool alone. The Foam app's do the opposite. */
export const curtainRecipes = recipesFor(curtainKeys, [
  'Crystal brink', 'Silver veil', 'Boiling plunge', 'Fine lace', 'Flood mist', 'Silk veil', 'Broken glass',
  'Natural spray',
])
export const foamRecipes = recipesFor(foamKeys, [
  'Spindrift', 'Sea glass', 'Fresh snow', 'Boiling plunge', 'Natural spray',
])

// Reduced form of sculptFall at the pool. For a twisted jet, rotate
// the impact axes and compress the span with the same bounded z travel.
export function landingShape(s: Settings, shape = designerUniforms(s)) {
  if (slides(s)) return slideLanding(s)
  if (hasGorge(s)) {
    // The lower fall lands here at any flow. The last number stays above 0,
    // which would mean water that runs down a slide.
    const [half, step] = gorgeImpact(s)
    return [half, 0, 0, step, 1, 0, s.impactWidth, 0.0001] as const
  }
  const mix = shape[0]
  const turn = shape[6] * Math.PI * 2
  // Blending the two direction vectors also changes width. For weight m and turn
  // θ, the squared length is 1 − 4m(1−m)sin²(θ/2). A half turn at m = ½ cancels
  // the span and leaves no direction to normalize.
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
  return shape[0] * shape[11] >= 0.87 || !besideFalls(s)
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
    besideFalls(s),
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
// Material selection follows the same two-liquid weights as fallsFS.
// Keep the off path allocation free, including catalog thumbnails.
export function localSheet(s: Settings, miniature: boolean, flowing: boolean) {
  if (miniature || !flowing || s.sheetLocal <= 0 || s.freeze >= 100) return false
  return shareOf(s, 'Water') + shareOf(s, 'Methane') + shareOf(s, 'Liquid metal') +
    shareOf(s, 'Oil') + shareOf(s, 'Elmer’s Glue') + shareOf(s, 'Honey') +
    shareOf(s, 'Molasses') + shareOf(s, 'Maple syrup') > 0
}

/** `kept` is what is left of the streaks, see calm-streaks.ts. */
export function sheetUniforms(s: Settings, miniature = false, kept = 1) {
  return [
    s.crestRoll,
    s.crestClarity,
    traceCurtain(s, miniature) ? s.crestRefract : 0,
    s.crestGlint,
    s.fallThickness,
    s.fallChunks * kept,
    s.fallLace,
    s.fallGrain * kept,
    s.fallRoll,
    s.fallBells * kept,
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
    s.foamFeed,
    s.foamDrain,
    s.foamBreak,
    s.foamRenew,
    s.foamCell / 1000,
    s.foamSpread / 100,
    s.foamGrowth,
    s.foamStretch,
    s.foamLace,
    s.foamCluster,
    s.foamShear,
    s.foamCoast,
    s.foamWall,
    s.foamGlint,
    s.foamScatter,
    s.foamShade,
    s.foamUnder,
    s.foamCool,
    s.foamRise,
    s.foamJets,
    s.foamFilm,
    s.foamJoin,
    s.foamImpact,
    s.foamBurst,
    s.foamSort,
    s.foamPores,
    s.foamThickness,
    s.foamChop,
  ]
}

/** Quantize even continuously modulated inputs. At most seven index
 * buffers per sheet density and quality tier are cached for the active renderer. */
export function sheetGrid(s: Settings, miniature = false, dense = false) {
  if (miniature) return 32
  const base = s.quality === 'Low' ? 44 : s.quality === 'High' ? 88 : dense ? 228 : 152
  const cap = s.quality === 'Low' ? 44 : s.quality === 'High' ? 152 : dense ? 456 : 304
  // Rate steps are ¼ of the base. Rounding the half-count keeps the grid even. On
  // High the last two rates both give 152, leaving six sizes.
  const rate = Math.min(8, Math.max(2, Math.round(s.sheetTessellation * 4)))
  return Math.min(cap, Math.round((base * rate) / 8) * 2)
}
