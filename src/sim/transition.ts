import type { Transition } from './slides'

function field(
  label: string,
  initial: number,
  min: number,
  max: number,
  unit: string,
  hint: string,
  step = 1,
) {
  return { label, initial, min, max, unit, hint, step }
}

export const transitionFields = {
  cutZoom: field('Punch in', 0, 0, 75, '%', 'Start closer to the incoming scene and pull back.'),
  cutFlash: field('Flash', 0, 0, 100, '%', 'Wash the first incoming frame in white.'),
  cutRelease: field('Release', 0.3, 0.05, 2, ' s', 'How long the punch and flash take to settle.', 0.05),
  fadeCurve: field('Fade curve', 1, 0.25, 4, '×', 'Higher values keep the frame darker for longer.', 0.05),
  fadeBlur: field('Defocus', 0, 0, 36, ' px', 'Soften the picture as it fades to black.'),
  fadeColor: field('Saturation', 100, 0, 300, '%', 'Drain or intensify the colour near blackout.'),
  irisX: field('Centre X', 50, 0, 100, '%', 'Move the closing point across the frame.'),
  irisY: field('Centre Y', 50, 0, 100, '%', 'Move the closing point down the frame.'),
  irisEdge: field('Edge width', 0, 0, 100, '%', 'Feather the aperture boundary.'),
  wipeAngle: field('Direction', 0, -180, 180, '°', 'Rotate the shutter. At zero it travels to the right.'),
  wipeEdge: field('Edge width', 0, 0, 100, '%', 'Soften the shutter boundary.'),
  wipeSlats: field('Shutters', 1, 1, 24, '', 'Divide the frame into parallel shutters.'),
  bitRows: field('Strips', 64, 2, 256, '', 'Number of independently displaced horizontal strips.'),
  bitSteps: field('Reshuffles', 18, 1, 60, '', 'How often strip offsets change during the transition.'),
  bitShift: field('Displacement', 100, 0, 200, '%', 'Set the maximum horizontal tear.'),
  bitLoss: field(
    'Bit loss',
    6,
    0,
    8,
    ' bits',
    'Discard the least significant bits of each colour channel.',
  ),
  ringCount: field('Ring density', 12, 1, 60, '', 'Number of waves per frame height.'),
  ringCycles: field('Travel', 2, -12, 12, ' cycles', 'Negative values send the waves inward.', 0.1),
  ringBend: field('Refraction', 9, 0, 45, '%', 'Bend the scene through the moving rings.'),
  ringColor: field('Colour split', 95, 0, 100, '%', 'Set the contrast of the three colour carriers.'),
  feather: field('Feather', 55, 0, 100, '%', 'Set how much of both scenes remains visible together.'),
  warp: field('Warp', 36, 0, 100, '%', 'Distort the blend with a moving field of ripples.'),
  swirl: field('Swirl', 0, -100, 100, '%', 'Rotate the centre through the transition in either direction.'),
  waveScale: field('Ripple scale', 1, 0.2, 4, '×', 'Enlarge the waves at the moving seam.', 0.05),
  waveRate: field('Ripple speed', 1, -4, 4, '×', 'Reverse or accelerate the ripple field.', 0.05),
  bias: field('Blend bias', 0, -90, 90, '%', 'Positive values favour the arriving scene sooner.'),
  stagger: field(
    'Lens delay',
    36,
    0,
    80,
    '%',
    'Delay the lens behind the water, with light halfway between.',
  ),
}
export type TransitionKey = keyof typeof transitionFields
export type TransitionShape = Record<TransitionKey, number>
const morph = ['feather', 'warp', 'swirl', 'waveScale', 'waveRate', 'bias'] as const
export const modeFields: Record<Transition, readonly TransitionKey[]> = {
  Cut: ['cutZoom', 'cutFlash', 'cutRelease'],
  Fade: ['fadeCurve', 'fadeBlur', 'fadeColor'],
  Iris: ['irisX', 'irisY', 'irisEdge'],
  Wipe: ['wipeAngle', 'wipeEdge', 'wipeSlats'],
  Bitshift: ['bitRows', 'bitSteps', 'bitShift', 'bitLoss'],
  'Ring mod': ['ringCount', 'ringCycles', 'ringBend', 'ringColor'],
  'Soft morph': morph,
  'Cascade morph': [...morph, 'stagger'],
}
const keys = Object.keys(transitionFields) as TransitionKey[]
export const transitionDefaults = Object.fromEntries(
  keys.map((k) => [k, transitionFields[k].initial]),
) as TransitionShape

export function readShape(source: Partial<TransitionShape>): Partial<TransitionShape> {
  const patch: Partial<TransitionShape> = {}
  for (const k of keys) {
    const value = source[k]
    if (value === undefined) continue
    const { min, max, label, step } = transitionFields[k]
    if (
      !Number.isFinite(value) ||
      value < min ||
      value > max ||
      (step === 1 &&
        ['wipeSlats', 'bitRows', 'bitSteps', 'bitLoss'].includes(k) &&
        !Number.isInteger(value))
    )
      throw Error(`Check ${label} in the transition settings.`)
    patch[k] = value
  }
  return patch
}

export function transitionDuration(
  o: Partial<TransitionShape> & { mode: Transition; out: number; in: number },
) {
  if (o.mode !== 'Cut') return o.out + o.in
  return o.cutZoom || o.cutFlash ? (o.cutRelease ?? transitionDefaults.cutRelease) : 0
}

export function transitionUniforms(s?: TransitionShape, mode?: Transition) {
  if (!s) return [0, 0, 0, 0]
  if (mode === 'Bitshift') return [s.bitRows, s.bitSteps, s.bitShift / 100, s.bitLoss]
  if (mode === 'Ring mod') return [s.ringCount, s.ringCycles, s.ringBend / 100, s.ringColor / 100]
  if (mode === 'Cut') return [s.cutZoom / 100, s.cutFlash / 100, 0, 0]
  return [s.waveScale, s.waveRate, s.bias / 100, 0]
}
