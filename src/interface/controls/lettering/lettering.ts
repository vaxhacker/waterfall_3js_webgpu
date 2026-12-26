/** How far the top of a line rises in the middle, and how far the bottom
 * drops, as a share of the height at either end. */
const rise = 0.62
const drop = 0.14

/** The top and bottom of a bulging line at `u`, from 0 at its left end to 1
 * at its right. Lettering at an end runs from 0 down to 1. `peak` moves the
 * fullest point, from -1 at the left to 1 at the right, and `bend` runs from
 * 0 for a flat line to 1. */
export function bulge(u: number, bend: number, peak = 0) {
  const at = u * 2 - 1
  const from = (at - peak) / (at < peak ? 1 + peak : 1 - peak)
  // A cosine leaves both ends level, so the line has no corners.
  const swell = bend * (1 + Math.cos(Math.PI * from)) / 2
  return { top: -rise * swell, bottom: 1 + drop * swell }
}

/** Which part of a flat line to show in each of `columns`, as edges from 0 to
 * 1. Tall letters get wider too, as they would under a lens. */
export function spread(columns: number, bend: number, peak = 0) {
  const edges = [0]
  for (let i = 0; i < columns; i++) {
    const { top, bottom } = bulge((i + 0.5) / columns, bend, peak)
    edges.push((edges[i] ?? 0) + 1 / Math.sqrt(bottom - top))
  }
  const total = edges[columns] ?? 1
  return edges.map((edge) => edge / total)
}
