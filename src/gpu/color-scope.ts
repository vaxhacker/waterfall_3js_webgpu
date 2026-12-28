import { Color, SRGBColorSpace } from 'three'
import hue from './hue.wgsl'
import scope from './color-scope.wgsl'

export interface ScopeReading {
  hues: Uint32Array
  light: Uint32Array
  neutrals: number
  highlights: number
  samples: number
  swatches: readonly string[]
  image?: { pixels: Uint8ClampedArray; aspect: number }
}
export type ScopeReader = (picture?: boolean) => Promise<ScopeReading | undefined>

// The shader writes 300 words. Four header words precede the hue and light bins,
// then five sets of R, G, B and count. The first word is the floating-point
// threshold, which survives clearing the counters.
const summaryBytes = 4 * (4 + 180 + 96 + 5 * 4)
const size = summaryBytes + 4 * 192 * 112

export function unpackScope(data: Uint32Array): ScopeReading {
  const samples = data[3]!
  const colors: (string | undefined)[] = []
  for (let i = 280; i < 300; i += 4) {
    const n = 65535 * data[i + 3]!
    if (!n) colors.push(undefined)
    else {
      const color = new Color(data[i]! / n, data[i + 1]! / n, data[i + 2]! / n)
      colors.push('#' + color.getHexString(SRGBColorSpace))
    }
  }
  // A dark scene may have no highlights. Repeat its nearest measured
  // swatch rather than introducing an unrelated light or dark endpoint.
  const swatches = colors.map((hex, i) => {
    if (hex) return hex
    for (let d = 1; d < 5; d++) {
      const nearest = colors[i - d] ?? colors[i + d]
      if (nearest) return nearest
    }
    return '#000000'
  })
  return {
    samples,
    swatches,
    neutrals: data[1]! / Math.max(1, samples),
    highlights: data[2]! / Math.max(1, samples),
    hues: data.slice(4, 184),
    light: data.slice(184, 280),
  }
}

/** Lazily allocated for an open, visible Color window. No full-size
 * copies or readback of pixels. A paused shot reuses its last sample. */
export class ColorScope {
  private readonly pipeline: GPUComputePipeline
  private readonly bins: GPUBuffer
  private readonly result: GPUBuffer
  private reading: ScopeReading | undefined
  private revision = 0
  private busy = false

  constructor(private readonly device: GPUDevice) {
    this.pipeline = device.createComputePipeline({
      label: 'Color distribution',
      layout: 'auto',
      compute: { module: device.createShaderModule({ code: hue + scope }), entryPoint: 'readScope' },
    })
    this.bins = device.createBuffer({
      size,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST,
    })
    this.result = device.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
  }

  invalidate() {
    this.revision++
    this.reading = undefined
  }
  destroy() {
    this.invalidate()
    this.bins.destroy()
    this.result.destroy()
  }

  async read(image: GPUTexture, neutralCut: number, picture = false) {
    if (this.busy || (this.reading && (!picture || this.reading.image))) return this.reading
    // Leave one word bound for the trailing pixels array in a summary read.
    // readScope uses arrayLength > 1 to decide whether to write the preview. Both
    // paths produce the same first 1200 bytes.
    const length = picture ? size : summaryBytes + 4
    this.busy = true
    const { revision, device, pipeline } = this
    try {
      const cmd = device.createCommandEncoder()
      device.queue.writeBuffer(this.bins, 0, new Float32Array([Math.max(0.0001, neutralCut / 100)]))
      cmd.clearBuffer(this.bins, 4, summaryBytes - 4)
      const pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(
        0,
        device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: image.createView() },
            { binding: 1, resource: { buffer: this.bins, size: length } },
          ],
        }),
      )
      pass.dispatchWorkgroups(24, 14)
      pass.end()
      cmd.copyBufferToBuffer(this.bins, 0, this.result, 0, length)
      device.queue.submit([cmd.finish()])
      await this.result.mapAsync(GPUMapMode.READ)
      const data = this.result.getMappedRange(0, length)
      const reading = unpackScope(new Uint32Array(data, 0, summaryBytes / 4))
      if (picture) {
        reading.image = {
          pixels: new Uint8ClampedArray(data, summaryBytes).slice(),
          aspect: image.width / image.height,
        }
      }
      if (revision === this.revision) this.reading = reading
      return reading
    } finally {
      if (this.result.mapState === 'mapped') this.result.unmap()
      this.busy = false
    }
  }
}
