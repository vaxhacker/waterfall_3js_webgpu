import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { svg } from 'lit'
import { starPath } from '@waterfallsim/studio/ui/round-parts'

// Drawn letters on a 36 unit cap line, with a star and one orbit in the O.
const R = 'M1 0H14C30 0 30 17 16.2 18.3C22 20.2 23.5 34.7 30 35V36H26C17 36 17.3 18.9 11.4 18.9H9V31Q9 35 13 35V36H0V35Q4 35 4 31V5Q4 1.1 1 1ZM9 1.3V17.5H12C23.4 17.5 23.2 1.3 13 1.3Z'
const O = 'M18 0C-5 0-5 38 18 38S41 0 18 0ZM18 1.4C34 1.4 33 36.6 18 36.6S2 1.4 18 1.4Z'
const E = 'M0 0H23L23.6 8H22.6Q21 1.5 16 1.5H9V16.8H14Q19 16.8 19 11.5H20V23.7H19Q19 18.3 14 18.3H9V31Q9 34.4 12 34.4H17Q23 34.4 25 27H26L24 36H0V35Q4 35 4 31V5Q4 1 0 1Z'
const Y = 'M0 0H14V1Q9.5 1 11 4L19 18L26 5Q28.5 1 23 1V0H34V1Q30.5 1 28 5L19.8 20V31Q19.8 35 24 35V36H10V35Q15 35 15 31V20L6 5Q3.5 1 0 1Z'
const letters = [[R, 46], [R, 78], [E, 110], [R, 140], [Y, 168]] as const

export const wordmark = svg`<svg class="wordmark" viewBox="-10 -6 214 50" role="img" aria-label=${appTitles.orrery} fill="#fff3d5" fill-rule="evenodd">
  <path d=${O} transform="translate(-3 -4) scale(1.16)"/>${letters.map(([d, x]) => svg`<path d=${d} transform=${`translate(${x} 3) scale(.97 .93)`}/>`)}
  <path d=${starPath} transform="translate(18 18) scale(1.1)" fill="#ebc987"/>
  <path d="M-8 30Q-7 26 8 20M27 15Q41 10 40 7Q39 6 32 7M-8 30Q-7 33 7 28L27 20" fill="none" stroke="#ebc987" stroke-width=".95"/></svg>`

// A quiet field of stars, always the same one.
let seed = 121
const random = () => {
  seed = seed * 16807 % 2147483647
  return seed / 2147483647
}
const dots = new Map<string, string>()
for (let i = 0; i < 665; i++) {
  const x = random() * 1100, y = random() * 345, r = .2 + random() ** 4 * .8, dim = random()
  if (y > 265 + Math.abs(550 - x) * .12 || i % 4 === 0 && x < 220) continue
  const kind = `${i % 6 ? '#ddf2ff' : '#ffde9f'} ${r > .7 ? 1.7 : r > .4 ? 1.1 : .6} ${dim > .5 ? .7 : .4}`
  dots.set(kind, (dots.get(kind) ?? '') + `M${x.toFixed(1)} ${y.toFixed(1)}h0`)
}
const bright = [[470, 149, 7], [612, 112, 5], [646, 209, 5], [357, 307, 6], [664, 255, 4], [744, 182, 4], [575, 171, 4], [327, 248, 4],
  [252, 114, 5], [811, 86, 5], [861, 193, 6], [387, 106, 4], [760, 273, 4]] as const
/** Stars engraved on the glass of the upper face. */
export const stars = svg`<g fill="none" stroke-linecap="round">${[...dots].map(([kind, d]) => {
    const [color, width, opacity] = kind.split(' ')
    return svg`<path d=${d} stroke=${color} stroke-width=${width} opacity=${opacity}/>`
  })}</g>${bright.map(([x, y, r], i) => svg`<circle cx=${x} cy=${y} r=${r * 2.2} fill="url(#twinkle)"/>
    <path d=${starPath} transform=${`translate(${x} ${y}) scale(${r / 10})`} fill=${i % 3 ? '#e6f8ff' : '#ffe0a8'}/>`)}`
