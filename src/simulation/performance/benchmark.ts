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

// atMs is the end of a draw, or the time the pacer declined a callback.
// Optional values stay absent when no such measurement was made.
export interface FrameSample {
  atMs: number
  kind: 'submit' | 'queue' | 'paced'
  pending: number
  limit: number
  callbackMs?: number
  frameMs?: number
  cpuMs?: number
  gpuMs?: number
  completionMs?: number
  scene?: number
  phase?: 'prepare' | 'blend' | 'single'
  width?: number
  height?: number
  quality?: string
}

function distribution(values: number[]) {
  values.sort((a, b) => a - b)
  const p95 = values[Math.ceil(0.95 * values.length) - 1]
  const max = values.at(-1)
  if (p95 === undefined || max === undefined) return null
  return {
    count: values.length,
    mean: mean(values),
    p95,
    max,
  }
}

export function summarize(samples: readonly FrameSample[]) {
  const intervals: number[] = []
  const callbacks: number[] = []
  const cpu: number[] = []
  const gpu: number[] = []
  const completions: number[] = []
  let queueSkips = 0,
    pacedSkips = 0,
    gaps100ms = 0
  for (const sample of samples) {
    if (sample.kind === 'queue') queueSkips++
    if (sample.kind === 'paced') pacedSkips++
    if (sample.frameMs !== undefined) {
      intervals.push(sample.frameMs)
      if (sample.frameMs >= 100) gaps100ms++
    }
    if (sample.callbackMs !== undefined) callbacks.push(sample.callbackMs)
    if (sample.cpuMs !== undefined) cpu.push(sample.cpuMs)
    if (sample.gpuMs !== undefined) gpu.push(sample.gpuMs)
    if (sample.completionMs !== undefined) completions.push(sample.completionMs)
  }
  const frameMs = distribution(intervals)
  // Reuse the sorted intervals for the same slowest-one-percent definition as v1.
  const slow = mean(intervals.slice(-Math.ceil(0.01 * intervals.length)))
  return {
    callbacks: samples.length,
    submissions: samples.length - queueSkips - pacedSkips,
    queueSkips,
    pacedSkips,
    gaps100ms,
    lowFps: slow ? 1000 / slow : null,
    frameMs,
    callbackMs: distribution(callbacks),
    cpuMs: distribution(cpu),
    gpuMs: distribution(gpu),
    completionMs: distribution(completions),
  }
}

export const traceCapacity = 4096
export const plotWindowMs = 8000

export class FrameLog {
  enabled = false
  gpuAvailable = false
  drawNumber = 0
  onFrame: ((now: number, delta: number) => void) | undefined
  private previousRaf: number | undefined
  private previousCallback: number | undefined
  private submitted: number | undefined
  private samples: FrameSample[] = []
  private cursor = 0

  private record(sample: FrameSample, start: number) {
    if (this.previousCallback !== undefined) sample.callbackMs = start - this.previousCallback
    this.previousCallback = start
    this.samples[this.cursor] = sample
    this.cursor = (this.cursor + 1) % traceCapacity
  }
  skip(start: number, pending: number, limit: number) {
    this.record({ atMs: start, kind: pending >= limit ? 'queue' : 'paced', pending, limit }, start)
  }
  push(now: number, start: number, sample: FrameSample) {
    // Keep v1 courses on submitted animation timestamps. Live diagnostics
    // also capture variations in CPU time between each callback and submit.
    const delta = this.previousRaf === undefined ? 0 : now - this.previousRaf
    this.previousRaf = now
    sample.cpuMs = sample.atMs - start
    if (this.submitted !== undefined) sample.frameMs = sample.atMs - this.submitted
    this.submitted = sample.atMs
    this.record(sample, start)
    this.onFrame?.(now, delta)
  }
  snapshot(now: number, paused: boolean) {
    const latest = this.samples[(this.cursor + traceCapacity - 1) % traceCapacity]
    const end = paused && latest ? latest.atMs : now
    const samples = this.recent(end - plotWindowMs)
    // A one-second count falls to zero during a stall even if no new frame
    // has arrived to close the current interval.
    let fps = 0
    for (const sample of samples) if (sample.atMs > end - 1000 && sample.kind === 'submit') fps++
    const age = paused || this.submitted === undefined ? 0 : now - this.submitted
    return { end, samples, fps, age, ...summarize(samples) }
  }
  recent(sinceMs = 0) {
    const result: FrameSample[] = []
    for (let i = 1; i <= this.samples.length; i++) {
      const sample = this.samples[(this.cursor - i + traceCapacity) % traceCapacity]
      if (!sample || sample.atMs < sinceMs) break
      result.push(sample)
    }
    return result.reverse()
  }
  // Preserve previous data but don't turn a user pause into a render stall.
  suspend() {
    this.previousCallback = this.previousRaf = this.submitted = undefined
  }
  clearSamples() {
    this.samples = []
    this.cursor = 0
    // Try a fresh timestamp on the first measured draw, even in Quick check.
    this.drawNumber = 0
  }
  reset() {
    this.clearSamples()
    this.suspend()
  }
}
