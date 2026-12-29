import { busAudible } from '@waterfallsim/studio/scene/mixer'
import { isPictureLane, isTrigger } from '@waterfallsim/studio/scene/scene-detectors'
import type { EdgeReader } from '@waterfallsim/studio/scene/scene-sensors'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { SoundScene } from '@waterfallsim/studio/scene/soundscape'
import { strikeHigh, strikeLow, type strikes } from '@waterfallsim/studio/scene/strike-design'
import type { InstrumentVoice, VoiceId } from '@waterfallsim/studio/scene/voice'

// A held level is never a timer. A long Input release can keep the bed
// above the normal reset point between beats, so require a substantial
// dip AND a fresh rise for overlapping peaks. Reject small fluctuations.
function risingEdge() {
  let armed = false
  let peak = 0
  let trough = 0
  // The two-point floor takes over below 8%. Above it, the dip is measured against
  // the old peak and the rise against the new signal. From 80 down to 60 the next
  // hit needs 60 / .75 = 80. A dip to 61 never rearms.
  const swing = (value: number) => Math.max(strikeHigh - strikeLow, value * 0.25)
  return (signal: number, sidechain: boolean, reset: boolean) => {
    if (reset) {
      peak = signal
      armed = false
    }
    if (signal <= strikeLow) {
      trough = 0
      armed = true
      return false
    }
    if (!armed) {
      if (!sidechain) return false
      peak = Math.max(peak, signal)
      if (peak - signal < swing(peak)) return false
      armed = true
      trough = signal
    }
    trough = Math.min(trough, signal)
    if (signal < strikeHigh || signal - trough < swing(signal)) return false
    peak = signal
    armed = false
    return true
  }
}

type Frame = SoundScene & Partial<Pick<Settings, 'routeRanges'>>

export type StrikeKey = Extract<keyof typeof strikes.controls, `${string}Strike`>

/** Reads one strike setting. It answers with the strength of a fresh hit. */
export function strikeReader(key: StrikeKey, edge?: EdgeReader) {
  const rise = risingEdge()
  let mask = 0
  let lane = 0
  let sensor: ReturnType<EdgeReader>
  let count = 0

  return (s: Frame, restart: boolean): number | undefined => {
    let signal = s[key]
    if (!Number.isFinite(signal)) return
    const routes = s.routes?.[key] ?? 0
    const input = routes & 16 ? s.chainLanes?.[key] ?? 0 : 0
    if (isPictureLane(input)) {
      lane = input
      return
    }
    // A direct Sens0R trigger has a real event counter. Its unit peak
    // can precede the sampled envelope by a frame, or share a long tail.
    // For sums, inversions and custom ranges use the normal routed signal.
    const amount = s.routeAmounts?.[key]?.[16] ?? 1
    const trigger = routes === 16 && input && isTrigger(input) && amount > 0 && !s.routeRanges?.[key]?.[16]
      ? edge?.(input) : undefined
    const reset = restart || routes !== mask || input !== lane || trigger !== sensor
    mask = routes
    lane = input
    sensor = trigger
    if (trigger) {
      const fresh = !reset && trigger.count !== count && trigger.age <= 0.16
      count = trigger.count
      signal = (s.sceneDepth ?? 100) * amount
      if (!fresh || signal < strikeHigh) return
    } else if (!rise(signal, !!(routes & 16), reset)) return
    return signal
  }
}

/** One listener per playable voice per deck. All windows, the shared
 * strip and manual play use the same voice. No additional audio path. */
export function strikeListener(id: VoiceId, edge?: EdgeReader) {
  if (id !== 'Didgeridoo' && id !== 'Steel' && id !== 'Sankyoku' && id !== 'PanFord') return
  const strike = strikeReader(`audio${id}Strike`, edge)
  let next = 0

  return (s: Frame, voice: InstrumentVoice | undefined, now: number, restart: boolean) => {
    const signal = strike(s, restart)
    if (signal === undefined) return

    // Consume even a suppressed crossing. Unmuting or raising Level in
    // the middle of a pulse must not produce a delayed note.
    if (!voice?.play || now < next || !s.audioLevel || !s[`audio${id}`] || !busAudible(s, id)) return
    if (id === 'Sankyoku' && !s.audioSankyokuKotoMix) return
    const note = id === 'Steel' ? s.audioSteelNote : id === 'Sankyoku' ? s.audioSankyokuString - 1 : 0
    next = now + 0.08
    voice.play(Math.round(note), 0.72 + 0.24 * Math.min(1, signal / 100))
  }
}
