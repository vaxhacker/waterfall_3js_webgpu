import { orbitRecipes, orbits } from '@waterfallsim/studio/scene/orbits'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { followKey, sendKey } from '@waterfallsim/studio/scene/zone-effects'
import { zones } from '@waterfallsim/studio/scene/zones'

export const demoDials = ['demoMix', 'demoRate', 'demoScale', 'demoFolds'] as const
export const orbitDials = ['julia', 'juliaX', 'juliaY', 'juliaZoom', ...Object.keys(orbits.defaults) as (keyof typeof orbits.defaults)[]] as const
export const ridgeDials = ['detailGain', 'detailScale', 'detailDrift', 'detailLayers'] as const
export const orbitEffects = ['julia', 'orbitLight', 'orbitLens'] as const
const sends = (fx: 'demoMix' | typeof orbitEffects[number]) =>
  [followKey(fx), ...zones.map(zone => sendKey(fx, zone))]
export const demoKeys = ['demo', 'demoBypass', ...demoDials, ...sends('demoMix')] as const
export const juliaKeys = ['juliaBypass', ...orbitDials, ...ridgeDials, ...orbitEffects.flatMap(sends)] as const
export type Demo = Settings['demo']
export const radial = (demo: Demo) => demo === 'Tunnel' || demo === 'Kaleidoscope'

// Power has a separate saved bit. A modulated zero is not a bypass. Switching
// back on preserves authored depths and material routing, including dry sends.
export function demoPower(s: Settings, on: boolean): Partial<Settings> {
  if (!on) return { demoBypass: true }
  return {
    demoBypass: false,
    ...(s.demo === 'Off' ? { demo: 'Tunnel' as const } : {}),
    ...(!s.demoMix && !s.routes.demoMix ? { demoMix: .7 } : {}),
  }
}
export function juliaPower(s: Settings, on: boolean): Partial<Settings> {
  if (!on) return { juliaBypass: true }
  return { juliaBypass: false, ...(!s.julia && !s.routes.julia ? { julia: .52 } : {}) }
}

const demo = (demo: Demo, demoMix: number, demoRate: number, demoScale: number, demoFolds: number) =>
  ({ demo, demoMix, demoRate, demoScale, demoFolds, demoBypass: false })

export const demoPrograms = {
  'Vector rush': demo('Tunnel', 1, .74, 1.36, 7),
  'Return trip': demo('Tunnel', .85, -.45, 2.4, 3),
  'Glass rosette': demo('Kaleidoscope', 1, .15, 1.33, 9),
  'Mirror city': demo('Kaleidoscope', 1, -.28, .83, 4),
  'Copper sunset': demo('Copper bars', .95, .63, 1.78, 6),
  'Fine raster': demo('Copper bars', .78, -.29, .65, 6),
  'Chrome tide': demo('Liquid glass', .94, .38, .82, 6),
  'Heat waves': demo('Liquid glass', .44, -.54, 2.56, 6),
}
export const orbitBase = { ...orbits.defaults, julia: 0, juliaX: -.745, juliaY: .113, juliaZoom: 1 }
const extra = {
  'Peacock tail': {
    julia: .78, juliaX: -.8, juliaY: .156, juliaZoom: 1.52, orbitTrap: .58, orbitBands: 1.73,
    orbitTurn: 25, orbitHue: -78, orbitHold: .23, orbitWidth: .04, orbitBudget: 30, orbitLens: .45,
  },
  'Conjugate': {
    julia: .81, orbitPlane: 1, orbitConjugate: 1, orbitTrap: .22, orbitX: -.19,
    orbitZoom: .44, orbitHue: -114, orbitBands: 2.13, orbitWidth: .05, orbitHold: .12, orbitLens: .23,
  },
  'Amber fern': {
    julia: .82, juliaX: -.4, juliaY: .6, orbitHue: 65, orbitTrap: .84, orbitLight: 1.4,
    juliaZoom: 1.38, orbitBudget: 28, orbitHold: .3, orbitWidth: .018, orbitLens: .68,
  },
  'Ice needle': {
    julia: .83, juliaX: -.727, juliaY: .189, orbitZoom: 1.15, orbitTurn: -16, orbitWidth: .028,
    orbitBands: 2.8, orbitTrap: .62, orbitHue: -165, orbitLens: .43, orbitHold: .23, orbitBudget: 26,
  },
} satisfies Record<string, Partial<Settings>>
// The original orbit recipes never reset world-surface ridges or drift.
export const juliaPrograms = Object.fromEntries(Object.entries({ ...orbitRecipes, ...extra }).map(
  ([name, patch]) => [name, { ...orbitBase, ...patch, juliaBypass: false }],
))
