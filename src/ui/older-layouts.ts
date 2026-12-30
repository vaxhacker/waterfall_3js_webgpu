import { html, nothing } from 'lit'
import { readAppPatch } from '@waterfallsim/studio/scene/config'
import { entryBays } from '@waterfallsim/studio/scene/hall-programs'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { destinations, entrances, rivers, type Route } from '@waterfallsim/studio/scene/waterway'
import type { Display } from '@waterfallsim/studio/ui/spectra-display'
import type { SpectraView } from '@waterfallsim/studio/ui/spectra-plot'

// Waterway and Meters kept their own layouts on this device. The apps that
// took over their work list them for recall. Nothing here writes to storage.
export interface Older<T> { name: string; data: T }
type Store = Pick<Storage, 'getItem'>
const read = (key: string, storage: () => Store): unknown => {
  try { return JSON.parse(storage().getItem(key) ?? 'null') } catch { return null }
}
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
const local = () => localStorage

function wholeRoute(value: unknown): Route | undefined {
  const { source, entry, destination, fit } = record(value)
  const known = (list: readonly string[], item: unknown) => typeof item === 'string' && list.includes(item)
  if (!known(['Match', 'Hidden', ...rivers], source) || !known(['Match', ...entrances], entry) ||
    !known(destinations, destination) || (fit !== undefined && !known(['room', 'banks'], fit))) return undefined
  return value as Route
}

/** A complete layout chose the channel, the entrance and the place together. */
export function routePatch(s: Settings, { source, entry, destination: to, fit }: Route): Partial<Settings> {
  const patch: Partial<Settings> = {
    riverEnabled: source !== 'Hidden', waterwayEntry: entry,
    hallBypass: to !== 'Liminal Spaces', resortEnabled: to === 'Riveria' || to === 'Industrial basin',
  }
  if (source !== 'Hidden') patch.waterwaySource = source
  if (to === 'Liminal Spaces') {
    patch.hallBays = s.hallBays || entryBays
    patch.hallCut = fit === 'room' ? 1 : fit === 'banks' ? 0 : 2
  } else if (patch.resortEnabled) {
    patch.resortReplace = fit === 'banks' ? 0 : 1
    const industrial = s.resortRail > 0 && !s.resortShades
    if ((to === 'Industrial basin') !== industrial) Object.assign(patch, industrial
      ? { resortRail: 0, resortShades: 5, resortConcrete: 0, resortRust: 3 }
      : { resortRail: 1.1, resortShades: 0, resortConcrete: 96, resortRust: 46 })
  } else if (to !== 'Gorge') {
    patch.region = to === 'Lake' ? 'Lake cliff' : to === 'Cavern' ? 'Cavern' : 'Ancient ruins'
  }
  return patch
}

/** Complete layouts first, then the channel and entrance styles saved as presets. */
export function waterwayLayouts(storage = local): Older<(s: Settings) => Partial<Settings>>[] {
  const layouts: Older<(s: Settings) => Partial<Settings>>[] = []
  const rows = read('cascade.waterways.v1', storage)
  if (Array.isArray(rows)) for (const row of rows) {
    const { name, route } = record(row), whole = wholeRoute(route)
    if (typeof name === 'string' && whole) layouts.push({ name: name + ' · ' + whole.destination, data: s => routePatch(s, whole) })
  }
  const keys = new Set(['waterwaySource', 'waterwayEntry'])
  const presets = read('waterfallsim.app-presets.v1.waterway', storage)
  if (Array.isArray(presets)) for (const row of presets) {
    const { name, data } = record(row)
    if (typeof name !== 'string' || !name.trim() || name.length > 60) continue
    try {
      const patch = readAppPatch(record(data).patch, keys)
      layouts.push({ name: name + ' · Preset', data: () => ({ ...patch }) })
    } catch { /* One damaged preset leaves the others available. */ }
  }
  return layouts
}

const panels: Record<string, SpectraView> = {
  Levels: 'Levels', Minimal: 'Levels', 'RMS values': 'Levels', History: 'Level history',
  Goniometer: 'Stereo field', Loudness: 'Loudness', 'LU values': 'Loudness',
}
const builtins = ['Studio', 'Compact', 'Loudness review', 'Stereo check', 'Dynamics', 'All panels', 'K-12', 'K-14', 'K-20']
export interface MeterLayout { view: SpectraView; display: Partial<Display> }

/** Meters showed several panels at once. Panels which share a view here make
 * one entry that names them all. It sets every dial Meters had, within the
 * limits and with the defaults of Meters, so nothing carries over from the
 * layout before and the View menu keeps to the same layout. Targets, weighting and custom colors have no place to go. */
export function meterLayouts(storage = local): Older<MeterLayout>[] {
  const { saved } = record(read('waterfallsim.meters.v1', storage))
  const layouts: Older<MeterLayout>[] = []
  for (const [name, value] of Object.entries(record(saved))) {
    // Meters never listed these names either.
    if (!name.trim() || name.length > 48 || builtins.includes(name)) continue
    const s = record(value)
    const number = (key: string, initial: number, min: number, max: number) =>
      typeof s[key] === 'number' && Number.isFinite(s[key]) ? Math.max(min, Math.min(s[key], max)) : initial
    const shown = Array.isArray(s.visible)
      ? s.visible.filter((panel): panel is string => typeof panel === 'string' && Object.hasOwn(panels, panel)) : []
    const views = new Map<SpectraView, Set<string>>()
    for (const panel of shown.length ? shown : ['Levels', 'Goniometer', 'LU values']) {
      // These two drew loudness instead of levels when asked to.
      const view = s.dynamics === 'Loudness' && (panel === 'Levels' || panel === 'Minimal') ? 'Loudness' : panels[panel]!
      views.set(view, (views.get(view) ?? new Set()).add(panel))
    }
    const span = number('span', 60, 12, 108), seconds = number('seconds', 30, 1, 120)
    for (const [view, names] of views) {
      const display: Partial<Display> = {
        range: span, history: seconds, duration: seconds, peaks: number('hold', 1.5, 0, 10),
        // One dial serves both views here. Meters had a range for each.
        levels: view === 'Loudness' ? number('luSpan', 54, 12, 96) : span,
        zoom: number('zoom', 1, .25, 4), trail: number('fade', .45, .05, 5),
        // Brightness was for the goniometer trace alone.
        light: view === 'Stereo field' ? number('brightness', 86, 10, 100) * 100 / 86 : 100,
      }
      layouts.push({ name: name + ' · ' + [...names].join(', '), data: { view, display } })
    }
  }
  return layouts
}

/** Lists what an older app saved. Absent unless this device has some. */
export function olderPicker<T>(app: string, hint: string, items: readonly Older<T>[], recall: (data: T) => void) {
  if (!items.length) return nothing
  const label = 'Saved ' + app + ' layouts'
  return html`<label class="older" data-tip=${hint}><span>${label}</span>
    <select aria-label=${label} aria-description=${hint} @change=${(event: Event) => {
      const select = event.currentTarget as HTMLSelectElement
      const item = items[select.selectedIndex - 1]
      // Back to the prompt, so the same layout can be chosen again.
      select.selectedIndex = 0
      if (item) recall(item.data)
    }}>
      <option value="">Choose a layout…</option>
      ${items.map((item, i) => html`<option value=${i}>${item.name}</option>`)}
    </select></label>`
}
