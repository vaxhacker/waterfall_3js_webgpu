// A ray through one round drop, and the bow many drops make. Degrees.

const rad = Math.PI / 180
/** Refractive index of fresh water at 20 °C against air, by wavelength in
 * nanometers. It follows the standard fit of Schiebener and others (1990). */
export const spectrum = [
  { name: 'red', nm: 656, index: 1.3312, color: '#ff4a32' },
  { name: 'orange', nm: 610, index: 1.3324, color: '#ff9a28' },
  { name: 'yellow', nm: 589, index: 1.3330, color: '#ffe53d' },
  { name: 'green', nm: 530, index: 1.3351, color: '#4fdd5c' },
  { name: 'blue', nm: 477, index: 1.3376, color: '#4796ff' },
  { name: 'violet', nm: 408, index: 1.3424, color: '#a45cff' },
] as const

/** Angle between the ray that comes back and the line to the drop's shadow
 * side, for a ray that meets the drop at an offset of 0–1 of its radius.
 * One bounce inside gives the main bow and two give the outer one. */
export function returnAngle(offset: number, index: number, bounces: 1 | 2) {
  const i = Math.asin(offset) / rad
  const r = Math.asin(offset / index) / rad
  return bounces === 1 ? 4 * r - 2 * i : 180 + 2 * i - 6 * r
}
/** Offset where neighboring rays leave side by side. Light piles up there
 * and draws the bow: cos i = √((n² − 1)/(k² + 2k)) for k bounces. */
export function bowOffset(index: number, bounces: 1 | 2) {
  const cos = Math.sqrt((index ** 2 - 1) / (bounces * (bounces + 2)))
  return Math.sqrt(1 - cos ** 2)
}
/** Radius of the bow around the point opposite the sun. */
export const bowRadius = (index: number, bounces: 1 | 2) => returnAngle(bowOffset(index, bounces), index, bounces)
/** How high the top of the main bow stands. Below zero it can only be seen
 * by looking down, as from the rim of a gorge. */
export const bowTop = (sun: number, index: number = spectrum[0].index) => bowRadius(index, 1) - sun
