/**
 * Local, labelled FL FR RL RR PCM. Read only the selected time slice, even
 * for a 500 MB long take. Browser decoding may otherwise change the layout.
 */
const tag = (v: DataView, i: number) => String.fromCharCode(v.getUint8(i), v.getUint8(i + 1), v.getUint8(i + 2), v.getUint8(i + 3))
const slice = async (blob: Blob, from: number, count: number) => new DataView(await blob.slice(from, from + count).arrayBuffer())
const invalid = () => new Error('Choose an uncompressed four-channel WAV in FL, FR, RL, RR order.')

export async function quadLayout(file: Blob) {
  if (file.size < 44) throw invalid()
  const riff = await slice(file, 0, 12)
  if (tag(riff, 0) !== 'RIFF' || tag(riff, 8) !== 'WAVE') throw invalid()
  const end = riff.getUint32(4, true) + 8
  if (end > file.size) throw invalid()
  let cursor = 12, rate = 0, bits = 0, stride = 0, codec = 0
  for (let count = 0; count < 128 && cursor + 8 <= end; count++) {
    const head = await slice(file, cursor, 8)
    const name = tag(head, 0), length = head.getUint32(4, true)
    cursor += 8
    if (cursor + length > end) throw invalid()
    if (name === 'fmt ') {
      if (length < 16 || codec) throw invalid()
      const fmt = await slice(file, cursor, Math.min(length, 40))
      codec = fmt.getUint16(0, true)
      rate = fmt.getUint32(4, true)
      stride = fmt.getUint16(12, true)
      bits = fmt.getUint16(14, true)
      if (fmt.getUint16(2, true) !== 4 || rate < 16000 || rate > 96000 || stride !== bits / 2) throw invalid()
      if (codec === 65534) {
        if (length < 40 || fmt.getUint16(16, true) < 22) throw invalid()
        const mask = fmt.getUint32(20, true)
        if (mask !== 0 && mask !== 0x33 && mask !== 0x603) throw invalid()
        codec = fmt.getUint32(24, true)
        const suffix = [0, 0, 16, 0, 128, 0, 0, 170, 0, 56, 155, 113]
        if (suffix.some((byte, i) => fmt.getUint8(28 + i) !== byte)) throw invalid()
      }
      if (codec === 1 ? ![16, 24, 32].includes(bits) : codec !== 3 || bits !== 32) throw invalid()
    }
    if (name === 'data') {
      if (!rate || length < 2 * rate * stride || length % stride) throw invalid()
      return { cursor, rate, stride, bits, codec, frames: length / stride, duration: length / stride / rate }
    }
    cursor += length + (length & 1)
  }
  throw invalid()
}

export type QuadInfo = Awaited<ReturnType<typeof quadLayout>>
export const quadSeconds = 30

/** No implicit conversion of an ambisonic recording to speaker channels. */
export async function openQuad(ctx: BaseAudioContext, file: File, start: number) {
  const { rate, frames, cursor, codec, bits, stride } = await quadLayout(file)
  if (!Number.isFinite(start) || start < 0 || start > frames / rate - 2) throw new Error('Leave at least two seconds after the start.')
  const offset = Math.round(start * rate)
  const n = Math.min(rate * quadSeconds, frames - offset)
  const buffer = ctx.createBuffer(4, n, rate)
  const channels = Array.from({ length: 4 }, (_, i) => buffer.getChannelData(i))
  const size = bits / 8
  for (let at = 0; at < n; at += 65536) {
    const count = Math.min(65536, n - at)
    const raw = await slice(file, cursor + (offset + at) * stride, count * stride)
    if (raw.byteLength !== count * stride) throw invalid()
    for (let c = 0; c < 4; c++) {
      const dst = channels[c]!
      for (let i = 0, p = c * size; i < count; i++, p += stride) {
        const value = codec === 3 ? raw.getFloat32(p, true)
          : bits === 16 ? raw.getInt16(p, true) / 32768
            : bits === 24 ? (raw.getUint16(p, true) + raw.getInt8(p + 2) * 65536) / 8388608
              : raw.getInt32(p, true) / 2147483648
        if (!Number.isFinite(value)) throw invalid()
        dst[at + i] = Math.min(1, Math.max(-1, value))
      }
    }
  }
  return buffer
}
