import { ShaderSource } from './shader-source'
import bakeShader from './redwood-bake.wgsl'

const steps = ['redBarkRough', 'redBarkFinish', 'redHalve', 'redLeafDraw', 'redLeafHalve'] as const
type Step = (typeof steps)[number]
/** Texels of one tile of bark and of one leaf, for Low and for the rest. */
const barkSize = [[768, 1536], [1536, 3072]] as const
const leafSize = [[256, 512], [512, 1024]] as const
const leafKinds = 4

export type RedwoodBake = ReturnType<typeof redwoodBake>
/** The compute passes that draw bark and leaves. Nothing is built until a scene grows a redwood. */
export function redwoodBake(device: GPUDevice) {
  const source = new ShaderSource(device, 'Redwood bark and leaves', 'const PI=3.14159265;\n', bakeShader)
  const built: Partial<Record<Step, GPUComputePipeline>> = {}
  const spec = (step: Step): GPUComputePipelineDescriptor =>
    ({ label: step, layout: 'auto', compute: { module: source.module(step), entryPoint: step } })
  let preparing: Promise<unknown> | undefined
  return {
    step: (step: Step) => (built[step] ??= device.createComputePipeline(spec(step))),
    /** Compile ahead of the first frame with a redwood. That frame builds whatever is still missing. */
    warm(inTurn: <T>(start: () => Promise<T>) => Promise<T>) {
      if (!device.createComputePipelineAsync) return
      preparing ??= Promise.all(steps.filter((step) => !built[step]).map((step) =>
        inTurn(() => device.createComputePipelineAsync(spec(step))).then(
          (pipeline) => { built[step] ??= pipeline },
          () => { preparing = undefined },
        )))
      return preparing
    },
  }
}

const levels = ([w, h]: readonly [number, number]) => 1 + Math.floor(Math.log2(Math.min(w, h)))

function draw(device: GPUDevice, bake: RedwoodBake, fine: boolean) {
  const { STORAGE_BINDING, TEXTURE_BINDING } = GPUTextureUsage
  const size = barkSize[+fine]!, leaf = leafSize[+fine]!
  const texture = (label: string, [width, height]: readonly [number, number], layers: number, format: GPUTextureFormat, mips: number) =>
    device.createTexture({ label, size: [width, height, layers], mipLevelCount: mips, format, usage: STORAGE_BINDING | TEXTURE_BINDING })
  const rough = texture('Redwood bark height', size, 1, 'rgba16float', 1)
  const bark = texture('Redwood bark', size, 1, 'rgba8unorm', levels(size))
  const leaves = texture('Redwood leaves', leaf, leafKinds, 'rgba8unorm', levels(leaf))
  const mip = (image: GPUTexture, baseMipLevel: number) => image.createView({ baseMipLevel, mipLevelCount: 1,
    ...(image === leaves ? { dimension: '2d-array' } : {}) })
  const cmd = device.createCommandEncoder({ label: 'Redwood bark and leaves' })
  const pass = cmd.beginComputePass()
  const run = (step: Step, target: GPUTexture, level: number, resources: [number, GPUTextureView][]) => {
    const pipeline = bake.step(step)
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, device.createBindGroup({ layout: pipeline.getBindGroupLayout(0),
      entries: resources.map(([binding, resource]) => ({ binding, resource })) }))
    pass.dispatchWorkgroups(Math.ceil((target.width >> level) / 8), Math.ceil((target.height >> level) / 8), target.depthOrArrayLayers)
  }
  run('redBarkRough', rough, 0, [[1, mip(rough, 0)]])
  run('redBarkFinish', bark, 0, [[0, mip(rough, 0)], [2, mip(bark, 0)]])
  for (let i = 1; i < bark.mipLevelCount; i++) run('redHalve', bark, i, [[0, mip(bark, i - 1)], [2, mip(bark, i)]])
  run('redLeafDraw', leaves, 0, [[3, mip(leaves, 0)]])
  for (let i = 1; i < leaves.mipLevelCount; i++) run('redLeafHalve', leaves, i, [[4, mip(leaves, i - 1)], [3, mip(leaves, i)]])
  pass.end()
  device.queue.submit([cmd.finish()])
  rough.destroy()
  return { bark, leaves }
}

export type RedwoodMaterials = ReturnType<typeof draw>
// Every grove on a device shares one set. It goes when the last grove goes.
const shared = new WeakMap<GPUDevice, Map<boolean, { set: RedwoodMaterials; groves: number }>>()
export function takeMaterials(device: GPUDevice, bake: RedwoodBake, fine: boolean) {
  const sets = shared.get(device) ?? new Map<boolean, { set: RedwoodMaterials; groves: number }>()
  shared.set(device, sets)
  const held = sets.get(fine) ?? { set: draw(device, bake, fine), groves: 0 }
  sets.set(fine, held)
  held.groves++
  return held.set
}
export function leaveMaterials(device: GPUDevice, fine: boolean) {
  const sets = shared.get(device), held = sets?.get(fine)
  if (!sets || !held || --held.groves) return
  held.set.bark.destroy()
  held.set.leaves.destroy()
  sets.delete(fine)
}
