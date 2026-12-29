import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import type { CameraBuffers } from '@waterfallsim/studio/graphics/scene-bindings'
import { globalOffset as offset } from '@waterfallsim/studio/graphics/frame/globals'
import type { FrameWriter } from '@waterfallsim/studio/graphics/frame/writer'

/** The print tile and its displacement from the unshifted lens. A live
 * frame is a single tile that covers the entire view. */
export function frameTile(w: number, h: number, film: CameraRig['film']) {
  const { width: fullWidth, height: fullHeight, stride } = film?.plan ?? { width: w, height: h, stride: 1 }
  return {
    fullWidth,
    fullHeight,
    stride,
    scaleX: fullWidth / (w * stride),
    scaleY: fullHeight / (h * stride),
    dx: -(film?.offset.x ?? 0) / (w * stride),
    dy: -(film?.offset.y ?? 0) / (h * stride),
  }
}

export type FrameTile = ReturnType<typeof frameTile>

interface Mirror {
  mesh: number
  reference: CameraRig | undefined
  leafEdges: boolean
}

/** writeBuffer snapshots the main camera before the reflected view reuses
 * its storage. Only the first sample of a frozen photo batch needs a mirror. */
export function uploadCameras(queue: GPUQueue, cameras: CameraBuffers, frame: FrameWriter, mirror?: Mirror) {
  const data = frame.finish()
  queue.writeBuffer(cameras[0], 0, data)
  if (!mirror) return

  const { reference, mesh, leafEdges } = mirror
  if (reference) {
    data.set(reference.vp.elements, offset.vp)
    data.set(reference.inverse.elements, offset.inv)
    // This reference view has one sample per texel and no film shift.
    data.set([1, 1, 0, 0, 1, 1, +leafEdges, 0], offset.photoUV)
  }
  data[offset.detail + 1] = mesh
  data[offset.detail + 2] = 1
  queue.writeBuffer(cameras[1], 0, data)
}
