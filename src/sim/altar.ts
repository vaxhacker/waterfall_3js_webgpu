import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const altarForms = ['Stepped', 'Sun gate', 'Twin spires', 'Moon arch',
  'Black star', 'Sacred grove', 'Moon chalice', 'Sopera', 'Chac Mool', 'Monolith'] as const
export const altarStones = ['Basalt', 'Alabaster', 'Malachite', 'Bronze', 'Obsidian'] as const
export const altarMarks = ['Upright star', 'Solar wheel', 'Three moons', 'Lotus', 'Compass rose', 'Mountain', 'Tides', 'Inverted star'] as const
export const sculptures: readonly AltarForm[] = ['Sacred grove','Moon chalice','Sopera','Chac Mool']
export type AltarMark = (typeof altarMarks)[number]
export type AltarForm = (typeof altarForms)[number]
export type AltarStone = (typeof altarStones)[number]

export const altarDials = defineDials({
  altarStroke: [1, 'Line width', 0.4, 2.5, 0.01, '×', 'Widen the grooves of the seal, even with the light off.'],
  altarScale: [1, 'Sigil size', 0.42, 1, 0.01, '×', 'Resize the whole seal around the centre of the front face.'],
  altarHue: [0, 'Glow hue', -180, 180, 1, '°', 'Shift the colour of the sigil, the lit edges and their reflected light.'],
  altarPulse: [12, 'Pulse depth', 0, 50, 1, '%', 'Let the light fade and return as the scene plays. Set zero for steady light.'],
  altarTrim: [1, 'Edge light', 0, 3, 0.01, '×', 'Balance the two glowing bands against the mark on the front.'],
  altarGilt: [0, 'Gold leaf', 0, 100, 1, '%', 'Gild the bevels, borders and crown while keeping the centre in stone.'],
})

export const altarDefaults = {
  altarForm: altarForms[0],
  altarStone: altarStones[0],
  altarMark: altarMarks[0],
  ...altarDials.defaults,
}

// The old activation and glow still live in nocturne.zw. Form changes
// the solid mesh. The remaining settings only change surface shading.
export const altarKeys = ['altar', 'altarForm', 'altarStone', 'altarMark', 'sigil',
  'altarGilt', 'altarScale', 'altarStroke', 'altarHue', 'altarTrim', 'altarPulse'] as const
export type AltarSettings = Pick<Settings, (typeof altarKeys)[number]>
const inactive = [0, 1, 1, 0.12, 0, 1, 0, 0] as const
export function altarUniforms(s: AltarSettings) {
  if (!s.altar) return inactive
  return [
    altarMarks.indexOf(s.altarMark), s.altarStroke, s.altarScale, s.altarPulse / 100,
    s.altarHue / 360, s.altarTrim, s.altarGilt / 100, altarStones.indexOf(s.altarStone),
  ]
}

// The engraving remains editable in unlit stone. Only the light controls
// need glow, and an assigned source can move through zero during a live edit.
export function darkInscription(s: Settings, key: keyof Settings) {
  return !s.sigil && !s.routes.sigil && (key === 'altarHue' || key === 'altarTrim' || key === 'altarPulse')
}
