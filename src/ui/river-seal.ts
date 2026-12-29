import { LitElement, svg } from 'lit'
import { dice, type Point } from '@waterfallsim/studio/ui/plate-brush'
import styles from './styles/river-seal.css'

const blue = '#143e34', paper = '#fff9e9'
const d = (points: readonly Point[]) => 'M' + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')
/** The woodcut lines come from the same dice every time. */
const cut = (() => {
  const { rand } = dice(2020)
  const strokes = (many: number, draw: () => Point[]) => Array.from({ length: many }, () => d(draw())).join('')
  const mountain = Array.from({ length: 30 }, () => {
    const x = rand(10, 34), y = 12 + Math.abs(22 - x) * .65
    return svg`<path stroke=${x < 23 ? blue : paper} stroke-width=".42" d=${d([[x, y], [x - 3, y + rand(1.5, 5)]])}/>`
  })
  const left = strokes(43, () => { const x = rand(1, 18), y = rand(26, 37); return [[x, y], [x + rand(1, 5), y - .65]] })
  const right = strokes(16, () => { const x = rand(29, 45), y = rand(22, 28); return [[x, y], [x + rand(1, 4), y - .64]] })
  const pines = ([[7, 31, 13], [11, 30, 24], [16, 27, 14], [39, 22, 9], [44, 26, 16], [48, 31, 13]] as const).map(([x, y, h]) => {
    const boughs = Array.from({ length: 6 }, (_, j) => {
      const v = (j + 1) / 7, w = (v * .144 + .05) * h, Y = y - h + h * v
      return d([[x, Y - h * .22], [x - w, Y], [x, Y - h * .056], [x + w, Y + .72]]) + 'Z'
    }).join('')
    return svg`<path fill=${blue} stroke=${blue} d=${`M${x} ${y}V${y - h}` + boughs} stroke-width=".6"/>`
  })
  return { mountain, left, right, pines }
})()

/** The river's engraved oval, printed beside its name. */
export class RiverSeal extends LitElement {
  static override styles = styles
  protected override render() {
    return svg`<svg viewBox="0 0 53 43" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round" fill="none">
      <clipPath id="oval"><ellipse cx="26.5" cy="21.5" rx="24.4" ry="18.85"/></clipPath>
      <ellipse cx="26.5" cy="21.5" rx="25.8" ry="20.2" fill=${paper} stroke=${blue} stroke-width=".75"/>
      <ellipse cx="26.5" cy="21.5" rx="24.4" ry="18.85" stroke=${blue} stroke-width="1.1"/>
      <g clip-path="url(#oval)">
        <path stroke="#4d7164" stroke-width=".28" d=${Array.from({ length: 8 }, (_, i) => `M1 ${4 + i * 1.86}H53`).join('')}/>
        <circle cx="34" cy="10.7" r="4.4" fill="#bc4726" stroke=${paper}/>
        <path fill=${blue} d="M1 18 9 10 13 14 23 6 29 13 32 12 37 17 40 15 52 19 54 29 1 30Z"/>
        <path fill=${paper} d="M11 17.8 23 6 21 12 14 19 19 16 9 22ZM23 6 27 11 26 12.3 24 10.5 23.5 13.4 22.4 11 24 9.9ZM26 16 32.5 11.3 34.5 13.5 32 12.7 31 16 29 14Z"/>
        ${cut.mountain}
        <path fill=${blue} stroke=${paper} stroke-width=".68" d="M0 21Q10 14 21 18T53 14V44H0Z"/>
        <path fill=${paper} d="M25 19C42 21 28 22 24 23C12 26 42 26 42 31Q42 36 18 42L7 38C42 31 33 30 21 27C2 23 40 21 25 19Z"/>
        <path stroke=${paper} stroke-width=".5" d=${cut.left + cut.right}/>
        <path stroke=${blue} stroke-width=".46" d=${Array.from({ length: 6 }, (_, i) =>
          `M${24 + i * .6} ${31 + i * .82}L${30 + i * .94} ${30 + i * .72}`).join('')}/>
        ${cut.pines}
      </g>
    </svg>`
  }
}
customElements.define('river-seal', RiverSeal)
