import { rawTap } from '@waterfallsim/studio/scene/input-source'
import { inputCompressor } from '@waterfallsim/studio/scene/input-compressor'
import { GateEnvelope } from '@waterfallsim/studio/scene/sidechain-envelope'
import { createEqualizer } from '@waterfallsim/sdk/audio/eq'
import { MusicContrast, MusicWindow } from '@waterfallsim/studio/scene/music-follow'
import type { AccentMeter } from '@waterfallsim/studio/scene/music-accent'
import { stereoAnalysers } from '@waterfallsim/sdk/audio/nodes'
import type { ChainDesign, ChainSettings } from '@waterfallsim/studio/scene/sidechain-design'

function target(s: ChainDesign, input: number) {
  // After trim, remap the range from the gate to full scale onto [0,1]. With a −20
  // dB gate (amplitude .1), an input of .55 maps to (.55 − .1)/.9 = .5 before
  // applying the curve.
  const floor = 10 ** (s.chainGate / 20)
  return Math.max(0, Math.min(1, (input - floor) / (1 - floor))) ** s.chainCurve
}

function smooth(s: ChainDesign, level: number, previous: number, dt: number) {
  // The error shrinks by exp(−1000·dt/time), with dt in seconds and time in ms.
  // Splitting a fixed-target interval multiplies those factors, so their exponents
  // add. From rest, a .5 target and 25 ms attack give .31606 after 25 ms in one
  // step or 25.
  const time = level > previous ? s.chainAttack : s.chainRelease
  return previous + (level - previous) * -Math.expm1((-1000 * Math.max(0, dt)) / time)
}

export function follow(s: ChainDesign, rms: number, previous: number, dt: number) {
  return smooth(s, target(s, rms * 10 ** (s.chainGain / 20)), previous, dt)
}

// Runtime state belongs to a single connected source. Older scenes have
// zero peak blend, transient focus, hold and ADSR mix, preserving the RMS response.
export class ChainFollower {
  constructor(private readonly accent?: AccentMeter) {}
  readonly envelope = new GateEnvelope()
  private readonly music = new MusicContrast()
  private average = 0
  private hold = 0
  private continuous = 0
  level = 0
  input = 0

  sample(s: ChainDesign, rms: number, peak: number, dt: number, weight = 1) {
    if (dt <= 0) return this.level
    const energy = rms + (peak - rms) * (s.chainPeak / 100)
    // Subtract a slow-moving baseline before trim and clipping. Onsets can
    // still stand out against a loud backing track. Reset faster in the gaps.
    const excess = this.music.shape(s, energy, this.average, dt)
    const memory = energy > this.average ? 0.14 : 0.07
    this.average += (energy - this.average) * -Math.expm1(-dt / memory)
    this.input = weight * excess * 10 ** (s.chainGain / 20)
    this.accent?.sample(energy, this.input >= 10 ** (s.chainGate / 20), dt)
    // Run the gate envelope and the continuous follower in parallel. The hold below
    // only delays release of the continuous branch. Blending the two at the end keeps
    // both histories current as the ADSR dial moves.
    const triggered = this.envelope.sample(s, this.input, dt)
    const next = target(s, this.input)
    if (next >= this.continuous) this.hold = s.chainHold / 1000
    else {
      // A render frame can straddle the start of the release.
      this.hold = Math.min(this.hold, s.chainHold / 1000)
      const held = Math.min(this.hold, dt)
      this.hold -= held
      dt -= held
    }
    this.continuous = smooth(s, next, this.continuous, dt)
    this.level = this.continuous + (triggered - this.continuous) * (s.chainAdsr / 100)
    return this.level
  }
}

// A mic test ends at the meters. Only connected sources feed the detector.
export function inputChain(source: AudioNode, settings: ChainSettings, external = true, sink?: AudioNode) {
  const ctx = source.context
  const eq = createEqualizer(ctx, 'chain')
  const insert = external ? inputCompressor(eq.output, sink) : undefined
  if (!external && sink) eq.output.connect(sink)
  // Read the actual end of the chain, before the follower's own cuts and
  // sensitivity. The compressor changes its output node when bypassed.
  let meter: ReturnType<typeof rawTap> | undefined
  function releaseMeter() {
    meter?.close()
    meter = undefined
  }
  function update(s: ChainSettings) {
    eq.update(s)
    if (insert) {
      const previous = insert.output
      insert.update(s)
      if (insert.output !== previous) releaseMeter()
    }
  }
  update(settings)
  source.connect(eq.input)
  // A suspended real-time context returns its last block indefinitely.
  // Offline renders deliberately inspect each completed block at a suspension.
  const live = () => ctx.state === 'running' || 'startRendering' in ctx
  return {
    source, live, update,
    get processed() {
      meter ??= rawTap(insert?.output ?? eq.output)
      return meter.read()
    },
    releaseMeter,
    get eqScope() {
      return live() ? eq.scope : undefined
    },
    get reduction() {
      return live() ? (insert?.reduction ?? 0) : 0
    },
    disconnect() {
      releaseMeter()
      if (ctx.state !== 'closed') source.disconnect(eq.input)
      insert?.disconnect()
      eq.disconnect()
    },
  }
}

export function analysisGraph(source: AudioNode, settings: ChainSettings, external: boolean) {
  const ctx = source.context
  const high = ctx.createBiquadFilter()
  const low = ctx.createBiquadFilter()
  high.type = 'highpass'
  low.type = 'lowpass'
  high.Q.value = low.Q.value = -3
  // Duplicate mono before splitting so a single microphone keeps its
  // calibrated level. Stereo channels contribute power independently.
  low.channelCountMode = 'explicit'
  low.channelCount = 2
  const { meters, samples, start, disconnect } = stereoAnalysers(ctx, low, 0.155)
  let history: MusicWindow | undefined
  const devices = inputChain(source, settings, external, high)
  let lowCut = 0
  let highCut = 0
  function update(s: ChainSettings, initial = false) {
    if (!initial) devices.update(s)
    const lo = Math.min(s.chainLow, s.chainHigh, ctx.sampleRate / 2)
    const hi = Math.min(Math.max(s.chainLow, s.chainHigh), ctx.sampleRate / 2)
    if (initial) {
      high.frequency.value = lo
      low.frequency.value = hi
    } else {
      if (lowCut !== lo) high.frequency.setTargetAtTime(lo, ctx.currentTime, 0.012)
      if (highCut !== hi) low.frequency.setTargetAtTime(hi, ctx.currentTime, 0.012)
    }
    lowCut = lo
    highCut = hi
  }
  update(settings, true)
  high.connect(low)
  return {
    devices,
    source,
    pause() {
      history = undefined
    },
    sample(s: ChainSettings, follower: ChainFollower, dt: number, lanes?: readonly ChainFollower[]) {
      if (!devices.live()) {
        history = undefined
        follower.sample(s, 0, 0, dt)
        if (lanes) for (const lane of lanes) lane.sample(s, 0, 0, dt)
        return
      }
      update(s)
      if (s.chainAdapt > 0 || lanes) {
        history ??= new MusicWindow(ctx.sampleRate, samples.length)
        history.read(s, meters, samples, ctx.currentTime, dt, follower, lanes, start)
        return
      }
      history = undefined
      let sum = 0
      let peak = 0
      for (const meter of meters) {
        meter.getFloatTimeDomainData(samples)
        for (let i = start; i < samples.length; i++) {
          const x = samples[i]!
          sum += x * x
          peak = Math.max(peak, Math.abs(x))
        }
      }
      follower.sample(s, Math.sqrt(sum / (2 * (samples.length - start))), peak, dt)
    },
    disconnect() {
      devices.disconnect()
      high.disconnect()
      low.disconnect()
      disconnect()
    },
  }
}
