import { deviceKeys, isReturn, localPatch, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { tapeKey, tapePatch, type TapeHead } from '@waterfallsim/studio/scene/tape-design'
import type { Parameter } from '@waterfallsim/studio/scene/settings'

/**
 * Every saved tape control has a single owner. Master and the source
 * strips use the insert map. Tape A and B keep their own head controls
 * and bypass keys. Resolve this here so the panel, linked edits
 * and rack changes always read and write the same setting.
 */
export function deckKey(id: TrackId, field: keyof TapeHead): Parameter {
  return isReturn(id) ? tapeKey(id, field) : deviceKeys(id)[tapeKey('Tape', field)]
}

export function tapePower(id: TrackId) {
  return isReturn(id) ? (`audio${id}HeadBypass` as const) : deviceKeys(id).audioTapeBypass
}

/** Recalling a program turns on just this head. Returns are wet-only,
 * so their sends, return level and the rest of the rack stay untouched. */
export function deckProgram(id: TrackId, values: Partial<TapeHead>) {
  return isReturn(id)
    ? { ...tapePatch(id, values), [tapePower(id)]: 0 }
    : localPatch(id, tapePatch('Tape', values))
}
