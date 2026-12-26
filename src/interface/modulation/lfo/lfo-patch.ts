import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { channels, type Parameter } from '../../../simulation/settings/settings'
import { lfoColors, SettingsPanel } from '../../settings/fields'
import { display, percent, targetLabel } from '../sidechain/input-routing'
import { jumpTo } from '../../settings/jumps/setting-place'
import styles from './lfo-patch.css'

/** The designer describes outgoing connections. Jump to the destination to change one. */
export class LfoPatch extends SettingsPanel {
  static override styles = [...super.styles, styles]
  protected override render() {
    const s = this.settings
    return html`<div class="rail">
      <slot></slot>
      <section class="patch" aria-label="LFO destinations">
        <strong>Destinations</strong>
        ${guard([s], () => {
          const keys = Object.keys(s.routes) as Parameter[]
          if (!keys.some(k => s.routes[k]! & 15))
            return html`<p>Choose A–D beside a control to connect it. Drag the letter to adjust its amount.</p>`
          return html`<div class="list">${channels.map((id, i) => {
            const bit = 1 << i
            return keys.filter(key => s.routes[key]! & bit).map(key => {
              const range = s.routeRanges[key]?.[bit]
              const label = targetLabel(s, key)
              const amount = percent(s.routeAmounts[key]?.[bit] ?? 1)
              return html`<button class="route" style=${'--signal:' + lfoColors[id]}
                aria-label=${'Go to ' + label + ' · LFO ' + id + ' ' + amount}
                @click=${() => jumpTo(this, key)}>
                <b>${id}</b><span>${label}</span><output>${amount}</output>
                ${range ? html`<small>${display(key, range.min)} – ${display(key, range.max)}</small>` : ''}
              </button>`
            })
          })}</div>`
        })}
      </section>
    </div>`
  }
}
customElements.define('lfo-patch', LfoPatch)
