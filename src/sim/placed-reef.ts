import { cm, type Point } from '../placement/world'
import { reefGroups, reefKeys, reefNames, sites } from './intertidal'
import { readLetters, writeLetters } from './letters'
import { settingGroup } from './setting-group'
import type { Settings } from './settings'

export interface Colony extends Point { depth: number }
export type Layout = (Colony | undefined)[]
export const colonies = reefKeys.flatMap(key => reefGroups[key].map((name, i) => ({
  name, key, count: i + 1, width: sites[name][3],
})))

// Stable slot order follows the resident shader. Unwritten slots travel
// with the reef slider. Placed outcrops stay at their world coordinates.
export function automaticSite(id: number, center: number): Colony {
  const [x, y, z] = sites[reefNames[id]!]
  return { x: cm(x - .53), z: cm(z + center), depth: -y }
}
export const shallowest = (id: number) => Math.min(-sites[reefNames[id]!][1], Math.max(.32, cm(.16 + colonies[id]!.width * .52)))
export function writeReef(list: Layout) {
  if (list.length > colonies.length) throw Error('Too many colonies')
  let text = ''
  list.forEach((p, id) => {
    if (!p) return
    if (![p.x, p.z, p.depth].every(Number.isFinite) || Math.abs(p.x) > 8 || p.z < -2 || p.z > 12 ||
      p.depth < shallowest(id) || p.depth > 3) throw Error('Invalid reef position')
    text += [id, 1000 + Math.round(100 * p.x), 1000 + Math.round(100 * p.z), Math.round(100 * p.depth)].map(writeLetters).join('')
  })
  return text ? '1' + text : ''
}
export function readReef(text: unknown): Layout {
  if (typeof text !== 'string' || text.length > 1 + colonies.length * 8 || /[^a-zA-Z0-9_-]/.test(text)) throw Error('Invalid reef')
  const places: Layout = []
  for (let i = 1; i < text.length; i += 8) {
    const id = readLetters(text, i)
    if (id < places.length || id >= colonies.length) throw Error('Invalid colony')
    places[id] = { x: (readLetters(text, i+2)-1000)/100, z: (readLetters(text, i+4)-1000)/100, depth: readLetters(text, i+6)/100 }
  }
  if (writeReef(places) !== text) throw Error('Invalid reef')
  return places
}

export const reefPlacement = settingGroup({
  lock: 'Wildlife',
  texts: { reefLayout: ['', 'Drag each animal and its outcrop underwater in Tidepool. Adjust its depth or reset to the reef.', readReef] },
  words: 'underwater placement placer map creature colony',
})

export class ReefPositions {
  private key = ''
  private readonly data = new Float32Array(colonies.length * 4)
  update(s: Settings) {
    const key = s.reefZ + '/' + s.reefLayout
    if (key !== this.key) {
      const list = readReef(s.reefLayout)
      for (let i = 0; i < colonies.length; i++) {
        const p = list[i] ?? automaticSite(i, s.reefZ)
        this.data.set([p.x, -p.depth, p.z, 0], i * 4)
      }
      this.key = key
    }
    return this.data
  }
}
