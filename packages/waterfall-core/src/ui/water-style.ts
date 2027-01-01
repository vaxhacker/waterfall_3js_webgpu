import { html, nothing, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { match, route, waterwaySettings } from '@waterfallsim/studio/scene/waterway'
import { icon } from '@waterfallsim/studio/ui/icons'
import { selectField } from '@waterfallsim/sdk/controls/select'

const drawings = {
  'Forest river': 'M3 18l6-10-2 1 5-7 4 7-2-1 5 10H3m9 0v6m11-8 5-9 5 9H23m5 0v4',
  'Tiled canal': 'M1 4h7v16h24V4h7M2 9h6m-6 5h6m24-5h6m-6 5h6M13 20v4m7-4v4m7-4v4',
  'Industrial canal': 'M1 5h10v17m-9-11h9M4 5v17m35-17H29v17m9-11h-9m7-6v17',
  'Underground river': 'M2 23 4 10 13 3l3 7 3-8 11 2 6 8 2 11M8 21l2-8 3-1m16-3 3 8',
  'Aqueduct': 'M1 3h38M2 23V7h36v16M5 23V15a6 6 0 0 1 12 0v8m6 0v-8a6 6 0 0 1 12 0v8',
  'Liminal corridor': 'M2 23V2h36v21M3 3l10 6h14l10-6M13 9v9m14-9v9M16 5h8',
} as const

/** The readout shows the current construction. The select keeps Match as
 * a real value even when its result happens to be the same as a fixed style. */
export function channelStyle(s: Settings, tune: (patch: Partial<Settings>) => void, live = s) {
  const [label, channels] = waterwaySettings.choices.waterwaySource
  const resolved = match({ ...route(live), source: 'Match' }).source
  const current = s.waterwaySource === 'Match' ? resolved : s.waterwaySource
  const hint = waterwaySettings.advice.waterwaySource
  const figure = (name: string) => svg`<svg viewBox="0 0 40 26" aria-hidden="true" fill="none" stroke="currentColor"
    stroke-linejoin="round" stroke-linecap="round" stroke-width="1.6">
    <path d=${drawings[name as keyof typeof drawings]}/>
    <path class="flow" d="M10 19q3-2 6 0t6 0t6 0m-14 4q3-2 6 0t6 0"/>
  </svg>`
  const rich = globalThis.CSS?.supports('appearance', 'base-select')
  return guard([s.waterwaySource, resolved], () => html`<label class="water-style" data-tip=${hint}>
    ${figure(current)}
    <span>Channel${s.waterwaySource === 'Match' ? ' · Auto' : ''}</span>
    ${selectField({ label, hint, setting: 'waterwaySource' }, channels.map(name => html`
      <option value=${name} .selected=${name === s.waterwaySource}>
        ${rich ? figure(name === 'Match' ? resolved : name) : nothing}${name === 'Match' ? 'Auto · ' + resolved : name}
      </option>`), (_, index) => {
        const value = channels[index]
        if (value && value !== s.waterwaySource) tune({ waterwaySource: value })
      })}
    <b aria-hidden="true">${current}</b>${icon('down', 14)}
  </label>`)
}
