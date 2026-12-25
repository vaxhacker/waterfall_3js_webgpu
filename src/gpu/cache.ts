import type { Settings } from '../sim/settings'
import { pairedMorph } from '../sim/slides'
import { LandscapeWorker } from './landscape-worker'
import { appleMobile } from './mobile-start'
import { prepare, type LandscapeData } from './preparation'
import { fieldKey } from './field'

export const landscapeBytes = (value: LandscapeData) =>
  value.vertices.buffer.byteLength + value.terrain.heights.byteLength + value.field.values.byteLength +
  value.architecture.bounds.byteLength + (value.terrain.face?.byteLength ?? 0)

/** Where a blend is looked at for what it draws on the way. */
export const halfway = [0.25, 0.5, 0.75]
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
  /** Compiles what only this land is drawn with, and gives nothing once it is
   * there. Whoever waits for a land waits for that too. Set with the device. */
  shaders: (s: Settings) => Promise<unknown> | undefined = () => undefined
  /** Compiles what a scene draws, and what a blend draws on the way to it. Gives
   * nothing once all is there, and `true` in the end if some of it failed. Set
   * with the device. */
  effects: (s: Settings, blends: readonly Settings[]) => Promise<unknown> | undefined = () => undefined
  constructor(private readonly limit = 160 * 1024 * 1024, readonly compact = false) {}
  /** The land can be shown. */
  has(s: Settings) {
    return this.cache.has(fieldKey(s)) && !this.shaders(s)
  }
  private store(key: string, entry: LandscapeData, selected = false) {
    const bytes = landscapeBytes(entry)
    // A selected mesh larger than the mobile cache still needs to reach the
    // renderer. Hand it over once instead of rebuilding on the UI thread.
    if (this.cache.has(key) || (bytes > this.limit && !(this.compact && selected))) return
    while (this.cache.size && this.bytes + bytes > this.limit) {
      const oldest = this.cache.keys().next().value!
      this.bytes -= landscapeBytes(this.cache.get(oldest)!)
      this.cache.delete(oldest)
    }
    this.bytes += bytes
    this.cache.set(key, entry)
  }
  read(s: Settings, miniature = false, scratch?: Float32Array) {
    if (miniature) return prepare(s, true, scratch)
    const key = fieldKey(s)
    const cached = this.cache.get(key)
    if (cached) {
      this.cache.delete(key)
      if (this.bytes > this.limit) this.bytes = 0
      else this.cache.set(key, cached)
      return cached
    }
    const data = prepare(s, false, undefined, this.compact)
    this.store(key, data)
    return data
  }
  // Keep a cut on the existing worker, including a matching preview or
  // adjacent-scene prefetch. Retain one active job and the latest request.
  request(settings: Settings) {
    const key = fieldKey(settings), kept = this.cache.get(key)
    // It is wanted now, so the next land to arrive takes the place of another.
    if (kept) {
      this.cache.delete(key)
      this.cache.set(key, kept)
    }
    this.next = undefined
    this.prefetch(settings, true)
    const compiling = !!this.shaders(settings)
    if (!compiling && (!this.current || this.cache.has(key))) return
    return () => this.current?.key === key || this.next?.key === key || !!this.shaders(settings)
  }
  /** The same for a scene that comes beside another in a mix, with its effects.
   * Between the two, each land also takes the flood, the stain and the zones of
   * the other. */
  requestBeside(settings: Settings, other: Settings) {
    const pair = pairedMorph(other, settings), own = [fieldKey(settings), fieldKey(other)]
    const between = (this.compact ? [0.5] : halfway).flatMap((at) => pair.at(at, false, 0))
    return this.requestScene(settings, { blends: [settings, ...between], lands: between.filter((s) => !own.includes(fieldKey(s))) })
  }
  /** Ask for all that a scene is drawn with, while another one plays on. Gives
   * nothing if it is there. `blends` are the pictures of a blend on the way to
   * it, and `lands` those that need other land than either end. An effect that
   * fails gets a second try. After that the wait is over, and `failed` hears of
   * it. A phone compiles one effect after another and would first finish those
   * of every scene passed by, so there only the land counts. */
  requestScene(settings: Settings, { blends = [], lands = [], failed }: {
    blends?: readonly Settings[]
    lands?: readonly Settings[]
    failed?: () => void
  } = {}) {
    const wanted = this.compact ? [settings] : [settings, ...lands]
    let compiling = false
    const compile = (tries: number) => {
      const job = this.compact ? undefined : this.effects(settings, blends)
      compiling = !!job
      void job?.then((broken) => {
        if (broken === true && tries > 1) return compile(tries - 1)
        compiling = false
        if (broken === true) failed?.()
      }, () => { compiling = false })
    }
    compile(2)
    let at = 0, again = true, land = this.request(settings)
    /** The worker builds one land at a time, so each is asked for once the one before is there. */
    const building = () => {
      while (at < wanted.length) {
        if (land?.()) return true
        if (land && !this.cache.has(fieldKey(wanted[at]!))) {
          // The land of another scene took its place in the line. Ask once more.
          if (this.current) return true
          if (again) {
            again = false
            land = this.request(wanted[at]!)
            continue
          }
        }
        at++
        again = true
        land = at < wanted.length ? this.request(wanted[at]!) : undefined
      }
      return false
    }
    const waiting = () => blends.map((s) => !!this.shaders(s)).includes(true) || building() || compiling
    return waiting() ? waiting : undefined
  }
  prefetch(settings: Settings, selected = false) {
    // Touch devices build selected scenes, not an unrelated next scene.
    if (this.disabled || (this.compact && !selected) || typeof Worker === 'undefined') return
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
    if (this.disabled || this.current || typeof Worker === 'undefined' || this.cache.has(fieldKey(settings))) return
    return this.start({ key: fieldKey(settings), settings, selected: true }, 'landscape-opening')
  }
  private start(request: Request, mark: string) {
    this.current = request
    const { key, settings } = request
    return this.worker.build(settings, false, this.compact).then((data) => {
      if (this.disabled) return
      if (data) {
        if (!this.next || !this.compact) this.store(key, data, request.selected)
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
    this.shaders = this.effects = () => undefined
    this.worker.release()
    this.current = undefined
    this.next = undefined
    this.disabled = true
    this.cache.clear()
    this.bytes = 0
  }
}
export const landscapes = appleMobile() ? new LandscapeCache(48 * 1024 * 1024, true) : new LandscapeCache()
