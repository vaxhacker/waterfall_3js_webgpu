import type { Patch } from '@waterfallmusic/sdk/devices/types'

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

export function beatFrames(p: Patch, rate: number, tempo: number) {
  return Math.max(1, Math.round((rate * 60 * p.warpBeats!) / tempo))
}

/** Two overlapping grains travel at the instantaneous pitch. A separate
 * output clock places the peaks of their windows along the source. Keeping
 * that clock in output frames avoids drift at marker and loop boundaries. */
export class WarpReader {
  left = 0
  right = 0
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
      p.warp === 1 ? Math.max(1, Math.round((v.len * rate) / sourceRate)) : beatFrames(p, rate, tempo)
    this.marker = (v.len * p.warpAnchor!) / 100
    this.target = (this.frames * p.warpTarget!) / 100
    this.style = p.warpStyle!
    this.period = sourceRate / sourceHz
    this.guard = Math.round(sourceRate * (this.style === 2 ? 0.008 : 0.004))
    this.window = (rate * p.grainMs!) / 2000
    this.ramp = Math.min(0.002 * rate, 0.3 * this.frames)
    this.looping = v.mode === 'loop'
    this.ping = !!p.pingPong
    this.seam = this.ping ? 0 : v.seam
    this.start = v.loopStart + this.seam
    this.end = v.loopEnd - (this.ping ? 1 : 0)
    this.span = this.end - this.start
    this.endTime = this.at(this.end)
    this.spanTime = this.endTime - this.at(this.start)
    this.seek(v)
    // A tempo or marker edit re-times the transport without resetting
    // either audible read head in the middle of its window.
    const previous = v.warp
    if (previous && this.looping === previous.looping && this.ping === previous.ping) {
      this.time = this.timeAt(previous.distance(previous.time))
      this.a = previous.a
      this.b = previous.b
      this.age = previous.age
      this.hop = previous.hop
      this.period = previous.period
      this.floor = previous.floor
      if (this.hop > 0) this.detect(this.hop * v.speed)
    }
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
    const i = Math.floor(frame)
    const j = this.origin + i * this.direction
    const k = i < stop ? j + this.direction : j
    const mix = frame - i
    this.left = this.l[j]! + (this.l[k]! - this.l[j]!) * mix
    this.right = this.r[j]! + (this.r[k]! - this.r[j]!) * mix
    if (this.looping && this.seam > 0 && pos >= this.end - this.seam) {
      const offset = pos - (this.end - this.seam)
      const other = this.start - this.seam + offset
      const n = Math.floor(other)
      const a = this.origin + n * this.direction
      const b = a + this.direction
      this.left += ((this.l[a]! + (this.l[b]! - this.l[a]!) * (other - n) - this.left) * offset) / this.seam
      this.right += ((this.r[a]! + (this.r[b]! - this.r[a]!) * (other - n) - this.right) * offset) / this.seam
    }
  }

  // Compare short stereo windows around the splice. The two signal powers
  // normalize the squared difference so quiet passages can still synchronize.
  private difference(a: number, b: number, step: number) {
    let error = 0,
      energy = 0
    for (let i = 0; i < 16; i++) {
      const x = this.origin + Math.floor(a + i * step) * this.direction
      const y = this.origin + Math.floor(b + i * step) * this.direction
      const l = this.l[x]!,
        r = this.r[x]!,
        u = this.l[y]!,
        v = this.r[y]!
      error += (l - u) ** 2 + (r - v) ** 2
      energy += l * l + r * r + u * u + v * v
    }
    return error / (energy + 1e-12)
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
    const step = (width - maxLag - 1) / 48
    const distance = (lag: number) => {
      let power = 0,
        error = 0
      for (let i = 0; i < 48; i++) {
        const n = start + Math.floor((i + ((i * 13) % 19) / 19) * step)
        const x = this.origin + n * this.direction
        const y = x + lag * this.direction
        const l = this.l[x]!,
          r = this.r[x]!,
          u = this.l[y]!,
          v = this.r[y]!
        power += l * l + r * r + u * u + v * v
        error += (l - u) ** 2 + (r - v) ** 2
      }
      return power < 1e-8 ? 1 : error / power
    }
    let prior = 0,
      mid = distance(4)
    let lag = 0,
      best = 0.18
    for (let i = 8; i <= maxLag; i += 4) {
      const next = distance(i)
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
    for (let i = Math.max(3, center - 3); i <= center + 3; i++) {
      const score = distance(i)
      if (score < best) {
        best = score
        lag = i
      }
    }
    const l = distance(lag - 1),
      r = distance(lag + 1)
    const curvature = l + r - 2 * best
    if (curvature <= 1e-10) return
    const measured = lag + clamp((0.5 * (l - r)) / curvature, -0.5, 0.5)
    if (Math.abs(measured - this.period) > 0.005) this.period = measured
  }

  private align(ideal: number, max: number, travel: number) {
    const a = this.a
    const exact = clamp(ideal, this.floor, max)
    if (Math.abs(a - exact) < 1e-7) return exact
    // Start with the catalog period. Refine a poor estimate against nearby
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
    const stride = Math.max(1, Math.floor((hi - lo) / 48))
    for (let pos = lo; pos <= hi; pos += stride) {
      const value = this.difference(a, pos, step) + 0.003 * ((pos - exact) / radius) ** 2
      if (value < score) {
        score = value
        best = pos
      }
    }
    const near = best
    for (let pos = Math.max(lo, near - stride); pos <= Math.min(hi, near + stride); pos++) {
      const value = this.difference(a, pos, step) + 0.003 * ((pos - exact) / radius) ** 2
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
    if (begin >= end || this.len < 32 || (this.looping && this.span < 64)) return
    const budget = Math.min(8192, Math.max(32, this.hop * 8))
    const stride = Math.max(1, Math.ceil((end - begin) / budget))
    let envelope = 0
    let distance = Infinity
    let attack = -Infinity
    let when = -Infinity
    for (let n = Math.max(0, begin - 96); n < end; n += stride) {
      const i = this.origin + Math.floor(this.fold(n)) * this.direction
      const peak = Math.max(Math.abs(this.l[i]!), Math.abs(this.r[i]!))
      if (n >= begin && n >= this.floor && peak > 0.004 && peak > envelope * 8) {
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
    this.hop = Math.max(1, Math.round(this.looping ? size : Math.min(size, this.len / (4 * speed))))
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
    if (this.time >= this.analyseAt) this.analyse()
    this.b = this.align(ideal, max, travel)
    this.detect(travel)
  }

  private grain(x: number) {
    // Keep the next transient out of grains that run ahead of the clock.
    if (this.time < this.onsetTime && x > this.onset - 1) {
      this.left = this.right = 0
    } else this.read(x)
  }

  process(v: Cursor) {
    if (this.looping && v.mode !== 'loop') {
      this.looping = false
      this.seek(v)
    }
    if (this.age === this.hop) this.splice(v.speed)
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

    if (!this.looping && this.time > this.frames - this.ramp) {
      const edge = (this.frames - this.time) / this.ramp
      this.left *= edge
      this.right *= edge
    }
    this.a += v.speed
    this.b += v.speed
    this.age++
    const next = this.distance(++this.time)
    v.pos = this.fold(next)
    v.returning =
      this.looping && this.ping && next >= this.end && (next - this.end) % (2 * this.span) < this.span
  }
}
