import { EditLinks } from '../sim/edit-links'
import type { Settings } from '../sim/settings'
import { matchesRecipe } from './preset-picker'

type Patch = Partial<Settings>
type Key = keyof Settings

export interface MixerUndo {
  before: Patch
  after?: Patch
  links?: EditLinks
}

const pick = (s: Settings, keys: Key[]): Patch =>
  Object.fromEntries(keys.map(key => [key, s[key]]))

/** A preset or strip reset can move arms outside the desk. Use the
 * accepted authored values, including a hand-adjusted pivot. */
export function mixerUndo(base: Settings, patch: Patch, applied: Settings): MixerUndo | undefined {
  if (!matchesRecipe(applied, patch)) return
  const keys = (Object.keys(patch) as Key[]).filter(key => base[key] !== applied[key])
  const links = new EditLinks()
  const after = pick(applied, keys)
  links.record(base, after)
  links.accept(applied)
  const before = links.include(pick(base, keys))
  if (Object.keys(before).length) return { before, after, links }
}

export function canUndoMix(edit: MixerUndo, now: Settings) {
  return (!edit.after || matchesRecipe(now, edit.after)) && (!edit.links || edit.links.matches(now))
}
