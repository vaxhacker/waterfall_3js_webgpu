import { inputDispatcher } from '../controls/input-dispatcher'
import { appBanks } from './app-banks'
import { html, nothing } from 'lit'
import { riverFlow, riverVelocity } from '../sim/environment'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { advice } from './advice'
import { emit, type Field, SettingsPanel } from './fields'
import './maker-mark'
import { inspectorPath, pathWindow } from './paths'
import './preset-picker'
import './river-block'
import { previewPicture } from './preview-picture'
import cutaway from './samples/river.inline.webp'
import './river-seal'
import { waterStyle } from './water-style'
import stylePicker from './styles/water-style.css'
import styles from './styles/upstream-river.css'

/** Everything with a value of its own on the plate, under the name printed there. */
const shape = [
  ['riverLength', 'Length'], ['meander', 'Meander'], ['riverWidth', 'Width'], ['riverGrade', 'Slope'], ['riverDepth', 'Depth'],
  ['rapids', 'Rapids'], ['riverRiffles', 'Riffles'], ['riverShear', 'Shear'], ['riverSilt', 'Sediment'],
] as const
const feed = [['riverSpeed', 'Feed velocity']] as const
const water = [['riverVelocity', 'Velocity'], ['riverTurbulence', 'Turbulence'], ['riverChop', 'Chop'], ['riverFoam', 'Foam']] as const
const abroad = [['turbulence', 'Turbulence'], ['chop', 'Chop'], ['foam', 'Foam']] as const

const previewRiver = previewPicture('river', 'cutaway', cutaway)

const text = (s: Settings, key: Parameter) => {
  const [, , , step, unit] = controls[key], digits = String(step).split('.')[1]?.length ?? 0
  return s[key].toFixed(digits) + (unit && unit !== '×' && unit !== '%' ? ' ' : '') + unit
}

/** The river that feeds the falls, as a plate from an illustrated encyclopedia.
 * It has no state of its own. Every stop, ruler and figure is an ordinary edit. */
export class UpstreamRiver extends SettingsPanel {
  declare preview?: boolean
  static override properties = { preview: { type: Boolean }, live: { attribute: false } }
  static override styles = [...super.styles, stylePicker, styles]
  declare live?: Settings
  protected override get directEdits() { return true }

  private header(on: boolean) {
    return html`<header class="mast">
      <river-seal></river-seal>
      <h1>Upstream River</h1>
      <preset-picker instant subject="River" .bank=${appBanks.river} .settings=${this.settings}></preset-picker>
      <button type="button" class="view" ?disabled=${!on} aria-label="River view"
        data-tip="Move the camera upstream to see the river feeding the falls." @click=${() => emit(this, 'upstream', null)}>
        <svg viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true">
          <path d="M2 5h5l2-3h6l2 3h5v13H2z" fill="#eee9d3"/><circle cx="12" cy="11" r="4.4" fill="#819999"/>
          <circle cx="12" cy="11" r="2" fill="#183b54"/><path d="M4 7.7h2" stroke="#a23b27"/></svg><span>River view</span></button>
    </header>`
  }
  /** A setting with a home in another editor, and the way there. */
  private away(key: Field, name: unknown, value?: string) {
    const path = inspectorPath(key, this.settings.riverLinked, this.settings.riverEnabled)
    return html`<button type="button" class="away" aria-label=${`Open ${controls[key as Parameter][0]} in ${path}`} data-tip=${path}
      @click=${(e: Event) => emit(e.currentTarget as Element, `open-${pathWindow(path) ?? 'section'}`, key)}>${name}<i
      aria-hidden="true"></i>${value ? html` <b>${value}</b>` : nothing}</button>`
  }
  private exact(key: Parameter, label: string, s: Settings) {
    return html`<precise-value .scene=${this.sliderVisit} .param=${key} .value=${this.settings[key]} .text=${text(this.settings, key)} .label=${label}
      title=${text(s, key) === text(this.settings, key) ? nothing : `Now ${text(s, key)}`}></precise-value>`
  }
  private formula(s: Settings, on: boolean) {
    const linked = this.settings.riverLinked, speed = riverVelocity(s).toFixed(2)
    const factors = linked && on ? (s.fallDirection === 1 ? '' : ` × ${s.fallDirection.toFixed(2)}`) +
      (s.freeze ? ` × ${(1 - s.freeze / 100).toFixed(2)} thawed` : '') : ''
    const divided = on && linked
    return html`<section class="formula" aria-label=${divided ? 'Discharge divided by width times depth is the upstream velocity' : 'Discharge and velocity'}>
      <div><em>${this.away('flow', html`Discharge<span class="long"> at lip</span>`)}</em><strong>${riverFlow(s).toFixed(2)} m³/s</strong></div>
      <i>${divided ? '÷' : nothing}</i>
      <div class="middle">${divided ? html`<em>Width × depth</em>
        <strong>(${s.riverWidth.toFixed(1)} m × ${s.riverDepth.toFixed(2)} m)</strong>`
        : html`<em>${on ? 'Independent' : 'No upstream channel'}</em>`}</div>
      <i>${divided ? '=' : nothing}</i>
      <div class="answer"><em><span class="long">Upstream v</span><span class="short">V</span>elocity${factors}</em>
        <strong>${on ? `${speed} m/s` : '–'}</strong></div>
    </section>`
  }
  private modes(on: boolean) {
    const linked = this.settings.riverLinked
    return html`<div class="modes">
      <div role="radiogroup" aria-label="Water supply">
        <label data-tip="Feed the lip directly, with no river behind it."><input type="radio" name="supply" .checked=${!on}
          @change=${() => this.tune({ riverEnabled: false })}><span>Direct feed</span></label>
        <label data-tip=${advice.riverEnabled}><input type="radio" name="supply" data-setting="riverEnabled" aria-label="River channel" .checked=${on}
          aria-description=${advice.riverEnabled} @change=${() => this.tune({ riverEnabled: true })}><span>River channel</span></label>
      </div>
      <label data-tip=${linked ? 'River and falls carry the same water.' : 'The river moves on its own and leaves the falls alone.'}>
        <input type="checkbox" data-setting="riverLinked" aria-label="Link to waterfall" aria-description=${advice.riverLinked} .checked=${linked}
          @change=${() => this.tune({ riverLinked: !linked })}><span>Link<span class="long"> to waterfall</span><span class="short"> flow</span></span></label>
    </div>`
  }
  /** One line of the index: a setting, and the signals and pin it carries. */
  private entry(key: Parameter, label: string) {
    return html`<li><span>${label}</span>${this.routing(key, label)}</li>`
  }
  private index() {
    const linked = this.settings.riverLinked
    return html`<details class="index" @toggle=${this.leaf} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
      const leaf = e.currentTarget as HTMLDetailsElement
      if (e.key !== 'Escape' || !leaf.open || e.defaultPrevented) return
      e.stopPropagation()
      leaf.open = false
      leaf.querySelector('summary')?.focus()
    })}>
      <summary aria-label="Index of signals and pins" data-tip="LFOs, sidechain, pins and the river's own water">Index</summary>
      <div class="leaf">
        <h2>Index</h2>
        <section><h3>Feed</h3>
          ${feed.map(([key, label]) => this.ruler(key, label, linked ? undefined : 'This feeds a linked river. Link it first.'))}
          <h3>The river’s own water</h3>
          ${water.map(([key, label]) => this.ruler(key, label, linked ? 'The river shares the waterfall’s water. Unlink it first.' : undefined))}
          <ul>${this.switch('riverEnabled', 'River channel')}${this.switch('riverLinked', 'Link to waterfall')}</ul></section>
        <section><h3>Signals and pins</h3><ul>${[...shape, ...feed, ...water].map(([key, label]) => this.entry(key, label))}</ul></section>
      </div>
    </details>`
  }
  private leaf = (e: Event) => {
    const leaf = e.currentTarget as HTMLDetailsElement
    leaf.closest('.plate')?.toggleAttribute('indexed', leaf.open)
  }
  private switch(key: 'riverEnabled' | 'riverLinked', label: string) {
    return this.pins ? html`<li><span>${label}</span>${this.pin(key, label)}</li>` : nothing
  }
  /** `idle` says why a setting has no effect just now. It stays in the index with its value. */
  private ruler(key: Parameter, label: string, idle?: string) {
    return html`<flow-slider class="ruler" data-wake=${idle ? 'riverLinked' : nothing} .idleHint=${idle} direct compact .param=${key} .label=${label} .value=${this.settings[key]} .sources=${this.settings}></flow-slider>`
  }
  protected override render() {
    const s = this.live ?? this.settings, on = this.settings.riverEnabled
    return html`<article ?data-dry=${!on}>
      ${this.header(on)}
      <figure class="plate" aria-label="The river channel, cut away along its near bank. Drag the red stops or edit the blue measurements.">
        ${this.preview ? html`<river-cutaway painted .settings=${this.settings} .live=${s}>${previewRiver()}</river-cutaway>`
          : html`<river-block ?dry=${!on} .settings=${this.settings} .live=${s}></river-block>`}
        <maker-mark></maker-mark>
        ${this.index()}
      </figure>
      ${this.formula(s, on)}
      ${this.modes(on)}
      ${waterStyle('waterwaySource', this.settings, patch => this.tune(patch), s)}
      <div class="rulers">${shape.slice(5).map(([key, label]) => this.ruler(key, label))}</div>
      <footer class=${this.settings.riverLinked ? 'shared' : 'own'}>${this.settings.riverLinked
        ? html`<span>Feed ${this.exact('riverSpeed', 'Feed', s)}</span><em>Shared</em>${abroad.map(([key, label]) => this.away(key, label, text(s, key)))}`
        : water.map(([key, label]) => html`<span>${label} ${this.exact(key, label, s)}</span>`)}</footer>
    </article>`
  }
}
customElements.define('upstream-river', UpstreamRiver)
