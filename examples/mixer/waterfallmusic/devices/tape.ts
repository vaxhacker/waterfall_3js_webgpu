import { audioKernelFailure, requiredAudioKernel } from '@waterfallsim/sdk/audio/kernel'
import { rackTakes } from '@waterfallmusic/sdk/devices/recordings'
import type { Source } from '@waterfallmusic/sdk/devices/types'

// Pad numbers are stored in songs. Decode each short take once, independent
// of the audio context, the transport and any other channel's settings.
const decoded: Source[] = []
export function recording(pad: number): Source {
  const index = pad - 1
  if (decoded[index]) return decoded[index]!
  if (!rackTakes[index]) throw new RangeError('Unknown rack sound')
  const take = unpack('pad-' + pad, rackTakes[index]!)
  decoded[index] = take
  return take
}

// Generated from tools/tape-wasm/kernel.wat. Four pages of packed bytes,
// including four lookahead zeros, then six pages of mono Float32 output.
const encoded =
  'AGFzbQEAAAABEANgAAF/YAF/AX9gAn9/AX8DBAMAAQIFBAEBCgoGBgF/AUEgCwcTAgZtZW1vcnkCAAZkZWNvZGUAAgqcAgMxAQF/IwBBA3YhACAALQAAQRh0IAAtAAFBEHRyIAAtAAJBCHQgAC0AA3JyIwBBB3F0CyABAX8gAEUEQEEADwsQAEEgIABrdiEBIwAgAGokACABC8YBAQp/QSAkAAJAA0AgAiABTw0BIAJB/wFxRQRAQQIQASEDQQQQASEECxAAQX9zZyEFIAVBGE8EQCMAQRhqJABBFBABIQYFIwBBASAFamokACAFIAR0IAQQAXIhBgsgBkEBdkEAIAZBAXFrcyEHIAlBACADGyAJQQJsIAprIAkgCmtBA2wgC2ogA0ECRhsgA0ECSRshCCAKIQsgCSEKIAggB2ohCSAAIAmyQwAAADiUOAIAIABBBGohACACQQFqIQIMAAsLIwAL'
const outputOffset = 4 * 65536
const maxBytes = outputOffset - 4
const maxFrames = (6 * 65536) / 4

interface Decoder {
  bytes: Uint8Array
  samples: Float32Array
  decode(dest: number, frames: number): number
}
let decoder: Decoder | undefined
let failure: Error | undefined

// A worker may receive its first job in the same turn as the recording bank.
// Compile this small, scalar module once at first use, before decoding any PCM.
// The page and each channel worker own separate scratch. The pad worklet gets
// decoded samples from the page and never compiles this module in process().
function requireDecoder(): Decoder {
  if (failure) throw failure
  if (decoder) return decoder
  let module: WebAssembly.Module
  try {
    module = requiredAudioKernel(encoded, 'Recording decoder')
  } catch (error) {
    // The shared compiler has reported the reason. Latch that same error.
    failure = error as Error
    throw error
  }
  try {
    const { memory, decode } = new WebAssembly.Instance(module).exports
    if (
      !(memory instanceof WebAssembly.Memory) ||
      memory.buffer.byteLength !== 10 * 65536 ||
      typeof decode !== 'function'
    )
      throw Error('Invalid recording decoder exports')
    decoder = {
      bytes: new Uint8Array(memory.buffer, 0, outputOffset),
      samples: new Float32Array(memory.buffer, outputOffset, maxFrames),
      decode: decode as Decoder['decode'],
    }
    return decoder
  } catch (cause) {
    failure = audioKernelFailure('Recording decoder', 'setup failed', cause)
    throw failure
  }
}

function invalid(): never {
  throw new RangeError('Invalid packed recording')
}

function copy(bytes: Uint8Array, data: string) {
  for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i)
  bytes.fill(0, data.length, data.length + 4)
}

function checkEnd(data: string, cursor: number) {
  const pad = data.length * 8 - cursor
  if (!Number.isInteger(pad) || pad < 0 || pad > 7) invalid()
  if (data.charCodeAt(data.length - 1) & ((1 << pad) - 1)) invalid()
}

function readSamples(data: string, count: number) {
  const { bytes, samples, decode } = requireDecoder()
  let cursor: number
  try {
    copy(bytes, data)
    cursor = decode(outputOffset, count)
  } catch (cause) {
    // A trap can leave partial PCM in the shared page. Retire it for the
    // lifetime of this realm. Only complete, validated takes enter the cache.
    decoder = undefined
    failure = audioKernelFailure('Recording decoder', 'decode failed', cause)
    throw failure
  }
  checkEnd(data, cursor)
  const left = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const x = samples[i]!
    if (!(x >= -1 && x < 1)) invalid()
    left[i] = x
  }
  return left
}

// Reads a take packed without loss by build/legowelt-pads.mjs. Each block
// of 256 samples names a predictor and Rice code width. Even silence needs
// one bit per sample plus the six header bits per block.
export function unpack(id: string, data: string): Source {
  if (typeof data !== 'string' || data.length > 4 * (maxBytes / 3)) invalid()
  let bytes: string
  try {
    bytes = atob(data)
  } catch {
    invalid()
  }
  if (bytes.length < 5 || bytes.length > maxBytes) invalid()
  const count =
    bytes.charCodeAt(0) * 0x1000000 +
    (bytes.charCodeAt(1) << 16) +
    (bytes.charCodeAt(2) << 8) +
    bytes.charCodeAt(3)
  if (!count || count > maxFrames || count + 6 * Math.ceil(count / 256) > (bytes.length - 4) * 8) invalid()
  const left = readSamples(bytes, count)
  return Object.freeze({ id, left, right: left, rate: 32000 })
}

// One-shot read in source frames. Beyond the tail a drum stays silent.
export function readTake(take: Source, position: number) {
  const i = Math.floor(position)
  const a = take.left[i] ?? 0
  return a + ((take.left[i + 1] ?? 0) - a) * (position - i)
}

// Build an internal stereo strip from a recording. Short hits can be
// retriggered at regular intervals for the slice and grain readers.
export function stripFromTake(pad: number, id: string, repeats = 1, speed = 1): Source {
  const take = recording(pad)
  const rate = take.rate
  const left = new Float32Array(rate * 2),
    right = new Float32Array(left.length)
  const span = left.length / repeats
  for (let i = 0; i < left.length; i++) {
    const age = i % span
    const position = age * speed
    const level = Math.min(1, age / 20, (span - age - 1) / 210)
    const main = readTake(take, position)
    const side = 0.18 * readTake(take, position - 173)
    left[i] = (main + side) * level
    right[i] = (main - side) * level
  }
  return { id, left, right, rate }
}
