import { html } from 'lit'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { outputPath } from '@waterfallsim/studio/ui/channel-status'

/** Keep the native status in the instrument's shadow root. A wet-only
 * path is useful context on a dry meter and still counts as ready. */
export function channelIndicator(s: Settings, bus: Bus, blocked: string, ready = 'Audio running') {
  return html`<span class="status" role="status" ?data-ready=${!blocked}>${blocked || outputPath(s, bus).path || ready}</span>`
}
