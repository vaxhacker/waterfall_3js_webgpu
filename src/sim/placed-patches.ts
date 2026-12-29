import { readLetters, writeLetters } from '@waterfallsim/studio/scene/letters'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

/** Each slot drives instances i, i + 16, ... in floraVS. An absent slot
 * inherits the automatic bank. A null slot is deliberately empty. */
export interface Patch {
  x: number, z: number, spread: number, count: number, kind: number, scale: number, glow: number
}
export type Patches = (Patch | null | undefined)[]
export const patchDefaults = { spread: 256, count: 5, kind: 0, scale: 8, glow: 8 }
export const patchLimit = 16

/** Exact 24-bit integer in the fourth f32 of a custom root. The automatic
 * layout keeps its signed, fractional room value. See botany.wgsl. */
export function patchBits(patch: Patch, room = .256) {
  return Math.min(patch.spread, Math.floor(room * 1000)) | patch.count << 9 |
    patch.kind << 12 | patch.scale << 16 | patch.glow << 20
}
export function writePatches(list: Patches) {
  if (list.length > patchLimit) throw Error('Too many patches')
  const coord = (n: number) => writeLetters(Math.round(n * 100) + 2048)
  let text = ''
  for (let i = 0; i < list.length; i++) {
    const p = list[i]
    if (p === undefined) continue
    const bits = p && patchBits(p)
    text += writeLetters(i + 1) + (p && bits ? coord(p.x) + coord(p.z) + writeLetters(bits >> 12) + writeLetters(bits & 4095) : 'AAAAAAAA')
  }
  return text ? '1' + text : ''
}
export function readPatches(text: unknown): Patches {
  if (typeof text !== 'string' || text.length > 161 || /[^a-zA-Z0-9_-]/.test(text)) throw Error('Invalid patches')
  const list: Patches = []
  for (let i = 1; i < text.length; i += 10) {
    const slot = readLetters(text, i) - 1
    if (slot < 0 || slot >= patchLimit) throw Error('Invalid patch')
    const x = (readLetters(text, i + 2) - 2048) / 100, z = (readLetters(text, i + 4) - 2048) / 100
    const bits = readLetters(text, i + 6) << 12 | readLetters(text, i + 8)
    const spread = bits & 511, count = (bits >> 9) & 7, kind = (bits >> 12) & 15, scale = (bits >> 16) & 15, glow = bits >> 20
    if (bits && (!count || count > 5 || kind > 9 || scale < 1 || spread > 256)) throw Error('Invalid patch values')
    list[slot] = bits ? { x, z, count, spread, kind, scale, glow } : null
  }
  if (writePatches(list) !== text) throw Error('Invalid patches')
  return list
}
export const patchSettings = settingGroup({
  lock: 'Plants',
  texts: { mushroomPatches: ['', 'Move and shape individual mushroom patches in SHROOMZ.', readPatches] },
  words: 'mushroom patch roots plant position',
})
