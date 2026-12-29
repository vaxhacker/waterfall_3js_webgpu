import { appIcon, ownerIcon } from '@waterfallsim/studio/ui/app-activity'
import { branches, type ExplorerNode, type Folder } from '@waterfallsim/studio/ui/explorer-nodes'
import { icon, type Icon } from '@waterfallsim/studio/ui/icons'

const size = 14
const places: Readonly<Record<string, Icon>> = {
  [branches.recent]: 'clock', [branches.scene]: 'scene', [branches.changed]: 'reset', [branches.favorites]: 'pin', [branches.tags]: 'tag',
  Fluid: 'droplet', World: 'layers', Motion: 'math', Render: 'eye', Macros: 'sliders', Apps: 'gallery', 'A/B': 'swap',
}
const windows = { Color: 'color', Mixer: 'mixer', Input: 'input' } as const

/** Apps and mixer channels keep the icons of their windows. */
export function folderIcon(folder: Folder) {
  const { id, fields, children, unused } = folder
  if (id in windows) return appIcon(windows[id as keyof typeof windows], size)
  const place = places[id]
  if (place) return icon(place, size)
  const [top, , deeper] = id.split(' › ')
  const key = unused ?? fields[0] ?? children[0]?.fields[0] ?? children[0]?.unused
  return deeper === undefined && key && (top === 'Apps' || top === 'Mixer') ? ownerIcon(key, id) : icon('folder', size)
}
export function nodeIcon({ id, field, folder, whole }: ExplorerNode) {
  if (field) return ''
  if (id.startsWith('~mine') || id.startsWith('~shared')) return icon(id === '~shared' ? 'scene' : 'folder', size)
  if (whole) return icon('sliders', size)
  if (folder) return folderIcon(folder)
  return icon(places[id] ?? 'tag', size)
}
