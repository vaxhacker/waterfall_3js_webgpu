import type { PerspectiveCamera } from 'three'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// These are artistic interpretations. Bend is the inverse radial coefficient
// at the farthest corner. Falloff is in stops at the reference aperture.
export const zoomProfile = '80–200 mm Tele zoom'
export const objectives = {
  '17 mm Ultra wide': { mm: 17, stop: 4, blades: 6, bend: .086, falloff: 1.36 },
  '24 mm Wide': { mm: 24, stop: 2.8, blades: 6, bend: .032, falloff: .98 },
  '50 mm Standard': { mm: 50, stop: 1.4, blades: 8, bend: .012, falloff: .75 },
  '85 mm Portrait': { mm: 85, stop: 1.8, blades: 8, bend: -.022, falloff: .92 },
  '100 mm Macro': { mm: 100, stop: 4, blades: 6, bend: -.008, falloff: .46 },
  [zoomProfile]: { mm: 135, stop: 4, blades: 8, bend: 0, falloff: .82 },
}
export const lensProfiles = ['Original', ...Object.keys(objectives) as (keyof typeof objectives)[]] as const
export const opticalFilters = ['None', 'Graduated ND', 'Circular polarizer', 'Warm 81A', 'Amber 85B', 'Blue 80A'] as const

export const glassDials = defineDials({
  lensCharacter: [100, 'Lens character', 0, 200, 1, '%',
    'Scale the profile’s curvature and corner shading. Zero keeps its focal length with straight edges and even light.'],
  lensZoom: [objectives[zoomProfile].mm, 'Tele zoom', 80, 200, .1, 'mm',
    'Zoom from wide to tight on the 80–200 mm lens. Barrel distortion passes through neutral near 112 mm, then turns to pincushion.'],
  filterStrength: [100, 'Optical filter strength', 0, 100, 1, '%',
    'Blend the filter into the incoming light. At zero it passes the whole image unchanged.'],
  filterAngle: [0, 'Filter rotation', -180, 180, 1, '°',
    'Turn the graduated plate or polarizer clockwise. Zero darkens the top or cuts horizontal reflections. Polarization repeats every 180°.'],
  gradStops: [2, 'Graduated ND density', 0, 6, .1, 'EV',
    'Each stop halves the light on the dark side of the plate. The manual ND filter still covers the entire frame.'],
  gradPosition: [0, 'Graduated ND position', -100, 100, 1, '%',
    'Slide the gradient across the frame. Positive values bring more of the dark side into the picture.'],
  gradSoftness: [38, 'Graduated ND softness', 1, 100, 1, '%',
    'Widen the transition between dark and clear glass. A narrow edge suits a flat horizon.'],
})
export const glassDefaults = {
  ...glassDials.defaults,
  lensProfile: lensProfiles[0],
  opticalFilter: opticalFilters[0],
  opticsBypass: false,
  profileBypass: false,
  filterBypass: false,
}
export const glassKeys = Object.keys(glassDefaults) as (keyof typeof glassDefaults)[]
export const glassAdvice = {
  ...glassDials.advice,
  lensProfile: 'Fit a lens to change framing and corner shading. Original restores the underlying camera. Aperture, focus and macro stay as set.',
  opticalFilter: 'Fit one filter in front of any lens. None removes it. The polarizer cuts reflected light in the pool and costs 1.5 stops at full strength.',
  opticsBypass: 'Switch the lens profile and optical filter together. Keep both choices, the underlying camera and manual ND.',
  profileBypass: 'Compare the selected profile with your original focal length and view angle. Keep the optical filter.',
  filterBypass: 'Compare the picture with and without this filter. Keep its settings, the lens and the manual ND filter.',
}

type Profile = Partial<Pick<Settings, 'lensProfile' | 'profileBypass' | 'opticsBypass' | 'lensZoom'>>
type Lens = Pick<Settings, 'sensor' | 'lensMm' | 'fov'> & Profile
export function activeProfile(s: Profile) {
  return s.opticsBypass || s.profileBypass || !s.lensProfile ? 'Original' : s.lensProfile
}
export function activeFilter(s: Settings) {
  return s.opticsBypass || s.filterBypass || !s.filterStrength ? 'None' : s.opticalFilter
}
export function baseFocalLength(s: Lens) {
  return s.lensMm > 0 ? s.lensMm : s.sensor / (2 * Math.tan((s.fov * Math.PI) / 360))
}
export function focalLength(s: Lens) {
  const id = activeProfile(s)
  if (id === 'Original') return baseFocalLength(s)
  return id === zoomProfile ? s.lensZoom ?? objectives[id].mm : objectives[id].mm
}

export function lensCharacter(s: Settings) {
  const id = activeProfile(s)
  if (id === 'Original' || !s.lensCharacter) return { bend: 0, falloff: 0 }
  const lens = objectives[id]
  const strength = s.lensCharacter / 100
  // The tele zoom crosses zero distortion at 112 mm. The two spans are 32 mm to
  // the wide end and 88 mm to the long end. At full strength those endpoints give
  // +.032 and −.028 respectively.
  const zoom = 112 - s.lensZoom
  const bend = id === zoomProfile ? zoom * (zoom > 0 ? .032 / 32 : .028 / 88) : lens.bend
  const pupil = Math.min(1, lens.stop / s.fStop)
  return { bend: bend * strength, falloff: lens.falloff * strength * (.24 + .76 * pupil * pupil) }
}

/** Build the inverse map in full-film UV, before Photo's lattice shift.
 * With the principal point in-frame and the fit divisor >= 1 + bend,
 * each sample stays on the segment from the axis to the display pixel. */
export function lensFrame(camera: PerspectiveCamera, bend: number, scale = 1, x = 0, y = 0) {
  const m = camera.projectionMatrix.elements
  const cx = Math.min(1, Math.max(0, (1 - m[8] * scale + x) / 2))
  const cy = Math.min(1, Math.max(0, (1 + m[9] * scale - y) / 2))
  const aspect2 = camera.aspect ** 2
  // Measure both axes in units of film height. The farther edge of each axis picks
  // the farthest corner even after a lens shift. Dividing by its squared distance
  // makes the radius term exactly 1 there.
  const r2 = aspect2 * Math.max(cx, 1 - cx) ** 2 + Math.max(cy, 1 - cy) ** 2
  return { cx, cy, rx: aspect2 / r2, ry: 1 / r2, bend, fit: 1 / (1 + Math.max(0, bend)) }
}
type Point = { x: number; y: number }
export function lensSource(p: Point, frame: ReturnType<typeof lensFrame>): Point {
  const { cx, cy, rx, ry, bend, fit } = frame
  if (!bend) return p
  const dx = p.x - cx, dy = p.y - cy
  const scale = (1 + bend * (rx * dx * dx + ry * dy * dy)) * fit
  return { x: cx + dx * scale, y: cy + dy * scale }
}

/** The existing time lens magnifies the finished image. Traverse that
 * first, then map each scene sample to the perspective camera. */
export function magnifierSource(p: Point, aspect: number, s: Settings): Point {
  if (!s.bubbleRadius || s.bubbleScale === 1) return p
  const cx = s.bubbleX * .01, cy = s.bubbleY * .01
  const dx = p.x - cx, dy = p.y - cy
  const distance = Math.hypot(dx * aspect, dy) / Math.max(.00001, s.bubbleRadius * .01)
  const t = Math.min(1, Math.max(0, (1 - distance) / (s.bubbleEdge * .01)))
  // Inside the flat part of a 2× lens the source radius is half the display
  // radius. Halfway through the soft rim the cubic weighs both maps equally, so
  // the source radius reaches ¾ of the display radius.
  const scale = 1 + (1 / s.bubbleScale - 1) * t * t * (3 - 2 * t)
  return { x: cx + dx * scale, y: cy + dy * scale }
}

// Approximate RGB transmission in linear light. Leave the print stock,
// white balance, ISO, display transfer and full-field ND independent.
const transmission = {
  'Warm 81A': [1, .88, .68],
  'Amber 85B': [1, .63, .26],
  'Blue 80A': [.33, .64, 1],
} as const

export function glassUniforms(s: Settings, camera: PerspectiveCamera, inspecting: boolean) {
  const { bend, falloff } = lensCharacter(s)
  const { cx, cy, rx, ry, fit } = lensFrame(camera, bend)
  const id = inspecting ? 'None' : activeFilter(s)
  const strength = s.filterStrength * .01
  const grad = id === 'Graduated ND'
  const polar = id === 'Circular polarizer'
  const axis = [0, 0, 0, 0]
  if (grad || polar) {
    const angle = s.filterAngle * Math.PI / 180
    const sin = Math.sin(angle), cos = Math.cos(angle)
    if (grad) {
      const dx = sin * camera.aspect, dy = -cos
      const span = Math.abs(dx) + Math.abs(dy)
      // Dot with centred film coordinates, then smoothstep from 0 to 1.
      const width = span * s.gradSoftness * .01
      axis[0] = dx / width
      axis[1] = dy / width
      axis[2] = .5 + s.gradPosition * .005 * span / width
    } else {
      // World-space analyzer axis follows the camera, including roll.
      const m = camera.matrixWorld.elements
      for (let i = 0; i < 3; i++) axis[i] = sin * m[i]! + cos * m[i + 4]!
    }
  }
  const rgb = !grad && !polar && id !== 'None'
    ? transmission[id].map(c => 1 + strength * (c - 1)) : [1, 1, 1]
  return [cx, cy, rx, ry, bend, fit, falloff, grad ? s.gradStops * strength : 0,
    ...rgb, polar ? strength : 0, ...axis]
}
