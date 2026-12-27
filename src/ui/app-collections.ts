import { entryCode } from '../sim/entry-code'
import { appDirectory, type AppId } from './app-directory'
import type { AppPreset } from './app-presets'

export type AppLink = { app: AppId; preset?: string; saved?: boolean }
export interface Collection { name: string; links: AppLink[] }
const musicFolder = 'Electronigentsia'
const previousKey = 'waterfallsim.app-folders.v1'
export const collectionKey = 'waterfallsim.app-folders.v2'
export const nameLimit = 48
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>

function apps(...ids: AppId[]): AppLink[] { return ids.map(app => ({ app })) }
function themedFolders(): Collection[] {
  return [
    { name: 'Glitchnerds', links: [
      ...apps('bash', 'videofx', 'demo', 'julia', 'textures', 'darkroom', 'philter', 'saver', 'sensor'),
      { app: 'bash', preset: 'Packet rain' },
      { app: 'videofx', preset: 'Hall of mirrors' },
      { app: 'demo', preset: 'Fine raster' },
    ] },
    { name: 'Waterfallheadz', links: [
      ...apps('designer', 'waterway', 'headworks', 'river', 'whitewater', 'foam', 'hydro', 'flood', 'falls'),
      { app: 'designer', preset: 'Niagara' },
      { app: 'whitewater', preset: 'Silver veil' },
      { app: 'falls', preset: 'Ravine at dusk' },
    ] },
  ]
}

function starters(): Collection[] {
  return [
    { name: 'Newbies', links: apps('designer', 'boulder', 'forecast', 'drop', 'pour', 'speed', 'lens', 'campfire') },
    { name: musicFolder, links: [
      ...apps('agate', 'drums', 'synth', 'tekher', 'wf33', 'wf2080', 'grains', 'lfo', 'mixer'),
      { app: 'agate', preset: 'Lunar dub' },
    ] },
    ...themedFolders(),
  ]
}

/** Only offer new starters to older libraries. Once saved, a rename or
 * deletion is permanent. Leave an intentionally empty library empty. */
export function readCollections(storage: StoragePort) {
  const current = storage.getItem(collectionKey)
  if (current !== null) return current
  const previous = storage.getItem(previousKey)
  if (previous === null) return null
  const folders = collections(previous)
  if (!folders.length) return previous
  const names = new Set(folders.map(folder => folder.name.trim().toLowerCase()))
  const additions = themedFolders().filter(folder => !names.has(folder.name.toLowerCase()))
  folders.splice(2, 0, ...additions)
  return JSON.stringify(folders)
}

export function collections(raw: string | null): Collection[] {
  if (raw === null) return starters()
  const list: unknown = JSON.parse(raw)
  if (!Array.isArray(list)) throw Error('Invalid folder list')
  const folders: Collection[] = list.map(({ name, links }) => {
    if (typeof name !== 'string' || !name.trim() || name.length > nameLimit || !Array.isArray(links))
      throw Error('Invalid folder')
    return { name, links: links.filter(link => typeof link?.app === 'string' && Object.hasOwn(appDirectory, link.app)
      && (link.preset === undefined || typeof link.preset === 'string')) }
  })

  // Both saved formats used the starter title as its ID. Match the 1.17
  // title code even after shortcut edits. Leave personal names alone.
  const starter = folders.find(row => row.name.length === 29 && entryCode(row.name) === '1ajaoib')
  if (starter) {
    const taken = new Set(folders.map(row => row.name.trim().toLowerCase()))
    let name = musicFolder
    for (let n = 2; taken.has(name.toLowerCase()); n++) name = musicFolder + ' ' + n
    starter.name = name
  }
  return folders
}

export function target(link: AppLink, bank?: readonly AppPreset[]) {
  return bank?.find(item => item.name === link.preset && !!item.saved === !!link.saved)
}

/** Folder entries are references. Updating a saved preset updates every alias. */
export function changeLinks(storage: StoragePort, app: AppId, from: string, to?: string) {
  const raw = readCollections(storage)
  if (!raw) return
  const list = collections(raw)
  let changed = false
  for (const folder of list) folder.links = folder.links.filter(link => {
    if (link.app !== app || !link.saved || link.preset !== from) return true
    changed = true
    if (to) link.preset = to
    return !!to
  })
  if (changed) storage.setItem(collectionKey, JSON.stringify(list))
}
