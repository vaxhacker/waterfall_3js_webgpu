import { brand } from '@waterfallsim/studio/app/brand'
// PNG eXIf carries TIFF directly, without the JPEG APP1 preamble.
// Store the portable ASCII JSON in IFD0 ImageDescription (0x010e).
const encoder = new TextEncoder()
const decoder = new TextDecoder()
export const pngSignature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
// Animated files also checksum every compressed frame. Do the polynomial
// division once per possible byte instead of eight iterations per pixel byte.
const remainders = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let i = 0; i < 8; i++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0)
  return value
})
function crc(bytes: Uint8Array) {
  let value = 0xffffffff
  for (const byte of bytes) value = (value >>> 8) ^ remainders[(value ^ byte) & 255]!
  return (value ^ 0xffffffff) >>> 0
}
export function pngChunk(type: string, data: Uint8Array) {
  const bytes = new Uint8Array(data.length + 12)
  const view = new DataView(bytes.buffer)
  view.setUint32(0, data.length)
  bytes.set(encoder.encode(type), 4)
  bytes.set(data, 8)
  view.setUint32(bytes.length - 4, crc(bytes.subarray(4, -4)))
  return bytes
}
function verify(bytes: Uint8Array) {
  if (
    bytes.length < 45 ||
    !pngSignature.every((x, i) => bytes[i] === x) ||
    decoder.decode(bytes.subarray(12, 16)) !== 'IHDR'
  )
    throw Error('Invalid PNG')
}
export async function tagPNG(blob: Blob, json: string) {
  verify(new Uint8Array(await blob.slice(0, 45).arrayBuffer()))
  // Escaping each UTF-16 unit keeps the TIFF description ASCII. A character
  // outside the basic plane takes two JSON escapes. The stored byte count includes
  // the final NUL, which sceneFromPNG removes before JSON parsing.
  const text = encoder.encode(
    json.replace(/[^\x20-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')) + '\0',
  )
  const bytes = new Uint8Array(26 + text.length)
  const v = new DataView(bytes.buffer)
  bytes.set(encoder.encode('MM'))
  v.setUint16(2, 42)
  v.setUint32(4, 8)
  v.setUint16(8, 1)
  v.setUint16(10, 0x010e)
  v.setUint16(12, 2)
  v.setUint32(14, text.length)
  // TIFF offsets start at MM. The 8-byte header, 2-byte entry count, one 12-byte
  // entry and 4-byte next-directory offset put the text at 26. In the PNG that's
  // byte 33 + 8 + 26 = 67, after the signature, IHDR and eXIf length and type.
  v.setUint32(18, 26)
  bytes.set(text, 26)
  return new Blob([blob.slice(0, 33), pngChunk('eXIf', bytes), blob.slice(33)], { type: 'image/png' })
}
export async function sceneFromPNG(file: Blob) {
  const bytes = new Uint8Array(await file.slice(0, 8 * 1024 * 1024).arrayBuffer())
  verify(bytes)
  const v = new DataView(bytes.buffer)
  for (let i = 33; i + 12 <= bytes.length;) {
    const size = v.getUint32(i),
      end = i + size + 8
    if (end + 4 > bytes.length) break
    if (decoder.decode(bytes.subarray(i + 4, i + 8)) === 'eXIf' && size >= 26) {
      if (crc(bytes.subarray(i + 4, end)) !== v.getUint32(end)) throw Error('Damaged scene metadata')
      const offset = i + 8
      if (v.getUint32(offset) !== 0x4d4d002a || v.getUint16(offset + 10) !== 270) break
      const start = offset + v.getUint32(offset + 18)
      const stop = start + v.getUint32(offset + 14)
      if (start < offset + 26 || stop > end || stop <= start) break
      return decoder.decode(bytes.subarray(start, stop - 1))
    }
    i = end + 4
  }
  throw Error(`No ${brand.name} scene found in this PNG`)
}
