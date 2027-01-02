import {
  ditherModule,
  ditherPlan,
  prepareDither,
  type DitherPlan,
  type WaveDither,
} from '@waterfallmusic/sdk/dither'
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
  for (const input of channels)
    for (const x of input) {
      if (!Number.isFinite(x)) throw Error('Invalid WAV sample. No file was saved.')
      peak = Math.max(peak, Math.abs(x))
    }
  return peak
}

// Serialized into the worker. Keep the factory self-contained. Only the scratch memory
// belongs to the instance. The last acknowledged history belongs to the export job.
function makeEncoder(module?: WebAssembly.Module) {
  function instantiate(program: WebAssembly.Module) {
    const { memory, channel } = new WebAssembly.Instance(program).exports
    if (
      !(memory instanceof WebAssembly.Memory) ||
      typeof channel !== 'function' ||
      memory.buffer.byteLength !== 11 * 65536
    )
      throw Error('Invalid WAV WebAssembly kernel.')
    // Fixed 11-page ABI in tools/dither-wasm/kernel.wat. Four pages hold
    // one float channel, six hold interleaved 24-bit stereo, and the last
    // holds two four-number checkpoints for noise shaping and silence.
    return {
      input: new Float32Array(memory.buffer, 0, 65536),
      output: new Uint8Array(memory.buffer, 0x40000, 65536 * 6),
      state: new Float64Array(memory.buffer, 0xa0000, 8),
      channel,
    }
  }
  const wasm = module && instantiate(module)
  function result(blob: Blob, flags: number, state: Float64Array) {
    // Bits 0..5 denote overload, nonzero output, L/R input, Auto Black and saturation.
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
    if (channels[1]!.length !== length) throw Error('WAV stereo channel sizes differ.')
    if (!(full > 0 && Number.isFinite(full))) throw Error('Invalid WAV scale.')
    // IEEE float is an explicit format with no quantization or dither.
    if (bits === 32) {
      const view = new DataView(new ArrayBuffer(length * stride))
      let flags = 0
      for (let side = 0; side < 2; side++) {
        let offset = side * 4
        for (const sample of channels[side]!) {
          const value = sample / full
          const stored = Math.fround(value)
          if (!Number.isFinite(stored)) throw Error('Invalid WAV sample. No file was saved.')
          view.setFloat32(offset, stored, true)
          if (value !== 0) flags |= 4 << side
          if (stored !== 0) flags |= 2
          offset += stride
        }
      }
      return result(new Blob([view]), flags, history)
    }
    if (!wasm) throw Error('Integer WAV export requires the WebAssembly dither module.')
    if (length > wasm.input.length) throw RangeError('WAV block exceeds 65,536 frames.')
    const first = start * 4
    let flags = 0
    wasm.state.set(history)
    for (let side = 0; side < 2; side++) {
      const input = channels[side]!
      wasm.input.set(input)
      const status = wasm.channel(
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
      // Bit 4 marks both invalid input and intentional Auto Black.
      // Inspect only a channel which reported a reset. Never let a
      // partial channel or a trap reach the finished file.
      if (!Number.isInteger(status) || status < 0 || status > 63) throw Error('Invalid WAV kernel result.')
      if (status & 16) {
        for (const sample of input) {
          if (!Number.isFinite(sample / full)) throw Error('Invalid WAV sample. No file was saved.')
        }
      }
      flags |= status
    }
    if (!wasm.state.every(Number.isFinite)) throw Error('Invalid WAV kernel state.')
    return result(new Blob([wasm.output.subarray(0, length * stride)]), flags, wasm.state.slice())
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
    invalid: false,
  }
}

function header(frames: number, rate: number, bits: WaveBits, shift: number) {
  // Decoders including FFmpeg infer packed width from valid bits. With a whole byte
  // of padding they can misread the duration or signedness. Keep the standard PCM tag there.
  if (shift >= 8) shift = 0
  if (bits !== 16 && bits !== 24 && bits !== 32) throw RangeError('Unsupported WAV bit depth.')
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
  const encode = makeEncoder(bits === 32 ? undefined : ditherModule())
  const scale = full === undefined || full === 0 ? 1 : full * plan.normalization
  const parts: BlobPart[] = [head]
  let flags = 0
  let state: Float64Array = initialHistory(plan.hold)
  for (let start = 0; start < buffer.length - lead; start += 65536) {
    const end = Math.min(buffer.length - lead, start + 65536)
    const block = encode(
      channels.map(side => side.subarray(start, end)),
      bits,
      scale,
      plan,
      start,
      state,
    )
    if (block.blob.size !== (end - start) * (bits / 4)) throw Error('Incomplete WAV block.')
    parts.push(block.blob)
    flags |= block.flags
    state = block.state
  }
  return finish(file(parts), flags, plan)
}

function openWorker() {
  // The headless SDK has no page to block. A browser job always belongs
  // to a worker from start to finish, even if a browser policy refuses one.
  if (typeof Worker === 'undefined' && typeof document === 'undefined') return
  if (typeof Worker === 'undefined') throw Error('WAV export requires a worker.')
  try {
    const code = `const measure = ${measure.toString()}, create = ${makeEncoder.toString()}
      let encode
      // A module that fails to deserialize triggers messageerror on this end.
      // Tell the host immediately so the entire job is discarded.
      onmessageerror = () => postMessage(null)
      onmessage = ({ data: { channels, bits, full, plan, start, state, module } }) => {
        try {
          if (full === undefined) return postMessage({ start, result: measure(channels) })
          encode ??= create(module)
          postMessage({ start, result: encode(channels, bits, full, plan, start, state) })
        } catch (error) {
          postMessage({ start, error: error.message || 'WAV encoding failed.' })
        }
      }`
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
    try {
      return new Worker(url)
    } finally {
      URL.revokeObjectURL(url)
    }
  } catch (cause) {
    throw new Error('WAV export could not start its worker. Check the browser worker policy.', { cause })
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
  let abort: (() => void) | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await new Promise<Block>((resolve, reject) => {
      abort = () => reject(signal?.reason)
      signal?.addEventListener('abort', abort)
      timer = setTimeout(() => reject(Error('WAV worker timed out. No file was saved.')), 30_000)
      worker.onmessage = ({ data }) => {
        if (data?.error) reject(Error('WAV worker failed. ' + data.error))
        else if (data?.start !== start) reject(Error('WAV worker returned an unreadable or misplaced block.'))
        else resolve(data.result)
      }
      worker.onerror = event => {
        event.preventDefault()
        reject(Error(event.message || 'WAV worker stopped. No file was saved.'))
      }
      worker.onmessageerror = () => reject(Error('WAV worker reply could not be decoded.'))
      // Transfer copies only. Never detach audio owned by the project.
      const channels = input.map(channel => channel.slice())
      try {
        worker.postMessage(
          { channels, bits, full, plan, start, state, module },
          channels.map(channel => channel.buffer),
        )
      } catch (cause) {
        reject(new Error('WAV worker could not receive the audio or WebAssembly module.', { cause }))
      }
    })
  } finally {
    if (timer !== undefined) clearTimeout(timer)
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

// Compilation is shared across jobs. Cancelling this export releases its
// listener immediately and leaves the pending module to its own deadline.
async function waitForDither(signal?: AbortSignal) {
  const ready = prepareDither()
  if (!signal) return ready
  let cancel: (() => void) | undefined
  try {
    return await new Promise<WebAssembly.Module>((resolve, reject) => {
      cancel = () => reject(signal.reason)
      signal.addEventListener('abort', cancel)
      ready.then(resolve, reject)
    })
  } finally {
    if (cancel) signal.removeEventListener('abort', cancel)
  }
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
  const module = bits === 32 ? undefined : await waitForDither(signal)
  signal?.throwIfAborted()
  const worker = openWorker()
  const direct = worker ? undefined : makeEncoder(module)
  async function process(input: Float32Array[], start: number, full?: number) {
    if (worker) {
      const program = full !== undefined && !start ? module : undefined
      return send(worker, input, bits, plan, start, state, program, full, signal)
    }
    await yieldToPage()
    signal?.throwIfAborted()
    if (full === undefined) return measure(input)
    return direct!(input, bits, full, plan, start, state)
  }

  try {
    let full = normalizationFloor === undefined ? 1 : undefined
    for (let pass = 0; pass < passes; pass++) {
      for (let start = 0; start < length; start += frames) {
        const end = Math.min(length, start + frames)
        const block = await process(
          channels.map(channel => channel.subarray(start, end)),
          start,
          full,
        )
        if (full === undefined) {
          if (typeof block !== 'number' || !Number.isFinite(block) || block < 0)
            throw Error('Invalid WAV peak.')
          peak = Math.max(peak, block)
        } else {
          if (
            !block ||
            typeof block === 'number' ||
            !(block.blob instanceof Blob) ||
            block.blob.size !== (end - start) * (bits / 4) ||
            !(block.state instanceof Float64Array) ||
            block.state.length !== 8 ||
            !block.state.every(Number.isFinite) ||
            !Number.isInteger(block.flags) ||
            block.flags < 0 ||
            block.flags > 63
          )
            throw Error('Invalid or incomplete WAV block. No file was saved.')
          parts.push(block.blob)
          flags |= block.flags
          state = block.state
        }
        if (pass + 1 !== passes || end !== length) progress?.((pass + end / length) / passes)
        signal?.throwIfAborted()
      }
      if (normalizationFloor !== undefined)
        full = peak > 0 && peak >= normalizationFloor ? peak * plan.normalization : 1
    }
    const result = finish(file(parts), flags, plan)
    progress?.(1)
    signal?.throwIfAborted()
    return result
  } finally {
    worker?.terminate()
  }
}
