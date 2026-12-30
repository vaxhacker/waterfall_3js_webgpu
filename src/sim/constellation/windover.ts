import type { Dial, Frame, Module, Patch, Processor } from '@waterfallsim/studio/scene/constellation/types'

export const octaves = [10, 5, 4, 2, 1] as const
export const waveNames = ['Silk', 'Reed', 'Sine', 'Stored'] as const
export const knotCount = 8
export const cycleSize = 128
const periods = [8, 16, 32, 64] as const
const middle = 63.5
const tau = 2 * Math.PI
export type Point = { x: number; y: number }
export const period = (p: Patch) => periods[p.length!]!
export const bound = (value: number) => Math.round(Math.min(127, Math.max(0, value)) * 100) / 100

export function knot(p: Patch, i: number): Point {
  return { x: p['x' + i]!, y: p['y' + i]! }
}

// The two wheels offset the flight centre. Shrink the excursion close to
// either rail so each wheel can reach its endpoints without clipping a path.
function shift(place: number, center: number) {
  return center + (place - middle) * Math.min(center, 127 - center) / middle
}

export function flight(p: Patch, tick: number): Point {
  const phase = (tick / period(p) % 1 + 1) % 1 * knotCount
  const i = Math.floor(phase)
  const a = knot(p, i)
  const b = knot(p, (i + 1) % knotCount)
  const t = phase - i
  return {
    x: shift(a.x + (b.x - a.x) * t, p.cc1!),
    y: shift(a.y + (b.y - a.y) * t, p.cc6!),
  }
}

export function position(p: Patch, tick: number): Point {
  return p.loop ? flight(p, tick) : { x: p.cc1!, y: p.cc6! }
}

export function flyLoop(): Patch {
  return { loop: 1, cc1: middle, cc6: middle }
}

export function hold({ x, y }: Point): Patch {
  return { loop: 0, cc1: bound(x), cc6: bound(y) }
}

export function pin(index: number, point: Point): Patch {
  return {
    ...hold(point), ['x' + index]: bound(point.x), ['y' + index]: bound(point.y),
    slot: (index + 1) % knotCount,
  }
}

export function interval(p: Patch, y: number) {
  return 12 * (1 + (y / 127 - 0.5) * octaves[p.scale!]!)
}

export function target(p: Patch, tick: number, root: number, sampleRate: number) {
  const { x, y } = position(p, tick)
  const frequency = Math.min(sampleRate * 0.47, root * 2 ** (interval(p, y) / 12))
  return { frequency, gain: 0.58 * (x / 127) * (p.volume! / 127) }
}

/** Choose a rising zero crossing near the loudest excursion. Match it to
 * the next crossing with the most similar surrounding samples. */
export function extractCycle(samples: Float32Array): Patch {
  const length = samples.length
  if (length < 4) throw Error('Choose a longer sound.')
  let peak = 0
  for (let i = 1; i < length; i++) {
    if (Math.abs(samples[i]!) > Math.abs(samples[peak]!)) peak = i
  }
  if (!(Math.abs(samples[peak]!) > 1e-6)) throw Error('Choose a sound with a signal.')
  const crossings: number[] = []
  for (let i = Math.max(1, peak - 1024); i < Math.min(length, peak + 1024); i++) {
    if (samples[i - 1]! <= 0 && samples[i]! > 0) crossings.push(i)
  }
  // A one-shot or a single cycle may have no useful pair. Keep its peak.
  let start = Math.max(0, peak - 512)
  let width = Math.min(1024, length - start)
  let best = Infinity
  for (const a of crossings) {
    if (a > peak) break
    for (const b of crossings) {
      if (b <= peak || b - a < 12 || b - a > 1024) continue
      let error = 0
      let energy = 0
      const window = Math.min(48, a, length - b)
      for (let i = -window; i < window; i += 2) {
        const u = samples[a + i]!
        const v = samples[b + i]!
        error += (u - v) ** 2
        energy += u ** 2 + v ** 2
      }
      // Prefer the shortest accurate match over a multiple of the period.
      const score = error / (energy + 1e-12) + (b - a) / 8192
      if (score < best) {
        start = a
        width = b - a
        best = score
      }
    }
  }
  const table = Array.from({ length: cycleSize }, (_, i) => {
    const t = i * width / cycleSize
    const j = Math.floor(t)
    if (width <= cycleSize) {
      const a = samples[start + j]!
      return a + (samples[start + (j + 1) % width]! - a) * (t - j)
    }
    // Average the full interval when shrinking a cycle. Narrow transients
    // would otherwise disappear between sample positions.
    const end = (i + 1) * width / cycleSize
    let sum = 0
    for (let k = j; k < end; k++) {
      sum += samples[start + k]! * (Math.min(k + 1, end) - Math.max(k, t))
    }
    return sum / (end - t)
  })
  const mean = table.reduce((sum, x) => sum + x, 0) / cycleSize
  const scale = Math.max(...table.map(x => Math.abs(x - mean)))
  if (!(scale > 1e-6) || !Number.isFinite(scale)) throw Error('Choose a sound with a varying waveform.')
  const data: Patch = { wave: 3, loaded: 1 }
  table.forEach((v, i) => { data['w' + i] = Math.round((v - mean) * 32767 / scale) })
  return data
}

/** Select one channel to avoid cancelling opposite-polarity recordings. */
export function sampleWave(buffer: AudioBuffer): Patch {
  const frames = 5 * buffer.sampleRate
  let clip = buffer.getChannelData(0).subarray(0, frames)
  let strongest = 0
  for (let i = 0; i < buffer.numberOfChannels; i++) {
    const channel = buffer.getChannelData(i).subarray(0, frames)
    let energy = 0
    for (const v of channel) energy += v * v
    if (energy > strongest) {
      strongest = energy
      clip = channel
    }
  }
  return extractCycle(clip)
}

export function waveform(p: Patch) {
  return Array.from({ length: cycleSize }, (_, i) => {
    if (p.wave === 3 && p.loaded) return p['w' + i]! / 32767
    const t = tau * i / cycleSize
    if (p.wave === 0) return Math.sin(t) + 0.16 * Math.sin(2 * t) + 0.08 * Math.cos(3 * t)
    if (p.wave === 1) return Math.sin(t) + 0.45 * Math.sin(3 * t) + 0.17 * Math.sin(5 * t) + 0.09 * Math.sin(7 * t)
    return Math.sin(t)
  })
}

/** Real Fourier series with DC removed. A unit sum of harmonic magnitudes
 * bounds the peak even when Web Audio suppresses upper bands at high pitch. */
export function spectrum(p: Patch) {
  const table = waveform(p)
  const real = new Float32Array(cycleSize / 2)
  const imag = new Float32Array(real.length)
  let total = 0
  for (let k = 1; k < real.length; k++) {
    let a = 0
    let b = 0
    for (let i = 0; i < table.length; i++) {
      const t = tau * k * i / table.length
      a += table[i]! * Math.cos(t)
      b += table[i]! * Math.sin(t)
    }
    real[k] = a
    imag[k] = b
    total += Math.hypot(a, b)
  }
  if (total < 1e-6) {
    imag[1] = 1
  } else {
    for (let k = 1; k < real.length; k++) {
      real[k] = real[k]! / total
      imag[k] = imag[k]! / total
    }
  }
  return { real, imag }
}

function sameWave(a: Patch, b: Patch) {
  if (a.wave !== b.wave || a.loaded !== b.loaded) return false
  if (a.wave === 3) {
    for (let i = 0; i < cycleSize; i++) if (a['w' + i] !== b['w' + i]) return false
  }
  return true
}

export function createKite(ctx: BaseAudioContext, output: AudioNode): Processor {
  const carrier = ctx.createOscillator()
  const level = ctx.createGain()
  level.gain.value = 0
  carrier.connect(level).connect(output)
  let previous: Patch | undefined
  let previousRoot = 0
  let onset: number | undefined
  let closed = false
  const queue: Frame[] = []

  function timbre(p: Patch) {
    if (previous && sameWave(previous, p)) return
    const { real, imag } = spectrum(p)
    carrier.setPeriodicWave(ctx.createPeriodicWave(real, imag, { disableNormalization: true }))
  }

  function steer(p: Patch, tick: number, root: number, time: number) {
    const tone = target(p, tick, root, ctx.sampleRate)
    carrier.frequency.setTargetAtTime(tone.frequency, time, p.glide! / 1000)
    level.gain.setTargetAtTime(tone.gain, time, 0.009)
  }

  function schedule(p: Patch, frame: Frame, from: number) {
    const { step, seconds, time, root } = frame
    const slices = p.loop ? 8 : 1
    for (let i = 0; i < slices; i++) {
      const at = time + seconds * i / slices
      if (at >= from) steer(p, step + i / slices, root, at)
    }
  }

  function cancel(time: number) {
    level.gain.cancelScheduledValues(time)
    carrier.frequency.cancelScheduledValues(time)
  }

  function trim(time: number) {
    while (queue.length > 1 && queue[1]!.time <= time) queue.shift()
  }

  return {
    pulse(p, frame) {
      if (closed) return
      const time = Math.max(frame.time, ctx.currentTime)
      if (onset === undefined) {
        onset = time
        timbre(p)
        previous = p
        previousRoot = frame.root
        carrier.frequency.value = target(p, frame.step, frame.root, ctx.sampleRate).frequency
        carrier.start(time)
      }
      trim(ctx.currentTime)
      queue.push(frame)
      // A swung pulse can arrive before the last slices of the prior step.
      cancel(time)
      schedule(p, { ...frame, time }, time)
    },
    update(p, root) {
      if (closed || onset === undefined) return
      if (previous && previousRoot === root && (previous === p ||
        Object.keys(p).every(key => p[key] === previous![key]))) return
      timbre(p)
      previous = p
      previousRoot = root
      const now = Math.max(onset, ctx.currentTime)
      trim(now)
      cancel(now)
      // A hand move takes effect immediately, even with future pulses queued.
      // Refresh the remaining slices so the old loop cannot take control back.
      const current = queue[0]!
      const phase = Math.min(1, Math.max(0, (now - current.time) / current.seconds))
      steer(p, current.step + phase, root, now)
      if (!p.loop) return
      for (const frame of queue) {
        const at = Math.max(now, frame.time)
        if (at > now) cancel(at)
        schedule(p, frame === current ? { ...frame, root } : frame, now)
      }
    },
    close() {
      if (closed) return
      closed = true
      queue.length = 0
      if (onset !== undefined) carrier.stop()
      carrier.disconnect()
      level.disconnect()
    },
  }
}

function program(wave: number, scale: number, length: number, glide: number, volume: number, points: number[][]) {
  const p: Patch = { wave, scale, length, glide, volume, loop: 1, slot: 0, cc1: middle, cc6: middle, loaded: 0 }
  points.forEach((pair, i) => {
    p['x' + i] = pair[0]!
    p['y' + i] = pair[1]!
  })
  for (let i = 0; i < cycleSize; i++) p['w' + i] = 0
  return p
}

const initial = program(0, 3, 2, 34, 90, [
  [87, 82], [101, 104], [76, 95], [49, 68], [28, 53], [54, 48], [73, 61], [90, 63],
])

function dial(key: string, label: string, min: number, max: number, step: number, hidden = false): Dial {
  return { key, label, min, max, step, value: initial[key]!, hidden }
}

export const device: Module = {
  tone: ['volume', 'glide'],
  id: 'windover',
  title: 'Breezy Boardwalk',
  accent: '#ffbc83',
  kind: 'instrument',
  help: 'Drag the kite or use arrows to take over. Up raises pitch and right gets louder. Pick a knot, move it, then pin it. Fly loop replays the path.',
  dials: [
    { ...dial('scale', 'Scale', 0, 4, 1), choices: octaves.map(n => n === 1 ? '1 octave' : n + ' octaves') },
    dial('volume', 'Volume', 0, 127, 1),
    dial('cc6', 'Pitch · CC6', 0, 127, 0.01),
    dial('cc1', 'Swell · CC1', 0, 127, 0.01),
    { ...dial('glide', 'Glide', 3, 180, 1), unit: ' ms' },
    { ...dial('length', 'Loop length', 0, 3, 1), choices: ['½ bar', '1 bar', '2 bars', '4 bars'] },
    dial('loop', 'Fly loop', 0, 1, 1, true),
    dial('slot', 'Knot', 0, knotCount - 1, 1, true),
    dial('wave', 'Waveform', 0, waveNames.length - 1, 1, true),
    dial('loaded', 'Cycle stored', 0, 1, 1, true),
    ...Array.from({ length: knotCount }, (_, i) => [
      dial('x' + i, 'Knot ' + (i + 1) + ' swell', 0, 127, 0.01, true),
      dial('y' + i, 'Knot ' + (i + 1) + ' pitch', 0, 127, 0.01, true),
    ]).flat(),
    ...Array.from({ length: cycleSize }, (_, i) => dial('w' + i, 'Wave sample ' + (i + 1), -32767, 32767, 1, true)),
  ],
  presets: [
    { name: 'Skywriter', patch: program(2, 4, 1, 18, 78, [
      [52, 38], [97, 63], [65, 110], [31, 83], [50, 45], [83, 30], [112, 68], [84, 97],
    ]) },
    { name: 'Steam whistle', patch: program(1, 2, 0, 14, 80, [
      [8, 54], [114, 63], [97, 63], [7, 57], [10, 52], [105, 68], [85, 67], [37, 60],
    ]) },
    { name: 'Fog bank', patch: program(0, 1, 3, 126, 106, [
      [93, 50], [112, 41], [60, 37], [27, 46], [55, 58], [86, 63], [48, 69], [14, 60],
    ]) },
  ],
  create: createKite,
}
