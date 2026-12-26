/** Heavy letters, 100 high, as the middle of a stroke 24 wide. Whatever
 * reaches past the top or the bottom is cut off there. */
const letters = {
  H: [72, 'M12 0V100M60 0V100M12 50H60'],
  Y: [82, 'M4-14L41 52L78-14M41 48V100'],
  D: [76, 'M12 12H32C54 12 64 28 64 50S54 88 32 88H12Z'],
  R: [76, 'M12 100V12H42C56 12 62 21 62 33S56 54 42 54H12M37 54L66 112'],
  O: [88, 'M44 11C23 11 12 27 12 50S23 89 44 89S76 73 76 50S65 11 44 11Z'],
  N: [78, 'M12 100V0M66 0V100M12-4L66 104'],
  A: [86, 'M4 118L43-8L82 118M20 73H66'],
  M: [96, 'M12 100V0M84 100V0M12-6L48 72L84-6'],
  I: [24, 'M12 0V100'],
  C: [80, 'M69 35C66 20 57 11 43 11C23 11 12 27 12 50S23 89 43 89C57 89 66 80 69 65'],
  S: [74, 'M61 31C59 18 51 11 37 11C22 11 13 18 13 30C13 56 62 43 62 70C62 82 52 89 37 89C21 89 12 81 11 67'],
} as const satisfies Record<string, readonly [width: number, path: string]>
type Letter = keyof typeof letters
const stroke = 24, gap = 9
/** Pairs that would stand too far apart. */
const closer: Partial<Record<string, number>> = { YD: -5, DY: -13, YN: -6, NA: -5, AM: -5, OD: -2 }

/** The name of the window as a line of letters, each at its place. */
const word = 'HYDRODYNAMICS'
const line = (() => {
  let at = 0
  return [...word].map((letter, i) => {
    const [width, path] = letters[letter as Letter], x = at
    at += width + gap + (closer[letter + word[i + 1]] ?? 0)
    return { x, path, end: x + width }
  })
})()
export const nameWidth = line.at(-1)!.end

/** Draws the name with its foot at a height, from one side to the other. */
export function drawName(ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D, left: number, foot: number, wide: number) {
  const scale = wide / nameWidth
  ctx.save()
  ctx.translate(left, foot - 100 * scale)
  ctx.scale(scale, scale)
  ctx.beginPath()
  ctx.rect(0, 0, nameWidth, 100)
  ctx.clip()
  ctx.lineWidth = stroke
  ctx.miterLimit = 20
  for (const { x, path } of line) {
    ctx.save()
    ctx.translate(x, 0)
    ctx.stroke(new Path2D(path))
    ctx.restore()
  }
  ctx.restore()
}
