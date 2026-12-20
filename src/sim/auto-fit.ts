import { type DeviceLimits, deviceProfiles, unrestricted } from './device-budget'

// A 16K-capable texture does not establish that the adapter can draw a
// moving waterfall at that size. Start below 1080p and earn larger targets
// from the actual view. A manual profile always takes precedence.
const { Battery, Laptop, Balanced } = deviceProfiles
export const fitSteps: readonly DeviceLimits[] = [
  { ...Battery, edge: 640, fps: 0 },
  { ...Battery, fps: 0 },
  { ...Laptop, fps: 0 },
  { ...Balanced, edge: 1600, fps: 0, trace: false, ao: false },
  { ...Balanced, fps: 0, hdr: true },
  { ...unrestricted, edge: 2560, target: 60 },
  { ...unrestricted, edge: 3840, target: 60 },
]

const hintKey = 'cascade.fit.v1'
const hintLife = 7 * 86400_000
const startStep = 3

export function readFitHint(now = Date.now()): number | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(hintKey) ?? 'null')
    if (
      Number.isInteger(value?.step) &&
      value.step >= 0 &&
      value.step < fitSteps.length &&
      Number.isFinite(value.at) &&
      now >= value.at &&
      now - value.at < hintLife
    )
      return value.step
  } catch {
    /* Storage is optional. */
  }
}

/** Only save a coarse starting point. No adapter identity or timing trace. */
export function saveFitHint(step: number, now = Date.now()) {
  try {
    localStorage.setItem(hintKey, JSON.stringify({ step, at: now }))
    return true
  } catch {
    return false
  }
}

export type FitPhase = 'Warming up' | 'Measuring' | 'Following'
export type FitUpdate = 'resize' | 'remember' | undefined

/**
 * One instance per active automatic session. Observe only regular single
 * scene submissions. Device completions can be polled in batches, so the
 * optional GPU time is a guard against overpromotion, never a frame clock.
 */
export class AutoFit {
  private step: number
  private readonly ceiling: number
  private last = -1
  private warmUntil = 0
  private intervals: number[] = []
  private elapsed = 0
  private windows = 0
  private upgrades = 0
  private slow = 0
  private recoveryAfter = 0
  private recoveryDelay = 30_000
  private recorded = -1
  private settled = false
  fps = 0
  phase: FitPhase = 'Warming up'
  constructor(
    readonly software: boolean,
    hint?: number,
  ) {
    this.ceiling = software ? 1 : fitSteps.length - 1
    // Even previously fast machines can now be on battery or a different GPU.
    this.step = Math.min(
      this.ceiling,
      hint !== undefined && Number.isInteger(hint) && hint >= 0 ? Math.min(hint, startStep + 1) : startStep,
    )
  }
  get level() {
    return this.step
  }
  get limits() {
    return fitSteps[this.step]!
  }
  get useGovernor() {
    return this.settled
  }
  suspend() {
    if (this.last < 0) return
    this.last = -1
    this.upgrades = this.slow = this.windows = 0
    this.resetWindow()
  }
  private resetWindow() {
    this.intervals.length = 0
    this.elapsed = 0
  }
  private move(next: number, now: number): FitUpdate {
    if (next === this.step) return
    if (next < this.step) {
      this.recoveryAfter = now + this.recoveryDelay
      // Avoid a small repeating hitch if one tier proves just too costly.
      this.recoveryDelay = Math.min(300_000, this.recoveryDelay * 2)
    }
    this.step = next
    this.settled = false
    this.phase = 'Warming up'
    this.suspend()
    return 'resize'
  }
  sample(now: number, gpuMs = 0, scale = 1): FitUpdate {
    if (!Number.isFinite(now)) return
    const delta = now - this.last
    if (delta < 0) this.suspend()
    if (this.last < 0) {
      this.last = now
      this.warmUntil = now + 600
      if (!this.settled) this.phase = 'Warming up'
      return
    }
    if (delta < 0.5) return
    this.last = now
    if (now <= this.warmUntil) return
    if (!this.settled) this.phase = 'Measuring'
    // Exclude a solitary shader compile, a debugger stop or a delayed rAF.
    // A stream of very long frames still triggers an immediate rescue.
    this.intervals.push(Math.min(delta, 250))
    this.elapsed += Math.min(delta, 250)
    if (this.elapsed < 650 || this.intervals.length < 5) return
    this.intervals.sort((a, b) => a - b)
    const count = this.intervals.length
    const median = this.intervals[count >> 1]!
    const tail = this.intervals[Math.floor(0.85 * (count - 1))]!
    const typical = (this.elapsed - this.intervals[count - 1]!) / (count - 1)
    const fps = 1000 / Math.max(median * 0.94, typical)
    this.fps = Math.round(fps)
    this.resetWindow()
    this.windows++
    const target = this.limits.target || 60
    const under = fps < target * 0.8 || (scale <= 0.65 && fps < 0.94 * target)
    this.slow = under ? this.slow + 1 : 0
    if (this.step > 0 && (this.slow >= 2 || fps < target * 0.42)) {
      const drop = fps < target * 0.42 ? 2 : 1
      return this.move(Math.max(0, this.step - drop), now)
    }

    // Probe upwards more slowly. A 30 Hz display or capped browser should
    // never be asked to prove 60 Hz simply to retain a stable image.
    const nextTarget = fitSteps[this.step + 1]?.target || target
    const headroom =
      fps >= nextTarget * 0.945 &&
      tail <= 1400 / nextTarget &&
      scale >= 0.99 &&
      (!(gpuMs > 0) || gpuMs < 655 / nextTarget)
    this.upgrades = headroom ? this.upgrades + 1 : 0
    if (this.step < this.ceiling && now >= this.recoveryAfter && this.upgrades >= (this.settled ? 10 : 3)) {
      return this.move(this.step + 1, now)
    }
    if ((this.windows >= 4 && !this.slow) || this.windows >= 6) {
      this.phase = 'Following'
      this.settled = true
      if (this.recorded !== this.step) {
        this.recorded = this.step
        return 'remember'
      }
    }
  }
}
