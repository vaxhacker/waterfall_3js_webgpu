import { appDirectory, type AppId } from './app-directory'
import type { AppPreset } from './app-presets'

export type AppLink = { app: AppId; preset?: string; saved?: boolean }
export interface Collection { name: string; links: AppLink[] }
export const collectionKey = 'waterfallsim.app-folders.v1'
export const nameLimit = 48
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>

function apps(...ids: AppId[]): AppLink[] { return ids.map(app => ({ app })) }
function starters(): Collection[] {
  return [
    { name: 'Newbies', links: apps('designer', 'boulder', 'forecast', 'drop', 'pour', 'speed', 'lens', 'campfire') },
    { name: 'Chinstroking Electronigenssia', links: [
      ...apps('agate', 'drums', 'synth', 'tekher', 'wf33', 'wf2080', 'grains', 'lfo', 'mixer'),
      { app: 'agate', preset: 'Lunar dub' },
    ] },
  ]
}

export function collections(raw: string | null): Collection[] {
  if (raw === null) return starters()
  const list: unknown = JSON.parse(raw)
  if (!Array.isArray(list)) throw Error('Invalid folder list')
  return list.map(({ name, links }) => {
    if (typeof name !== 'string' || !name.trim() || name.length > nameLimit || !Array.isArray(links))
      throw Error('Invalid folder')
    return { name, links: links.filter(link => typeof link?.app === 'string' && Object.hasOwn(appDirectory, link.app)
      && (link.preset === undefined || typeof link.preset === 'string')) }
  })
}

export function target(link: AppLink, bank?: readonly AppPreset[]) {
  return bank?.find(item => item.name === link.preset && !!item.saved === !!link.saved)
}

/** Folder entries are references. Updating a saved preset updates every alias. */
export function changeLinks(storage: StoragePort, app: AppId, from: string, to?: string) {
  const raw = storage.getItem(collectionKey)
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
