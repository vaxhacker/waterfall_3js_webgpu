import { html, svg, type ReactiveControllerHost } from 'lit'
import type { Horse } from '@waterfallsim/studio/graphics/horse-sites'
import type { PlacedHorse } from '@waterfallsim/studio/scene/placed-horses'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { BankMap } from '@waterfallsim/studio/ui/bank-map'
import { choice, Chosen } from '@waterfallsim/studio/ui/chosen'
import styles from '../styles/horse-map.css'
import { paddockOf } from '@waterfallsim/studio/ui/ranch/paddock'

const colors: Record<PlacedHorse['coat'], string> = {
  Bay: '#974422', Black: '#292334', Palomino: '#e0a65c', Grey: '#c6c6c2', Chestnut: '#bf562d',
}
const selection = choice()
export class ChosenHorse extends Chosen {
  constructor(host: ReactiveControllerHost) { super(host, selection) }
}

export class HorseMap extends BankMap<Horse> {
  static override styles = [BankMap.styles, styles]
  protected override readonly names = { setting: 'horses', one: 'horse', all: 'Horses' } as const
  protected override readonly ring = new ChosenHorse(this)
  protected override place(s: Settings, terrain: Terrain) { return paddockOf(s, terrain) }
  protected override placed() {}
  protected override picture() { return html`` }
  protected override words({ coat, stance, heading }: Horse) {
    return { name: `${coat} horse`, label: stance, facing: `${Math.round(heading)}°` }
  }
  protected override room() { return { body: 48, reach: 44 } }
  protected override mark(heading: number, { coat }: Horse) {
    return html`<svg class="animal" viewBox="-24 -24 48 48" aria-hidden="true">
      ${svg`<g transform="rotate(${90 - heading})">
        <path fill="#251923" d="M-11 0 Q-16 -4 -23 3 Q-18 3 -16 4Z"/>
        <path fill=${colors[coat]} d="M-15 0 C-15 -10 -7 -7 0 -6 Q8 -7 11 -3 L14 -5 L14 -3 L20 -2 Q24 0 20 2 L14 3 L14 5 L11 3 Q8 7 0 6 C-7 7 -15 10 -15 0Z"/>
        <path fill="#372329" stroke="none" d="M0 -1 Q7 -4 16 0 L11 1 Q6 3 0 -1"/>
      </g>`}
    </svg>`
  }
  protected override handle(heading: number) {
    return html`<svg class="aim" viewBox="-14 -14 28 28" aria-hidden="true"><circle r="13"/>
      ${svg`<path transform="rotate(${90 - heading})" d="M10 0L-7 -7L-4 0L-7 7Z"/>`}</svg>`
  }
  protected override spot() {
    return html`<svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 4H9L8 12Q8 17 12 17T16 12L15 4H20L21 12Q21 22 12 22T3 12Z"/></svg>`
  }
}
customElements.define('horse-map', HorseMap)
