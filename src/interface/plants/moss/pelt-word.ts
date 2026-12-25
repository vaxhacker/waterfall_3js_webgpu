import { svg } from 'lit'
import { crust } from './crust'

/** Heavy letters, 40 high, each at its place along the line. */
const letters = [
  [0, 'M0 0H17Q29 0 29 13.5T17 27H11V40H0ZM11 8.5V18.5H15.5Q19 18.5 19 13.5T15.5 8.5Z'],
  [34, 'M0 0H25V9H11V15.5H23V24.5H11V31H25V40H0Z'],
  [64, 'M0 0H11V31H25V40H0Z'],
  [90.5, 'M0 0H31V9.5H21V40H10V9.5H0Z'],
] as const
const plates = crust(122, 40, { size: 6, seed: 'pelt' }).map(({ path }) => path).join('')

/** The name of the app as a crust of lichen: letters split into plates. */
export const peltWord = svg`<svg viewBox="0 0 121.5 40" role="img" aria-label="PELT">
  <defs>
    <clipPath id="letters">${letters.map(([x, d]) => svg`<path transform=${`translate(${x} 0)`} clip-rule="evenodd" d=${d}/>`)}</clipPath>
    <linearGradient id="growth" gradientUnits="userSpaceOnUse" x2="121">
      <stop stop-color="#8fb23f"/><stop offset=".42" stop-color="#bdd062"/><stop offset=".68" stop-color="#d6cf62"/><stop offset=".86" stop-color="#efa53c"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#letters)"><path class="cracks" fill="#10140d" d="M0 0H122V40H0Z"/><path fill="url(#growth)" d=${plates}/></g>
</svg>`
