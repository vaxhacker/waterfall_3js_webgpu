import { strokePath, type Stroke } from '@calastudio/sdk/ink'
import {
  columns,
  rows,
  side,
  sourceCell,
  position,
  readDesign,
  type Design,
  type Ink,
  type Motif,
} from '@calastudio/sdk/document'

/** All marks are drawn in one 100 × 100 tile. The same paths feed the flat vector
 * file, the raster painter, thumbnails and the glazed tiles in the courtyard. */
export type Mark = Readonly<{ d: string; ink: Ink; width: number; round?: boolean }>
const fill = (ink: Ink, d: string): Mark => Object.freeze({ d, ink, width: 0 })
const line = (ink: Ink, width: number, d: string): Mark => Object.freeze({ d, ink, width })
const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
const dot = (ink: Ink, x: number, y: number, r: number) => fill(ink, circle(x, y, r))
const arcs = (r: number) => `M0 ${r} A${r} ${r} 0 0 0 ${r} 0 M100 ${100 - r} A${r} ${r} 0 0 0 ${100 - r} 100`
const diamond = 'M50 37 Q51 48 63 50 Q51 52 50 63 Q49 52 37 50 Q49 48 50 37Z'
const star =
  'M50 24 54 39 68 32 61 46 76 50 61 54 68 68 54 61 50 76 46 61 32 68 39 54 24 50 39 46 32 32 46 39Z'
const grove = [
  line('Band', 19, arcs(50)),
  line('Band', 2.8, arcs(35)),
  line('Band', 2.8, arcs(65)),
  // Each fleck sits on the centreline of the painted blue ribbon.
  ...[18.75, 45, 71.25].flatMap((a, i) => {
    const x = +(50 * Math.cos((a * Math.PI) / 180)).toFixed(3)
    const y = +(50 * Math.sin((a * Math.PI) / 180)).toFixed(3)
    const radius = i === 1 ? 3.4 : 1.9
    return [dot('Field', x, y, radius), dot('Field', 100 - x, 100 - y, radius)]
  }),
  fill('Leaf', diamond),
  dot('Accent', 50, 50, 3.4),
  // A lemon, the vein left unglazed and a leaf tucked into the corner.
  fill('Accent', 'M7 26 Q10 24 9 21 C7 11 17 4 26 7 Q28 8 30 5 Q29 8 30 12 C32 22 22 30 12 27Q10 26 7 29Z'),
  fill('Field', 'M12 19 Q10 10 22 10 Q16 11 12 19'),
  fill('Leaf', 'M7 14 Q8 5 3 2 Q0 10 7 14 M11 6 Q10 1 3 2 Q6 8 11 6'),
  // A fan of three contrasting, hand-shaped leaves in the opposing corner.
  fill(
    'Leaf',
    'M97 97 C87 95 81 88 81 81 C90 82 95 89 97 97Z M92 97 C83 91 77 89 71 95 Q78 101 92 97Z M97 92 C91 83 89 77 95 71 Q101 78 97 92Z',
  ),
  dot('Accent', 96, 96, 3),
]
const ripple = [
  line('Band', 18, arcs(50)),
  line('Leaf', 4, arcs(35)),
  dot('Accent', 18, 18, 9),
  dot('Field', 15, 15, 2.2),
]
const starling = [
  fill('Band', 'M0 0H30L50 20 70 0H100V30L80 50 100 70V100H70L50 80 30 100H0V70L20 50 0 30Z'),
  line('Leaf', 6, 'M34 0 50 16 66 0 M100 34 84 50 100 66 M34 100 50 84 66 100 M0 34 16 50 0 66'),
  fill('Field', star),
  fill('Accent', diamond),
  fill('Leaf', 'M2 2 Q28 2 28 28 Q2 28 2 2 M72 72H93L72 93Z'),
  fill(
    'Accent',
    'M4 4C16 5 19 12 22 22C10 19 5 16 4 4M72 28Q74 5 98 2Q95 25 72 28 M28 72Q26 95 2 98Q5 75 28 72',
  ),
  dot('Field', 86, 14, 4),
  dot('Field', 14, 86, 4),
  dot('Field', 90, 90, 5),
]
const ginkgo = [
  fill('Band', 'M0 0 H53 A53 53 0 0 1 0 53 Z M100 100H47 A53 53 0 0 1 100 47Z'),
  fill('Leaf', 'M0 61 A61 61 0 0 0 61 0 H100 V39 A61 61 0 0 0 39 100 H0Z'),
  fill('Accent', 'M4 4 C8 20 9 31 4 45 Q20 47 30 36 L24 24 L36 30 Q47 20 45 4 C32 10 20 9 4 4Z'),
  line('Field', 1.6, 'M5 5Q20 20 17 40 M5 5Q20 20 40 17 M5 5Q18 12 25 35 M5 5Q12 18 35 25'),
  fill(
    'Field',
    'M92 92 Q65 91 59 96 Q57 68 70 76 Q66 66 76 70 Q68 57 96 59 Q91 65 92 92 M3 72 Q25 74 26 97 Q4 94 3 72M97 28Q75 26 74 3 Q96 6 97 28',
  ),
  dot('Accent', 50, 50, 6),
  dot('Field', 50, 50, 2),
]
const spool = [
  line('Band', 28, arcs(50)),
  line('Leaf', 8, arcs(29)),
  line('Accent', 5, arcs(50)),
  fill('Band', 'M0 0 H15Q14 14 0 15Z M85 100 Q86 86 100 85 V100Z'),
  dot('Accent', 9, 9, 6),
  dot('Leaf', 50, 50, 6),
]
const petal = [
  fill('Band', 'M50 50 Q7 48 0 0Q48 7 50 50 M50 50 Q93 52 100 100 Q52 93 50 50'),
  fill('Leaf', 'M52 48 Q53 5 97 3 Q95 47 52 48 M48 52 Q47 95 3 97 Q5 53 48 52'),
  fill(
    'Field',
    'M55 45 Q75 15 95 5 Q85 25 55 45 M45 55 Q25 85 5 95 Q15 75 45 55 M45 45 Q15 25 5 5 Q25 15 45 45 M55 55 Q85 75 95 95 Q75 85 55 55',
  ),
  dot('Accent', 19, 19, 9),
  dot('Field', 50, 50, 13),
  fill('Band', diamond),
  dot('Accent', 50, 50, 4),
  fill(
    'Accent',
    'M50 20 Q42 10 42 0H58Q58 10 50 20 M80 50Q90 42 100 42V58Q90 58 80 50 M50 80 Q42 90 42 100H58Q58 90 50 80 M20 50 Q10 42 0 42V58Q10 58 20 50',
  ),
]
export const marks: Readonly<Record<Motif, readonly Mark[]>> = Object.freeze({
  Grove: Object.freeze(grove),
  Ripple: Object.freeze(ripple),
  Starling: Object.freeze(starling),
  Ginkgo: Object.freeze(ginkgo),
  Spool: Object.freeze(spool),
  Petal: Object.freeze(petal),
  Plain: Object.freeze([]),
})

/** Zero-length strokes vanish in some Path2D implementations. A tap should
 * print the same round dot at any scale, even on a fourfold rotation axis. */
function penMark(stroke: Stroke): Mark {
  const { ink, size, points } = stroke
  if (points.every((value, i) => value === points[i % 2])) {
    let x = points[0]!,
      y = points[1]!
    let d = circle(x, y, size / 2)
    if (stroke.repeat && (x !== 50 || y !== 50)) {
      for (let turn = 1; turn < 4; turn++) {
        const previous = x
        x = 100 - y
        y = previous
        d += circle(x, y, size / 2)
      }
    }
    return fill(ink, d)
  }
  return Object.freeze({ ink, width: size, round: true, d: strokePath(stroke) })
}

const custom = new WeakMap<Design, readonly Mark[]>()
export function drawing(design: Design) {
  if (!design.strokes.length) return marks[design.motif]
  const saved = custom.get(design)
  if (saved) return saved
  const result = Object.freeze([...marks[design.motif], ...design.strokes.map(penMark)])
  if (Object.isFrozen(design)) custom.set(design, result)
  return result
}

export type Shape = 'wall' | 'repeat' | 'tile'
export function dimensions(shape: Shape = 'wall'): readonly [number, number] {
  switch (shape) {
    case 'wall':
      return [columns, rows]
    case 'repeat':
      return [side, side]
    case 'tile':
      return [1, 1]
    default:
      throw new TypeError('Unknown sheet')
  }
}
/** Standalone vector edition. No fonts, file references, texture or overlay. */
export function vector(design: Design, shape: Shape = 'wall') {
  const validated = readDesign(design)
  const { motif, turns, colors, grout } = validated
  const [w, h] = dimensions(shape)
  const name = `Cala · ${motif} · ${w} × ${h}`
  const paths = drawing(validated)
    .map(({ d, ink, width, round }) => {
      const color = colors[ink]
      return `<path d="${d}" ${width ? `stroke="${color}" stroke-width="${width}" fill="none"${round ? ' stroke-linecap="round" stroke-linejoin="round"' : ''}` : `fill="${color}"`}/>`
    })
    .join('\n')
  const cells = Array.from({ length: w * h }, (_, i) => {
    const x = i % w,
      y = Math.floor(i / w),
      a = turns[sourceCell(x, y)]! * 90
    return `<use href="#tile" data-position="${position(x, y)}" data-angle="${a}" transform="translate(${x * 100 + grout / 2} ${y * 100 + grout / 2}) scale(${(100 - grout) / 100}) rotate(${a} 50 50)"/>`
  }).join('\n')
  const width = 100 * w,
    height = 100 * h
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
<title>${name}</title>
<defs><clipPath id="edge"><rect width="100" height="100"/></clipPath>
<g id="tile" clip-path="url(#edge)">
<rect width="100" height="100" fill="${colors.Field}"/>
${paths}
</g></defs>
<rect width="${width}" height="${height}" fill="${grout ? colors.Grout : colors.Field}"/>
${cells}
</svg>\n`
}

export function artURL(design: Design, shape: Shape = 'wall') {
  return `data:image/svg+xml,${encodeURIComponent(vector(design, shape))}`
}
