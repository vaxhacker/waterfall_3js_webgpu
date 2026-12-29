import { html, LitElement } from 'lit'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { floodBands, floodLevel, floodLimit, floodLow, floodRecipes, floodSpacing } from '@waterfallsim/studio/scene/flood-memory'
import { poolStage } from '@waterfallsim/studio/scene/ripples'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/flood.css'

export type FloodMonitor = Pick<Simulation, 'time' | 'floodMemory'>

export const floodBank = {
  title: 'Flood',
  fields: ['floodEnabled'],
  recipes: floodRecipes,
  instant: true,
} satisfies ParameterBankSpec

// Both sides of the hydrograph have fixed axes. Animating the current
// water level never moves the sliders below it.
export class FloodGauge extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false },
    monitor: { attribute: false },
    paused: { type: Boolean },
  }
  declare settings: Settings
  declare monitor?: FloodMonitor
  declare paused?: boolean

  constructor() {
    super()
    new VisibleMeter(this, 100, () => !!this.monitor && !this.paused)
  }

  protected override render() {
    const s = this.settings
    const time = this.monitor?.time ?? 0
    const current = poolStage(s, time)
    const phase = (time / s.floodPeriod) % 1
    const point = (height: number) => 66 - 32 * height
    const curve = Array.from({ length: 61 }, (_, i) => {
      const height = floodLevel(s, s.floodPeriod * i / 60)
      return (i ? 'L' : 'M') + (i * 3 + 7) + ' ' + point(height).toFixed(2)
    }).join('')
    const bands = this.monitor?.floodMemory.bands
    const profile = (side: number) => {
      const start = 199 + side * 25
      let path = 'M' + start + ' ' + point(floodLow)
      for (let i = 0; i < floodBands; i++) {
        const weight = bands?.[i * 2 + side] ?? 0
        path += 'L' + (start + 19 * weight).toFixed(2) + ' ' + point(floodLow + i * floodSpacing).toFixed(2)
      }
      return path + 'H' + start + 'Z'
    }
    const cursor = 7 + phase * 180
    return html`<figure data-tip="One rise and fall over time. The dot includes the tide. Wider bars show more water left in the exposed stone or in crevices at that height.">
      <figcaption>Waterline <span>↑ ${floodLimit(s).toFixed(2)} m</span><output>${current.toFixed(2)} m</output></figcaption>
      <svg viewBox="0 0 250 80" role="img" aria-label="Stage over one cycle, exposed and sheltered water retention">
        <path class="grid" d="M7 2H243M7 34H243M7 66H243M52 2V76M97 2V76M142 2V76M192 2V76"/>
        <path class="cycle" d=${curve}/>
        <path class="cursor" d=${'M' + cursor + ' 3V76'}/>
        <circle cx=${cursor} cy=${point(current)} r="3.6"/>
        <path class="open" d=${profile(0)}/>
        <path class="pocket" d=${profile(1)}/>
      </svg>
      <footer><span>${s.floodPeriod.toFixed(1)} s</span><span>Exposed</span><span>Crevices</span></footer>
    </figure>`
  }
}
customElements.define('flood-gauge', FloodGauge)
