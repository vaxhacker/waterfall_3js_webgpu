import { resetAnalog } from '@waterfallsim/studio/scene/analog-design'
import { emptyChains } from '@waterfallsim/studio/scene/effect-chains'
import { bindingDefault, channelIds, deviceKeys, isReturn, type ChannelId, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { resetStrip } from '@waterfallsim/studio/scene/mixer'
import type { MacroTarget } from '@waterfallsim/studio/scene/macro-dials'
import { anchorReset } from '@waterfallsim/studio/scene/octopus'
import { emptyOctopus } from '@waterfallsim/studio/scene/octopus-design'
import { resetReturn } from '@waterfallsim/studio/scene/return-design'
import { reverbDefaults } from '@waterfallsim/studio/scene/reverb-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { resetTape } from '@waterfallsim/studio/scene/tape-design'

// A strip owns its fader, sends, fixed processors and all installed or
// parked inserts. Only Return B owns the original room controls.
export function channelDefaults(id: ChannelId) {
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
  if (ids.some(channel => s.avenue?.[channel])) patch.avenue = keepOthers(s.avenue, ids)
  anchorReset(s, patch)
  return patch
}

const wiring = ['routes', 'routeAmounts', 'routeRanges', 'chainLanes'] as const
/** Modulation, macro dials and the Octopus find a strip by its number. Take
 * them off `strip`, so they never play the next track that gets it. */
export function unlinkStrip(s: Settings, strip: Partial<Settings>): Partial<Settings> {
  const own = (key: string) => Object.hasOwn(strip, key)
  const others = (targets: readonly MacroTarget[]) => targets.filter(({ key }) => !own(key))
  const patch: Partial<Settings> = {}
  for (const key of wiring) {
    const links = Object.entries(s[key])
    const kept = links.filter(([id]) => !own(id))
    if (kept.length < links.length) Object.assign(patch, { [key]: Object.fromEntries(kept) })
  }
  if (s.macroMap.some(dial => dial.targets.some(({ key }) => own(key))))
    patch.macroMap = s.macroMap.map(dial => ({ ...dial, targets: others(dial.targets) }))
  const octopus = strip.octopus ?? s.octopus
  const { source, mix, targets } = octopus
  // Without its input an arm has nothing to follow. A signal mix is an input of its own.
  if (own(source))
    patch.octopus = mix ? { source: emptyOctopus.source, mix, targets: others(targets) } : emptyOctopus
  else if (targets.some(({ key }) => own(key))) patch.octopus = { ...octopus, targets: others(targets) }
  return patch
}
