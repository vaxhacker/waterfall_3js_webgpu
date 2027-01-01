import { audioKernelFailure, kernelNode, prepareAudioKernel, requiredAudioKernel } from '@waterfallsim/sdk/audio/kernel'

/** Explicit scalar SDK transform for independent analysis and reference tests.
 * Live host and worklet plans never select it when WebAssembly fails. */
export function fourier(size: number) {
  const half = size >> 1, bits = Math.log2(size)
  const cos = new Float64Array(half), sin = new Float64Array(half)
  for (let i = 0; i < half; i++) {
    const angle = 2 * Math.PI * i / size
    cos[i] = Math.cos(angle)
    sin[i] = -Math.sin(angle)
  }
  // Bit-reverse the input indices once for this power-of-two transform. The inner loops
  // can then combine adjacent blocks of length 1, 2, 4 and so on without allocating
  // scratch arrays per transform.
  const swap = size <= 65536 ? new Uint16Array(size) : new Uint32Array(size)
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
    // On small meter windows the whole signal fits in cache. Reuse each
    // pair of coefficients across all blocks before moving to the next.
    if (size <= 2048) {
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
      return
    }
    // Visit the two halves of each block in order. Jumping between blocks
    // for each angle repeatedly evicts the room and linear EQ buffers.
    for (let span = 2, step = half >> 1; span < size; span *= 2, step >>= 1) {
      for (let base = 0; base < size; base += 2 * span) {
        const end = base + span
        for (let i = base, t = 0; i < end; i++, t += step) {
          const j = i + span, c = cos[t]!, s = sin[t]!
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

// Generated from the source in tools/audio-wasm. Keep it inline so offline
// pages and SDK clients need neither a second fetch nor a binary loader.
const fourierBytes = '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'

export function prepareFourier() {
  return prepareAudioKernel(fourierBytes, undefined, 'Fourier')
}

export function fourierNode(ctx: BaseAudioContext, name: string, options: AudioWorkletNodeOptions) {
  const fourierModule = requiredAudioKernel(fourierBytes, 'Fourier')
  return kernelNode(ctx, name, options, { fourierModule })
}

/** This factory is serialized into each worklet, so keep every dependency
 * local. Older SDK callers supply the scalar reference as the first argument.
 * It stays available for independent comparisons only. The live transform
 * requires the selected module for the entire lifetime of the plan. */
export function workletFourier(_reference: typeof fourier, report?: (stage: string, cause: unknown) => void) {
  type Transform = ReturnType<typeof fourier>
  type Fault = { cause: unknown }
  // The page shares scratch across synchronous calls. A different module
  // must prove it can instantiate even if this size was already in use.
  const programs = new WeakMap<WebAssembly.Module, typeof fourier>()
  function make(module: WebAssembly.Module, size: number): Transform {
    // Six size-wide f64 planes followed by half a window of byte offsets.
    // The biggest analyser window (32768 samples at 192 kHz) uses 25 fixed
    // pages. The worklet never grows memory while a view points into it.
    const bytes = size * 8, half = size / 2
    const pages = Math.ceil((6 * bytes + 4 * half) / 65536)
    const memory = new WebAssembly.Memory({ initial: pages, maximum: pages })
    const { fft } = new WebAssembly.Instance(module, { env: { memory } }).exports
    if (typeof fft !== 'function') throw Error('Fourier WebAssembly module has no fft export')
    const plane = (index: number) => new Float64Array(memory.buffer, index * bytes, size)
    const real = plane(0), imag = plane(1), x = plane(2), y = plane(3)
    const cos = plane(4), sin = plane(5)
    const offsets = new Uint32Array(memory.buffer, 6 * bytes, half)
    // The first butterfly pairs sample j with j + half. The remaining
    // stages read adjacent pairs of coefficients for two SIMD lanes.
    for (let i = 0; i < half; i++) {
      offsets[i] = (offsets[i >> 1]! >>> 1) | ((i & 1) * (bytes >>> 2))
      const angle = 2 * Math.PI * i / size
      cos[half + i] = Math.cos(angle)
      sin[half + i] = -Math.sin(angle)
    }
    // The largest stage contains every angle. Each smaller stage needs
    // every other pair from the next one, already rounded to the same f64.
    for (let span = half >> 1; span >= 2; span >>= 1) {
      for (let i = span; i < 2 * span; i++) {
        cos[i] = cos[2 * i]!
        sin[i] = sin[2 * i]!
      }
    }
    // A trap may have touched scratch, including the tables. Keep the
    // original error for every subsequent call on this damaged instance.
    // Commit neither channel until the entire transform has completed.
    let failure: Fault | undefined
    return (re, im) => {
      if (failure) throw failure.cause
      if (re.length !== size || im.length !== size) throw RangeError('Expected a complete Fourier window')
      real.set(re)
      imag.set(im)
      try {
        fft(bytes, bytes / 2, 2 * bytes, 4 * bytes, 6 * bytes)
      } catch (cause) {
        failure = { cause }
        report?.('transform failed', cause)
        throw cause
      }
      re.set(x)
      im.set(y)
    }
  }
  return (module?: WebAssembly.Module): typeof fourier => {
    if (!module) throw Error('Fourier requires a WebAssembly module')
    const cached = programs.get(module)
    if (cached) return cached
    const plans = new Map<number, Transform | Fault>()
    const select: typeof fourier = size => {
      if (size < 4 || size > 32768 || !Number.isInteger(size) || (size & (size - 1)))
        throw RangeError('Expected a power of two from 4 to 32768 samples')
      let plan = plans.get(size)
      if (!plan) {
        try {
          plan = make(module, size)
        } catch (cause) {
          plan = { cause }
          report?.('instantiation failed', cause)
        }
        plans.set(size, plan)
      }
      if (typeof plan !== 'function') throw plan.cause
      return plan
    }
    programs.set(module, select)
    return select
  }
}

// The first attack or meter reading can beat asynchronous preparation.
// Use the same embedded program on that first synchronous call too.
// The host forwards faults to the same UI channel as worklet processorerror.
const selectHost = workletFourier(fourier, (stage, cause) => audioKernelFailure('Fourier', stage, cause))
export function hostFourier(size: number) {
  return selectHost(requiredAudioKernel(fourierBytes, 'Fourier'))(size)
}
