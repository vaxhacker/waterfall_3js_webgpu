import { desktopGlass } from '@waterfallsim/studio/scene/desktops'
import { drawingLooks } from '@waterfallsim/studio/scene/drawing'
import { industrialBeds } from '@waterfallsim/studio/scene/industrial'
import { channels, perLfo, type Channel } from '@waterfallsim/studio/scene/lfo-sources'

// The lists behind each choice, the LFO dials and the window themes. The
// terrain worker loads this file, so import only other plain lists here.
// Shaders get most choices as a position in their list, so keep the order.

export const beds = [
  'Mossy basalt',
  'Glacial ice',
  'Sandstone',
  'Obsidian',
  'Chrome',
  'Sand',
  'Opal',
  'Copper',
  'Marble',
  'Jade',
  'Ametrine',
  'Lava rock',
  'Clay',
  'Slate',
  ...industrialBeds,
  // Keep the mill finishes at 14–21. These use mineralSkin in minerals.wgsl.
  'Travertine',
  'Rose granite',
  'Malachite',
  'Blue agate',
  'Rippled sand',
] as const
export const spaces = ['Gorge', 'Orbit', 'Klein bottle', 'Vortex', 'Möbius strip', 'Saddle'] as const
export const tools = ['Orbit', 'Pour', 'Splash', 'Skip', 'Drop'] as const
export type Tool = (typeof tools)[number]
export const skies = ['Sunlight', 'Sunset', 'Moonlight', 'Nebula'] as const
export const sizes = ['Auto', '1080p', '4K', '8K', '16K'] as const
export const detail = ['Low', 'High', 'Ultra'] as const
export const models = ['Physical', 'Normals', 'Wave height', 'Depth'] as const

export const textureIds = [
  'Retro',
  'Medieval',
  'Film',
  'Photorealistic',
  'Ultra photorealistic',
  'PlayStation',
  'Elden Ring',
  'Voxel',
  'Comic ink',
  'N64',
  'Guild classic',
  'Pulse',
  ...drawingLooks,
] as const
export const looks = [
  'Photorealistic',
  'Ultra photorealistic',
  'PlayStation',
  'Elden Ring',
  'Voxel',
  'Comic ink',
  'N64',
  'Guild classic',
  'Pulse',
  ...drawingLooks,
  'Retro',
  'Medieval',
  'Film',
] as const satisfies readonly (typeof textureIds)[number][]
export const regions = [
  'Cedar ravine',
  'Open highlands',
  'Cavern',
  'Sea arch',
  'Basalt needles',
  'Bamboo grove',
  'Ancient ruins',
  'Outer space',
  'Lunar surface',
  'Frozen moon',
  'Mud flats',
  'Pyramids',
  'Power station',
  'Redwall canyon',
  'Lake cliff',
  'Basalt gorge',
] as const
export const weatherTypes = ['Clear', 'Drizzle', 'Rain', 'Sideways rain', 'Hail', 'Snow', 'Blizzard'] as const
export const balls = [
  'Cork',
  'Rubber',
  'Steel',
  'Beach ball',
  'Wood',
  'Door',
  'Crate',
  'Tennis ball',
  'Basketball',
  'Ball',
  'Oil drum',
  'Rubber duck',
] as const
// The stick has its own persistent body. Keep it out of the material
// indices used by the renderer for ordinary thrown objects.
export const dropObjects = ['Stick', ...balls] as const
export const paths = ['Manual', 'Drift', 'Crane', 'Dolly', 'Orbit', 'Upstream'] as const
export const filters = [
  'None',
  'JPEG',
  'GIF',
  'Interlaced',
  'BBS ANSI',
  'CRT',
  'Game Boy',
  'VHS',
  'Halftone',
  'DOS',
  'VGA',
] as const
export const distortions = [
  'None',
  'Helix',
  'Breathing',
  'Lissajous',
  'Kaleidoscope',
  'Ripple tunnel',
  'Origami',
] as const
export const planetTypes = [
  'Gas giant',
  'Ocean',
  'Ember',
  'Ice',
  'Cratered',
  'Earth',
  'Jupiter',
  'Mars',
  'Mercury',
  'Venus',
  'Saturn',
  'Uranus',
  'Neptune',
] as const
export const moonTypes = [
  'Cratered',
  'Ice',
  'Ember',
  'Ocean',
  'Gas giant',
  'Earth',
  'Jupiter',
  'Mars',
] as const
export const boltTypes = ['Forked', 'Chain', 'Sheet', 'Florida', 'Crawler'] as const
export const stocks = [
  'Neutral',
  'Kodak Portra 400',
  'Kodak Gold 200',
  'Fujifilm Velvia 50',
  'CineStill 800T',
  'Ilford HP5 Plus',
  'ILFORD DELTA 400',
  'ILFORD DELTA 3200',
  'ILFORD ORTHO PLUS',
  'ILFORD SFX 200',
  'LomoChrome Purple',
  'LomoChrome Turquoise',
] as const
// Keep seeded Wild remixes on their original waveforms as the editor grows.
export const remixShapes = ['Sine', 'Triangle', 'Saw', 'Square', 'Hold', 'Smooth random'] as const
export const shapes = [...remixShapes,
  'Brownian', 'Lorenz', 'Logistic map', 'Perlin noise', 'Probability gate', 'Clock pulse'] as const
export { channels, type Channel }
export const lfoDials = {
  chance: ['Gate chance', 0, 100, 1, '%'],
  rate: ['Rate', 0.01, 12, 0.01, 'Hz'],
  depth: ['Depth', 0, 100, 0.1, '%'],
  phase: ['Phase', 0, 360, 1, '°'],
  division: ['Beats per cycle', 0.25, 32, 0.25, ''],
  attack: ['Attack', 0.01, 8, 0.01, 's'],
  decay: ['Decay', 0.01, 8, 0.01, 's'],
  sustain: ['Sustain', 0, 100, 1, '%'],
  hold: ['Sustain time', 0, 16, 0.01, 's'],
  release: ['Release', 0.01, 8, 0.01, 's'],
  // How far another LFO pushes this one along its wave, in hundredths of a cycle.
  fm: ['FM', 0, 100, 1, '%'],
  fold: ['Fold', 0, 100, 1, '%'],
  // Right gives the first half of each cycle more time, left the second half.
  squish: ['Squish', -100, 100, 1, '%'],
  delay: ['Delay', 0, 16, 0.01, 's'],
  // Right starts a slope fast and ends it slowly, left the other way round.
  attackCurve: ['Attack bend', -100, 100, 1, '%'],
  decayCurve: ['Decay bend', -100, 100, 1, '%'],
  releaseCurve: ['Release bend', -100, 100, 1, '%'],
} as const
/** What an envelope opens and closes. */
export const envelopeTargets = ['Depth', 'FM', 'Fold', 'Squish'] as const
// One definition for feedback scheduling and downstream-only destinations.
export const modulationClocks: ReadonlySet<string> = new Set([
  'tempo', ...channels.flatMap(id => Object.keys(lfoDials).map(key => key + id)),
])
export type LfoKey = `${keyof typeof lfoDials}${Channel}`
export const waveDials = ['fm', 'fold', 'squish'] as const
/** The dials that came with E to H. */
export const laterDials = [...waveDials, 'delay', 'attackCurve', 'decayCurve', 'releaseCurve'] as const
export type WaveDial = (typeof waveDials)[number]
export type LfoClock = { time: number; cycles: number[]; signals: number[]; triggers: number[] }
export const initialClock: LfoClock = {
  time: 0,
  cycles: perLfo(),
  signals: perLfo(),
  triggers: perLfo(),
}
// A theme is a complete set of glass tokens. The menu and JSON validator
// both derive their available choices from this one registry.
export const palettes = {
  Lagoon: [194, 170, 44, 14, 19, 76, 21, 15],
  'Aero glass': [209, 193, 78, 72, 67, 43, 14, 10],
  Amber: [18, 39, 52, 26, 29, 76, 25, 12],
  Orchid: [272, 316, 51, 25, 30, 73, 23, 18],
  Polar: [214, 198, 55, 27, 39, 74, 14, 12],
  Graphite: [208, 182, 8, 5, 14, 84, 10, 6],
  Canopy: [151, 93, 39, 18, 26, 77, 22, 14],
  'Arcade phosphor': [146, 119, 25, 7, 36, 85, 5, 4],
  'Liquid neon': [253, 328, 62, 36, 52, 68, 24, 18],
  'Volcanic glass': [7, 23, 46, 20, 31, 82, 15, 9],
  'Lunar dust': [224, 219, 21, 13, 24, 79, 20, 12],
  ...desktopGlass,
} as const
export const themes = Object.keys(palettes) as (keyof typeof palettes)[]

export const lettering = ['Match texture', 'Standard', 'PlayStation', 'Elden Ring'] as const
export const demos = ['Off', 'Tunnel', 'Kaleidoscope', 'Copper bars', 'Liquid glass'] as const
export const plumageLevels = ['Lo-fi', 'Hi-fi', 'Ultra hi-fi'] as const
export const shelters = ['Landscape', 'Open bank', 'Rock shelter', 'Deep cave'] as const
export const horizons = [
  'Landscape',
  'Alpine valley',
  'Sunset clouds',
  'Snowy park',
  'Rogland night',
  'Open fields',
  'Spruit sunrise',
  'Aurora',
  'Deep space',
  'Milky Way',
  'Red eclipse',
  'Blood firmament',
  'Violet dusk',
  'Matrix rain',
  'ASCII sky',
] as const

export function palette(theme: (typeof themes)[number]) {
  const [glassTint, accentHue, glassSaturation, glassShine, glassBorder, glassOpacity, glassBlur, roundness] =
    palettes[theme]
  return {
    theme,
    glassTint,
    accentHue,
    glassSaturation,
    glassShine,
    glassBorder,
    glassOpacity,
    glassBlur,
    roundness,
  }
}
