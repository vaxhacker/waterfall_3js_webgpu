import type { Settings } from '../sim/settings'
import { Terrain } from '../sim/terrain'
import { prepare, type LandscapeData } from './preparation'
import { fieldKey, fieldScans } from './field'

type Request = { settings: Settings; key: string }
type Reply = Omit<LandscapeData, 'terrain'> & { heights: Float32Array; key: string }

// Cache CPU geometry only. Render targets, wave buffers and animation clocks
// are always private to the active, arriving and miniature stages.
export class LandscapeCache {
  private cache = new Map<string, LandscapeData>()
  private worker: Worker | undefined
  private next: Request | undefined
  private current: Request | undefined
  private disabled = false
  private bytes = 0
  private url = ''
  constructor(private readonly limit = 160 * 1024 * 1024) {}
  has(s: Settings) {
    return this.cache.has(fieldKey(s))
  }
  private store(key: string, entry: LandscapeData) {
    const size = (value: LandscapeData) =>
      value.vertices.buffer.byteLength + value.terrain.heights.byteLength + value.field.values.byteLength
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
    this.prefetch(settings)
    if (!this.current || this.cache.has(key)) return
    const deadline = performance.now() + 3000
    return () =>
      (this.current?.key === key || this.next?.key === key) && performance.now() < deadline
  }
  prefetch(settings: Settings) {
    if (this.disabled || typeof Worker === 'undefined') return
    const key = fieldKey(settings)
    if (this.cache.has(key) || this.current?.key === key) return
    if (this.current) {
      this.next = { key, settings }
      return
    }
    try {
      if (!this.worker) {
        const text = document.getElementById('terrain-code')?.textContent
        this.url = text ? URL.createObjectURL(new Blob([text], { type: 'text/javascript' })) : ''
        const url = this.url || document.querySelector<HTMLMetaElement>('meta[name=terrain-worker]')?.content
        if (!url) return
        this.worker = new Worker(url)
        this.worker.postMessage({ scans: fieldScans() })
        this.worker.onerror = this.worker.onmessageerror = () => this.dispose()
        this.worker.onmessage = ({ data }: MessageEvent<Reply>) => {
          const request = this.current
          if (!request || request.key !== data.key) return
          const { basin, depth } = request.settings
          const terrain = new Terrain(new Float32Array(), 0, basin, depth)
          terrain.heights.set(data.heights)
          this.store(data.key, {
            vertices: data.vertices,
            solidCount: data.solidCount,
            withoutHemp: data.withoutHemp,
            architecture: data.architecture,
            terrain,
            field: data.field,
          })
          performance.clearMarks('landscape-ready')
          performance.mark('landscape-ready')
          this.current = undefined
          const next = this.next
          this.next = undefined
          if (next) this.prefetch(next.settings)
        }
      }
      this.current = { key, settings }
      this.worker.postMessage(this.current)
    } catch {
      this.dispose()
    }
  }
  dispose() {
    this.worker?.terminate()
    if (this.url) URL.revokeObjectURL(this.url)
    this.worker = undefined
    this.current = this.next = undefined
    this.disabled = true
    this.cache.clear()
    this.bytes = 0
  }
}
export const landscapes = new LandscapeCache()
