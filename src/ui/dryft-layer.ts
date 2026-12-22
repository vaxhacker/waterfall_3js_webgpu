import { html, LitElement } from 'lit'
import type { LayerReading, MoteLayer } from '../sim/mote-layers'
import { emit } from './events'
import focus from './styles/focus.css'
import styles from './styles/dryft-layer.css'

const count = (n: number) => n.toLocaleString('en')

/** One source on the bench: a tube lit by its live count, the name that opens
 * its shape controls, and the reason when nothing appears. The amount slider
 * is slotted, so the panel that owns the setting keeps the control. */
export class DryftLayer extends LitElement {
  static override properties = { layer: { attribute: false }, reading: { attribute: false }, selected: { type: Boolean, reflect: true } }
  static override styles = [focus, styles]
  declare layer: MoteLayer
  declare reading: LayerReading
  declare selected: boolean

  protected override render() {
    const { layer, reading: { configured, live, state, cause, hint, field } } = this
    const fill = configured ? Math.min(1, live / configured) : 0
    const said = `${count(live)} ${layer.unit} aloft of ${count(configured)} set`
    return html`<div class="tube" data-state=${state} style=${`--fill:${(100 * fill).toFixed(1)}%`} role="meter"
        aria-label=${`${layer.name} aloft`} aria-valuemin="0" aria-valuemax=${Math.max(1, configured, live)} aria-valuenow=${live}
        aria-valuetext=${said} data-tip=${`${said}. Counted from the rules and opacity the renderer uses.`}><i></i></div>
      <button class="name" type="button" aria-pressed=${!!this.selected} aria-label=${`Shape ${layer.name}`}
        aria-description=${`Show the controls that shape ${layer.name.toLowerCase()}. The scene stays as it is.`}
        @click=${() => emit(this, 'select-layer', layer.id)}>${layer.name}</button>
      <span class="live" data-state=${state}><b>${count(live)}</b>
        ${cause && field
          ? html`<button type="button" class="cause" data-tip=${hint} aria-label=${`${hint} Open its control`}
              @click=${() => emit(this, 'open-cause', field)}>${cause}</button>`
          : state === 'closed' ? 'valve closed' : 'aloft'}</span>
      <slot></slot>`
  }
}
customElements.define('dryft-layer', DryftLayer)
