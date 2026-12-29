import type { CoverageTextures } from '@waterfallsim/studio/graphics/coverage'
import type { Targets } from '@waterfallsim/studio/graphics/render-targets'
import type { RenderTimer } from '@waterfallsim/studio/graphics/timer'

// A pass descriptor borrows views for exactly as long as the scene bindings.
// Reuse these descriptors across draws. In particular, reopening the color
// target must load the coverage written by the previous pass as well.
export function sceneAttachments(
  rt: Targets,
  masks: CoverageTextures | undefined,
  view: (texture: GPUTexture) => GPUTextureView,
) {
  function color(image: GPUTexture, loadOp: GPULoadOp = 'clear', alpha = 1): GPURenderPassColorAttachment {
    return { view: view(image), loadOp, storeOp: 'store', clearValue: [0, 0, 0, alpha] }
  }

  function scene(image: GPUTexture, load: GPULoadOp) {
    const colors = [color(image, load)]
    if (masks) {
      colors.push(color(masks.dry, load), color(masks.wet, load))
      if (masks.matte) colors.push(color(masks.matte, load))
    }
    return colors
  }

  function depth(image: GPUTexture, depthLoadOp: GPULoadOp = 'clear', depthStoreOp: GPUStoreOp = 'store') {
    return {
      view: view(image),
      depthClearValue: 1,
      depthLoadOp,
      depthStoreOp,
    } satisfies GPURenderPassDepthStencilAttachment
  }

  return {
    camera: scene(rt.opaque, 'clear'),
    resumeCamera: scene(rt.opaque, 'load'),
    pool: scene(rt.color, 'load'),
    depth: depth(rt.depth),
    loadDepth: depth(rt.depth, 'load'),
    readDepth: { view: view(rt.depth), depthReadOnly: true },
    // The mirror never writes masks. A forms-only view needs a transparent background.
    mirror: [color(rt.mirror)],
    forms: [color(rt.mirror, 'clear', 0)],
    resumeMirror: [color(rt.mirror, 'load')],
    shafts: [color(rt.glow)],
    mirrorDepth: depth(rt.mirrorZ),
    transientDepth: depth(rt.mirrorZ, 'clear', 'discard'),
  }
}

// A mirror draw must finish before the camera can sample it.
const mirrorAndCamera = [1, 0] as const
const cameraOnly = [0] as const

interface ViewPasses {
  globals: readonly [GPUBindGroup, GPUBindGroup]
  mirror: boolean
  formsOnly: boolean
  keepMirrorDepth: boolean
  timer: RenderTimer | undefined
  startOnView: boolean
}

/** Each view starts with fresh attachments. Only the primary camera can
 * suspend its pass for a refraction copy, then continue with load ops. */
export function viewPasses(
  cmd: GPUCommandEncoder,
  { rt, attachments }: { rt: Targets; attachments: ReturnType<typeof sceneAttachments> },
  frame: ViewPasses,
) {
  const { globals, mirror, formsOnly, keepMirrorDepth, timer, startOnView } = frame
  const mirrorDepth = keepMirrorDepth ? attachments.mirrorDepth : attachments.transientDepth
  const mirrorColor = formsOnly ? attachments.forms : attachments.mirror

  function begin(index: 0 | 1) {
    const timing = index
      ? timer?.pass('Reflection', startOnView)
      : startOnView && !mirror
        ? timer?.start()
        : undefined
    const pass = cmd.beginRenderPass({
      label: index ? 'Planar reflection' : 'Camera',
      ...timing,
      colorAttachments: index ? mirrorColor : attachments.camera,
      depthStencilAttachment: index ? mirrorDepth : attachments.depth,
    })
    pass.setBindGroup(0, globals[index])
    return pass
  }

  function refract(camera: GPURenderPassEncoder, solid: GPUTexture) {
    // The final target is free until the pool is shaded. Borrow it for
    // the scene behind the sheet instead of allocating another texture.
    camera.end()
    const size = [rt.opaque.width, rt.opaque.height]
    cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: rt.color }, size)
    cmd.copyTextureToTexture({ texture: rt.depth }, { texture: solid }, size)
    const pass = cmd.beginRenderPass({
      label: 'Refracting waterfall',
      colorAttachments: attachments.resumeCamera,
      depthStencilAttachment: attachments.loadDepth,
    })
    pass.setBindGroup(0, globals[0])
    return pass
  }

  return { order: mirror ? mirrorAndCamera : cameraOnly, begin, refract }
}
