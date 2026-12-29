import { html, LitElement, nothing, svg } from 'lit'
import { isLayout, type ControlLayout, type ToolbarLayout } from '@waterfallsim/studio/ui/control-layout'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/toolbar-layouts.css'

const key = 'waterfallsim.toolbar-layouts.v1'
interface Preset { name: string; layout: ToolbarLayout }
const rail = (edge: 'left' | 'right' | 'bottom') => ({ edge, x: .5, y: .5 })
const defaults: Preset[] = [
  { name: 'Original', layout: { bars: {} } },
  { name: 'Tools left', layout: { orb: 'top-left', bars: {
    'Interaction tools': rail('left'), 'App dock': rail('right'),
  } } },
  { name: 'Tools right', layout: { orb: 'top-right', bars: {
    'Interaction tools': rail('right'), 'App dock': rail('left'),
  } } },
  { name: 'Low bar', layout: { orb: 'bottom-left', bars: {
    Utilities: rail('bottom'), 'Interaction tools': rail('right'), 'App dock': rail('left'),
  } } },
]

function read() {
  const data: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
  if (!Array.isArray(data) || !data.every(p => p && typeof p.name === 'string' && isLayout(p.layout)))
    throw Error('Invalid toolbar layouts')
  return data as Preset[]
}

function map(layout: ToolbarLayout) {
  const tools = layout.bars['Interaction tools']?.edge
  const low = layout.bars.Utilities?.edge === 'bottom'
  return svg`<svg viewBox="0 0 72 40" width="72" height="40" aria-hidden="true" fill="currentColor">
    <rect x="1" y="1" width="70" height="38" rx="5" fill-opacity=".09" stroke="currentColor" stroke-opacity=".36"/>
    <rect x="23" y="5" width="24" height="4" rx="2" opacity=".55"/>
    <rect x=${low ? 24 : 50} y=${low ? 31 : 5} width=${low ? 24 : 11} height="4" rx="2"/>
    ${tools ? svg`<rect x=${tools === 'left' ? 5 : 62} y="13" width="5" height="21" rx="2"/>`
      : svg`<rect x="19" y="30" width="34" height="5" rx="2"/>`}
    <circle cx=${layout.orb?.endsWith('left') ? 8 : 65} cy=${low ? 32 : 7} r="3" fill="var(--aqua)"/>
  </svg>`
}

/** The shell supplies its live layout only to the real UI Settings window.
 * Previews and embedded copies never register or change a workspace. */
class ToolbarLayouts extends LitElement {
  static override styles = [...foundation, styles]
  private controls?: ControlLayout
  private presets: Preset[] = []
  private previous: ToolbarLayout | undefined
  private message = ''
  private readable = true

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'toolbar-layouts', (controls: ControlLayout) => {
      this.controls = controls
      try { this.presets = read() } catch {
        this.readable = false
        this.message = 'Saved layouts unavailable'
      }
      this.requestUpdate()
    })
  }

  private apply(preset: Preset) {
    this.previous = this.controls!.capture()
    this.controls!.apply(preset.layout)
    this.message = preset.name + ' applied'
    this.requestUpdate()
  }

  private write(next: Preset[], status: string) {
    try {
      if (JSON.stringify(read()) !== JSON.stringify(this.presets)) {
        this.message = 'Layouts changed in another tab. Reopen UI Settings.'
        return false
      }
      localStorage.setItem(key, JSON.stringify(next))
      this.presets = next
      this.message = status
      return true
    } catch {
      this.message = 'Could not save layouts in this browser.'
      return false
    } finally { this.requestUpdate() }
  }

  private save(event: SubmitEvent) {
    event.preventDefault()
    const input = this.renderRoot.querySelector('input')!
    const name = input.value.trim()
    if (!name || [...defaults, ...this.presets].some(p => p.name.toLowerCase() === name.toLowerCase())) {
      this.message = name ? 'That name is taken. Choose another name.' : 'Name this layout first.'
      input.focus()
      this.requestUpdate()
      return
    }
    if (this.write([...this.presets, { name, layout: this.controls!.capture() }], name + ' saved')) input.value = ''
  }

  protected override render() {
    if (!this.controls) return nothing
    return html`<section aria-label="Toolbar layouts">
      <header><strong>Toolbar layouts</strong>
        ${this.previous ? html`<button @click=${() => {
          this.controls!.apply(this.previous!)
          this.previous = undefined
          this.message = 'Previous positions restored'
          this.requestUpdate()
        }}>${icon('undo', 15)} Undo layout</button>` : nothing}
      </header>
      <div class="choices">${defaults.map(p => html`<button @click=${() => this.apply(p)}>
        ${map(p.layout)}${p.name}</button>`)}</div>
      <small>Only the bars and Apps orb move. Your shortcuts and icon order stay the same.</small>
      ${this.presets.map(p => html`<div class="saved">
        <button @click=${() => this.apply(p)}>${icon('open', 15)}<span>${p.name}</span></button>
        <button aria-label=${'Remove layout ' + p.name} title="Remove saved layout"
          @click=${() => this.write(this.presets.filter(item => item !== p), p.name + ' removed')}>${icon('close', 15)}</button>
      </div>`)}
      ${this.readable ? html`<form @submit=${this.save}>
        <input aria-label="Layout name" maxlength="40" placeholder="Name this layout" autocomplete="off">
        <button type="submit">${icon('plus', 15)} Save layout</button>
      </form>` : nothing}
      <small role="status">${this.message}</small>
    </section>`
  }
}
customElements.define('toolbar-layouts', ToolbarLayouts)
