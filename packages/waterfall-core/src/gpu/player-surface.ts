// Diagnostic path for systems whose compositor cannot import WebGPU textures.
// Keep the simulation on the GPU and copy the final pixels into a 2D canvas.
export function portableSurface(canvas: HTMLCanvasElement, device: GPUDevice) {
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw Error('The screen could not be opened.')
  let color: GPUTexture
  let pixels: GPUBuffer
  let row = 0
  return {
    destroy() {
      color?.destroy()
      pixels?.destroy()
    },
    getCurrentTexture() {
      const { width, height } = canvas
      if (color?.width === width && color.height === height) return color
      color?.destroy()
      pixels?.destroy()
      color = device.createTexture({
        size: [width, height],
        format: 'rgba8unorm',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
      })
      row = Math.ceil(width / 64) * 256
      pixels = device.createBuffer({
        size: row * height,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
      })
      return color
    },
    copy(encoder: GPUCommandEncoder) {
      encoder.copyTextureToBuffer({ texture: color }, { buffer: pixels, bytesPerRow: row }, [
        color.width,
        color.height,
      ])
    },
    async present() {
      await pixels.mapAsync(GPUMapMode.READ)
      try {
        const bytes = new Uint8ClampedArray(pixels.getMappedRange())
        ctx.putImageData(new ImageData(bytes, row / 4, color.height), 0, 0)
      } finally {
        pixels.unmap()
      }
    },
  }
}
