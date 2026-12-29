import { channelIds, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { deckKey } from '@waterfallsim/studio/scene/tape-address'
import { headKeys, type TapeHead } from '@waterfallsim/studio/scene/tape-design'
import type { Settings, Parameter } from '@waterfallsim/studio/scene/settings'

/** Grouping is an edit operation. Never resample another strip's audio or
 * touch its modulation routes. That preserves per-strip automation, works
 * without a live AudioContext and gives both edits a single Undo step. */
const strips: TrackId[] = ['Master', ...channelIds]
const owner = new Map<string, { id: TrackId; field: keyof TapeHead }>()
for (const id of strips) for (const field of headKeys) {
  if (field !== 'Group' && field !== 'Trim') owner.set(deckKey(id, field), { id, field })
}

export function groupEdits(s: Settings, patch: Partial<Settings>) {
  let result = patch
  for (const key of Object.keys(patch)) {
    const source = owner.get(key)
    if (!source) continue
    const group = s[deckKey(source.id, 'Group')]
    if (!group || Object.hasOwn(patch, deckKey(source.id, 'Group'))) continue
    // Explicit assignments take priority over linked assignments. This
    // also lets a full scene load or a strip reset retain its own values.
    for (const id of strips) {
      if (id === source.id || s[deckKey(id, 'Group')] !== group) continue
      const dest = deckKey(id, source.field)
      if (Object.hasOwn(patch, dest) || Object.hasOwn(patch, deckKey(id, 'Group'))) continue
      if (result === patch) result = { ...patch }
      result[dest] = patch[key as Parameter]!
    }
  }
  return result
}
