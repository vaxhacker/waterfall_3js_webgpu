import { html, LitElement, nothing, svg } from 'lit'
import { macroKeys, primaryMacroCount } from '../sim/macro-dials'
import { macroPresets } from '../sim/macro-presets'
import {
  macroPresetPatch, presetLimit, presetNameLimit, saveMacroPreset, type MacroPreset,
} from '../sim/macro-library'
import { macros } from '../sim/macros'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import { foundation } from './foundation'
import './face-picker'
import { icon } from './icons'
import style from './styles/macro-preset-picker.css'

function bars({ positions }: MacroPreset) {
  const columns = positions.length
  const width = columns * 6 + (columns > primaryMacroCount ? 3 : 0)
  return svg`<svg aria-hidden="true" width="${width}" height="26" viewBox="0 0 ${width} 26" fill="currentColor">
    <path d="M0 13H${width}" stroke="currentColor" stroke-dasharray="1 2" opacity=".36"/>
    ${positions.map((value, i) => {
      const x = 6 * i + (i < primaryMacroCount ? 0 : 3)
      const h = 1 + value * .23
      return svg`<g transform="translate(${x} 1)">
        <rect width="4" height="24" opacity=".12" rx="1"/>
        <rect y=${24 - h} width="4" height=${h} rx="1" opacity=${i < primaryMacroCount ? 1 : .76}/>
      </g>`
    })}
  </svg>`
}

/** Browsing a pattern never retunes the scene. A choice commits one patch. */
export class MacroPresetPicker extends LitElement {
  static override properties = {
    base: { attribute: false },
    scene: {},
    saving: { state: true },
    draft: { state: true },
  }
  static override styles = [...foundation, style]
  declare base: Settings
  declare scene?: string
  declare private saving?: boolean
  declare private draft?: string

  private commit(preset: MacroPreset) {
    emit(this, 'tune', macroPresetPatch(preset.positions, macros(this.base).length))
  }
  private finish() {
    this.saving = false
    this.draft = ''
    this.renderRoot.querySelector<HTMLButtonElement>('.save')?.focus({ preventScroll: true })
  }

  protected override render() {
    const { base, scene } = this
    const count = macros(base).length
    const factory = macroPresets(base)
    const { takes } = base.macroLibrary
    const items = [...factory, ...takes]
    const matches = (p: MacroPreset) => p.positions.length === count &&
      p.positions.every((pos, i) => Math.abs(pos - base[macroKeys[i]!]) < .00001)
    const personal = takes.find(matches)
    const selected = personal ?? factory.find(matches)
    const centered = macroKeys.slice(0, count).every((key) => base[key] === 50)
    const name = this.draft?.trim() ?? ''
    const duplicate = takes.find((item) => item.name.toLowerCase() === name.toLowerCase())
    const valid = name && (duplicate || takes.length < presetLimit)
    return html`<span class="label">Macro preset</span>
      <face-picker label="Macro preset" .placeholder=${centered ? 'Centered' : 'Custom'}
        hint="Load the fader positions shown in the bars. Your assignments stay in place."
        .value=${selected ? String(items.indexOf(selected)) : undefined}
        .options=${items.map((item, i) => ({
          id: String(i),
          label: item.name,
          diagram: bars(item),
          group: takes.length ? (i < factory.length ? 'Scene' : 'My presets') : undefined,
        }))}
        @choose=${(event: CustomEvent<string>) => {
          const chosen = items[Number(event.detail)]
          if (scene === this.scene && chosen) this.commit(chosen)
        }}></face-picker>
      <button class="save" type="button" aria-label="Save macro preset"
        aria-description="Name the current positions in this scene. Store setup keeps your presets in this browser."
        aria-expanded=${!!this.saving}
        @click=${async () => {
          if (this.saving) return this.finish()
          this.draft = personal?.name ?? ''
          this.saving = true
          await this.updateComplete
          const field = this.renderRoot.querySelector('input')
          field?.focus()
          field?.select()
        }}>${icon('plus', 15)}</button>
      ${this.saving ? html`<form @submit=${(event: SubmitEvent) => {
        event.preventDefault()
        if (!valid || this.scene !== scene) return
        emit(this, 'tune', { macroLibrary: saveMacroPreset(this.base, count, name) })
        this.finish()
      }}>
        <input aria-label="Macro preset name" placeholder="Preset name" maxlength=${presetNameLimit}
          .value=${this.draft ?? ''}
          @input=${(event: Event) => { this.draft = (event.target as HTMLInputElement).value }}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              e.preventDefault()
              this.finish()
            }
          }}/>
        <button type="submit" ?disabled=${!valid}>${duplicate ? 'Replace' : 'Save'}</button>
        ${personal ? html`<button type="button" aria-label="Delete ${personal.name}"
          @click=${() => {
            if (scene !== this.scene) return
            emit(this, 'tune', { macroLibrary: { takes: takes.filter((p) => p !== personal) } })
            this.finish()
          }}>Delete</button>` : nothing}
        ${takes.length >= presetLimit && !duplicate ? html`<small>All ${presetLimit} slots are filled. Enter a saved name to replace it.</small>` : nothing}
      </form>` : nothing}`
  }
}

customElements.define('macro-preset-picker', MacroPresetPicker)
