// Water in free fall, with and without air. Meters, seconds and meters a
// second, except that drop sizes are millimeters as rain gauges give them.

export const gravity = 9.81
const waterDensity = 1000
const airDensity = 1.2
/** Largest drop that lasts in still air. Bigger ones flatten and burst. */
export const largestDrop = 6

/** Speed after falling a height with nothing in the way: v = √(2gH). */
export const freeSpeed = (height: number) => Math.sqrt(2 * gravity * height)
export const freeTime = (height: number) => Math.sqrt((2 * height) / gravity)

/** Speed at which air resistance balances weight. For drops this is the
 * Atlas (1973) fit to the measurements of Gunn and Kinzer (1949). Above the
 * largest stable drop it follows a loose clump with a fixed drag
 * coefficient, set so the two agree where they meet. */
export function terminalSpeed(size: number): number {
  if (size <= largestDrop) return Math.max(0.05, 9.65 - 10.3 * Math.exp(-0.6 * size))
  return terminalSpeed(largestDrop) * Math.sqrt(size / largestDrop)
}
/** The drag coefficient that match implies, for the notes. */
export const clumpDrag = (4 * waterDensity * gravity * (largestDrop / 1000)) / (3 * airDensity * terminalSpeed(largestDrop) ** 2)

/** Speed after a height, against drag that grows with the square of speed. */
export function fallSpeed(height: number, size: number) {
  const limit = terminalSpeed(size)
  return limit * Math.sqrt(1 - Math.exp((-2 * gravity * height) / limit ** 2))
}
/** Time to fall a height against that drag. */
export function fallTime(height: number, size: number) {
  const limit = terminalSpeed(size)
  const x = (gravity * height) / limit ** 2
  // arcosh of e to the x, written so it does not overflow on a long fall.
  return (limit / gravity) * (x + Math.log1p(Math.sqrt(1 - Math.exp(-2 * x))))
}
/** Height fallen after a time, against drag. */
export function fallenAfter(seconds: number, size: number) {
  const limit = terminalSpeed(size)
  const x = (gravity * seconds) / limit
  // ln cosh x, kept from overflowing in the same way.
  return (limit ** 2 / gravity) * (x + Math.log1p(Math.exp(-2 * x)) - Math.LN2)
}
/** Warming if every joule of the fall ended as heat in the water, K. */
export const warming = (height: number) => (gravity * height) / 4186
