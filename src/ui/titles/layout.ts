export interface TitleWords {
  /** The main line: a scene, or a tour that shows its name alone. */
  readonly scene: string
  /** The tour that plays, as a second line. */
  readonly tour?: string | undefined
}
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

export const places = ['Top left', 'Top', 'Center', 'Bottom left', 'Bottom', 'Bottom right'] as const
export type Place = (typeof places)[number]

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

/** Where a block of this size stands. */
export function stand(area: Box, place: Place, width: number, height: number): Box {
  const across = place.endsWith('left') ? 0 : place.endsWith('right') ? 1 : 0.5
  const down = place.startsWith('Top') ? 0 : place === 'Center' ? 0.5 : 1
  return { x: area.x + (area.width - width) * across, y: area.y + (area.height - height) * down, width, height }
}

/** Capitals of the Latin letters. A π stays a π. */
export const capitals = (text: string) => text.replace(/\p{Script=Latin}+/gu, letters => letters.toUpperCase())

/** Break a name into this many lines with the longest as short as it can be.
 * "Grand Canyon · The Lost Spillway" breaks at the dot, which then goes. */
function breakInto(count: number, words: readonly string[], width: (text: string) => number) {
  let best: { lines: string[]; longest: number; cost: number } | undefined
  const walk = (from: number, lines: string[], cost: number) => {
    const left = count - lines.length
    if (left === 1) {
      const all = [...lines, words.slice(from).join(' ')].map(line => line.replace(/^[·•]\s*|\s*[·•]$/g, ''))
      const longest = Math.max(...all.map(width)), total = longest * cost
      if (!best || total < best.cost) best = { lines: all, longest, cost: total }
      return
    }
    for (let at = from + 1; at <= words.length - left + 1; at++) {
      const dotted = /^[·•]$/.test(words[at] ?? '') || /^[·•]$/.test(words[at - 1]!)
      walk(at, [...lines, words.slice(from, at).join(' ')], cost * (dotted ? 0.8 : 1))
    }
  }
  walk(0, [], 1)
  return best!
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

/** Set a name as large as the room allows, on as few lines as look right. */
export function fitName(name: string, em: (text: string) => number, { width, height, size, leading, lines: most }: FitRules): Fitted {
  const words = name.trim().split(/\s+/)
  let best: Fitted | undefined, score = 0
  for (let count = 1; count <= Math.min(most, words.length); count++) {
    const { lines, longest } = breakInto(count, words, em)
    const fitted = Math.min(size, width / Math.max(longest, 0.01), height / (count * leading))
    // One more line has to earn its place with clearly larger letters.
    const worth = fitted * 0.84 ** (count - 1)
    if (worth > score) {
      score = worth
      best = { rows: lines.map(text => ({ text, width: em(text) * fitted })), wide: longest * fitted, size: fitted }
    }
  }
  return best!
}

/** Ems that spaced letters take. */
export function spacedWidth(text: string, face: Face, spacing: number, ruler: Ruler) {
  const letters = [...text]
  return letters.reduce((sum, letter) => sum + ruler(letter, face), 0) + spacing * Math.max(0, letters.length - 1)
}
