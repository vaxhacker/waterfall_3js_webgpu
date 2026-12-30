import { routeReading as dialValue } from '@waterfallsim/studio/scene/device-routes'
import { html } from 'lit'
import { adjustable } from '@waterfallsim/studio/controls/bindings'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { searchSettings } from '@waterfallsim/studio/ui/catalog'
import { display } from '@waterfallsim/studio/ui/input-routing'

/** Query once per keystroke. A caller can further restrict the results,
 * e.g. to controls that a picture signal can drive. */
export function routeSearch(label: string, placeholder: string, value: string, base: Settings,
  choose: (query: string, matches: Parameter[]) => void) {
  return html`<input type="search" aria-label=${label} placeholder=${placeholder} .value=${value}
    @input=${(e: Event) => {
      const query = (e.currentTarget as HTMLInputElement).value
      choose(query, query.trim() ? searchSettings(query, base).filter(adjustable) : [])
    }}>`
}

/** Always use the destination's own units and precision. */
export function routeReading(key: Parameter, base: Settings, live: Settings, compact = false) {
  const saved = display(key, dialValue(base,key)), current = display(key, dialValue(live,key))
  return html`<span class="reading">${compact ? `${saved} → ${current}` : `Saved ${saved} · Live ${current}`}</span>`
}
