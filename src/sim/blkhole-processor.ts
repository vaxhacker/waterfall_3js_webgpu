import { createAttack } from '@waterfallsim/studio/scene/blkhole-attack'
import { blkhole, type HoleFrame } from '@waterfallsim/studio/scene/blkhole-design'
import { createTail, holeNetworks } from '@waterfallsim/studio/scene/blkhole-tail'
import { lowestA } from '@waterfallsim/studio/scene/concert-pitch'
import { unroll } from '@waterfallsim/studio/scene/held-sound'

// The insert applies concert tuning before sending Root. At A = 400 Hz the
// lowest C is 29.73 Hz, so even a 30 Hz ring reads before its first sample.
const lowestRootHz = lowestA * 2 ** ((blkhole.controls.audioHoleRoot[1] - 69) / 12)

/** Keep the worklet and direct DSP tests on the same implementation.
 * Factories are explicit parameters because the worklet loads from a blob. */
function processor(attackStage: typeof createAttack, tailStage: typeof createTail, networks: typeof holeNetworks,
  inOrder: typeof unroll, minimumHz: number) {
  return function kernel(rate: number, initial: HoleFrame, held?: readonly Float32Array[]) {
    const size = Math.ceil(rate * 16) + 1
    const preL = new Float32Array(size), preR = new Float32Array(size)
    const tuneL = new Float32Array(Math.ceil(rate / minimumHz) + 1), tuneR = new Float32Array(tuneL.length)
    const slew = 1 - Math.exp(-1 / (.022 * rate))
    const attack = 1 - Math.exp(-1 / (.002 * rate))
    let dc = 0, cutoff = 0
    const glide = 1 / (.038 * rate)
    const root = (n: number) => 440 * 2 ** ((n - 69) / 12)
    const samples = (s: HoleFrame) => Math.max(0, Math.min(size - 1, Math.round(rate * s.audioHolePre / 1000)))
    let settings = initial
    let pos = 0, delay = samples(initial), to = delay, blend = 1, requested = delay
    let resonator = 0, period = rate / root(initial.audioHoleRoot), desired = period
    let closed = initial.audioHoleHold >= .5, release = 0, speed = 0, duck = 0
    let width = 1, tone = 0, baseL = 0, baseR = 0, envelope = 0, angle = 0
    let balance = 1
    const meter = new Float32Array(4)
    const limit = (x: number) => {
      const excess = Math.abs(x) - .45
      return excess <= 0 ? x : Math.sign(x) * (.45 + excess / (1 + 2 * excess))
    }
    const bloom = attackStage(rate, initial)
    const tank = tailStage(rate, initial, limit, networks)
    if (held) tank.load(held)
    // Frames until the tank of a closed input is at rest. All its gains glide to their
    // final value with a time constant of 22 ms, and a move between two sizes takes 90.
    // Below zero the host has its copy.
    const settling = Math.ceil(.25 * rate)
    let rest = held ? -1 : settling
    // A tail that Undo brings back starts at the level of the last sample. The difference
    // then fades with a time constant of 4 ms.
    const seam = Math.exp(-1 / (.004 * rate))
    let joining = false, lastL = 0, lastR = 0, seamL = 0, seamR = 0

    function update(s: HoleFrame, recalled?: readonly Float32Array[]) {
      settings = s
      requested = samples(s)
      desired = rate / root(s.audioHoleRoot)
      const closing = !closed && s.audioHoleHold >= .5
      closed = s.audioHoleHold >= .5
      if (!closed) rest = settling
      cutoff = 1 - Math.exp(-2 * Math.PI * s.audioHoleCut / rate)
      bloom.update(s)
      tank.update(s)
      release = 1 - Math.exp(-1000 / (rate * Math.max(40, s.audioHoleRelease)))
      speed = closed ? 0 : 2 * Math.PI * .68 * (s.audioHoleSpin / 100) ** 2 / rate
      // A linear crossfade loses power between decorrelated signals.
      // Keep the dry wire & wet gain complementary for safe summation,
      // and compensate on the wet read *before* its soft ceiling. For
      // mix m, (1−m)² + (m·balance)² = 1. Bound the boost at 6 dB near
      // dry so low sends stay controllable, and never boost feedback.
      balance = Math.sqrt(2 / Math.max(.4, s.audioHoleMix / 100) - 1)
      // Reserve deep dips for the top of the dial. At the default Duck
      // a sustained 0.1 envelope costs ~0.5 dB. Full Duck still ducks
      // a loud (0.5) foreground by >24 dB with the specified recovery.
      duck = Math.expm1(3.5 * (s.audioHoleDuck / 100) ** 2)
      // The host has this tail already, so there is nothing to send.
      if (recalled) {
        tank.load(recalled)
        rest = -1
        joining = true
        return
      }
      // Pause can close the output before the next render quantum. The
      // settled copy below replaces this one if the tank keeps running.
      if (closing) return tank.save(inOrder)
    }
    update(initial)
    dc = cutoff
    let currentBalance = balance
    const earlyGain = .63, lateGain = .64
    let early = closed ? 0 : earlyGain, duckDepth = duck
    tone = initial.audioHoleSing / 100
    width = initial.audioHoleWidth / 100
    function read(line: Float32Array, offset: number) {
      let at = resonator - offset
      if (at < 0) at += line.length
      if (at >= line.length) at = 0
      const i = at | 0
      return line[i]! + (at - i) * (line[i + 1 === line.length ? 0 : i + 1]! - line[i]!)
    }
    function process(left: Float32Array | undefined, right: Float32Array | undefined,
      outL: Float32Array, outR: Float32Array) {
      // One rotation per render quantum. Complex multiplication advances
      // each intervening sample without a per-frame trigonometric call.
      const da = Math.cos(speed), db = Math.sin(speed)
      bloom.begin()
      tank.begin(outL.length)
      let cosine = Math.cos(angle), sine = Math.sin(angle)
      let peakL = 0, peakR = 0, reduction = 0
      for (let i = 0; i < outL.length; i++) {
        const x = left?.[i] ?? 0, y = right?.[i] ?? x
        const level = Math.max(Math.abs(x), Math.abs(y))
        envelope += (level - envelope) * (level > envelope ? attack : release)
        duckDepth += slew * (duck - duckDepth)
        // The detector follows the incoming sound, but attenuation is applied at the
        // output. The reverberation keeps evolving behind a loud foreground and becomes
        // audible again as the envelope falls.
        const attenuate = 1 / (1 + duckDepth * envelope)
        reduction = Math.max(reduction, 1 - attenuate)
        dc += slew * (cutoff - dc)
        baseL += dc * ((closed ? 0 : x) - baseL)
        baseR += dc * ((closed ? 0 : y) - baseR)
        preL[pos] = closed ? 0 : x - baseL
        preR[pos] = closed ? 0 : y - baseR
        if (blend >= 1 && requested !== delay) {
          to = requested
          blend = 0
        }
        const a = pos >= delay ? pos - delay : pos - delay + size
        let l = preL[a]!, r = preR[a]!
        if (blend < 1) {
          const b = pos >= to ? pos - to : pos - to + size
          l += blend * (preL[b]! - l)
          r += blend * (preR[b]! - r)
          blend += glide
          if (blend >= 1) delay = to
        }
        if (++pos === size) pos = 0
        period += slew * (desired - period)
        tone += slew * (settings.audioHoleSing / 100 - tone)
        // The delay in samples sets the period of each recirculating tone. Dividing the
        // second period by 1.5 raises its frequency by a perfect fifth. Interpolated
        // reads let tuning move between integer delays.
        const rootTap = read(tuneL, period), fifth = read(tuneR, period / 1.5)
        tuneL[resonator] = .97 * rootTap + .16 * l
        tuneR[resonator] = .97 * fifth + .16 * r
        if (++resonator === tuneL.length) resonator = 0
        const field = bloom.sample(l * (1 - .78 * tone) + tone * rootTap, r * (1 - .78 * tone) + tone * fifth)
        const tail = tank.sample(field[0]!, field[1]!, cosine, sine)
        width += slew * (settings.audioHoleWidth / 100 - width)
        early += slew * ((closed ? 0 : earlyGain) - early)
        // Convert the early stereo field to mid and side before adding it to the tank
        // outputs. Scaling only the side term makes width zero yield identical channels
        // when mid ± side is decoded below.
        const mid = tail[0]! * lateGain + early * (field[0]! + field[1]!) * .5
        const side = (tail[1]! * lateGain + early * (field[0]! - field[1]!) * .5) * width
        currentBalance += slew * (balance - currentBalance)
        const gain = currentBalance * attenuate
        let outputL = limit((mid + side) * gain)
        let outputR = limit((mid - side) * gain)
        if (joining) {
          joining = false
          seamL = lastL - outputL
          seamR = lastR - outputR
        }
        if (seamL || seamR) {
          outputL += seamL
          outputR += seamR
          seamL = Math.abs(seamL) < 1e-6 ? 0 : seamL * seam
          seamR = Math.abs(seamR) < 1e-6 ? 0 : seamR * seam
        }
        outL[i] = outputL
        outR[i] = outputR
        peakL = Math.max(peakL, Math.abs(outputL))
        peakR = Math.max(peakR, Math.abs(outputR))
        const c = cosine
        cosine = c * da - sine * db
        sine = c * db + sine * da
      }
      if (outL.length) {
        lastL = outL[outL.length - 1]!
        lastR = outR[outR.length - 1]!
      }
      angle = (angle + speed * outL.length) % (2 * Math.PI)
      if (closed && rest >= 0) rest = Math.max(0, rest - outL.length)
      meter[0] = Math.max(peakL, meter[0]! * .98)
      meter[1] = Math.max(peakR, meter[1]! * .98)
      meter[2] = reduction
      meter[3] = angle
    }
    /** The final recording after the gains and delay lengths have settled. */
    function frozen() {
      if (rest) return
      rest = -1
      return tank.save(inOrder)
    }
    return { process, update, meter, frozen }
  }
}

export const holeKernel = processor(createAttack, createTail, holeNetworks, unroll, lowestRootHz)

declare const sampleRate: number
declare class AudioWorkletProcessor { readonly port: MessagePort }
/** Settings along with the tail that the song has for them. */
export type HoleRecall = { settings: HoleFrame, held: readonly Float32Array[] }
type Options = { processorOptions: { settings: HoleFrame, held?: readonly Float32Array[] } }
declare function registerProcessor(name: string, processor: new (options: Options) => AudioWorkletProcessor): void
function register(kernel: typeof holeKernel, name: string) {
  class Horizon extends AudioWorkletProcessor {
    private readonly dsp: ReturnType<typeof kernel>
    private active = true
    // The early and settled copies must name the same closing, even when
    // the page thaws and freezes again before its message queue drains.
    private take = 0
    constructor({ processorOptions }: Options) {
      super()
      this.dsp = kernel(sampleRate, processorOptions.settings, processorOptions.held)
      this.port.onmessage = (e: MessageEvent<'close' | 'read' | (HoleFrame & { take: number }) | HoleRecall>) => {
        if (e.data === 'close') {
          this.active = false
          this.port.postMessage('closed')
        } else if (e.data === 'read') this.port.postMessage(this.dsp.meter)
        else if ('held' in e.data) {
          this.take = 0
          this.dsp.update(e.data.settings, e.data.held)
        } else {
          this.take = e.data.take
          const held = this.dsp.update(e.data)
          if (held) this.port.postMessage({ take: this.take, parts: held }, held.map(line => line.buffer))
        }
      }
    }
    process(input: Float32Array[][], output: [[Float32Array, Float32Array]]) {
      if (!this.active) return false
      this.dsp.process(input[0]?.[0], input[0]?.[1], output[0][0], output[0][1])
      const held = this.dsp.frozen()
      if (held) this.port.postMessage({ take: this.take, parts: held }, held.map(line => line.buffer))
      return true
    }
  }
  registerProcessor(name, Horizon)
}
export const holeProcessor = 'cascade-blkh0le'
export function holeSource() {
  const kernel = `(${processor.toString()})(${createAttack.toString()}, ${createTail.toString()}, ${JSON.stringify(holeNetworks)}, ${unroll.toString()}, ${lowestRootHz})`
  return `(${register.toString()})(${kernel}, '${holeProcessor}')`
}
