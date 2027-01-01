import { ditherPlan, prepareDither, type DitherPlan, type WaveDither } from '@waterfallmusic/sdk/dither'
export type { DitherSettings, WaveDither } from '@waterfallmusic/sdk/dither'

export function download(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export type WaveBits = 16 | 24 | 32
export interface WaveOptions {
  /** Auto adds triangular dither on final integer output. Raw conversions default to off. */
  dither?: WaveDither
  /** 16 and 24 are whole numbers. 32 is floating point, which cannot clip. */
  bits?: WaveBits
  /** Pass the peak to normalize. Custom dither leaves a few quantizer steps of headroom. */
  full?: number
}

// These two functions also run in a worker. Keep them self-contained.
function measure(channels: Float32Array[]) {
  let peak = 0
  // One bad sample must not spoil the scale for the entire file.
  for (const input of channels)
    for (const x of input) if (Number.isFinite(x)) peak = Math.max(peak, Math.abs(x))
  return peak
}

// Serialized into the worker. Keep the factory self-contained. Only the scratch memory
// belongs to the instance. The last acknowledged history belongs to the export job.
function makeEncoder(module?: WebAssembly.Module) {
  function instantiate() {
    if (!module) return
    try {
      const { memory, channel } = new WebAssembly.Instance(module).exports
      if (!(memory instanceof WebAssembly.Memory) || typeof channel !== 'function') return
      return {
        input: new Float32Array(memory.buffer, 0, 65536),
        output: new Uint8Array(memory.buffer, 0x40000, 65536 * 6),
        state: new Float64Array(memory.buffer, 0xa0000, 8),
        channel,
      }
    } catch {
      return
    }
  }
  let wasm = instantiate()
  function uniform(index: number, seed: number) {
    let x = Math.imul(index + 1, 0x9e3779b1) ^ seed
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296
  }
  function result(blob: Blob, flags: number, state: Float64Array) {
    // Bits 0..6 are source overload, nonzero output, L/R input, blacked silence,
    // saturation and a non-finite sample replaced by zero.
    return { blob, flags, state }
  }
  return function encode(
    channels: Float32Array[],
    bits: WaveBits,
    full: number,
    plan: DitherPlan,
    start: number,
    history: Float64Array,
  ) {
    const stride = bits / 4
    const length = channels[0]!.length
    const { top, shift, mode, a, b, color, gain, hold, seed } = plan
    // Each stream has its own sequence, independent of the block schedule or retries.
    const first = start * 4
    if (wasm && bits !== 32 && length <= wasm.input.length) {
      try {
        let flags = 0
        wasm.state.set(history)
        for (let side = 0; side < 2; side++) {
          const input = channels[side]!
          wasm.input.set(input)
          let status = wasm.channel(
            length,
            side,
            stride,
            full,
            first + side * 2,
            top,
            shift,
            mode,
            a,
            b,
            color,
            gain,
            hold,
            seed,
          )
          // The kernel uses a single reset flag for silence and invalid samples.
          // Only inspect a channel that reported a reset. Use the incoming checkpoint
          // so a run of zeros across two blocks gets the same notice as in JS.
          if (status & 16) {
            status &= ~16
            let zeros = history[side * 4 + 3]!
            for (let i = 0; i < length; i++) {
              const value = input[i]! / full
              if (!Number.isFinite(value)) {
                status |= 64
                zeros++
              } else if (value !== 0) zeros = 0
              else if (hold >= 0 && ++zeros > hold) status |= 16
            }
          }
          flags |= status
        }
        return result(new Blob([wasm.output.subarray(0, length * stride)]), flags, wasm.state.slice())
      } catch {
        // The input and the previous checkpoint still belong to us. Retry exactly this block.
        wasm = undefined
      }
    }
    const view = new DataView(new ArrayBuffer(length * stride))
    const state = history.slice()
    let flags = 0
    for (let side = 0; side < 2; side++) {
      const p = side * 4
      let e1 = state[p]!,
        e2 = state[p + 1]!,
        last = state[p + 2]!,
        zeros = state[p + 3]!
      let draw = first + side * 2
      let offset = (side * stride) / 2
      for (const sample of channels[side]!) {
        const value = sample / full
        const valid = Number.isFinite(value)
        if (valid && value !== 0) flags |= 4 << side
        if (bits === 32) {
          view.setFloat32(offset, valid ? value : 0, true)
          if (!valid) flags |= 64
          if (valid && Math.fround(value) !== 0) flags |= 2
        } else {
          zeros = valid && value !== 0 ? 0 : zeros + 1
          if (!valid || (hold >= 0 && zeros > hold)) {
            e1 = e2 = last = 0
            flags |= valid ? 16 : 64
          } else {
            if (Math.abs(value) > 1) flags |= 1
            let noise = 0
            if (mode === 0) {
              const t = uniform(draw, seed) - uniform(draw + 1, seed)
              noise = gain * (t + color * last)
              last = t
            } else if (mode === 1) noise = uniform(draw, seed) - 0.5
            const w = value * top - a * e1 + b * e2
            let q = mode === 3 ? Math.trunc(w) : Math.round(w + noise)
            if (q < -top || q >= top) {
              flags |= 32
              q = Math.max(-top, Math.min(top - 1, q))
              e1 = e2 = last = 0
            } else {
              e2 = e1
              e1 = q - w
            }
            const code = q << shift
            if (code) flags |= 2
            view.setUint16(offset, code & 0xffff, true)
            if (bits === 24) view.setInt8(offset + 2, code >> 16)
          }
          draw += 4
        }
        offset += stride
      }
      state.set([e1, e2, last, zeros], p)
    }
    return result(new Blob([view]), flags, state)
  }
}

function initialHistory(hold: number) {
  // Start black on an empty track, even at frame zero.
  return new Float64Array([0, 0, 0, Math.max(0, hold), 0, 0, 0, Math.max(0, hold)])
}

function finish(blob: Blob, flags: number, plan: DitherPlan) {
  if (!plan.clip && flags & 33)
    throw new RangeError('PCM overload. Lower the mix or enable Clip. No file was saved.')
  return {
    blob,
    clipped: !!(flags & 1),
    silent: !(flags & 2),
    left: !!(flags & 4),
    right: !!(flags & 8),
    blacked: !!(flags & 16),
    saturated: !!(flags & 32),
    invalid: !!(flags & 64),
  }
}

function header(frames: number, rate: number, bits: WaveBits, shift: number) {
  // Decoders including FFmpeg infer packed width from valid bits. With a whole byte
  // of padding they can misread the duration or signedness. Keep the standard PCM tag there.
  if (shift >= 8) shift = 0
  const float = bits === 32
  const frame = bits / 4
  const bytes = frames * frame
  // A floating point file also states its length in frames.
  const head = float ? 58 : shift ? 68 : 44
  if (!Number.isSafeInteger(bytes) || bytes < 0 || bytes + head - 8 > 0xffffffff)
    throw new RangeError('The audio does not fit in a RIFF WAV file.')
  const view = new DataView(new ArrayBuffer(head))
  function tag(at: number, name: string) {
    for (let i = 0; i < name.length; i++) view.setUint8(at + i, name.charCodeAt(i))
  }
  tag(0, 'RIFF')
  view.setUint32(4, head - 8 + bytes, true)
  tag(8, 'WAVEfmt ')
  view.setUint32(16, float ? 18 : shift ? 40 : 16, true)
  view.setUint16(20, float ? 3 : shift ? 0xfffe : 1, true)
  view.setUint16(22, 2, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * frame, true)
  view.setUint16(32, frame, true)
  view.setUint16(34, bits, true)
  if (shift) {
    // WAVEFORMATEXTENSIBLE. The low padding bits are zero. Stereo FL/FR, PCM subformat.
    view.setUint16(36, 22, true)
    view.setUint16(38, bits - shift, true)
    view.setUint32(40, 3, true)
    new Uint8Array(view.buffer, 44, 16).set([
      1, 0, 0, 0, 0, 0, 0x10, 0, 0x80, 0, 0, 0xaa, 0, 0x38, 0x9b, 0x71,
    ])
  }
  if (float) {
    tag(38, 'fact')
    view.setUint32(42, 4, true)
    view.setUint32(46, frames, true)
  }
  tag(head - 8, 'data')
  view.setUint32(head - 4, bytes, true)
  return view
}

const file = (parts: BlobPart[]) => new Blob(parts, { type: 'audio/wav' })

/** The highest sample on either side. */
export function peakLevel(buffer: AudioBuffer) {
  return measure([buffer.getChannelData(0), buffer.getChannelData(1)])
}

// Stereo PCM, 16-bit by default. Keep the levels as mixed, clamping peaks to full scale.
export function wave(
  buffer: AudioBuffer,
  lead: number,
  { bits = 16, full, dither = 'off' }: WaveOptions = {},
) {
  if (!Number.isSafeInteger(lead) || lead < 0 || lead > buffer.length)
    throw new RangeError('The WAV lead must be a whole number of frames inside the buffer.')
  const channels = [0, 1].map(side => buffer.getChannelData(side).subarray(lead))
  const plan = ditherPlan(bits === 32 ? 'off' : dither, bits, buffer.sampleRate)
  const head = header(buffer.length - lead, buffer.sampleRate, bits, plan.shift)
  const { blob, flags } = makeEncoder()(
    channels,
    bits,
    full ? full * plan.normalization : 1,
    plan,
    0,
    initialHistory(plan.hold),
  )
  return finish(file([head, blob]), flags, plan)
}

function openWorker() {
  if (typeof Worker === 'undefined') return
  try {
    const code = `const measure = ${measure.toString()}, create = ${makeEncoder.toString()}
      let encode
      // A module that fails to deserialize triggers messageerror on this end.
      // Reply explicitly so the host can replay the unacknowledged block locally.
      onmessageerror = () => postMessage(null)
      onmessage = ({ data: { channels, bits, full, plan, start, state, module } }) => {
        if (full === undefined) return postMessage(measure(channels))
        encode ??= create(module)
        postMessage(encode(channels, bits, full, plan, start, state))
      }`
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
    try {
      return new Worker(url)
    } finally {
      URL.revokeObjectURL(url)
    }
  } catch {
    // The host can forbid blob workers.
    return
  }
}

type Block = number | ReturnType<ReturnType<typeof makeEncoder>>

async function send(
  worker: Worker,
  input: Float32Array[],
  bits: WaveBits,
  plan: DitherPlan,
  start: number,
  state: Float64Array,
  module: WebAssembly.Module | undefined,
  full?: number,
  signal?: AbortSignal,
) {
  let timeout: ReturnType<typeof setTimeout> | undefined
  let abort: (() => void) | undefined
  try {
    return await new Promise<Block>((resolve, reject) => {
      abort = () => reject(signal?.reason)
      signal?.addEventListener('abort', abort)
      // A dead worker can drop a message without reporting an error. Keep
      // the last acknowledged dither history until this exact block arrives.
      timeout = setTimeout(() => reject(new Error('WAV worker did not respond.')), 10000)
      worker.onmessage = ({ data }: MessageEvent<Block | null>) => {
        if (typeof data === 'number') {
          if (full === undefined && Number.isFinite(data) && data >= 0) return resolve(data)
        } else if (
          full !== undefined &&
          data?.blob instanceof Blob &&
          data.blob.size === input[0]!.length * (bits / 4) &&
          Number.isInteger(data.flags) &&
          data.flags >= 0 &&
          data.flags < 128 &&
          data.state instanceof Float64Array &&
          data.state.length === state.length &&
          data.state.every(Number.isFinite)
        )
          return resolve(data)
        reject(new Error('Invalid WAV worker reply.'))
      }
      worker.onerror = event => {
        event.preventDefault()
        reject(event)
      }
      worker.onmessageerror = reject
      // Transfer copies only. The second pass and any retry still need the original samples.
      const channels = input.map(channel => channel.slice())
      worker.postMessage(
        { channels, bits, full, plan, start, state, module },
        channels.map(channel => channel.buffer),
      )
    })
  } finally {
    if (timeout !== undefined) clearTimeout(timeout)
    if (abort) signal?.removeEventListener('abort', abort)
  }
}

export function yieldToPage() {
  if (typeof MessageChannel === 'undefined') return new Promise<void>(resolve => setTimeout(resolve, 0))
  return new Promise<void>(resolve => {
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = () => {
      port1.close()
      resolve()
    }
    port2.postMessage(null)
  })
}

/** Encode the finished stereo mix. When given a floor, normalize peaks at or above it. */
export async function waveAsync(
  buffer: AudioBuffer,
  bits: WaveBits = 16,
  normalizationFloor?: number,
  signal?: AbortSignal,
  progress?: (fraction: number) => void,
  dither: WaveDither = 'off',
) {
  signal?.throwIfAborted()
  const { length, sampleRate } = buffer
  const plan = ditherPlan(bits === 32 ? 'off' : dither, bits, sampleRate)
  const parts: BlobPart[] = [header(length, sampleRate, bits, plan.shift)]
  const channels = [buffer.getChannelData(0), buffer.getChannelData(1)]
  const frames = 65536 // One 512 KiB stereo transfer in flight at a time.
  const passes = normalizationFloor === undefined ? 1 : 2
  let peak = 0
  let flags = 0
  let state: Float64Array = initialHistory(plan.hold)
  const preparing = bits === 32 ? undefined : prepareDither()
  let module: WebAssembly.Module | undefined
  let worker = openWorker()
  let local: ReturnType<typeof makeEncoder> | undefined
  async function process(input: Float32Array[], start: number, full?: number) {
    if (worker) {
      try {
        return await send(
          worker,
          input,
          bits,
          plan,
          start,
          state,
          full !== undefined && !start ? module : undefined,
          full,
          signal,
        )
      } catch {
        // A worker may fail after startup. Resume locally at this block.
        worker.terminate()
        worker = undefined
        signal?.throwIfAborted()
      }
    }
    await yieldToPage()
    signal?.throwIfAborted()
    if (full === undefined) return measure(input)
    local ??= makeEncoder(module)
    return local(input, bits, full, plan, start, state)
  }

  try {
    let full = normalizationFloor === undefined ? 1 : undefined
    for (let pass = 0; pass < passes; pass++) {
      if (full !== undefined && preparing) {
        module = await preparing
        signal?.throwIfAborted()
      }
      for (let start = 0; start < length; start += frames) {
        const end = Math.min(length, start + frames)
        const block = await process(
          channels.map(channel => channel.subarray(start, end)),
          start,
          full,
        )
        if (typeof block === 'number') peak = Math.max(peak, block)
        else {
          parts.push(block.blob)
          flags |= block.flags
          state = block.state
        }
        progress?.((pass + end / length) / passes)
        signal?.throwIfAborted()
      }
      if (normalizationFloor !== undefined)
        full = peak > 0 && peak >= normalizationFloor ? peak * plan.normalization : 1
    }
    return finish(file(parts), flags, plan)
  } finally {
    worker?.terminate()
  }
}
