import { rockMaterials, type RockMaterial } from '../sim/placed-rocks'
import { rockMesh, rockShapes, type RockShape } from '../sim/rock-shapes'
import { glossy, Program } from './rock-painter'
import { stoneFragment, stoneVertex } from './stone-shaders'

/** A stone to portray, in pixels from the top left. */
export interface Sitter {
  shape: RockShape
  material: RockMaterial
  x: number; y: number
  /** Half its width and height. Without a height it keeps its own form. */
  wide: number; tall?: number
  /** Degrees clockwise. */
  tilt: number
  /** Turned about its upright, and leaned toward you, in radians. */
  yaw: number; pitch: number
  /** How far it stands in front of the others. */
  front: number
  /** Pixels to a patch of its surface. */
  grain: number
}
// Dark stones still show their shape.
const shown = (color: string) => {
  const [r, g, b] = [1, 3, 5].map(i => .05 + .95 * (parseInt(color.slice(i, i + 2), 16) / 255) ** 1.75) as [number, number, number], gray = .3 * r + .55 * g + .15 * b
  return [r, g, b].map(v => gray + .74 * (v - gray))
}

/** Draws rocks from their own meshes with one WebGL context. */
export class StoneBench {
  private readonly program: Program
  private readonly meshes = new Map<RockShape, { array: WebGLVertexArrayObject; count: number }>()
  constructor(private readonly gl: WebGL2RenderingContext) {
    this.program = new Program(gl, stoneVertex, stoneFragment)
  }
  private mesh(shape: RockShape) {
    let mesh = this.meshes.get(shape)
    if (mesh) return mesh
    const { gl } = this, { vertices, indices } = rockMesh(shape), array = gl.createVertexArray()
    gl.bindVertexArray(array)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 32, 12 * i)
    }
    mesh = { array, count: indices.length }
    this.meshes.set(shape, mesh)
    return mesh
  }
  /** Into the framebuffer that is bound, `width` by `height`. */
  draw(stones: readonly Sitter[], width: number, height: number) {
    const { gl } = this
    gl.viewport(0, 0, width, height)
    gl.clearColor(0, 0, 0, 0)
    gl.enable(gl.DEPTH_TEST)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    stones.forEach((stone, i) => {
      const { array, count } = this.mesh(stone.shape), { form, tall } = posed(stone)
      this.program.use({
        uSize: [width, height], uPlace: [stone.x, stone.y, stone.front, stone.grain], uForm: form, uTall: tall,
        uColor: shown(rockMaterials[stone.material].color), uGloss: glossy[stone.material] ?? 0, uOffset: rockShapes.indexOf(stone.shape) + i * .37,
      })
      gl.bindVertexArray(array)
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0)
    })
    gl.bindVertexArray(null)
    gl.disable(gl.DEPTH_TEST)
  }
}

/** The turn and stretch that make a mesh just as wide and tall as asked. */
function posed({ shape, wide, tall, tilt, yaw, pitch }: Sitter) {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
  const rows = [[cy, 0, sy], [sp * sy, cp, -sp * cy], [-cp * sy, sp, cp * cy]] as const
  const { vertices } = rockMesh(shape), reach = [0, 0]
  for (let i = 0; i < vertices.length; i += 8) for (const k of [0, 1] as const) {
    const [a, b, c] = rows[k]
    reach[k] = Math.max(reach[k]!, Math.abs(a * vertices[i]! + b * vertices[i + 1]! + c * vertices[i + 2]!))
  }
  const across = wide / reach[0]!, up = tall ? tall / reach[1]! : across, a = tilt * Math.PI / 180, c = Math.cos(a), s = Math.sin(a)
  // Stretch, then tilt. Columns follow each other, as WebGL wants them.
  const form = [0, 1, 2].flatMap(k => {
    const x = rows[0][k]! * across, y = rows[1][k]! * up, z = rows[2][k]! * across
    return [c * x + s * y, c * y - s * x, z]
  })
  return { form, tall: tall ?? reach[1]! * up }
}
