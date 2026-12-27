import type { Settings } from '../sim/settings'
import { matchesRecipe } from './preset-picker'

type Patch = Partial<Settings>
type Key = keyof Settings

export interface MixerUndo {
  before: Patch
  after?: Patch
}

const pick = (s: Settings, keys: Iterable<Key>): Patch =>
  Object.fromEntries(Array.from(keys, key => [key, s[key]]))

/** A preset or strip reset can also move an arm, or change only its pivot
 * while another hand keeps the dial still. Use the accepted authored values,
 * never a live sample or a second application without those hands. */
export function mixerUndo(base: Settings, patch: Patch, applied: Settings): MixerUndo | undefined {
  if (!matchesRecipe(applied, patch)) return
  const keys = new Set((Object.keys(patch) as Key[]).filter(key => base[key] !== applied[key]))
  const { source, targets } = base.octopus
  const input = keys.has(source)
  const linked = targets.length && (input || targets.some(t => keys.has(t.key)))
  if (input) for (const { key } of targets) if (base[key] !== applied[key]) keys.add(key)
  if (base.macroMap !== applied.macroMap) keys.add('macroMap')
  if (base.octopus !== applied.octopus) keys.add('octopus')
  if (!keys.size) return
  // Supplying the original assignments makes this a restore. Running the
  // input backwards could move a child that the preset never changed.
  if (linked) keys.add('octopus')
  const before = pick(base, keys)
  if (linked) {
    keys.add(source)
    if (input) for (const { key } of targets) keys.add(key)
  }
  return { before, after: pick(applied, keys) }
}

/** Edits made outside the desk also count. Do not feed an old preset
 * back through a newly connected input or overwrite a newer pivot. */
export function canUndoMix(edit: MixerUndo, now: Settings) {
  if (!edit.after) return true
  if (!matchesRecipe(now, edit.after)) return false
  const { source, targets } = now.octopus
  return !!edit.after.octopus || !targets.length ||
    (!Object.hasOwn(edit.before, source) && !targets.some(t => Object.hasOwn(edit.before, t.key)))
}
