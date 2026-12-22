// Width of the columns a cooling lava flow cracks into. Goehring, Mahadevan
// and Morris (2009) found the product of crack speed and column width to be
// a fixed multiple of the rock's heat diffusivity: Pe = v·L/κ = 0.3 ± 0.2.

/** Heat diffusivity of basalt, m²/s. */
export const diffusivity = 6.5e-7
export const peclet = { low: 0.1, mean: 0.3, high: 0.5 } as const
const year = 365.25 * 86400

/** Mean width in metres for cracks that advance at a speed in metres a year. */
export const columnWidth = (speed: number, pe: number = peclet.mean) => (pe * diffusivity * year) / speed
/** Speed that would leave columns of a width. */
export const crackSpeed = (width: number, pe: number = peclet.mean) => (pe * diffusivity * year) / width
/** Years for the cracks to pass through a thickness of lava. */
export const yearsThrough = (thickness: number, speed: number) => thickness / speed
