import { type DeviceLimits, deviceProfiles, unrestricted } from '@waterfallsim/studio/scene/device-budget'

// Preserve the authored opening on hardware. At lower sustained frame rates
// spend the pixel budget on contact, spray and ripples before dropping to Low.
// Fit observes uncapped frames so a recovered GPU can earn a higher tier.
const { Battery, Laptop, Balanced } = deviceProfiles
const detail30 = deviceProfiles['Detail 30']
export const fitSteps: readonly DeviceLimits[] = [
  { ...deviceProfiles['Ultra light'], fps: 0 },
  { ...Battery, fps: 0 },
  { ...Laptop, fps: 0 },
  { ...detail30, fps: 0 },
  { ...detail30, renderScale: 85, target: 60, fps: 0 },
  { ...Balanced, fps: 0, hdr: true },
  { ...unrestricted, edge: 2560, target: 60 },
  { ...unrestricted, edge: 3840, target: 60 },
]

// v1 numbered different rungs. Ignore only that measurement, never a
// manually saved profile. Start at a native 1080p ceiling on a new adapter.
const hintKey = 'cascade.fit.v2'
const hintLife = 7 * 86400_000
export const startStep = 5

/** Use the coarse adapter label already provided by WebGPU, if present.
 * Never query another API for identifying information. These are opening
 * budgets only. Real frame times can always move in either direction. */
export function openingStep(label: string): number {
  if (/\b(?:mobile|laptop|notebook|integrated)\b/i.test(label)) return startStep
  if (/\b(?:RTX\s*(?:[45]0[89]0|3090)|RX\s*(?:7900|9070))\b/i.test(label)) return 7
  if (/\b(?:nvidia|geforce|radeon rx|arc a[57]\d\d)\b/i.test(label)) return 6
  return startStep
}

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
  private idleFrames = 0
  private excused = false
  private windows = 0
  private upgrades = 0
  private slow = 0
  private longFrames = 0
  private fastestLongFrame = Infinity
  private recoveryAfter = 0
  private recoveryDelay = 30_000
  private lastPromotion = Number.NEGATIVE_INFINITY
  private recorded = -1
  private settled = false
  fps = 0
  phase: FitPhase = 'Warming up'
  constructor(
    readonly software: boolean,
    hint?: number,
    handheld = false,
    label = '',
    compact = false,
  ) {
    // A remembered fast frame is not a memory measurement. On iOS start
    // at Battery and earn Laptop after measuring real frame completions.
    this.ceiling = software ? 1 : compact ? 2 : handheld ? startStep : fitSteps.length - 1
    const opening = compact ? 1 : handheld ? startStep : openingStep(label)
    // A fast measured result should survive reloads. On a discrete adapter
    // retry at least one rung higher if an earlier slow scene saved a low
    // estimate. Scene caps and explicitly saved profiles are handled upstream.
    const valid = hint !== undefined && Number.isInteger(hint) && hint >= 0 && hint < fitSteps.length
    const remembered = valid ? (compact ? Math.min(opening, hint) : hint) : opening
    const desktop = opening > startStep
    this.step = Math.min(this.ceiling, desktop ? Math.max(opening - 1, remembered) : remembered)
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
    this.upgrades = this.slow = this.windows = this.longFrames = 0
    this.resetWindow()
  }
  private resetWindow() {
    this.intervals.length = 0
    this.elapsed = this.idleFrames = 0
    this.excused = false
  }
  private move(next: number, now: number): FitUpdate {
    if (next === this.step) return
    if (next < this.step) {
      // Several consecutive drops are one rescue. Penalize only a failed
      // upgrade, otherwise an initial heavy scene can trap a recovered GPU
      // at the bottom for minutes after switching away from that scene.
      if (now - this.lastPromotion < 12_000) {
        this.recoveryDelay = Math.min(300_000, this.recoveryDelay * 2)
        this.lastPromotion = Number.NEGATIVE_INFINITY
      } else if (now > this.recoveryAfter + 60_000) {
        this.recoveryDelay = 30_000
      }
      this.recoveryAfter = now + this.recoveryDelay
    } else {
      this.lastPromotion = now
    }
    this.step = next
    this.settled = false
    this.phase = 'Warming up'
    this.suspend()
    return 'resize'
  }
  /** Excused frames ran beside other work. Fast ones count, slow ones say nothing about the device. */
  sample(now: number, gpuMs = 0, scale = 1, idle = false, excused = false): FitUpdate {
    if (!Number.isFinite(now)) return
    this.excused ||= excused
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
    // A compile or a single slow frame is not evidence of a weak device.
    // Three consecutive missed 15 Hz frames during a real scene can take
    // seconds, though. Include the warmup in this streak only. Never carry
    // a partial streak across a resize, pause, scene cut or hidden tab.
    this.longFrames = delta > 1000 / 15 && !excused ? this.longFrames + 1 : 0
    this.fastestLongFrame = this.longFrames > 1 ? Math.min(this.fastestLongFrame, delta) : delta
    if (now <= this.warmUntil) return
    if (!idle && this.longFrames >= 3 && this.step > 0) {
      // At single-digit frame rates, 1080p reconstruction can be as
      // costly as the current view. Move to a cheaper mesh and output
      // together. Give each new profile a clean measurement.
      const next = this.fastestLongFrame > 220 ? 0 : this.fastestLongFrame > 123 ? 1 : 2
      return this.move(Math.min(next, this.step - 1), now)
    }
    if (!this.settled) this.phase = 'Measuring'
    // Exclude a solitary shader compile, a debugger stop or a delayed rAF.
    // A stream of very long frames still triggers an immediate rescue.
    this.intervals.push(Math.min(delta, 250))
    this.elapsed += Math.min(delta, 250)
    if (idle) this.idleFrames++
    if (this.elapsed < 650 || this.intervals.length < 5) return
    this.intervals.sort((a, b) => a - b)
    const count = this.intervals.length
    const median = this.intervals[count >> 1]!
    const tail = this.intervals[Math.floor(0.85 * (count - 1))]!
    const typical = (this.elapsed - this.intervals[count - 1]!) / (count - 1)
    const fps = 1000 / Math.max(median * 0.94, typical)
    this.fps = Math.round(fps)
    // A lighter picture cannot help an idle GPU.
    const busy = this.idleFrames * 2 <= count && !this.excused
    this.resetWindow()
    this.windows++
    const target = this.limits.target || 60
    const under = busy && (fps + 0.05 < target * 0.8 || (scale <= 0.65 && fps < 0.94 * target))
    this.slow = under ? this.slow + 1 : 0
    if (this.step > 0 && (this.slow >= 2 || (busy && fps < target * 0.42))) {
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
    // Require fresh measurements after cooling down. A long hidden tab or
    // one cheap shot during the wait cannot immediately buy an upgrade.
    this.upgrades = headroom && now >= this.recoveryAfter ? this.upgrades + 1 : 0
    if (this.step < this.ceiling && this.upgrades >= (this.settled ? 10 : 3)) {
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
