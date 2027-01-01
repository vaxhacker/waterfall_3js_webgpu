export function download(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export type WaveBits = 16 | 24 | 32
export type WaveDither = 'auto' | 'off'
export interface WaveOptions {
  /** Auto adds triangular dither on final integer output. Raw conversions default to off. */
  dither?: WaveDither
  /** 16 and 24 are whole numbers. 32 is floating point, which cannot clip. */
  bits?: WaveBits
  /** The level that becomes full scale. Pass the peak to normalize. */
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

function encode(channels: Float32Array[], bits: WaveBits, full: number, dither: WaveDither, start: number) {
  // Draw two uniforms per channel at each absolute frame. Indexing the noise
  // keeps files reproducible across worker retries, silence and block sizes.
  function uniform(index: number) {
    let x = Math.imul(index + 1, 0x9e3779b1)
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296
  }
  let clipped = false
  let silent = true
  const float = bits === 32
  const frame = bits / 4
  const view = new DataView(new ArrayBuffer(channels[0]!.length * frame))
  const top = 2 ** (bits - 1)
  for (const channel of [0, 1]) {
    const input = channels[channel]!
    let draw = start * 4 + channel * 2
    let offset = (frame / 2) * channel
    for (const sample of input) {
      const value = Number.isFinite(sample) ? sample / full : 0
      if (float) {
        view.setFloat32(offset, value, true)
        if (silent && Math.fround(value) !== 0) silent = false
      } else {
        if (value > 1 || value < -1) clipped = true
        // Preserve digital silence. Measure overload before adding ±1 LSB.
        const noise = dither === 'auto' && value !== 0 ? uniform(draw) - uniform(draw + 1) : 0
        draw += 4
        const level = Math.max(-top, Math.min(top - 1, Math.round(value * top + noise)))
        if (level !== 0) silent = false
        if (bits === 16) view.setInt16(offset, level, true)
        else {
          view.setUint16(offset, level & 0xffff, true)
          view.setInt8(offset + 2, level >> 16)
        }
      }
      offset += frame
    }
  }
  return { blob: new Blob([view]), clipped, silent }
}

function header(frames: number, rate: number, bits: WaveBits) {
  const float = bits === 32
  const frame = bits / 4
  const bytes = frames * frame
  // A floating point file also states its length in frames.
  const head = float ? 58 : 44
  const view = new DataView(new ArrayBuffer(head))
  function tag(at: number, name: string) {
    for (let i = 0; i < name.length; i++) view.setUint8(at + i, name.charCodeAt(i))
  }
  tag(0, 'RIFF')
  view.setUint32(4, head - 8 + bytes, true)
  tag(8, 'WAVEfmt ')
  view.setUint32(16, float ? 18 : 16, true)
  view.setUint16(20, float ? 3 : 1, true)
  view.setUint16(22, 2, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * frame, true)
  view.setUint16(32, frame, true)
  view.setUint16(34, bits, true)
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
  { bits = 16, full = 1, dither = 'off' }: WaveOptions = {},
) {
  if (!Number.isSafeInteger(lead) || lead < 0 || lead > buffer.length)
    throw new RangeError('The WAV lead must be a whole number of frames inside the buffer.')
  const head = header(buffer.length - lead, buffer.sampleRate, bits)
  const channels = [0, 1].map(side => buffer.getChannelData(side).subarray(lead))
  const { blob, clipped, silent } = encode(channels, bits, full === 0 ? 1 : full, dither, 0)
  return { blob: file([head, blob]), clipped, silent }
}

function openWorker() {
  if (typeof Worker === 'undefined') return
  try {
    const code = `const measure = ${measure.toString()}, encode = ${encode.toString()}
      onmessage = ({ data: { channels, bits, full, dither, start } }) =>
        postMessage(full === undefined ? measure(channels) : encode(channels, bits, full, dither, start))`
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

type Block = number | ReturnType<typeof encode>

async function send(
  worker: Worker,
  input: Float32Array[],
  bits: WaveBits,
  dither: WaveDither,
  start: number,
  full?: number,
  signal?: AbortSignal,
) {
  let abort: (() => void) | undefined
  try {
    return await new Promise<Block>((resolve, reject) => {
      abort = () => reject(signal?.reason)
      signal?.addEventListener('abort', abort)
      worker.onmessage = event => resolve(event.data)
      worker.onerror = event => {
        event.preventDefault()
        reject(event)
      }
      worker.onmessageerror = reject
      // Transfer copies only. The second pass and any retry still need the original samples.
      const channels = input.map(channel => channel.slice())
      worker.postMessage(
        { channels, bits, full, dither, start },
        channels.map(channel => channel.buffer),
      )
    })
  } finally {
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
  const parts: BlobPart[] = [header(length, sampleRate, bits)]
  const channels = [buffer.getChannelData(0), buffer.getChannelData(1)]
  const frames = 65536 // One 512 KiB stereo transfer in flight at a time.
  const passes = normalizationFloor === undefined ? 1 : 2
  let peak = 0
  let clipped = false
  let silent = true
  let worker = openWorker()
  async function process(input: Float32Array[], start: number, full?: number) {
    if (worker) {
      try {
        return await send(worker, input, bits, dither, start, full, signal)
      } catch {
        // A worker may fail after startup. Resume locally at this block.
        worker.terminate()
        worker = undefined
        signal?.throwIfAborted()
      }
    }
    await yieldToPage()
    signal?.throwIfAborted()
    return full === undefined ? measure(input) : encode(input, bits, full, dither, start)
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
        if (typeof block === 'number') peak = Math.max(peak, block)
        else {
          parts.push(block.blob)
          clipped ||= block.clipped
          silent &&= block.silent
        }
        progress?.((pass + end / length) / passes)
        signal?.throwIfAborted()
      }
      if (normalizationFloor !== undefined) full = peak > 0 && peak >= normalizationFloor ? peak : 1
    }
    return { blob: file(parts), clipped, silent }
  } finally {
    worker?.terminate()
  }
}
