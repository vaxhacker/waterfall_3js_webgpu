import { pngChunk, pngSignature } from '@waterfallsim/studio/scene/png'

// Each image is an independent zlib stream. Video is opaque, so store only
// RGB and filter each scanline against its left neighbour before deflating.
async function deflateRGB(pixels: Uint8ClampedArray, width: number, height: number) {
  const rows = new Uint8Array(height * (width * 3 + 1))
  let offset = 0
  for (let y = 0; y < height; y++) {
    rows[offset++] = 1 // PNG Sub
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      // An RGB row is one filter byte plus 3 × width bytes. The previous red is
      // four bytes back in the RGBA input. A fall from 250 to 2 becomes 8 because
      // Uint8Array wraps the difference modulo 256.
      for (let c = i; c < i + 3; c++) rows[offset++] = pixels[c]! - (x ? pixels[c - 4]! : 0)
    }
  }
  const stream = new Blob([rows]).stream().pipeThrough(new CompressionStream('deflate'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

export function apngEncoder(width: number, height: number, frames: number) {
  if (typeof CompressionStream === 'undefined') throw Error('This browser cannot compress PNGs. Try GIF.')
  const image = new DataView(new ArrayBuffer(13))
  image.setUint32(0, width)
  image.setUint32(4, height)
  image.setUint8(8, 8)
  image.setUint8(9, 2) // 8-bit truecolour
  const animation = new DataView(new ArrayBuffer(8))
  animation.setUint32(0, frames) // zero plays means loop forever
  let sequence = 0
  return {
    type: 'image/apng',
    ticksPerSecond: 1000,
    header: new Blob([
      pngSignature,
      pngChunk('IHDR', new Uint8Array(image.buffer)),
      pngChunk('acTL', new Uint8Array(animation.buffer)),
    ]),
    async frame(pixels: Uint8ClampedArray, delay: number) {
      // Whole frames replace the previous image at (0, 0). Only fcTL and
      // fdAT have sequence numbers. A plain PNG reader sees the first IDAT.
      const control = new DataView(new ArrayBuffer(26))
      control.setUint32(0, sequence++)
      control.setUint32(4, width)
      control.setUint32(8, height)
      control.setUint16(20, delay)
      control.setUint16(22, this.ticksPerSecond)
      const chunk = pngChunk('fcTL', new Uint8Array(control.buffer))
      const data = await deflateRGB(pixels, width, height)
      if (sequence === 1) return new Blob([chunk, pngChunk('IDAT', data)])
      const payload = new Uint8Array(4 + data.length)
      new DataView(payload.buffer).setUint32(0, sequence++)
      payload.set(data, 4)
      return new Blob([chunk, pngChunk('fdAT', payload)])
    },
    end: new Blob([pngChunk('IEND', new Uint8Array())]),
  }
}
