import { pngChunk, pngSignature, tagPNG } from '@waterfallsim/studio/scene/png'
import type { PhotoProof } from '@waterfallsim/studio/scene/photo-proof'
import type { PhotoPlan, ProgressListener } from '@waterfallsim/studio/scene/photo'

/** Reassemble complete RGB scanlines a few at a time. Only the current
 * row band crosses into JS. The original passes can stay in Blob storage,
 * even for an output larger than any single canvas on this device. */
export async function encodePhoto(
  plan: PhotoPlan,
  layers: readonly Blob[],
  json: string,
  signal: AbortSignal,
  report: ProgressListener,
  proof?: PhotoProof,
) {
  signal.throwIfAborted()
  const { width, height, stride, passWidth, passHeight } = plan
  if (layers.length !== stride ** 2 || layers.some((layer) => layer.size !== passWidth * passHeight * 4))
    throw Error('Photo layers are incomplete')

  const header = new Uint8Array(13)
  const view = new DataView(header.buffer)
  view.setUint32(0, width)
  view.setUint32(4, height)
  header.set([8, 2], 8) // 8-bit sRGB, solid background
  const parts: BlobPart[] = [pngSignature, pngChunk('IHDR', header), pngChunk('sRGB', new Uint8Array([0]))]
  // One continuous deflate stream spans all IDAT records.
  const deflate = new CompressionStream('deflate')
  const writer = deflate.writable.getWriter()
  let failed: unknown
  const compressed = deflate.readable
    .pipeTo(
      new WritableStream({
        write(bytes) {
          parts.push(new Blob([pngChunk('IDAT', bytes)]))
        },
      }),
      { signal },
    )
    .catch((error: unknown) => {
      failed = error
    })
  const passRowBytes = passWidth * 4
  const scan = width * 3 + 1
  const bandRows = Math.max(1, Math.floor(4_194_304 / (stride * stride * passRowBytes)))
  try {
    for (let start = 0; start < passHeight; start += bandRows) {
      signal.throwIfAborted()
      const end = Math.min(start + bandRows, passHeight)
      const strip = await Promise.all(
        layers.map(
          async (layer) =>
            new Uint8Array(await layer.slice(start * passRowBytes, end * passRowBytes).arrayBuffer()),
        ),
      )
      signal.throwIfAborted()
      const top = start * stride
      const bottom = Math.min(height, end * stride)
      const data = new Uint8Array((bottom - top) * scan)
      for (let y = top; y < bottom; y++) {
        // Undo the interleaving in photoSample. The remainders of y and x select a
        // layer, while the quotients select a pixel within it. At stride two, odd rows
        // alternate between layers 2 and 3.
        const offset = Math.floor((y - top) / stride) * passRowBytes
        const index = (y % stride) * stride
        const line = (y - top) * scan
        // PNG Sub filter. Pixel differences refer to the previous pixel
        // on the final image, including across the interleaved layers.
        data[line] = 1
        for (let x = 0, out = line + 1, i = offset; x < width; i += 4) {
          for (let a = 0; a < stride && x < width; a++, x++) {
            const source = strip[index + a]!
            data[out++] = source[i]!
            data[out++] = source[i + 1]!
            data[out++] = source[i + 2]!
          }
        }
        proof?.scan(y, data, line + 1)
        // Descending addresses keep the pixel on the left unfiltered. Subtraction
        // wraps modulo 256. Red values 250, 2, 250 become bytes 250, 8, 248 even
        // when adjacent pixels came from different layers.
        for (let i = line + scan - 1; i > line + 3; --i) data[i] = data[i]! - data[i - 3]!
      }
      await writer.write(data)
      report({ phase: 'Encoding', done: bottom, total: height })
    }
    await writer.close()
    await compressed
    signal.throwIfAborted()
    if (failed) throw failed
    parts.push(pngChunk('IEND', new Uint8Array()))
    return await tagPNG(new Blob(parts, { type: 'image/png' }), json)
  } catch (error) {
    await writer.abort().catch(() => {})
    await compressed
    signal.throwIfAborted()
    throw error
  } finally {
    writer.releaseLock()
  }
}
