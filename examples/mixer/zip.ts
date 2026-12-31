export interface ZipEntry {
  name: string
  blob: Blob
}
/** Sizes and positions in a plain archive are 32-bit numbers. */
export const zipLimit = 0xffffffff

const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n
})
function checksum(bytes: Uint8Array) {
  let crc = 0xffffffff
  for (const byte of bytes) crc = table[(crc ^ byte) & 255]! ^ (crc >>> 8)
  return ~crc >>> 0
}

/** Pack files into one archive without compressing them. Sound hardly gets
 * smaller, and every system opens a stored archive. */
export async function zip(entries: readonly ZipEntry[], modified = new Date(), signal?: AbortSignal) {
  if (entries.length > 0xffff) throw RangeError('Too many files for a plain archive.')
  const clock =
    (modified.getHours() << 11) | (modified.getMinutes() << 5) | Math.floor(modified.getSeconds() / 2)
  const day = ((modified.getFullYear() - 1980) << 9) | ((modified.getMonth() + 1) << 5) | modified.getDate()
  const files: BlobPart[] = []
  const index: BlobPart[] = []
  let at = 0
  let listed = 0
  for (const { name, blob } of entries) {
    signal?.throwIfAborted()
    const title = new TextEncoder().encode(name)
    if (title.length > 0xffff) throw RangeError('File name too long for a plain archive.')
    const data = await blob.arrayBuffer()
    signal?.throwIfAborted()
    const crc = checksum(new Uint8Array(data))
    // The list at the end repeats each file's header, with its position.
    const header = (inList: boolean) => {
      const lead = inList ? 46 : 30
      const bytes = new Uint8Array(lead + title.length)
      const view = new DataView(bytes.buffer)
      view.setUint32(0, inList ? 0x02014b50 : 0x04034b50, true)
      if (inList) view.setUint16(4, 20, true)
      const fields = inList ? 6 : 4
      view.setUint16(fields, 20, true)
      // The name is UTF-8.
      view.setUint16(fields + 2, 0x800, true)
      view.setUint16(fields + 6, clock, true)
      view.setUint16(fields + 8, day, true)
      view.setUint32(fields + 10, crc, true)
      view.setUint32(fields + 14, blob.size, true)
      view.setUint32(fields + 18, blob.size, true)
      view.setUint16(fields + 22, title.length, true)
      if (inList) view.setUint32(42, at, true)
      bytes.set(title, lead)
      return bytes
    }
    const local = header(false)
    const entry = header(true)
    files.push(local, blob)
    index.push(entry)
    at += local.length + blob.size
    listed += entry.length
  }
  if (at + listed > zipLimit) throw RangeError('An archive holds up to 4 GB. Export a shorter length.')
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, entries.length, true)
  end.setUint16(10, entries.length, true)
  end.setUint32(12, listed, true)
  end.setUint32(16, at, true)
  return new Blob([...files, ...index, end], { type: 'application/zip' })
}
