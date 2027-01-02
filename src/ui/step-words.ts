import { opens, type Origin, type Step, type StepKind, type Visit } from '@waterfallsim/studio/scene/edit-history'
import { isMacro } from '@waterfallsim/studio/scene/macro-dials'
import { channelOf, routeBits } from '@waterfallsim/studio/scene/lfo-sources'
import { structureChanges } from '@waterfallsim/studio/scene/scene-changes'
import { defaults, presets, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { describeChanges } from '@waterfallsim/studio/ui/setting-changes'
import type { SettingChange } from '@waterfallsim/studio/ui/setting-row'

export interface StepWords {
  readonly name: string
  /** What it did, short enough for one line. */
  readonly effect: string
  readonly changes: ReadonlyMap<Field, SettingChange>
  /** Changes that belong to no single setting. */
  readonly structure: readonly string[]
  /** The change that names the step, if one does. */
  readonly lead?: SettingChange
}

const ways: Partial<Record<StepKind, string>> = {
  open: 'Opened', browse: 'Browsed to', shuffle: 'Randomized', import: 'Opened from a file or JSON',
  link: 'Opened from a share', morph: 'Morphed to', tour: 'Stopped a tour here',
  session: 'Opened from an earlier session',
}
export const sceneName = ({ index }: Visit) => presets[index]?.name ?? 'Scene'
export const amount = (count: number, noun: string) => `${count.toLocaleString('en')} ${noun}${count === 1 ? '' : 's'}`
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
/** These move other settings along. Name the choice, not its followers. */
const leading: readonly Field[] = ['theme', 'liquid', 'path', 'region', 'look']

/** What moves a setting, such as "LFO A 40%". A step holds only what it
 * changed, so say nothing about the amounts if they are not in it. */
function connections(side: Step['after'], key: Parameter) {
  if (!side.routes) return ''
  const mask = side.routes[key] ?? 0
  const names = routeBits.flatMap((bit) => {
    const id = channelOf(bit), name = id ? `LFO ${id}` : 'Sidechain', amount = side.routeAmounts && (side.routeAmounts[key]?.[bit] ?? 1)
    return mask & bit ? [amount === undefined ? name : `${name} ${Number((amount * 100).toPrecision(3))}%`] : []
  })
  return names.join(', ') || 'Not connected'
}

/** A new connection leaves the value alone. Tell what moves the setting then,
 * or nothing if that is the same on both sides. */
function reconnected({ before, after }: Step, key: Field, change: SettingChange): SettingChange {
  if (!change.rewired || change.was !== change.now) return change
  const was = connections(before, key as Parameter), now = connections(after, key as Parameter)
  return was === now ? { was: '', now: '', rewired: true } : { was, now, rewired: false }
}

function edited(step: Step): StepWords {
  // Only what a step changed is known. The rest is equal on both sides.
  const from: Settings = Object.assign(Object.create(defaults), step.before)
  const to: Settings = Object.assign(Object.create(defaults), step.after)
  const changes = new Map([...describeChanges(from, to, Object.keys(step.after))].map(([key, change]) => [key, reconnected(step, key, change)]))
  const structure = structureChanges(from, to)
  const count = changes.size + structure.length
  const moved = ({ was, now }: SettingChange) => (was === now ? 'automation changed' : `${was} → ${now}`)
  const about = (name: string, change: SettingChange): StepWords =>
    ({ name, changes, structure, lead: change, effect: count > 1 ? `${moved(change)}, moves ${amount(count - 1, 'other')}` : moved(change) })

  if (!count && step.after.audioLevel !== undefined && step.before.audioLevel === step.after.audioLevel)
    return { name: settingLabel('audioLevel'), effect: 'Changed the other deck', changes, structure }
  const [first] = changes
  if (step.kind === 'mix') return { name: 'Applied the A/B mix', effect: amount(count, 'setting'), changes, structure }
  if (first && count === 1) return about((isMacro(first[0]) && step.macro) || settingLabel(first[0]), first[1])
  const lead = [...changes.keys()].find(isMacro) ?? leading.find((key) => changes.has(key))
  const change = lead && changes.get(lead)
  if (step.origin.control) return { name: step.origin.control, effect: amount(count, 'setting'), changes, structure }
  if (lead && change) return about((isMacro(lead) && step.macro) || settingLabel(lead), change)
  if (!first) return { name: capital(structure[0] ?? 'Scene data'), effect: 'changed', changes, structure }
  return { name: settingLabel(first[0]), effect: `${moved(first[1])}, and ${amount(count - 1, 'other')}`, changes, structure, lead: first[1] }
}

// Steps are replaced, never altered, so their words can be kept.
const kept = new WeakMap<Step, StepWords>()
export function stepWords(step: Step): StepWords {
  let words = kept.get(step)
  if (!words) {
    words = opens(step)
      ? { name: sceneName(step.visit), effect: ways[step.kind] ?? 'Opened', changes: new Map(), structure: [] }
      : edited(step)
    kept.set(step, words)
  }
  return words
}

/** How long a drag took, for the details. */
export function describeInput({ input, lasted }: Origin) {
  if (!input) return ''
  return input === 'Drag' && lasted ? `Drag, ${(lasted / 1000).toFixed(1)} s` : input
}

export const clockTime = (at: number) =>
  new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })
/** The day and the time, as short as people say it. */
export function dayTime(at: number, now = Date.now()) {
  const date = new Date(at), today = new Date(now), yesterday = new Date(now)
  yesterday.setDate(today.getDate() - 1)
  const day = date.toDateString() === today.toDateString() ? 'Today' : date.toDateString() === yesterday.toDateString() ? 'Yesterday'
    : date.toLocaleDateString([], { month: 'short', day: 'numeric', ...(date.getFullYear() === today.getFullYear() ? {} : { year: 'numeric' }) })
  return `${day}, ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
}
/** The time, with the day if that was not today. */
export const stepTime = (at: number) => {
  const day = new Date(at)
  return (day.toDateString() === new Date().toDateString() ? '' : day.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ') + clockTime(at)
}
