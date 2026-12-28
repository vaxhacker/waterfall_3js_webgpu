// The browser plays a long room in slices of 4,096 frames and transforms the
// sound there and back again for every one, 82 times per ear in a hall of
// seven seconds. This plays the same slices with one transform each way.

/** Frames per slice. */
export const roomSlice = 4096
/** The browser's own convolver plays this much of a room, without delay. The
 * rest can wait for a full slice of sound and spread its work over the next. */
export const roomHead = 2 * roomSlice

/** An in-place complex Fourier transform, shared with the audio thread. */
export function fourier(size: number) {
  const half = size >> 1, bits = Math.log2(size)
  const cos = Float64Array.from({ length: half }, (_, i) => Math.cos((2 * Math.PI * i) / size))
  const sin = Float64Array.from({ length: half }, (_, i) => -Math.sin((2 * Math.PI * i) / size))
  // Bit-reverse the input indices once for this power-of-two transform. The inner loops
  // can then combine adjacent blocks of length 1, 2, 4 and so on without allocating
  // scratch arrays per transform.
  const swap = new Uint16Array(size)
  for (let i = 0; i < size; i++) swap[i] = (swap[i >> 1]! >> 1) | ((i & 1) << (bits - 1))
  return (re: Float64Array, im: Float64Array) => {
    for (let i = 0; i < size; i++) {
      const j = swap[i]!
      if (j <= i) continue
      const x = re[i]!, y = im[i]!
      re[i] = re[j]!
      im[i] = im[j]!
      re[j] = x
      im[j] = y
    }
    for (let i = 0; i < size; i += 2) {
      const x = re[i + 1]!, y = im[i + 1]!
      re[i + 1] = re[i]! - x
      im[i + 1] = im[i]! - y
      re[i] = re[i]! + x
      im[i] = im[i]! + y
    }
    for (let span = 2, step = half >> 1; span < size; span *= 2, step >>= 1) {
      for (let k = 0, t = 0; k < span; k++, t += step) {
        const c = cos[t]!, s = sin[t]!
        for (let i = k; i < size; i += 2 * span) {
          const j = i + span
          const x = re[j]! * c - im[j]! * s, y = re[j]! * s + im[j]! * c
          re[j] = re[i]! - x
          im[j] = im[i]! - y
          re[i] = re[i]! + x
          im[i] = im[i]! + y
        }
      }
    }
  }
}

/** Both ears fit in one transform: left as the real part, right as the
 * imaginary. Write them apart, four numbers for each frequency. */
export function separate(re: Float64Array, im: Float64Array, out: Float32Array, at: number, scale: number) {
  const size = re.length, half = size >> 1, k = scale / 2
  for (let i = 0; i <= half; i++, at += 4) {
    // With Z = L + iR, real input in each ear gives conj(Z[−k]) = L[k] − iR[k].
    // Half the sum with Z[k] recovers L. The difference divided by 2i recovers R.
    // DC and Nyquist are their own partners.
    const j = (size - i) & (size - 1)
    const a = re[i]!, b = im[i]!, c = re[j]!, d = im[j]!
    out[at] = k * (a + c)
    out[at + 1] = k * (b - d)
    out[at + 2] = k * (b + d)
    out[at + 3] = k * (c - a)
  }
}

/** Plays a room from `head` frames on. Call it with any number of frames. */
export function roomKernel(
  slices: number, slice: number, transform: ReturnType<typeof fourier>, split: typeof separate,
) {
  const size = 2 * slice, width = 4 * (slice + 1), steps = slices + 2
  const ears = () => [new Float32Array(slice), new Float32Array(slice)] as const
  let response: Float32Array | undefined
  // What was heard, one spectrum per slice, newest at `newest`.
  const heard = new Float32Array(slices * width), loud = new Uint8Array(slices)
  const re = new Float64Array(size), im = new Float64Array(size), sum = new Float64Array(width)
  let filling = ears(), full = ears(), older = ears(), playing = ears(), next = ears()
  let at = 0, done = 0, newest = 0, mixed = false, level = 0
  const levels = [0, 0]
  function listen() {
    newest = (newest + slices - 1) % slices
    loud[newest] = levels[0] || levels[1] ? 1 : 0
    sum.fill(0)
    mixed = false
    if (!loud[newest]) return
    // Overlap-save convolution uses two adjacent input slices. The leading half
    // supplies history for the current slice. finish() discards the first half of the
    // inverse transform because it contains circular wraparound.
    re.set(older[0])
    re.set(full[0], slice)
    im.set(older[1])
    im.set(full[1], slice)
    transform(re, im)
    split(re, im, heard, newest * width, 1)
  }
  function multiply(index: number) {
    // Response slice k starts k slices later in the room. Pair it with input k slices
    // older to accumulate all contributions due in the same output interval.
    const from = (newest + index) % slices
    if (!response || !loud[from]) return
    mixed = true
    for (let i = 0, x = from * width, h = index * width; i < width; i += 4, x += 4, h += 4) {
      const a = heard[x]!, b = heard[x + 1]!, c = heard[x + 2]!, d = heard[x + 3]!
      const e = response[h]!, f = response[h + 1]!, g = response[h + 2]!, k = response[h + 3]!
      sum[i] = sum[i]! + a * e - b * f
      sum[i + 1] = sum[i + 1]! + a * f + b * e
      sum[i + 2] = sum[i + 2]! + c * g - d * k
      sum[i + 3] = sum[i + 3]! + c * k + d * g
    }
  }
  function finish() {
    if (!mixed) {
      next[0].fill(0)
      next[1].fill(0)
      return
    }
    // The inverse transform is the forward one with real and imaginary swapped.
    for (let i = 0, s = 0; i <= slice; i++, s += 4) {
      const a = sum[s]!, b = sum[s + 1]!, c = sum[s + 2]!, d = sum[s + 3]!, j = (size - i) & (size - 1)
      re[j] = a + d
      im[j] = c - b
      re[i] = a - d
      im[i] = b + c
    }
    // Swapping components means S(z) = i·conj(z). S(FFT(S(z))) reverses the
    // exponent sign. The missing 1/size is already in the room spectrum.
    transform(im, re)
    for (let i = 0; i < slice; i++) {
      next[0][i] = re[slice + i]!
      next[1][i] = im[slice + i]!
    }
  }
  function process(left: Float32Array, right: Float32Array, outL: Float32Array, outR: Float32Array) {
    for (let i = 0; i < left.length;) {
      const n = Math.min(left.length - i, slice - at)
      for (let k = 0; k < n; k++, i++, at++) {
        const l = left[i]!, r = right[i]!
        filling[0][at] = l
        filling[1][at] = r
        level = Math.max(level, Math.abs(l), Math.abs(r))
        outL[i] = playing[0][at]!
        outR[i] = playing[1][at]!
      }
      // The next slice of output is due when this slice of input is full.
      // One forward transform, one multiply per room slice, one inverse transform.
      // Spread them over incoming frames so an unusually sized worklet block still
      // finishes the next slice by its playback deadline.
      for (const due = Math.ceil((steps * at) / slice); done < due; done++) {
        if (!done) listen()
        else if (done <= slices) multiply(done - 1)
        else finish()
      }
      if (at < slice) continue
      // These two swaps account for the 2 * slice delay. With 4096-frame slices an
      // impulse at frame 4095 met the first tail tap at 4095 + 8192 = 12287, one
      // sample before the next slice boundary. The same index held with 128-frame
      // and uneven input blocks.
      const free = older, played = playing
      older = full
      full = filling
      filling = free
      playing = next
      next = played
      levels[0] = levels[1]!
      // Anything that isn't a sound would echo for the whole room.
      levels[1] = level > 1e-10 && level < 1e10 ? 1 : 0
      if (!levels[1]) for (const ear of full) ear.fill(0)
      at = done = level = 0
    }
  }
  return {
    process,
    load(spectra: Float32Array) { response = spectra },
  }
}

declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(
  name: string, processor: new (options: { processorOptions: { slices: number } }) => AudioWorkletProcessor,
): void

function register(make: typeof roomKernel, plan: typeof fourier, split: typeof separate, name: string, slice: number) {
  const transform = plan(2 * slice)
  class Room extends AudioWorkletProcessor {
    private dsp: ReturnType<typeof make> | undefined
    private silence = new Float32Array(128)
    constructor({ processorOptions }: { processorOptions: { slices: number } }) {
      super()
      this.dsp = make(processorOptions.slices, slice, transform, split)
      this.port.onmessage = ({ data }: MessageEvent<Float32Array | 'close'>) => {
        // Let go of the room at once. A closed processor can wait a long time
        // for the garbage collector.
        if (data === 'close') this.dsp = undefined
        else {
          this.dsp?.load(data)
          this.port.postMessage('loaded')
        }
      }
    }
    process(input: Float32Array[][], output: [[Float32Array, Float32Array]]) {
      if (!this.dsp) return false
      const [outL, outR] = output[0]
      if (this.silence.length !== outL.length) this.silence = new Float32Array(outL.length)
      const l = input[0]?.[0] ?? this.silence
      this.dsp.process(l, input[0]?.[1] ?? l, outL, outR)
      return true
    }
  }
  registerProcessor(name, Room)
}

export const roomName = 'cascade-room'
export function roomSource() {
  return `(${register.toString()})(${roomKernel.toString()}, ${fourier.toString()}, ${separate.toString()}, '${roomName}', ${roomSlice})`
}
