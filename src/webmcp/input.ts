import { routeDestination } from '@waterfallsim/studio/scene/route-units'
import { readAppPatch } from '@waterfallsim/studio/scene/config'
import { isMacro } from '@waterfallsim/studio/scene/macro-dials'
import { macroLabel } from '@waterfallsim/studio/scene/macros'
import { sceneCatalog, sceneFilter } from '@waterfallsim/studio/scene/scene-search'
import { controls, defaults, presets, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { choices, isChoice, isField, settingLabel, textSettings } from '@waterfallsim/studio/ui/catalog'
import { advice } from '@waterfallsim/studio/ui/advice'
import { pathFor } from '@waterfallsim/studio/ui/paths'
import { automationOf, hears } from '@waterfallsim/studio/automation/automation'
import type { AgentHost, AgentTool, Args } from '@waterfallsim/studio/automation/host'

export const text = (args: Args, key: string) => {
  const value = args[key] ?? ''
  if (typeof value !== 'string') throw Error(`${key} must be text.`)
  return value
}
export const number = (args: Args, key: string, min: number, max: number) => {
  const value = args[key]
  if (value === undefined) return
  if (typeof value !== 'number' || !(value >= min && value <= max)) throw Error(`${key} must be a number from ${min} to ${max}.`)
  return value
}
export const oneOf = <T extends string>(args: Args, key: string, options: readonly T[]) => {
  const value = options.find((option) => option === args[key])
  if (!value) throw Error(`${key} must be one of: ${options.join(', ')}.`)
  return value
}
export function page<T>(found: readonly T[], args: Args, show: (item: T) => unknown) {
  const start = whole(args, 'offset', 0, Number.MAX_SAFE_INTEGER) ?? 0
  const end = start + (whole(args, 'limit', 1, 50) ?? 10)
  return {
    found: found.length, results: found.slice(start, end).map(show),
    ...(end < found.length ? { nextOffset: end } : {}),
  }
}
/** The one with this exact name, or an error that offers what a search finds. */
export function named<T extends { name: string }>(list: readonly T[], name: string, kind: string, search: (query: string) => readonly { name: string }[]) {
  const item = list.find((item) => item.name.toLowerCase() === name.trim().toLowerCase())
  if (item) return item
  // A typing error in one word still leaves the others.
  const words = name.trim() ? [name, ...name.split(/\s+/).filter((word) => word.length > 3)] : []
  const near = (words.map(search).find((found) => found.length) ?? []).slice(0, 5).map((item) => item.name)
  throw Error(`There is no ${kind.replace('_', ' ')} called “${name}”. ${near.length ? `Is it one of these: ${near.join(', ')}?` : `Search with find_${kind}s.`}`)
}
export const searchScenes = (query: string) => query.trim() ? sceneCatalog().filter(sceneFilter(query)) : sceneCatalog()

/** An exact scene request only needs the preset names. Building the full
 * search index here can block the first transition for hundreds of ms. */
export function namedScene(name: string) {
  const scene = named(presets, name, 'scene', searchScenes)
  return { name: scene.name, index: presets.indexOf(scene) }
}

export const editable = (key: string): key is keyof Settings =>
  Object.hasOwn(defaults, key) && typeof defaults[key as keyof Settings] !== 'object' && defaults[key as keyof Settings] !== undefined
/** Settings that hold more than one value, and the tool that writes them. The
 * person places horses, deer and trees on the map of their app. */
const writers: Record<keyof typeof textSettings, string> = {
  routerBank: 'the Video Router app. Use Store and a memory key.',
  audioTekherLoop: "Open BAD MATH and use Freeze to capture the last steps.",
  mushroomPatches: 'the app shroomz, by the person. set_app opens it.',
  lipPlan: 'Open Waterfall Designer with set_app and let the person choose a layout or Smart placement on the Rapids tab.',
  horses: 'the map in heydude, by the person. set_app opens it.',
  rocks: 'place_boulders', deer: 'the app hush, by the person. set_app opens it.', xmasTrees: 'the app tinsel, by the person. set_app opens it.', surgePattern: 'repeat_surges', scriptureWords: 'edit_verse',
}
/** Settings that are a choice, so they can’t be blended. */
export const choiceKeys = (Object.keys(defaults) as (keyof Settings)[]).filter((key) =>
  editable(key) && !Object.hasOwn(writers, key) && ['string', 'boolean'].includes(typeof defaults[key]))
export function allowed(key: string) {
  if (Object.hasOwn(writers, key)) return { changeWith: writers[key as keyof typeof writers] }
  if (Object.hasOwn(controls, key)) {
    const { min, max, unit } = routeDestination(key as Parameter)
    return { min, max, ...(unit ? { unit } : {}) }
  }
  if (typeof defaults[key as keyof Settings] === 'boolean') return { options: [true, false] }
  return isField(key) && isChoice(key) ? { options: choices[key][1] } : {}
}
// Start both guards from a string. Narrowing every editable key against
// every field would compare the two large lists of insert addresses.
function fieldDetails(settings: Settings, key: string) {
  return isField(key) ? { label: isMacro(key) ? macroLabel(settings, key) : settingLabel(key), where: pathFor(key, settings) } : {}
}

/** A single response samples the playing scene once, even for a full page
 * of settings. Never sample a private input or an empty result. */
export function describeSettings(host: AgentHost) {
  const { settings, input } = host
  let frame = hears({ settings, input }) ? settings : undefined
  return (key: string) => {
    if (!editable(key)) throw Error(`There is no setting “${key}”. Search with find_settings.`)
    const value = settings[key]
    frame ??= host.live
    const live = frame[key]
    const automation = automationOf(settings, key, input)
    return {
      key, ...fieldDetails(settings, key),
      value, ...(live !== value ? { live } : {}), ...allowed(key),
      ...(Object.hasOwn(advice, key) ? { about: advice[key as keyof typeof advice] } : {}),
      ...(automation.length ? { automation } : {}),
    }
  }
}
/** Single-key SDK callers can request one reading without retaining a frame. */
export function describe(host: AgentHost, key: string) {
  return describeSettings(host)(key)
}

/** Check everything before changing anything. */
export function readPatch(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('settings must be an object of keys and values.')
  const patch: Record<string, unknown> = {}
  const problems: string[] = []
  for (const [key, wanted] of Object.entries(value)) {
    if (!editable(key)) {
      problems.push(`There is no setting “${key}”. Search with find_settings.`)
      continue
    }
    let read: unknown
    try {
      // Like a typed edit, this has no historical tour defaults to restore.
      read = readAppPatch({ [key]: wanted }, new Set([key]))[key]
    } catch { /* Reported below, with what it does accept. */ }
    if (read === undefined) problems.push(`${key} does not accept ${JSON.stringify(wanted)}. It accepts ${JSON.stringify(allowed(key))}.`)
    else patch[key] = read
  }
  if (problems.length) throw Error(`${problems.join(' ')} Nothing was changed.`)
  if (!Object.keys(patch).length) throw Error('settings is empty.')
  return patch as Partial<Settings>
}

/** A list of objects with these keys, each read with its place in any error. */
export function list<T>(value: unknown, name: string, most: number, keys: readonly string[], read: (item: Args) => T): T[] {
  if (!Array.isArray(value) || value.length > most) throw Error(`${name} must be a list of up to ${most}.`)
  return value.map((item: unknown, i) => {
    try {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw Error(`It must be an object with ${keys.join(', ')}.`)
      const unknown = Object.keys(item).filter((key) => !keys.includes(key))
      if (unknown.length) throw Error(`There is no ${unknown.join(', ')}. It takes ${keys.join(', ')}.`)
      return read(item as Args)
    } catch (error) {
      throw Error(`${name} ${i + 1}: ${error instanceof Error ? error.message : String(error)}`)
    }
  })
}
export const whole = (args: Args, key: string, min: number, max: number) => {
  const value = number(args, key, min, max)
  if (value !== undefined && !Number.isInteger(value)) throw Error(`${key} must be a whole number.`)
  return value
}
export const flag = (args: Args, key: string, other: boolean) => {
  const value = args[key] ?? other
  if (typeof value !== 'boolean') throw Error(`${key} must be true or false.`)
  return value
}

export const object = (properties: Record<string, object> = {}, required: readonly string[] = []): AgentTool['inputSchema'] =>
  ({ type: 'object', properties, ...(required.length ? { required } : {}), additionalProperties: false })
export const pagination = {
  limit: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
  offset: { type: 'integer', minimum: 0, default: 0, description: 'Use nextOffset from the previous result with the same search to keep reading.' },
}
export const query = (description: string) => ({ type: 'string', description })
export const reads = { readOnlyHint: true }
/** A scene or tour from a link carries words that someone else wrote. */
export const readsShared = { readOnlyHint: true, untrustedContentHint: true }
