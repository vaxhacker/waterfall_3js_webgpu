import { CameraRig } from '@waterfallsim/studio/scene/camera'
import { differsFromPreset, restoreScene, skipUnused } from '@waterfallsim/studio/scene/config'
import { Crossfader } from '@waterfallsim/studio/scene/crossfader'
import { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { sceneFlashes } from '@waterfallsim/studio/scene/flashes'
import { plainText } from '@waterfallsim/studio/scene/plain-text'
import { savedSceneNames } from '@waterfallsim/studio/scene/scene-finder'
import type { Credit } from '@waterfallsim/studio/scene/share'
import { plainTour, readTourEntry, tourEntry, type Tour } from '@waterfallsim/studio/scene/tours'

/** What people send each other as text: a scene file, a tour file, or a pack
 * of both. A scene or tour keeps its ordinary format, so any of the three
 * opens wherever a file already did. Older ones may name a title and maker. */
export interface SharedScene {
  json: string
  index: number
  changed: boolean
  flashes: boolean
}
export interface SharedDocument extends Credit {
  scene?: SharedScene
  tours: Tour[]
  /** Names of catalog scenes, as starred in the scene library. */
  favorites: string[]
  /** Entries of a pack that this version cannot read. */
  unreadable: number
}

/** Every message is written for the person who pressed the button. */
export class SharingError extends Error {}

export const maxDocument = 8 * 1024 * 1024
export const tooLarge = () => new SharingError('This is larger than 8 MB, which is more than a scene or tour needs.')
const nothingHere = () => new SharingError('There is no WaterfallSim scene or tour in this.')
export const maxTitle = 80
export const maxMaker = 40
const maxName = 120
const maxTours = 100
const maxStops = 2000

export function readCredit(title: unknown, by: unknown): Credit {
  const name = plainText(title, maxTitle)
  const maker = plainText(by, maxMaker)
  return { ...(name ? { title: name } : {}), ...(maker ? { by: maker } : {}) }
}

type Fields = Record<string, unknown>
const isFields = (value: unknown): value is Fields => !!value && typeof value === 'object' && !Array.isArray(value)

function readScene(data: Fields): SharedScene {
  const json = JSON.stringify(data)
  const { index, settings } = restoreScene(json, new CameraRig(), new Simulation())
  // Lab restores the mix separately, so check it here before anyone agrees.
  const mix = data.crossfader === undefined ? undefined : Crossfader.restore(data.crossfader)
  return { json, index, changed: differsFromPreset(index, settings), flashes: sceneFlashes(settings, mix) }
}

function readTour(data: unknown): Tour {
  if (!isFields(data)) throw nothingHere()
  const stops = data.shots ?? data.cues
  if (Array.isArray(stops) && stops.length > maxStops)
    throw new SharingError(`This tour has more than ${maxStops} stops.`)
  return plainNames(readTourEntry(data))
}
/** A tour from someone else, with names that can be shown. */
export function plainNames(tour: Tour): Tour {
  return { ...tour, name: plainText(tour.name, maxName) || 'Untitled tour' }
}

function checked<T>(what: string, read: () => T): T {
  try {
    return read()
  } catch (error) {
    if (error instanceof SharingError) throw error
    throw new SharingError(`This ${what} could not be read. It may be damaged, or made by a newer version.`)
  }
}

function readPack(data: Fields): SharedDocument {
  if (data.pack !== 1) throw new SharingError('This pack was made by a newer version of WaterfallSim.')
  const listed = data.tours ?? []
  const names = data.favorites ?? []
  if (!Array.isArray(listed) || !Array.isArray(names)) throw nothingHere()
  if (listed.length > maxTours) throw new SharingError(`This pack has more than ${maxTours} tours.`)
  const pack: SharedDocument = { tours: [], favorites: [...savedSceneNames(JSON.stringify(names))], unreadable: 0 }
  // One damaged tour must not cost someone the rest of the pack.
  const attempt = (read: () => void) => {
    try {
      read()
    } catch {
      pack.unreadable++
    }
  }
  if (data.scene !== undefined)
    attempt(() => {
      if (!isFields(data.scene)) throw nothingHere()
      pack.scene = readScene(data.scene)
    })
  let stops = 0
  for (const entry of listed)
    attempt(() => {
      const tour = readTour(entry)
      stops += tour.cues.length
      if (stops > maxStops) throw nothingHere()
      pack.tours.push(tour)
    })
  if (!pack.scene && !pack.tours.length && !pack.favorites.length)
    throw pack.unreadable
      ? new SharingError('Nothing in this pack could be read. It may be damaged, or made by a newer version.')
      : nothingHere()
  return pack
}

/** Read any shared text. Everything passes the checks that files pass. */
export function readDocument(text: string): SharedDocument {
  if (!fitsDocument(text)) throw tooLarge()
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new SharingError('This text is not complete. Copy all of it, from the first { to the last }.')
  }
  if (!isFields(data)) throw nothingHere()
  const fields = data
  const credit = readCredit(fields.title, fields.by)
  if ('pack' in fields) return { ...credit, ...checked('pack', () => readPack(fields)) }
  if ('cues' in fields || 'shots' in fields)
    return { ...credit, tours: [checked('tour', () => readTour(fields))], favorites: [], unreadable: 0 }
  if ('camera' in fields && 'physics' in fields)
    return { ...credit, scene: checked('scene', () => readScene(fields)), tours: [], favorites: [], unreadable: 0 }
  throw nothingHere()
}

/** Readable, unless thousands of numbers of flying water would bury the rest. */
export function prettyScene(scene: Fields) {
  const physics = isFields(scene.physics) ? scene.physics : {}
  return JSON.stringify(scene, null, Array.isArray(physics.bodies) && physics.bodies.length > 100 ? 0 : 2)
}
// Each UTF-16 code unit costs at most three UTF-8 bytes. Only measure
// borderline documents so small clipboard exports need no extra buffer.
function fitsDocument(text: string) {
  return text.length * 3 <= maxDocument || (text.length <= maxDocument && new Blob([text]).size <= maxDocument)
}
function checkedText(text: string) {
  if (!fitsDocument(text)) throw tooLarge()
  return text
}
export function sceneText(json: string) {
  const { title: _title, by: _by, ...scene }: Fields = JSON.parse(json)
  return checkedText(prettyScene(scene))
}
export function tourText(tour: Tour, format: 'gist' | 'file' = 'gist') {
  if (tour.cues.length > maxStops) throw new SharingError(`This tour has more than ${maxStops} stops.`)
  // Prefer the full Tour Editor format when saving a file.
  if (format === 'file') {
    const full = JSON.stringify(plainTour(tour), skipUnused, 2)
    if (fitsDocument(full)) return full
  }
  // A tour with a full modulation matrix can fit the reader once the
  // indentation is removed. Keep the same compact stop format and limit.
  const entry = tourEntry(tour)
  const text = JSON.stringify(entry, null, 2)
  return fitsDocument(text) ? text : checkedText(JSON.stringify(entry))
}
export interface PackContents {
  scene?: string
  tours: readonly Tour[]
  favorites: readonly string[]
}
export function packText({ scene, tours, favorites }: PackContents) {
  // Open can recover a partially readable pack from elsewhere. Exports from
  // this app must always fit in full, including every selected tour.
  if (tours.length > maxTours)
    throw new SharingError('Choose at most ' + maxTours + ' tours per pack.')
  if (tours.reduce((stops, tour) => stops + tour.cues.length, 0) > maxStops)
    throw new SharingError('Choose at most ' + maxStops + ' stops across all tours in the pack.')
  const pack = {
    pack: 1,
    ...(scene === undefined ? {} : { scene: JSON.parse(scene) }),
    ...(tours.length ? { tours: tours.map(tourEntry) } : {}),
    ...(favorites.length ? { favorites } : {}),
  }
  // A scene and its tour can repeat thousands of modulation routes.
  // Let indentation go before rejecting a pack that fits in full.
  const text = JSON.stringify(pack, null, 2)
  return fitsDocument(text) ? text : checkedText(JSON.stringify(pack))
}

/** A name for the file, offered to the person who has to type it on GitHub. */
export function fileName(label: string) {
  const words = label.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').match(/[a-z0-9]+/g) ?? []
  return (words.join('-').slice(0, 48).replace(/-+$/, '') || 'waterfall') + '.json'
}
