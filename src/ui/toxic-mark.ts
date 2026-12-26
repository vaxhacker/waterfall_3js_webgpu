import { svg } from 'lit'

/** T, O, I and C as pipes. The X is the two feeds crossing: sewage under toxic waste. */
const ink = 'M3 8.500H34M18.500 8.500V44M74 26Q74 44 58 44T42 26T58 8T74 26M133 5V44M177 13.500Q171 8 163 8Q147 8 147 26T163 44Q171 44 177 38.500'
export const toxicMark = svg`<svg viewBox="0 0 182 49" aria-hidden="true"><path class="ink" d=${ink}/>
  <path class="ink" d="M86 4.500L118 45"/><path class="sewage" d="M86 4.500L118 45"/><path class="gap" d="M118 4.500L86 45"/><path class="ink" d="M118 4.500L86 45"/><path class="toxic" d="M118 4.500L86 45"/></svg>`
