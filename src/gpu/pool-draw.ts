import type { Variant } from '@waterfallsim/studio/graphics/coverage'
import type { MistPlan, MistVolume } from '@waterfallsim/studio/graphics/mist'
import type { ScenePipelines } from '@waterfallsim/studio/graphics/pipelines'
import type { RedwoodAir } from '@waterfallsim/studio/graphics/redwoods/air'
import type { RedwoodGrove } from '@waterfallsim/studio/graphics/redwoods/grove'
import type { RockSlide } from '@waterfallsim/studio/graphics/rock-slide'
import type { SceneBindings } from '@waterfallsim/studio/graphics/scene-bindings'
import type { RenderTimer } from '@waterfallsim/studio/graphics/timer'

interface Atmosphere {
  mist: { volume: MistVolume; plan: MistPlan; fog: boolean } | undefined
  forest: RedwoodAir | undefined
}

interface View {
  p: ScenePipelines
  bindings: SceneBindings
  frame: GPUBindGroup
  air: Atmosphere
}

/** The mirrored bank carries its own shafts and fog into the pool.
 * Distort them with the rest of the reflection, exactly once. */
export function encodeReflectedAir(cmd: GPUCommandEncoder, view: View, columns: boolean) {
  const {
    p,
    bindings,
    frame,
    air: { mist, forest },
  } = view
  if (!columns && !mist && !forest) return
  const { attachments } = bindings
  if (columns) {
    // Borrow bloom before the main camera needs it.
    const shafts = cmd.beginRenderPass({ label: 'Reflected shafts', colorAttachments: attachments.shafts })
    shafts.setPipeline(p.reflectedColumns)
    shafts.setBindGroup(0, bindings.mirrorPost)
    shafts.setBindGroup(1, bindings.columnDepth)
    shafts.draw(3)
    shafts.end()
  }
  const pass = cmd.beginRenderPass({ label: 'Reflected air', colorAttachments: attachments.resumeMirror })
  if (columns) {
    pass.setPipeline(p.addColumns)
    pass.setBindGroup(0, bindings.mirrorPost)
    pass.setBindGroup(1, bindings.columnLayer)
    pass.draw(3)
  }
  if (mist || forest) {
    pass.setBindGroup(0, frame)
    const depth = attachments.mirrorDepth.view
    if (mist) mist.volume.draw(pass, mist.plan, p.mistLayer(mist.fog), depth, 1)
    forest?.draw(pass, p.redwoodAirLayer, depth, 1)
  }
  pass.end()
}

type Draw = (pass: GPURenderPassEncoder) => void

interface PoolView extends View {
  primary: Variant
  lake: boolean
  stain: boolean
  poolFrame: GPUBindGroup
  water: GPUBindGroup
  drawGrid: Draw
  slide: RockSlide | undefined
  edges: Draw | undefined
  redwoods: RedwoodGrove | undefined
  timer: RenderTimer | undefined
}

export function encodePool(cmd: GPUCommandEncoder, view: PoolView) {
  const {
    p,
    bindings,
    frame,
    primary,
    lake,
    stain,
    poolFrame,
    water,
    drawGrid,
    slide,
    edges,
    redwoods,
    timer,
  } = view
  const { mist, forest } = view.air
  const { attachments, rt } = bindings
  const colorAttachments = attachments.pool
  const pool = cmd.beginRenderPass({ label: 'Pool', colorAttachments, ...timer?.pass('Pool') })
  pool.setPipeline(primary(p.poolWater(lake, stain)))
  pool.setBindGroup(0, poolFrame)
  pool.setBindGroup(1, water)
  drawGrid(pool)

  // A clear slide needs a copy of the water behind it. Leaf edges need
  // writable depth. Otherwise the mist can share the pool pass.
  const resume = slide || edges
  if (resume) pool.end()
  if (slide) {
    cmd.copyTextureToTexture({ texture: rt.color }, { texture: rt.opaque }, [rt.color.width, rt.color.height])
    const over = cmd.beginRenderPass({
      label: 'Water in front of the pool',
      colorAttachments,
      depthStencilAttachment: attachments.readDepth,
    })
    over.setBindGroup(0, frame)
    over.setBindGroup(1, bindings.poolCover)
    slide.drawWater(over, primary(p.slideOver(stain)))
    over.end()
  }
  if (edges) {
    const pass = cmd.beginRenderPass({
      label: 'Leaf edges',
      colorAttachments,
      depthStencilAttachment: attachments.loadDepth,
    })
    pass.setBindGroup(0, frame)
    edges(pass)
    pass.end()
  }
  if (mist || forest) {
    const pass = resume ? cmd.beginRenderPass({ label: 'Air over water', colorAttachments }) : pool
    pass.setBindGroup(0, frame)
    const depth = attachments.readDepth.view
    if (mist) mist.volume.draw(pass, mist.plan, primary(p.mistLayer(mist.fog)), depth)
    forest?.draw(pass, primary(p.redwoodAirLayer), depth)
    if (resume) pass.end()
  }
  if (!resume) pool.end()

  // Fog uses the depth behind each pixel. Soft redwood edges belong on top.
  if (redwoods?.blends) {
    const pass = cmd.beginRenderPass({
      label: 'Redwood edges',
      colorAttachments,
      depthStencilAttachment: attachments.loadDepth,
    })
    pass.setBindGroup(0, frame)
    redwoods.blend(pass, key => primary(p.redwood(key)), forest?.haze)
    pass.end()
  }
}
