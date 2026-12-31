import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'

/** The loudest send from one return to another or to itself, in dB. At 0 dB a
 * return whose effects add no level cannot make its own feedback grow. */
export const returnSendTop = 0
/** The effects on a return can add level of their own, so a loop can still build
 * up. Whatever it does, no more than this peak goes back in: −6 dBFS. */
export const loopCeiling = 0.5
/** Below −12 dBFS the limiter leaves a send exactly as it is. */
export const loopKnee = 0.25
// The curve covers peaks up to four times full scale. A shaper holds its last
// value beyond that, so a louder peak meets the same ceiling.
const range = 4
// One entry every 1/512. The knee falls on an entry and straight parts stay exact.
const points = 4097

/** Straight up to the knee, then a rounded corner with the same slope at the start. */
export function loopLimit(x: number) {
  const level = Math.abs(x)
  if (level <= loopKnee) return x
  const rest = loopCeiling - loopKnee
  return Math.sign(x) * (loopKnee + rest * Math.tanh((level - loopKnee) / rest))
}
const curve = () => Float32Array.from({ length: points }, (_, i) => loopLimit(((2 * i) / (points - 1) - 1) * range))

/** Only sends that lead back to their source pass through here. A series of
 * effects without feedback needs neither this delay nor any gain correction.
 *
 * Web Audio plays a loop only when it holds a delay of at least one render block.
 * That is 128 samples, or 2.7 ms at 48 kHz. Asking for no delay gives exactly
 * that block inside a loop, and nothing extra from one return to the next.
 *
 * All feedback into one return shares a limiter. What comes back stays below the
 * ceiling, however many returns feed this one and whatever their effects add. */
export function returnLoop(nodes: ReturnType<typeof audioNodes>, target: AudioNode) {
  const { ctx, gain, filter } = nodes
  const input = gain(1 / range)
  input.channelCount = 2
  input.channelCountMode = 'explicit'
  // A constant offset would add up unheard until it filled the limiter.
  const low = filter('highpass', 20)
  low.Q.value = -3.01
  const limit = ctx.createWaveShaper()
  limit.curve = curve()
  const delay = ctx.createDelay(1)
  delay.delayTime.value = 0
  input.connect(low).connect(limit).connect(delay).connect(target)
  return {
    input,
    /** Add the linear gains, since copies of the same sound can line up.
     * Leave 10% per pass for decay at unity faders. A louder effect still
     * meets the ceiling. The shaper multiplies its input by `range`. */
    balance(sum: number) {
      const scale = Math.min(1, 0.9 / sum) / range
      if (!ctx.currentTime) nodes.initialize(input.gain, scale)
      // Take the same 9 ms as a fader move to avoid a step on a live edit.
      else nodes.set(input.gain, scale, 0.009)
    },
    close() {
      input.disconnect()
      low.disconnect()
      limit.disconnect()
      delay.disconnect()
    },
  }
}
