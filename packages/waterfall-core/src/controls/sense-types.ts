export type RGB = readonly [number, number, number]
export interface Contact { x: number; y: number; id: number }
/** Angular rates in degrees/s, bank in degrees. Positive up, right and clockwise.
 * Touch coordinates and trigger travel are normalized to 0..1. */
export interface SenseInput {
  pitch: number
  yaw: number
  roll: number
  bank: number
  touch?: Contact
  second?: Contact
  left: number
  right: number
}
export interface SenseOutput {
  left: number
  right: number
  leftStop?: number
  rightStop?: number
  light?: RGB
  strong?: number
  weak?: number
  haptic?: number
  cue?: number
  impact?: number
  beat?: number
}
export interface SenseOptions {
  motion: boolean
  /** Existing motion layouts keep their mixer pan assignment. */
  noteMotion?: 'Bend' | 'Tone' | 'Pan'
  sensitivity: number
  bank: boolean
  touch: 'Camera' | 'Water' | 'Effects' | 'Off'
  triggers: 'Default' | 'Pour' | 'Photo' | 'Tools' | 'Speed'
  resistance: number
  vibration: number
  lights: boolean
  beat: boolean
  gyroEffect: 'Off' | 'Filter' | 'Distortion' | 'Reverb'
}

export const senseDefaults: Readonly<SenseOptions> = {
  motion: false, sensitivity: 100, bank: false, touch: 'Camera', triggers: 'Default',
  resistance: 4, vibration: 35, lights: true, beat: false, gyroEffect: 'Off',
}

// Device preferences are local. Neither HID permissions nor device identifiers
// are in the layout, the scene or its shared link.
export function sensePreferences(value?: Partial<SenseOptions> | null): SenseOptions {
  const next = { ...senseDefaults }
  if (!value) return next
  for (const key of ['motion', 'bank', 'lights', 'beat'] as const)
    if (typeof value[key] === 'boolean') next[key] = value[key]
  if (value.touch && ['Camera', 'Water', 'Effects', 'Off'].includes(value.touch)) next.touch = value.touch
  if (value.triggers && ['Default', 'Pour', 'Photo', 'Tools', 'Speed'].includes(value.triggers)) next.triggers = value.triggers
  if (value.noteMotion === 'Bend' || value.noteMotion === 'Tone' || value.noteMotion === 'Pan')
    next.noteMotion = value.noteMotion
  if (value.gyroEffect && ['Off', 'Filter', 'Distortion', 'Reverb'].includes(value.gyroEffect)) next.gyroEffect = value.gyroEffect
  if (value.resistance !== undefined && [0, 2, 4, 6].includes(value.resistance)) next.resistance = value.resistance
  for (const key of ['sensitivity', 'vibration'] as const) {
    const n = value[key]
    if (n !== undefined && Number.isFinite(n) && (key === 'sensitivity' ? n >= 10 && n <= 200 : n >= 0 && n <= 100))
      next[key] = Math.round(n)
  }
  return next
}
