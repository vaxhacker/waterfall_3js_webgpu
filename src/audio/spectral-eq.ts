import { fourier, workletFourier } from '@waterfallsim/sdk/audio/fourier'

export const spectralProcessor = 'cascade-spectral-eq'

/** A band that moves only the frequencies standing out over its threshold. */
export type SpectralBand = {
  hz: number
  /** As in the EQ. A bell needs about 150 Hz between its half-way points,
   * hz / q, for a tone at its centre to make the full move. */
  q: number
  shape: 'peaking' | 'lowshelf' | 'highshelf'
  /** The furthest a frequency can move, -30 to 30 dB. Negative turns down. Zero is off. */
  range: number
  /** Level of a twelfth of an octave in dBFS, where a full-scale sine reads 0.
   * 'auto' compares each frequency with the octave around it at any playing level. */
  threshold: number | 'auto'
  /** Seconds. */
  attack: number
  release: number
  /** dB per octave added to the detector around 1 kHz. Ignored by an 'auto' threshold. */
  tilt?: number
  /** How steep it is, in steps of 12 dB per octave. The default is 1. */
  pairs?: number
  /** Octaves moved together around a loud frequency, up to 1. The default is
   * 1/12. It is never less than four transform bins, 94 Hz at 48 kHz. */
  width?: number
}

/** The exact delay in frames, whatever the bands do. It is one transform
 * long: 46.4 ms at 44.1 and 88.2 kHz, 42.7 ms at 48, 96 and 192 kHz. */
export function spectralDelay(rate: number) {
  return Math.max(256, 2 ** Math.round(Math.log2(rate * 2048 / 48000)))
}

/** How much of the range applies at a frequency, 0 to 1. A bell or shelf
 * keeps the corner, half-way points and slope that the EQ gives the same
 * Q. A shelf of another steepness has one width. The last 2% is taken off so that a band has an outside, where nothing changes. */
export function spectralWeight({ shape, hz, q, pairs = 1 }: Pick<SpectralBand, 'shape' | 'hz' | 'q' | 'pairs'>, at: number) {
  const u = at / hz
  const slope = pairs === 1 ? 8 * Math.min(1.41, Math.max(.35, q)) ** 2 : 4 * pairs
  const distance = shape === 'peaking' ? (q * (u - 1 / u)) ** (2 * pairs) : (shape === 'lowshelf' ? u : 1 / u) ** slope
  return Math.max(0, (1 / (1 + distance) - .02) / .98)
}

/** The settled move in dB for a level this far over the threshold. The knee
 * is 6 dB wide. Above it the ratio starts at 3:1 and eases into the range. */
export function spectralMove(over: number, range: number) {
  const excess = over <= -3 ? 0 : over >= 3 ? over : (over + 3) ** 2 / 12
  return excess && range ? range * (1 - Math.exp(-2 / 3 * excess / Math.abs(range))) : 0
}

// The audio thread has no imports. It receives these beside the kernel.
const tools = { fourier, spectralDelay, spectralWeight, spectralMove }

/** A band in another kernel: its range, and how much of it each bin has moved. */
export interface SpectralPast { range: number; share: Float64Array }

function kernel(rate: number, initial: readonly (SpectralBand | undefined)[], tool: typeof tools, past?: readonly SpectralPast[]) {
  const size = tool.spectralDelay(rate), half = size / 2, hop = size / 4, mask = size - 1
  const transform = tool.fourier(size)
  const window = Float64Array.from({ length: size }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / size))
  const re = new Float64Array(size), im = new Float64Array(size)
  const sumL = new Float64Array(half + 2), sumR = new Float64Array(half + 2), sum = new Float64Array(half + 2)
  const level = new Float64Array(half + 1), around = new Float64Array(half + 1)
  const total = new Float64Array(half + 1)
  const queue = new Int32Array(half + 1)
  // Octaves from 1 kHz. DC borrows half a bin.
  const octaves = Float64Array.from(total, (_, k) => Math.log2(Math.max(.5, k) * rate / size / 1000))
  // A resonance has to stand this far over its octave. Noise rarely does.
  const margin = 6
  // Nobody hears a tone this far below a loud one beside it as a level of its
  // own, or the gap between two tones. Counted in full, the silence between
  // the notes of a chord would make every note stick out, the soft ones too.
  const depth = 24

  // The bins within half a width of each bin. A Hann window spreads a tone
  // over two bins each way, so that is the least that reads its full level.
  function reach(width: number, least = 2) {
    const near = new Int32Array(half + 1), far = new Int32Array(half + 1), ratio = 2 ** (width / 2)
    for (let k = 0; k <= half; k++) {
      // Stay even on both sides near DC, or the slope of music reads as a peak.
      const step = Math.min(least, Math.max(2, k))
      near[k] = Math.max(0, Math.min(k - step, Math.round(k / ratio)))
      far[k] = Math.min(half, Math.max(k + step, Math.round(k * ratio)))
    }
    return { near, far }
  }
  const detector = reach(1 / 12), octave = reach(1, 12)

  function slot() {
    return {
      hz: 0, q: 0, pairs: 1, shape: 'peaking' as SpectralBand['shape'],
      weight: new Float64Array(half + 1),
      // Each bin's place between no move and the full range, after attack and release.
      share: new Float64Array(half + 1),
      open: false, spread: detector, width: 1 / 12,
      // The largest move of the last frame in dB, and its bin
      move: 0, place: 0,
      from: 0, to: -1, range: 0, threshold: 0, tilt: 0, attack: 1, release: 1,
    }
  }
  const off: SpectralBand = { hz: 1000, q: 1, shape: 'peaking', range: 0, threshold: 0, attack: 0, release: 0 }
  type Slot = ReturnType<typeof slot>
  const slots: Slot[] = []
  let active = false, low = 0, high = -1, autoTo = -1
  let measured = false, profileTo = half

  function tune(unit: Slot, band: SpectralBand) {
    const { hz, q, shape, range, threshold, attack, release, tilt = 0, width = 1 / 12, pairs = 1 } = band
    const numbers = [hz, q, pairs, range, attack, release, tilt, width, threshold === 'auto' ? 0 : threshold]
    const before = unit.range
    unit.range = numbers.every(Number.isFinite) ? Math.min(30, Math.max(-30, range)) : 0
    // Each bin stays as far out as it is, in dB. A cut that becomes a boost starts from rest.
    if (unit.range && unit.range !== before) {
      for (let k = 0; k <= half; k++) unit.share[k] = Math.max(0, Math.min(1, unit.share[k]! * before / unit.range))
    }
    if (!unit.range) {
      unit.move = 0
      if (before) unit.share.fill(0)
      unit.open = false
      return
    }
    // The floor of the detector is -120 dB, so silence stays below any threshold.
    unit.threshold = threshold === 'auto' ? NaN : Math.max(-100, threshold)
    unit.tilt = tilt
    unit.attack = 1 - Math.exp(-hop / rate / Math.max(0, attack))
    unit.release = 1 - Math.exp(-hop / rate / Math.max(0, release))
    if (unit.width !== width) {
      unit.width = width
      unit.spread = reach(Math.min(1, Math.max(0, width)))
    }
    if (unit.hz === hz && unit.q === q && unit.shape === shape && unit.pairs === pairs) return
    unit.hz = hz
    unit.q = q
    unit.shape = shape
    unit.pairs = pairs
    unit.move = unit.place = 0
    const curve = { shape, hz: Math.max(1, hz), q: Math.max(.05, q), pairs }
    // On a dial sweep stop designing a falling tail once both the curve
    // and the minimum-width bell have reached zero. A high shelf rises.
    const falling = shape === 'lowshelf' && pairs > 0 ? 0
      : shape === 'peaking' && pairs > 0 ? curve.hz * size / rate + 1.5 : Infinity
    unit.from = half + 1
    unit.to = -1
    for (let k = 0; k <= half; k++) {
      // A bell can be narrower than the bins, and its center still has to move.
      // Give it the shape of a tone in this transform: whole within .6 of a bin
      // and gone at 1.5, in a straight line so that a turned dial never jumps.
      const least = shape === 'peaking' ? Math.min(1, (1.5 - Math.abs(k - hz * size / rate)) / .9) : 0
      const weight = Math.max(least, tool.spectralWeight(curve, k * rate / size))
      unit.weight[k] = weight
      if (!weight) {
        if (k >= falling) {
          unit.share.fill(0, k)
          break
        }
        unit.share[k] = 0
      } else {
        unit.from = Math.min(unit.from, k)
        unit.to = k
      }
    }
  }

  /** A band keeps its history by its place in the list. */
  function update(bands: readonly (SpectralBand | undefined)[]) {
    while (slots.length < bands.length) slots.push(slot())
    active = false
    low = half + 1
    high = autoTo = -1
    slots.forEach((unit, i) => {
      tune(unit, bands[i] ?? off)
      if (!unit.range) return
      active = true
      low = Math.min(low, unit.from)
      high = Math.max(high, unit.to)
      if (Number.isNaN(unit.threshold)) autoTo = Math.max(autoTo, unit.to, 0)
    })
    // A meter can ask for the previous Auto threshold after a manual edit.
    // Finish that profile before the next manual frame replaces its power.
    if (active && autoTo < 0 && profileTo < half) profile(half)
  }

  const scale = 8 / (3 * size * size)
  function levelAt(k: number) {
    const from = detector.near[k]!, to = detector.far[k]! + 1
    const power = Math.max(sumL[to]! - sumL[from]!, sumR[to]! - sumR[from]!)
    return 10 * Math.log10(power * scale + 1e-12)
  }

  // Add up power over a constant musical width. Noise then reads the same
  // at any transform size, as a tone does. The louder ear decides for both.
  function measure() {
    let left = 0, right = 0
    for (let k = 0; k <= half; k++) {
      const j = (size - k) & mask
      const a = re[k]!, b = im[k]!, c = re[j]!, d = im[j]!
      left = left + (a + c) * (a + c) + (b - d) * (b - d)
      right = right + (b + d) * (b + d) + (c - a) * (c - a)
      sumL[k + 1] = left
      sumR[k + 1] = right
    }
    measured = true
    if (autoTo >= 0) profile(autoTo)
    else for (let k = low; k <= high; k++) level[k] = levelAt(k)
  }

  // Auto averages over an octave, after taking a peak over another octave.
  // Keep the prefix starting at DC so the rounding of every sum is unchanged.
  function profile(end: number) {
    const last = octave.far[end]!, through = Math.max(high, octave.far[last]!)
    for (let k = 0; k <= through; k++) level[k] = levelAt(k)
    let head = 0, tail = 0, next = 0, running = 0
    for (let k = 0; k <= last; k++) {
      // The loudest bin within reach stands at the head of the queue.
      for (; next <= octave.far[k]!; next++) {
        while (tail > head && level[queue[tail - 1]!]! <= level[next]!) tail--
        queue[tail++] = next
      }
      while (queue[head]! < octave.near[k]!) head++
      running += Math.max(level[k]!, level[queue[head]!]! - depth)
      sum[k + 1] = running
    }
    for (let k = 0; k <= end; k++) {
      const from = octave.near[k]!, to = octave.far[k]! + 1
      around[k] = (sum[to]! - sum[from]!) / (to - from) + margin
    }
    profileTo = end
  }

  // Follow the level in each bin, then add this band's move to the total.
  function follow(unit: Slot) {
    const { from, to, range, threshold, tilt, attack, release, share, weight, spread } = unit
    const relative = Number.isNaN(threshold)
    let start = half + 1, end = -1
    unit.move = 0
    unit.place = from
    for (let k = from; k <= to; k++) {
      const over = relative ? level[k]! - around[k]! : level[k]! + tilt * octaves[k]! - threshold
      const old = share[k]!
      if (over <= -3 && old === 0) continue
      const target = over > -3 ? tool.spectralMove(over, range) / range : 0
      const next = old + (target - old) * (target > old ? attack : release)
      // End a release before it reaches denormal numbers.
      share[k] = target || next > 1e-5 ? next : 0
      if (share[k]) {
        if (k < start) start = k
        end = k
      }
    }
    unit.open = start <= end
    if (!unit.open) return
    // Take the largest move within reach and then average over the same
    // width. The full move stays on the resonance and its edges are smooth.
    // Skip silent ends, extending the span once for each pass. Keep the
    // original width in the divisor even where part of the average is zero.
    let peakFrom = start, peakTo = end
    while (peakFrom > from && spread.far[peakFrom - 1]! >= start) peakFrom--
    while (peakTo < to && spread.near[peakTo + 1]! <= end) peakTo++
    let head = 0, tail = 0, next = start, running = 0
    sum[from] = 0
    if (peakFrom > from) sum.fill(0, from + 1, peakFrom + 1)
    for (let k = peakFrom; k <= peakTo; k++) {
      const last = Math.min(end, spread.far[k]!), first = spread.near[k]!
      for (; next <= last; next++) {
        while (tail > head && share[queue[tail - 1]!]! <= share[next]!) tail--
        queue[tail++] = next
      }
      while (queue[head]! < first) head++
      running += share[queue[head]!]!
      sum[k + 1] = running
    }
    if (peakTo < to) sum.fill(running, peakTo + 2, to + 2)
    start = peakFrom
    end = peakTo
    while (start > from && spread.far[start - 1]! >= peakFrom) start--
    while (end < to && spread.near[end + 1]! <= peakTo) end++
    for (let k = start; k <= end; k++) {
      const first = Math.max(from, spread.near[k]!), last = Math.min(to, spread.far[k]!) + 1
      const move = range * weight[k]! * (sum[last]! - sum[first]!) / (last - first)
      total[k] = total[k]! + move
      if (Math.abs(move) > Math.abs(unit.move)) {
        unit.move = move
        unit.place = k
      }
    }
  }

  function ear() {
    // Quiet counts the samples since the last sound. The start is silent.
    return { dry: new Float32Array(size), wet: new Float64Array(size), quiet: size }
  }
  type Ear = ReturnType<typeof ear>
  const left = ear(), right = ear()
  let place = 0

  // Take in samples up to the next hop. Values that no recording holds would
  // stay in the sums. The lower limit also keeps denormal numbers out.
  function take(side: Ear, input: Float32Array | undefined, at: number, count: number) {
    const { dry } = side
    let { quiet } = side
    if (input) {
      for (let i = 0; i < count; i++) {
        // A default value here would put every sample on the heap. A sample
        // past the end of a short input compares false below.
        const x = input[at + i]!, distance = Math.abs(x)
        const audible = distance > 1e-30 && distance < 1e30
        dry[place + i] = audible ? x : 0
        quiet = audible ? 0 : quiet + 1
      }
    } else {
      dry.fill(0, place, place + count)
      quiet += count
    }
    side.quiet = quiet < size ? quiet : size
  }

  function give({ wet }: Ear, output: Float32Array, at: number, count: number) {
    for (let i = 0; i < count; i++) {
      output[at + i] = wet[place + i]!
      wet[place + i] = 0
    }
  }

  function rest() {
    for (let i = 0; i < slots.length; i++) {
      const unit = slots[i]!
      unit.move = 0
      if (!unit.open) continue
      unit.open = false
      for (let k = unit.from; k <= unit.to; k++) {
        const next = unit.share[k]! * (1 - unit.release)
        unit.share[k] = next > 1e-5 ? next : 0
        if (unit.share[k]) unit.open = true
      }
    }
  }

  // One transform holds both ears, left as the real part and right as the
  // imaginary. The same real gain on a bin and its mirror moves both alike
  // without turning their phase.
  function shape() {
    if (!active) return false
    for (let i = 0; i < size; i++) {
      const at = (place + i) & mask
      re[i] = left.dry[at]! * window[i]!
      im[i] = right.dry[at]! * window[i]!
    }
    transform(re, im)
    measure()
    total.fill(0, low, high + 1)
    let moved = false
    for (let i = 0; i < slots.length; i++) {
      const unit = slots[i]!
      if (!unit.range) continue
      follow(unit)
      if (unit.open) moved = true
    }
    if (!moved) return false
    for (let k = low; k <= high; k++) {
      if (!total[k]) continue
      const gain = Math.exp(total[k]! * Math.LN10 / 20), j = (size - k) & mask
      re[k] = re[k]! * gain
      im[k] = im[k]! * gain
      if (j === k) continue
      re[j] = re[j]! * gain
      im[j] = im[j]! * gain
    }
    // Swapping the parts turns the forward transform into the inverse.
    transform(im, re)
    return true
  }

  // Four overlapping squared Hann windows add up to 3/2. A frame that no
  // band moves comes straight from the input and gives the same sum.
  function overlap({ dry, wet }: Ear, moved: Float64Array | undefined) {
    for (let i = 0; i < size; i++) {
      const at = (place + i) & mask, w = window[i]!
      wet[at] = wet[at]! + (moved ? moved[i]! / size : dry[at]! * w) * w * 2 / 3
    }
  }

  function frame() {
    if (left.quiet >= size && right.quiet >= size) {
      rest()
      return
    }
    const moved = shape()
    // A silent ear gets nothing, not even the rounding of the shared transform.
    if (left.quiet < size) overlap(left, moved ? re : undefined)
    if (right.quiet < size) overlap(right, moved ? im : undefined)
  }

  /** Blocks can have any length and change from call to call. A missing
   * input channel is silent. A mono output leaves the right one out. */
  function process(input: readonly Float32Array[] | undefined, output: readonly Float32Array[]) {
    const outL = output[0], outR = output[1]
    if (!outL) return
    for (let at = 0; at < outL.length;) {
      const count = Math.min(outL.length - at, hop - place % hop)
      take(left, input?.[0], at, count)
      take(right, outR && input?.[1], at, count)
      give(left, outL, at, count)
      if (outR) give(right, outR, at, count)
      // Time advances for both overlap rings, even during mono output.
      else right.wet.fill(0, place, place + count)
      at += count
      place = (place + count) & mask
      if (place % hop === 0) frame()
    }
  }

  /** For each band the largest move right now in dB, with the level and the threshold there. */
  function read() {
    return slots.map(({ from, to, move, place, tilt, threshold }: Slot): [number, number, number] => {
      // A narrow band past the last bin has nothing to hear.
      if (from > to) return [0, -300, -300]
      // Between new settings and the next frame it has only a level.
      if (place < from || place > to) place = from
      const relative = Number.isNaN(threshold)
      // After a dial turn the new bin can lie outside the last frame's bands.
      if (relative && place > profileTo) profile(half)
      const db = measured ? levelAt(place) : 0
      return [move, db + (relative ? 0 : tilt * octaves[place]!), relative ? around[place]! : threshold]
    })
  }

  update(initial)
  // Carry on where another kernel is.
  slots.forEach((unit, i) => {
    const { range = 0, share } = past?.[i] ?? {}
    if (!share || !(unit.range * range > 0)) return
    for (let k = unit.from; k <= unit.to; k++) if (share[k]) {
      unit.share[k] = Math.min(1, share[k]! * range / unit.range)
      unit.open = true
    }
  })
  /** How far each band has moved, for another kernel. */
  const state = (): SpectralPast[] => slots.map(({ range, share }) => ({ range, share }))
  return { update, process, read, state }
}

/** The processor itself, for tests, offline work and pages without audio modules. */
export const spectralEQ = (rate: number, bands: readonly (SpectralBand | undefined)[], past?: readonly SpectralPast[]) => kernel(rate, bands, tools, past)

/** Create the node with processorOptions { bands } and an optional compiled
 * fourierModule for its transforms. Post a new list of bands
 * at any time, true or false to start and stop its readings, or 'close' when
 * the node is disconnected. */
export function spectralSource() {
  const parts = Object.entries(tools).map(([name, part]) => `${name}: ${part.toString()}`)
  return `
  const tools = {${parts.join(',\n')}}
  const selectFFT = (${workletFourier.toString()})(tools.fourier)
  const kernel = ${kernel.toString()}
  // A new processor takes over from the one before, see dynamic-eq.ts.
  const kernels = new Map()
  registerProcessor('${spectralProcessor}', class extends AudioWorkletProcessor {
    constructor({processorOptions, outputChannelCount}) {
      super()
      const { bands, id, after, fourierModule } = processorOptions
      const fourier = selectFFT(fourierModule)
      this.eq = kernel(sampleRate, bands, { ...tools, fourier }, kernels.get(after)?.state())
      // Keep an independent input history. If a transform throws after
      // partially advancing, the failed block can still play at its own delay.
      this.delay = tools.spectralDelay(sampleRate)
      this.dry = Array.from({length: outputChannelCount?.[0] ?? 2}, () => new Float32Array(this.delay))
      this.head = 0
      this.failed = false
      this.renderEnd = processorOptions.renderEnd
      if (id) kernels.set(id, this.eq)
      this.watched = false
      this.due = 0
      this.port.onmessage = ({data}) => {
        if (data === 'close') {
          this.eq = undefined
          kernels.delete(id)
          if (this.renderEnd && !this.failed) this.finish()
        } else if (this.failed) return
        else if (typeof data === 'boolean') this.watched = data
        else this.eq?.update(data)
      }
    }
    // Offline only. The same port carries failures, so closing a path
    // cannot overtake an earlier fault while the page is busy.
    finish() {
      this.renderEnd = 0
      this.port.postMessage('finished')
    }
    process(inputs, outputs) {
      if (!this.eq) return false
      if (!this.failed) {
        try {
          this.eq.process(inputs[0], outputs[0])
          if (this.watched && currentTime >= this.due) {
            this.due = currentTime + .04
            this.port.postMessage(this.eq.read())
          }
        } catch {
          this.failed = true
          this.port.postMessage('failed')
        }
      }
      // Normally one typed-array copy per channel. Also accept calls that
      // cross the ring boundary or have no input during a tail.
      const count = outputs[0][0].length, mask = this.delay - 1
      for (let c = 0; c < outputs[0].length; c++) {
        const ring = this.dry[c], x = inputs[0][c], y = outputs[0][c]
        if (!this.failed && this.head + count <= this.delay && x?.length === count) ring.set(x, this.head)
        else for (let i = 0; i < count; i++) {
          const at = (this.head + i) & mask
          if (this.failed) y[i] = Math.abs(ring[at]) < 1e30 ? ring[at] : 0
          ring[at] = x?.[i] ?? 0
        }
      }
      this.head = (this.head + count) & mask
      if (this.renderEnd && !this.failed && currentFrame + count >= this.renderEnd) this.finish()
      return true
    }
  })`
}
