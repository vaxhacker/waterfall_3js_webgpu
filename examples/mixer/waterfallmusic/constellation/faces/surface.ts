import { series as s01 } from '@waterfallmusic/sdk/constellation/faces/series01'
import { series as s02 } from '@waterfallmusic/sdk/constellation/faces/series02'
import { series as s03 } from '@waterfallmusic/sdk/constellation/faces/series03'
import { series as s04 } from '@waterfallmusic/sdk/constellation/faces/series04'
import { series as s05 } from '@waterfallmusic/sdk/constellation/faces/series05'
import { series as s06 } from '@waterfallmusic/sdk/constellation/faces/series06'
import { series as s07 } from '@waterfallmusic/sdk/constellation/faces/series07'
import { series as s08 } from '@waterfallmusic/sdk/constellation/faces/series08'
import { series as s09 } from '@waterfallmusic/sdk/constellation/faces/series09'
import { series as s10 } from '@waterfallmusic/sdk/constellation/faces/series10'
import { series as s11 } from '@waterfallmusic/sdk/constellation/faces/series11'
import { series as s12 } from '@waterfallmusic/sdk/constellation/faces/series12'
import { surface as rainradar } from '@waterfallmusic/sdk/constellation/faces/rainradar'
import { surface as junglegym } from '@waterfallmusic/sdk/constellation/faces/junglegym'
import { surface as notemotel } from '@waterfallmusic/sdk/constellation/faces/notemotel'
import { surface as chopmarina } from '@waterfallmusic/sdk/constellation/faces/chopmarina'
import { surface as wetheaven } from '@waterfallmusic/sdk/constellation/faces/wetheaven'
import { surface as pumphouse } from '@waterfallmusic/sdk/constellation/faces/pumphouse'
const layouts: Record<string, Surface> = {
  rifflelive: ({ power, programs, art, notice, dials }) => html`
    <section class="riffle-deck">
      <div class="rf-programs">${power}${programs}</div>${notice}
      ${art}
      <div class="rf-mix">${dials('smooth gain $level', 'slide')}</div>
    </section>`,
  rainradar,
  junglegym,
  notemotel,
  notemotelbox: notemotel,
  chopmarina,
  wetheaven,
  pumphouse,

  ...s01,
  ...s02,
  ...s03,
  ...s04,
  ...s05,
  ...s06,
  ...s07,
  ...s08,
  ...s09,
  ...s10,
  ...s11,
  ...s12,
}
import { keyButton } from '@waterfallmusic/sdk/choice'
import { html, type TemplateResult } from 'lit'
import { waterfallMark } from '@waterfallsim/studio/ui/waterfall-mark'
import type { DeviceDefinition, DeviceDial, DevicePatch } from '@waterfallmusic/sdk/constellation/parameters'
import { control, deviceFinish, type DeviceWiring } from '@waterfallmusic/sdk/constellation/faces/controls'

type Style = 'slide' | 'rail' | 'dial'
/** Each design owns the composition. The host supplies connected parts only. */
export type Surface = (parts: {
  name: TemplateResult
  brand: TemplateResult
  power: TemplateResult
  art: TemplateResult
  programs: TemplateResult
  inlet: TemplateResult
  outlets: TemplateResult | null
  performance: TemplateResult | null
  notice: TemplateResult | null
  dials: (keys: string, style?: Style) => TemplateResult | null
}) => TemplateResult
interface SurfaceState {
  spec: DeviceDefinition & { id: string; title: string; accent: string }
  dials: DeviceDial[]
  patch: DevicePatch
  change: (patch: DevicePatch) => void
  wiring?: DeviceWiring | undefined
  on: boolean
  toggle: () => void
  /** The titlebar around it shows the power and the presets. */
  titled?: boolean | undefined
  alert?: string
  level?: { dial: DeviceDial; value: number; change: (value: number) => void }
  art: TemplateResult
  inlet: TemplateResult | null
  outlets?: TemplateResult | null
  performance?: TemplateResult
  programs: TemplateResult
}

const menus = new Set(['voiceKit', 'sourceCard', 'pitchedSource'])
// Keeps the place of the power or the presets in a layout. A wrapper with
// nothing else in it hides too, so the artwork closes up.
const inTitlebar = html`<i class="in-titlebar" hidden></i>`
export function instrumentSurface(s: SurfaceState) {
  const { spec, patch, wiring, level } = s
  const layout = layouts[spec.id]
  if (!layout) throw RangeError('Missing instrument layout ' + spec.id)
  const dials = new Map(s.dials.filter(d => !d.hidden).map(d => [d.key, d]))
  const make = (d: DeviceDial, mode: Style) =>
    control(
      d,
      Math.min(d.max, Math.max(d.min, patch[d.key]!)),
      v => s.change({ [d.key]: v }),
      wiring,
      false,
      mode,
    )
  const sources = s.dials.filter(d => !d.hidden && menus.has(d.key))
  const face = layout({
    name: html`<strong class="instrument-name">${spec.title}</strong>`,
    brand: html`<span class="imprint">${waterfallMark}</span>`,
    power: s.titled
      ? inTitlebar
      : html`<span class="topline">${keyButton(
          html,
          { label: spec.title + ' power', class: 'power', pressed: s.on },
          html`<svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M10 2v8M5 5a7 7 0 1 0 10 0"/></svg>${s.on ? 'On' : 'Off'}`,
          s.toggle,
        )}</span>`,
    notice: s.alert ? html`<small role="status" class="warning">${s.alert}</small>` : null,
    programs: s.titled ? inTitlebar : s.programs,
    art: html`<div class="scope">${s.art}</div>`,
    inlet:
      s.inlet || sources.length
        ? html`<div class="connections">${s.inlet}${sources.map(d => make(d, 'slide'))}</div>`
        : html``,
    outlets: s.outlets ?? null,
    performance: s.performance ?? null,
    dials(keys, mode = 'slide') {
      // A dial that is not in use leaves its place empty. Lit tells the dials apart by their
      // place, and would otherwise hand the one under the pointer to its neighbour.
      const items = keys
        .trim()
        .split(/\s+/)
        .map(key => {
          if (key === '$level' && level)
            return control(level.dial, level.value, level.change, wiring, true, mode)
          const d = dials.get(key)
          return d && !menus.has(key) ? make(d, mode) : null
        })
      return items.some(Boolean) ? html`<div class="cluster" data-style=${mode}>${items}</div>` : null
    },
  })
  return html`<article data-instrument=${spec.id} aria-label=${spec.title} style=${deviceFinish(spec)}>${face}<div class="casting" aria-hidden="true">${waterfallMark}</div></article>`
}
