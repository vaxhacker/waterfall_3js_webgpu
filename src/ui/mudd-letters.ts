/**
 * The lettering of Mr. MUDD: solid shapes with one thin cut in each, 100 high.
 * The M is two domes of mud side by side.
 */
import { svg } from 'lit'

/** A cut with round ends, as part of an even-odd path. */
const cut = (x: number, from: number, to: number, half = 3.6) =>
  `M${x - half} ${from}a${half} ${half} 0 0 1 ${2 * half} 0V${to}a${half} ${half} 0 0 1 ${-2 * half} 0Z`
/** The same, open at the foot of the letter or at its top. */
const slit = (x: number, from: number, to = 101, half = 3.6) => `M${x - half} ${from}a${half} ${half} 0 0 1 ${2 * half} 0V${to}H${x - half}Z`
const notch = (x: number, to: number, half = 3.6) => `M${x - half} -1V${to}a${half} ${half} 0 0 0 ${2 * half} 0V-1Z`

const letters = {
  M: { width: 124, path: `M0 100V31A31 31 0 0 1 62 31A31 31 0 0 1 124 31V100Z${slit(31, 47)}${slit(93, 47)}` },
  U: { width: 94, path: `M0 0H94V53A47 47 0 0 1 0 53Z${notch(47, 53)}` },
  D: { width: 88, path: `M0 0H38A50 50 0 0 1 38 100H0Z${cut(39, 32, 68)}` },
  r: { width: 50, path: 'M0 100V64A34 34 0 0 1 34 30H50V60H42A12 12 0 0 0 30 72V100Z' },
  '.': { width: 28, path: 'M0 86A14 14 0 0 1 28 86A14 14 0 0 1 0 86Z' },
  B: { width: 80, path: `M0 0H48A25 25 0 0 1 64 45A28 28 0 0 1 52 100H0Z${cut(35, 19, 31)}${cut(35, 65, 79)}` },
  O: { width: 100, path: `M0 50A50 50 0 0 1 100 50A50 50 0 0 1 0 50Z${cut(50, 32, 68)}` },
  I: { width: 32, path: 'M0 0H32V100H0Z' },
  L: { width: 70, path: 'M0 0H33V67H70V100H33A33 33 0 0 1 0 67Z' },
} as const
type Letter = keyof typeof letters

/** Letters in a row, and how far they reach. */
function row(word: readonly Letter[], gap: number) {
  let x = 0
  const placed = word.map((name) => {
    const at = x
    x += letters[name].width + gap
    return svg`<path fill-rule="evenodd" transform=${`translate(${at} 0)`} d=${letters[name].path}/>`
  })
  return { placed, width: x - gap }
}
const mister = row(['M', 'r', '.'], 7), mudd = row(['M', 'U', 'D', 'D'], 7), small = .5
const start = small * mister.width + 13
/** The name of the app. Mr. hangs from the top of the big letters. */
export const muddMark = svg`<svg viewBox=${`0 0 ${start + mudd.width} 100`} aria-hidden="true">
  <g transform=${`scale(${small})`}>${mister.placed}</g><g transform=${`translate(${start} 0)`}>${mudd.placed}</g></svg>`

const boil = row(['B', 'O', 'I', 'L'], 8)
export const boilWord = svg`<svg viewBox=${`0 0 ${boil.width} 100`} aria-hidden="true">${boil.placed}</svg>`
