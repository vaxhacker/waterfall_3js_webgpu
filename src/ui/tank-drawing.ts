import { svg } from 'lit'
import type { ReverbSettings } from '@waterfallsim/studio/scene/reverb-design'

/** The scope and labels describe the requested mix. In a browser without
 * AudioWorklet the impulse is the only response available alongside Area. */
export function visibleTank(s: ReverbSettings) {
  return s.audioArea < 100 && s.audioTankBlend > 0 && typeof AudioWorkletNode !== 'undefined'
    ? Math.round(s.audioTankModel) : 0
}

/** Schematic badges for the wet response selector. No sound or meter. */
export function tankDrawing(model: number) {
  const paths = (count: number, path: (i: number) => string) =>
    Array.from({ length: count }, (_, i) => svg`<path d=${path(i)}/>`)
  const drawing = () => {
    switch (model) {
      case 1: return svg`
        <path d="M8 30L65 5L122 30V47H8Z"/>
        ${paths(5, i => `M${17 + i * 9} 47V${31 + i * 2}L65 ${11 + i * 6}L${113 - i * 9} ${31 + i * 2}V47`)}
        ${paths(8, i => `M${12 + i * 15} 52h5`)}`
      case 2: return svg`<rect x="8" y="7" width="114" height="44" rx="3"/>
        ${paths(7, i => `M14 ${11 + 6 * i}Q39 ${53 - 6 * i} 65 ${11 + 6 * i}T116 ${11 + 6 * i}`)}
        <circle cx="50" cy="31" r="4" fill="currentColor"/>
        <circle cx="103" cy="37" r="3"/><circle cx="28" cy="16" r="3"/>`
      case 3: return svg`<path d="M6 7H12V51H6M124 7H118V51H124"/>
        ${paths(3, i => `M12 ${13 + i * 16}h6` + 'q7 -14 5 0t5 0'.repeat(9) + 'h10')}`
      case 4: return svg`<path d="M8 49H122M8 46L37 9H91L103 46M102 9V45" stroke-dasharray="4 2"/>
        ${paths(29, i => `M${11 + i * 3.2} 45v-${Math.min(36, 3.8 * i, 7 * (29 - i)) * (.8 + .2 * Math.cos(i * 7))}`)}`
      default: return svg`<path d="M6 30H124"/>
        ${paths(38, i => {
          const a = 23 * Math.exp(-i * .065) * (.6 + .4 * Math.cos(2.5 * i))
          return `M${9 + i * 3} ${30 - a}v${2 * a}`
        })}`
    }
  }
  return svg`<svg viewBox="0 0 130 58" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"
    stroke-linecap="round" aria-hidden="true">${drawing()}</svg>`
}
