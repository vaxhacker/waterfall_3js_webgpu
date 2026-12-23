import { shareOf } from '../sim/liquid-mix'
import type { Settings } from '../sim/settings'
import { FLOAT } from './vertex-layouts'

/** Vents on the pool, the river and the falls, then embers and spatter.
 * lava-fire.wgsl splits the instance numbers at the same places. */
export const ventRanges = { glow: 0, pool: 4096, river: 8192, falls: 12288, ember: 16384, spatter: 20480 } as const
const vents = { pool: 3072, river: 768, falls: 1400, ember: 420, spatter: 200 }

/** Ice puts the fire out as it closes over the lava. */
const strength = (s: Settings) =>
  s.magmaFire > 0 ? s.magmaFire / 100 * shareOf(s, 'Magma') * (1 - Math.min(1, s.freeze / 100)) : 0

export const lavaBurning = (s: Settings) => strength(s) > 0

export const lavaFireUniforms = (s: Settings) =>
  [strength(s), s.magmaFlame, s.magmaSparks / 100, s.magmaBlue / 100]

/** Instance count and first instance of each draw, far to near. Low keeps
 * every flame and drops half of the sparks. */
export function lavaFireDraws(s: Settings, flowing: boolean, quality: number): (readonly [number, number])[] {
  const sparks = s.magmaSparks / 100 * (quality ? 1 : .5)
  const draws: [number, number][] = [[vents.pool, ventRanges.glow]]
  if (flowing) draws.push([vents.falls, ventRanges.falls])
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
export const nearFire = { boxes: 400, boxVertices: 36, strandVertices: 6 * 14 * 60, streams: 5, layers: 4 } as const

/** Where gas burns on the pool near the camera, redrawn each frame. A
 * renderer makes this the first time its lava burns. */
export class FireMap {
  readonly inputs: GPUBindGroup
  private readonly texture: GPUTexture
  private readonly view: GPUTextureView
  constructor(device: GPUDevice, layout: GPUBindGroupLayout) {
    this.texture = device.createTexture({
      label: 'Burning seams',
      size: [mapSize, mapSize],
      format: FLOAT,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    this.view = this.texture.createView()
    this.inputs = device.createBindGroup({ layout, entries: [{ binding: 0, resource: this.view }] })
  }
  draw(cmd: GPUCommandEncoder, frame: GPUBindGroup, pipeline: GPURenderPipeline) {
    const pass = cmd.beginRenderPass({
      label: 'Burning seams',
      colorAttachments: [{ view: this.view, loadOp: 'clear', storeOp: 'store' }],
    })
    pass.setBindGroup(0, frame)
    pass.setPipeline(pipeline)
    pass.draw(3)
    pass.end()
  }
  destroy() {
    this.texture.destroy()
  }
}
