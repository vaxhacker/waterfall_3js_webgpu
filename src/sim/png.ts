// PNG eXIf carries TIFF directly, without the JPEG APP1 preamble.
// Store the portable ASCII JSON in IFD0 ImageDescription (0x010e).
const encoder = new TextEncoder()
const decoder = new TextDecoder()
const magic = [137, 80, 78, 71, 13, 10, 26, 10]
function crc(bytes: Uint8Array) {
  let value = 0xffffffff
  for (const byte of bytes) {
    value ^= byte
    for (let i = 0; i < 8; i++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0)
  }
  return (value ^ 0xffffffff) >>> 0
}
function verify(bytes: Uint8Array) {
  if (
    bytes.length < 45 ||
    !magic.every((x, i) => bytes[i] === x) ||
    decoder.decode(bytes.subarray(12, 16)) !== 'IHDR'
  )
    throw Error('Invalid PNG')
}
export async function tagPNG(blob: Blob, json: string) {
  verify(new Uint8Array(await blob.slice(0, 45).arrayBuffer()))
  const text = encoder.encode(
    json.replace(/[^\x20-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')) + '\0',
  )
  const bytes = new Uint8Array(12 + 26 + text.length)
  const v = new DataView(bytes.buffer)
  v.setUint32(0, bytes.length - 12)
  bytes.set(encoder.encode('eXIfMM'), 4)
  v.setUint16(10, 42)
  v.setUint32(12, 8)
  v.setUint16(16, 1)
  v.setUint16(18, 0x010e)
  v.setUint16(20, 2)
  v.setUint32(22, text.length)
  v.setUint32(26, 26)
  bytes.set(text, 34)
  v.setUint32(bytes.length - 4, crc(bytes.subarray(4, -4)))
  return new Blob([blob.slice(0, 33), bytes, blob.slice(33)], { type: 'image/png' })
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
  throw Error('No Cascade scene found in this PNG')
}
