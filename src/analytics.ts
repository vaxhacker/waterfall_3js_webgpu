// The official site's staging script owns persistence and network access.
type EventName = 'ready' | 'no_webgpu' | 'startup_failed' | 'fatal' | 'device_lost' |
  'gpu_restart' | 'gpu_restored' | 'gpu_memory' | 'gpu_stall' | 'js_error' |
  'rejection' | 'play' | 'picture' | 'sound' | 'minute' | 'scene'

declare global {
  interface Window {
    waterfallAnalytics?: {
      enabled: boolean
      enabledAtLoad: boolean
      saved: boolean
      set(value: boolean): void
      report(event: EventName, ms?: number, fps?: number, scene?: number): void
    }
  }
}

export function report(event: EventName, ms?: number) {
  globalThis.window?.waterfallAnalytics?.report(event, ms)
}

/** Use only eligible foreground playback intervals. No frame or input logs. */
export class PlaybackSample {
  private active = 0
  private frames = 0
  private scene = -1
  private elapsed = 0
  private sampled = false

  add(index: number, duration: number, frames: number) {
    const analytics = globalThis.window?.waterfallAnalytics
    if (!analytics?.enabled || this.active >= 60_000 || duration > 1500 || duration <= 0) return
    this.active += duration
    if (this.scene !== index) {
      this.scene = index
      this.elapsed = 0
      this.frames = 0
    }
    this.elapsed += duration
    this.frames += frames
    if (!this.sampled && this.elapsed >= 10_000) {
      this.sampled = true
      analytics.report('scene', this.elapsed, Math.round(1000 * this.frames / this.elapsed), index)
    }
    if (this.active >= 60_000) analytics.report('minute', this.active)
  }
}
