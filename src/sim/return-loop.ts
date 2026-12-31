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

/** One connection on the way round a loop, with the gain from the input of one
 * channel to that of the next. `pan` runs from −1 to 1, and is 0 for a tap ahead
 * of the pan. The `delayed` ones pass through a limiter of their own, below. */
export type LoopWire = Readonly<{ from: string; to: string; gain: number; pan: number; delayed: boolean }>
/** A pan can fold one ear into the other once, which doubles a level without
 * doubling it again on the next pass. Over 64 passes that adds 1% to the mean. */
const passes = 64

/** How many times louder each pass makes a sound that goes round. The wires must
 * hold a delay in every circle. Several paths can bring the same sound back at
 * once, and two pans on the way can fold the ears together. So start with full
 * level behind every delay, add up all that arrives, and take the mean of many
 * passes. That is never less than the loop can really do. */
export function loopGrowth(wires: readonly LoopWire[]) {
  // Within one pass a channel sends on only once it has heard all that feeds it.
  const order: string[] = []
  const seen = new Set<string>()
  function follow(id: string) {
    if (seen.has(id)) return
    seen.add(id)
    for (const wire of wires) if (wire.to === id && !wire.delayed) follow(wire.from)
    order.push(id)
  }
  for (const { from } of wires) follow(from)
  // The stereo panner's own law: the ear it moves away from fades by a cosine
  // and joins the other one by a sine.
  const path = order.flatMap(id => wires.filter(wire => wire.from === id)).map(wire => {
    const turn = (Math.abs(wire.pan) * Math.PI) / 2
    return { ...wire, keep: Math.cos(turn), move: Math.sin(turn) }
  })
  type Ears = [left: number, right: number]
  let back = new Map<string, Ears>()
  for (const { to, delayed } of wires) if (delayed) back.set(to, [1, 1])
  let sum = 0
  for (let pass = 0; pass < passes; pass++) {
    const heard = back
    back = new Map()
    for (const { from, to, gain, pan, delayed, keep, move } of path) {
      const [l, r] = heard.get(from) ?? [0, 0]
      const next = delayed ? back : heard
      const [left, right] = next.get(to) ?? [0, 0]
      next.set(to, pan > 0
        ? [left + gain * keep * l, right + gain * (r + move * l)]
        : [left + gain * (l + move * r), right + gain * keep * r])
    }
    const peak = Math.max(0, ...[...back.values()].flat())
    if (!peak) return 0
    // Start the next pass from full level again, or 64 of them could leave the range.
    for (const ears of back.values()) {
      ears[0] /= peak
      ears[1] /= peak
    }
    sum += Math.log(peak)
  }
  return Math.exp(sum / passes)
}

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
    /** Take the growth of the whole loop, and leave 10% per pass for decay. A
     * louder effect still meets the ceiling. The shaper multiplies its input by
     * `range`. Zero means that the loop is open somewhere and needs no change. */
    balance(growth: number) {
      const scale = Math.min(1, 0.9 / growth) / range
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
