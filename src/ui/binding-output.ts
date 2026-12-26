import { nothing, svg } from 'lit'
import { label, response, slider, type Shape, type Target } from '../controls/bindings'
import type { Settings } from '../sim/settings'
import { targetLabel } from './input-routing'

/** Use the same disambiguated slider names and custom macro titles as Sens0R. */
export function outputName(target: Target, base?: Settings) {
  const key = slider(target)
  return key && base ? (target[0] === '+' ? 'Increase ' : 'Decrease ') + targetLabel(base, key) : label(target)
}

const curves = {
  Linear: 'M2 34 L62 2',
  Early: 'M2 34 Q32 2 62 2',
  Late: 'M2 34 Q32 34 62 2',
  'S-curve': 'M2 34 C22 34 42 2 62 2',
  Gate: 'M2 34 H32 V2 H62',
}
export function curve(shape: Shape, level: number) {
  return svg`<svg class="curve" viewBox="0 0 64 36" aria-hidden="true">
    <path class="grid" d="M2 2V34H62M32 2V34M2 18H62"/>
    <path class="line" d=${curves[shape]}/>
    ${level ? svg`<circle cx=${2+level*60} cy=${34-32*response(shape,level)} r="4"/>` : nothing}
  </svg>`
}
