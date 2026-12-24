/**
 * Copies of a scene's settings, full ones and light ones that store only what
 * changed. The renderer, the physics and the monitors use these without
 * loading the scenes themselves, so nothing here may import from settings.ts
 * except types.
 */
import { carryForecast } from './forecast-cycle'
import { carryWorks } from './headworks'
import type { Settings } from './settings'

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
  return frame
}

// The scene a frame or a copy was made from, before an LFO, a morph or a
// device limit changed any of its values. Boulders and shore life read it to
// stay put while the water moves. A frame finds its scene by its prototype,
// so only a full copy has to remember one.
const authored = new WeakMap<Settings, Settings>()
export function authoredSettings(s: Settings): Settings {
  for (;;) {
    const from = authored.get(s) ?? (Object.getPrototypeOf(s) as Settings | null)
    if (!from || from.lip === undefined) return s
    s = from
  }
}
/** A blend that is kept is a scene of its own from now on. */
export function keepBlend(s: Settings) {
  authored.delete(s)
  return s
}

const listed = new WeakMap<Settings, readonly (keyof Settings)[]>()
/** Listing thousands of names takes about as long as copying their values, so
 * remember those of settings that are copied often. */
export const knownNames = (s: Settings, names: readonly (keyof Settings)[]) => {
  listed.set(s, names)
}

export function copySettings(source: Settings) {
  const result: Record<string, unknown> = {}
  let base = source
  while (frames.has(base)) base = Object.getPrototypeOf(base) as Settings
  for (const key of listed.get(base) ?? (Object.keys(base) as (keyof Settings)[]))
    result[key] = source[key]
  carryForecast(source, result as Settings)
  carryWorks(source, result as Settings)
  authored.set(result as Settings, authoredSettings(source))
  return result as Settings
}

export function materializeFrame(frame: Settings) {
  return frames.has(frame) ? copySettings(frame) : frame
}
