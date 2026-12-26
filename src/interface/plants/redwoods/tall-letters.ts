export interface TallShape {
  height: number
  /** Width of an O. */
  width?: number
  gap?: number
  /** Where the middle strokes stand, from the top. */
  waist?: number
}
export interface TallText {
  width: number
  glyphs: readonly { readonly x: number, readonly path: string }[]
}
type Glyph = readonly [width: number, path: string]

/** Letters many times as high as they are wide, each one bent from a single
 * line. The lower case and most of the alphabet are missing. */
function alphabet(h: number, w: number, waist: number): Readonly<Record<string, Glyph>> {
  const r = w / 2, middle = h * waist, half = h * .46, turn = `A${r} ${r} 0 0`, bowl = w * .45
  const ring: Glyph = [w, `M0 ${r}${turn} 1 ${w} ${r}V${h - r}${turn} 1 0 ${h - r}Z`]
  return {
    ' ': [w * .55, ''],
    D: [w, `M0 0H${r}${turn} 1 ${w} ${r}V${h - r}${turn} 1 ${r} ${h}H0Z`],
    G: [w, `M${w} ${r * 2.2}V${r}${turn} 0 0 ${r}V${h - r}${turn} 0 ${w} ${h - r}V${middle}H${r}`],
    H: [w, `M0 0V${h}M${w} 0V${h}M0 ${middle}H${w}`],
    L: [w * .8, `M0 0V${h}H${w * .8}`],
    O: ring,
    R: [w, `M0 ${h}V0H${r}${turn} 1 ${w} ${r}V${middle - r}${turn} 1 ${r} ${middle}H0M${r} ${middle}${turn} 1 ${w} ${middle + r}V${h}`],
    T: [w, `M0 0H${w}M${r} 0V${h}`],
    W: [4 * bowl, `M0 0V${h - bowl}A${bowl} ${bowl} 0 0 0 ${2 * bowl} ${h - bowl}V0M${2 * bowl} ${h - bowl}A${bowl} ${bowl} 0 0 0 ${4 * bowl} ${h - bowl}V0`],
    0: ring,
    1: [r, `M0 ${r}L${r} 0V${h}`],
    2: [w, `M0 ${r * 1.8}V${r}${turn} 1 ${w} ${r}V${h * .34}C${w} ${h * .6} 0 ${h * .62} 0 ${h}H${w}`],
    3: [w, `M0 ${r * 1.8}V${r}${turn} 1 ${w} ${r}V${half - r}${turn} 1 ${r} ${half}${turn} 1 ${w} ${half + r}V${h - r}${turn} 1 0 ${h - r}V${h - r * 1.8}`],
    4: [w, `M${w * .78} ${h}V0L0 ${h * .7}H${w}`],
    5: [w, `M${w} 0H0V${h * .44}${turn} 1 ${w} ${h * .44}V${h - r}${turn} 1 0 ${h - r}V${h - r * 1.8}`],
    6: [w, `M${w} ${r * 1.8}V${r}${turn} 0 0 ${r}V${h - r}${turn} 0 ${w} ${h - r}V${h * .42 + r}${turn} 0 0 ${h * .42 + r}`],
    7: [w, `M0 0H${w}C${w} ${h * .4} ${w * .3} ${h * .6} ${w * .3} ${h}`],
    8: [w, `M${r} ${half}${turn} 1 0 ${half - r}V${r}${turn} 1 ${w} ${r}V${half - r}${turn} 1 ${r} ${half}${turn} 0 0 ${half + r}V${h - r}${turn} 0 ${w} ${h - r}V${half + r}${turn} 0 ${r} ${half}`],
    9: [w, `M0 ${h - r * 1.8}V${h - r}${turn} 0 ${w} ${h - r}V${r}${turn} 0 0 ${r}V${h * .58 - r}${turn} 0 ${w} ${h * .58 - r}`],
  }
}

/** Set a line of text. A character the alphabet lacks leaves a gap. */
export function tallText(text: string, { height, width = height * .16, gap = width * .62, waist = .58 }: TallShape): TallText {
  const letters = alphabet(height, width, waist), glyphs: { x: number, path: string }[] = []
  let x = 0
  for (const character of text) {
    const [wide, path] = letters[character] ?? [width * .55, '']
    if (path) glyphs.push({ x, path })
    x += wide + gap
  }
  return { width: Math.max(0, x - gap), glyphs }
}
