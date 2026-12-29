import { allocateTogether } from '@waterfallsim/studio/graphics/resources'

/** Triangles to search, where they stand. */
export interface Support {
  vertices: GPUBuffer
  /** For a mesh that shares its corners: the list, its first entry and the corner that zero stands for. */
  indices?: { buffer: GPUBuffer; format: GPUIndexFormat; start?: number; base?: number }
  triangles: number
  /** First triangle of a moss batch. Keep the original corner offsets and
   * triangle numbers so splitting a mesh leaves every sampled seed intact. */
  firstTriangle?: number
  /** The packed normals of tree-roots.ts. */
  rooted?: boolean
  /** Three rows of four, for a rock that is moved, turned and scaled. */
  place?: ArrayLike<number>
  /** The rock of a slide, whose vertices say how far its water is. */
  slide?: boolean
  /** Banks that the water of a slide may run over. */
  beside?: boolean
}

type Survey = 'moss' | { side: number; span: number }
interface RecordBinding {
  mesh: Support
  uniform: GPUBufferBinding
}

const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
// Mesh in light-grid.wgsl and Survey in moss-strands.wgsl both have
// a 32-byte header and three vec4 rows. Their header layouts differ.
const recordBytes = 80

function writeMesh(memory: ArrayBuffer, offset: number, mesh: Support, survey: Survey) {
  const { triangles, indices, place, slide, rooted, beside } = mesh
  const format = indices ? (indices.format === 'uint32' ? 1 : 2) : 0
  const start = indices?.start ?? 0
  const base = indices?.base ?? 0
  const words = new Uint32Array(memory, offset, 8)
  if (survey === 'moss') {
    const sort = rooted ? 1 : place ? 2 : slide ? 3 : 0
    words.set([triangles, format, sort, start, base, Number(!!beside), mesh.firstTriangle ?? 0])
  } else {
    const { side, span } = survey
    words.set([triangles, format, start, base])
    const bank = Number(!(place || slide || rooted))
    // The shader adds half the span after subtracting this centre.
    // The lower z bound stays at (span - 24) / 2 - span / 2 = -12 m.
    new Float32Array(memory, offset + 16, 4).set([side / span, side, bank, (span - 24) / 2])
  }
  new Float32Array(memory, offset + 32, 12).set(place ?? identity)
}

/** One mapped buffer per survey. Bind exactly one record per dispatch,
 * even if the whole batch exceeds the uniform binding limit. */
export class MeshSurvey {
  private key?: string
  private buffer: GPUBuffer | undefined

  record(
    device: GPUDevice,
    key: string,
    survey: Survey,
    supports: () => readonly Support[],
    encode: (records: readonly RecordBinding[]) => void,
  ) {
    if (key === this.key) return
    const meshes = supports()
    const next = allocateTogether(group => {
      if (!meshes.length) {
        encode([])
        return
      }
      const alignment = device.limits.minUniformBufferOffsetAlignment
      const stride = Math.ceil(recordBytes / alignment) * alignment
      const buffer = group.add(
        device.createBuffer({
          label: survey === 'moss' ? 'Moss survey' : 'Water light meshes',
          size: stride * (meshes.length - 1) + recordBytes,
          usage: GPUBufferUsage.UNIFORM,
          mappedAtCreation: true,
        }),
      )
      const memory = buffer.getMappedRange()
      const records = meshes.map((mesh, index) => {
        const offset = index * stride
        writeMesh(memory, offset, mesh, survey)
        return { mesh, uniform: { buffer, offset, size: recordBytes } }
      })
      buffer.unmap()
      encode(records)
      return buffer
    })
    // An exception while making a bind group leaves the previous key valid.
    this.buffer?.destroy()
    this.buffer = next
    this.key = key
  }

  destroy() {
    this.buffer?.destroy()
    this.buffer = undefined
    delete this.key
  }
}
