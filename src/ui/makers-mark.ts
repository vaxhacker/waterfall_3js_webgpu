import { svg, type TemplateResult } from 'lit'
import { brand } from '../brand'

/** Engraver's capitals drawn as inlay. Heavy stems, hairline serifs, a cap
 * height of ten. Paths keep the mark identical on every system. */
const bar = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`
const hair = .62
const foot = (x: number, w: number) => bar(x, 10 - hair, w, hair)
const cap = (x: number, w: number) => bar(x, 0, w, hair)
const capitals: Readonly<Record<string, readonly [advance: number, path: string]>> = {
  T: [8.4, cap(0, 8.4) + `M0 0h.6l.3 2.6h-.9ZM8.4 0h-.6l-.3 2.6h.9Z` + bar(3.2, 0, 2, 10) + foot(1.9, 4.6)],
  H: [10, bar(1.1, 0, 2, 10) + bar(6.9, 0, 2, 10) + cap(0, 4.2) + cap(5.8, 4.2) + foot(0, 4.2) + foot(5.8, 4.2) + bar(3, 4.6, 4, hair)],
  E: [7.8, bar(1.1, 0, 2, 10) + cap(0, 7) + foot(0, 7.4) + bar(3, 4.6, 2.7, hair) + 'M7 0v2.4h-.5L6 .4ZM7.4 10v-2.7h-.5L6.2 9.6ZM5.8 3.3v3.2h-.5V3.3Z'],
  F: [7.2, bar(1.1, 0, 2, 10) + cap(0, 7) + foot(0, 4.4) + bar(3, 4.7, 2.6, hair) + 'M7 0v2.5h-.5L6 .4ZM5.7 3.4v3.2h-.5V3.4Z'],
  L: [7.4, bar(1.1, 0, 2, 10) + cap(0, 4.2) + foot(0, 7) + 'M7 10V7h-.5l-.7 2.6Z'],
  A: [10, 'M4.5 0h1.1l3.6 10H6.9ZM4.6 .4l.5 1.1L1.8 10h-.7Z' + bar(2.5, 6.3, 4, hair) + foot(0, 3) + foot(5.9, 4.1)],
  W: [14, 'M.8 0h2.3l2.6 8L5.2 10h-.7ZM6.4 0h2.3l2.7 8-.6 2h-.7ZM7.1 1.8l.4 1.2L5.4 9.8l-.4-1.1ZM12.4 .3h.7L10.7 10l-.4-1.2Z' + cap(0, 4) + cap(5.5, 4) + cap(11.2, 2.8)],
  R: [9.2, bar(1.1, 0, 2, 10) + foot(0, 4.2) + 'M0 0H5.2C7.4 0 8.4 1 8.4 2.6S7.4 5.3 5.2 5.3H3V4.7H4.8C5.9 4.7 6.3 4 6.3 2.6S5.9 .6 4.8 .6H0ZM4.5 5.1C6.6 5 7 6 7.3 7.7 7.5 8.9 7.8 9.4 9.2 9.4V10H7.6C5.9 10 5.5 9.2 5.3 7.7 5.1 6.2 4.9 5.5 3.6 5.4Z'],
  C: [9, 'M8 3.3V.2h-.5L7 1C6.4 .3 5.7-.1 4.8-.1 2 -.1 .2 2 .2 5s1.7 5.1 4.6 5.1c2 0 3.3-1.1 3.8-2.9L8 7C7.5 8.6 6.5 9.5 5.1 9.5 3.2 9.5 2.5 7.9 2.5 5S3.2 .5 5 .5C6.5 .5 7.2 1.6 7.4 3.3Z'],
  O: [9.6, 'M4.8-.1C7.6-.1 9.4 2 9.4 5S7.6 10.1 4.8 10.1 .2 8 .2 5 2-.1 4.8-.1ZM4.8 .5C3.1 .5 2.5 2.1 2.5 5S3.1 9.5 4.8 9.5 7.1 7.9 7.1 5 6.5 .5 4.8 .5Z'],
  '.': [2.6, 'M1.2 8a1 1 0 0 1 0 2 1 1 0 0 1 0-2Z'],
  ' ': [4.2, ''],
}

const spacing = 2.1
/** Letters with the distance of each center from the middle of the line. */
function compose(text: string) {
  let x = 0
  const letters = [...text.toUpperCase()].map(letter => {
    const glyph = capitals[letter]
    if (!glyph) throw Error(`The maker's mark has no ${letter}`)
    const [advance, path] = glyph
    const center = x + advance / 2
    x += advance + spacing
    return { path, advance, center }
  })
  const width = x - spacing
  return { width, letters: letters.map(({ path, advance, center }) => ({ path, half: advance / 2, at: center - width / 2 })) }
}
const mark = compose(brand.company)

/** Flat metal with the brush running along the letters. The dark seam is
 * the joint between brass and ebony. The mark has no bevel or shadow. */
export const inlayMetal: TemplateResult = svg`<linearGradient id="inlay" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1.2" y2="10">
  <stop stop-color="#ddc083"/><stop offset=".24" stop-color="#e8d09a"/><stop offset=".4" stop-color="#cfae6c"/>
  <stop offset=".58" stop-color="#dfc388"/><stop offset=".8" stop-color="#c5a25d"/><stop offset="1" stop-color="#d6b777"/>
</linearGradient>`

/** The mark along the lower arc of a ring, upright to a reader. Radius is
 * the baseline and scale sets a cap height of ten times its value. */
export const arcMark = (radius: number, scale: number) => svg`<g class="maker" fill="url(#inlay)" stroke="#080605"
  stroke-width=".34" paint-order="stroke" fill-rule="evenodd">
  ${mark.letters.map(({ path, half, at }) => path ? svg`<path d=${path}
    transform=${`rotate(${(-at * scale / radius * 180 / Math.PI).toFixed(2)}) translate(${(-half * scale).toFixed(2)} ${(radius - 10 * scale).toFixed(2)}) scale(${scale})`}/>` : '')}
</g>`

/** The same mark on a straight rail, centered on x with its top at y. */
export const railMark = (x: number, y: number, scale: number) => svg`<g class="maker" fill="url(#inlay)" stroke="#080605"
  stroke-width=".34" paint-order="stroke" fill-rule="evenodd" transform=${`translate(${x} ${y}) scale(${scale})`}>
  ${mark.letters.map(({ path, half, at }) => path ? svg`<path d=${path} transform=${`translate(${(at - half).toFixed(2)} 0)`}/>` : '')}
</g>`

/** Degrees of arc the mark covers, for the lines that run up to it. */
export const markSpan = (radius: number, scale: number) => mark.width * scale / radius * 180 / Math.PI
