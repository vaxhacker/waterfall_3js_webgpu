import type { Desktop } from '@waterfallsim/studio/scene/desktops'

/** The CSS pointers that get a picture. build/styles.mjs sends every
 * `cursor` in the stylesheets through the matching --cursor-* property. */
const kinds = [
  'default', 'pointer', 'text', 'move', 'grab', 'grabbing', 'crosshair', 'not-allowed',
  'ew-resize', 'ns-resize', 'nwse-resize', 'nesw-resize',
] as const
type Kind = (typeof kinds)[number]
type Inks = { fill: string; line: string }
type Art = { art: string; x: number; y: number }
type Shape = { rows: string[]; x: number; y: number }

// Fill . and inner line X. The outline around the fill is worked out.
const shape = (x: number, y: number, art: string): Shape => ({ x, y, rows: art.split('\n').slice(1) })
const turn = ({ rows, x, y }: Shape): Shape => ({
  x: y, y: x,
  rows: Array.from({ length: Math.max(...rows.map((r) => r.length)) }, (_, i) => rows.map((r) => r[i] ?? ' ').join('')),
})
const mirror = ({ rows, x, y }: Shape): Shape => {
  const width = Math.max(...rows.map((r) => r.length))
  return { x: width - 1 - x, y, rows: rows.map((r) => [...r.padEnd(width)].reverse().join('')) }
}

const across = shape(9, 3, `
   .           .
  ..           ..
 ...           ...
...................
 ...           ...
  ..           ..
   .           .`)
const slant = shape(6, 6, `
.......
......
.....
......
.......
.. ....
.   ....
     ....   .
      .... ..
       .......
        ......
         .....
        ......
       .......`)
const fine: Record<Kind, Shape> = {
  default: shape(0, 0, `
.
..
...
....
.....
......
.......
........
.........
..........
......
... ...
..  ...
.    ...
     ...
      ...
      ...`),
  pointer: shape(5, 0, `
    ..
    ..
    ..
    ..
    ..
    ..X..
    ..X..X..
    ..X..X..X.
..  ..X..X..X..
... ..X..X..X..
 ..............
  .............
  .............
   ............
   ............
    ..........
    ..........
     ........
     ........`),
  text: shape(3, 8, `
... ...
   .
   .
   .
   .
   .
   .
   .
   .
   .
   .
   .
   .
   .
   .
... ...`),
  move: shape(9, 9, `
         .
        ...
       .....
         .
         .
         .
         .
  .      .      .
 ..      .      ..
...................
 ..      .      ..
  .      .      .
         .
         .
         .
         .
       .....
        ...
         .`),
  grab: shape(7, 7, `
      ..
  .. X..X..
  ..X..X..X
  ..X..X..X..
   ..X..X..X..
   ..X..X..X..
.. ..X..X..X..
...X..........
 .............
 .............
  ...........
  ...........
   .........
    .......
    .......`),
  grabbing: shape(6, 5, `
  .. .. ..
 ..X..X..X..
 ..X..X..X..
 ...........
............
............
............
 ..........
  .........
   .......
   .......`),
  crosshair: shape(8, 8, `
        .
        .
        .
        .
        .
        .

        .
...... ... ......
        .

        .
        .
        .
        .
        .
        .`),
  'not-allowed': shape(8, 8, `
     .......
   ...........
  ....     ....
 ....       ...
 .....       ...
... ...      ...
..   ...      ..
..    ...     ..
..     ...    ..
..      ...   ..
..       ...  ..
...       ... ..
 ...       .....
 ...        ....
  ....     ....
   ...........
     .......`),
  'ew-resize': across,
  'ns-resize': turn(across),
  'nwse-resize': slant,
  'nesw-resize': mirror(slant),
}

// The machines with big pixels. Each dot here is two screen pixels wide.
const bigAcross = shape(6, 2, `
  .       .
 ..       ..
.............
 ..       ..
  .       .`)
const bigSlant = shape(4, 4, `
....
...
....
. ...
   ...
    ... .
     ....
      ...
     ....`)
const big: Record<Kind, Shape> = {
  default: shape(0, 0, `
.
..
...
....
.....
......
.......
....
. ..
   ..
   ..`),
  pointer: shape(3, 0, `
   .
   .
   .
   .X.
   .X.X.
.  .X.X.X.
.. .X.X.X.
 .........
 .........
  .......
  .......
   .....`),
  text: shape(2, 5, `
.. ..
  .
  .
  .
  .
  .
  .
  .
  .
.. ..`),
  move: shape(6, 6, `
      .
     ...
      .
      .
      .
 .    .    .
.............
 .    .    .
      .
      .
      .
     ...
      .`),
  grab: shape(5, 5, `
   . .
 .X.X.X.
 .X.X.X.
 .X.X.X.X.
 .X.X.X.X.
.X........
..........
 .........
  .......
   .....
   .....`),
  grabbing: shape(4, 3, `
 . . . .
 .X.X.X.
.........
.........
 .......
  .....
  .....`),
  crosshair: shape(5, 5, `
     .
     .
     .
     .

.... . ....

     .
     .
     .
     .`),
  'not-allowed': shape(5, 5, `
   .....
  .     .
 ...     .
.  ..     .
.   ..    .
.    ..   .
.     ..  .
.      .. .
 .      ..
  .     .
   .....`),
  'ew-resize': bigAcross,
  'ns-resize': turn(bigAcross),
  'nwse-resize': bigSlant,
  'nesw-resize': mirror(bigSlant),
}
/** DOS programs in text mode moved a block the size of one letter. */
const block = shape(2, 4, Array(9).fill('\n.....').join(''))

function pixels({ rows, x, y }: Shape, { fill, line }: Inks, scale: number): Art {
  const height = rows.length, width = Math.max(...rows.map((r) => r.length))
  const at = (c: number, r: number) => rows[r]?.[c] ?? ' '
  let inside = '', outside = ''
  const dot = (c: number, r: number) => `M${(c + 1) * scale} ${(r + 1) * scale}h${scale}v${scale}h-${scale}z`
  for (let r = -1; r <= height; r++)
    for (let c = -1; c <= width; c++) {
      if (at(c, r) === '.') inside += dot(c, r)
      else if (at(c, r) === 'X' || [at(c - 1, r), at(c + 1, r), at(c, r - 1), at(c, r + 1)].includes('.')) outside += dot(c, r)
    }
  return {
    x: Math.floor((x + 1.5) * scale), y: Math.floor((y + 1.5) * scale),
    art: `<g shape-rendering="crispEdges"><path fill="${line}" d="${outside}"/><path fill="${fill}" d="${inside}"/></g>`,
  }
}

const hand = 'M11 17V5.5a2 2 0 0 1 4 0V13a1.9 1.9 0 0 1 3.7 0v.8a1.9 1.9 0 0 1 3.6 0v1a1.8 1.8 0 0 1 3.5 0V21c0 5-2.8 8-7.3 8-3.7 0-5.7-1.6-7.4-4.6L7.3 19.200c-1-2 1.5-3.4 2.7-1.800z'
const palm = 'M9.5 19l-1.8-7.500a1.8 1.8 0 0 1 3.5-.9L12.4 15V6.800a1.9 1.9 0 0 1 3.8 0V6a1.9 1.9 0 0 1 3.8 0v2a1.8 1.8 0 0 1 3.6 0V20c0 5-2.6 8-7 8-3.6 0-5.6-1.5-7.3-4.400L5.5 18.500c-.9-2 1.5-3.2 2.7-1.700z'
const fist = 'M9 17v-3.500a1.9 1.9 0 0 1 3.6-.9 1.9 1.9 0 0 1 3.7-.4 1.9 1.9 0 0 1 3.7.4 1.8 1.8 0 0 1 3.5.9V20c0 5-2.6 7.5-7 7.5-4.7 0-8-3-8-7.5 0-1.7.1-2.5.5-3z'
const solid: Partial<Record<Kind, readonly [number, number, string, string?]>> = {
  default: [5, 3, 'M5 3v20l4.7-4.4 3.3 7.5 3.5-1.5-3.3-7.400h6.600z'],
  pointer: [13, 4, hand, 'M15 13v3.500M18.7 13.800v3M22.3 14.800v2.5'],
  grab: [15, 15, palm, 'M16.2 7v7M20 8v6'],
  grabbing: [15, 17, fist, 'M12.6 13v2.500M16.3 12.600v2.900M20 13v2.5'],
}
const strokes: Partial<Record<Kind, string>> = {
  text: 'M12 6q4 0 4 3.500v13q0 3.5-4 3.500M20 6q-4 0-4 3.500M20 26q-4 0-4-3.5',
  move: 'M16 5v22M5 16h22M13 8l3-3 3 3M13 24l3 3 3-3M8 13l-3 3 3 3M24 13l3 3-3 3',
  crosshair: 'M16 5v8M16 19v8M5 16h8M19 16h8M16 16h.01',
  'not-allowed': 'M7 16a9 9 0 1 0 18 0a9 9 0 1 0-18 0M9.7 9.700l12.6 12.6',
  'ew-resize': 'M5 16h22M10 11l-5 5 5 5M22 11l5 5-5 5',
  'ns-resize': 'M16 5v22M11 10l5-5 5 5M11 22l5 5 5-5',
  'nwse-resize': 'M8 8l16 16M8 15V8h7M24 17v7h-7',
  'nesw-resize': 'M24 8L8 24M17 8h7v7M8 17v7h7',
}

/** Smooth lines. Solid shapes have an outline; the thin ones are one line
 * with a wider one behind it. `halo` adds a dark edge around light lines. */
function smooth(kind: Kind, { fill, line }: Inks, halo = ''): Art {
  const round = 'stroke-linecap="round" stroke-linejoin="round"'
  const body = solid[kind]
  if (body) {
    const [x, y, d, inner] = body
    return {
      x, y, art: `<g ${round}>${halo && `<path fill="none" stroke="${halo}" stroke-width="4" d="${d}"/>`}` +
        `<path fill="${fill}" stroke="${line}" stroke-width="1.5" d="${d}"/>` +
        `${inner ? `<path fill="none" stroke="${line}" stroke-width="1.2" d="${inner}"/>` : ''}</g>`,
    }
  }
  const d = strokes[kind]
  const [under, over] = halo ? [halo, line] : [line, fill]
  return {
    x: 16, y: 16, art: `<g fill="none" ${round}><path stroke="${under}" stroke-width="4.5" d="${d}"/>` +
      `<path stroke="${over}" stroke-width="2" d="${d}"/></g>`,
  }
}

const light = { fill: '#fff', line: '#000' }
const dark = { fill: '#000', line: '#fff' }
const hands = new Set<Kind>(['pointer', 'grab', 'grabbing'])

function draw(kind: Kind, desktop: Desktop | undefined, accent: string): Art {
  switch (desktop?.chrome) {
    // The glass look: the hourglass's lines and glass, the accent on a hand.
    case undefined:
      return smooth(kind, { fill: '#031419d0', line: hands.has(kind) ? accent : '#fff' }, '#031419')
    case 'luna':
    case 'aero':
    case 'metro':
    case 'fluent': return smooth(kind, light)
    case 'aqua':
    case 'brushed':
    case 'dark': return smooth(kind, hands.has(kind) ? light : dark)
    case 'win1':
    case 'win2':
    case 'win3':
    case 'classic': return pixels(fine[kind], light, 1)
    case 'dos': return kind === 'default' ? pixels(block, { fill: '#aaa', line: '#000' }, 2)
      : pixels(big[kind], { fill: accent, line: '#000' }, 2)
    case 'workbench': return pixels(big[kind], { fill: '#e0401c', line: '#000' }, 2)
    case 'geos': return pixels(big[kind], { fill: '#40318d', line: '#fff' }, 2)
    case 'irix': return pixels(fine[kind], { fill: '#d8101c', line: '#fff' }, 1)
    default: return pixels(fine[kind], hands.has(kind) ? light : dark, 1)
  }
}

const made = new Map<string, Record<string, string>>()

/** Mouse pointers in the style of the chosen interface. */
export function pointerTokens(desktop: Desktop | undefined, accent: string) {
  // Only the glass look and DOS take the accent color.
  const key = !desktop || desktop.chrome === 'dos' ? (desktop?.chrome ?? '') + accent : desktop.chrome
  let tokens = made.get(key)
  if (!tokens) {
    tokens = {}
    for (const kind of kinds) {
      const { art, x, y } = draw(kind, desktop, accent)
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${art}</svg>`
      tokens['cursor-' + kind] = `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${kind}`
    }
    // Dragging the accent slider passes many colors.
    if (made.size > 60) made.clear()
    made.set(key, tokens)
  }
  return tokens
}
