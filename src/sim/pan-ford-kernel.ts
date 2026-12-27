export interface TailShape {
  /** A hall when false. The character of a running tail never changes. */
  spring: boolean
  /** Seconds to fall by 60 dB. */
  decay: number
  /** Corner of the loss inside the loop, in hertz. */
  damp: number
  /** Seconds between the repeats of the spring. */
  time: number
}

/** The largest sample any loop can hold. Ordinary levels pass unchanged. */
export const tailCeiling = 0.7

/** The hall is eight delay lines joined by an orthogonal matrix, and the
 * spring is a pair of long loops through a chain of allpass filters joined by
 * a rotation. Neither join can add energy, every pass loses some, and a soft
 * knee limits what enters a line. So any input leaves a tail that falls.
 * Keep this function whole: its source text is the audio processor. */
export function tailKernel(rate: number, initial: TailShape, longest: number) {
  const { spring } = initial
  const knee = 0.45, reach = 0.25
  const hold = (x: number) => {
    const size = Math.abs(x)
    return size <= knee ? x : Math.sign(x) * (knee + reach * Math.tanh((size - knee) / reach))
  }
  let target = initial
  let idle = true, quiet = 0
  // Dampers start open and closed ears at zero, so the first block is silent.
  const lossFor = (hz: number) => -Math.expm1(-2 * Math.PI * Math.min(hz, rate * 0.4) / rate)
  // Decay is the time for a 60 dB amplitude loss. A loop lasting half that time should
  // lose 30 dB on each trip. Cap the multiplier below unity for very short loops.
  const passFor = (seconds: number, decay: number) => Math.min(0.995, 10 ** (-3 * seconds / decay))
  let loss = lossFor(initial.damp), decay = initial.decay, time = initial.time

  // Hall. Two short diffusers in each ear soften the hit before the lines.
  const seconds = [0.0677, 0.0809, 0.0937, 0.1093, 0.1277, 0.1471, 0.1693, 0.1949]
  const lines = seconds.map((length, i) => ({
    length: length * rate, buffer: new Float32Array(Math.ceil(length * rate) + 64), low: 0, pass: 0, out: 0,
    sway: 0.00042 * rate * (i % 2 ? 1 : -1), turn: 2 * Math.PI * (0.071 + 0.023 * i) / rate, angle: i * 1.7, back: 0, step: 0,
  }))
  const diffusers = [0.0173, 0.0397, 0.0191, 0.0367].map(length => new Float32Array(Math.round(length * rate)))
  const spots = new Int32Array(diffusers.length)

  // Spring. Each stage delays the band around its own frequency. The low end
  // takes longest, so a hit comes back as a falling chirp that keeps spreading.
  const twist = 0.4, direct = Math.cos(twist), across = Math.sin(twist)
  const coils = [1, 1.0093].map((ratio, ear) => ({
    ratio, buffer: new Float32Array(spring ? Math.ceil(longest * 1.02 * rate) + 8 : 8), low: 0, lower: 0, rumble: 0, out: 0,
    stages: [74, 92, 118, 149, 190, 246, 324, 433].map(hz => {
      const w = 2 * Math.PI * hz * (ear ? 1.06 : 1) / rate, alpha = Math.sin(w) / 2.6
      return { a: (1 - alpha) / (1 + alpha), b: -2 * Math.cos(w) / (1 + alpha), x1: 0, x2: 0, y1: 0, y2: 0 }
    }),
  }))
  let write = 0
  const rumbleLoss = lossFor(18)
  const blockers = [0, 0]

  function read(buffer: Float32Array, back: number, from: number) {
    const place = from - back, whole = Math.floor(place), part = place - whole, size = buffer.length
    const a = buffer[((whole % size) + size) % size]!, b = buffer[(((whole + 1) % size) + size) % size]!
    return a + (b - a) * part
  }
  function diffuse(x: number, i: number) {
    const buffer = diffusers[i]!, at = spots[i]!
    const old = buffer[at]!, next = x + 0.58 * old
    buffer[at] = next
    spots[i] = at + 1 === buffer.length ? 0 : at + 1
    return old - 0.58 * next
  }

  function process(left: Float32Array | undefined, right: Float32Array | undefined, outL: Float32Array, outR: Float32Array) {
    const size = outL.length
    let present = 0
    if (left) for (let i = 0; i < size; i++) present = Math.max(present, Math.abs(left[i]!), Math.abs((right ?? left)[i]!))
    if (idle && !present) {
      outL.fill(0)
      outR.fill(0)
      return
    }
    idle = false
    // Settle on new dials over about a tenth of a second. Moving Return time
    // bends the pitch of what is inside, like a tape loop.
    const ease = -Math.expm1(-size / (0.12 * rate))
    loss += (lossFor(target.damp) - loss) * ease
    decay += (target.decay - decay) * ease
    const before = time
    time += (target.time - time) * ease
    if (Math.abs(target.time - time) < 1e-5) time = target.time
    let peak = 0
    if (spring) {
      const pass = passFor(time, decay)
      for (let i = 0; i < size; i++) {
        const now = (before + (time - before) * (i + 1) / size) * rate
        for (let ear = 0; ear < 2; ear++) {
          const coil = coils[ear]!
          // The chain itself holds the hit back by some 20 ms.
          // For a 100 ms spring at 48 kHz the first left sample can get through
          // after (100−20) × 48 = 3840 frames. With only the left input struck,
          // the first right return needed another floor(4800 × 1.0093 − 960)
          // frames, arriving at 7724.
          let x = read(coil.buffer, Math.max(2, now * coil.ratio - 0.02 * rate), write)
          for (const stage of coil.stages) {
            // H(z) = (a + b z⁻¹ + z⁻²)/(1 + b z⁻¹ + a z⁻²). Reversing real
            // coefficients preserves magnitude on the unit circle. Each stage
            // spreads a different part of the impulse in time.
            const y = stage.a * (x - stage.y2) + stage.b * (stage.x1 - stage.y1) + stage.x2
            stage.x2 = stage.x1
            stage.x1 = x
            stage.y2 = stage.y1
            stage.y1 = y
            x = y
          }
          coil.low += (x - coil.low) * loss
          coil.lower += (coil.low - coil.lower) * loss
          coil.rumble += (coil.lower - coil.rumble) * rumbleLoss
          coil.out = coil.lower - coil.rumble
        }
        // The opposite signs make this a stereo rotation. It redistributes the spring
        // return between ears while preserving the sum of their squared amplitudes
        // before loss and saturation.
        const [a, b] = coils as [typeof coils[0], typeof coils[0]]
        const dryL = left?.[i] ?? 0, dryR = right?.[i] ?? dryL
        a.buffer[write % a.buffer.length] = hold(dryL + pass * (direct * a.out - across * b.out))
        b.buffer[write % b.buffer.length] = hold(dryR + pass * (direct * b.out + across * a.out))
        write++
        outL[i] = a.out
        outR[i] = b.out
        peak = Math.max(peak, Math.abs(a.out), Math.abs(b.out))
      }
    } else {
      // A slow sway keeps a held note from settling on one resonance.
      for (const line of lines) {
        line.pass = passFor(line.length / rate, decay)
        line.back = line.length + line.sway * Math.sin(line.angle)
        line.angle = (line.angle + line.turn * size) % (2 * Math.PI)
        line.step = (line.length + line.sway * Math.sin(line.angle) - line.back) / size
      }
      for (let i = 0; i < size; i++) {
        const dryL = left?.[i] ?? 0, dryR = right?.[i] ?? dryL
        const fedL = 0.42 * diffuse(diffuse(dryL, 0), 1), fedR = 0.42 * diffuse(diffuse(dryR, 2), 3)
        let shared = 0, l = 0, r = 0
        for (let j = 0; j < 8; j++) {
          const line = lines[j]!
          line.back += line.step
          const x = read(line.buffer, line.back, write)
          line.low += (x - line.low) * loss
          line.out = line.low * line.pass
          shared += line.out
          const heard = j % 4 < 2 ? line.low : -line.low
          if (j % 2) r += heard
          else l += heard
        }
        // Subtract twice the mean from every permuted output. This reverses the
        // common component and leaves differences intact. An isolated 1 in the
        // first line puts .75 in the next and −.25 in the other seven, with .75² +
        // 7 × .25² = 1.
        shared *= -0.25
        for (let j = 0; j < 8; j++) {
          const line = lines[j]!
          const fed = j % 2 ? fedR : fedL
          line.buffer[write % line.buffer.length] =
            hold((j % 4 < 2 ? fed : -fed) + lines[(j + 7) % 8]!.out + shared)
        }
        write++
        blockers[0]! += (l - blockers[0]!) * rumbleLoss
        blockers[1]! += (r - blockers[1]!) * rumbleLoss
        outL[i] = l - blockers[0]!
        outR[i] = r - blockers[1]!
        peak = Math.max(peak, Math.abs(l), Math.abs(r))
      }
    }
    // Below −130 dB for longer than any loop, there is nothing left inside.
    quiet = present || peak > 3e-7 ? 0 : quiet + size
    if (quiet > (Math.max(time, 0.2) * 1.1 + 0.2) * rate) {
      idle = true
      quiet = 0
      for (const { buffer } of [...lines, ...coils]) buffer.fill(0)
      for (const buffer of diffusers) buffer.fill(0)
    }
  }
  return { process, update(next: TailShape) { target = next }, get idle() { return idle } }
}

declare const sampleRate: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
type Options = { processorOptions: { shape: TailShape; longest: number } }
declare function registerProcessor(name: string, processor: new (options: Options) => AudioWorkletProcessor): void

function register(kernel: typeof tailKernel, name: string) {
  class Tail extends AudioWorkletProcessor {
    private readonly dsp: ReturnType<typeof kernel>
    private active = true
    constructor({ processorOptions: { shape, longest } }: Options) {
      super()
      this.dsp = kernel(sampleRate, shape, longest)
      this.port.onmessage = (e: MessageEvent<'close' | TailShape>) => {
        if (e.data === 'close') this.active = false
        else this.dsp.update(e.data)
      }
    }
    process(input: Float32Array[][], output: [[Float32Array, Float32Array]]) {
      if (!this.active) return false
      this.dsp.process(input[0]?.[0], input[0]?.[1], output[0][0], output[0][1])
      return true
    }
  }
  registerProcessor(name, Tail)
}

export const tailProcessor = 'pan-ford-tail'
export const tailSource = () => `(${register.toString()})(${tailKernel.toString()}, '${tailProcessor}')`
