import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { svg } from 'lit'
import { crust } from '@waterfallsim/studio/ui/crust'

/** Heavy letters, 40 high, each at its place along the line. */
const curve = 'M25 13H15.5Q15.5 8 12.5 8Q10 8 10 10.7C10 15.8 26 15.3 26 28Q26 40 13 40Q0 40 0 26H10Q10 32 13.2 32Q16 32 16 29C16 23 0 24.4 0 11.7Q0 0 12.7 0Q25 0 25 13Z'
const letters = [
  [0, 'M0 40V0H13L17 16L21 0H34V40H25V17L20 35H14L9 17V40Z'],
  [37, 'M0 15Q0 0 14 0T28 15V25Q28 40 14 40T0 25ZM10 13V27Q10 32 14 32T18 27V13Q18 8 14 8T10 13Z'],
  [67, curve],
  [95.5, curve],
] as const
const plates = crust(122, 40, { size: 6, seed: 'pelt' }).map(({ path }) => path).join('')

/** The name of the app as a crust of lichen: letters split into plates. */
export const peltWord = svg`<svg viewBox="0 0 121.5 40" role="img" aria-label=${appTitles.pelt}>
  <defs>
    <clipPath id="letters">${letters.map(([x, d]) => svg`<path transform=${`translate(${x} 0)`} clip-rule="evenodd" d=${d}/>`)}</clipPath>
    <linearGradient id="growth" gradientUnits="userSpaceOnUse" x2="121">
      <stop stop-color="#8fb23f"/><stop offset=".42" stop-color="#bdd062"/><stop offset=".68" stop-color="#d6cf62"/><stop offset=".86" stop-color="#efa53c"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#letters)"><path class="cracks" fill="#10140d" d="M0 0H122V40H0Z"/><path fill="url(#growth)" d=${plates}/></g>
</svg>`
