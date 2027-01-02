import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { channels, lfoBit, lfoMask } from '@waterfallsim/studio/scene/lfo-sources'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import { lfoColors, SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { display, percent, targetLabel } from '@waterfallsim/studio/ui/input-routing'
import { jumpTo } from '@waterfallsim/studio/ui/setting-place'
import { routeDigits } from '@waterfallsim/studio/ui/route-digits'
import displayStyles from './styles/route-display.css'
import styles from './styles/lfo-patch.css'

/** The designer describes outgoing connections. Jump to the destination to change one. */
export class LfoPatch extends SettingsPanel {
  static override styles = [...super.styles, displayStyles, styles]
  protected override render() {
    const s = this.settings
    return html`<div class="rail">
      <slot></slot>
      <section class="patch" aria-label="LFO destinations">
        <strong>Destinations</strong>
        ${guard([s.routes, s.routeRanges, s.routeAmounts, s.macroMap], () => {
          const keys = Object.keys(s.routes) as Parameter[]
          if (!keys.some(k => s.routes[k]! & lfoMask))
            return html`<p>Choose A–H beside a control to connect it. Drag the letter to adjust its amount.</p>`
          return html`<div class="list">${channels.map(id => {
            const bit = lfoBit(id)
            return keys.filter(key => s.routes[key]! & bit).map(key => {
              const range = s.routeRanges[key]?.[bit]
              const label = targetLabel(s, key)
              const amount = percent(s.routeAmounts[key]?.[bit] ?? 1)
              return html`<button class="route" data-lane=${id} data-target=${key} style=${'--signal:' + lfoColors[id]}
                aria-label=${'Go to ' + label + ' · LFO ' + id + ' ' + amount}
                @click=${() => jumpTo(this, key)}>
                <b>${id}</b><span>${label}</span><output class="lcd">${routeDigits(amount)}%</output>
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
