/** An in-place complex Fourier transform, shared with the audio thread. */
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
const fourierBytes = 'AGFzbQEAAAABFQNgA39/fwBgBX9/f39/AGADf398AAIPAQNlbnYGbWVtb3J5AgABAwQDAAECBxcDA21hYwAAA2ZmdAABB2FkdmFuY2UAAgroDgO1AgIBfwN7A0AgAP1dAwD9XyEEIAH9XQMA/V8hBSAFIAX9DQgJCgsMDQ4PAAECAwQFBgchBiADIAP9AAQAIAQgBP0NAAECAwQFBgcAAQIDBAUGByAF/fIB/fABIAQgBP0NCAkKCwwNDg8ICQoLDA0ODyAG/fIB/QwAAAAAAAAAgAAAAAAAAAAA/VH98AH9CwQAIAD9XQMI/V8hBCAB/V0DCP1fIQUgBSAF/Q0ICQoLDA0ODwABAgMEBQYHIQYgAyAD/QAEECAEIAT9DQABAgMEBQYHAAECAwQFBgcgBf3yAf3wASAEIAT9DQgJCgsMDQ4PCAkKCwwNDg8gBv3yAf0MAAAAAAAAAIAAAAAAAAAAAP1R/fAB/QsEECAAQRBqIQAgAUEQaiEBIANBIGohAyADIAJJDQALC+EKBAl/CHsDfwR7IAP9AAQQIRIgAyAAav0ABBAhEwNAIAIgBWohByAHQRBqIQggBCgCACEGIAb9CgMAIAYgAWr9CgMA/QwAAAAAAAAAAAAAAAAAAACA/VH98AEhDiAGIABqIQYgBv0KAwAgBiABav0KAwD9DAAAAAAAAAAAAAAAAAAAAID9Uf3wASEPIAQoAgQhBiAG/QoDACAGIAFq/QoDAP0MAAAAAAAAAAAAAAAAAAAAgP1R/fABIRAgBiAAaiEGIAb9CgMAIAYgAWr9CgMA/QwAAAAAAAAAAAAAAAAAAACA/VH98AEhESAQIBL98gEgESAT/fIB/fEBIRQgECAT/fIBIBEgEv3yAf3wASEVIAcgDiAU/fAB/QsEACAHIABqIA8gFf3wAf0LBAAgCCAOIBT98QH9CwQAIAggAGogDyAV/fEB/QsEACAFQSBqIQUgBEEIaiEEIAUgAEkNAAsgAEEgRgRADwtBICEJIAIgAGohDQJAA0AgCSABTw0BIAlBgBBPDQEgAiEMA0AgDCEHIAcgCWohCiADIAlqIQsDQCAHIAlqIQggCCAJaiEWIBYgCWohFyAL/QAEACESIAsgAGr9AAQAIRMgB/0ABAAhDiAHIABq/QAEACEPIAj9AAQAIRAgCCAAav0ABAAhESAQIBL98gEgESAT/fIB/fEBIRQgECAT/fIBIBEgEv3yAf3wASEVIA4gFP3xASEQIA4gFP3wASEOIA8gFf3xASERIA8gFf3wASEPIBb9AAQAIRkgFiAAav0ABAAhGiAX/QAEACEbIBcgAGr9AAQAIRwgGyAS/fIBIBwgE/3yAf3xASEUIBsgE/3yASAcIBL98gH98AEhFSAZIBT98QEhGyAZIBT98AEhGSAaIBX98QEhHCAaIBX98AEhGiALIAlqIRggGP0ABAAhEiAYIABq/QAEACETIBkgEv3yASAaIBP98gH98QEhFCAZIBP98gEgGiAS/fIB/fABIRUgFiAOIBT98QH9CwQAIAcgDiAU/fAB/QsEACAWIABqIA8gFf3xAf0LBAAgByAAaiAPIBX98AH9CwQAIBggCWohGCAY/QAEACESIBggAGr9AAQAIRMgGyAS/fIBIBwgE/3yAf3xASEUIBsgE/3yASAcIBL98gH98AEhFSAXIBAgFP3xAf0LBAAgCCAQIBT98AH9CwQAIBcgAGogESAV/fEB/QsEACAIIABqIBEgFf3wAf0LBAAgC0EQaiELIAdBEGohByAHIApJDQALIAwgCUECdGohDCAMIA1JDQALIAlBAnQhCQwACwsgCSAARgRADwsDQCACIQwDQCAMIQcgByAJaiEKIAMgCWohCwNAIAcgCWohCCAH/QAEACEOIAcgAGr9AAQAIQ8gCP0ABAAhECAIIABq/QAEACERIAv9AAQAIRIgCyAAav0ABAAhEyAQIBL98gEgESAT/fIB/fEBIRQgECAT/fIBIBEgEv3yAf3wASEVIAcgDiAU/fAB/QsEACAHIABqIA8gFf3wAf0LBAAgCCAOIBT98QH9CwQAIAggAGogDyAV/fEB/QsEACAH/QAEECEOIAcgAGr9AAQQIQ8gCP0ABBAhECAIIABq/QAEECERIAv9AAQQIRIgCyAAav0ABBAhEyAQIBL98gEgESAT/fIB/fEBIRQgECAT/fIBIBEgEv3yAf3wASEVIAcgDiAU/fAB/QsEECAHIABqIA8gFf3wAf0LBBAgCCAOIBT98QH9CwQQIAggAGogDyAV/fEB/QsEECALQSBqIQsgB0EgaiEHIAcgCkkNAAsgCiAJaiEMIAwgDUkNAAsgCSAJaiEJIAkgAEkNAAsLywECAX8Ee0QYLURU+yEZQP0UIQcDQCAA/QAEACAD/QAEACAC/RT98gFEGC1EVPsh+T/9FP3yAf3wASEEIAT97AEgB/3zAf16IQUgBP3sASAFRAAAAGD7IRlA/RT98gH98QEgBUQAAADQpXeHvv0U/fIB/fEBIQYgBiAHIAb9DAAAAAAAAAAAAAAAAAAAAAD9Sf1O/fABIQYgACAEIAb9DAAAAAAAAACAAAAAAAAAAID9Uv0LBAAgAEEQaiEAIANBEGohAyADIAFJDQALCw=='
let compiled: WebAssembly.Module | undefined
let preparing: Promise<WebAssembly.Module | undefined> | undefined

/** Compile once on the host, alongside loading the worklet. Browsers without
 * SIMD or pages that disallow compilation keep the existing JS processor. */
export function prepareFourier() {
  if (compiled) return Promise.resolve(compiled)
  if (preparing) return preparing
  const building = (async () => {
    try {
      const bytes = Uint8Array.from(atob(fourierBytes), c => c.charCodeAt(0))
      compiled = await WebAssembly.compile(bytes)
      return compiled
    } catch {
      return undefined
    }
  })()
  // One deadline shared by parallel callers. A late result remains
  // available to later nodes. Timers are unavailable in some worklet scopes.
  if (typeof setTimeout === 'undefined') {
    preparing = building
    return building
  }
  preparing = new Promise<WebAssembly.Module | undefined>(resolve => {
    const timer = setTimeout(() => resolve(undefined), 50)
    void building.then(module => {
      if (typeof clearTimeout !== 'undefined') clearTimeout(timer)
      resolve(module)
    })
  })
  return preparing
}

/** Send the program to the audio thread without any shared buffers.
 * Some hosts can compile the module but cannot clone it into an audio scope. */
export function fourierNode(ctx: BaseAudioContext, name: string, options: AudioWorkletNodeOptions) {
  if (compiled) {
    try {
      return new AudioWorkletNode(ctx, name, {
        ...options, processorOptions: { ...options.processorOptions, fourierModule: compiled },
      })
    } catch {
      // Retry once with the original options, including the original error
      // behavior if the worklet itself is unavailable.
    }
  }
  return new AudioWorkletNode(ctx, name, options)
}

/** Serialize once per worklet module. A scope runs its processors serially
 * and each transform overwrites both inputs and copies both results out.
 * Share the plan and scratch across nodes, never the history of a sound. */
export function workletFourier(fallback: typeof fourier) {
  const plans = new Map<number, ReturnType<typeof fourier>>()
  const plain = new Map<number, ReturnType<typeof fourier>>()
  function javascript(size: number) {
    if (size < 4 || size > 8192 || !Number.isInteger(size) || (size & (size - 1))) return fallback(size)
    let plan = plain.get(size)
    if (!plan) {
      plan = fallback(size)
      plain.set(size, plan)
    }
    return plan
  }
  function make(module: WebAssembly.Module, size: number): ReturnType<typeof fourier> {
    try {
      // Six size-wide f64 planes followed by half a window of byte offsets.
      const bytes = size * 8, half = size / 2
      const pages = Math.ceil((6 * bytes + 4 * half) / 65536)
      const memory = new WebAssembly.Memory({ initial: pages, maximum: pages })
      const { fft } = new WebAssembly.Instance(module, { env: { memory } }).exports
      if (typeof fft !== 'function') return javascript(size)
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
      // Build the backup once at setup. A trap can have changed every byte
      // in scratch, but neither input has been touched yet.
      const backup = javascript(size)
      let failed = false
      return (re, im) => {
        if (failed) return backup(re, im)
        real.set(re)
        imag.set(im)
        try {
          fft(bytes, bytes / 2, 2 * bytes, 4 * bytes, 6 * bytes)
        } catch {
          failed = true
          return backup(re, im)
        }
        re.set(x)
        im.set(y)
      }
    } catch {
      return javascript(size)
    }
  }
  return (module?: WebAssembly.Module): typeof fourier => {
    if (!module) return javascript
    return size => {
      if (size < 4 || size > 8192 || !Number.isInteger(size) || (size & (size - 1))) return fallback(size)
      let plan = plans.get(size)
      if (!plan) {
        plan = make(module, size)
        plans.set(size, plan)
      }
      return plan
    }
  }
}

// Host-side synthesis and room preparation run synchronously between
// yields. Share only their scratch. A cold first attack never waits for
// compilation, and the next cache miss can pick up a late module.
const selectHost = workletFourier(fourier)
export function hostFourier(size: number) {
  if (!preparing) void prepareFourier()
  return selectHost(compiled)(size)
}
