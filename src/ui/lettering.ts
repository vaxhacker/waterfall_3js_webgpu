export const size = 40
/** How much taller a letter gets at the high point. */
export const rise = 0.95
/** The height of a letter at either end. */
export const flat = 0.86

/** Where each letter of a line goes when its top edge bows upward. Letters
 * stretch toward the middle and lean along the curve, and the baseline stays
 * straight. `bend` is 0 for flat lettering and 1 for the full bow. `peak` is
 * where it is highest, from -1 at the left end to 1 at the right. */
export function warp(widths: readonly number[], bend: number, peak = 0) {
  const total = widths.reduce((sum, width) => sum + width, 0) || 1
  let x = 0
  return widths.map((width) => {
    const middle = (x + width / 2) / total * 2 - 1
    const side = middle < peak ? peak + 1 : 1 - peak
    const from = (middle - peak) / side
    const height = flat + bend * rise * (1 - from * from)
    // The slope of the curve halfway up the letter.
    const lean = bend * rise * from / side * 2 * size / total * 0.72
    const letter = { x, height, lean }
    x += width
    return letter
  })
}
