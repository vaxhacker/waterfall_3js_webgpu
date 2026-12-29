import type { triode } from '@waterfallsim/studio/audio/triode'
import type { oxide } from '@waterfallsim/studio/audio/oxide'
import type { tapeKernel, TapeFrame } from '@waterfallsim/studio/scene/tape-kernel'
import type { SpaceFrame } from '@waterfallsim/studio/scene/space-design'

/**
 * One stereo Tape machine inside the delay loop. SPACEDUB owns the motor
 * and reads three heads at different ages from the same recorded signal.
 * Write at most 128 frames at a time. Even at 8 kHz and full wow the first
 * head is over 170 frames behind, so its reads always precede these writes.
 */
export function echoRecorder(rate: number, make: typeof tapeKernel, tube: typeof triode, coating: typeof oxide) {
  const deck = make(rate, false, 61, tube, coating, true)
  const settings: TapeFrame = {
    Speed: 15, TubePre: 0, TubePost: 0, RecordValve: 0, PlayValve: 0, ValveBias: 100, ValveSag: 60,
    Bias: 0, Bump: 0, Stock: 0, Saturation: 0, Wow: 0, Flutter: 0, Warble: 0, Wear: 0, Hiss: 0, Trim: 0, Mix: 100,
  }
  const left = new Float32Array(128), right = new Float32Array(128)
  const l = new Float32Array(128), r = new Float32Array(128), gains = new Float64Array(128)
  // Two half-band filters add seven frames. The fixed head contributes one.
  // Write each result over the original sample at the very same tape position.
  const delay = 8, prior = new Float64Array(delay), ramp = 1 / (.018 * rate)
  let head = 0, mix = 0, target = 0
  function tune(s: SpaceFrame, fresh: boolean) {
    target = +(s.audioEchoStock >= .5 || s.audioEchoRecordValve >= .5 || s.audioEchoPlayValve >= .5)
    if (fresh) mix = target
    if (!target) return
    settings.Speed = s.audioEchoSpeed
    settings.TubePre = s.audioEchoTubePre
    settings.TubePost = s.audioEchoTubePost
    settings.RecordValve = s.audioEchoRecordValve
    settings.PlayValve = s.audioEchoPlayValve
    settings.ValveBias = s.audioEchoValveBias
    settings.ValveSag = s.audioEchoValveSag
    settings.Bias = s.audioEchoBias
    settings.Stock = s.audioEchoStock
    settings.Bump = s.audioEchoBump
    settings.Saturation = s.audioEchoSaturation
  }
  function clear() {
    deck.park()
    prior.fill(0)
    head = 0
    mix = target
  }
  function write(a: Float32Array, b: Float32Array, start: number, count: number) {
    if (count === 128) deck.process(settings, left, right, l, r)
    else deck.process(settings, left.subarray(0, count), right.subarray(0, count), l, r)
    let at = start - delay
    if (at < 0) at += a.length
    for (let i = 0; i < count; i++) {
      const gain = prior[head]!
      prior[head] = gains[i]!
      if (++head === delay) head = 0
      if (mix !== target) mix += Math.max(-ramp, Math.min(ramp, target - mix))
      if (gain) {
        a[at] = a[at]! + mix * (l[i]! / gain - a[at]!)
        b[at] = b[at]! + mix * (r[i]! / gain - b[at]!)
      }
      if (++at === a.length) at = 0
    }
    if (!mix) clear()
  }
  return {
    left, right, gains, tune, write, clear,
    get active() { return !!(mix || target) },
    get valves() { return target ? deck.meter.valves : undefined },
    get faults() { return deck.faults },
  }
}
