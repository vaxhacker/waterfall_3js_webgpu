// Generated from Globals in common.wgsl by node build/camera-block.mjs.
import type { Matrix4, Vector3 } from 'three'
import type { CameraRig } from '../sim/camera'

/** Float offsets from the beginning of Globals. */
export const cameraAt = { vp: 0, inv: 16, light: 32, eye: 48, sun: 52 } as const
export const cameraFloats = 56

export function writeCamera(
  target: Float32Array, camera: CameraRig, light: Matrix4, seconds: number, sun: Vector3, exposure: number,
) {
  target.set(camera.vp.elements, cameraAt.vp)
  target.set(camera.inverse.elements, cameraAt.inv)
  target.set(light.elements, cameraAt.light)
  camera.camera.position.toArray(target, cameraAt.eye)
  target[cameraAt.eye + 3] = seconds
  sun.toArray(target, cameraAt.sun)
  target[cameraAt.sun + 3] = exposure
}
