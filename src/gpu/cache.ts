import type { Settings } from '../sim/settings'
import { LandscapeWorker } from './landscape-worker'
import { prepare, type LandscapeData } from './preparation'
import { fieldKey } from './field'

type Request = { settings: Settings; key: string; selected: boolean }

// Cache CPU geometry only. Render targets, wave buffers and animation clocks
// are always private to the active, arriving and miniature stages.
export class LandscapeCache {
  private cache = new Map<string, LandscapeData>()
  private readonly worker = new LandscapeWorker()
  private next: Request | undefined
  private current: Request | undefined
  private disabled = false
  private bytes = 0
  constructor(private readonly limit = 160 * 1024 * 1024) {}
  has(s: Settings) {
    return this.cache.has(fieldKey(s))
  }
  private store(key: string, entry: LandscapeData) {
    const size = (value: LandscapeData) =>
      value.vertices.buffer.byteLength + value.terrain.heights.byteLength + value.field.values.byteLength +
      value.architecture.bounds.byteLength + (value.terrain.face?.byteLength ?? 0)
    if (this.cache.has(key) || size(entry) > this.limit) return
    while (this.cache.size && this.bytes + size(entry) > this.limit) {
      const oldest = this.cache.keys().next().value!
      this.bytes -= size(this.cache.get(oldest)!)
      this.cache.delete(oldest)
    }
    this.bytes += size(entry)
    this.cache.set(key, entry)
  }
  read(s: Settings, miniature = false, scratch?: Float32Array) {
    if (miniature) return prepare(s, true, scratch)
    const key = fieldKey(s)
    const cached = this.cache.get(key)
    if (cached) {
      this.cache.delete(key)
      this.cache.set(key, cached)
      return cached
    }
    const data = prepare(s)
    this.store(key, data)
    return data
  }
  // Keep a cut on the existing worker, including a matching preview or
  // adjacent-scene prefetch. Retain one active job and the latest request.
  request(settings: Settings) {
    const key = fieldKey(settings)
    this.next = undefined
    this.prefetch(settings, true)
    if (!this.current || this.cache.has(key)) return
    return () => this.current?.key === key || this.next?.key === key
  }
  prefetch(settings: Settings, selected = false) {
    if (this.disabled || typeof Worker === 'undefined') return
    const key = fieldKey(settings)
    if (this.cache.has(key) || this.current?.key === key) return
    if (this.current) {
      if (!this.next?.selected || selected) this.next = { key, settings, selected }
      return
    }
    void this.start({ key, settings, selected }, 'landscape-ready')
  }
  // The first frame can use the same worker once its scans have decoded.
  // Keep the existing readiness mark reserved for the next scene.
  opening(settings: Settings) {
    if (this.disabled || this.current || typeof Worker === 'undefined' || this.has(settings)) return
    return this.start({ key: fieldKey(settings), settings, selected: true }, 'landscape-opening')
  }
  private start(request: Request, mark: string) {
    this.current = request
    const { key, settings } = request
    return this.worker.build(settings, false).then((data) => {
      if (this.disabled) return
      if (data) {
        this.store(key, data)
        performance.clearMarks(mark)
        performance.mark(mark)
      }
      this.current = undefined
      const next = this.next
      this.next = undefined
      if (next) this.prefetch(next.settings, next.selected)
    })
  }
  dispose() {
    this.worker.release()
    this.current = undefined
    this.next = undefined
    this.disabled = true
    this.cache.clear()
    this.bytes = 0
  }
}
export const landscapes = new LandscapeCache()
