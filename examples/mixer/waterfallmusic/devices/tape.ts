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

// The first note can use the JS reader immediately. Never compile, wait or
// grow memory on a cache miss. Each scope has its own synchronous scratch.
async function prepare() {
  try {
    const binary = Uint8Array.from(atob(encoded), c => c.charCodeAt(0))
    const module = await WebAssembly.compile(binary)
    const { memory, decode } = new WebAssembly.Instance(module).exports
    if (!(memory instanceof WebAssembly.Memory) || typeof decode !== 'function') return
    decoder = {
      bytes: new Uint8Array(memory.buffer, 0, outputOffset),
      samples: new Float32Array(memory.buffer, outputOffset, maxFrames),
      decode: decode as Decoder['decode'],
    }
  } catch {
    // WebAssembly may be disabled, including by the page's policy.
  }
}
void prepare()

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

// A word always covers at least 25 upcoming bits. Count leading ones in
// one operation, including the escape for an unusually large step.
function readWords(data: string, count: number) {
  const bytes = new Uint8Array(data.length + 4)
  copy(bytes, data)
  let at = 32
  function word() {
    const i = at >>> 3
    const x = (bytes[i]! << 24) | (bytes[i + 1]! << 16) | (bytes[i + 2]! << 8) | bytes[i + 3]!
    return x << (at & 7)
  }
  function bits(n: number) {
    if (!n) return 0
    const value = word() >>> (32 - n)
    at += n
    return value
  }
  const left = new Float32Array(count)
  let a = 0,
    b = 0,
    c = 0
  for (let i = 0; i < count; i += 256) {
    const order = bits(2)
    const low = bits(4)
    const end = Math.min(i + 256, count)
    for (let j = i; j < end; j++) {
      const high = Math.clz32(~word())
      at += high >= 24 ? 24 : high + 1
      const code = high >= 24 ? bits(20) : (high << low) | bits(low)
      const step = (code >>> 1) ^ -(code & 1)
      const guess = order === 0 ? 0 : order === 1 ? a : order === 2 ? 2 * a - b : 3 * (a - b) + c
      c = b
      b = a
      a = guess + step
      if (a < -32768 || a > 32767) invalid()
      left[j] = a / 32768
    }
  }
  checkEnd(data, at)
  return left
}

function readSamples(data: string, count: number) {
  if (!decoder) return readWords(data, count)
  const { bytes, samples, decode } = decoder
  let cursor: number
  try {
    copy(bytes, data)
    cursor = decode(outputOffset, count)
  } catch {
    // A trap may leave a partially written result. Retry from the original
    // bytes and retire this instance for subsequent takes.
    decoder = undefined
    return readWords(data, count)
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
