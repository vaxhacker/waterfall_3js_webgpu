import { resetAnalog } from './analog-design'
import { emptyChains } from './effect-chains'
import { bindingDefault, channelIds, deviceKeys, isReturn, type ChannelId, type TrackId } from './insert-design'
import { resetStrip } from './mixer'
import { anchorReset } from './octopus'
import { resetReturn } from './return-design'
import { reverbDefaults } from './reverb-design'
import type { Settings } from './settings'
import { resetTape } from './tape-design'

// A strip owns its fader, sends, fixed processors and all installed or
// parked inserts. Only Return B owns the original room controls.
function channelDefaults(id: ChannelId) {
  const strip = isReturn(id)
    ? { ...resetTape(id), ...resetReturn(id), ...(id === 'TapeB' && reverbDefaults) }
    : resetStrip(id)
  const values: Partial<Settings> = { ...strip, ...resetAnalog(id) }
  for (const key of Object.values(deviceKeys(id))) values[key] = bindingDefault(key)
  return values
}

export const stripDefaults: Partial<Settings> = Object.assign({}, ...channelIds.map(channelDefaults))

function keepOthers<T>(bank: Partial<Record<TrackId, T>> | null, ids: readonly ChannelId[]) {
  if (!bank) return null
  const next = { ...bank }
  for (const id of ids) delete next[id]
  return Object.keys(next).length ? next : null
}

// Removing a saved order restores legacy wiring. An explicit [] means a
// deliberately empty rack and must survive on every untouched strip.
export function resetChannels(s: Settings, id?: ChannelId): Partial<Settings> {
  const ids = id ? [id] : channelIds
  const patch: Partial<Settings> = {
    ...(id ? channelDefaults(id) : stripDefaults),
    effectChains: keepOthers(s.effectChains, ids) ?? emptyChains,
    vintageEQ: keepOthers(s.vintageEQ, ids),
    vintageFX: keepOthers(s.vintageFX, ids),
  }
  anchorReset(s, patch)
  return patch
}
