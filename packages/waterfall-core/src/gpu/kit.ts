import {
  BoxGeometry,
  CylinderGeometry,
  Matrix4,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'

export type Point3 = readonly [number, number, number]

/** Small retained-mode model builder for procedural props. Draw calls share
 * a flat position, normal, material, articulation vertex layout. */
export class ModelKit {
  private readonly vertices: number[] = []
  private transform = new Matrix4()
  private readonly p = new Vector3()
  private readonly n = new Vector3()
  // Supply an index list to keep the shared vertices of indexed meshes.
  // This saves skinning and water samples on detailed articulated props.
  constructor(private readonly indices?: number[]) {}
  group(matrix: Matrix4, build: () => void) {
    const parent = this.transform
    this.transform = parent.clone().multiply(matrix)
    build()
    this.transform = parent
  }
  add(mesh: BufferGeometry, ink: number, pivot = 0) {
    const pos = mesh.getAttribute('position'),
      norm = mesh.getAttribute('normal')
    const ix = mesh.getIndex()
    const length = ix?.count ?? pos.count
    if (this.indices) {
      const base = this.vertices.length / 8
      for (let i = 0; i < length; i++) this.indices.push(base + (ix ? ix.getX(i) : i))
    }
    for (let i = 0; i < (this.indices ? pos.count : length); i++) {
      const j = ix && !this.indices ? ix.getX(i) : i
      const p = this.p.fromBufferAttribute(pos, j).applyMatrix4(this.transform)
      const n = this.n.fromBufferAttribute(norm, j).transformDirection(this.transform)
      this.vertices.push(p.x, p.y, p.z, n.x, n.y, n.z, ink, pivot)
    }
    mesh.dispose()
  }
  box(at: Point3, size: Point3, ink: number, pivot = 0) {
    this.add(new BoxGeometry(...size).translate(...at), ink, pivot)
  }
  column(at: Point3, top: number, bottom: number, height: number, ink: number, pivot = 0, sides = 12) {
    this.add(new CylinderGeometry(top, bottom, height, sides).translate(...at), ink, pivot)
  }
  ball(at: Point3, size: Point3, ink: number, pivot = 0, segments = 16) {
    this.add(
      new SphereGeometry(1, segments, Math.max(6, Math.floor(segments * 0.625)))
        .scale(...size)
        .translate(...at),
      ink,
      pivot,
    )
  }
  loop(at: Point3, r: number, tube: number, ink: number, pivot = 0, arc = 2 * Math.PI) {
    this.add(new TorusGeometry(r, tube, 6, 24, arc).translate(...at), ink, pivot)
  }
  mesh() {
    return new Float32Array(this.vertices)
  }
}
