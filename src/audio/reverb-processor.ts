import { fourier, separate, workletFourier } from '@waterfallsim/sdk/audio/fourier'

export { fourier, separate }

// The browser plays a long room in slices of 4,096 frames and transforms the
// sound there and back again for every one, 82 times per ear in a hall of
// seven seconds. This plays the same slices with one transform each way.

/** Frames per slice. */
export const roomSlice = 4096
/** The browser's own convolver plays this much of a room, without delay. The
 * rest can wait for a full slice of sound and spread its work over the next. */
export const roomHead = 2 * roomSlice

/** Plays a room from `head` frames on. Call it with any number of frames. */
export function roomKernel(
  slices: number, slice: number, transform: ReturnType<typeof fourier>, split: typeof separate,
  module?: WebAssembly.Module,
) {
  const size = 2 * slice, width = 4 * (slice + 1), steps = slices + 2
  const quantum = Math.floor(slice / 32), span = slice - 4 * quantum
  const ears = () => [new Float32Array(slice), new Float32Array(slice)] as const
  // Each room owns its accumulator, input history and impulse response in
  // that order. mac reads byte offsets and always adds to the doubles at 0.
  function products() {
    if (!module) return
    try {
      const stride = width * Float32Array.BYTES_PER_ELEMENT
      const limit = width * Float64Array.BYTES_PER_ELEMENT
      const start = limit + slices * stride
      const pages = Math.ceil((start + slices * stride) / 65536)
      const memory = new WebAssembly.Memory({ initial: pages, maximum: pages })
      const { mac } = new WebAssembly.Instance(module, { env: { memory } }).exports
      if (typeof mac !== 'function') return
      return {
        sum: new Float64Array(memory.buffer, 0, width),
        saved: new Float64Array(width),
        heard: new Float32Array(memory.buffer, limit, slices * width),
        room: new Float32Array(memory.buffer, start, slices * width),
        add(from: number, index: number) { mac(limit + from * stride, start + index * stride, limit) },
      }
    } catch {
      // The JS path can use the transferred response directly.
      return
    }
  }
  let fast = products(), batch = -1
  let response: Float32Array | undefined, copied = 0
  // What was heard, one spectrum per slice, newest at `newest`.
  const heard = fast?.heard ?? new Float32Array(slices * width), loud = new Uint8Array(slices)
  const re = new Float64Array(size), im = new Float64Array(size), sum = fast?.sum ?? new Float64Array(width)
  let filling = ears(), full = ears(), older = ears(), playing = ears(), next = ears()
  let at = 0, done = 0, newest = 0, mixed = false, level = 0
  let ready = false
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
    if (fast && index < copied) {
      // mac writes directly into the sum. Save once per batch, never per
      // partition. No port message can replace the response within it.
      if (batch < 0) {
        fast.saved.set(sum)
        batch = index
      }
      try {
        fast.add(from, index)
        return
      } catch {
        // Undo even a partial write. Replay just this batch in order. The
        // history and any fully staged response still own their views.
        sum.set(fast.saved)
        fast = undefined
        for (let j = batch; j < index; j++) multiply(j)
      }
    }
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
  function due() {
    // If the response arrives mid-slice, keep the original deadlines for
    // skipping partitions whose spectra were still missing.
    if (!ready || !quantum) return Math.ceil((steps * at) / slice)
    // Reserve the first and penultimate 128-frame callbacks for transforms.
    // Leave a quantum before each one so an unaligned block cannot combine
    // an FFT with a batch of products or with the other FFT across a boundary.
    if (at <= quantum) return 1
    if (at > slice - 2 * quantum) return steps
    return 1 + Math.min(slices, Math.ceil((slices * (at - quantum)) / span))
  }
  // Reject a bad sample before it enters the shared stereo transform.
  // Dropping the whole slice would erase up to 4,096 frames in both ears.
  const sample = (x: number) => Math.abs(x) < 1e10 ? x : 0
  function process(left: Float32Array | undefined, right: Float32Array | undefined, outL: Float32Array, outR: Float32Array) {
    let copy = copied < slices
    for (let i = 0; i < outL.length;) {
      if (!at) ready = !!response
      const n = Math.min(outL.length - i, slice - at)
      for (let k = 0; k < n; k++, i++, at++) {
        const l = sample(left?.[i] ?? 0), r = sample(right?.[i] ?? 0)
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
      batch = -1
      for (const end = due(); done < end; done++) {
        if (!done) listen()
        else if (done <= slices) {
          // Stage at most one partition per product callback, even in silence.
          // JS can still mix any later partition while the transfer catches up.
          if (copy && fast && response) {
            const stop = (copied + 1) * width
            for (let j = copied * width; j < stop; j++) fast.room[j] = response[j]!
            copied++
            if (copied === slices) response = fast.room
            copy = false
          }
          multiply(done - 1)
        } else finish()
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
      levels[1] = level > 1e-10 ? 1 : 0
      if (!levels[1]) {
        full[0].fill(0)
        full[1].fill(0)
      }
      at = done = level = 0
    }
  }
  return {
    process,
    load(spectra: Float32Array) {
      response = spectra
      copied = 0
    },
  }
}

declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
type RoomOptions = { processorOptions: { slices: number; fourierModule?: WebAssembly.Module } }
declare function registerProcessor(
  name: string, processor: new (options: RoomOptions) => AudioWorkletProcessor,
): void

function register(
  make: typeof roomKernel, plan: typeof fourier, split: typeof separate,
  accelerate: typeof workletFourier, name: string, slice: number,
) {
  const transform = plan(2 * slice)
  const selectFFT = accelerate(() => transform)
  class Room extends AudioWorkletProcessor {
    private dsp: ReturnType<typeof make> | undefined
    constructor({ processorOptions }: RoomOptions) {
      super()
      const { slices, fourierModule } = processorOptions
      const fft = selectFFT(fourierModule)(2 * slice)
      this.dsp = make(slices, slice, fft, split, fourierModule)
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
      const l = input[0]?.[0]
      this.dsp.process(l, input[0]?.[1] ?? l, outL, outR)
      return true
    }
  }
  registerProcessor(name, Room)
}

export const roomName = 'cascade-room'
export function roomSource() {
  return `(${register.toString()})(
    ${roomKernel.toString()}, ${fourier.toString()}, ${separate.toString()},
    ${workletFourier.toString()}, '${roomName}', ${roomSlice}
  )`
}
