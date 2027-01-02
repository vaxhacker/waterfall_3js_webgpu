import type { Settings } from '@waterfallsim/studio/scene/settings'
import { pairedMorph } from '@waterfallsim/studio/scene/slides'
import { LandscapeWorker } from '@waterfallsim/studio/graphics/landscape-worker'
import { appleMobile } from '@waterfallsim/studio/graphics/mobile-start'
import { prepare, type LandscapeData } from '@waterfallsim/studio/graphics/preparation'
import { fieldKey } from '@waterfallsim/studio/graphics/field'

export const landscapeBytes = (value: LandscapeData) =>
  value.vertices.buffer.byteLength +
  value.terrain.heights.byteLength +
  value.field.values.byteLength +
  (value.terrain.channelSolid?.byteLength ?? 0) +
  (value.terrain.channelRocks?.byteLength ?? 0) +
  value.architecture.bounds.byteLength +
  (value.terrain.face?.byteLength ?? 0) +
  (value.terrain.footing?.byteLength ?? 0) +
  (value.terrain.vines?.data.byteLength ?? 0)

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
  /** The worker gave nothing for the last land. */
  private barren = false
  private bytes = 0
  /** Compiles what only this land is drawn with, and gives nothing once it is
   * there. Whoever waits for a land waits for that too. Set with the device. */
  shaders: (s: Settings) => Promise<unknown> | undefined = () => undefined
  constructor(
    private readonly limit = 160 * 1024 * 1024,
    readonly compact = false,
  ) {}
  /** The land can be shown. */
  has(s: Settings) {
    return this.cache.has(fieldKey(s)) && !this.shaders(s)
  }
  /** A read-only view of the pending mesh. Never build or evict a landscape for it. */
  lookup(s: Settings) {
    const key = fieldKey(s)
    return () => this.cache.get(key)
  }
  /** The rock of a scene, once it is built. */
  terrain(s: Settings) {
    return this.cache.get(fieldKey(s))?.terrain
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
    const key = fieldKey(settings),
      kept = this.cache.get(key)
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
  /** The same for a scene that comes beside another in a mix. Between the two,
   * each land also takes the flood, the stain and the zones of the other. */
  requestBeside(settings: Settings, other: Settings) {
    const between = pairedMorph(other, settings).at(0.5, false, 0)
    let land = this.request(settings),
      again = true
    const waiting = () => {
      // The land of the other deck took its place in the line. Ask once more.
      if (land && !land() && !this.cache.has(fieldKey(settings))) {
        if (this.current) return true
        if (again) land = this.request(settings)
        again = false
      }
      return between.map(s => !!this.shaders(s)).includes(true) || !!land?.()
    }
    return waiting() ? waiting : undefined
  }
  /** Ask for all that a scene is drawn with, while another one plays on. Gives
   * nothing if it is there. `blends` are the pictures on the way there, and
   * `lands` what still has to be built, for the scene first. `effects` compiles
   * what is missing. It gives nothing once all is there, and `true` in the end
   * if some of it failed. That gets a second try, and then `failed` hears of it.
   * A phone compiles one effect after another and would first finish those of
   * every scene passed by, so there nothing waits for them. */
  requestScene(
    settings: Settings,
    {
      effects,
      failed,
      blends = [],
      lands = [settings],
      stands = () => false,
    }: {
      effects?: () => Promise<unknown> | undefined
      failed?: () => void
      blends?: readonly Settings[]
      lands?: readonly Settings[]
      /** The world that comes stands on it already. A large land is handed over to it and not kept on a phone. */
      stands?: (s: Settings) => boolean
    } = {},
  ) {
    let compiling = false
    const compile = (tries: number) => {
      const job = this.compact ? undefined : effects?.()
      compiling = !!job
      void job?.then(
        broken => {
          if (broken === true && tries > 1) return compile(tries - 1)
          compiling = false
          if (broken === true) failed?.()
        },
        () => {
          compiling = false
        },
      )
    }
    compile(2)
    let at = 0,
      again = true,
      land = lands[0] && this.request(lands[0])
    /** The worker builds one land at a time, so each is asked for once the one before is there. */
    const building = () => {
      for (let one = lands[at]; one; one = lands[at]) {
        if (land?.()) return true
        if (land && !this.cache.has(fieldKey(one)) && !stands(one)) {
          // The land of another scene took its place in the line. Ask once more.
          if (this.current) return true
          // A worker that cannot build gives none of the others either. The page builds them as ever.
          if (!again || this.barren) {
            at = lands.length
            break
          }
          again = false
          land = this.request(one)
          continue
        }
        again = true
        at++
        land = lands[at] && this.request(lands[at]!)
      }
      return false
    }
    // A staged blend also lists the destination. Ask once per identity, but
    // always start every distinct picture even if the first is still busy.
    const pictures = new Set([settings, ...blends])
    const waiting = () => {
      let busy = false
      for (const picture of pictures) if (this.shaders(picture)) busy = true
      return busy || building() || compiling
    }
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
    if (this.disabled || this.current || typeof Worker === 'undefined' || this.cache.has(fieldKey(settings)))
      return
    return this.start({ key: fieldKey(settings), settings, selected: true }, 'landscape-opening')
  }
  private start(request: Request, mark: string) {
    this.current = request
    const { key, settings } = request
    return this.worker.build(settings, false, this.compact).then(data => {
      if (this.disabled) return
      this.barren = !data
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
    this.shaders = () => undefined
    this.worker.release()
    this.current = undefined
    this.next = undefined
    this.disabled = true
    this.cache.clear()
    this.bytes = 0
  }
}
export const landscapes = appleMobile() ? new LandscapeCache(48 * 1024 * 1024, true) : new LandscapeCache()
