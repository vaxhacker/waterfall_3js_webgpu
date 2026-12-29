import { iceShelter } from '@waterfallsim/studio/scene/ice-cone'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { allocateTogether } from '@waterfallsim/studio/graphics/resources'
import { FLOAT } from '@waterfallsim/studio/graphics/vertex-layouts'

/** Vents on the pool, the river and the falls, then embers and spatter.
 * lava-fire.wgsl splits the instance numbers at the same places. */
export const ventRanges = {
  glow: 0,
  pool: 4096,
  river: 8192,
  falls: 12288,
  ember: 16384,
  spatter: 20480,
} as const
const vents = { pool: 3072, river: 768, falls: 1400, ember: 420, spatter: 200 }

/** Ice puts the fire out as it closes over the lava. */
const strength = (s: Settings) =>
  s.magmaFire > 0 ? (s.magmaFire / 100) * shareOf(s, 'Magma') * (1 - Math.min(1, s.freeze / 100)) : 0

export const lavaBurning = (s: Settings) => strength(s) > 0

export const lavaFireUniforms = (s: Settings) => [
  strength(s),
  s.magmaFlame,
  s.magmaSparks / 100,
  iceShelter(s),
]

/** Instance count and first instance of each draw, far to near. Low keeps
 * every flame and drops half of the sparks. The flames of the falls stand on
 * water that falls freely, so a slide goes without them. */
export function lavaFireDraws(
  s: Settings,
  flowing: boolean,
  quality: number,
  slide = false,
): (readonly [number, number])[] {
  const sparks = (s.magmaSparks / 100) * (quality ? 1 : 0.5)
  const draws: [number, number][] = [[vents.pool, ventRanges.glow]]
  if (flowing && !slide) draws.push([vents.falls, ventRanges.falls])
  if (s.riverEnabled) draws.push([vents.river, ventRanges.river])
  draws.push([vents.pool, ventRanges.pool])
  if (sparks > 0) {
    draws.push([Math.ceil(vents.ember * sparks), ventRanges.ember])
    if (flowing) draws.push([Math.ceil(vents.spatter * sparks), ventRanges.spatter])
  }
  return draws
}

const mapSize = 768
/** The boxes of fire over the pool and the layers on the falls. */
export const nearFire = {
  boxes: 400,
  boxVertices: 36,
  strandVertices: 6 * 14 * 60,
  streams: 5,
  layers: 4,
} as const

interface FirePipelines {
  readonly fireMapInput: GPUBindGroupLayout
  readonly fireInputs: GPUBindGroupLayout
  readonly lavaMap: GPURenderPipeline
  readonly lavaBoxes: GPURenderPipeline
}

/** Where gas burns on the pool near the camera and how high it reaches,
 * redrawn each frame. A renderer makes this the first time its lava burns. */
export class FireMap {
  private solid?: { depth: GPUTextureView; inputs: GPUBindGroup }
  private readonly seams: GPUBindGroup
  private readonly textures: readonly GPUTexture[]
  private readonly views: readonly GPUTextureView[]
  constructor(
    private readonly device: GPUDevice,
    private readonly p: FirePipelines,
  ) {
    const fire = allocateTogether(group => {
      const make = (label: string, size: number) =>
        group.add(
          device.createTexture({
            label,
            size: [size, size],
            format: FLOAT,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
          }),
        )
      const map = make('Burning seams', mapSize)
      const boxes = make('Boxes of fire', Math.sqrt(nearFire.boxes))
      const views = [map.createView(), boxes.createView()] as const
      const seams = device.createBindGroup({
        layout: p.fireMapInput,
        entries: [{ binding: 0, resource: views[0] }],
      })
      return { textures: [map, boxes], views, seams }
    })
    this.textures = fire.textures
    this.views = fire.views
    this.seams = fire.seams
  }
  /** Resizing replaces the depth of the scene, so follow it. */
  inputs(depth: GPUTextureView) {
    if (this.solid?.depth !== depth) {
      const entries = [...this.views, depth].map((resource, binding) => ({ binding, resource }))
      this.solid = { depth, inputs: this.device.createBindGroup({ layout: this.p.fireInputs, entries }) }
    }
    return this.solid.inputs
  }
  draw(cmd: GPUCommandEncoder, frame: GPUBindGroup) {
    const { p } = this
    for (const [i, pipeline] of [p.lavaMap, p.lavaBoxes].entries()) {
      const pass = cmd.beginRenderPass({
        label: 'Burning seams',
        colorAttachments: [{ view: this.views[i]!, loadOp: 'clear', storeOp: 'store' }],
      })
      pass.setBindGroup(0, frame)
      if (i) pass.setBindGroup(1, this.seams)
      pass.setPipeline(pipeline)
      pass.draw(3)
      pass.end()
    }
  }
  destroy() {
    for (const texture of this.textures) texture.destroy()
  }
}
