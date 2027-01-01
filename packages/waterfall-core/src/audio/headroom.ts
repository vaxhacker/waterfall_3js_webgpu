/** Output guard for an overloaded effects path. Unity slope through full
 * scale, then a continuous approach to 1.25. This bounds excursions before
 * another insert sees them. The mixer's final peak guard still applies. */
export function softRail(x: number) {
  const excess = Math.abs(x) - 1
  return excess > 0 ? Math.sign(x) * (1 + excess / (1 + 4 * excess)) : x
}
