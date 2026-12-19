import type { Settings } from './settings'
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
  clock = 0
  private readonly pending = new Vector3()
  private readonly panMotion = new Vector2()

  frame(s: Settings) {
    this.reset()
    if (s.region === 'Cavern') {
      this.target.set(-1.85, 1.87, 0.4)
      this.pitch = 0.125
      this.yaw = 0.245
      this.radius = 11.85
    } else if (s.region === 'Open highlands') {
      this.pitch = 0.022
      this.radius = 13.95
      this.yaw = -0.14
    } else if (s.region === 'Sea arch') {
      this.yaw = s.fire ? 0.055 : 0.16
      this.pitch = 0.12
      this.radius = 14.05
    } else if (s.region === 'Bamboo grove') {
      this.yaw = -0.088
      this.radius = 12.95
    } else if (s.region === 'Basalt needles') {
      this.pitch = 0.27
      this.radius = 15
    }
  }

  orbitBy(x: number, y: number) {
    this.pending.x += x
    this.pending.y += y
  }
  zoomBy(amount: number) {
    this.pending.z += amount
  }
  panBy(x: number, y: number) {
    this.panMotion.x += x
    this.panMotion.y += y
  }

  advance(dt: number, s: Settings, keys: Set<string>) {
    if (this.auto) this.yaw += dt * s.drift
    if (s.path !== 'Manual' && !this.auto) this.clock += dt * s.drift
    const k = s.smoothing > 0 ? 1 - Math.exp(-dt / s.smoothing) : 1
    const moving = this.pending.lengthSq() + this.panMotion.lengthSq() > 0.001
    if (moving) {
      const sign = s.inverted ? -1 : 1
      this.rotate(sign * this.pending.x * k, sign * this.pending.y * k)
      this.zoom(this.pending.z * k)
      this.pan(sign * this.panMotion.x * k, sign * this.panMotion.y * k)
      this.pending.multiplyScalar(1 - k)
      this.panMotion.multiplyScalar(1 - k)
    }
    if (keys.size) {
      const speed = dt * (keys.has('shift') ? 9 : 3)
      const input = (a: string, b: string) => speed * (Number(keys.has(a)) - Number(keys.has(b)))
      this.target
        .add(
          new Vector3(input('d', 'a'), input('e', 'q'), input('s', 'w')).applyQuaternion(
            this.camera.quaternion,
          ),
        )
        .clampScalar(-20, 20)
    }
    return moving || keys.size > 0 || this.auto || s.path !== 'Manual'
  }

  constructor() {
    this.camera.coordinateSystem = WebGPUCoordinateSystem
    this.reset()
  }

  reset() {
    this.clock = 0
    this.pending.setScalar(0)
    this.panMotion.setScalar(0)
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

  update(aspect: number, fov: number, offset: number, s?: Settings) {
    const { camera, target, radius: r, yaw, pitch } = this
    camera.aspect = aspect
    camera.fov = fov
    const path = this.auto ? 'Manual' : s?.path
    const t = this.clock
    const heading = yaw + (path === 'Orbit' ? t : path === 'Drift' ? 0.175 * Math.sin(t) : 0)
    const tilt =
      pitch +
      (path === 'Crane' ? 0.23 * (1 - Math.cos(t)) : path === 'Drift' ? 0.043 * Math.sin(0.6 * t) : 0)
    const distance = path === 'Dolly' ? r * (0.72 + 0.28 * Math.cos(t)) : r
    camera.position.setFromSphericalCoords(distance, Math.PI / 2 - tilt, heading).add(target)
    camera.position.y = Math.max(0.12, camera.position.y)
    camera.lookAt(target)
    camera.rotateZ((((s?.roll ?? 0) + (s?.inverted ? 180 : 0)) * Math.PI) / 180)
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
