import geometry from '../materials/field.bin'
import { startScanDownload } from '@waterfallsim/studio/graphics/first-device'
import code from './loading-view.wgsl'
import { geo } from '@waterfallsim/studio/graphics/vertex-layouts'

// The hosted landscape can start its mesh transfer without importing
// the full terrain generator. The offline edition has the bytes already.
export function startLandscapeDownload() {
  if (typeof geometry === 'string') startScanDownload(geometry)
}

const pending = new WeakMap<GPUDevice, Promise<GPURenderPipeline | undefined>>()

/** A small, optional pipeline goes ahead of the expensive water materials.
 * Keep it out of the full renderer's cache, coverage and readiness promises. */
export function loadingPipeline(device: GPUDevice, format: GPUTextureFormat) {
  let job = pending.get(device)
  if (!job) {
    job = compile(device, format).catch(() => undefined)
    pending.set(device, job)
  }
  return job
}

async function compile(device: GPUDevice, format: GPUTextureFormat) {
  const label = 'Loading landscape'
  const module = device.createShaderModule({ label, code })
  return device.createRenderPipelineAsync({
    label,
    layout: 'auto',
    vertex: { module, entryPoint: 'bank', buffers: [geo] },
    fragment: { module, entryPoint: 'shade', targets: [{ format }] },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
  })
}
