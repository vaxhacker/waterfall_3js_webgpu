/**
 * What the rack of a track holds, and the change to the scene when one is added,
 * removed or moved.
 */
import { availableEffects, effectDials, effectOrder, rackEffects, type RackEffect } from './effect-chains'
import { deviceKeys, eqFields, type TrackId } from './insert-design'
import { defaults, type Settings } from '../../settings/settings'
import { unreachable } from '../../core/typed'

export type InsertEdit = { add: RackEffect } | { remove: RackEffect } | { move: RackEffect; to: number }

/** Legacy scenes have a fixed set of processors, most at unity or bypassed.
 * Expose existing processing without editing the scene just by looking at it.
 * Use the base settings, so a modulation crossing zero cannot move a device. */
export function rackOrder(s: Settings, id: TrackId): readonly RackEffect[] {
  const saved = s.effectChains?.[id]
  if (saved) return saved
  const keys = deviceKeys(id)
  const routed = (key: keyof Settings) => !!s.routes?.[key as keyof Settings['routes']]
  return effectOrder(s, id).filter((effect) => {
    switch (effect) {
      case 'Tape':
      case 'Converter': {
        const { bypass } = effectDials(id, effect)
        return s[bypass] < 0.5 || routed(bypass)
      }
      case 'Glue':
        return s[keys.audioGlueMix] > 0 || routed(keys.audioGlueMix)
      case 'EQ':
        // Legacy strips and returns use different centre frequencies and Q
        // from Master. Compare each control with its own authored default.
        return eqFields.some((key) => s[keys[key]] !== defaults[keys[key]] || routed(keys[key]))
      case 'Reverb':
      case 'BLKH0LE':
        return false // never there without a saved order
      default:
        return unreachable(effect)
    }
  })
}

/** One atomic settings patch per gesture. Removing a module leaves its
 * tuning available for reinsertion. The source and limiter have no slots. */
export function editRack(s: Settings, id: TrackId, edit: InsertEdit): Partial<Settings> | undefined {
  const next = [...rackOrder(s, id)]
  const patch: Partial<Settings> = {}
  if ('add' in edit) {
    const effect = edit.add
    if (!availableEffects(id).includes(effect) || next.includes(effect)) return
    next.push(effect)
    const { bypass, mix } = effectDials(id, effect)
    patch[bypass] = 0
    if (mix && !s[mix]) patch[mix] = rackEffects[effect].blend
  } else if ('remove' in edit) {
    const index = next.indexOf(edit.remove)
    if (index < 0) return
    next.splice(index, 1)
  } else {
    const from = next.indexOf(edit.move)
    const to = edit.to
    if (from < 0 || !Number.isInteger(to) || to < 0 || to >= next.length || from === to) return
    next.splice(from, 1)
    next.splice(to, 0, edit.move)
  }
  patch.effectChains = { ...s.effectChains, [id]: next }
  return patch
}
