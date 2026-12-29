import { macroKeys, type MacroKey } from '@waterfallsim/studio/scene/macro-dials'
import { macros } from '@waterfallsim/studio/scene/macros'
import { pictureBlocked } from '@waterfallsim/studio/scene/octopus'
import { channels, frequency, type Channel } from '@waterfallsim/studio/scene/modulation'
import { defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { children, display, percent, signalName } from '@waterfallsim/studio/ui/input-routing'
import { known } from '@waterfallsim/studio/ui/setting-finder'
import { placeOf } from '@waterfallsim/studio/ui/setting-tree'

/** Something that moves a setting by itself. */
export type Mover = { readonly name: string; readonly detail: string } & (
  | { readonly kind: 'lfo'; readonly bit: number; readonly channel: Channel }
  | { readonly kind: 'sidechain'; readonly bit: 16 }
  | { readonly kind: 'px24' }
  | { readonly kind: 'octopus'; readonly key: Parameter }
  | { readonly kind: 'macro'; readonly key: MacroKey }
)

const sidechain = 16
const connected = (s: Settings, key: Parameter) => {
  const mask = s.routes[key] ?? 0
  return [...channels.filter((_, i) => mask & (1 << i)).map((id) => `LFO ${id}`), ...(mask & sidechain ? ['Sidechain'] : [])]
}

function link(s: Settings, key: Parameter, bit: number) {
  const range = s.routeRanges[key]?.[bit]
  const amount = percent(s.routeAmounts[key]?.[bit] ?? 1)
  return range ? `${amount}, from ${display(key, range.min)} to ${display(key, range.max)}` : amount
}

/** Every LFO, sidechain and macro assigned to a setting, with its amount. */
export function moversOf(s: Settings, field: Field): readonly Mover[] {
  const key = field as Parameter
  const mask = s.routes[key] ?? 0
  const found: Mover[] = []
  if (s.px24?.on) s.px24.lanes.forEach((lane, i) => {
    if (lane.key === key && !lane.muted)
      found.push({ kind: 'px24', name: 'PX-24 · ' + 'AB'[i],
        detail: lane.length + ' steps · ' + display(key, lane.low) + ' to ' + display(key, lane.high) })
  })
  for (const [i, channel] of channels.entries()) {
    const bit = 1 << i
    if (!(mask & bit)) continue
    const rate = Number(frequency(s, channel).toPrecision(2))
    found.push({ kind: 'lfo', bit, channel, name: `LFO ${channel}`, detail: `${s[`shape${channel}`]}, ${rate} Hz · ${link(s, key, bit)}` })
  }
  if (mask & sidechain)
    found.push({ kind: 'sidechain', bit: sidechain, name: 'Sidechain', detail: `${signalName(s.chainLanes[key] ?? 0)} · ${link(s, key, sidechain)}` })
  for (const [i, { label, targets }] of macros(s).entries()) {
    const target = targets.find((item) => item.key === key)
    const macro = macroKeys[i]
    if (!target || !macro) continue
    // A macro can be moved by an LFO of its own. Say so here, or the
    // setting would seem to move for no reason.
    const by = connected(s, macro)
    found.push({ kind: 'macro', key: macro, name: `Macro ${i + 1} · ${label}`,
      detail: `${display(key, target.low)} to ${display(key, target.high)}${by.length ? ` · moved by ${by.join(', ')}` : ''}` })
  }
  const arm = s.octopus.targets.find(t => t.key === key)
  if (arm) {
    const { source, mix } = s.octopus
    const blocked = pictureBlocked(s, key)
    const by = mix ? mix.sources.map(({ lane }) => typeof lane === 'number' ? signalName(lane) :
      lane === 'Manual' ? lane : 'LFO ' + lane) : connected(s, source).filter(name => !blocked || name !== 'Sidechain')
    if (!mix) for (const [i, slot] of macros(s).entries()) {
      if (!slot.targets.some(t => t.key === source)) continue
      const via = connected(s, macroKeys[i]!)
      if (via.length) by.push(via.join(', ') + ' via ' + slot.label)
    }
    const range = display(key, arm.low) + ' to ' + display(key, arm.high)
    found.push({ kind: 'octopus', key: source, name: 'Octopus · ' + (mix ? mix.bypass ? 'Bypassed' : mix.mode : settingLabel(source)),
      detail: [range, by.length ? 'moved by ' + by.join(', ') : '', blocked ? 'Picture input skipped' : '']
        .filter(Boolean).join(' · ') })
  }
  return found
}

/** The settings a macro or an Octopus input moves. */
export const movedBy = (s: Settings, field: Field): readonly Field[] =>
  children(s, field as Parameter)

let places: Map<string, Field[]> | undefined
/** The other settings in the same folder, in the order they are declared. */
export function besideSetting(field: Field): readonly Field[] {
  if (!places) {
    places = new Map()
    for (const key of Object.keys(defaults)) {
      if (!known(key)) continue
      const place = placeOf(key)
      const list = places.get(place)
      if (list) list.push(key)
      else places.set(place, [key])
    }
  }
  return (places.get(placeOf(field)) ?? []).filter((key) => key !== field)
}

/** The part of a name its folder does not already say. */
export function shortLabel(field: Field) {
  const label = settingLabel(field)
  const place = placeOf(field).toLowerCase()
  const words = label.split(' · ')
  while (words.length > 1 && place.includes(words[0]!.toLowerCase())) words.shift()
  return words.join(' · ')
}
