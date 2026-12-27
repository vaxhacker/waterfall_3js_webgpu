export type AnalyticsMode = 'off' | 'standard' | 'extended'
type EventName = 'ready' | 'no_webgpu' | 'startup_failed' | 'fatal' | 'device_lost' |
  'gpu_restart' | 'gpu_restored' | 'gpu_memory' | 'gpu_stall' | 'js_error' |
  'rejection' | 'play' | 'picture' | 'sound' | 'minute' | 'scene'
type CatalogEvent = 'scene_select' | 'scene_browse' | 'scene_random' | 'app_launch' |
  'scene_rating' | 'app_rating' | 'scene_favorite' | 'app_favorite' | 'tour_start' | 'tour_complete'

declare global {
  interface Window {
    waterfallAnalytics?: {
      mode: AnalyticsMode
      enabledAtLoad: boolean
      available: boolean
      saved: boolean
      revision: number
      set(mode: AnalyticsMode): void
      report(event: EventName | CatalogEvent, ms?: number, fps?: number, index?: number, detail?: string, value?: number): void
    }
  }
}

export function report(event: EventName, ms?: number) {
  globalThis.window?.waterfallAnalytics?.report(event, ms)
}

// Resolve only shipped catalog entries. Never send a title, a link or a saved rating history.
let scenes: readonly {name: string}[] = []
let apps: string[] = []
let tours: readonly {name: string}[] = []
export function analyticsCatalog(presets: typeof scenes, directory: object, builtIn: typeof tours) {
  scenes = presets
  apps = Object.keys(directory)
  tours = builtIn
}
export function popularity(event: CatalogEvent, item: string | number, detail = '', value = 0) {
  const analytics = globalThis.window?.waterfallAnalytics
  if (analytics?.mode !== 'extended') return
  let index: number
  if (event.startsWith('app_')) index = typeof item === 'string' ? apps.indexOf(item) : -1
  else if (event.startsWith('tour_')) index = tours.findIndex(t => t.name === item)
  else index = typeof item === 'string' ? scenes.findIndex(s => s.name === item) : scenes[item] ? item : -1
  if (index >= 0) analytics.report(event, 0, 0, index, detail, value)
}

/** One foreground FPS window without a scene ID. Engagement time starts at opt-in. */
export class PlaybackSample {
  private revision = -1
  private active = 0
  private frames = 0
  private scene = -1
  private elapsed = 0
  private sampled = false

  add(index: number, duration: number, frames: number) {
    const analytics = globalThis.window?.waterfallAnalytics
    if (!analytics?.available || analytics.mode === 'off' || duration > 1500 || duration <= 0) return
    if (analytics.revision !== this.revision) {
      this.revision = analytics.revision
      this.active = 0
      this.scene = -1
    }
    if (analytics.mode === 'extended' && this.active < 60_000) {
      this.active += duration
      if (this.active >= 60_000) analytics.report('minute')
    }
    if (this.sampled) return
    if (this.scene !== index) {
      this.scene = index
      this.elapsed = 0
      this.frames = 0
    }
    this.elapsed += duration
    this.frames += frames
    if (this.elapsed >= 10_000) {
      this.sampled = true
      analytics.report('scene', this.elapsed, Math.round(1000 * this.frames / this.elapsed))
    }
  }
}
