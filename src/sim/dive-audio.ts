import { afterFade, audioNodes } from '@waterfallsim/sdk/audio/nodes'
import type { DiveTrack } from '@waterfallsim/studio/scene/dive'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export type DiveAudio = { mix: number, cutoff: number }

/** Follow the *rendered* ear, including local swells, floor clearance and
 * the entry move. No audio context is created or resumed by diving. */
export function diveAudio(s: Settings, ear: Pick<DiveTrack, 'active' | 'immersion' | 'depth'>): DiveAudio | undefined {
  if (!s.diveEnabled || !ear.active || !ear.immersion || !s.diveMuffle) return
  const depth = Math.min(1, Math.max(0, ear.depth / .75))
  return {
    mix: ear.immersion * s.diveMuffle * .01 * (.68 + .32 * depth),
    cutoff: s.diveCutoff,
  }
}

// One pair of ears for a blended shot. A dry cue contributes no cutoff.
export function blendDive(a: DiveAudio | undefined, b: DiveAudio | undefined, progress: number) {
  if (!a && !b) return
  const x = (a?.mix ?? 0) * (1 - progress)
  const y = (b?.mix ?? 0) * progress
  if (x + y <= 0) return
  // A geometric mean weights octaves by wet gain. Halfway between equally wet 200
  // and 800 Hz cues the cutoff is √(200 × 800) = 400 Hz. With B only ¼ wet, its
  // share is ⅕ and the cutoff is 200 × 4^(1/5) ≈ 264 Hz.
  const cutoff = a && b ? a.cutoff * (b.cutoff / a.cutoff) ** (y / (x + y)) : (a ?? b)?.cutoff
  if (cutoff) return { mix: x + y, cutoff }
}

/** Mix the difference from the direct path. The original wire stays put
 * through rapid crossings. Both sends start and end at zero, and disappear
 * entirely when dry. Capture and Master meters hear the same result. */
export function createDiveFilter(source: AudioNode, output: AudioNode) {
  const ctx = source.context
  function open(cutoff: number) {
    const { gain, filter, set } = audioNodes(ctx)
    const low = filter('lowpass', cutoff)
    // At cutoff the low-pass lags by 90° and has gain 10^(−6.1/20). At half mix
    // the dry and filtered parts therefore add at right angles. A 1.2 kHz sine at
    // that cutoff gave √(.5² + (.42 × .495)²) ≈ .542 of its input amplitude.
    low.Q.value = -6.1 // Near critical damping, no resonant peak.
    const subtract = gain(0)
    const water = gain(0)
    source.connect(low).connect(water).connect(output)
    source.connect(subtract).connect(output)
    return { set, low, subtract, water }
  }
  let sends: ReturnType<typeof open> | undefined
  let cancel: (() => void) | undefined
  function close() {
    cancel?.()
    cancel = undefined
    if (!sends) return
    source.disconnect(sends.low)
    source.disconnect(sends.subtract)
    sends.low.disconnect()
    sends.subtract.disconnect()
    sends.water.disconnect()
    sends = undefined
  }
  function update(listener?: DiveAudio) {
    if (listener?.mix) {
      cancel?.()
      cancel = undefined
      sends ??= open(listener.cutoff)
      sends.set(sends.low.frequency, listener.cutoff, .036)
    } else {
      if (!sends || cancel) return
      cancel = afterFade(ctx, 0.34, close)
    }
    const mix = listener?.mix ?? 0
    // Including the permanent dry wire gives (1 − mix) × source + .84 × mix × low.
    // Matching time constants keep the subtraction in step with the filtered
    // return while mix changes.
    sends.set(sends.subtract.gain, -mix, .022)
    sends.set(sends.water.gain, .84 * mix, .022)
  }
  // Allow three periods at the lowest cutoff (90 Hz) for a previous
  // signal to leave the low-pass before removing output attenuation.
  return { update, close, get tail() { return sends ? .035 : 0 } }
}
