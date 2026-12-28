/** Complementary split for parallel processing. Keep the residual clean.
 * TPT one-pole sections have bounded integrator states when swept. */
export function crossover(high = false) {
  let a = 0, b = 0
  return (x: number, g: number) => {
    const u = g * (x - a), y = u + a
    a = y + u
    const mid = high ? x - y : y
    const v = g * (mid - b), z = v + b
    b = z + v
    return high ? mid - z : z
  }
}
