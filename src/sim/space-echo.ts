import { workletBindings } from './worklet-bindings'
import { delayCircuit } from '../audio/delay-circuit'
import { oxide } from '../audio/oxide'
import type { echoTime, echoTransport, SpaceFrame } from './space-design'

type Frame = SpaceFrame

// The same injectable factory boundary as the reel recorder. Both worklets
// and offline tests operate on one line per channel, even during a change.
export const echoParts = { circuit: delayCircuit, coating: oxide } as const
export function echoPartsSource() {
  return workletBindings(echoParts)
}

/** One circular tape per channel. The input gate is upstream of the
 * tape and spring, leaving the tape feedback and spring free to ring out. */
export function echoKernel(rate: number, initial: Frame, clock: typeof echoTime,
  transport: ReturnType<typeof echoTransport>, parts = echoParts) {
  const meter = new Float32Array(1)
  const volume = 1 - Math.exp(-1 / (.012 * rate))
  const glide = 1 - Math.exp(-1 / (.066 * rate))
  const release = 1 - Math.exp(-1 / (.22 * rate))
  const pole = (hz: number) => 1 - Math.exp(-2 * Math.PI * hz / rate)
  const tapeLength = Math.ceil(4.6 * rate) + 2
  let valid = 0, cursor = 0, phase = 0, envelope = 0
  let interval = 0, color = 0, bass = 0, wow = 0, drive = 0
  let first = 0, second = 0, third = 0, spring = 0, mono = 0
  let time = 0, low = 0, high = 0, flutter = 0, gain = 0
  let h1 = 0, h2 = 0, h3 = 0, tank = 0, fold = 0
  let input = 0, feedback = 0, cross = 0, duck = 0
  // Independent flutter has a 14 Hz excursion of at most 0.2 ms.
  const flutterStep = 23 * 2 * Math.PI * .61 / rate
  let intensity = 0, fast = 0
  let s = initial
  function update(frame: Frame) {
    s = frame
    const mode = Math.round(s.audioEchoMode), model = Math.round(s.audioEchoModel)
    const deck = transport.decks[model] ?? transport.decks[1]
    const heads = transport.masks[mode] ?? 0
    // Share a fixed total gain across the active heads. At 120 BPM in sixteenths
    // with age, feedback and spring at zero, mode 11 gives three small-signal
    // copies at 125, 250 and 375 ms. Each is a third of the level from that head
    // alone.
    const n = (heads & 1) + ((heads >> 1) & 1) + (heads >> 2) || 1
    first = (heads & 1) / n
    second = ((heads >> 1) & 1) / n
    third = (heads >> 2) / n
    spring = mode >= 4 && mode <= 11 ? s.audioEchoSpring / 100 : 0
    mono = deck.mono
    const age = s.audioEchoAge / 100
    const machine = Math.round(s.audioEchoMachine ?? 0)
    l.circuit.tune(machine, age, s.audioEchoPitch ?? 0, !valid)
    r.circuit.tune(machine, age, s.audioEchoPitch ?? 0, !valid)
    intensity = (s.audioEchoFlutter ?? 0) * .000002 * rate
    interval = clock(s.audioEchoTime, s.audioEchoClock, s.audioTempo, machine) * rate / 1000
    color = pole(Math.min(s.audioEchoTreble, deck.treble) * (1 - age * .65))
    bass = pole(s.audioEchoBass)
    drive = deck.drive + s.audioEchoDrive * .045
    // The choruses have their own modulation clocks. Avoid a common tape
    // wobble that masks the stereo movement or swamps MicroPitch at one cent.
    wow = machine >= 4 ? 0 : rate * age * deck.wow
    // Glide live changes. An empty tape has no earlier sound to bend,
    // and must honor the selected heads, clock and input cut immediately.
    if (valid) return
    fast = intensity
    time = interval
    low = bass
    high = color
    flutter = wow
    gain = drive
    h1 = first
    h2 = second
    h3 = third
    tank = spring
    fold = mono
    input = +(s.audioDubCut < .5)
    feedback = s.audioEchoFeedback / 100
    cross = s.audioEchoCross / 100
    duck = s.audioEchoDuck / 100
  }
  function read(line: Float32Array, at: number) {
    // A fractional read just before the first recording still includes
    // part of sample zero. The earlier neighbor is silence, even on reset.
    if (cursor - at > valid) {
      const weight = 1 - (cursor - at - valid)
      if (!valid || weight <= 0) return 0
      const start = cursor - valid
      return weight * line[start < 0 ? start + line.length : start]!
    }
    if (at < 0) at += line.length
    const i = Math.floor(at)
    return line[i]! + (at - i) * (line[i + 1 === line.length ? 0 : i + 1]! - line[i]!)
  }
  // Soft saturation has unity slope around zero in the regenerating path.
  function clip(x: number) { return x / Math.sqrt(1 + x * x) }
  function channel(span: number, side: number) {
    const tape = new Float32Array(tapeLength)
    const coil = new Float32Array(Math.round(rate * span)), scatter = new Float64Array(12)
    const damp = pole(4400)
    let at = 0, bottom = 0, memory = 0, delayed = 0
    const circuit = parts.circuit(rate, side, (offset, move) => {
      // While gliding out of a short chorus, the advancing pitch head must
      // never read ahead of the write cursor. The slowest clock spans 4.5 s,
      // leaving 100 ms for motion and the 18.25 ms half-window.
      const shift = Math.max(1 - offset, move)
      return h1 * read(tape, cursor - offset - shift) + h2 * read(tape, cursor - offset * 2 - shift) +
        h3 * read(tape, cursor - offset * 3 - shift)
    }, parts.coating)
    function heads(offset: number) {
      const playback = circuit.play(offset)
      // Bandwidth belongs to playback, even with feedback at zero. Feed
      // that same signal back so each trip loses treble exactly once.
      delayed += high * (playback - delayed)
      return delayed
    }
    function sample(x: number, other: number) {
      const source = x
      const echo = delayed + cross * (other - delayed)
      bottom += low * (echo - bottom)
      const magnetic = (source + feedback * (echo - bottom)) * gain
      tape[cursor] = circuit.record(magnetic) / gain
      // All-pass dispersion makes the spring chirp. Its loop is independent
      // of tape feedback and stays below unity even at maximum spring level.
      let wave = valid < coil.length ? 0 : coil[at]!
      for (let i = 0; i < scatter.length; i++) {
        // Each stage has response (z⁻¹ − .67)/(1 − .67 z⁻¹). The first sample
        // takes the direct path twelve times, shrinking by (−.67)^12. In
        // spring-only mode at 48 kHz an impulse first appears at frames 1522 and
        // 1781. Each ear peaks three frames later.
        const next = scatter[i]! - .67 * wave
        scatter[i] = wave + .67 * next
        wave = next
      }
      memory += damp * (wave - memory)
      coil[at] = clip(source + .81 * memory)
      if (++at === coil.length) at = 0
      return delayed + tank * wave * .7
    }
    function reset() {
      circuit.clear()
      scatter.fill(0)
      bottom = memory = delayed = 0
    }
    return { heads, sample, reset, circuit }
  }
  const l = channel(.0317, 1), r = channel(.0371, -1)
  update(initial)
  function process(_time: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    let peak = 0
    const motion = flutter * transport.motion(phase)
    const end = (phase + 2 * Math.PI * .61 * outL.length / rate) % (2 * Math.PI)
    const slope = (flutter * transport.motion(end) - motion) / outL.length
    const start = 23 * phase
    phase = end
    for (let i = 0; i < outL.length; i++) {
      time += glide * (interval - time)
      low += volume * (bass - low)
      high += volume * (color - high)
      flutter += volume * (wow - flutter)
      gain += volume * (drive - gain)
      h1 += volume * (first - h1)
      h2 += volume * (second - h2)
      h3 += volume * (third - h3)
      fold += volume * (mono - fold)
      tank += volume * (spring - tank)
      input += volume * (+(s.audioDubCut < .5) - input)
      feedback += volume * (s.audioEchoFeedback / 100 - feedback)
      cross += volume * (s.audioEchoCross / 100 - cross)
      duck += volume * (s.audioEchoDuck / 100 - duck)
      const x = left?.[i] ?? 0, y = right?.[i] ?? x
      const level = Math.max(Math.abs(x), Math.abs(y))
      envelope += (level > envelope ? volume : release) * (level - envelope)
      const attenuate = 1 / (1 + 20 * duck * duck * envelope)
      const side = (y - x) * fold * .5
      let offset = time + motion + slope * i
      if (fast || intensity) {
        fast += volume * (intensity - fast)
        if (!intensity && fast < 1e-7) fast = 0
        offset += fast * Math.sin(start + flutterStep * i)
      }
      const a = l.heads(offset), b = r.heads(offset)
      const wetL = l.sample(input * (x + side), b), wetR = r.sample(input * (y - side), a)
      outL[i] = clip(wetL) * attenuate
      outR[i] = clip(wetR) * attenuate
      peak = Math.max(peak, Math.abs(wetL), Math.abs(wetR))
      if (valid < tapeLength) valid++
      if (++cursor === tapeLength) cursor = 0
    }
    meter[0] = Math.max(peak, meter[0]! * .97)
  }
  function reset() {
    valid = envelope = meter[0] = 0
    l.reset()
    r.reset()
  }
  return { update, process, meter, reset }
}
