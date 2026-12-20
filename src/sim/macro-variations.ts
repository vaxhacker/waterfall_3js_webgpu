import type { Settings } from './settings'
import type { SceneMacro } from './macro-dials'
import { gestures, type GestureId } from './macro-gestures'
import { layouts } from './macro-layouts'
import { phrases, type Phrase } from './macro-phrases'
import { scores, type Score } from './macro-scores'
import { reversedStroke } from './macro-recipes'
import { macros } from './macros'

export interface MacroVariation {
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

const arrangements = new Map<string, Score>()
const plans = Object.entries(layouts)
for (const [name, layout] of plans) {
  const score = scores[name]
  if (score) arrangements.set(layout.join(), score)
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

// Each row gives the backing parts in score order. The lead takes its
// authored direction, the other faders follow or answer at lower intensity.
// A zero leaves one part exactly at centre in every variation.
const backing = [
  [100, 48, 0, -18, 27, -11, 18, 35],
  [-49, 100, 18, 13, -27, 37, 0, -22],
  [-69, -59, 100, -73, -52, -45, -37, 0],
  [51, 65, -40, 100, 30, 0, 27, 22],
  [-21, 31, 23, 0, 100, -28, -25, -33],
  [18, 0, 25, 38, 41, 100, -12, 43],
  [-31, -34, -27, -36, 0, -15, 100, -51],
  [0, 22, 51, 23, 59, 30, 41, 100],
] as const

const fallback: Score = ['', 1, 2, -5, 4, 3, 6, -7, 8]

function scoreFor(ids: readonly (GestureId | undefined)[]): Score {
  const exact = arrangements.get(ids.join())
  if (exact) return exact
  // One or two edited faders can keep their neighbours in performance
  // order. If two scenes fit the surviving assignments, use a neutral order.
  if (ids.filter(Boolean).length < 6) return fallback
  let found: Score | undefined
  for (const [name, plan] of plans) {
    if (ids.some((id, i) => id && id !== plan[i])) continue
    if (found) return fallback
    found = scores[name]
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

const cache = new WeakMap<readonly SceneMacro[], readonly MacroVariation[]>()

function partAt<T>(parts: readonly T[], index: number): T {
  const part = parts[index]
  if (part === undefined) throw Error('Incomplete macro arrangement')
  return part
}

export function macroVariations(s: Settings): readonly MacroVariation[] {
  const bank = macros(s)
  const saved = cache.get(bank)
  if (saved) return saved

  const ids = bank.map(gesture)
  const [opening, ...parts] = scoreFor(ids)
  const voices = bank.map((slot, i) => {
    const id = ids[i]
    return id ? phrases[id] : custom(slot, i)
  })
  const names = new Set<string>()
  const variations = backing.map((row, lead) => {
    const positions = Array<number>(bank.length).fill(50)
    const directions = parts.map((part, i) => {
      const index = Math.abs(part) - 1
      const [strength, left, right] = partAt(voices, index)
      const delta = i === lead ? Math.sign(part) * Math.abs(strength) * 10 : Math.round(strength * partAt(row, i) / 10)
      positions[index] = (500 + delta) / 10
      return delta > 0 ? right : left
    })
    const [title, action] = partAt(directions, lead)
    const supporting = row.reduce<number>((best, value, i) =>
      i !== lead && Math.abs(value) > Math.abs(partAt(row, best)) ? i : best, lead ? 0 : 1)
    const [, answer] = partAt(directions, supporting)
    const preferred = lead === 0 && opening && ids[Math.abs(parts[0]) - 1] ? opening : title
    const name = names.has(preferred) ? `${preferred} ${lead + 1}` : preferred
    names.add(name)
    const description = `${sentence(action)} ${sentence(answer)}`
    return { name, description, positions }
  })
  cache.set(bank, variations)
  return variations
}
