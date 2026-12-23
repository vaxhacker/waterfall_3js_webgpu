import { html, nothing } from 'lit'
import { riverFlow, riverVelocity } from '../sim/environment'
import type { Parameter, Settings } from '../sim/settings'
import { advice } from './advice'
import './control-path'
import { emit, SettingsPanel } from './fields'
import './preset-picker'
import './river-plan'
import './river-profile'
import './river-section'
import { riverRecipes } from './river-settings'
import styles from './styles/upstream-river.css'

/** The river that feeds the falls, as an encyclopedia plate you can pull about.
 * It has no state of its own. Every grip and slider is an ordinary edit. */
export class UpstreamRiver extends SettingsPanel {
  static override properties = { live: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare live?: Settings

  constructor() {
    super()
    this.compactSliders = true
  }
  private feed(on: boolean) {
    return html`<div class="feed" role="group" aria-label="Water supply">
      <button type="button" aria-pressed=${!on} data-tip="Feed the lip directly, with no river behind it."
        @click=${() => on && this.tune({ riverEnabled: false })}>Direct feed</button>
      <button type="button" aria-pressed=${on} data-setting="riverEnabled" aria-description=${advice.riverEnabled}
        data-tip=${advice.riverEnabled} @click=${() => on || this.tune({ riverEnabled: true })}>River channel</button>
      ${this.pin('riverEnabled', 'Upstream river')}
    </div>`
  }
  private reading(s: Settings, on: boolean) {
    if (!on) return html`<p class="reading"><span>Direct feed · no upstream channel. Choose <b>River channel</b> to drag the bend.</span></p>`
    const lip = riverFlow(s).toFixed(2), speed = riverVelocity(s).toFixed(2)
    return html`<p class="reading"><span><b>${lip} m³/s</b> at lip</span> <span><b>${speed} m/s</b> upstream</span>
      ${this.settings.riverLinked ? html`<small>${speed} = ${lip} ÷ (${s.riverWidth.toFixed(1)} m × ${s.riverDepth.toFixed(2)} m)${
        s.fallDirection === 1 ? '' : ` × ${s.fallDirection.toFixed(2)} direction`}${
        s.freeze ? ` × ${(1 - s.freeze / 100).toFixed(2)} thawed` : ''}</small>`
        : html`<small>The two are separate while the river is unlinked.</small>`}</p>`
  }
  /** A value that belongs to another editor, with the way there. */
  private shared(name: string, value: string, key: Parameter, path?: string) {
    return html`<div><dt>${name}</dt><dd>${value}</dd><control-path link .field=${key} .path=${path}></control-path></div>`
  }
  private link(s: Settings) {
    const linked = this.settings.riverLinked
    return html`<div class="link">
      <section>${this.toggle('Link to waterfall', 'riverLinked')}
        <p>${linked
          ? 'The river and the falls carry the same water. A wider, deeper or faster river sends more over the lip.'
          : 'The river moves on its own. Its speed, turbulence, chop and foam leave the falls alone.'}</p>
        ${linked ? this.slider('riverSpeed') : nothing}</section>
      <section>${linked ? nothing : this.sliders('riverVelocity', 'riverTurbulence', 'riverChop', 'riverFoam')}
        <dl>
          ${this.shared('Flow rate', `${s.flow.toFixed(1)} m³/s`, 'flow')}
          ${linked ? html`${this.shared('Turbulence', `${s.turbulence.toFixed(2)}×`, 'turbulence', 'Fluid › Hydrodynamics')}
            ${this.shared('Chop', `${s.chop.toFixed(2)}×`, 'chop', 'Fluid › Hydrodynamics')}
            ${this.shared('Foam', `${Math.round(s.foam)}%`, 'foam', 'Fluid › Spray & droplets')}` : nothing}
        </dl></section>
    </div>`
  }
  private under(...keys: Parameter[]) {
    return this.settings.riverEnabled ? html`<div class="sliders">${this.sliders(...keys)}</div>` : nothing
  }
  protected override render() {
    const authored = this.settings, s = this.live ?? authored, on = authored.riverEnabled
    return html`<article>
      <header>
        <h1>Upstream River</h1>
        ${this.feed(on)}
        <button type="button" class="view" ?disabled=${!on} data-tip="Move the camera upstream to see the river feeding the falls."
          @click=${() => emit(this, 'upstream', null)}>River view</button>
      </header>
      ${this.reading(s, on)}
      <figure><river-plan .settings=${authored} .live=${s}></river-plan>
        <figcaption><b>1</b> From above. Drag a red handle to reshape the river.</figcaption></figure>
      ${this.under('meander', 'riverWidth', 'riverLength')}
      ${on ? this.link(s) : nothing}
      <preset-picker subject="River" .recipes=${riverRecipes} .settings=${authored}></preset-picker>
      <figure><river-profile .settings=${authored} .live=${s}></river-profile>
        <figcaption><b>2</b> Along the river. Height is drawn 1.4 times.</figcaption></figure>
      ${this.under('riverGrade', 'riverRiffles', 'rapids')}
      <figure><river-section .settings=${authored} .live=${s}></river-section>
        <figcaption><b>3</b> Across the river at A–A′, with the speed of the water above it.</figcaption></figure>
      ${this.under('riverDepth', 'riverShear', 'riverSilt')}
    </article>`
  }
}
customElements.define('upstream-river', UpstreamRiver)
