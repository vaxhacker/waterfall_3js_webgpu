import { accents } from '@waterfallsim/studio/ui/lettering/letters'
import { centreLines, linesOf, trace, type Lines, type Point } from '@waterfallsim/studio/ui/lettering/pen'

/** A joined hand in one even line, drawn for this app like the capitals. The
 * small letters stand between 46 and 100. */
interface Small {
  readonly width: number
  /** Where the line from the letter before arrives, from below or from its top. */
  readonly low: Point
  readonly high: Point
  /** Where the line to the next letter leaves. */
  readonly out: Point
  readonly path: string
  /** Leaves from the top of the letter. */
  readonly tall?: boolean
}
const small = (width: number, low: Point, high: Point, out: Point, path: string, tall = false): Small => ({ width, low, high, out, path, tall })

const hand: Readonly<Record<string, Small>> = {
  a: small(46, [2, 70], [12, 54], [58, 90], 'M42 56C36 44 8 42 1 72C-3 92 8 100 18 100C32 100 40 78 44 48C40 70 36 84 39 93C42 102 52 100 58 90'),
  b: small(42, [2, 74], [4, 66], [54, 55], 'M2 74C18 52 30 14 22 0C14 -8 8 30 6 60C3 86 8 100 20 100C34 100 42 86 41 72C40 60 36 53 30 52C36 62 46 62 54 55', true),
  c: small(34, [1, 76], [12, 53], [46, 90], 'M36 60C36 46 14 42 6 60C-3 80 2 100 22 100C32 100 40 97 46 90'),
  d: small(48, [2, 70], [12, 54], [60, 90], 'M42 56C36 44 8 42 1 72C-3 92 8 100 18 100C32 100 44 60 52 -2C45 40 36 80 40 92C43 102 54 100 60 90'),
  e: small(38, [3, 79], [10, 58], [48, 89], 'M3 79C20 78 39 69 38 57C37 44 18 43 8 58C-2 76 2 100 25 100C36 100 43 96 48 89'),
  f: small(26, [2, 74], [4, 64], [34, 86], 'M2 74C20 54 38 14 30 0C20 -8 13 40 8 90C5 120 0 146 -9 142C-16 134 2 112 16 99C24 93 29 91 34 86'),
  g: small(46, [2, 70], [12, 54], [58, 86], 'M42 56C36 44 8 42 1 72C-3 92 8 100 18 100C32 100 40 78 44 48C40 90 33 144 12 143C-6 142 2 121 34 104C44 98 52 94 58 86'),
  h: small(46, [2, 74], [4, 64], [60, 90], 'M2 74C18 52 30 14 22 0C14 -8 8 40 4 100C8 74 18 50 32 50C43 50 40 66 38 80C35 95 39 101 46 100C52 99 56 96 60 90'),
  i: small(14, [10, 48], [10, 48], [30, 90], 'M10 48C6 66 2 82 5 92C8 102 24 101 30 90M15 24L15 25'),
  j: small(14, [12, 48], [12, 48], [26, 86], 'M12 48C8 80 3 143 -14 143C-28 140 -14 118 8 103C16 97 22 92 26 86M17 24L17 25'),
  k: small(44, [2, 74], [4, 64], [60, 90], 'M2 74C18 52 30 14 22 0C14 -8 8 40 4 100C7 76 16 52 30 52C42 52 40 71 14 75C27 74 29 100 44 100C52 100 56 96 60 90'),
  l: small(18, [2, 74], [4, 64], [32, 89], 'M2 74C18 52 30 14 22 0C14 -8 8 30 6 60C4 86 8 100 16 100C23 100 28 96 32 89'),
  m: small(72, [8, 48], [8, 48], [88, 90], 'M8 48C7 66 4 84 2 100C6 74 16 48 28 48C39 48 35 66 31 100C35 74 46 48 58 48C69 48 66 64 64 80C61 95 66 101 73 100C80 99 84 96 88 90'),
  n: small(44, [8, 48], [8, 48], [60, 90], 'M8 48C7 66 4 84 2 100C6 74 17 48 31 48C42 48 39 64 37 80C34 95 38 101 45 100C52 99 56 96 60 90'),
  o: small(44, [1, 72], [12, 54], [56, 57], 'M26 47C8 47 0 64 0 76C0 92 8 100 20 100C36 100 44 86 44 70C44 56 38 47 26 47C28 60 46 65 56 57', true),
  p: small(44, [8, 48], [8, 48], [58, 89], 'M8 48C4 80 0 116 -4 144M4 72C10 54 22 46 32 48C45 52 44 74 36 88C28 100 14 102 6 92C16 104 46 103 58 89'),
  q: small(46, [2, 70], [12, 54], [60, 88], 'M42 56C36 44 8 42 1 72C-3 92 8 100 18 100C32 100 40 78 44 48C40 80 36 116 32 144C38 122 50 102 60 88'),
  r: small(32, [8, 48], [8, 48], [42, 54], 'M8 48C7 66 4 84 2 100C6 76 14 50 28 49C31 57 36 58 42 54', true),
  s: small(30, [16, 62], [18, 50], [44, 89], 'M30 57C27 45 9 45 9 58C9 72 30 72 28 86C26 102 6 102 0 92C8 104 34 104 44 89'),
  t: small(22, [8, 68], [11, 50], [34, 89], 'M18 14C13 40 6 66 6 86C6 101 26 102 34 89M-3 41L33 38'),
  u: small(44, [8, 48], [8, 48], [62, 90], 'M8 48C4 66 0 82 3 92C7 103 20 101 28 90C35 79 39 64 42 48C38 66 34 82 38 92C42 102 56 100 62 90'),
  v: small(38, [6, 49], [6, 49], [56, 56], 'M6 49C13 56 13 84 18 100C30 88 42 70 41 52C41 46 36 46 37 52C39 60 48 61 56 56', true),
  w: small(62, [8, 48], [8, 48], [80, 57], 'M8 48C4 66 0 82 4 92C8 103 20 101 27 88C32 78 35 64 37 48C32 66 30 82 34 92C38 102 50 100 57 86C63 74 65 58 61 48C63 58 72 62 80 57', true),
  x: small(40, [5, 50], [5, 50], [52, 90], 'M5 50C16 46 18 56 22 74C26 96 38 106 52 90M42 48C30 57 12 84 0 100'),
  y: small(44, [8, 48], [8, 48], [58, 87], 'M8 48C4 66 0 82 3 92C7 103 20 101 28 90C35 79 39 64 42 48C37 90 30 143 10 143C-8 142 0 121 34 104C44 99 52 94 58 87'),
  z: small(38, [5, 51], [5, 51], [54, 90], 'M5 51C15 45 24 57 38 49C28 66 14 84 2 100C14 90 24 107 38 101C45 98 50 95 54 90'),
}
const gap = 16

/** Write a name in the joined hand. Capitals and signs come from the capitals'
 * alphabet and stand alone. Undefined when a sign is in neither. */
export function scriptLines(name: string, { slant = 14 } = {}): Lines | undefined {
  const lean = Math.tan(slant * Math.PI / 180), strokes: (() => readonly Point[])[] = []
  let x = 0, last: { at: Point; tall: boolean } | undefined
  for (const [, sign = '', marks = ''] of name.normalize('NFD').matchAll(/(\P{M}|^)(\p{M}*)/gu)) {
    if (!sign.trim()) {
      x += 44
      last = undefined
      continue
    }
    const glyph = hand[sign], left = x
    const place = ([px, py]: Point): Point => [left + px + (100 - py) * lean, py]
    if (!glyph) {
      const alone = centreLines(sign + marks, { slant })
      if (!alone) return
      strokes.push(...alone.strokes.map(line => () => line.map(([px, py]): Point => [px + left, py])))
      x += alone.width + gap * 1.15
      last = undefined
      continue
    }
    if (last) {
      // One bow from letter to letter, leaving and arriving as a hand does.
      const [ax, ay] = last.at, [bx, by] = last.tall ? glyph.high : glyph.low
      const reach = Math.max(4, left + bx - ax) * 0.5
      const join = last.tall ? `M${ax} ${ay}C${ax + reach} ${ay - 5} ${left + bx - reach} ${by + 4} ${left + bx} ${by}`
        : `M${ax} ${ay}C${ax + reach * 0.7} ${ay - reach * 0.9} ${left + bx - reach * 0.5} ${by + reach * 0.9} ${left + bx} ${by}`
      strokes.push(() => trace(join.slice(1), ([px, py]) => [px + (100 - py) * lean, py], 4))
    }
    // An accent takes the place of the dot.
    const parts = glyph.path.slice(1).split('M')
    for (const part of marks && 'ij'.includes(sign) ? parts.slice(0, 1) : parts) strokes.push(() => trace(part, place, 4))
    if (marks) {
      const mark = accents[marks]
      if (!mark) return
      for (const part of mark.slice(mark.indexOf('M') + 1).split('M')) strokes.push(() => trace(part, ([px, py]) => place([px + glyph.width / 2, py + 48]), 4))
    }
    last = { at: [left + glyph.out[0], glyph.out[1]], tall: !!glyph.tall }
    x += glyph.width + gap
  }
  return linesOf(x - gap, strokes)
}
