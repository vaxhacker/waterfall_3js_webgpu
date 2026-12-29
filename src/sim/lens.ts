import { closeFocus, extensionLoss, reproduction } from '@waterfallsim/studio/scene/close-focus'
import { keysOf, motion, shake } from '@waterfallsim/studio/scene/picture-devices'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { activeFilter, activeProfile, focalLength, glassAdvice, glassDefaults, glassDials, glassKeys } from '@waterfallsim/studio/scene/lens-profiles'
export * from '@waterfallsim/studio/scene/lens-profiles'

export const lensDefaults = {
  ...closeFocus.defaults,
  ...glassDefaults,
  lensMm: 0,
  followFocus: false,
  exposureLink: 0,
  exposureTime: 125,
  neutralDensity: 0,
}
export const lensControls = {
  ...closeFocus.controls,
  ...glassDials.controls,
  lensMm: ['Focal length', 0, 400, 0.1, 'mm'],
  exposureLink: ['Link aperture & shutter', 0, 100, 1, '%'],
  exposureTime: ['Shutter speed · 1 /', 1, 8000, 1, 's'],
  neutralDensity: ['ND filter', 0, 12, 0.1, 'EV'],
} as const
export const lensAdvice = {
  ...closeFocus.advice,
  ...glassAdvice,
  followFocus:
    'Keep the camera target sharp through zooms and dolly moves. Passing spray cannot steal focus. Manual restores the saved distance and sweep.',
  lensMm:
    'Pick a physical focal length or set zero to return to the field of view dial. Longer lenses magnify the center of the shot.',
  exposureLink:
    'Connect the iris and shutter to brightness. At 100%, each full stop halves or doubles the light. Reference is f/2.8 at 1/125 s.',
  exposureTime:
    'Exposure time as the denominator of a second. Use the shutter link to change brightness. For trails, use Shutter half-life.',
  neutralDensity:
    'Darken the image with a neutral density filter. Each stop halves the light without changing the depth of field.',
}
export const lensKeys = [
  'fStop', 'lensMm', 'focus', 'followFocus', 'fov', 'sensor', 'aperture', 'bokeh',
  'blades', 'roundIris', 'irisAngle', 'stretchLens', 'tiltFocus', 'focusPull', 'pullRate',
  'exposureTime', 'exposureLink', 'neutralDensity', 'macroRatio', 'macroRail', 'macroFocus',
  'macroStack', 'macroSweep', 'macroVignette', 'macroComp', ...glassKeys, ...keysOf(motion),
] as const satisfies readonly (keyof Settings)[]

const shakeKeys = keysOf(shake)
const framing = ['frameRadius','frameX','frameY','frameZ','frameYaw','framePitch'] as const

/** Restore one deck's optics without replacing the scene, simulation, mix or
 * unrelated mappings. A lingering lens LFO can otherwise re-zoom on the next tick. */
export function resetCameraSettings(s: Settings, authored: Settings): Settings {
  const result: Settings = { ...s, routes:{...s.routes},routeAmounts:{...s.routeAmounts},routeRanges:{...s.routeRanges}, path:'Manual', roll:0, inverted:false, diveEnabled:false }
  function copy<K extends keyof Settings>(key: K) { result[key] = authored[key] }
  for(const key of [...lensKeys, ...shakeKeys, ...framing]) copy(key)
  const targets: Parameter[] = [...lensKeys.filter((key): key is Extract<typeof key, Parameter> => typeof s[key] === 'number'), ...shakeKeys, 'roll']
  for(const bank of ['routes', 'routeAmounts', 'routeRanges'] as const) {
    for(const key of targets){
      delete result[bank][key]
      if(key !== 'roll' && authored[bank][key] !== undefined) Object.assign(result[bank], {[key]: authored[bank][key]})
    }
  }
  return result
}

export function angleOfView(s: Parameters<typeof focalLength>[0] & Partial<Pick<Settings, 'macroRatio'>>) {
  if (!s.lensMm && !s.macroRatio && activeProfile(s) === 'Original') return s.fov
  const mm = focalLength(s)
  const mag = s.macroRatio ? reproduction({ macroRatio: s.macroRatio }, mm) : 0
  // The sensor's half-height and the extended image distance form a right
  // triangle. atan gives the half-angle in radians, so 2 × 180/π returns the full
  // vertical angle in degrees.
  return (360 / Math.PI) * Math.atan(s.sensor / (2 * mm * (1 + mag)))
}
export function lensExposure(s: Settings) {
  // exposureTime is the denominator of the shutter fraction. Going from 1/125 to
  // 1/250 costs one stop. Dividing the f-number by √2 restores it because pupil
  // area scales as diameter squared.
  const stops = Math.log2(125 / s.exposureTime) + 2 * Math.log2(2.8 / s.fStop)
  const loss = s.macroRatio ? extensionLoss(s, focalLength(s)) * (1 - s.macroComp / 100) : 0
  const polarizer = activeFilter(s) === 'Circular polarizer' ? 1.5 * s.filterStrength / 100 : 0
  return s.exposure - s.neutralDensity - loss + (stops * s.exposureLink) / 100 - polarizer
}
export const primeKit = [14, 17, 20, 24, 28, 35, 50, 55, 58, 85, 100, 135, 150, 200, 300, 400].map((lensMm) => ({
  name: `${lensMm} mm`,
  patch: { lensMm },
  description: `Set a ${lensMm} mm ${lensMm < 35 ? 'wide-angle' : lensMm < 70 ? 'standard' : 'telephoto'} lens. Keep the current sensor, focus and iris.`,
}))
export const irisKit = [0.95, 1.2, 1.4, 1.8, 2, 2.8, 4, 5.6, 8, 11, 16, 22].map((fStop) => ({
  name: `ƒ/${fStop}`,
  patch: { fStop },
  description:
    'Set the aperture to f/' +
    fStop +
    '. Use Lens blur for depth of field and Link aperture & shutter for exposure.',
}))
