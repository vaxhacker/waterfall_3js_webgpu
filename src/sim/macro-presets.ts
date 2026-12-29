import type { Settings } from '@waterfallsim/studio/scene/settings'
import { primaryMacroCount, type SceneMacro } from '@waterfallsim/studio/scene/macro-dials'
import { gestures, type GestureId } from '@waterfallsim/studio/scene/macro-gestures'
import { backing, type Accompaniment } from '@waterfallsim/studio/scene/macro-backing'
import { arrangement, layouts } from '@waterfallsim/studio/scene/macro-layouts'
import { phrases, type Phrase } from '@waterfallsim/studio/scene/macro-phrases'
import { scores, type Score } from '@waterfallsim/studio/scene/macro-scores'
import { reversedStroke } from '@waterfallsim/studio/scene/macro-recipes'
import { macros } from '@waterfallsim/studio/scene/macros'

export interface FactoryMacroPreset {
  readonly name: string
  readonly description: string
  readonly positions: readonly number[]
}

// Recognise the actual assignments. The edited scene can have moved a long
// way from its original settings, including through A/B or a saved bank.
const assignments = new Map<string, GestureId>()
for (const id of Object.keys(gestures) as GestureId[]) {
  const [, ...links] = gestures[id]
  assignments.set(links.map(([key]) => key).join(), id)
}

type Chart = { score: Score; backing: Accompaniment }
const charts = new Map<string, Chart>()
const plans = Object.entries(layouts)
for (const [name, plan] of plans) {
  const score = scores[name]
  const ensemble = arrangement(plan)
  if (score && ensemble) charts.set(plan.join(), { score, backing: ensemble.backing })
}

function gesture(slot: SceneMacro) {
  const controls = slot.targets.filter(({ key }) => !key.startsWith('audio'))
  const id = assignments.get(controls.map(({ key }) => key).join())
  if (!id) return
  const [name, ...links] = gestures[id]
  // A reversed, renamed or partially reassigned fader needs its own words.
  if (name !== slot.label) return
  for (const [i, { key, home, low, high }] of controls.entries()) {
    const reverse = reversedStroke(key, home)
    const link = links[i]
    if (!link || (high - low) * link[1] * (reverse ? -1 : 1) <= 0) return
  }
  return id
}

const fallback: Chart = { score: ['', 1, 2, -5, 4, 3, 6, -7, 8], backing: 'custom' }

function chartFor(ids: readonly (GestureId | undefined)[]): Chart {
  const exact = charts.get(ids.join())
  if (exact) return exact
  // One or two edited faders can keep their neighbours in performance
  // order. If two scenes fit the surviving assignments, use a neutral order.
  if (ids.filter(Boolean).length < 6) return fallback
  let found: Chart | undefined
  for (const [, plan] of plans) {
    if (ids.some((id, i) => id && id !== plan[i])) continue
    if (found) return fallback
    found = charts.get(plan.join())
  }
  return found ?? fallback
}

const sentence = (action: string) => `${action.charAt(0).toUpperCase()}${action.slice(1)}.`

function custom({ label, targets }: SceneMacro, index: number): Phrase {
  const number = index + 1
  const title = [...label.trim()].slice(0, 16).join('') || `Macro ${number}`
  const action = targets.length ? label : `unassigned fader ${number}`
  return [30, [`${title} down`, `lower ${action}`], [`${title} up`, `raise ${action}`]]
}

const cache = new WeakMap<readonly SceneMacro[], readonly FactoryMacroPreset[]>()

function partAt<T>(parts: readonly T[], index: number): T {
  const part = parts[index]
  if (part === undefined) throw Error('Incomplete macro arrangement')
  return part
}

export function macroPresets(s: Settings): readonly FactoryMacroPreset[] {
  const bank = macros(s)
  const saved = cache.get(bank)
  if (saved) return saved

  const ids = bank.slice(0, primaryMacroCount).map(gesture)
  const chart = chartFor(ids)
  const [opening, ...parts] = chart.score
  const rows = backing[chart.backing]
  const voiced = bank.map(({ targets }, i) =>
    chart !== fallback && i < 7 && targets.some(({ key }) => key.startsWith('audio')),
  )
  const voices = bank.map((slot, i) => {
    const id = ids[i]
    return id ? phrases[id] : custom(slot, i)
  })
  const names = new Set<string>()
  const presets = rows.map((row, lead) => {
    const positions = Array<number>(bank.length).fill(50)
    let reply = 0
    let greatestTravel = -1
    const directions = parts.map((part, i) => {
      const index = Math.abs(part) - 1
      const [strength, left, right] = partAt(voices, index)
      const stroke = i === lead ? Math.sign(part) * Math.abs(strength) : strength
      // Move instrumental responses one quarter of the way toward
      // 64% of a full stroke, preserving polarity, rests and leads.
      const amount = partAt(row, i)
      const pressure = voiced[index] && i !== lead ? 0.75 * amount + 16 * Math.sign(amount) : amount
      const delta = Math.round(stroke * pressure / 10)
      if (i !== lead && Math.abs(delta) > greatestTravel) {
        greatestTravel = Math.abs(delta)
        reply = i
      }
      positions[index] = (500 + delta) / 10
      return delta > 0 ? right : left
    })
    const [title, action] = partAt(directions, lead)
    const [, answer] = partAt(directions, reply)
    const preferred = lead === 0 && opening && ids[Math.abs(parts[0]) - 1] ? opening : title
    const name = names.has(preferred) ? `${preferred} ${lead + 1}` : preferred
    names.add(name)
    const description = `${sentence(action)} ${sentence(answer)}`
    return { name, description, positions }
  })
  // Follow the scene's phrasing but leave enough room between adjacent
  // presets for whole-number sound controls. Two different bars should
  // never land on the same actual pair of parameter values.
  const stops = [12, 23, 34, 45, 55, 66, 77, 88] as const
  for (let i = primaryMacroCount; i < bank.length; i++) {
    const partner = (i - primaryMacroCount + 2) % primaryMacroCount
    const ordered = [...presets].sort((a, b) => a.positions[partner]! - b.positions[partner]!)
    ordered.forEach(({ positions }, rank) => { positions[i] = partAt(stops, rank) })
  }
  cache.set(bank, presets)
  return presets
}
