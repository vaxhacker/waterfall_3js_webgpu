/**
 * What OPEN WIDE sets: the groups of its sliders with the names they have
 * there, when a slider would change nothing, and the ready-made looks.
 */
import { mask, maskRecipes } from '../sim/mask'
import type { Parameter, Settings } from '../sim/settings'
import type { Field } from './fields'

export const faceGroups = {
  Head: { maskScale: 'Size', maskCrane: 'Brow height', maskCheeks: 'Cheek volume', maskOdd: 'Asymmetry' },
  'Jaw and teeth': {
    maskJaw: 'Jaw length', maskWidth: 'Jaw width', maskFangs: 'Teeth', maskBite: 'Overbite', maskTusks: 'Lower fangs', maskDrips: 'Fang drips',
  },
  Ribs: { maskRibs: 'Rib pairs', maskRibSpan: 'Rib span' },
  Eyes: { maskEyes: 'Eye size', maskPop: 'Stare', maskLook: 'Divergence' },
  Shade: { maskHue: 'Face hue', maskTint: 'Face saturation', maskRegalia: 'Bronze headdress' },
  Age: { maskWrinkle: 'Etched wrinkles', maskSutures: 'Bone seams', maskPatina: 'Sculpture age' },
  // The color of the irises is also that of both glows.
  Glow: { maskIris: 'Iris pigment', maskGlow: 'Socket radiance', maskPhosphor: 'Luminous seams' },
  Place: { maskX: 'Side to side', maskY: 'Mouth height', maskZ: 'Forward' },
} as const satisfies Record<string, Partial<Record<Parameter, string>>>
export type FaceGroup = keyof typeof faceGroups

export const openWideKeys: readonly Field[] = Object.values(faceGroups).flatMap((group) => Object.keys(group) as Parameter[])

/** Automation can bring an amount up from zero, so it counts as raised. */
const raised = (s: Settings, key: Parameter) => !!s[key] || !!s.routes[key]
export const faceCarved = (s: Settings) => raised(s, 'maskScale')

/** Why a slider would change nothing right now. */
export function openWideIdle(key: Field, s: Settings) {
  if (key === 'maskScale') return
  if (!faceCarved(s)) return 'Raise Size first.'
  const crowned = s.maskRegalia > 0 && !s.routes.maskRegalia, teeth = raised(s, 'maskFangs'), ribs = raised(s, 'maskRibs')
  // Closer in than this, the socket hides the ball.
  const eyes = s.maskPop > .015 || !!s.routes.maskPop
  if ((key === 'maskBite' || key === 'maskDrips') && !teeth) return 'Raise Teeth first.'
  if (key === 'maskDrips' && !raised(s, 'wetness')) return 'The rock in this scene is dry. Raise Wetness first.'
  if (key === 'maskTusks' && !raised(s, 'maskJaw')) return 'Raise Jaw length first.'
  if (key === 'maskRibSpan' && !ribs) return 'Raise Rib pairs first.'
  if (key === 'maskLook' && !eyes) return 'Raise Stare first.'
  if (key === 'maskIris' && !crowned && !raised(s, 'maskGlow') && !raised(s, 'maskPhosphor') && !eyes) return 'Raise Stare, Socket radiance or Luminous seams first.'
  // Armor covers the crown of the skull. Ribs keep their bare bone.
  if (key === 'maskSutures' && crowned) return 'Lower Bronze headdress to zero first.'
  if (key === 'maskPhosphor' && crowned && !ribs) return 'Lower Bronze headdress to zero or raise Rib pairs first.'
}

/** What the button of a scene without a face sets. */
export const firstFace: Partial<Settings> = { maskScale: 1.5 }

/** The carvings of the folder in Explorer. Each starts from a plain mask. */
export const faceLooks: Readonly<Record<string, Partial<Settings>>> =
  Object.fromEntries(Object.entries(maskRecipes).map(([name, recipe]) => [name, { ...mask.defaults, ...recipe }]))
