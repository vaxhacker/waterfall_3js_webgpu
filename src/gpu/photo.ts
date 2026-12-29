import {
  photoSample,
  shutterWeight,
  type FilmOffset,
  type PhotoPlan,
  type ProgressListener,
} from '@waterfallsim/studio/scene/photo'
import { PhotoProof } from '@waterfallsim/studio/scene/photo-proof'
import { encodePhoto } from '@waterfallsim/studio/scene/photo-png'
import source from './photo.wgsl'

export type PhotoDraw = (image: GPUTexture, offset: FilmOffset) => void
type FilmResource = GPUTexture | GPUBuffer

// Large formats are opt-in and can exceed the adapter's available memory.
// Scope each submission so a refused print can return to the live scene.
function beginPass(device: GPUDevice) {
  device.pushErrorScope('out-of-memory')
  device.pushErrorScope('validation')
}

async function checkPass(device: GPUDevice) {
  const [validation, memory] = await Promise.all([device.popErrorScope(), device.popErrorScope()])
  if (memory) throw Error('GPU memory ran out. Choose a smaller GPU budget and try again.')
  if (validation) throw Error('Photo rendering failed. ' + validation.message)
}

/** Rendering in interleaved layers gives every pass a complete view for
 * reflections, depth effects and screen-space distortions. No layer is a
 * resized copy. Every final pixel has its own projected camera rays. */
export async function renderPhoto(
  device: GPUDevice,
  plan: PhotoPlan,
  draw: PhotoDraw,
  json: string,
  signal: AbortSignal,
  report: ProgressListener,
  review?: (proof: PhotoProof) => void,
): Promise<Blob> {
  signal.throwIfAborted()
  const { passWidth: width, passHeight: height, samples, stride } = plan
  const pipeline = await device.createComputePipelineAsync({
    label: 'Accumulate photo samples in linear light',
    layout: 'auto',
    compute: {
      module: device.createShaderModule({ label: 'Photo exposure', code: source }),
      entryPoint: 'develop',
    },
  })
  signal.throwIfAborted()
  const resources: FilmResource[] = []
  const layers: Blob[] = []
  const bytes = width * height * 4
  const allocate = (label: string, size: number, usage: GPUBufferUsageFlags) => {
    const buffer = device.createBuffer({ label, size, usage })
    resources.push(buffer)
    return buffer
  }
  let open = true
  beginPass(device)
  try {
    const image = device.createTexture({
      label: 'Photo sample',
      size: [width, height],
      format: 'rgba16float',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    resources.push(image)
    // Each packed RGBA8 pixel occupies 4 bytes. Accumulating linear RGB and total
    // weight in four f32s takes 16 bytes per pixel, which sets the pass budget in
    // photoPlan. Only the packed result crosses back to the CPU.
    const sum = allocate('Photo radiance', bytes * 4, GPUBufferUsage.STORAGE)
    const packed = allocate('Photo pixels', bytes, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC)
    const readback = allocate('Photo transfer', bytes, GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ)
    const uniform = allocate('Exposure', 16, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST)
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: image.createView() },
        { binding: 1, resource: { buffer: sum } },
        { binding: 2, resource: { buffer: packed } },
        { binding: 3, resource: { buffer: uniform } },
      ],
    })
    // Exposure is two u32s followed by one f32. With eight Soft edges samples the
    // first weight is sin²(π/16) ≈ .038. Writing it through the integer view would
    // truncate it to zero. Both views share the same bytes.
    const values = new Uint32Array([0, samples, 0, 0])
    const weights = new Float32Array(values.buffer)
    open = false
    await checkPass(device)
    let done = 0
    const batch = Symbol('frozen exposure')
    for (let layer = 0; layer < stride * stride; layer++) {
      for (let sample = 0; sample < samples; sample++) {
        signal.throwIfAborted()
        beginPass(device)
        open = true
        // A moving reflection must be fresh even between two fractions
        // of the same CPU physics step.
        draw(image, { ...photoSample(plan, layer, sample), batch: plan.duration ? Symbol() : batch })
        values[0] = sample
        weights[2] = shutterWeight(plan, sample)
        device.queue.writeBuffer(uniform, 0, values)
        const encoder = device.createCommandEncoder()
        const pass = encoder.beginComputePass({ label: 'Accumulate exposure' })
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(Math.ceil(width / 8), Math.ceil(height / 8))
        pass.end()
        const last = sample + 1 === samples
        if (last) encoder.copyBufferToBuffer(packed, 0, readback, 0, bytes)
        device.queue.submit([encoder.finish()])
        open = false
        await checkPass(device)
        // Only one exposure is in flight. A cancellation never needs to
        // wait through a whole print's worth of submitted work.
        if (last) {
          await readback.mapAsync(GPUMapMode.READ)
          try {
            signal.throwIfAborted()
            // A mapped view must be copied before unmap detaches it.
            layers.push(new Blob([readback.getMappedRange()]))
          } finally {
            readback.unmap()
          }
        } else await device.queue.onSubmittedWorkDone()
        report({ phase: 'Rendering', done: ++done, total: plan.exposures })
      }
    }
  } finally {
    for (const resource of resources) resource.destroy()
    if (open) await checkPass(device)
  }
  signal.throwIfAborted()
  report({ phase: 'Encoding', done: 0, total: plan.height })
  const proof = review && new PhotoProof(plan, layers)
  const file = await encodePhoto(plan, layers, json, signal, report, proof)
  signal.throwIfAborted()
  if (proof) review?.(proof)
  return file
}
