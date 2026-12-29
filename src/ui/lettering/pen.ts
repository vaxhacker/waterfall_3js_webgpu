import { once } from '@waterfallsim/studio/scene/once'
import { accents, aliases, letters } from '@waterfallsim/studio/ui/lettering/letters'

/** A repeatable run of numbers from 0 to 1 for one name, so a drawing
 * that depends on chance comes out the same every time it is made. */
export function dice(name: string) {
  let state = 2166136261
  for (let i = 0; i < name.length; ++i) state = Math.imul(state ^ name.charCodeAt(i), 16777619)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let x = Math.imul(state ^ (state >>> 15), 1 | state)
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

/** A felt or flat tip, and the hand that holds it. */
export interface Pen {
  /** Line width at the letters' own scale, where a capital is 100 high. */
  width: number
  /** The thin side of the tip as a share of the width. 1 is a round tip. */
  flat: number
  /** Angle of the tip in degrees. */
  hold: number
  /** How far the hand strays, from 0 for a machine to about 1 for a hurry. */
  wander: number
  /** Ink that gathers where the tip lands and lifts. */
  pool: number
  slant: number
  /** Letter width. Below 1 is narrow. */
  set: number
  /** Space after each letter. */
  track: number
}

export interface Writing {
  /** One closed outline per stroke of the pen. */
  strokes: string[]
  width: number
}

export type Point = [x: number, y: number]
interface Letter { advance: number; strokes: string[] }

const parsed = new Map<string, Letter>()
function letter(source: string): Letter {
  let found = parsed.get(source)
  if (!found) {
    const space = source.indexOf(' ')
    found = {
      advance: Number(source.slice(0, space)),
      strokes: source.slice(space + 2).split('M'),
    }
    parsed.set(source, found)
  }
  return found
}

/** The letters a name needs, or undefined when one of them is not in the
 * alphabet. Callers then set the whole name in the system's own type. */
function spell(name: string) {
  const plain = [...name.toUpperCase()].map(sign => aliases[sign] ?? sign).join('')
  const out: { glyph: string; mark?: string }[] = []
  // An accent can arrive joined to its letter or as a sign of its own.
  for (const [, sign = '', marks = ''] of plain.normalize('NFD').matchAll(/(\P{M}|^)(\p{M}*)/gu)) {
    const glyph = sign === ' ' ? '' : letters[sign]
    if (glyph === undefined) return
    if (!marks) out.push({ glyph })
    else {
      const mark = accents[marks]
      if (mark === undefined) return
      out.push({ glyph, mark })
    }
  }
  return out
}

/** Turn "4 100Q22 52 38 2" into points about one pen-width apart. Moving the
 * control points, not the finished points, keeps a hurried curve smooth. */
export function trace(source: string, place: (p: Point) => Point, step = 7): Point[] {
  const parts = source.split(/(?=[LQC])/)
  const read = (text: string) => {
    const n = text.split(/[ ,]/).map(Number)
    const points: Point[] = []
    for (let i = 0; i < n.length; i += 2) points.push(place([n[i]!, n[i + 1]!]))
    return points
  }
  const out = read(parts[0]!)
  for (const part of parts.slice(1)) {
    const from = out[out.length - 1]!
    const to = read(part.slice(1))
    const frame = [from, ...to]
    const length = frame.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - frame[i]![0], p[1] - frame[i]![1]), 0)
    const steps = Math.max(1, Math.round(length / (to.length > 1 ? step : 16)))
    for (let i = 1; i <= steps; ++i) {
      const t = i / steps, u = 1 - t
      const mix = to.length === 1 ? [u, t] : to.length === 2 ? [u * u, 2 * u * t, t * t]
        : [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3]
      out.push([0, 1].map(axis => mix.reduce((sum, m, j) => sum + m * frame[j]![axis as 0 | 1], 0)) as Point)
    }
  }
  return out
}

const round = (n: number) => Math.round(n * 10) / 10

/** Give a centre line the width of the tip that drew it. */
function ink(line: Point[], pen: Pen, random: () => number) {
  const { width, flat, hold, pool, wander } = pen
  const tip = hold * Math.PI / 180
  const last = line.length - 1
  const first = line[0]!, end = line[last]!
  const span = line.reduce((sum, p, i) => i ? sum + Math.hypot(p[0] - line[i - 1]![0], p[1] - line[i - 1]![1]) : 0, 0)
  const x = (first[0] + end[0]) / 2, y = (first[1] + end[1]) / 2
  // A dot is a tip set down and lifted.
  if (span < width * 0.7) {
    const r = width * (0.58 + 0.08 * random())
    return `M${round(x - r)} ${round(y)}a${round(r)} ${round(r)} 0 1 0 ${round(2 * r)} 0a${round(r)} ${round(r)} 0 1 0 ${round(-2 * r)} 0Z`
  }
  const beat = random() * 6
  const left: Point[] = [], right: Point[] = []
  let gone = 0
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(last, i + 1)]!
    if (i) gone += Math.hypot(p[0] - a[0], p[1] - a[1])
    const heading = Math.atan2(b[1] - a[1], b[0] - a[0])
    const across = heading - tip
    let half = width / 2 * Math.hypot(Math.sin(across), flat * Math.cos(across))
    half *= 1 + 0.07 * wander * Math.sin(gone / 19 + beat)
    const landing = Math.exp(-gone / width / 0.8), lifting = Math.exp(-(span - gone) / width / 0.7)
    half *= 1 + pool * (landing + 0.7 * lifting)
    const nx = -Math.sin(heading) * half, ny = Math.cos(heading) * half
    left.push([p[0] + nx, p[1] + ny])
    right.push([p[0] - nx, p[1] - ny])
  })
  // Round the ends with the same tip, then smooth both sides through the
  // midpoints.
  const start = Math.atan2(line[1]![1] - first[1], line[1]![0] - first[0])
  const stop = Math.atan2(end[1] - line[last - 1]![1], end[0] - line[last - 1]![0])
  const cap = (p: Point, angle: number, side: Point): Point[] => {
    const reach = Math.hypot(side[0] - p[0], side[1] - p[1]) * 0.86
    return [-0.8, 0, 0.8].map(turn => [p[0] + Math.cos(angle + turn) * reach, p[1] + Math.sin(angle + turn) * reach])
  }
  const ring = [
    ...left, ...cap(end, stop, left[last]!).reverse(), ...right.reverse(), ...cap(first, start + Math.PI, left[0]!).reverse(),
  ]
  const middle = (a: Point, b: Point) => `${round((a[0] + b[0]) / 2)} ${round((a[1] + b[1]) / 2)}`
  return `M${middle(ring[ring.length - 1]!, ring[0]!)}` + ring.map((p, i) =>
    `Q${round(p[0])} ${round(p[1])} ${middle(p, ring[(i + 1) % ring.length]!)}`).join('') + 'Z'
}

/** Bare centre lines, for a tube, a groove or pixels to follow. */
export interface Lines {
  /** One line per stroke, where a capital is 100 high. */
  readonly strokes: readonly (readonly Point[])[]
  readonly width: number
}

/** Fitting a name asks many lines for their width, and few are ever drawn. So
 * the strokes are traced once somebody wants them. */
export function linesOf(width: number, strokes: readonly (() => readonly Point[])[]): Lines {
  const traced = once(() => strokes.map(stroke => stroke()))
  return { width, get strokes() { return traced() } }
}

/** The letters without a hand: straight, even and all alike. */
export function centreLines(name: string, { slant = 0, set = 1, track = 26 }: { slant?: number; set?: number; track?: number } = {}): Lines | undefined {
  const spelling = spell(name)
  if (!spelling) return
  const lean = Math.tan(slant * Math.PI / 180), strokes: (() => Point[])[] = []
  let x = 0
  for (const { glyph, mark } of spelling) {
    if (!glyph) {
      x += 34 * set + track * 0.5
      continue
    }
    const { advance, strokes: lines } = letter(glyph), left = x
    const place = ([px, py]: Point): Point => [left + px * set + (100 - py) * lean, py]
    for (const line of lines) strokes.push(() => trace(line, place, 4))
    if (mark) for (const line of letter(mark).strokes) strokes.push(() => trace(line, ([px, py]) => place([px + advance / 2, py]), 4))
    x += advance * set + track
  }
  return linesOf(Math.max(0, x - track), strokes)
}

/** Write a name. The seed fixes every accident of the hand. */
export function write(name: string, pen: Pen, seed: string): Writing | undefined {
  const spelling = spell(name)
  if (!spelling) return
  const { width, wander, slant, set, track } = pen
  const random = dice(seed)
  const swing = (reach: number) => (random() * 2 - 1) * reach * wander
  const strokes: string[] = []
  // A heavy pen has to keep a mark further from its letter.
  const clear = Math.max(0, width - 13)
  let x = width / 2
  for (const { glyph, mark } of spelling) {
    if (!glyph) {
      // Words must stay apart when the letters are squeezed together.
      x += (50 + swing(6)) * (1 + set) / 2 + track * 0.4
      continue
    }
    const { advance, strokes: lines } = letter(glyph)
    // Each letter sits a little high or low, tall or short, and leans.
    const tall = 1 + swing(0.045), wide = set * (1 + swing(0.055))
    const drop = swing(3.6), lean = Math.tan((slant + swing(2.6)) * Math.PI / 180)
    const place = ([px, py]: Point): Point => {
      const y = 100 - (100 - py) * tall + drop + swing(2.1)
      return [x + px * wide + (100 - y) * lean + swing(2.1), y]
    }
    for (const line of lines) strokes.push(ink(trace(line, place), pen, random))
    if (mark) {
      const over = ([px, py]: Point) => place([px + advance / 2, py > 50 ? py + clear : py - clear])
      for (const line of letter(mark).strokes) strokes.push(ink(trace(line, over), pen, random))
    }
    x += advance * wide + track
  }
  return { strokes, width: x - track + width / 2 }
}
