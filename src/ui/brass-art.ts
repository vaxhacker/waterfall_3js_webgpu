import { svg, type SVGTemplateResult } from 'lit'

/** Vector stock for brass and glass instruments. Put `brassDefs` in the
 * element that draws: gradient names are private to a shadow root. */
export type Art = SVGTemplateResult | readonly SVGTemplateResult[] | string

type Stop = readonly [offset: number, color: string, opacity?: number]
const stops = (list: readonly Stop[]) =>
  list.map(([offset, color, opacity = 1]) => svg`<stop offset=${offset} stop-color=${color} stop-opacity=${opacity}/>`)

const tube: readonly Stop[] = [
  [0, '#51301b'], [0.08, '#b77c3f'], [0.19, '#e9c485'], [0.24, '#fff3c7'], [0.31, '#efcf92'], [0.5, '#b78146'],
  [0.61, '#926034'], [0.74, '#503121'], [0.88, '#ad743e'], [0.95, '#eac085'], [1, '#6f4228'],
]
const bevel: readonly Stop[] = [
  [0, '#fff6db'], [0.18, '#d8ae6f'], [0.37, '#8a582d'], [0.57, '#5c371e'], [0.78, '#d8a35f'], [0.9, '#f7db9e'], [1, '#976538'],
]
/** gold: a turned tube, lit across. joint: the same lying down. rim: a
 * bevelled edge. face and lens: a dark dial and its glass. */
export const brassDefs = svg`
  <linearGradient id="gold">${stops(tube)}</linearGradient>
  <linearGradient id="joint" x2="0" y2="1">${stops(tube)}</linearGradient>
  <linearGradient id="rim" x1="20%" x2="80%" y2="100%">${stops(bevel)}</linearGradient>
  <linearGradient id="ivory" x2=".2" y2="1">${stops([[0, '#fffef7'], [0.4, '#ffefc7'], [0.9, '#d8af6e'], [1, '#f3d293']])}</linearGradient>
  <radialGradient id="violet" cx="42%" cy="27%" r="78%">${stops([[0, '#f3dfff'], [0.26, '#bd88fa'], [0.61, '#873bd0'], [0.79, '#511687'], [0.94, '#a65aed'], [1, '#592571']])}</radialGradient>
  <radialGradient id="face" cy=".32" cx=".4" r=".69">${stops([[0, '#332c3a'], [0.65, '#1c1920'], [0.91, '#100e15'], [1, '#08070c']])}</radialGradient>
  <linearGradient id="lens" x1=".5" x2=".74" y2=".89">${stops([[0, '#f7e3d4', 0.21], [0.18, '#e9ddff', 0.06], [0.56, '#d5d2fb', 0], [1, '#fef5ff', 0.05]])}</linearGradient>`

/** Light of one color: a soft glow and a glass bead. */
export const glowDefs = (hue: string) => svg`
  <radialGradient id="glow">${stops([[0, hue, 0.78], [1, hue, 0]])}</radialGradient>
  <radialGradient id="bead" cx="37%" cy="24%" r=".81">${stops([[0, '#fffcf4'], [0.32, hue], [0.72, hue, 0.39], [0.88, hue, 0.68], [1, '#1e1523']])}</radialGradient>`

export const line = (d: string, color: string, width = 1, turn = '', dash = '') => svg`<path fill="none" stroke=${color}
  stroke-width=${width} stroke-linecap="round" stroke-linejoin="round" stroke-dasharray=${dash || 'none'} transform=${turn} d=${d}/>`
export const dot = (x: number, y: number, r: number, fill = 'none', edge = 'none', width = 1) =>
  svg`<circle cx=${x} cy=${y} r=${r} fill=${fill} stroke=${edge} stroke-width=${width}/>`
export const spark = (x: number, y: number, size: number, color = 'currentColor') => svg`<path fill=${color}
  transform=${`translate(${x} ${y}) scale(${size})`} d="M0-1Q.085-.09 .82 0Q.085.09 0 1Q-.085.09-.82 0Q-.085-.09 0-1Z"/>`
export const times = <T>(count: number, draw: (i: number) => T) => Array.from({ length: count }, (_, i) => draw(i))
