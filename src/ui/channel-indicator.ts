import { html } from 'lit'
import type { Bus } from '../sim/mixer'
import type { Settings } from '../sim/settings'
import { outputPath } from './channel-status'

/** Keep the native status in the instrument's shadow root. A wet-only
 * path is useful context on a dry meter and still counts as ready. */
export function channelIndicator(s: Settings, bus: Bus, blocked: string, ready = 'Audio running') {
  return html`<span class="status" role="status" ?data-ready=${!blocked}>${blocked || outputPath(s, bus).path || ready}</span>`
}
