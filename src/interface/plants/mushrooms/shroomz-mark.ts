import { svg } from 'lit'

/** The strokes of S, H, R, M and Z. The two O are mushrooms. */
const letters = [
  'M25 9Q21 4 14 5Q5 6 6 13Q7 18 15 19Q25 20 25 27Q24 34 14 34Q7 34 4 29', 'M38 5V34M38 20H56M56 5V34',
  'M70 34V5H80Q90 5 90 13Q90 21 80 21H70M80 21L91 34', 'M168 34V6L180 22L192 6V34', 'M206 5H227L205 34H228',
].join('')
const caps = [102, 135].map((x) => `M${x} 20Q${x} 5 ${x + 12.5} 5T${x + 25} 20Q${x + 12.5} 25 ${x} 20Z`).join('')
const stems = [102, 135].map((x) => `M${x + 12.5} 22V34`).join('')
const print = (part: string) => svg`<g class=${part}><path d=${letters}/><path d=${stems}/><path d=${caps}/></g>`
/** Printed three times, each time narrower, as the lettering of the posters was. */
export const shroomzMark = svg`<svg viewBox="-4 -4 240 47" aria-hidden="true">${['halo', 'gap', 'ink'].map(print)}</svg>`
