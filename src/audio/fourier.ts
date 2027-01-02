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
  // All processors of a scope run one after the other, so they share one plan
  // and its memory per size. A tab holds only about 100 of those memories.
  const plans = new Map<number, Transform>()
  // Each processor receives a clone of the module, so object identity cannot
  // tell that the program is the same. Check its interface once instead.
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
        // Everyone who has this plan must stop. Only a later processor gets a new one.
        plans.delete(size)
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
    if (!WebAssembly.Module.exports(module).some(({ kind, name }) => kind === 'function' && name === 'fft'))
      throw Error('Fourier WebAssembly module has no fft export')
    if (!WebAssembly.Module.imports(module).every(({ module, name }) => module === 'env' && name === 'memory'))
      throw Error('Fourier WebAssembly module needs more than its memory')
    // This processor keeps what it got, including a failure.
    const own = new Map<number, Transform | Fault>()
    const select: typeof fourier = size => {
      if (size < 4 || size > 32768 || !Number.isInteger(size) || (size & (size - 1)))
        throw RangeError('Expected a power of two from 4 to 32768 samples')
      let plan = own.get(size) ?? plans.get(size)
      if (!plan) {
        try {
          plan = make(module, size)
          plans.set(size, plan)
        } catch (cause) {
          plan = { cause }
          report?.('instantiation failed', cause)
        }
      }
      own.set(size, plan)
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
