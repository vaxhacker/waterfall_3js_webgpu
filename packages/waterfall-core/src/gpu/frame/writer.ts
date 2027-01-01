import { frameRoom, globalOffset } from '@waterfallsim/studio/graphics/frame/globals'

type Field = keyof typeof globalOffset

/** Write the shader's rows in declaration order. A variable-length block from
 * the simulation must end exactly where the next named field begins. */
export class FrameWriter {
  private next = 0

  constructor(private readonly data: Float32Array<ArrayBuffer>) {
    if (data.length !== frameRoom) throw Error(`Globals needs ${frameRoom} floats, got ${data.length}`)
  }

  begin() {
    this.next = 0
  }

  private start(name: Field) {
    const offset = globalOffset[name]
    if (this.next !== offset) {
      throw Error(`Globals.${name} starts at float ${offset}, wrote ${this.next}`)
    }
    return offset
  }

  row(name: Field, x: number, y: number, z: number, w: number) {
    const at = this.start(name)
    const data = this.data
    data[at] = x
    data[at + 1] = y
    data[at + 2] = z
    data[at + 3] = w
    this.next = at + 4
  }

  vector(name: Field, v: { x: number; y: number; z: number }, w: number) {
    this.row(name, v.x, v.y, v.z, w)
  }

  /** A matrix, an array or adjacent rows produced together. Copy now so
   * simulation helpers can reuse their storage within the same frame. */
  block(name: Field, values: ArrayLike<number>, tail?: ArrayLike<number>) {
    const at = this.start(name)
    this.data.set(values, at)
    this.next = at + values.length
    if (tail) {
      this.data.set(tail, this.next)
      this.next += tail.length
    }
  }

  finish() {
    if (this.next !== frameRoom) throw Error(`Globals needs ${frameRoom} floats, wrote ${this.next}`)
    return this.data
  }
}
