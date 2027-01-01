import { ComputePasses } from '@waterfallsim/studio/graphics/compute-passes'
import { ShaderSource } from '@waterfallsim/studio/graphics/shader-source'
import bakeShader from './bake.wgsl'
import { redwoodImages } from '@waterfallsim/studio/graphics/redwoods/images'
import type { RedwoodImage } from '@waterfallsim/studio/graphics/redwoods/parts'

/** Every compute pass, by its image and the name of its entry point. */
const steps = new Map<string, readonly [RedwoodImage, string]>(
  redwoodImages.flatMap(image =>
    [...(image.scratch ? [image.scratch] : []), image.draw, image.halve].map(
      step => [`${image.label} ${step}`, [image, step] as const] as const,
    ),
  ),
)

export type RedwoodBake = ReturnType<typeof redwoodBake>
/** The compute passes that draw bark and leaves. Nothing is built until a scene grows a redwood. */
export function redwoodBake(device: GPUDevice) {
  const plan = (sequoia: boolean) => {
    const files = new Map(
      redwoodImages.map(image => [
        image,
        new ShaderSource(
          device,
          image.label,
          `const PI=3.14159265;\nconst SEQUOIA=${+sequoia}.;\n`,
          bakeShader,
          image.shader,
        ),
      ]),
    )
    const passes = new ComputePasses(device, (step: string) => {
      const [image, entryPoint] = steps.get(step)!
      return {
        label: entryPoint,
        layout: 'auto',
        compute: { module: files.get(image)!.module(entryPoint), entryPoint },
      }
    })
    return {
      step: (image: RedwoodImage, step: string) => passes.take(`${image.label} ${step}`),
      /** Each starts one compilation. */
      warm: (inTurn: <T>(start: () => Promise<T>) => Promise<T>) =>
        [...steps.keys()].map(step => () => passes.warm(step, inTurn)),
    }
  }
  const plans: ReturnType<typeof plan>[] = []
  return (sequoia: boolean) => (plans[+sequoia] ??= plan(sequoia))
}

function draw(device: GPUDevice, bake: RedwoodBake, fine: boolean, sequoia: boolean) {
  const plan = bake(sequoia)
  const cmd = device.createCommandEncoder({ label: 'Redwood bark and leaves' })
  const pass = cmd.beginComputePass()
  const spent: GPUTexture[] = []
  const images = redwoodImages.map(image => {
    const size = image.size[+fine]!
    const texture = (label: string, format: GPUTextureFormat, mipLevelCount: number) =>
      device.createTexture({
        label,
        size: [...size, image.layers],
        format,
        mipLevelCount,
        usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
      })
    const result = texture(image.label, 'rgba8unorm', 1 + Math.floor(Math.log2(Math.min(...size))))
    const view = (target: GPUTexture, baseMipLevel = 0) =>
      target.createView({ dimension: '2d-array', baseMipLevel, mipLevelCount: 1 })
    const run = (step: string, level: number, resources: [binding: number, resource: GPUTextureView][]) => {
      const pipeline = plan.step(image, step)
      pass.setPipeline(pipeline)
      pass.setBindGroup(
        0,
        device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: resources.map(([binding, resource]) => ({ binding, resource })),
        }),
      )
      pass.dispatchWorkgroups(
        Math.ceil((size[0] >> level) / 8),
        Math.ceil((size[1] >> level) / 8),
        image.layers,
      )
    }
    let scratch: GPUTexture | undefined
    if (image.scratch) {
      scratch = texture(`${image.label} scratch`, 'r32uint', 1)
      spent.push(scratch)
      run(image.scratch, 0, [[2, view(scratch)]])
    }
    run(image.draw, 0, [
      ...(scratch ? [[3, view(scratch)] as [number, GPUTextureView]] : []),
      [1, view(result)],
    ])
    for (let i = 1; i < result.mipLevelCount; i++)
      run(image.halve, i, [
        [0, view(result, i - 1)],
        [1, view(result, i)],
      ])
    return result
  })
  pass.end()
  device.queue.submit([cmd.finish()])
  for (const texture of spent) texture.destroy()
  return images
}

// Every grove on a device shares one set for its kind. It goes when the last grove goes.
type Held = { images: readonly GPUTexture[]; groves: number }
const shared = new WeakMap<GPUDevice, Map<string, Held>>()
export function takeMaterials(device: GPUDevice, bake: RedwoodBake, fine: boolean, sequoia: boolean) {
  const sets = shared.get(device) ?? new Map<string, Held>()
  shared.set(device, sets)
  const key = `${fine} ${sequoia}`
  const held = sets.get(key) ?? { images: draw(device, bake, fine, sequoia), groves: 0 }
  sets.set(key, held)
  held.groves++
  return {
    images: held.images,
    leave() {
      if (--held.groves) return
      for (const image of held.images) image.destroy()
      sets.delete(key)
    },
  }
}
