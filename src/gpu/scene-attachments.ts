import type { CoverageTextures } from './coverage'
import type { Targets } from './render-targets'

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
