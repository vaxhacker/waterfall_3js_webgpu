import { html, LitElement, nothing } from 'lit'
import './action'
import { emit, SettingsPanel } from './fields'
import { foundation } from './foundation'
import toolPosition from './styles/tool-position.css'
import popoverStyles from './styles/tool-popover.css'

// The outer settings element participates in the dock or inspector layout.
// Its sliders stay in the owning panel so routing and pinning work in both.
export abstract class ToolControls extends SettingsPanel {
  static override properties = { inline: { type: Boolean, reflect: true } }
  declare inline: boolean
  static override styles = [...super.styles, toolPosition]
}

export class ToolPopover extends LitElement {
  static override properties = {
    inline: { type: Boolean },
    heading: {},
    closeLabel: { attribute: 'close-label' },
  }
  declare inline: boolean
  declare heading: string
  declare closeLabel: string
  static override styles = [...foundation, popoverStyles]

  protected override render() {
    return html`<section aria-label=${this.heading} class=${this.inline ? '' : 'glass'}>
      ${
        this.inline
          ? nothing
          : html`<header>
              <h2>${this.heading}</h2>
              <flow-action
                symbol="close"
                .label=${this.closeLabel}
                @click=${() => emit(this, 'dismiss', null)}
              ></flow-action>
            </header>`
      }
      <slot></slot>
    </section>`
  }
}
customElements.define('tool-popover', ToolPopover)
