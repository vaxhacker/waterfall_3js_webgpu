import { devices, readRack, type Slot } from '@waterfallmusic/sdk/constellation/bank'
import { addEffect, copyFields } from '@waterfallmusic/sdk/strip-effects'
import { availableEffects, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { channelIds, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { readAppPatch } from '@waterfallsim/studio/scene/config'
import { newAvenue } from '@waterfallmusic/sdk/avenue'

// Offline insert tests and playback must run the same processor variants.
export const musicProcessing = {
  gateFromFirstSample: true,
  limiterCountsMainCut: true,
  limiterRecoversInGaps: true,
  extraOversampling: true,
  differentialCrosstalk: true,
  bandlimitClock: true,
  denseRoomDiffusion: true,
  releaseTankDrive: true,
  audioClockRooms: true,
  cubicRoomModulation: true,
  alignTapeAndUndertow: true,
  warmthFollowsSteps: true,
  ladderBendsEveryStage: true,
} as const

/** The first insert retains its Studio or Constellation address, including automation.
 * Additional slots are identified by a song ID, never their position in the chain. */
type Place = { strip: TrackId; index: number }
export type NativeCopy = Place & { effect: RackEffect | 'Avenue'; patch: Partial<Settings> }
export type ModuleCopy = Place & Slot & { module: string }
export type EffectCopy = NativeCopy | ModuleCopy
export type Copies = Readonly<Record<string, EffectCopy>>
export const emptyCopies: Copies = Object.freeze({})

export function newNative(
  strip: TrackId,
  index: number,
  effect: NativeCopy['effect'],
  model?: string,
): NativeCopy {
  if (effect === 'Avenue') {
    const patch = newAvenue()
    return { strip, index, effect, patch: { avenue: { [strip]: { name: strip, patch } } } }
  }
  const initial = addEffect(defaults, strip, effect, model)
  const values = copyFields(strip, effect).map(key => [key, initial?.[key] ?? defaults[key]])
  const patch = { ...Object.fromEntries(values), vintageFX: initial?.vintageFX ?? null }
  return { strip, index, effect, patch }
}

function invalid(): never {
  throw TypeError('Invalid effect copy.')
}

/** Accept only this device's settings. In particular, a preset cannot set another
 * strip's controls, the native rack order, the mixer, or the song clock. */
function checked(copy: EffectCopy): EffectCopy {
  if (!copy || typeof copy !== 'object' || Array.isArray(copy)) invalid()
  const { strip, index } = copy
  if ((strip !== 'Master' && !channelIds.includes(strip)) || !Number.isSafeInteger(index) || index < 0)
    invalid()
  if ('module' in copy) {
    const { module, ...values } = copy
    if (typeof module !== 'string' || devices[module]?.kind !== 'effect') invalid()
    const slot = readRack({ [module]: values })![module]!
    return { module, ...slot, strip, index }
  }
  const { effect } = copy
  if (Object.keys(copy).length !== 4 || (effect !== 'Avenue' && !availableEffects(strip).includes(effect)))
    invalid()
  // A song can be older than one of the dials. Such a dial has its default, as it
  // has in the first insert and in a Constellation module.
  const dials = effect === 'Avenue' ? [] : copyFields(strip, effect)
  const values = { ...Object.fromEntries(dials.map(key => [key, defaults[key]])), ...copy.patch }
  const keys = new Set<string>([effect === 'Avenue' ? 'avenue' : 'vintageFX', ...dials])
  if (!copy.patch || Object.keys(values).length !== keys.size) invalid()
  const patch = readAppPatch(values, keys)
  if (effect === 'Avenue') {
    if (!patch.avenue?.[strip] || Object.keys(patch.avenue).length !== 1) invalid()
  } else {
    const boards = copy.patch.vintageFX
    if (
      boards &&
      (!boards[strip]?.[effect] ||
        Object.keys(boards).length !== 1 ||
        Object.keys(boards[strip]!).length !== 1)
    )
      invalid()
    if (effect === 'EQ+' && !boards) invalid()
  }
  return { strip, index, effect, patch }
}

export function readCopies(value: Copies, previous: Copies = emptyCopies): Copies {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid()
  const copies: Record<string, EffectCopy> = {}
  for (const [key, item] of Object.entries(value)) {
    if (!/^copy:[1-9][0-9]{0,14}$/.test(key)) invalid()
    if (item && previous[key] === item) copies[key] = item
    else {
      const copy = checked(item)
      Object.freeze(copy.patch)
      copies[key] = Object.freeze(copy)
    }
  }
  return Object.freeze(copies)
}

/** Hold only this instance's dials and keep the original's modulation local. */
export function copyFrame(base: Settings, copy: NativeCopy): Settings {
  const frame = draftFrame(base)
  Object.assign(frame, copy.patch, { routes: {}, routeAmounts: {}, routeRanges: {}, vintageEQ: null })
  frame.effectChains = { [copy.strip]: copy.effect === 'Avenue' ? [] : [copy.effect] }
  return frame
}

/** A panel emits a Studio edit. Retain just this device's fields. */
export function tuneCopy(copy: NativeCopy, patch: Partial<Settings>): NativeCopy {
  const values = { ...copy.patch }
  for (const key of Object.keys(values))
    if (Object.hasOwn(patch, key)) Object.assign(values, { [key]: patch[key as keyof Settings] })
  return { ...copy, patch: values }
}
