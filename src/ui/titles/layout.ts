import type { Place } from '@waterfallsim/studio/scene/tour-intro'

/** The picture a title is drawn on. */
export interface TitleFrame {
  readonly width: number
  readonly height: number
  /** Heights at the top and the bottom that toolbars cover. */
  readonly top?: number
  readonly bottom?: number
}
export interface Box {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

export interface Face {
  readonly family: string
  readonly weight: number
  readonly italic?: boolean
}
/** Width of a text in ems. */
export type Ruler = (text: string, face: Face) => number

/** A hundredth of the picture's height. A tall phone is measured by its width,
 * or a name would be one word wide. */
export const unitOf = ({ width, height }: TitleFrame) => Math.min(height, width * 0.95) / 100

/** Televisions and phones cut the edges, so letters keep away from them. */
export function safeArea({ width, height, top = 0, bottom = 0 }: TitleFrame): Box {
  const x = width * 0.05, margin = height * 0.055
  const y = Math.max(margin, top + margin * 0.4)
  return { x, y, width: width - 2 * x, height: height - y - Math.max(margin, bottom + margin * 0.4) }
}

/** A window can be so low that its toolbars leave no room for letters. */
export const hasRoom = (frame: TitleFrame) => {
  const { width, height } = safeArea(frame)
  return Math.min(width, height) >= 24
}

/** Where a block of this size stands. */
export function stand(area: Box, place: Place, width: number, height: number): Box {
  const across = place.endsWith('left') ? 0 : place.endsWith('right') ? 1 : 0.5
  const down = place.startsWith('Top') ? 0 : place === 'Center' ? 0.5 : 1
  return { x: area.x + (area.width - width) * across, y: area.y + (area.height - height) * down, width, height }
}

/** Capitals of the Latin letters. A π stays a π. */
export const capitals = (text: string) => text.replace(/\p{Script=Latin}+/gu, letters => letters.toUpperCase())

interface Broken {
  readonly lines: readonly string[]
  readonly longest: number
}
/** Break a name into 1, 2 and more lines, with the longest as short as it can
 * be. "Grand Canyon · The Lost Spillway" breaks at the dot, which then goes.
 * Each line is measured once, and of all ways to break the rest of a name only
 * the best is kept, so a long name costs little more. */
function breaks(words: readonly string[], most: number, width: (text: string) => number) {
  const { length } = words, dot = (at: number) => /^[·•]$/.test(words[at]!)
  const line = (from: number, to: number): Broken => {
    const text = words.slice(from, to).join(' ').replace(/^[·•]\s*|\s*[·•]$/g, '')
    return { lines: [text], longest: width(text) }
  }
  const first = words.map((_, from) => words.slice(from).map((_, i) => line(from, from + i + 1)))
  // The best rest from each word on, by how many of its breaks are at a dot.
  let rests = first.map(lines => [lines.at(-1)!])
  const found: Broken[] = []
  for (let count = 1; count <= most; count++) {
    if (count > 1) rests = words.map((_, from) => {
      const best: Broken[] = []
      for (let at = from + 1; at <= length - count + 1; at++) {
        const { lines, longest } = first[from]![at - from - 1]!, dots = dot(at) || dot(at - 1) ? 1 : 0
        rests[at]!.forEach((rest, more) => {
          const all = Math.max(longest, rest.longest), known = best[more + dots]
          if (!known || all < known.longest) best[more + dots] = { lines: [...lines, ...rest.lines], longest: all }
        })
      }
      return best
    })
    const cost = (dots: number) => rests[0]![dots]!.longest * 0.8 ** dots
    const best = Object.keys(rests[0]!).map(Number).reduce((a, b) => cost(b) < cost(a) ? b : a)
    found.push(rests[0]![best]!)
  }
  return found
}

export interface FitRules {
  /** Pixels wide and high that all lines must fit. */
  readonly width: number
  readonly height: number
  /** Size to use when there is room, in pixels. */
  readonly size: number
  /** From one line to the next, in ems. */
  readonly leading: number
  readonly lines: number
}
export interface Fitted {
  /** The lines from top to bottom, with their widths in pixels. */
  readonly rows: readonly { readonly text: string; readonly width: number }[]
  /** Width of the longest. */
  readonly wide: number
  readonly size: number
}

/** Nobody reads more than 120 signs in passing. A longer text ends in dots. */
function shorten(name: string) {
  const start = /^.{1,120}(?!\S)|^.{1,120}/su.exec(name)?.[0] ?? name
  return start === name ? name : `${start.trimEnd()}…`
}

const fromRight = '[\\p{Script=Hebrew}\\p{Script=Arabic}\\p{Script=Syriac}\\p{Script=Thaana}\\p{Script=Nko}]'
const startsRight = new RegExp(`^\\P{L}*(?=\\p{L})${fromRight}`, 'u'), someRight = new RegExp(fromRight, 'u')
/** A canvas takes every line for one from the left, and would put the full stop
 * of a Hebrew or Arabic one at its start. Two signs that nobody sees turn it. */
const turned = (line: string) => someRight.test(line) ? `\u2067${line}\u2069` : line

/** Set a name as large as the room allows, on as few lines as look right. */
export function fitName(name: string, em: (text: string) => number, { width, height, size, leading, lines: most }: FitRules): Fitted {
  const words = shorten(name.trim()).split(/\s+/), written = startsRight.test(name) ? turned : (line: string) => line
  let best: Fitted | undefined, score = 0
  for (const { lines, longest } of breaks(words, Math.min(most, words.length), em)) {
    const count = lines.length
    const fitted = Math.min(size, width / Math.max(longest, 0.01), height / (count * leading))
    // One more line has to earn its place with clearly larger letters.
    const worth = fitted * 0.84 ** (count - 1)
    if (worth > score) {
      score = worth
      best = { rows: lines.map(text => ({ text: written(text), width: em(text) * fitted })), wide: longest * fitted, size: fitted }
    }
  }
  return best!
}

/** Scripts whose letters can stand apart. Others join them, stack them or
 * write from the right. A flag can be spelled with letters too. */
const apart = /^(?:(?![\p{M}\p{RI}\p{EMod}\u{e0020}-\u{e007f}])[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Common}])*$/u
/** The pieces that room can go between: letters, or the whole text where
 * parting them would break it. An accent may be a sign of its own. */
export function piecesOf(text: string): readonly string[] {
  const whole = text.normalize('NFC')
  return apart.test(whole) ? [...whole] : [whole]
}
/** Ems that spaced letters take. */
export function spacedWidth(text: string, face: Face, spacing: number, ruler: Ruler) {
  const letters = piecesOf(text)
  return letters.reduce((sum, letter) => sum + ruler(letter, face), 0) + spacing * Math.max(0, letters.length - 1)
}
