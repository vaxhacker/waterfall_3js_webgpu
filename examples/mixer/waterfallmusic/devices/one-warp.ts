import type { Patch } from '@waterfallmusic/sdk/devices/types'
import { warpSearch } from '@waterfallmusic/sdk/devices/warp-simd'

// All positions below are measured from the first playable frame. Both
// channels take the same path through the recording, including during a splice.
interface Cursor {
  warp: WarpReader | undefined
  lo: number
  hi: number
  len: number
  reverse: boolean
  mode: 'sample' | 'loop' | 'wave'
  returning: boolean
  loopStart: number
  loopEnd: number
  seam: number
  pos: number
  speed: number
}

const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))

// A lag search compares the same 48 source frames with up to 512
// different shifts. Each search fills this scratch space before reading it
// and completes synchronously, even when several pads share the module.
// Only indices are shared. No voice keeps a reference to another's audio.
const probeFrames = new Float64Array(48)

// Tabulate the windowed sinc once. For a fast read, scale the kernel in
// source frames and apply it before decimating, including fractional strides.
const resolution = 256
const radius = 2.25
const taps = Float32Array.from({ length: radius * resolution + 2 }, (_, i) => {
  const t = i / resolution
  const x = Math.PI * 0.84 * t
  return i ? (Math.sin(x) / x) * (0.5 + 0.5 * Math.cos((Math.PI * t) / radius)) : 1
})

function interpolate(data: Float32Array, i: number, j: number, fraction: number) {
  return data[i]! + (data[j]! - data[i]!) * fraction
}

function linear(data: Float32Array, x: number, last: number) {
  const i = Math.floor(x)
  return interpolate(data, i, Math.min(i + 1, last), x - i)
}

// Share filtered levels of a loaded recording across voices. Every
// half-rate frame covers source frames 2i through 2i + 3. The binomial
// low-pass has a third-order zero at the old Nyquist frequency.
const halves = new WeakMap<Float32Array, Float32Array>()

// Repeated pad strikes create separate readers over a single recording.
// The pad processor owns its structured clone for the life of the sound.
// Keep that channel's low-pass levels across strikes. Do not key by pad
// number, since a new sound can replace the same pad while a tail rings.
const privateSamples = new WeakSet<Float32Array>()
export function retainPadLevels(channel: Float32Array) {
  // A SharedArrayBuffer can still be changed by the sender.
  if (channel.buffer instanceof ArrayBuffer) privateSamples.add(channel)
}

// A host may refill the same channel buffers before loading a new recording.
// Dropping the first link also releases its whole chain of lower rates.
export function resetSampleLevels(audio: readonly Float32Array[]) {
  for (const channel of audio) if (!privateSamples.has(channel)) halves.delete(channel)
}

function halfRate(data: Float32Array) {
  const cached = halves.get(data)
  if (cached) return cached
  const out = new Float32Array(Math.floor(data.length / 2) - 1)
  for (let i = 0; i < out.length; i++) {
    const j = 2 * i
    out[i] = (data[j]! + 3 * (data[j + 1]! + data[j + 2]!) + data[j + 3]!) / 8
  }
  halves.set(data, out)
  return out
}

export function readSample(data: Float32Array, x: number, first: number, last: number, speed: number) {
  // Keep the original reader through a 2:1 stride, then ease the low-pass
  // in over half a frame of stride. Never draw from outside a trim or loop.
  if (speed <= 2) return linear(data, x, last)
  // Bound the final convolution to 73 frames. Use only bins whose whole
  // support fits between the current edges, including on reverse reads.
  while (speed > 16 && last - first >= 32) {
    data = halfRate(data)
    first = Math.ceil(first / 2)
    last = Math.floor((last - 3) / 2)
    x = (x - 1.5) / 2
    speed /= 2
  }
  const span = radius * speed
  const start = Math.max(first, Math.ceil(x - span))
  const end = Math.min(last, Math.floor(x + span))
  const step = resolution / speed
  let sum = 0,
    weight = 0
  for (let i = start; i <= end; i++) {
    const t = Math.abs(i - x) * step
    const j = t | 0
    const w = taps[j]! + (taps[j + 1]! - taps[j]!) * (t - j)
    sum += data[i]! * w
    weight += w
  }
  const filtered = sum / weight
  if (speed >= 2.5) return filtered
  const center = linear(data, x, last)
  return center + (filtered - center) * (2 * (speed - 2))
}

export function beatFrames(p: Patch, rate: number, tempo: number) {
  return Math.max(1, Math.round((rate * 60 * p.warpBeats!) / tempo))
}

// A single fixed-size pool for all the creative algorithms. The first
// grain starts at its peak. Every later grain enters and exits at zero.
// All positions are shared by L and R, including the randomized offsets.
class Windows {
  readonly position = new Float64Array(8)
  readonly pitch = new Float64Array(8)
  readonly age = new Int32Array(8).fill(-1)
  readonly hop: number
  readonly count: number
  readonly gate: number
  readonly repeats: number
  readonly spray: number
  readonly drift: number
  readonly mix: number
  offset = 0
  slice = 0
  index = 0
  private seed = 263167

  constructor(p: Patch, rate: number, sourceRate: number) {
    this.count = p.warpStyle === 4 ? p.warpDensity! : 2
    this.hop = Math.max(1, Math.round((rate * p.grainMs!) / (1000 * this.count)))
    this.gate = p.warpGate! / 100
    this.repeats = p.warpRepeats!
    this.spray = (sourceRate * p.warpSpray!) / 1000
    this.drift = p.warpDrift! / 1200
    this.mix = p.warpReverse! / 100
  }

  resume(old: Windows) {
    this.position.set(old.position)
    this.pitch.set(old.pitch)
    this.age.set(old.age)
    this.offset = old.offset
    this.slice = old.slice
    this.index = old.index
    this.seed = old.seed
  }

  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 2147483648 - 1
  }
}

/** Overlapping grains travel at the instantaneous pitch. A separate
 * output clock places the peaks of their windows along the source. Keeping
 * that clock in output frames avoids drift at marker and loop boundaries. */
export class WarpReader {
  left = 0
  right = 0
  edge = 1
  private stride = 1
  private readonly l: Float32Array
  private readonly r: Float32Array
  private readonly origin: number
  private readonly direction: number
  private readonly frames: number
  private readonly len: number
  private readonly marker: number
  private readonly target: number
  private readonly style: number
  private period: number
  private analyseAt = 0
  private readonly window: number
  private readonly ramp: number
  private readonly ping: boolean
  private readonly begin: number
  private readonly start: number
  private readonly end: number
  private readonly span: number
  private readonly endTime: number
  private readonly spanTime: number
  private readonly seam: number
  private looping: boolean
  private time = 0
  private a = 0
  private b = 0
  private age = 0
  private hop = 0
  private onset = -Infinity
  private onsetTime = -Infinity
  private floor = 0
  private readonly guard: number
  private readonly sensitivity: number
  private readonly quality: number
  private readonly search: ReturnType<typeof warpSearch> | undefined
  private readonly windows: Windows | undefined
  private previous: WarpReader | undefined
  private fade = 0
  private readonly fadeLength: number

  constructor(
    v: Cursor,
    l: Float32Array,
    r: Float32Array,
    p: Patch,
    rate: number,
    sourceRate: number,
    tempo: number,
    sourceHz: number,
  ) {
    this.l = l
    this.r = r
    this.origin = v.reverse ? v.hi - 1 : v.lo
    this.direction = v.reverse ? -1 : 1
    this.len = v.len
    this.frames =
      p.warp === 1 || p.warp === 4
        ? Math.max(1, Math.round((v.len * rate * (p.warp === 4 ? p.warpRatio! / 100 : 1)) / sourceRate))
        : beatFrames(p, rate, tempo)
    this.marker = (v.len * p.warpAnchor!) / 100
    this.target = (this.frames * p.warpTarget!) / 100
    this.style = p.warpStyle!
    this.period = sourceRate / sourceHz
    this.windows = this.style >= 3 ? new Windows(p, rate, sourceRate) : undefined
    this.quality = p.warpQuality!
    // Retrig and the windowed styles do not search. The explicit quality
    // switch controls alignment for classic styles, never module readiness.
    this.search = !this.windows && this.quality ? warpSearch() : undefined
    const protection = p.warpProtect! / 50
    this.sensitivity = protection ? 8 / protection ** 2 : Infinity
    this.guard = Math.round(sourceRate * (this.style === 2 ? 0.008 : 0.004) * protection)
    this.fadeLength = Math.max(1, Math.round(rate * 0.005))
    this.window = (rate * p.grainMs!) / 2000
    this.ramp = Math.min(0.002 * rate, 0.3 * this.frames)
    this.looping = v.mode === 'loop'
    this.ping = !!p.pingPong
    this.seam = this.ping ? 0 : v.seam
    // Keep the integer source frame. Subtracting a fractional crossfade
    // from the splice position can leave a non-integer typed array index.
    this.begin = v.loopStart
    this.start = this.begin + this.seam
    this.end = v.loopEnd - (this.ping ? 1 : 0)
    this.span = this.end - this.start
    this.endTime = this.at(this.end)
    this.spanTime = this.endTime - this.at(this.start)
    this.seek(v)
    // A tempo or marker edit re-times the transport without resetting
    // either audible read head in the middle of its window.
    const previous = v.warp
    // On Play tail, begin at the folded playhead. Let the old loop finish
    // its splice and phase out its still-running grains in loop coordinates.
    if (previous?.looping && !this.looping) {
      this.fadeFrom(previous)
      return
    }
    if (previous && this.looping === previous.looping && this.ping === previous.ping) {
      this.time = this.timeAt(previous.distance(previous.time))
      // A clock edit must not re-trigger a pulse or re-seed the cloud.
      const old = previous.windows
      if (
        this.windows &&
        old &&
        this.style === previous.style &&
        this.windows.hop === old.hop &&
        this.windows.count === old.count
      ) {
        this.windows.resume(old)
        // Moving the timing markers keeps the running windows. Preserve
        // any earlier grain change's fade too. Restarting it on each
        // movement would eventually drop a still-audible older head.
        if (
          (this.style !== 3 || this.windows.gate === old.gate) &&
          (this.style !== 5 || this.windows.mix === old.mix)
        ) {
          this.previous = previous.previous
          this.fade = previous.fade
          return
        }
      }
      // Crossfade engine changes and fresh window schedules at the same
      // source position. Never retain an unbounded chain on a slider drag.
      if (this.windows || previous.windows) {
        this.fadeFrom(previous)
        return
      }
      this.a = previous.a
      this.b = previous.b
      // If a marker moves in the same block as key-up, the previous
      // loop is still audible. Finish that fade on the retimed head.
      this.previous = previous.previous
      this.fade = previous.fade
      this.age = previous.age
      this.hop = previous.hop
      this.period = previous.period
      // Moving a marker should not start a new pitch search on every edit.
      this.analyseAt = this.time + Math.max(0, previous.analyseAt - previous.time)
      this.floor = this.guard ? previous.floor : 0
      if (this.hop > 0) this.detect(this.hop * v.speed)
    }
  }

  private fadeFrom(previous: WarpReader) {
    // A new grain schedule and Play tail can arrive in either order.
    // Skip an unheard intermediate head, otherwise let the in-progress
    // fade finish. Bound a rapid series of edits to three readers.
    if (previous.previous && previous.fade === previous.fadeLength) previous = previous.previous
    if (previous.previous) previous.previous.previous = undefined
    this.previous = previous
    this.fade = this.fadeLength
  }

  // A single interior marker gives two linear segments with a common endpoint.
  private at(source: number) {
    return source <= this.marker
      ? (source * this.target) / this.marker
      : this.target + ((source - this.marker) * (this.frames - this.target)) / (this.len - this.marker)
  }
  private source(t: number) {
    if (t >= this.frames) return this.len
    return t <= this.target
      ? (t * this.marker) / this.target
      : this.marker + ((t - this.target) * (this.len - this.marker)) / (this.frames - this.target)
  }
  private seek(v: Cursor) {
    this.time = this.at(v.pos)
    this.a = this.b = v.pos
    if (this.looping && this.ping && v.returning) {
      this.time = 2 * this.endTime - this.time
      this.a = this.b = 2 * this.end - v.pos
    }
    this.onset = this.onsetTime = -Infinity
    this.floor = 0
    this.hop = this.age = 0
  }

  // Represent repeated travel as a monotonic distance. Grains may straddle
  // a wrap or reflection, but never interpolate across an excluded boundary.
  private distance(t: number) {
    if (!this.looping || t < this.endTime) return this.source(t)
    const cycles = Math.floor((t - this.endTime) / this.spanTime)
    const local = t - this.endTime - cycles * this.spanTime
    const base = this.end + cycles * this.span
    return this.ping && cycles % 2 === 0
      ? base + this.end - this.source(this.endTime - local)
      : base + this.source(this.endTime - this.spanTime + local) - this.start
  }
  // Inverse of distance(), used to locate transients on repeated passes.
  private timeAt(x: number) {
    if (!this.looping || x < this.end) return this.at(x)
    const cycles = Math.floor((x - this.end) / this.span)
    const local = x - this.end - cycles * this.span
    const base = this.endTime + cycles * this.spanTime
    return this.ping && cycles % 2 === 0
      ? base + this.endTime - this.at(this.end - local)
      : base + this.at(this.start + local) - this.at(this.start)
  }
  private fold(x: number) {
    if (!this.looping || x < this.end) return x
    if (!this.ping) return this.start + ((x - this.end) % this.span)
    const local = (x - this.end) % (2 * this.span)
    return this.start + Math.abs(this.span - local)
  }
  private read(x: number) {
    const pos = this.fold(x)
    const stop = (this.looping ? this.end + (this.ping ? 1 : 0) : this.len) - 1
    const frame = clamp(pos, 0, stop)
    // Once the loop has come round, a fast read must not draw on the recording
    // before its start. On the way there that part has just been heard.
    const begin = this.begin
    const near = this.looping && x >= this.end ? begin : 0
    const back = this.direction < 0
    const first = this.origin + (back ? -stop : near)
    const last = this.origin + (back ? -near : stop)
    const x0 = this.origin + frame * this.direction
    this.left = readSample(this.l, x0, first, last, this.stride)
    this.right = this.l === this.r ? this.left : readSample(this.r, x0, first, last, this.stride)
    if (this.looping && this.seam > 0 && pos >= this.end - this.seam) {
      const offset = pos - (this.end - this.seam)
      const y = this.origin + (begin + offset) * this.direction
      // The second head is always at the start of the loop, on the first lap too.
      const from = back ? first : this.origin + begin
      const to = back ? this.origin - begin : last
      this.left += ((readSample(this.l, y, from, to, this.stride) - this.left) * offset) / this.seam
      this.right =
        this.l === this.r
          ? this.left
          : this.right + ((readSample(this.r, y, from, to, this.stride) - this.right) * offset) / this.seam
    }
  }

  private difference(a: number, b: number, step: number) {
    return this.search!.difference(this.l, this.r, this.origin, this.direction, a, b, step)
  }

  // Key mapping and source pitch can differ. Analyze a short stereo
  // window occasionally. Ignore the near-zero lag minimum and refine the first
  // repeated shape to fractional-sample accuracy. Keep the prior on noise.
  private analyse() {
    const end = this.looping ? this.end : this.len
    const width = Math.min(4096, end)
    const maxLag = Math.floor(width / 2)
    this.analyseAt = this.time + Math.max(8192, 8 * this.hop)
    if (maxLag < 32) return
    const start = clamp(Math.round(this.fold(this.a)) - Math.floor(width / 4), 0, end - width)
    // Rebuild the indices for this trim and direction each time. Keep
    // the original stagger and summation order for ties between periods.
    const step = (width - maxLag - 1) / probeFrames.length
    for (let i = 0; i < probeFrames.length; i++) {
      const n = start + Math.floor((i + ((i * 13) % 19) / 19) * step)
      probeFrames[i] = this.origin + n * this.direction
    }
    const search = this.search!
    const distances = search.pitch(this.l, this.r, this.origin, this.direction, start, width, probeFrames)
    let prior = 0,
      mid = distances(4)
    let lag = 0,
      best = 0.18
    for (let i = 8; i <= maxLag; i += 4) {
      const next = distances(i)
      if (mid < prior && mid <= next && mid < best) {
        best = mid
        lag = i - 4
        if (mid < 0.02) break
      }
      prior = mid
      mid = next
    }
    if (!lag) return
    const center = lag
    const fine = search.refine(center)
    for (let i = Math.max(3, center - 3); i <= center + 3; i++) {
      const score = fine[i - center + 4]!
      if (score < best) {
        best = score
        lag = i
      }
    }
    const index = lag - center + 4
    const l = fine[index - 1]!,
      r = index < 7 ? fine[index + 1]! : search.pitchAt(lag + 1)
    const curvature = l + r - 2 * best
    if (curvature <= 1e-10) return
    const measured = lag + clamp((0.5 * (l - r)) / curvature, -0.5, 0.5)
    if (Math.abs(measured - this.period) > 0.005) this.period = measured
  }

  private align(ideal: number, max: number, travel: number) {
    const a = this.a
    const exact = clamp(ideal, this.floor, max)
    if (Math.abs(a - exact) < 1e-7) return exact
    // Start with the source period. Refine a poor estimate against nearby
    // waveforms so an imperfect root tag need not spoil the overlap.
    const first = Math.ceil((this.floor - a) / this.period)
    const last = Math.floor((max - a) / this.period)
    const periodMatch =
      first > last ? exact : a + clamp(Math.round((exact - a) / this.period), first, last) * this.period
    const end = this.looping ? this.end : this.len
    const radius = Math.min(1024, Math.ceil(this.period * 0.65))
    if (a < 0 || a >= end || exact >= end || radius < 2) return periodMatch
    const width = Math.min(travel, Math.max(32, this.period), end - a - 1, end - exact - 1)
    if (width < 12) return periodMatch
    const step = width / 16
    const lo = Math.max(this.floor, Math.floor(exact) - radius)
    const hi = Math.min(max, end - width - 1, Math.ceil(exact) + radius)
    if (hi < lo) return periodMatch
    let best = periodMatch
    let score = best >= 0 && best <= end - width - 1 ? this.difference(a, best, step) : Infinity
    if (score < 0.002) return best
    const probes = this.quality === 2 ? 128 : 48
    const stride = Math.max(1, Math.floor((hi - lo) / probes))
    const pairs = Math.floor((Math.floor((hi - lo) / stride) + 1) / 2)
    const scores = this.search!.splice(
      this.l,
      this.r,
      this.origin,
      this.direction,
      a,
      step,
      lo,
      stride,
      pairs,
      hi,
    )
    for (let pos = lo, index = 0; pos <= hi; pos += stride, index++) {
      const difference = scores ? scores[index]! : this.difference(a, pos, step)
      const value = difference + 0.003 * ((pos - exact) / radius) ** 2
      if (value < score) {
        score = value
        best = pos
      }
    }
    // At unit stride every integral candidate has already been compared.
    if (stride === 1 && Number.isInteger(lo) && Number.isInteger(best)) return best
    const from = Math.max(lo, best - stride)
    const to = Math.min(hi, best + stride)
    const fine = scores && this.search!.spliceNeighbors(from, to)
    for (let pos = from, index = 0; pos <= to; pos++, index++) {
      const difference = fine ? fine[index]! : this.difference(a, pos, step)
      const value = difference + 0.003 * ((pos - exact) / radius) ** 2
      if (value < score) {
        score = value
        best = pos
      }
    }
    return best
  }

  // Detect a sharp rise from a quiet passage over the area traversed by
  // both grains and by the clock. An onset is played once, at its mapped
  // time. This also captures hits between grains on a compressed passage.
  private detect(travel: number) {
    const here = this.distance(this.time)
    const there = this.distance(this.time + this.hop)
    const margin = this.guard
    const begin = Math.max(0, Math.floor(Math.min(here, this.a, this.b)) - margin)
    const end = Math.min(
      this.looping ? Infinity : this.len,
      Math.ceil(Math.max(there, this.a + travel, this.b + travel)) + margin,
    )
    this.onsetTime = -Infinity
    if (!this.guard || begin >= end || this.len < 32 || (this.looping && this.span < 64)) return
    const budget = Math.min(8192, Math.max(32, this.hop * (4 << this.quality)))
    const stride = Math.max(1, Math.ceil((end - begin) / budget))
    let envelope = 0
    let distance = Infinity
    let attack = -Infinity
    let when = -Infinity
    for (let n = Math.max(0, begin - 96); n < end; n += stride) {
      const i = this.origin + Math.floor(this.fold(n)) * this.direction
      const peak = Math.max(Math.abs(this.l[i]!), Math.abs(this.r[i]!))
      if (n >= begin && n >= this.floor && peak > 0.004 && peak > envelope * this.sensitivity) {
        const time = Math.round(this.timeAt(n) - this.time) + this.time
        const d = Math.abs(time - (this.time + this.hop * 0.5))
        if (d < distance && time >= this.time) {
          distance = d
          attack = n
          when = time
        }
      }
      envelope = Math.max(peak, envelope * 0.995)
    }
    this.onset = attack
    this.onsetTime = when
  }

  private splice(speed: number) {
    if (this.hop) this.a = this.b
    // Beats favors attack timing. Texture uses a longer overlap to
    // smooth out changes in material with no strong fundamental.
    const size = this.window * (this.style === 2 ? 0.25 : this.style === 1 ? 1.25 : 1)
    // A very short pitched trim can run out inside a grain. Reflect the
    // overshoot instead of running alignment and onset analysis every frame.
    this.hop = Math.max(
      1,
      Math.round(this.looping ? size : Math.min(size, Math.max(32, this.len / (4 * speed)))),
    )
    this.age = 0
    const travel = this.hop * speed
    const peakTime = Math.min(this.looping ? Infinity : this.frames, this.time + this.hop)
    const ideal = this.distance(peakTime) - (peakTime - this.time) * speed
    if (Math.abs(ideal - this.a) < 1e-7) {
      this.b = this.a
      this.onset = this.onsetTime = -Infinity
      return
    }
    const max = this.looping ? Infinity : Math.max(this.floor, this.len - 2 * travel)
    if (this.quality && this.time >= this.analyseAt) this.analyse()
    this.b = this.quality ? this.align(ideal, max, travel) : clamp(ideal, this.floor, max)
    this.detect(travel)
  }

  private grain(x: number) {
    // Keep the next transient out of grains that run ahead of the clock.
    if (this.time < this.onsetTime && x > this.onset - 1) {
      this.left = this.right = 0
    } else this.windowRead(x)
  }

  // An extreme pitch or a very short trim can exhaust the source inside
  // one window. Reflect the overshoot instead of holding a DC end sample.
  private windowRead(x: number) {
    const last = this.len - 1
    if (!this.looping && last > 0 && (x < 0 || x > last))
      x = last - Math.abs(last - (Math.abs(x) % (2 * last)))
    if (!this.looping && this.stride <= 2 && last > 0) {
      // windowRead has already reflected this position into the trim. The
      // two channels share a frame pair and exactly the same fraction.
      const pos = this.origin + x * this.direction
      const i = Math.floor(pos)
      const j = Math.min(i + 1, this.direction < 0 ? this.origin : this.origin + last)
      const fraction = pos - i
      this.left = interpolate(this.l, i, j, fraction)
      this.right = this.l === this.r ? this.left : interpolate(this.r, i, j, fraction)
      return
    }
    this.read(x)
  }

  // Retrig holds one source slice for N pulses, then catches up with
  // the clock. Taper both edges of the gate to avoid switching clicks.
  private retrig(w: Windows, speed: number) {
    if (!w.offset) {
      if (w.index % w.repeats === 0) w.slice = this.distance(this.time)
      w.position[0] = w.slice
      w.index++
    }
    const open = w.hop * 2 * w.gate
    const edge = Math.min(open / 2, this.fadeLength / 4)
    const gain = clamp(Math.min(w.offset, open - w.offset) / edge, 0, 1)
    this.windowRead(w.position[0]!)
    this.left *= gain
    this.right *= gain
    w.position[0] = w.position[0]! + speed
    w.offset = (w.offset + 1) % (2 * w.hop)
  }

  // Cloud scatters overlapping grains in time and pitch. Mirror plays
  // each centered window in both directions and blends the two paths.
  private overlap(w: Windows, speed: number) {
    const mirror = this.style === 5
    const size = w.hop * w.count
    const half = Math.floor(size / 2)
    // Open the first two grains together. One alone would stop just as the next
    // begins at zero, and the level correction would turn that into a click.
    for (let n = w.offset ? 0 : w.index ? 1 : 2; n > 0; n--) {
      const slot = w.index % w.count
      const lead = w.index ? half : 0
      const pitch = mirror || !w.index ? 1 : 2 ** (w.random() * w.drift)
      const spread = mirror || !w.index ? 0 : w.random() * w.spray
      const center = this.distance(this.time + lead) + spread
      const start = center - lead * speed * pitch
      w.position[slot] = this.looping
        ? Math.max(0, start)
        : clamp(start, 0, Math.max(0, this.len - (half + lead) * speed * pitch))
      w.pitch[slot] = pitch
      w.age[slot] = half - lead
      w.index++
    }
    w.offset = (w.offset + 1) % w.hop
    let left = 0,
      right = 0,
      sum = 0
    for (let i = 0; i < w.count; i++) {
      const age = w.age[i]!
      if (age < 0 || age >= size) continue
      const u = 1 - Math.abs((2 * age) / size - 1)
      const weight = u * u * (3 - 2 * u)
      const pos = w.position[i]!
      this.windowRead(pos)
      if (mirror) {
        const l = this.left,
          r = this.right
        this.windowRead(pos + (size - 2 * age) * speed)
        this.left = l + (this.left - l) * w.mix
        this.right = r + (this.right - r) * w.mix
      }
      left += this.left * weight
      right += this.right * weight
      sum += weight
      w.position[i] = pos + speed * w.pitch[i]!
      w.age[i] = age + 1
    }
    this.left = left / Math.max(1e-8, sum)
    this.right = right / Math.max(1e-8, sum)
  }

  private classic(speed: number) {
    if (this.age === this.hop) this.splice(speed)
    if (this.time === this.onsetTime) {
      // Play the edge directly at the requested pitch, then allow new
      // grains to revisit the body without duplicating the transient.
      this.a = this.b = this.onset
      this.floor =
        this.onset + Math.min(this.guard, (this.looping ? this.span : this.len - this.onset) * 0.25)
      this.age = 0
    }
    this.grain(this.a)
    if (this.a !== this.b) {
      const a = this.left,
        b = this.right
      this.grain(this.b)
      const f = 0.5 - 0.5 * Math.cos((Math.PI * this.age) / this.hop)
      this.left = a + (this.left - a) * f
      this.right = b + (this.right - b) * f
    }

    this.a += speed
    this.b += speed
    this.age++
  }

  private tick(speed: number) {
    this.stride = speed
    if (!this.windows) this.classic(speed)
    else if (this.style === 3) this.retrig(this.windows, speed)
    else this.overlap(this.windows, speed)
    if (!this.looping && this.time > this.frames - this.ramp)
      this.edge = Math.max(0, (this.frames - this.time) / this.ramp)
    this.time++
  }

  // The loop clock may have gone around many times. Play tail starts
  // at the folded position on this pass, measured in output frames.
  tailFrames(position: number) {
    return this.frames - this.at(position)
  }

  // Measured on the output clock. A marker can change the rate of travel
  // through the last part of a slice without changing its end time.
  get remaining() {
    return this.frames - this.time
  }

  private mixHeads(speed: number) {
    this.tick(speed)
    if (this.previous) {
      this.previous.mixHeads(speed)
      const mix = this.fade / this.fadeLength
      this.left += (this.previous.left - this.left) * mix
      this.right += (this.previous.right - this.right) * mix
      if (!--this.fade) this.previous = undefined
    }
  }

  // A voice with a filter applies the trim fade after the filter instead.
  process(v: Cursor, deferEdge = false) {
    if (this.looping && v.mode !== 'loop') {
      this.looping = false
      this.seek(v)
    }
    this.mixHeads(v.speed)
    if (!deferEdge) {
      this.left *= this.edge
      this.right *= this.edge
    }
    const next = this.distance(this.time)
    v.pos = this.fold(next)
    v.returning =
      this.looping && this.ping && next >= this.end && (next - this.end) % (2 * this.span) < this.span
  }
}
