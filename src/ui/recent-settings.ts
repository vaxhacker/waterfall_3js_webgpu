import type { Settings } from '@waterfallsim/studio/scene/settings'
import { controlField } from '@waterfallsim/studio/ui/events'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { known } from '@waterfallsim/studio/ui/setting-finder'

const storage = 'cascade.recentSettings.v1'
export const depths = [10, 20, 50, 100]
interface Recent { depth: number; keys: Field[] }

export function readRecent(raw: string | null): Recent {
  try {
    const data = JSON.parse(raw ?? '{}')
    const depth = depths.includes(data.depth) ? data.depth as number : 20
    const keys = Array.isArray(data.keys) ? (data.keys as unknown[]).filter((key): key is Field => typeof key === 'string' && known(key)) : []
    return { depth, keys: [...new Set(keys)].slice(0, depth) }
  } catch { return { depth: 20, keys: [] } }
}

/** Only a direct control gesture belongs here. A recipe may set hundreds of
 * values, and a tour, Undo or controller playback has no originating row. */
export function manualField(event: CustomEvent<Partial<Settings>>) {
  const path = event.composedPath?.()
  if (!path?.length) return
  for (const el of path) {
    if (!(el instanceof HTMLElement)) continue
    if (el.localName === 'preset-picker') return
    const key = controlField(el)
    if (key && known(key) && Object.hasOwn(event.detail, key)) return key
  }
  const keys = Object.keys(event.detail)
  const key = keys[0]
  if (keys.length === 1 && key && known(key)) return key
  return
}

class RecentSettings extends EventTarget {
  private memory: Recent | undefined
  read() {
    if (this.memory) return this.memory
    try { return readRecent(localStorage.getItem(storage)) }
    catch { return readRecent(null) }
  }
  private write(data: Recent) {
    this.memory = undefined
    try { localStorage.setItem(storage, JSON.stringify(data)) }
    catch { this.memory = data }
    this.dispatchEvent(new Event('change'))
  }
  record(event: CustomEvent<Partial<Settings>>) {
    const field = manualField(event)
    if (!field) return
    const { depth, keys } = this.read()
    if (keys[0] !== field) this.write({ depth, keys: [field, ...keys.filter(k => k !== field)].slice(0, depth) })
  }
  trim(depth: number) {
    if (depths.includes(depth)) this.write({ depth, keys: this.read().keys.slice(0, depth) })
  }
  remove(field?: Field) {
    const { depth, keys } = this.read()
    this.write({ depth, keys: field ? keys.filter(k => k !== field) : [] })
  }
}
export const recentSettings = new RecentSettings()
