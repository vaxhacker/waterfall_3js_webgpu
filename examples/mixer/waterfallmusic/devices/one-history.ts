import {
  classicWaveKeys,
  idFor,
  initialWave,
  normalizeWave,
  originalWaveKeys,
  preWarpWaveKeys,
  waveDials,
} from '@waterfallmusic/sdk/devices/one-model'
import type { Patch } from '@waterfallmusic/sdk/devices/types'

const limit = 64
const switches = new Set(waveDials.filter(d => d.min === 0 && d.max === 1 && d.step === 1).map(d => d.key))

function same(a: Patch, b: Patch) {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every(key => a[key] === b[key])
}

/** One undo chain per channel. Keep the asset ID and its controls together,
 * leaving decoded audio in the shared sample cache. */
export class WaveHistory {
  private past: Patch[] = []
  private future: Patch[] = []
  private gesture: { group: string; at: number; last: Patch } | undefined

  get canUndo() {
    return this.past.length > 0
  }

  get canRedo() {
    return this.future.length > 0
  }

  remember(before: Patch, after: Patch, group?: string) {
    if (same(before, after)) return
    const now = performance.now()
    const prior = this.gesture
    // A changed sound or a discrete switch always gets its own step.
    if (
      before.assetHi !== after.assetHi ||
      before.assetLo !== after.assetLo ||
      group === 'mode' ||
      group === 'warp' ||
      group === 'warpStyle' ||
      group === 'warpQuality' ||
      switches.has(group ?? '')
    )
      group = undefined
    if (group && prior?.group === group && now - prior.at < 500 && same(prior.last, before)) {
      const first = this.past.at(-1)
      if (first && same(first, after)) {
        this.past.pop()
        this.gesture = undefined
        return
      }
    } else {
      this.past.push({ ...before })
      if (this.past.length > limit) this.past.shift()
    }
    this.future.length = 0
    this.gesture = group ? { group, at: now, last: { ...after } } : undefined
  }

  // Peek until the requested recording loads. A failed or superseded
  // decode must not consume a history entry.
  peek(redo: boolean): Patch | undefined {
    const target = (redo ? this.future : this.past).at(-1)
    return target && { ...target }
  }

  undo(current: Patch): Patch | undefined {
    this.gesture = undefined
    const previous = this.past.pop()
    if (previous) this.future.push({ ...current })
    return previous
  }

  redo(current: Patch): Patch | undefined {
    this.gesture = undefined
    const next = this.future.pop()
    if (next) this.past.push({ ...current })
    return next
  }

  clear() {
    this.gesture = undefined
    this.past.length = this.future.length = 0
  }
}

const prefix = 'waterfallmusic.onewave.v1.'
const validId = (id: unknown): id is string => typeof id === 'string' && /^lw-[a-f0-9]{16}$/.test(id)
const unsaved = new Map<string, string>()

// A denied storage API or a full origin still allows editing during this session.
function write(key: string, value: unknown) {
  const text = JSON.stringify(value)
  try {
    localStorage.setItem(prefix + key, text)
    unsaved.delete(key)
  } catch {
    unsaved.set(key, text)
  }
}

function read(key: string, maxChars: number): unknown {
  try {
    const text = unsaved.get(key) ?? localStorage.getItem(prefix + key)
    if (text && text.length <= maxChars) return JSON.parse(text)
  } catch {
    // Ignore unreadable entries without losing any other sound's settings.
  }
  return undefined
}

// Restore complete older edits with the defaults for newly introduced controls.
const legacySchemas = [new Set(originalWaveKeys), new Set(preWarpWaveKeys), new Set(classicWaveKeys)]

function checked(value: unknown): Patch | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return
  const count = Object.keys(value).length
  const legacy = legacySchemas.find(keys => keys.size === count)
  if (!legacy && count !== waveDials.length) return
  const patch: Patch = { ...initialWave }
  for (const { key, min, max } of waveDials) {
    if (legacy && !legacy.has(key)) continue
    const n = Object.getOwnPropertyDescriptor(value, key)?.value
    if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) return
    patch[key] = n
  }
  return same(patch, normalizeWave(patch)) ? patch : undefined
}

export function saveEdits(patch: Patch): void {
  const value = checked(patch)
  if (value) write(idFor(value), value)
}

export function readEdits(id: string): Patch | undefined {
  if (!validId(id)) return
  const value = checked(read(id, 16 * 1024))
  return value && idFor(value) === id ? value : undefined
}

// Reuse one favorites lookup across all rows in the picker.
let favorites: Set<string> | undefined
function stars() {
  if (!favorites) {
    const ids = read('favorites', 256 * 1024)
    favorites = new Set(Array.isArray(ids) ? ids.filter(validId) : [])
  }
  return favorites
}

export function setFavorite(id: string, value: boolean): void {
  if (!validId(id)) return
  const ids = stars()
  if (value) ids.add(id)
  else ids.delete(id)
  write('favorites', [...ids])
}

export function isFavorite(id: string): boolean {
  return stars().has(id)
}
