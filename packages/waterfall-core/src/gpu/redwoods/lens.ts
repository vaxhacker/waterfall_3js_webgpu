import { Matrix4, Vector3 } from 'three'

/** The view is kept this much wider than the picture, and for so many metres around the eye. */
const wider = 1.12
const around = 0.25

/** What a camera or the pool's mirror can see, kept a little wider than the
 * picture. While the camera moves within it, what was chosen for it still holds. */
export class Lens {
  /** Left, right, lower and upper side: a normal that points inward, and its constant. */
  private readonly sides = new Float64Array(16)
  private readonly eye = new Vector3()
  /** How far the eye may move. */
  private leash = -1
  private mirrored = 1
  private readonly inverse = new Matrix4()
  /** One corner of the picture, close to the eye, and the way it looks from there. */
  private readonly start = new Vector3()
  private readonly ray = new Vector3()

  /** Look through `vp` from `eye`. `nearest` is the distance to the nearest thing that turns as the eye
   * goes by, `slack` how much farther than its size anything reaches. */
  set(vp: Matrix4, eye: Vector3, nearest: number, mirror: boolean, slack: number) {
    const { elements: m } = vp,
      { sides } = this
    this.eye.copy(eye)
    this.leash = Math.min(around, 0.02 * nearest)
    this.mirrored = mirror ? -1 : 1
    for (let i = 0; i < 4; i++) {
      const row = i >> 1,
        sign = (i & 1 ? -1 : 1) / wider
      const x = m[3]! + sign * m[row]!,
        y = m[7]! + sign * m[row + 4]!,
        z = m[11]! + sign * m[row + 8]!,
        size = Math.sqrt(x * x + y * y + z * z)
      sides[4 * i] = x / size
      sides[4 * i + 1] = (this.mirrored * y) / size
      sides[4 * i + 2] = z / size
      sides[4 * i + 3] = (m[15]! + sign * m[row + 12]!) / size + slack + around
    }
  }
  /** Whether the eye is still near enough. */
  reaches(eye: Vector3) {
    return this.eye.distanceTo(eye) <= this.leash
  }
  /** Whether every ball in the picture of this camera is seen from here too, and from nearly the same side. */
  covers(vp: Matrix4, eye: Vector3) {
    if (!this.reaches(eye)) return false
    const { ray, sides } = this
    this.inverse.copy(vp).invert()
    for (let i = 0; i < 4; i++) {
      const x = i & 1 ? 1 : -1,
        y = i & 2 ? 1 : -1
      ray
        .set(x, y, 0.5)
        .applyMatrix4(this.inverse)
        .sub(this.start.set(x, y, 0).applyMatrix4(this.inverse))
      for (let k = 0; k < 16; k += 4)
        if (sides[k]! * ray.x + sides[k + 1]! * this.mirrored * ray.y + sides[k + 2]! * ray.z < 0)
          return false
    }
    return true
  }
  /** Whether a ball can be in the picture. */
  sees(x: number, y: number, z: number, radius: number) {
    const { sides } = this
    for (let i = 0; i < 16; i += 4)
      if (sides[i]! * x + sides[i + 1]! * y + sides[i + 2]! * z + sides[i + 3]! < -radius) return false
    return true
  }
}
