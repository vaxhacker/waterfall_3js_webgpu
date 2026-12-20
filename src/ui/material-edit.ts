import { html, nothing, type PropertyValues } from 'lit'
import { materialRestriction, gradeBlock, hasGradeMask, localColorKeys, materialState } from '../sim/material-edits'
import { gradeKeys,resetGrade, zoneLabels, type Zone } from '../sim/zones'
import type { Settings } from '../sim/settings'
import { SettingsPanel } from './fields'
import styles from './styles/material-edit.css'

/** These are direct material corrections, shared between the pinned pixel
 * inspector and the Color window. Selecting a material never emits a patch. */
export class MaterialEdit extends SettingsPanel {
  static override properties = { zone: {}, base:{attribute:false}, original: {attribute:false}, endpoint:{}, coverage:{type:Number}, height:{type:Number}, full: { type: Boolean }, showLevel: { state: true } }
  static override styles = [...super.styles, styles]
  declare zone: Zone
  declare original?: Settings
  declare base?: Settings
  declare endpoint?: string
  declare height?: number
  declare coverage?:number
  protected override get directEdits() {return !this.full}
  declare full?: boolean
  declare private showLevel: boolean
  constructor() {
    super()
    this.compactSliders = true
    this.showLevel = false
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    // A level reaching 100% must not detach the thumb in mid gesture.
    if (changes.has('zone')) this.showLevel = false
    if (this.zone && this.settings && this.settings[`zone${this.zone}Blend`] !== 100) this.showLevel = true
  }
  protected override render() {
    const { zone: z, settings: s } = this
    if (!s || !z) return nothing
    const name = zoneLabels[z]
    const block = gradeBlock(s)
    if (block && !this.full) return html`<p role="status">${block}</p>`
    const { blend, weight } = materialState(s, z)
    const keys = localColorKeys(z)
    const level = `zone${z}Blend` as const
    const resetKeys = this.full ? gradeKeys.filter(k=>k.startsWith('zone'+z)) : [...keys]
    const original = this.original
    const undo = original
      ? Object.fromEntries([...keys,level].map(k=>[k,original[k]]))
      : resetGrade(resetKeys)
    const authored=this.base??s
    const modified = Object.entries(undo).some(([key,value])=>authored[key as keyof Settings]!==value)
    const description = original ? 'Restore the material as it was when you picked this point.'
      : this.full ? 'Restore levels and corrections on this material only.' : 'Restore brightness, saturation and hue for this material only.'
    const mask = hasGradeMask(s)
    const restriction = materialRestriction(s,z,this.height)
    const blocked = !this.full && (!!restriction || !blend)
    const hint = !blend ? 'Material mix is zero. Raise it to see changes.' :
      restriction ?? 'Brightness, saturation and hue affect only this material.'
    return html`
    <header>
      <strong>${name}${original ? html`<span> · ${this.endpoint ? 'Scene '+this.endpoint : 'entire scene'}${this.coverage !== undefined && this.coverage<.95 ? ' · '+Math.round(100*this.coverage)+'% here':''}</span>` : nothing}</strong>
      <button type="button" ?disabled=${!modified}
        aria-label=${(original?'Restore ':'Reset ') + name + ' adjustments'}
        aria-description=${description} data-tip=${description}
        @click=${() => this.tune(undo)}>${original?'Restore':'Reset'}</button>
    </header>
    ${this.full ? html`<small class="guidance" role="status">${hint}</small>`
      : restriction ? html`<small role="status">${restriction}</small>` : original && !this.showLevel && !mask && weight===100 ? nothing : html`<small>${
      !blend
        ? 'Material mix is zero. Raise it to see adjustments.'
        : name + (this.endpoint ? ' in scene '+this.endpoint : ' throughout this scene') + (weight === 100 ? '.' : ` at ${+weight.toFixed(1)}% strength.`)
    }
      ${mask ? ' The Color mask limits where changes appear.' : ''}</small>
    `}
    ${!this.full && this.showLevel ? this.slider(level, 'Material mix') : nothing}
    <div class="dials" ?inert=${blocked} aria-disabled=${blocked}>${this.slider(keys[0], 'Brightness')}
      ${this.slider(keys[1], 'Saturation')}${this.slider(keys[2], 'Hue shift')}</div>`
  }
}
customElements.define('material-edit', MaterialEdit)
