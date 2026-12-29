import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, type PropertyValues } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { MaterialStudio } from '@waterfallsim/studio/ui/material-studio'
import styles from './styles/caldera.css'
import '@waterfallsim/studio/ui/caldera-display'

const title = html`<h1 aria-label=${appTitles.caldera}>
  <svg viewBox="0 0 274 46" aria-hidden="true">
    <g fill="none" stroke-linejoin="round" stroke-linecap="round">
      <path d="M3 39L16 20H34L47 39Z" stroke="#fc642a" stroke-width="4"/>
      <path d="M13 35L19 26H30L36 35M25 26L22 33L28 39" stroke="#fc642a" stroke-width="3"/>
      <path d="M25 11V3M17 13L12 7M33 13L38 7" stroke="#ffbd53" stroke-width="3"/>
    </g>
    <g fill="currentColor" fill-rule="evenodd">
      <path d="M86 11H67L60 18V30L67 37H86V31H70L67 28V20L70 17H86Z"/>
      <path d="M88 37L100 11H108L120 37H112L104 18L96 37Z"/>
      <path d="M124 11H131V31H149V37H124Z"/>
      <path d="M154 11H173L181 19V29L173 37H154ZM161 17V31H170L174 27V21L170 17Z"/>
      <path d="M187 11H210V17H194V21H208V27H194V31H210V37H187Z"/>
      <path d="M216 11H236L241 16V23L236 28H235L243 37H234L226 27H223V37H216ZM223 17V22H233L235 20V19L233 17Z"/>
      <path d="M243 37L255 11H263L274 37H267L259 18L251 37Z"/>
    </g>
    <path d="M100 35L104 27L108 35ZM255 35L259 27L263 35Z" fill="#fc642a"/>
  </svg>
</h1>`

export class CalderaStudio extends MaterialStudio {
  static override styles = [...super.styles, styles]
  protected override readonly kind = 'caldera' as const
  private ready = false

  /** Lava takes the fire's shaders along before its slider first moves. */
  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed)
    const ready = !this.preview && this.engaged
    if (ready && !this.ready) emit(this, 'prepare-fire', undefined)
    this.ready = ready
  }

  protected override render() {
    const engaged = this.engaged
    const follow = engaged && !this.preview
    return html`<section aria-label=${appTitles.caldera} class="caldera">
      <header>${title}${this.materialHeader()}</header>
      <caldera-display .settings=${follow ? this.material : this.dialValues} .target=${this.settings.magmaFront}
        .sample=${!engaged} .moving=${follow && this.running}
        .readTime=${this.readTime}></caldera-display>
      <div class="controls">
        <div class="sliders heat">
          ${this.slider('magmaHeat', 'Lava heat')}
          ${this.slider('crust', 'Crust')}
        </div>
        <div class="dials">
          ${this.dial('magmaFront', 'Cooling front')}
          ${this.dial('magmaFracture', 'Fissure width')}
          ${this.dial('magmaPlate', 'Plate size')}
          ${this.dial('magmaPulse', 'Heat pulse')}
        </div>
        <div class="sliders flow">
          ${this.slider(this.inDose ? 'magmaViscosity' : 'viscosity', 'Viscosity')}
          ${this.slider('fluidity', 'Fluidity')}
        </div>
        <div class="sliders fire" role="group" aria-label="Fire">
          ${this.slider('magmaFire', 'Lava fire')}
          ${this.slider('magmaFlame', 'Flame height')}
          ${this.slider('magmaSparks', 'Sparks')}
        </div>
      </div>
    </section>`
  }
}
customElements.define('caldera-studio', CalderaStudio)
