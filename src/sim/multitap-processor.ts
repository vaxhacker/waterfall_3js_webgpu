import { tapKey, tapNumbers, tapTiming, type TapFrame } from '@waterfallsim/studio/scene/multitap-design'

// Resolve timing and filter coefficients off the rendering thread. Send
// one atomic snapshot on an edit instead of scheduling 100 AudioParams.
export function tapVoices(s: TapFrame, rate: number) {
  return tapNumbers.map(n => {
    const { first, period, feedback } = tapTiming(s, n)
    const tone = s[tapKey(n, 'Tone')]
    return {
      delay: Math.round(first * rate),
      interval: Math.round(period * rate),
      level: s[tapKey(n, 'Level')] / 100,
      pan: s[tapKey(n, 'Pan')] / 100,
      fold: s.audioReturnEchoStereo >= 0.5 ? 0 : 1,
      tape: s.audioReturnEchoLoopTone>=1.5?1:0,
      damp: s.audioReturnEchoLoopTone >= .5 ? 1 : 0,
      filter: tone >= 18000 ? 1 : -Math.expm1(-2 * Math.PI * tone / rate),
      same: s.audioReturnEchoPingPong < 0.5 ? feedback : 0,
      cross: s.audioReturnEchoPingPong < 0.5 ? 0 : feedback,
    }
  })
}
type Voices = ReturnType<typeof tapVoices>

/** Fully wet. Share the input history across all lines, but give each its
 * own stereo feedback ring. Up to eight sixteenths at 40 BPM per loop.
 * Pan the incoming strike before recirculation so ping-pong can move it,
 * then optionally return the filtered signal to the ring. Output level
 * stays outside the loop so a muted voice can keep circulating. */
export function tapKernel(rate: number, initial: Voices) {
  // The longest sixteenth is 60 / (40 * 4) = .375 seconds. Allow a whole extra stride
  // in the input ring because the next chunk is written before any delayed taps are
  // read.
  const stride = Math.ceil(rate * 0.01)
  const history = Math.ceil(rate * 0.375 * 16.2) + stride + 1
  const loop = Math.ceil(rate * 0.375 * 8) + 1
  const inputL = new Float32Array(history), inputR = new Float32Array(history)
  const fade = Math.ceil(rate * 0.012)
  const slew = -Math.expm1(-1 / (rate * 0.005))
  const travel = Math.ceil(rate * 0.002) + 2
  const loss = -Math.expm1((-2 * Math.PI * 4600) / rate)
  const offset = (samples: number, lane: number) =>
    rate *
    (0.00089 +
      0.00054 * Math.sin((3.58 * samples) / rate + lane * 0.11) +
      0.000067 * Math.sin((46.3 * samples) / rate + lane * 0.36))
  const lines = initial.map((v) => ({
    ...v,
    previous: v.delay,
    priorInterval: v.interval,
    remaining: 0,
    left: new Float32Array(loop),
    right: new Float32Array(loop),
    tapeL: new Float32Array(travel),
    tapeR: new Float32Array(travel),
    poleL: 0,
    poleR: 0,
    tapeAge: 0,
    lowL: 0,
    lowR: 0,
    age: 0,
  }))
  let targets = initial
  let source = 0, write = 0
  let empty = true
  // One peak per line and a final cell for the sum ahead of the guard.
  const peaks = new Float32Array(lines.length + 1)

  // A glide may stop a few ulps short of its target. If the next step
  // rounds back to the same value, every further step in this chunk will
  // too. Keep that exact value in the feedback loop, without snapping it.
  function settled(value: number, target: number) {
    return Object.is(value + (target - value) * slew, value)
  }

  // Without glide, tape or retiming, all three cursors advance one frame at
  // a time. Share the original rings with the editing path so that a change
  // on the next block hears precisely the same history. The first repeat
  // still waits a full interval after a muted line restarts.
  function fixedTap(v: (typeof lines)[number], start: number, end: number, peak: number,
    outL: Float32Array, outR: Float32Array) {
    const { left, right, level, pan, fold, same, cross, filter, damp } = v
    const width = Math.abs(pan), firstRepeat = start + (v.interval - v.age)
    let a = source >= v.delay ? source - v.delay : source - v.delay + history
    let b = write >= v.interval ? write - v.interval : write - v.interval + loop
    let pos = write, lowL = v.lowL, lowR = v.lowR
    for (let i = start; i < end; i++) {
      let x = inputL[a]!, y = inputR[a]!
      const echoL = i < firstRepeat ? 0 : left[b]!, echoR = i < firstRepeat ? 0 : right[b]!
      // Mirror the edited path's arithmetic order, including each Float32
      // write. Folding pan into matrix coefficients changes some repeats.
      const mid = (x + y) * 0.5
      x += (pan < 0 ? (mid - x) * fold : -x) * width
      y += (pan > 0 ? (mid - y) * fold : -y) * width
      const u = x + same * echoL + cross * echoR
      const w = y + same * echoR + cross * echoL
      lowL += (u - lowL) * filter
      lowR += (w - lowR) * filter
      left[pos] = u + (lowL - u) * damp
      right[pos] = w + (lowR - w) * damp
      const wetL = level * lowL, wetR = level * lowR
      outL[i] = outL[i]! + wetL
      outR[i] = outR[i]! + wetR
      peak = Math.max(peak, Math.abs(wetL), Math.abs(wetR))
      if (++a === history) a = 0
      if (++b === loop) b = 0
      if (++pos === loop) pos = 0
    }
    v.lowL = lowL
    v.lowR = lowR
    v.age += end - start
    return peak
  }

  function process(left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    // An open send may belong to a silent instrument. This shortcut only
    // applies before the first strike, never in a gap between echoes.
    if (empty) {
      for (let i = 0; i < outL.length; i++) {
        if (left?.[i] || right?.[i]) {
          empty = false
          break
        }
      }
      if (empty) {
        outL.fill(0)
        outR.fill(0)
        return
      }
      for (let lane = 0; lane < lines.length; lane++) {
        const v = lines[lane]
        if (v) v.level = targets[lane]?.level ?? 0
      }
    }
    const release = Math.exp(-outL.length / (0.12 * rate))
    for (let lane = 0; lane < peaks.length; lane++) peaks[lane] = (peaks[lane] ?? 0) * release
    // No assumption about the browser quantum. Chunk sizes are shorter
    // than the earliest allowed arrival, even at the highest tempo.
    for (let start = 0; start < outL.length; start += stride) {
      const end = Math.min(start + stride, outL.length)
      let cursor = source
      for (let i = start; i < end; i++) {
        // A bad sample would visit every tap and stay in the damping
        // filters after the send goes quiet. Repair only that ear, before
        // the shared history. Leave plenty of room for the return sum.
        const a = left?.[i] ?? 0, b = right?.[i] ?? a
        inputL[cursor] = Number.isFinite(a) ? Math.max(-1e12, Math.min(1e12, a)) : 0
        inputR[cursor] = Number.isFinite(b) ? Math.max(-1e12, Math.min(1e12, b)) : 0
        if (++cursor === history) cursor = 0
        outL[i] = outR[i] = 0
      }
      for (let lane = 0; lane < lines.length; lane++) {
        const v = lines[lane], t = targets[lane]
        if (!v || !t) continue
        // A muted repeating line keeps its loop. Empty one-shots skip
        // the entire sample loop and invalidate old ring contents by age.
        if (!t.level && !t.same && !t.cross && v.level < 1e-6 && v.same + v.cross < 1e-6) {
          v.tapeAge=v.poleL=v.poleR=v.level = v.age = v.lowL = v.lowR = v.same = v.cross = v.remaining = 0
          continue
        }
        if (!v.age) {
          v.delay = t.delay
          v.interval = t.interval
          v.same = t.same
          v.cross = t.cross
          v.tape=t.tape
          v.damp = t.damp
          v.filter = t.filter
          v.pan = t.pan
          v.fold = t.fold
        }
        // Fade between fixed heads at changes of tempo, spacing or slip.
        // A faster sequence of edits waits for the preceding fade to end.
        if (!v.remaining && (v.delay !== t.delay || v.interval !== t.interval)) {
          v.previous = v.delay
          v.priorInterval = v.interval
          v.delay = t.delay
          v.interval = t.interval
          v.remaining = fade
        }
        const l = v.left, r = v.right
        let level = v.level, pan = v.pan, fold = v.fold
        let same = v.same, cross = v.cross, filter = v.filter, damp = v.damp
        let lowL = v.lowL, lowR = v.lowR, peak = peaks[lane] ?? 0
        // Use a shared capstan clock. Linear interpolation of the short
        // moving read head also keeps the loop contractive at full regen.
        let tape = v.tape
        const motion = t.tape || tape > 1e-6
        let lag = motion ? offset(v.age, lane) : 0
        const speed = motion ? (offset(v.age + end - start, lane) - lag) / (end - start) : 0
        if (!motion) v.tapeAge = v.poleL = v.poleR = tape = 0
        // Fold has its own end-of-chunk snap below. Wait for that edit to
        // finish, and keep unusual custom read positions on the guarded path.
        const steady = !motion && !v.remaining && fold === t.fold &&
          Number.isInteger(v.delay) && v.delay >= 0 && v.delay < history &&
          Number.isInteger(v.interval) && v.interval > 0 && v.interval < loop &&
          settled(level, t.level) && settled(pan, t.pan) && settled(same, t.same) &&
          settled(cross, t.cross) && settled(damp, t.damp) && settled(filter, t.filter)
        if (steady) {
          v.tape = 0
          peaks[lane] = fixedTap(v, start, end, peak, outL, outR)
          continue
        }
        let head = source, pos = write
        for (let i = start; i < end; i++) {
          level += (t.level - level) * slew
          pan += (t.pan - pan) * slew
          fold += (t.fold - fold) * slew
          same += (t.same - same) * slew
          cross += (t.cross - cross) * slew
          damp += (t.damp - damp) * slew
          filter += (t.filter - filter) * slew
          // a finds the first arrival in the shared input. b finds the previous repeat
          // in this line's private ring. First and repeat times can differ, so each
          // ring has its own cursor and wrap length.
          const a = head >= v.delay ? head - v.delay : head - v.delay + history
          const b = pos >= v.interval ? pos - v.interval : pos - v.interval + loop
          let x = inputL[a] ?? 0, y = inputR[a] ?? 0
          let echoL = v.age < v.interval ? 0 : l[b] ?? 0
          let echoR = v.age < v.interval ? 0 : r[b] ?? 0
          if (v.remaining) {
            // During a timing edit read the old and new taps at fixed delays and
            // crossfade them. Sliding one read position through the buffer would bend
            // pitch on every tempo change.
            const mix = v.remaining-- / fade
            const p = head >= v.previous ? head - v.previous : head - v.previous + history
            const q = pos >= v.priorInterval ? pos - v.priorInterval : pos - v.priorInterval + loop
            x += ((inputL[p] ?? 0) - x) * mix
            y += ((inputR[p] ?? 0) - y) * mix
            echoL += ((v.age < v.priorInterval ? 0 : l[q] ?? 0) - echoL) * mix
            echoR += ((v.age < v.priorInterval ? 0 : r[q] ?? 0) - echoR) * mix
          }
          // Both modes fade the far side. Only Fold mixes the opposite
          // channel into the near side, where inverted inputs can cancel.
          const mid = (x + y) * 0.5
          x += (pan < 0 ? (mid - x) * fold : -x) * Math.abs(pan)
          y += (pan > 0 ? (mid - y) * fold : -y) * Math.abs(pan)
          // Pan acts on the strike. At 120 BPM on sixteenths, swing +20% and
          // timing +10% put tap 1 at 1.3 × 6000 = 7800 frames at 48 kHz.
          // With spacing 8 and ping-pong, the right peak follows at 55800.
          // These are open-filter peaks. Tape moves the read head on each pass.
          const u = x + same * echoL + cross * echoR
          const w = y + same * echoR + cross * echoL
          // With Tape off the read head has no transport delay.
          let headL = u, headR = w
          if (motion) {
            tape += (t.tape - tape) * slew
            // Bounded record transfer followed by reproduce loss.
            v.poleL += loss * (u / Math.sqrt(1 + 6 * u * u) - v.poleL)
            v.poleR += loss * (w / Math.sqrt(1 + 6 * w * w) - v.poleR)
            const k = v.tapeAge % travel
            v.tapeL[k] = v.poleL
            v.tapeR[k] = v.poleR
            const back = Math.floor(lag),
              frac = lag - back
            const h = (k + travel - back) % travel,
              prev = h ? h - 1 : travel - 1
            const a = v.tapeAge >= back ? 1 - frac : 0,
              b = v.tapeAge > back ? frac : 0
            headL += tape * (v.tapeL[h]! * a + v.tapeL[prev]! * b - u)
            headR += tape * (v.tapeR[h]! * a + v.tapeR[prev]! * b - w)
            lag += speed
            v.tapeAge++
          }
          lowL += (headL - lowL) * filter
          lowR += (headR - lowR) * filter
          // A convex mix with a unity-DC one-pole cannot increase the
          // peak bound. Keep the original unfiltered write at zero.
          l[pos] = headL + (lowL - headL) * damp
          r[pos] = headR + (lowR - headR) * damp
          const wetL = level * lowL, wetR = level * lowR
          outL[i] = (outL[i] ?? 0) + wetL
          outR[i] = (outR[i] ?? 0) + wetR
          peak = Math.max(peak, Math.abs(wetL), Math.abs(wetR))
          if (++pos === loop) pos = 0
          if (++head === history) head = 0
          v.age++
        }
        v.level = level
        v.pan = pan
        v.fold = Math.abs(fold - t.fold) < 1e-10 ? t.fold : fold
        v.same = same
        v.cross = cross
        v.tape = tape
        v.damp = damp
        v.filter = filter
        v.lowL = lowL
        v.lowR = lowR
        peaks[lane] = peak
      }
      write = (write + end - start) % loop
      source = cursor
      let peak = peaks[lines.length] ?? 0
      for (let i = start; i < end; i++) {
        const l = outL[i] ?? 0, r = outR[i] ?? 0
        const amp = Math.max(Math.abs(l), Math.abs(r))
        peak = Math.max(peak, amp)
        if (amp > 1) {
          outL[i] = l / amp
          outR[i] = r / amp
        }
      }
      peaks[lines.length] = peak
    }
  }
  return {
    process, peaks, update: (next: Voices) => { targets = next },
    bytes: 2 * (history + lines.length * (loop+travel)) * Float32Array.BYTES_PER_ELEMENT,
  }
}

declare const sampleRate: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
type Options = { processorOptions: Voices }
declare function registerProcessor(name: string, processor: new (options: Options) => AudioWorkletProcessor): void

function register(kernel: typeof tapKernel, name: string) {
  class Multitap extends AudioWorkletProcessor {
    private readonly dsp: ReturnType<typeof kernel>
    private active = true
    constructor({ processorOptions }: Options) {
      super()
      this.dsp = kernel(sampleRate, processorOptions)
      this.port.onmessage = (e: MessageEvent<'close' | 'read' | Voices>) => {
        if (e.data === 'close') this.active = false
        else if (e.data === 'read') this.port.postMessage(this.dsp.peaks)
        else this.dsp.update(e.data)
      }
    }
    process(input: Float32Array[][], output: [[Float32Array, Float32Array]]) {
      if (!this.active) return false
      // Even an empty input block can contain a scheduled arrival.
      this.dsp.process(input[0]?.[0], input[0]?.[1], output[0][0], output[0][1])
      return true
    }
  }
  registerProcessor(name, Multitap)
}

export const tapProcessor = 'cascade-multitap'
export const tapSource = () => `(${register.toString()})(${tapKernel.toString()}, '${tapProcessor}')`
