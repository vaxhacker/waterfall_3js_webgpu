import { accents, aliases, hand, machine } from './alphabets'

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

export interface Pen {
  /** Which alphabet. Capitals writes everything in the hand's capitals. */
  letters: 'Capitals' | 'Print' | 'Machine'
  /** Line width at the letter's own scale, where a capital is 100 high. */
  width: number
  /** The thin side of a flat tip as a share of the width. 1 is a round tip. */
  flat?: number
  /** Angle of a flat tip in degrees. */
  hold?: number
  /** How far the hand strays, from 0 for a machine to about 1 for a hurry. */
  wander?: number
  /** Ink that gathers where the tip lands and lifts. */
  pool?: number
  /** Share of the width left at the end of a stroke that leaves quickly. */
  flick?: number
  slant?: number
  /** Letter width. Below 1 is narrow. */
  set?: number
  /** Extra space after each letter. */
  track?: number
  /** Return bare centre lines, for a line of one even width. */
  even?: boolean
  /** Cut the closed shapes open, as a stencil does. Needs an even line. */
  bridges?: boolean
}

export interface Writing {
  /** One closed outline per pen stroke, or one centre line from an even
   * pen. Overlaps stay separate shapes, so ink can darken where they cross. */
  strokes: string[]
  width: number
}

type Point = [x: number, y: number]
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
function spell(name: string, letters: Pen['letters']) {
  const book = letters === 'Machine' ? machine : hand
  const plain = [...name].map(sign => aliases[sign] ?? sign).join('')
  const cased = letters === 'Print' ? plain : plain.toUpperCase()
  const out: { sign: string; glyph: string; mark?: string }[] = []
  // An accent can arrive joined to its letter or as a sign of its own.
  for (const [, sign = '', marks = ''] of cased.normalize('NFD').matchAll(/(\P{M}|^)(\p{M}*)/gu)) {
    if (sign === ' ') {
      out.push({ sign, glyph: '' })
      continue
    }
    const glyph = book[sign]
    if (glyph === undefined) return
    if (!marks) out.push({ sign, glyph })
    else {
      const mark = accents[marks]
      if (mark === undefined) return
      out.push({ sign, glyph, mark })
    }
  }
  return out
}

/** Turn "4 100Q22 52 38 2" into points about one pen-width apart. Moving the
 * control points, not the finished points, keeps a hurried curve smooth. */
function trace(source: string, place: (p: Point) => Point): Point[] {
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
    const steps = Math.max(1, Math.round(length / (to.length > 1 ? 7 : 16)))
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

const thread = (line: Point[]) => 'M' + line.map(p => `${round(p[0])} ${round(p[1])}`).join('L')

/** Give a centre line the width of the tip that drew it. */
function ink(line: Point[], pen: Pen, random: () => number) {
  const { width, flat = 1, hold = 35, pool = 0, flick = 1 } = pen
  const tip = hold * Math.PI / 180
  const last = line.length - 1
  const first = line[0]!, end = line[last]!
  const span = line.reduce((sum, p, i) => i ? sum + Math.hypot(p[0] - line[i - 1]![0], p[1] - line[i - 1]![1]) : 0, 0)
  const x = (first[0] + end[0]) / 2, y = (first[1] + end[1]) / 2
  // The square ends of a stencil leave nothing of a dot, so it is cut square.
  if (pen.even) return thread(pen.bridges && span < 5 ? [[x - width / 2, y], [x + width / 2, y]] : line)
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
    if (pen.wander) half *= 1 + 0.07 * pen.wander * Math.sin(gone / 19 + beat)
    const landing = Math.exp(-gone / width / 0.8), lifting = Math.exp(-(span - gone) / width / 0.7)
    half *= 1 + pool * (landing + 0.7 * lifting)
    if (flick < 1) half *= 1 - (1 - flick) * Math.exp(-(span - gone) / width / 1.8)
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

/** The closed letters a stencil has to hold together, and the heights between
 * which each may be cut. The peak of an A, the slope of a 4, the arc of a 6
 * and the tail of a 9 stay in one piece. */
type Cut = readonly [from: number, to: number]
const anywhere: Cut = [-Infinity, Infinity]
const cuts: Readonly<Record<string, Cut>> = {
  A: [40, Infinity], B: anywhere, D: anywhere, O: anywhere, P: anywhere, Q: anywhere, R: anywhere,
  Ø: anywhere, 0: anywhere, 4: [50, Infinity], 6: [35, Infinity], 8: anywhere, 9: [-Infinity, 65],
}
/** Open a closed shape where a stencil needs a bridge to hold its middle. */
function bridge(line: Point[], x: number, gap: number, [from, to]: Cut) {
  const pieces: Point[][] = []
  const left = x - gap, right = x + gap
  const level = (p: Point) => p[1] >= from && p[1] <= to
  let run: Point[] = []
  line.forEach((p, i) => {
    const before = line[i - 1]
    if (before) {
      // Cut at the exact edge of the gap, not at the nearest sample.
      for (const edge of before[0] < p[0] ? [left, right] : [right, left]) {
        if ((before[0] < edge) === (p[0] < edge)) continue
        const t = (edge - before[0]) / (p[0] - before[0])
        const cut: Point = [edge, before[1] + t * (p[1] - before[1])]
        if (!level(cut)) continue
        if (run.length) { run.push(cut); pieces.push(run); run = [] } else run = [cut]
      }
    }
    if (p[0] < left || p[0] >= right || !level(p)) run.push(p)
  })
  pieces.push(run)
  return pieces.filter(piece => piece.length > 1)
}

/** Small letters that leave room above them, where their marks belong. */
const short = /[acegijm-suv-z]/

/** Write a name. The seed fixes every accident of the hand. */
export function write(name: string, pen: Pen, seed: string): Writing | undefined {
  const spelling = spell(name, pen.letters)
  if (!spelling) return
  const { wander = 0, slant = 0, set = 1, track = pen.letters === 'Machine' ? 24 : 0 } = pen
  const random = dice(seed)
  const swing = (reach: number) => (random() * 2 - 1) * reach * wander
  const strokes: string[] = []
  const margin = pen.width / 2
  // A heavy pen has to keep a mark further from its letter.
  const clear = Math.max(0, pen.width - 13)
  let x = margin
  spelling.forEach(({ sign, glyph, mark }) => {
    if (!glyph) {
      // Words must stay apart when the letters are squeezed together.
      x += ((pen.letters === 'Print' ? 40 : 50) + swing(6)) * (1 + set) / 2 + track * 0.4
      return
    }
    const { advance, strokes: lines } = letter(glyph)
    // Each letter sits a little high or low, tall or short, and leans.
    const tall = 1 + swing(0.045), wide = set * (1 + swing(0.055))
    const drop = swing(3.6), lean = Math.tan((slant + swing(2.6)) * Math.PI / 180)
    const place = ([px, py]: Point): Point => {
      const y = 100 - (100 - py) * tall + drop + swing(2.1)
      return [x + px * wide + (100 - y) * lean + swing(2.1), y]
    }
    const cut = pen.bridges && cuts[sign]
    // An accent takes the place of the dot on an i.
    for (const source of mark && /[ij]/.test(sign) ? lines.slice(0, 1) : lines) {
      const line = trace(source, place)
      for (const piece of cut ? bridge(line, x + advance * wide / 2, 7, cut) : [line]) strokes.push(ink(piece, pen, random))
    }
    if (mark) {
      const over = ([px, py]: Point) => place([px + advance / 2,
        py > 50 ? py + clear : py - clear + (short.test(sign) ? 40 : 0)])
      for (const source of letter(mark).strokes) strokes.push(ink(trace(source, over), pen, random))
    }
    x += advance * wide + track
  })
  return { strokes, width: x - track + margin }
}

/** One quick line under a word, from the same pen. */
export function underline(length: number, pen: Pen, seed: string) {
  const random = dice(seed + '/line')
  const bend = (random() - 0.5) * 16, rise = (random() - 0.6) * 12
  return ink(trace(`0 0Q${round(length * 0.45)} ${round(bend)} ${round(length)} ${round(rise)}`, p => p), pen, random)
}
