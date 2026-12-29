import { html, LitElement, nothing, type PropertyDeclarations } from 'lit'
import '@waterfallsim/studio/ui/tool-trace'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import type { Icon } from '@waterfallsim/studio/ui/icons'
import type { Flight } from '@waterfallsim/studio/ui/tool-flight'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import dialStyles from './styles/tool-dials.css'
import faceStyles from './styles/tool-face.css'

// The outer settings element participates in an app or inspector layout.
// Its sliders stay in the owning panel so routing and pinning work in both.
export abstract class ToolControls extends SettingsPanel {
  static override properties: PropertyDeclarations = { inline: { type: Boolean, reflect: true } }
  declare inline: boolean
  static override styles = [...super.styles, dialStyles]

  protected trace(kind: Flight) {
    return this.inline ? nothing : html`<tool-trace slot="scope" .kind=${kind} .scene=${this.editVisit}
      .settings=${this.writtenDials} .live=${this.settings}></tool-trace>`
  }

  /** Controls that follow the dials: under them, or beside them in a wide window. */
  protected bank(...controls: unknown[]) {
    return this.inline ? controls : html`<div class="tool-bank" slot="bank">${controls}</div>`
  }

  protected toolDials(...keys: Parameter[]) {
    if (this.inline) return this.sliders(...keys)
    return html`<div slot="primary" class="tool-dials">${keys.map(k => this.dial(k, controls[k][0]))}</div>`
  }
}

export class ToolFace extends LitElement {
  static override properties = {
    inline: { type: Boolean, reflect: true },
    instrument: {},
    heading: {},
  }
  declare inline: boolean
  declare instrument: Icon
  declare heading: string
  static override styles = [...foundation, faceStyles]

  protected override render() {
    return html`<section aria-label=${this.heading} class=${this.inline ? '' : 'face'}>
      ${this.inline ? html`<slot></slot>` : html`
        <div class="primary"><slot name="scope"></slot><slot name="primary"></slot></div>
        <slot name="bank"></slot>
        <div class="controls"><slot></slot></div>
      `}
    </section>`
  }
}
customElements.define('tool-face', ToolFace)
