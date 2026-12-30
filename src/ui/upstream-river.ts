import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing } from 'lit'
import { riverFlow, riverVelocity } from '@waterfallsim/studio/scene/environment'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { emit, type Field, SettingsPanel } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/maker-mark'
import { inspectorPath, pathWindow } from '@waterfallsim/studio/ui/paths'
import '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/river-block'
import { previewPicture } from '@waterfallsim/studio/ui/preview-picture'
import cutaway from './samples/river.inline.webp'
import '@waterfallsim/studio/ui/river-seal'
import { olderPicker, waterwayLayouts } from '@waterfallsim/studio/ui/older-layouts'
import { channelStyle } from '@waterfallsim/studio/ui/water-style'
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

/** The river that feeds the falls, as a plate from the Waterfall Co. field catalog.
 * It has no state of its own. Every stop, ruler and figure is an ordinary edit. */
export class UpstreamRiver extends SettingsPanel {
  private readonly older = waterwayLayouts()
  declare preview?: boolean
  static override properties = { preview: { type: Boolean }, live: { attribute: false } }
  static override styles = [...super.styles, stylePicker, styles]
  declare live?: Settings

  private header() {
    return html`<header class="mast">
      <river-seal></river-seal>
      <maker-mark></maker-mark>
      <div class="edition">Field Catalog<em>Plate No. 27</em></div>
    </header>
    <div class="heading">
      <h1>${appTitles.river}</h1>
      <preset-picker instant subject="River" .bank=${appBanks.river} .settings=${this.settings}></preset-picker>
    </div>`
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
        <strong>(${s.riverWidth.toFixed(2)} m × ${s.riverDepth.toFixed(2)} m)</strong>`
        : html`<em>${on ? 'Independent' : 'No upstream channel'}</em>`}</div>
      <i>${divided ? '=' : nothing}</i>
      <div class="answer"><em><span class="long">Upstream v</span><span class="short">V</span>elocity${factors}</em>
        <strong>${on ? `${speed} m/s` : '–'}</strong></div>
    </section>`
  }
  private modes(on: boolean, s: Settings) {
    const linked = this.settings.riverLinked
    return html`<div class="modes">
      <div role="radiogroup" aria-label="Water supply">
        <label data-tip="Feed the lip directly, with no river behind it."><input type="radio" name="supply" .checked=${!on}
          @change=${() => this.tune({ riverEnabled: false })}><span>Direct feed</span></label>
        <label data-tip=${advice.riverEnabled}><input type="radio" name="supply" data-setting="riverEnabled" aria-label="River channel" .checked=${on}
          aria-description=${advice.riverEnabled} @change=${() => this.tune({ riverEnabled: true })}><span>River channel</span></label>
      </div>
      ${channelStyle(this.settings, patch => this.tune(patch), s)}
      <label data-tip=${linked ? 'River and falls carry the same water.' : 'The river moves on its own and leaves the falls alone.'}>
        <input type="checkbox" data-setting="riverLinked" aria-label="Link to waterfall" aria-description=${advice.riverLinked} .checked=${linked}
          @change=${() => this.tune({ riverLinked: !linked })}><span>Link<span class="long"> to waterfall</span><span class="short"> flow</span></span></label>
    </div>`
  }
  /** Explorer jumps back to the drawing when the Index covers a control. */
  openSetting(field: Field) {
    if (field === 'waterwaySource' || shape.some(([key]) => key === field))
      this.renderRoot.querySelector('.index[open]')?.removeAttribute('open')
  }
  private entry(key: Parameter, label: string, control = html`<span>${label}</span>`) {
    return html`<li>${control}${this.routing(key, label)}</li>`
  }
  private index() {
    const linked = this.settings.riverLinked
    const feedHint = linked ? undefined : 'This feeds a linked river. Link it first.'
    const waterHint = linked ? 'The river shares the waterfall’s water. Unlink it first.' : undefined
    return html`<details class="index" @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
      const leaf = e.currentTarget as HTMLDetailsElement
      if (e.key !== 'Escape' || !leaf.open || e.defaultPrevented) return
      e.stopPropagation()
      leaf.open = false
      leaf.querySelector('summary')?.focus()
    })}>
      <summary aria-label="Index of signals and pins" data-tip="LFOs, sidechain, pins and the river's own water">Index</summary>
      <div class="leaf" role="region" aria-label="River controls">
        <ul class="current" aria-label="Feed and independent current">
          ${feed.map(([key, label]) => this.entry(key, label, this.ruler(key, label, feedHint)))}
          ${water.map(([key, label]) => this.entry(key, label, this.ruler(key, label, waterHint)))}
        </ul>
        <ul aria-label="Signals and pins">
          ${shape.map(([key, label]) => this.entry(key, label))}
          ${this.switch('riverEnabled', 'River channel')}${this.switch('riverLinked', 'Link to waterfall')}
        </ul>
      </div>
    </details>`
  }
  private switch(key: 'riverEnabled' | 'riverLinked', label: string) {
    return this.pins ? html`<li><span>${label}</span>${this.pin(key, label)}</li>` : nothing
  }
  /** `idle` says why a setting has no effect just now. It stays in the index with its value. */
  private ruler(key: Parameter, label: string, idle?: string) {
    return html`<flow-slider class="ruler" data-wake=${idle ? 'riverLinked' : nothing} .idleHint=${idle} direct compact .caption=${key === 'riverSpeed' ? 'Feed' : undefined} .param=${key} .label=${label} .value=${this.settings[key]} .sources=${this.settings}></flow-slider>`
  }
  protected override render() {
    const s = this.live ?? this.settings, on = this.settings.riverEnabled
    return html`<article ?data-dry=${!on}>
      ${this.header()}
      <figure class="plate" aria-label="The river channel, cut away along its near bank. Drag the water sideways to bend it, drag the red handles or edit the underlined measurements.">
        ${this.preview ? html`<river-cutaway painted .settings=${this.settings} .live=${s}>${previewRiver()}</river-cutaway>`
          : html`<river-block .scene=${this.editVisit} ?dry=${!on} .settings=${this.settings} .live=${s}></river-block>`}
        ${this.index()}
      </figure>
      ${this.formula(s, on)}
      ${this.modes(on, s)}
      <div class="rulers">${shape.slice(5).map(([key, label]) => this.ruler(key, label))}</div>
      <footer class=${this.settings.riverLinked ? 'shared' : 'own'}>${this.settings.riverLinked
        ? html`<span>Feed ${this.exact('riverSpeed', 'Feed', s)}</span><em>Shared</em>${abroad.map(([key, label]) => this.away(key, label, text(s, key)))}`
        : water.map(([key, label]) => html`<span>${label} ${this.exact(key, label, s)}</span>`)}</footer>
      ${this.preview ? nothing : olderPicker('Waterway',
        'Layouts set the channel, the entrance and the place together. Presets set the channel and entrance styles.',
        this.older, change => this.tune(change(this.settings)))}
    </article>`
  }
}
customElements.define('upstream-river', UpstreamRiver)
