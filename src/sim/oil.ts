import type { Settings } from '@waterfallsim/studio/scene/settings'
export const oilDefaults = {
  slickScale: 1,
  slickRate: 0.65,
  slickCurl: 1,
  slickBreak: 0.27,
  slickEdge: 1,
  slickBands: 1,
  slickRough: 0.12,
  slickMirror: 0.7,
}
export const oilControls = {
  slickScale: ['Slick islands', 0.15, 4, 0.01, '×'],
  slickRate: ['Film drift', -3, 3, 0.01, '×'],
  slickCurl: ['Surface shear', 0, 3, 0.01, '×'],
  slickBreak: ['Film breakup', 0, 1, 0.01, ''],
  slickEdge: ['Meniscus', 0, 3, 0.01, '×'],
  slickBands: ['Fringe density', 0.1, 3, 0.01, '×'],
  slickRough: ['Oil roughness', 0.05, 0.75, 0.01, ''],
  slickMirror: ['Oil reflections', 0, 1, 0.01, ''],
} as const
export const oilAdvice = {
  slickScale: 'Raise to split the slick into smaller pools.',
  slickRate: 'Advect the surface film. Negative values reverse the drift.',
  slickCurl: 'Fold the film around vortices in the flow.',
  slickBreak: 'Pull the colorful skin apart to expose darker oil.',
  slickEdge: 'Concentrate interference color where the skin thins near an edge.',
  slickBands: 'Vary the optical thickness across the pool to control spectral fringes.',
  slickRough: 'Soften or sharpen the reflected sun.',
  slickMirror: 'Balance the reflected landscape against the dark oil below the film.',
}
export const oilUniforms = (s: Settings) => [
  s.slickScale,
  s.slickRate,
  s.slickCurl,
  s.slickBreak,
  s.slickEdge,
  s.slickBands,
  s.slickRough,
  s.slickMirror,
]

// Each recipe replaces the whole film, so switching order doesn't affect the result.
export const oilRecipes = {
  'Black mirror': {
    ...oilDefaults,
    filmNm: 285,
    oilShine: 0.34,
    slickMirror: 1,
    slickRough: 0.058,
    slickRate: 0.29,
    slickBreak: 0.51,
  },
  'Petrol blue': {
    ...oilDefaults,
    filmNm: 277,
    oilShine: 1.43,
    slickScale: 0.62,
    slickBands: 0.52,
    slickBreak: 0.32,
    slickEdge: 1.36,
  },
  'Copper tide': {
    ...oilDefaults,
    filmNm: 388,
    oilShine: 1.69,
    slickScale: 0.45,
    slickCurl: 1.65,
    slickBands: 0.34,
    slickRate: -0.36,
    slickRough: 0.2,
  },
  'Prism storm': {
    ...oilDefaults,
    filmNm: 693,
    oilShine: 2.75,
    slickScale: 1.4,
    slickCurl: 1.75,
    slickBands: 1.87,
    slickRate: 1.26,
    slickEdge: 1.9,
    slickBreak: 0.38,
  },
} satisfies Record<string, Partial<Settings>>
