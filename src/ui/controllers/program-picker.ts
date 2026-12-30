import { css, html, LitElement, nothing } from 'lit'
import { controllerPresets, type Factory } from '@waterfallsim/studio/controls/controllers/presets'
import type { Program } from '@waterfallsim/studio/controls/controllers/profiles'
import { emit } from '@waterfallsim/studio/ui/events'
import shared from '../styles/binding-controls.css'

const defaults = controllerPresets()

export class ProgramPicker extends LitElement {
  static override properties = {
    presets:{ attribute:false }, program:{ attribute:false }, saved:{ attribute:false }, naming:{ state:true }, name:{ state:true },
    tip:{}, disabled:{ type:Boolean },
  }
  declare presets?: readonly Factory[]
  declare program: Program
  declare saved: ReadonlyMap<string, Program>
  declare tip: string
  declare disabled: boolean
  declare private naming: boolean
  declare private name: string
  static override styles = [shared, css`
    :host { display:block; min-width:0; background:#15252c; border-bottom:1px solid var(--rim); padding:9px 13px; }
    .row { display:flex; gap:8px; align-items:center; }
    label { font-weight:650; font-size:12px; }
    select { color:#b5f6df; font-weight:680; flex:1; text-overflow:ellipsis; }
    button { font-size:12px; padding:4px 9px; flex:none; }
    small { display:block; margin-top:5px; line-height:1.35; }
    input { width:0; min-width:0; flex:1; cursor:text; background:var(--ink); padding:6px; border:1px solid var(--rim); }
    @container (width < 420px) { label { display:none; } .row { gap:5px; } :host { padding:8px; } }
  `]
  protected override render() {
    const factory = this.presets ?? defaults
    const banks = new Map([...new Set(factory.map(p => p.group))].map(name => [name, factory.filter(p => p.group === name)]))
    const program = this.program
    const name = this.name?.trim()
    const options = (p: Program, key: string) => html`<option value=${key}
      .selected=${!program.edited && p.title === program.title}>${p.title}</option>`
    const named = this.saved.has(program.title)
    return html`${this.naming ? html`<form class="row" @submit=${(e: Event) => {
      e.preventDefault()
      if (!name || this.saved.has(name) || factory.some(p => p.title === name)) return
      emit(this, 'save-program', name)
      this.naming = false
    }}><input aria-label="Preset name" maxlength="48" placeholder="New preset name" .value=${this.name}
      @input=${(e: Event) => { this.name = (e.target as HTMLInputElement).value }}>
      <button type="button" @click=${() => { this.naming = false }}>Cancel</button>
      <button class="go" ?disabled=${!name || this.saved.has(name) || factory.some(p => p.title === name)}>Save preset</button>
    </form>` : html`<div class="row"><label for="program">Preset</label>
      <select id="program" aria-label="Controller preset" ?disabled=${this.disabled}
        @change=${(e: Event) => {
          const key = (e.target as HTMLSelectElement).value
          const next = key.startsWith('user:') ? this.saved.get(key.slice(5)) : factory.find(p => p.title === key)
          if (next) emit(this,'load-program',next)
        }}>
        ${program.edited || !named && !factory.some(p => p.title === program.title) ?
          html`<option selected disabled value="">${program.title} · Edited</option>` : nothing}
        ${this.saved.size ? html`<optgroup label="My presets">${[...this.saved.values()].map(p => options(p,`user:${p.title}`))}</optgroup>` : nothing}
        ${[...banks].map(([label, values]) => html`<optgroup label=${label}>${values.map(p => options(p,p.title))}</optgroup>`)}
      </select>
      <button ?disabled=${this.disabled} @click=${async () => {
        this.name = ''
        this.naming = true
        await this.updateComplete
        this.renderRoot.querySelector('input')?.focus()
      }}>Save as…</button>
      ${named ? html`<button aria-label="Delete saved preset" title="Delete saved preset" ?disabled=${this.disabled}
        @click=${() => { if (confirm(`Delete saved preset “${program.title}”? Current settings will stay in place.`))
          emit(this, 'delete-program', program.title) }}>−</button>` : nothing}</div>`}
      <small>${this.naming ? 'Choose a unique name. Copies include pad bindings and feedback.' : this.tip}</small>`
  }
}
customElements.define('controller-program', ProgramPicker)
