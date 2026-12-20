import { html, svg } from 'lit'
import type { DropProfile } from '../sim/drop-profile'
import { dropPrograms } from '../sim/drop-programs'
import { fraction, mixtureProperties } from '../sim/liquid-mix'
import { SettingsPanel } from './fields'
import './preset-picker'
import './drop-loupe'
import styles from './styles/droplets.css'

const emblem = html`<svg width="42" height="48" viewBox="-22 -26 44 52" fill="none" aria-hidden="true">
  ${Array.from({ length: 6 }, (_, i) => svg`<path
    transform=${`translate(${i * 1.13} ${i * 1.44}) scale(${1 - i * 0.144})`}
    d="M0-23C-4-13-18-6-18 5a18 18 0 0 0 36 0C18-6 4-13 0-23Z"
    stroke="currentColor" vector-effect="non-scaling-stroke"/>`)}
</svg>`

export class DropletStudio extends SettingsPanel {
  static override properties = {
    readTime: { attribute: false },
    running: { type: Boolean },
  }
  static override styles = [...super.styles, styles]
  declare readTime?: () => number
  declare running?: boolean

  protected override render() {
    const s = this.settings
    const w = fraction(s)
    const material = w === 1 ? s.liquidB : w ? `${s.liquid} + ${s.liquidB}` : s.liquid
    const index = (w ? mixtureProperties(s) : s).ior.toFixed(3)
    const uniform = s.dropMin === s.dropMax
    const motion = !s.dropPulse ? 'Raise pulse to use rate'
      : !s.dropHertz ? 'Rate at zero holds phase' : 'Cycles per simulation second'
    const strain = !s.variance ? 'Raise variation to use stretch'
      : !s.stretch ? 'Stretch off' : 'Stretch varies with speed'
    return html`
      <div class="instrument">
        <header>
          <div class="identity">${emblem}<strong>Droplets</strong></div>
          <div class="material" data-tip=${`${material} · Refractive index ${index}. Follows the scene liquid.`}>
            <b>${material}</b> <span>n ${index}</span>
          </div>
          <div class="program">
            <preset-picker instant compact subject="Droplet" .recipes=${dropPrograms} .settings=${s}></preset-picker>
            <small>Sets all 12 dials. Keeps the liquid.</small>
          </div>
        </header>
        <div class="bench">
          <drop-loupe .settings=${s} .readTime=${this.readTime} .running=${this.running}
            @profile-edit=${(e: CustomEvent<Partial<DropProfile>>) => this.tune(e.detail)}></drop-loupe>
          <section class="shape" aria-label="Profile">
            <h3>Profile</h3>
            ${this.dial('dropAspect', 'Length')}${this.dial('dropTaper', 'Taper')}
            ${this.dial('dropWaist', 'Waist')}${this.dial('dropBend', 'Bend')}
          </section>
          <section class="sizes" aria-label="Size distribution">
            <h3 ?data-idle=${uniform}>${uniform ? 'Bias idle · equal radii' : 'Distribution'}</h3>
            ${this.dial('dropMin', 'Fine radius')}${this.dial('dropMax', 'Coarse radius')}
            ${this.dial('dropBias', 'Size bias')}${this.dial('beads', 'Scale')}
          </section>
          <section class="motion" aria-label="Oscillation">
            <h3>Oscillation</h3>
            ${this.dial('dropPulse', 'Pulse')}${this.dial('dropHertz', 'Rate')}
            <small ?data-idle=${!s.dropPulse || !s.dropHertz}>${motion}</small>
          </section>
          <section class="flight" aria-label="In flight">
            <h3>In flight</h3>
            ${this.dial('stretch', 'Stretch')}${this.dial('variance', 'Variation')}
            <small ?data-idle=${!s.variance || !s.stretch}>${strain}</small>
          </section>
        </div>
      </div>
    `
  }
}
customElements.define('droplet-studio', DropletStudio)
