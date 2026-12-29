import { html, nothing, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { entrances, match, rivers, route, waterwaySettings } from '@waterfallsim/studio/scene/waterway'
import { icon } from '@waterfallsim/studio/ui/icons'
import { selectField } from '@waterfallsim/sdk/controls'

type Style = 'waterwaySource' | 'waterwayEntry'
const drawings = {
  'Forest river': 'M3 18l6-10-2 1 5-7 4 7-2-1 5 10H3m9 0v6m11-8 5-9 5 9H23m5 0v4',
  'Tiled canal': 'M1 4h7v16h24V4h7M2 9h6m-6 5h6m24-5h6m-6 5h6M13 20v4m7-4v4m7-4v4',
  'Industrial canal': 'M1 5h10v17m-9-11h9M4 5v17m35-17H29v17m9-11h-9m7-6v17',
  'Underground river': 'M2 23 4 10 13 3l3 7 3-8 11 2 6 8 2 11M8 21l2-8 3-1m16-3 3 8',
  'Aqueduct': 'M1 3h38M2 23V7h36v16M5 23V15a6 6 0 0 1 12 0v8m6 0v-8a6 6 0 0 1 12 0v8',
  'Liminal corridor': 'M2 23V2h36v21M3 3l10 6h14l10-6M13 9v9m14-9v9M16 5h8',
  'Rock ledge': 'M1 14l7-4 6 3 3-7 8 1 3 5 5-2 6 5M6 14l-3 8m30-8 4 8',
  'Concrete spillway': 'M1 5h13v6h7v5h7v6h11M2 11h7v6h7v5h6',
  'Steel floodgate': 'M4 23V3h32v20M9 4v18m22-18v18M9 13h22M12 7h16m-16 3h16',
  'Round tunnel': 'M7 22a14 14 0 1 1 26 0M12 21a9 9 0 1 1 16 0',
  'Roman arch': 'M4 23v-7a16 14 0 0 1 32 0v7M10 23v-7a10 9 0 0 1 20 0v7M2 15h10m16 0h10M18 2l1 6h2l1-6',
  'Drain pipes': 'M2 20v-6a5 5 0 0 1 10 0v6m3 0v-6a5 5 0 0 1 10 0v6m3 0v-6a5 5 0 0 1 10 0v6',
  'Infinity edge': 'M2 7h23v16M2 10h19v13M2 4h24q6 0 6 10v9',
  'Open air': 'M2 9h14m6-4h15m-9 8h9M4 13h8',
  'Scene intake': 'M2 9h16q10 0 10 13M2 13h12q8 0 8 9',
} as const

/** The readout shows the current construction. The select keeps Match as
 * a real value even when its result happens to be the same as a fixed style. */
export function waterStyle(key: Style, s: Settings, tune: (patch: Partial<Settings>) => void, live = s) {
  const source = key === 'waterwaySource'
  const r = route(live)
  const auto = match({ ...r, source: 'Match', entry: 'Match' })
  const resolved = source ? auto.source : !live.riverEnabled ? 'Scene intake' : auto.entry
  const current = s[key] === 'Match' ? resolved : s[key]
  const title = source ? 'Channel' : 'Entrance'
  const label = source ? 'Upstream style' : 'Waterfall entrance'
  const hint = waterwaySettings.advice[key]
  const names = source ? rivers : entrances
  const figure = (name: string) => svg`<svg viewBox="0 0 40 26" aria-hidden="true" fill="none" stroke="currentColor"
    stroke-linejoin="round" stroke-linecap="round" stroke-width="1.6">
    <path d=${drawings[name as keyof typeof drawings]}/>
    <path class="flow" d="M10 19q3-2 6 0t6 0t6 0m-14 4q3-2 6 0t6 0"/>
  </svg>`
  const rich = globalThis.CSS?.supports('appearance', 'base-select')
  return guard([key, s[key], resolved], () => html`<label class="water-style" data-tip=${hint}>
    ${figure(current)}
    <span>${title}${s[key] === 'Match' ? ' · Auto' : ''}</span>
    ${selectField({ label, hint, setting: key }, ['Match', ...names].map(name => html`
      <option value=${name} .selected=${name === s[key]}>
        ${rich ? figure(name === 'Match' ? resolved : name) : nothing}${name === 'Match' ? 'Auto · ' + resolved : name}
      </option>`), value => {
        if (value !== s[key]) tune({ [key]: value })
      })}
    <b aria-hidden="true">${current}</b>${icon('down', 14)}
  </label>`)
}
