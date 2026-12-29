import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import { RainBed } from '@waterfallsim/studio/scene/rainmaker-bed'

// A damped rotation stores displacement and velocity separately. A live
// pitch change can retune it without adding energy to the old vibration.
function mode(ratio: number, decay: number, gain: number) {
  let x = 0, y = 0, c = 0, s = 0, level = 0
  return {
    tune(root: number, body: number, rate: number) {
      const a = Math.PI * 2 * Math.min(0.4, root * ratio / rate)
      // With no new drive, y + ix is multiplied by r·exp(ia). Its magnitude drops
      // by r per frame and its phase advances by a radians. Retuning changes that
      // next rotation while keeping the current vibration.
      const radius = Math.exp(-1 / (rate * decay * (0.3 + body)))
      c = radius * Math.cos(a)
      s = radius * Math.sin(a)
      level = body * gain
    },
    sample(drive: number) {
      const v = y + level * drive
      y = c * v - s * x
      x = c * x + s * v
      return x
    },
    clear() { x = y = 0 },
  }
}

function chamber(rate: number, frames: number) {
  const taps = new Float32Array(frames + Math.ceil(0.016 * rate))
  const impulses = new Float32Array(frames)
  const air = mode(2, 0.019, 0.17)
  const wall = mode(5.27, 0.012, 0.23)
  const rim = mode(11.43, 0.006, 0.15)
  return {
    taps, impulses,
    sound(root: number, body: number, output: Float32Array, start: number) {
      air.tune(root, body, rate)
      wall.tune(root, body, rate)
      rim.tune(root, body, rate)
      let peak = 0
      for (let i = 0; i < frames; i++) {
        const hit = impulses[i] ?? 0
        const value = (taps[i] ?? 0) + air.sample(hit) + wall.sample(hit) + rim.sample(hit)
        const sample = value / (1 + 1.5 * Math.abs(value))
        output[start + i] = sample
        peak = Math.max(peak, Math.abs(sample))
      }
      taps.copyWithin(0, frames).fill(0, taps.length - frames)
      impulses.fill(0)
      return peak
    },
    clear() {
      taps.fill(0)
      impulses.fill(0)
      air.clear()
      wall.clear()
      rim.clear()
    },
  }
}

/** A packet spans eight milliseconds of rolling motion. Only pin and cap
 * contacts inject energy. The gritty attack, short rebound and three tube
 * modes are synthesized together, regardless of how many beads are moving. */
export function rainmakerKernel(rate: number) {
  const frames = Math.round(rate * 0.008)
  const bed = new RainBed()
  const left = chamber(rate, frames)
  const right = chamber(rate, frames)
  // The original taps were voiced at 48 kHz. White noise at twice the
  // sample rate has half the power per Hz at the same sample amplitude.
  const reference = 48000
  const density = Math.sqrt(rate / reference)
  const anchor = Math.min(8000, rate / 4)
  const ratio = Math.sin(Math.PI * anchor / reference) / Math.sin(Math.PI * anchor / rate)
  let seed = 3253, hardness = 0, width = 0, tail = 0, smoothing = 0
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  function strike(fraction: number, x: number, speed: number, cap: boolean) {
    // At 48 kHz one motion step spans 384 samples. A pin crossing a quarter of the
    // way through excites sample 96. An exact end hit belongs to sample 383 in
    // this packet.
    const index = Math.min(frames - 1, Math.floor(fraction * frames))
    const pan = Math.PI / 4 * (1 + width * (2 * x - 1))
    const force = (random() < 0.5 ? -1 : 1) * (0.046 + random() * 0.14) * Math.sqrt(speed)
    const l = force * Math.cos(pan), r = force * Math.sin(pan)
    left.impulses[index] = (left.impulses[index] ?? 0) + l
    right.impulses[index] = (right.impulses[index] ?? 0) + r
    const hz = (cap ? 670 : 1500) * (0.78 + random() * 0.86) * (1 + 2.9 * hardness)
    const w = Math.PI * 2 * Math.min(0.4, hz / rate)
    const length = Math.round(rate * (0.004 + random() * 0.006))
    const delay = Math.round(rate * (0.001 + random() * 0.003))
    const bounce = hardness * random() * 0.64
    // The tick loses five exponential time constants over its chosen length. The
    // two-sample recurrence below advances its sinusoid using one cosine per impact.
    // The delayed copy adds a weaker bounce to the same stereo position.
    const decay = Math.exp(-5 / length)
    const step = 2 * Math.cos(w)
    let a = Math.sin(w), b = 0, envelope = 1, noise = 0
    for (let i = index; i < index + length; i++) {
      noise += smoothing * (density * (2 * random() - 1) - noise)
      const tick = envelope * (noise + 0.63 * a)
      left.taps[i] = (left.taps[i] ?? 0) + l * tick
      right.taps[i] = (right.taps[i] ?? 0) + r * tick
      left.taps[i + delay] = (left.taps[i + delay] ?? 0) + l * bounce * tick
      right.taps[i + delay] = (right.taps[i + delay] ?? 0) + r * bounce * tick
      const next = step * a - b
      b = a
      a = next
      envelope *= decay
    }
    tail = 0.36
  }

  function clear() {
    left.clear()
    right.clear()
    tail = 0
  }

  function render(s: AudioDesign, l: Float32Array, r: Float32Array, start: number) {
    hardness = s.audioRainmakerRattle / 100
    // Match the brightness of the rattle at 8 kHz. For a one-pole
    // smoother, 1 / |H|² = 1 + 4(1-a) sin²(π f / rate) / a².
    const a = 0.22 + 0.67 * hardness
    // Equating the two responses gives (1−s)/s² = (1−a)·ratio²/a². This is the
    // positive root for s. At half Rattle, .555 at 48 kHz becomes .3478 at 96 kHz
    // with the same .63957 gain at 8 kHz.
    smoothing = rate === reference ? a : 2 / (1 + Math.sqrt(1 + 4 * (1 - a) * ratio ** 2 / (a * a)))
    width = s.audioRainmakerWidth / 100
    bed.step(s, s.audioTempo, frames / rate, strike)
    if (tail <= 0) return 0
    const body = s.audioRainmakerBody / 100
    const peak = Math.max(
      left.sound(s.audioRoot, body, l, start),
      right.sound(s.audioRoot, body, r, start),
    )
    tail -= frames / rate
    if (tail <= 0) clear()
    return peak
  }
  return { bed, render, frames, clear }
}
