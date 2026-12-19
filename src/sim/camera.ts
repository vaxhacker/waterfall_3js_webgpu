import {
  Matrix4,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Vector2,
  Vector3,
  WebGPUCoordinateSystem,
} from 'three'

const plane = new Plane(new Vector3(0, 1, 0), 0)
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
export class CameraRig {
  readonly camera = new PerspectiveCamera(48, 1, 0.07, 160)
  readonly target = new Vector3()
  readonly vp = new Matrix4()
  readonly inverse = new Matrix4()
  readonly reflected = new Matrix4()
  private readonly picker = new Raycaster()
  yaw = 0
  pitch = 0
  radius = 15
  auto = false

  constructor() {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    this.reset()
  }

  reset() {
    this.target.set(-0.9, 2.18, -1.7)
    this.yaw = 0.115
    this.pitch = 0.074
    this.radius = 14.4
    this.auto = false
  }

  rotate(dx: number, dy: number) {
    this.yaw -= dx * 0.005
    this.pitch = clamp(this.pitch + dy * 0.005, -0.55, 1.54)
  }

  zoom(dy: number) {
    this.radius = clamp(this.radius * Math.exp(dy * 0.0013), 0.45, 37)
  }

  pan(dx: number, dy: number) {
    const k = this.radius * 0.0012
    this.target.x = clamp(this.target.x - Math.cos(this.yaw) * dx * k, -10, 10)
    this.target.y = clamp(this.target.y + dy * k, 0, 12)
    this.target.z = clamp(this.target.z + Math.sin(this.yaw) * dx * k, -10, 10)
  }

  update(aspect: number, fov: number, offset: number) {
    const { camera, target, radius: r, yaw, pitch } = this
    camera.aspect = aspect
    camera.fov = fov
    camera.position.setFromSphericalCoords(r, Math.PI / 2 - pitch, yaw).add(target)
    camera.position.y = Math.max(0.12, camera.position.y)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8] = offset
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.inverse.copy(this.vp).invert()
    this.reflected.copy(this.vp).scale(new Vector3(1, -1, 1))
  }

  pick(x: number, y: number) {
    this.picker.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), this.camera)
    const point = this.picker.ray.intersectPlane(plane, new Vector3())
    if (!point || point.z < -3 || point.z > 11 || Math.abs(point.x) > 9) {
      const along = this.picker.ray.at(this.radius * 0.78, new Vector3())
      return along.set(clamp(along.x, -5, 5), 0, clamp(along.z, -1, 8))
    }
    return point
  }
}
