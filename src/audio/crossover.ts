/** Complementary split for parallel processing. Keep the residual clean.
 * TPT one-pole sections have bounded integrator states when swept. */
export function crossover() {
  let a = 0, b = 0
  return (x: number, g: number) => {
    const u = g * (x - a), y = u + a
    a = y + u
    const v = g * (y - b), z = v + b
    b = z + v
    return z
  }
}
