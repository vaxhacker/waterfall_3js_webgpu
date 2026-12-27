/** A point of light 1.65 m above a flat pool and 8 m across it.
 * Unfold the reflected path into a straight line from the virtual eye. */
export const grainHeight = 1.65
export const across = 8

/** Fraction of unpolarized light reflected at an air to water interface.
 * The incidence angle is measured from the surface normal, in radians. */
export function fresnel(angle: number) {
  const index = 1.333
  const c = Math.cos(angle)
  const t = Math.sqrt(1 - (Math.sin(angle) / index) ** 2)
  const s = (c - index * t) / (c + index * t)
  const p = (index * c - t) / (index * c + t)
  return (s * s + p * p) / 2
}

export function mirrorPath(height: number) {
  const angle = Math.atan2(across, height + grainHeight)
  return {
    hit: across * height / (height + grainHeight),
    degrees: angle * 180 / Math.PI,
    fraction: fresnel(angle),
    direct: Math.hypot(across, height - grainHeight),
    reflected: Math.hypot(across, height + grainHeight),
  }
}

/** Homogeneous single scattering with a constant incident beam.
 * The viewing angle in degrees is zero looking toward the sun. The
 * Henyey–Greenstein phase is relative to isotropic, so 4π cancels. */
export function haze(distance: number, extinction: number, g: number, angle: number) {
  const through = Math.exp(-extinction * distance)
  const phase = (1 - g * g) / (1 + g * g - 2 * g * Math.cos(angle * Math.PI / 180)) ** 1.5
  return { through, phase, light: 0.9 * phase * (1 - through) }
}
