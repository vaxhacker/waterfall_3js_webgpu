import { wasDryMix } from '@waterfallsim/studio/scene/legacy'

/** A folder owns references and labels only. The scene still owns each
 * setting's one value. Stable, opaque IDs keep a rename out of paths. */
export interface Shortcut { key: string; alias?: string }
export interface ControlFolder {
  id: string
  parent: string
  name: string
  note: string
  links: Shortcut[]
  start?: boolean
}
export type Folders = readonly ControlFolder[]
export const emptyFolders: Folders = Object.freeze([])
export const folderText = (text: string, length = 64) => [...text.normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, length).join('')

/** Bound traversal even for hand-edited scene files. Unknown setting names
 * survive a trip through an older editor but are never used as properties. */
export function readFolders(data: unknown): Folders {
  if (data === undefined) return emptyFolders
  const bad = () => Error('Invalid Explorer folders. Use up to 100 folders, 8 levels and 1000 shortcuts.')
  if (!Array.isArray(data) || data.length > 100) throw bad()
  if (!data.length) return emptyFolders
  const parents = new Map<string, string>()
  let remaining = 1000, start = false
  const clean = data.map((item: unknown): ControlFolder => {
    if (!item || typeof item !== 'object') throw bad()
    const { id, parent, name, note, links, start: first } = item as ControlFolder
    if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,40}$/.test(id) || parents.has(id) ||
      typeof parent !== 'string' || typeof name !== 'string' || !folderText(name) || typeof note !== 'string' ||
      !Array.isArray(links) || links.length > remaining || (first !== undefined && first !== true) || (first && start)) throw bad()
    if (first) start = true
    remaining -= links.length
    parents.set(id, parent)
    const seen = new Set<string>()
    return { id, parent, name: folderText(name), note: folderText(note, 300), ...(first && { start: true }),
      links: links.map(link => {
        if (!link || typeof link.key !== 'string' || !/^[a-zA-Z][a-zA-Z0-9_]{0,119}$/.test(link.key) || seen.has(link.key) ||
          (link.alias !== undefined && typeof link.alias !== 'string')) throw bad()
        seen.add(link.key)
        const alias = folderText(link.alias ?? '')
        return { key: link.key, ...(alias && { alias }) }
      }).filter(link => !wasDryMix(link.key)) }
  })
  for (const folder of clean) {
    let depth = 1
    for (let id = folder.parent; id; id = parents.get(id) ?? '') if (++depth > 8 || !parents.has(id)) throw bad()
  }
  return clean
}
