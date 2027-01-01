import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, svg } from 'lit'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import '@waterfallsim/studio/ui/gallium-drop'
import { MaterialStudio } from '@waterfallsim/studio/ui/material-studio'
import styles from './styles/gallium.css'

const wordmark = svg`<svg viewBox="0 0 281 42" aria-hidden="true">
  <defs>
    <linearGradient id="chrome" x2="0" y2="1">
      <stop stop-color="#8398aa"/>
      <stop offset=".17" stop-color="#eef7ff"/>
      <stop offset=".45" stop-color="#fbfcfd"/>
      <stop offset=".56" stop-color="#a2aeba"/>
      <stop offset=".92" stop-color="#d5e0ed"/>
      <stop offset="1" stop-color="#f7fbff"/>
    </linearGradient>
  </defs>
  <g fill="none" stroke="url(#chrome)" stroke-width="5.8" stroke-linejoin="round">
    <path d="M37 13C33 4 17 4 10 10C2 17 3 33 16 35H35V22H20"/>
    <path d="M45 37L62 7L79 37M53 26H71"/>
    <path d="M90 5V35H116M126 5V35H152M163 5V38"/>
    <path d="M178 5V24C178 40 208 40 208 24V5"/>
    <path d="M222 38V7L239 28L256 7V38"/>
  </g>
  <g fill="none" stroke="#fabb93" stroke-width="2">
    <path d="M265 6H271L267 10C274 10 272 17 265 15 M274 9L277 6V16"/>
  </g>
</svg>`

class GalliumStudio extends MaterialStudio {
  static override styles = [...super.styles, styles]
  protected override readonly kind = 'gallium' as const

  private field(s: Settings, key: Parameter, label: string, dial = false) {
    const mapped = this.settings.routes[key] || this.dialValues[key] !== s[key]
    const value = mapped ? Number(s[key].toFixed(4)) + controls[key][4] : ''
    return html`<div class=${dial ? 'dial' : 'rail'}>
      ${this.slider(key, label, undefined, dial)}
      <output aria-live="off" data-tip=${mapped ? `${label} · live ${value}` : nothing}>${mapped ? `→ ${value}` : ''}</output>
    </div>`
  }

  protected override render() {
    const s = this.material
    return html`<article ?inert=${!!this.preview}>
      <header>
        <h2 aria-label=${appTitles.gallium}>${wordmark}</h2>
        ${this.materialHeader()}
      </header>
      <main>
        <gallium-drop .sample=${s} .base=${this.settings} .preview=${this.preview}></gallium-drop>
        <section class="surface" aria-label="Surface">
          <h3>Surface</h3>
          ${this.field(s, 'metalReflect', 'Reflection')}
          ${this.field(s, 'metalRough', 'Roughness')}
          ${this.field(s, 'metalK', 'Extinction')}
          ${this.field(s, 'metalWobble', 'Roll')}
          ${this.field(s, this.inDose ? 'metalTension' : 'tension', 'Tension')}
        </section>
        <section class="contact" aria-label="Contact">
          <h3>Contact</h3>
          ${this.field(s, 'metalCords', 'Strands')}
          ${this.field(s, 'metalMouth', 'Flare')}
          ${this.field(s, 'metalRise', 'Rise')}
          ${this.field(s, 'metalSpread', 'Spread')}
          ${this.field(s, 'metalWake', 'Ripples')}
        </section>
      </main>
      <section class="droplets" aria-label="Droplets">
        ${this.field(s, 'metalNeck', 'Beading', true)}
        ${this.field(s, 'dropAspect', 'Length', true)}
        ${this.field(s, 'dropMax', 'Max radius', true)}
        ${this.field(s, 'dropBias', 'Size bias', true)}
      </section>
    </article>`
  }
}
customElements.define('gallium-studio', GalliumStudio)
