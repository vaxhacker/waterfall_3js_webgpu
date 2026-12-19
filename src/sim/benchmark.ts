export const courses = {
  '1080p Ultra': { width: 1920, height: 1080, warmup: 2500, duration: 8000 },
  '4K Ultra': { width: 3840, height: 2160, warmup: 2500, duration: 8000 },
  'Quick check': { width: 320, height: 180, warmup: 240, duration: 980 },
} as const
export type Course = keyof typeof courses
export const benchmarkScenes = ['The Emerald Window', 'Copper Mine', 'Symbiotic Sea'] as const
export const mean = (a: readonly number[]) => (a.length ? a.reduce((sum, n) => sum + n, 0) / a.length : 0)
export function frameStats(data: readonly number[]) {
  const frames = data.filter((t) => Number.isFinite(t) && t > 0)
  if (!frames.length) return { fps: 0, low: 0, ms: 0, count: 0 }
  const ms = mean(frames)
  const slow = frames.sort((a, b) => b - a).slice(0, Math.ceil(frames.length * 0.01))
  return { fps: 1000 / ms, low: 1000 / mean(slow), ms, count: frames.length }
}
export function simScore(samples: readonly (readonly number[])[]) {
  if (samples.length !== benchmarkScenes.length || samples.some((a) => !a.length)) return null
  const value = mean(
    samples.map((frames) => {
      const { fps, low } = frameStats(frames)
      return 0.8 * fps + 0.2 * low
    }),
  )
  return Math.round((1000 * value) / 60)
}
export class FrameLog {
  enabled = false
  gpuAvailable = false
  frames: number[] = []
  gpu: number[] = []
  previous = 0
  drawNumber = 0
  onFrame: ((now: number, delta: number) => void) | undefined
  onGpu: ((ms: number) => void) | undefined
  push(now: number) {
    const delta = this.previous ? now - this.previous : 0
    this.previous = now
    if (delta > 0) {
      if (this.frames.length >= 170) this.frames.shift()
      this.frames.push(delta)
    }
    this.onFrame?.(now, delta)
  }
  measure = (time: number) => {
    if (this.gpu.length >= 48) this.gpu.shift()
    this.gpu.push(time)
    this.onGpu?.(time)
  }
  reset() {
    this.frames = []
    this.gpu = []
    this.previous = 0
    this.drawNumber = 0
  }
}
