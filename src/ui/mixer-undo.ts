import type { levelUndo } from '../sim/arrival'
import { EditLinks } from '../sim/edit-links'
import type { Settings } from '../sim/settings'
import { matchesRecipe } from './recipes'

type Patch = Partial<Settings>
type Key = keyof Settings

export interface MixerUndo {
  before: Patch
  after: Patch
  links: EditLinks
  levels: ReturnType<typeof levelUndo>
}

const pick = (s: Settings, keys: Key[]): Patch =>
  Object.fromEntries(keys.map(key => [key, s[key]]))

/** A preset or strip reset can move arms outside the desk. Use the
 * accepted authored values, including a hand-adjusted pivot. */
export function mixerUndo(base: Settings, patch: Patch, applied: Settings, levels: MixerUndo['levels']): MixerUndo | undefined {
  if (!matchesRecipe(applied, patch)) return
  const keys = (Object.keys(patch) as Key[]).filter(key => base[key] !== applied[key])
  // An audible preset can wake routed Falls without naming the power flag.
  if (base.fallsOff !== applied.fallsOff && !keys.includes('fallsOff')) keys.push('fallsOff')
  const links = new EditLinks()
  const after = pick(applied, keys)
  links.record(base, after)
  links.accept(applied)
  if (keys.length || links.changed) return { before: pick(base, keys), after, links, levels }
}

export function canUndoMix(edit: MixerUndo, now: Settings) {
  return edit.links.current(now, edit.after)
}
