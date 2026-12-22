import { html, LitElement } from 'lit'
import type { Settings } from '../sim/settings'
import type { ChamberAir } from './dryft-air'
import { planRatio, profileRatio } from './dryft-picture'
import './dryft-views'
import styles from './styles/dryft-chamber.css'

export interface ChamberFigures {
  readonly wind: number
  readonly width: number
  readonly height: number
  /** Landing points under water, out of those sampled along the lip. */
  readonly landings: number
  readonly misty: boolean
  readonly frozen: boolean
  readonly phase: string
}

/** The glass vessel: a front view under the dome and a plan in the base, to
 * one scale. The brass collar between them carries the scene's own figures. */
export class DryftChamber extends LitElement {
  static override properties = {
    settings: { attribute: false }, air: { attribute: false }, figures: { attribute: false }, running: { type: Boolean },
  }
  static override styles = styles
  declare settings: Settings
  declare air: ChamberAir
  declare figures: ChamberFigures
  declare running?: boolean

  protected override render() {
    const { settings, air, running, figures: { wind, width, height, landings, misty, frozen, phase } } = this
    const blow = Math.min(26, 5 + 7 * Math.abs(wind))
    return html`<svg class="finial" viewBox="0 0 60 15" aria-hidden="true"><path d="M8 15q3-5 14-5 5-2 2-5a6 6 0 1 1 12 0q-3 3 2 5 11 0 14 5Z"/></svg>
      <div class="glass dome"><dryft-profile style=${`--ratio:${profileRatio}`} .settings=${settings} .air=${air}
        ?running=${running} .phase=${phase}></dryft-profile></div>
      <dl class="collar" aria-label="Scene figures">
        <div data-tip="Scene wind times Particle wind. Set the scene wind in Local Forecast."><dt>Wind</dt>
          <dd>${Math.abs(wind) < 0.005 ? 'calm' : html`${Math.abs(wind).toFixed(2)} m/s
            <svg viewBox="-16 -5 32 10" width="32" height="10" role="img" aria-label=${wind > 0 ? 'to the right' : 'to the left'}>
              <path transform=${wind < 0 ? 'scale(-1 1)' : 'scale(1 1)'} d=${`M${-blow / 2} 0H${blow / 2}m-4-3.5 4 3.5-4 3.5`}/></svg>`}</dd></div>
        <div data-tip="Width and height the mean billow reaches in one mist lifetime, after modulation."><dt>Plume</dt>
          <dd>${misty ? `${width.toFixed(1)} × ${height.toFixed(1)} m` : 'none'}</dd></div>
        <div data-tip="Share of the main lip whose water reaches the pool. Pale marks show where."><dt>Landing</dt>
          <dd>${frozen ? 'frozen' : landings ? `${Math.round(100 * landings)}% of lip` : 'dry'}</dd></div>
      </dl>
      <div class="glass base"><dryft-plan style=${`--ratio:${planRatio}`} .settings=${settings} .air=${air}
        ?running=${running} .phase=${phase}></dryft-plan></div>`
  }
}
customElements.define('dryft-chamber', DryftChamber)
