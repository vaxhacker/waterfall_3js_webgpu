import { resetAnalog } from '@waterfallsim/studio/scene/analog-design'
import { emptyChains } from '@waterfallsim/studio/scene/effect-chains'
import { bindingDefault, channelIds, deviceKeys, isReturn, type ChannelId, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { resetStrip } from '@waterfallsim/studio/scene/mixer'
import type { MacroTarget } from '@waterfallsim/studio/scene/macro-dials'
import { readMacros } from '@waterfallsim/studio/scene/macros'
import { anchorReset } from '@waterfallsim/studio/scene/octopus'
import { emptyOctopus } from '@waterfallsim/studio/scene/octopus-design'
import { resetReturn } from '@waterfallsim/studio/scene/return-design'
import { reverbDefaults } from '@waterfallsim/studio/scene/reverb-design'
import { defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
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

const alike = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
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

type Dials = Settings['macroMap']
/** Give each macro target back as it was. One that was edited since stays. */
function returnedDials(now: Dials, before: Dials, after: Dials, keep?: (key: string) => boolean): Dials {
  if (!keep && alike(now, after)) return before
  const dials = now.map((dial, i) => {
    const [was, left, current] = [before, after, now].map(
      bank => new Map(bank[i]?.targets.map(target => [target.key, target])),
    ) as [Map<Parameter, MacroTarget>, Map<Parameter, MacroTarget>, Map<Parameter, MacroTarget>]
    const targets = [...new Set([...was.keys(), ...current.keys()])].flatMap(
      key => ((!keep || keep(key)) && alike(current.get(key), left.get(key)) ? was : current).get(key) ?? [],
    )
    return { ...dial, targets }
  })
  try {
    return readMacros(dials)
  } catch {
    // The dial is full by now, or another one took the target.
    return now
  }
}

/** The settings that give a strip its sound back after a reset or a removal
 * wrote `blank`. Edits made to other strips since then stay. Some settings
 * hold an entry for every strip, and the Octopus belongs to the whole desk. */
export function stripReturn(
  now: Settings, before: Settings, after: Settings, blank: Partial<Settings>, id: ChannelId,
  // A send belongs to two tracks. A host that can replace either one checks
  // the dial and everything that could move it against the same owners.
  keep?: (key: string) => boolean,
): Partial<Settings> {
  const keys = Object.keys(blank).filter(key => !keep || keep(key)) as (keyof Settings)[]
  const patch: Partial<Settings> = Object.fromEntries(keys.map(key => [key, before[key]]))
  for (const key of ['effectChains', 'vintageEQ', 'vintageFX', 'avenue', ...wiring] as const) {
    if (!Object.hasOwn(blank, key)) continue
    const own = (name: string) => name === id || (Object.hasOwn(blank, name) && (!keep || keep(name)))
    const old = { ...before[key] } as Record<string, unknown>
    const current = { ...now[key] } as Record<string, unknown>
    // Keep the order of the saved strips, so an undone removal saves the same file.
    const names = [...new Set([...Object.keys(old), ...Object.keys(current)])]
    const bank = names.filter(name => (own(name) ? old : current)[name] !== undefined)
    const kept = Object.fromEntries(bank.map(name => [name, (own(name) ? old : current)[name]]))
    Object.assign(patch, { [key]: bank.length ? kept : defaults[key] })
  }
  delete patch.octopus
  if (alike(now.octopus, after.octopus) && (!keep || keep(before.octopus.source))) {
    patch.octopus = keep
      ? { ...before.octopus, targets: before.octopus.targets.filter(t => keep(t.key)) }
      : before.octopus
  } else anchorReset(now, patch)
  // Moving a fader also moves the rest point of the macro dial on it.
  if (!alike(before.macroMap, after.macroMap))
    patch.macroMap = returnedDials(now.macroMap, before.macroMap, after.macroMap, keep)
  return patch
}
