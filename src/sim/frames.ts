/**
 * Copies of a scene's settings, full ones and light ones that store only what
 * changed. The renderer, the physics and the monitors use these without
 * loading the scenes themselves, so nothing here may import from settings.ts
 * except types.
 */
import { authored, authoredSettings } from '@waterfallsim/studio/scene/authored-settings'
import { carryForecast } from '@waterfallsim/studio/scene/forecast-cycle'
import { carryWorks } from '@waterfallsim/studio/scene/headworks'
import { carryIce, settleIce } from '@waterfallsim/studio/scene/ice-cone'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// The simulation and renderer read a few hundred out of thousands of
// settings. On the hot path, store only the changes to an immutable scene.
// A frame stays internal. Flatten it before spreading or sending to a worker.
const frames = new WeakSet<Settings>()
export const isFrame = (s: Settings) => frames.has(s)
export function draftFrame(source: Settings): Settings {
  if (Object.isFrozen(source)) return copySettings(source)
  const frame = Object.create(source) as Settings
  frames.add(frame)
  carryForecast(source, frame)
  carryWorks(source, frame)
  carryIce(source, frame)
  return frame
}

export { authoredSettings }
/** A blend that is kept is a scene of its own from now on. */
export function keepBlend(s: Settings) {
  authored.delete(s)
  settleIce(s)
  return s
}

let names: readonly (keyof Settings)[] | undefined
/** Every scene has the same names in the same order. Listing the thousands of
 * them takes about as long as copying their values, so keep them. */
export const knownNames = (all: readonly (keyof Settings)[]) => {
  names = all
}

/** All values in an object of their own. The kept names are several times as
 * fast as a spread. */
export function copyValues(source: Settings) {
  const result: Record<string, unknown> = {}
  let base = source
  while (!names && frames.has(base)) base = Object.getPrototypeOf(base) as Settings
  for (const key of names ?? (Object.keys(base) as (keyof Settings)[])) {
    const value = source[key]
    // An older link lacks the names that came after it. The copy lacks them too.
    if (value !== undefined || key in source) result[key] = value
  }
  return result as Settings
}

export function copySettings(source: Settings) {
  const result = copyValues(source)
  carryForecast(source, result)
  carryWorks(source, result)
  carryIce(source, result)
  authored.set(result, authoredSettings(source))
  return result
}

export function materializeFrame(frame: Settings) {
  return frames.has(frame) ? copySettings(frame) : frame
}
