import { entryCode } from '@waterfallsim/studio/scene/entry-code'
import { linkScenes } from '@waterfallsim/studio/scene/link-releases'
import { brand } from '@waterfallsim/studio/app/brand'
import { compactTour, parseTour, sameTour, tours, sceneIndex, type Tour } from '@waterfallsim/studio/scene/tours'
import { Crossfader } from '@waterfallsim/studio/scene/crossfader'
import { compactBoards, expandBoards } from '@waterfallsim/studio/scene/vintage-link'
import { reels } from '@waterfallsim/studio/scene/reels'
import { preset, presets } from '@waterfallsim/studio/scene/settings'
import { presetPatch, previousTitles, restorePatch, restoreScene, sceneJSON } from '@waterfallsim/studio/scene/config'
import { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { debrisLimit } from '@waterfallsim/studio/scene/debris-design'
import { CameraRig } from '@waterfallsim/studio/scene/camera'

const prefix = '#scene=1.'
const invalid = () => new Error('Invalid shared scene')
const limit = 65536

async function transform(data: Uint8Array<ArrayBuffer>, encode: boolean) {
  const codec = encode ? new CompressionStream('deflate') : new DecompressionStream('deflate')
  const reader = new Blob([data]).stream().pipeThrough(codec).getReader()
  const output = new Uint8Array(limit)
  let used = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return output.slice(0, used)
    if (value.byteLength > limit - used) {
      await reader.cancel()
      throw invalid()
    }
    output.set(value, used)
    used += value.byteLength
  }
}

const maxHash = 32768
const tourPrefix = '#tour=1.'
export const playSite = brand.homepage

/** A name for what is shared, and who made it. The Share window asked for
 * these once. Older links, files and gists still carry them. */
export interface Credit {
  title?: string
  by?: string
}

export function link(base: string, hash: string) {
  if (hash.length > maxHash) throw new RangeError('This link would be too long. Save a JSON file instead.')
  const url = new URL(base)
  // Old Pages bookmarks still redirect to HTTP. Share the secure address
  // on our domain, but preserve the origin and path of self-hosted copies.
  if (url.protocol === 'http:' && url.hostname === new URL(playSite).hostname) url.protocol = 'https:'
  url.search = ''
  url.hash = hash
  return url.href
}

export { entryCode }
export function presetURL(index: number, base = playSite) {
  const item = presets[index]
  if (!item) throw invalid()
  return link(base, '#p=' + entryCode(item.name))
}
async function encode(raw: unknown, compact?: () => unknown) {
  const encoder = new TextEncoder()
  let data = encoder.encode(JSON.stringify(raw))
  if (data.length > limit && compact) data = encoder.encode(JSON.stringify(compact()))
  if (data.length > limit) throw new RangeError('Too much data for a link. Save a JSON file instead.')
  const bytes = await transform(data, true)
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}
async function decode(hash: string, head: string) {
  if (!hash.startsWith(head) || hash.length > maxHash) throw invalid()
  const [text, version, extra] = hash.slice(head.length).split('&from=', 3)
  const scenes = version === undefined ? undefined : linkScenes(version)
  if (!text || !/^[\w-]+$/.test(text) || extra !== undefined || (version !== undefined && !scenes)) throw invalid()
  const bytes = Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
  const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await transform(bytes, false)))
  return { data, scenes }
}

export async function tourURL(tour: Tour, base = playSite) {
  if (tour.cues.length > 512) throw Error('A tour link can contain up to 512 cues. Save a JSON file instead.')
  const builtIn = tours.find((t) => sameTour(t, tour))
  if (builtIn) return link(base, '#t=' + entryCode(builtIn.name))
  const checked = parseTour(JSON.stringify(tour))
  return link(base, tourPrefix + (await encode(compactTour(checked))))
}
const previousTourCodes = new Map([
  ['3yus5b', entryCode('Light in Transit')],
  ['77307a', entryCode('300% Electronica')],
  ['1g421vt', entryCode('The Sunken Meridian')],
])
for (const { name, tourRedirect } of reels)
  if (tourRedirect) previousTourCodes.set(entryCode(name), entryCode(tourRedirect))

export async function readTour(hash: string): Promise<Tour> {
  return (await readTourLink(hash)).tour
}
/** The tour in a link with the credit its sender typed, still unchecked. */
export async function readTourLink(hash: string): Promise<{ tour: Tour; title?: unknown; by?: unknown }> {
  if (hash.startsWith('#t=')) {
    const id = hash.slice(3)
    const code = previousTourCodes.get(id) ?? id
    const tour = tours.find((t) => entryCode(t.name) === code)
    if (!tour) throw invalid()
    return { tour }
  }
  const { data, scenes } = await decode(hash, tourPrefix)
  if (
    !data ||
    typeof data !== 'object' ||
    !('cues' in data) ||
    !Array.isArray(data.cues) ||
    data.cues.length > 512
  )
    throw invalid()
  const cues = data.cues.map((cue: unknown) => {
    if (
      !cue ||
      typeof cue !== 'object' ||
      !('scene' in cue) ||
      typeof cue.scene !== 'string' ||
      'settings' in cue
    )
      throw invalid()
    if (!('patch' in cue)) return cue
    const i = sceneIndex(cue.scene)
    if (i < 0) throw invalid()
    const { patch, ...stop } = cue
    return { ...stop, settings: restorePatch(i, patch, invalid, cue.scene, scenes) }
  })
  return {
    tour: parseTour(JSON.stringify({ ...data, cues })),
    ...('title' in data ? { title: data.title } : {}),
    ...('by' in data ? { by: data.by } : {}),
  }
}

// Use the named scene as a dictionary. Keep exact numeric overrides, including
// those between slider steps after morphs. Transient throws and the GPU grid
// stay in files. The persistent checker needs its flight and recent wakes.
export async function shareURL(json: string, base: string) {
  const camera = new CameraRig(),
    simulation = new Simulation()
  const { index, settings } = restoreScene(json, camera, simulation)
  const patch = presetPatch(index, settings)
  const { preset: name, camera: view, physics } = JSON.parse(sceneJSON(settings, camera, simulation, index))
  const { time, signalTime, riverTravel, paused, transit, airMotion, remainder } = physics
  const mix: unknown = JSON.parse(json)?.crossfader
  const saved = mix === undefined ? undefined : Crossfader.restore(mix).serialize()
  const i = simulation.bodies.findIndex((b) => b.kind === 'Checkerball')
  const checker = i < 0 ? undefined : [physics.bodies[i], physics.wakes]
  // Preserve floating pieces, without including unrelated spray and throws.
  const debris = physics.bodies.filter((b: { debris?: string }) => b.debris)
  // Contacts resolve in body order. Count only pieces that survive a link.
  // Older readers ignore extra feed fields and put the checker first.
  const checkerIndex = checker && debris.length ? simulation.bodies.slice(0, i).filter(b => b.debris).length : 0
  let feed = physics.debrisFeed
  if (checkerIndex) feed = { ...simulation.debrisFeed, checkerIndex }
  else if (debris.length && !checker && physics.wakes) feed = { ...simulation.debrisFeed, wakes: physics.wakes }
  const tail: unknown[] = [saved, transit, airMotion, remainder || undefined, checker, physics.sphereImpacts, physics.forge, physics.dye, physics.floor, physics.dripPhase, physics.floodMemory, physics.headworks,
    undefined, physics.mossGrowth, feed, debris.length ? debris : undefined]
  while (tail.length && tail.at(-1) == null) tail.pop()
  const payload = (changes: unknown) => [name, changes, view, time, signalTime, riverTravel, paused, ...tail]
  // Keep the original wire form whenever it fits. Dense racks can share
  // dial names without raising the byte limit or dropping any edits.
  const compact = patch.vintageEQ || patch.vintageFX ? () => payload(compactBoards(patch)) : undefined
  return link(base, prefix + (await encode(payload(patch), compact)))
}

export async function readShare(hash: string) {
  if (hash.startsWith('#p=')) {
    const code = hash.slice(3)
    const oldName = [...previousTitles.keys()].find((name) => entryCode(name) === code)
    const index = oldName ? sceneIndex(oldName) : presets.findIndex((item) => entryCode(item.name) === code)
    if (index < 0) throw invalid()
    const camera = new CameraRig()
    const settings = preset(index)
    camera.frame(settings)
    return sceneJSON(settings, camera, new Simulation(), index)
  }
  const { data: raw, scenes } = await decode(hash, prefix)
  if (!Array.isArray(raw) || raw.length < 7 || raw.length > 23) throw invalid()
  const [
    name,
    patch,
    camera,
    time,
    signalTime,
    riverTravel,
    paused,
    mix,
    transit,
    airMotion,
    remainder,
    checker,
    sphereImpacts,
    forge,
    dye,
    floor,
    dripPhase,
    floodMemory,
    headworks,
    credit,
    mossGrowth,
    debrisFeed,
    debris,
  ] = raw
  if (debris != null && (!Array.isArray(debris) || debris.length > debrisLimit || debris.some(b => !b?.debris)))
    throw invalid()
  if (
    checker != null &&
    (!Array.isArray(checker) || checker.length !== 2 || checker[0]?.kind !== 'Checkerball')
  )
    throw invalid()
  const bodies = [...(debris ?? [])]
  const { checkerIndex = 0 } = debrisFeed ?? {}
  if (!Number.isInteger(checkerIndex) || checkerIndex < 0 || checkerIndex > bodies.length || (checkerIndex && !checker))
    throw invalid()
  if (checker) bodies.splice(checkerIndex, 0, checker[0])
  const index = sceneIndex(name)
  const rig = new CameraRig(),
    sim = new Simulation()
  // Build a default physics shell without checkpointing the decoded
  // settings against the new simulation's zero clock.
  const settings = restorePatch(index, expandBoards(patch, invalid), invalid, name, scenes)
  const scene = JSON.parse(sceneJSON(preset(index), rig, sim, index))
  const [title, by] = Array.isArray(credit) ? credit : []
  const snapshot = {
    title: title || undefined,
    by: by || undefined,
    ...scene,
    settings,
    crossfader: raw.length === 8 || mix != null ? Crossfader.restore(mix, scenes).serialize() : undefined,
    camera,
    physics: {
      ...scene.physics,
      speed: settings.timeScale,
      sphereImpacts,
      dripPhase,
      floodMemory,
      headworks: headworks ?? undefined,
      mossGrowth: mossGrowth ?? undefined,
      debrisFeed: debrisFeed == null ? undefined : { fraction: debrisFeed.fraction, sequence: debrisFeed.sequence },
      time,
      signalTime,
      riverTravel,
      paused,
      transit: transit ?? null,
      airMotion,
      forge,
      dye,
      floor,
      remainder: remainder ?? 0,
      bodies,
      wakes: checker ? checker[1] : debris?.length ? debrisFeed?.wakes : undefined,
    },
  }
  // Validation also removes retired targets from routes and macro banks.
  // Return the migrated settings so the decoded file can be saved as-is.
  const restored = restoreScene(JSON.stringify(snapshot), rig, sim)
  return JSON.stringify({ ...snapshot, settings: restored.settings })
}
