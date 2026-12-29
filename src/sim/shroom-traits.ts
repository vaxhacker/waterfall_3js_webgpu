import type { Settings } from '@waterfallsim/studio/scene/settings'

// No deformation, tint or extra movement in a scene made before these controls.
export const shroomDefaults = {
  capHeight: 1, capCurl: 0, capTilt: 0, capLobes: 0,
  stemWidth: 1, stemBend: 0, stemTwist: 0, stemFoot: 0,
  capHue: 0, capSaturation: 1, capHueSpread: 0, stemDye: 0,
  capRings: 0, capStripes: 0, capRepeats: 8, capAccent: 180,
  shroomSway: 0, shroomBreath: 0, shroomTempo: 1, shroomSync: 0,
  capSpiral: 0, capDrift: 0, capCycle: 0, glowTravel: 0,
} as const
export type ShroomTrait = keyof typeof shroomDefaults
export const shroomTraits = Object.keys(shroomDefaults) as ShroomTrait[]

export const shroomControls = {
  capHeight: ['Crown height', .25, 1.8, .01, '×'],
  capCurl: ['Rim curl', -100, 100, 1, '%'],
  capTilt: ['Cap tilt', -35, 35, 1, '°'],
  capLobes: ['Cap lobes', 0, 100, 1, '%'],
  stemWidth: ['Stem width', .35, 2.4, .01, '×'],
  stemBend: ['Stem bend', -100, 100, 1, '%'],
  stemTwist: ['Stem twist', -100, 100, 1, '%'],
  stemFoot: ['Flared foot', 0, 100, 1, '%'],
  capHue: ['Cap hue shift', -180, 180, 1, '°'],
  capSaturation: ['Cap saturation', 0, 2, .01, '×'],
  capHueSpread: ['Hue spread', 0, 180, 1, '°'],
  stemDye: ['Stem dye', 0, 100, 1, '%'],
  capRings: ['Cap rings', 0, 100, 1, '%'],
  capStripes: ['Cap stripes', 0, 100, 1, '%'],
  capRepeats: ['Pattern repeats', 2, 24, 1, ''],
  capAccent: ['Pattern hue', 0, 360, 1, '°'],
  shroomSway: ['Mushroom sway', 0, 100, 1, '%'],
  shroomBreath: ['Breathing caps', 0, 100, 1, '%'],
  shroomTempo: ['Dance tempo', .1, 3, .01, '×'],
  shroomSync: ['Move together', 0, 100, 1, '%'],
  capSpiral: ['Stripe twist', -180, 180, 1, '°'],
  capDrift: ['Pattern drift', -6, 6, .1, 'rpm'],
  capCycle: ['Color cycle', -4, 4, .1, 'rpm'],
  glowTravel: ['Glow wave', -100, 100, 1, '%'],
} as const

export const shroomAdvice = {
  capHeight: 'Flatten the crown or draw it up to a peak. The stem stays the same length.',
  capCurl: 'Roll the rim down into a bell or turn it up like a cup.',
  capTilt: 'Tip the cap to the left or right while it stays attached to the stem.',
  capLobes: 'Pull three soft lobes out of each round cap.',
  stemWidth: 'Thicken the stem without changing the cap.',
  stemBend: 'Bow the stems to either side. The feet stay in place.',
  stemTwist: 'Wind the stems into little corkscrews. Cross zero to reverse the twist.',
  stemFoot: 'Widen just the base of each stem into a bulb.',
  capHue: 'Turn the cap colors around the color wheel. Zero keeps the colors of the chosen kind.',
  capSaturation: 'Fade the caps to gray or intensify their color.',
  capHueSpread: 'Give neighboring mushrooms different colors. Raise this for a rainbow grove.',
  stemDye: 'Let the color of each cap soak into its stem.',
  capRings: 'Paint bands from the rim to the crown. Combine with stripes for a woven pattern.',
  capStripes: 'Run spokes of color down from the crown. Try Stripe twist to curl them into a spiral.',
  capRepeats: 'Set the number of stripes around a cap and the spacing of its rings.',
  capAccent: 'Pick the second color for rings and stripes.',
  shroomSway: 'Rock the stems gently from side to side. Their feet stay planted.',
  shroomBreath: 'Let the caps slowly open and close.',
  shroomTempo: 'Set the pace of the sway and breathing.',
  shroomSync: 'Bring the sway and breathing of the whole patch into step.',
  capSpiral: 'Twist stripes to the left or right as they climb each cap.',
  capDrift: 'Spin the stripes and send ripples through the rings. Cross zero to reverse the motion.',
  capCycle: 'Slowly cycle the cap colors. Zero holds the current palette still.',
  glowTravel: 'Send a wave of light up the cap or back toward the rim. Raise Glow to see it.',
} satisfies Record<ShroomTrait, string>

const radians = Math.PI / 180
export const shroomRpm = 2 * Math.PI / 60

/** Six vectors at the end of Globals, in the same order as the controls. */
export function shroomUniforms(s: Settings) {
  return [
    s.capHeight, s.capCurl / 100, s.capTilt * radians, s.capLobes / 100,
    s.stemWidth, s.stemBend / 100, s.stemTwist / 100, s.stemFoot / 100,
    s.capHue * radians, s.capSaturation, s.capHueSpread * radians, s.stemDye / 100,
    s.capRings / 100, s.capStripes / 100, s.capRepeats, s.capAccent * radians,
    s.shroomSway / 100, s.shroomBreath / 100, s.shroomTempo, s.shroomSync / 100,
    s.capSpiral * radians, s.capDrift * shroomRpm, s.capCycle * shroomRpm, s.glowTravel / 100,
  ]
}
