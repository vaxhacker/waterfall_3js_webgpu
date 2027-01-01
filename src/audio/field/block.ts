// Generated from tools/mic-wasm/kernel.wat. Keep the bytes inline for offline use.
const encoded = 'AGFzbQEAAAABLwdgA3x8fwF8YAJ8fwF8YAR8f39/AXxgA3x8fwJ8fGAEfHx8fwF8YAJ/fwBgAX8AAwkIAAABAgMEBQYFBAEBAQEHEAIGbWVtb3J5AgADcnVuAAcKwAoILgECfCACKwMAIQMgAyABIAAgA6GioCEEIAJEAAAAAAAAAEAgBKIgA6E5AwAgBAshAQF8IAIrAwAhAyADIAEgACADoaKgIQMgAiADOQMAIAMLKAEBfCAAIAErAwChQcA4KwMAoiECIAEgAEHIOCsDACACoqA5AwAgAgvVAQEHfCAAIAAgASsDgAEgAhABoSEEIARB0DgrAwAgAkEIahABIQUgBEHYOCsDACACQRBqEAEhBiAEIAErA2ggBaKgIAErA3AgBCAGoaKgIQAgACABKwN4IAJBGGoQASEAIAMrAwAhByADKwMIIQggASsDsAEgB6IgASsDuAEgACAIoaKgIQkgCCABKwO4ASAHoqAgASsDwAEgACAIoaKgIQogA0QAAAAAAAAAQCAJoiAHoTkDACADRAAAAAAAAABAIAqiIAihOQMIIAAgCSABKwPIAaKgC8gBAQZ8IAIrA9ABRC1DHOviNho/IAIrA9gBpaMhAyADIACiQeA4KwMAIAJB4AJqEAAhBCADIAGiQeA4KwMAIAJB6AJqEAAhBSAEIASiIAUgBaKgIQYgBkHoOCsDACACQfACahAAQeg4KwMAIAJB+AJqEAAhBkQAAAAAAADwP0QAAAAAAADwPyAGoJ+jIQdEAAAAAAAA8D8gB0QAAAAAAADwP6FB8DgrAwAgAkGAA2oQAUHwOCsDACACQYgDahABoCEIIAggByAIoQskACAAIAGiIAIgAEH4OCsDACADEABB+DgrAwAgA0EIahAAoqALMgEBfwNAIAAgACABai0AoANBA3RqIQIgAisDgCBBgDkrAwAgAhABGiABQQFrIgENAAsLygUCBH8UfANAIAIqAgC7IQUgBUGAOBACIQsgAioCgAS7IQYgBkGIOBACIQwgAioCgAi7IQcgB0GQOBACIQ0gAioCgAy7IQggCEGYOBACIQ4gAioCgBC7IQkgCUGgOBACIQ8gAioCgBS7IQogCkGoOBACIRBEAAAAAAAAAAAhFUQAAAAAAAAAACEWRAAAAAAAAAAAIRdEAAAAAAAAAAAhGEGAwAAhAQNAIAErA5ADRAAAAAAAAAAAYgRAIAEtAKADIgQEQCABIAQQBgsgASsDACAHoiABKwMIIAiioCABKwMQIAmioCABKwMYIAqioCABKwNAIAWioCABKwNIIAaioCERIBEgASsDkAEgASsDACANoiABKwNAIAuioKIgASsDmAEgASsDCCAOoiABKwNIIAyioKKgIAErA6ABIAErAxCiIA+ioCABKwOoASABKwMYoiAQoqCgIREgESABIAFB4AFqIAFBoAJqEAMhESABKwMgIAeiIAErAyggCKKgIAErAzAgCaKgIAErAzggCqKgIAErA1AgBaKgIAErA1ggBqKgIRIgEiABKwOQASABKwMgIA2iIAErA1AgC6KgoiABKwOYASABKwMoIA6iIAErA1ggDKKgoqAgASsDoAEgASsDMKIgD6KgIAErA6gBIAErAziiIBCioKAhEiASIAEgAUGAAmogAUHAAmoQAyESIBEgEiABEAQhFCETIBEgEyAUIAFBsAJqEAUhESASIBMgFCABQdACahAFIRIgASABKwOYAyARmSASmaWlOQOYAyAVIBEgASsDiAGioCEVIBYgEiABKwOIAaKgIRYgFyARIAErA2CioCEXIBggEiABKwNgoqAhGAsgAUGABGohASABIABJDQALIAJBAXQhAyADIBU5A4AYIAMgFjkDgCAgAyAXOQOAKCADIBg5A4AwIAJBBGohAiACQYAESQ0ACws='

let prepared: Promise<WebAssembly.Module | undefined> | undefined

// Compile once outside the worklet. The ordinary desk is also the fallback
// on browsers that disable compilation or module cloning.
export function prepareStudioBlock() {
  prepared ??= compile()
  return prepared
}

async function compile() {
  try {
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0))
    return await WebAssembly.compile(bytes)
  } catch {
    return undefined
  }
}

// Serialized into the worklet. This one-page layout matches kernel.wat.
// The JS and Wasm paths own views of the same history. No buffer copying
// or filter reset is needed when a user edits, listens or changes models.
export function studioBlock(module: WebAssembly.Module | undefined, rate: number, slew: number) {
  if (!module) return
  try {
    const { memory, run } = new WebAssembly.Instance(module).exports
    if (!(memory instanceof WebAssembly.Memory) || typeof run !== 'function') return
    // Capture the checked export for the worklet's process callback.
    const renderBlock = run
    const bytes = memory.buffer
    const input = Array.from({ length: 6 }, (_, j) => new Float32Array(bytes, j * 512, 128))
    const mix = new Float64Array(bytes, 3072, 512)
    const split = new Float64Array(bytes, 7168, 6)
    // Mirror the slot stride in the target table. The edit list follows
    // the 52 doubles in each slot, leaving both hosts on the same ramp.
    const slots = Array.from({ length: 8 }, (_, j) => {
      const start = 8192 + 512 * j
      return {
        state: new Float64Array(bytes, start, 52),
        edits: new Uint8Array(bytes, start + 416, 29),
        target: new Float64Array(bytes, start + 4096, 28),
      }
    })
    const g = Math.tan(Math.PI * Math.min(.43, 3000 / rate))
    const ease = (hz: number) => 1 - Math.exp(-2 * Math.PI * Math.min(hz, rate * .43) / rate)
    const pole = (hz: number) => {
      const t = Math.tan(Math.PI * Math.min(.24, hz / rate))
      return t / (1 + t)
    }
    const bass = Math.tan((Math.PI * 2300) / rate)
    new Float64Array(bytes, 7232, 9).set([
      1 / (1 + g), g - 1, ease(270), ease(3700), pole(2850), pole(3500),
      1 - Math.exp((-2 * Math.PI * 18) / rate), bass / (1 + bass), slew,
    ])

    type Stand = { active: boolean, removing?: boolean, cross: number, blend: number }
    function process(stands: Stand[], stereo: Float32Array[], quad: Float32Array[], peaks?: Float32Array) {
      let end = 8192
      for (let j = 0; j < 8; j++) {
        const v = stands[j]!
        // The head-shadow delay line and removal fade live in JS.
        if (v.active && (v.cross || v.blend || v.removing)) return false
        slots[j]!.state[50] = v.active ? 1 : 0
        slots[j]!.state[51] = 0
        if (v.active) end = 8192 + (j + 1) * 512
      }
      if (end === 8192) return false
      for (let j = 0; j < 6; j++) {
        const channel = j < 2 ? stereo[j] ?? stereo[0] : quad[j - 2]
        if (!channel) input[j]!.fill(0)
        else if (channel.length !== 128) return false
        else input[j]!.set(channel)
      }
      renderBlock(end)
      if (peaks) for (let j = 0; j < 8; j++) peaks[j] = Math.max(peaks[j]!, slots[j]!.state[51]!)
      return true
    }
    return { slots, split, mix, process }
  } catch {
    // Instantiation or fixed-memory allocation failed before the first sample.
    return undefined
  }
}
