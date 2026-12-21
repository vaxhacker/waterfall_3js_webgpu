import { html, LitElement, nothing, type PropertyDeclarations } from 'lit'
import './action'
import './tool-trace'
import { controls, type Parameter } from '../sim/settings'
import { icon, type Icon } from './icons'
import type { Flight } from './tool-flight'
import { emit, SettingsPanel } from './fields'
import { foundation } from './foundation'
import toolPosition from './styles/tool-position.css'
import popoverStyles from './styles/tool-popover.css'

// The outer settings element participates in the dock or inspector layout.
// Its sliders stay in the owning panel so routing and pinning work in both.
export abstract class ToolControls extends SettingsPanel {
  static override properties: PropertyDeclarations = { inline: { type: Boolean, reflect: true } }
  declare inline: boolean
  static override styles = [...super.styles, toolPosition]

  protected trace(kind: Flight) {
    return this.inline ? nothing : html`<tool-trace slot="scope" .kind=${kind} .settings=${this.settings}></tool-trace>`
  }

  protected toolDials(...keys: Parameter[]) {
    if (this.inline) return this.sliders(...keys)
    return html`<div class="tool-dials">${keys.map(k => this.dial(k, controls[k][0]))}</div>`
  }
}

export class ToolPopover extends LitElement {
  static override properties = {
    inline: { type: Boolean, reflect: true },
    instrument: {},
    heading: {},
    closeLabel: { attribute: 'close-label' },
  }
  declare inline: boolean
  declare instrument: Icon
  declare heading: string
  declare closeLabel: string
  static override styles = [...foundation, popoverStyles]

  protected override render() {
    return html`<section aria-label=${this.heading} class=${this.inline ? '' : 'face'}>
      ${
        this.inline
          ? nothing
          : html`<header>
              <h2>${icon(this.instrument, 21)} ${this.heading}</h2><span class="ruler"></span>
              <flow-action
                symbol="close"
                .label=${this.closeLabel}
                @click=${() => emit(this, 'dismiss', null)}
              ></flow-action>
            </header><slot name="scope"></slot>`
      }
      <slot></slot>
    </section>`
  }
}
customElements.define('tool-popover', ToolPopover)
