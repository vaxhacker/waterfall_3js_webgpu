import geometry from '../materials/horses.bin'
import { stances, type PlacedHorse } from '@waterfallsim/studio/scene/placed-horses'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import type { Land } from '@waterfallsim/studio/graphics/deer-sites'
import { horsesOn, pasture, type Horse } from '@waterfallsim/studio/graphics/horse-sites'
import { allocateTogether, type ResourceGroup } from '@waterfallsim/studio/graphics/resources'

type Color = readonly [number, number, number]
const palette: Record<PlacedHorse['coat'], [Color, Color]> = {
  Bay: [
    [157, 80, 44],
    [39, 27, 24],
  ],
  Black: [
    [63, 51, 49],
    [27, 23, 26],
  ],
  Palomino: [
    [214, 151, 79],
    [234, 208, 163],
  ],
  Grey: [
    [198, 196, 189],
    [110, 105, 99],
  ],
  Chestnut: [
    [185, 86, 48],
    [97, 44, 26],
  ],
}

interface Form {
  data: DataView
  vertices: number
  indices: number
}

// See build/horse/field.mjs. Keep each pose in its compact form until needed.
function formsOf(bytes: Uint8Array) {
  let start = 0
  const forms = stances.map(() => {
    const header = new DataView(bytes.buffer, bytes.byteOffset + start, 8)
    const vertices = header.getUint32(0, true),
      indices = header.getUint32(4, true)
    const size = vertices * 11 + indices * 2
    const data = new DataView(bytes.buffer, bytes.byteOffset + start + 8, size)
    start += 8 + size
    return { data, vertices, indices }
  })
  if (start !== bytes.byteLength) throw Error('Invalid horse mesh')
  return forms
}

let forms: Form[] | undefined
let loading: Promise<void> | undefined
export function loadHorses() {
  if (forms) return Promise.resolve()
  if (geometry instanceof Uint8Array) {
    forms = formsOf(geometry)
    return Promise.resolve()
  }
  loading ??= fetch(geometry)
    .then(async response => {
      if (!response.ok) throw Error('Unable to load the horses')
      forms = formsOf(new Uint8Array(await response.arrayBuffer()))
    })
    .finally(() => {
      loading = undefined
    })
  return loading
}

/** Transform the lofts only on a placement change. Feet follow the bank
 * while the spine keeps its original length and the head keeps its tilt. */
export function horseMesh(herd: readonly Horse[], land: Pick<Land, 'ground'>) {
  const list = herd.map(h => forms![stances.indexOf(h.stance)]!)
  const vertices = new Float32Array(list.reduce((n, form) => n + form.vertices * 8, 0))
  const indices = new Uint32Array(list.reduce((n, form) => n + form.indices, 0))
  let v = 0,
    f = 0
  for (const [i, horse] of herd.entries()) {
    const { data, vertices: count, indices: faces } = list[i]!
    const a = (horse.heading * Math.PI) / 180,
      sin = Math.sin(a),
      cos = Math.cos(a)
    const [coat, hair] = palette[horse.coat]
    const base = v / 8
    const scale = 0.81 / 10000
    let at = 0
    for (let j = 0; j < count; j++, at += 11) {
      const forward = data.getInt16(at, true) * scale
      const up = data.getInt16(at + 2, true) * scale
      const side = data.getInt16(at + 4, true) * scale
      const x = horse.x + sin * forward - cos * side
      const z = horse.z + cos * forward + sin * side
      const lift = up < 0.66 ? Math.min(1, (0.66 - up) / 0.5) * (land.ground(x, z) - horse.y) : 0
      const nx = data.getInt8(at + 6),
        nz = data.getInt8(at + 8)
      vertices[v++] = x
      vertices[v++] = horse.y + up + lift
      vertices[v++] = z
      vertices[v++] = (sin * nx - cos * nz) / 127
      vertices[v++] = data.getInt8(at + 7) / 127
      vertices[v++] = (cos * nx + sin * nz) / 127
      const part = data.getUint8(at + 9)
      const ink: Color = part === 0 ? coat : part === 1 ? hair : part === 2 ? [30, 21, 19] : [68, 55, 47]
      const shade = part > 1 ? 1 : data.getUint8(at + 10) / 175
      const channel = (c: number) => Math.min(255, Math.round(c * shade))
      vertices[v++] = channel(ink[0]) * 256 + channel(ink[1])
      vertices[v++] = channel(ink[2])
    }
    for (let j = 0; j < faces; j++, at += 2) indices[f++] = base + data.getUint16(at, true)
  }
  return { vertices, indices }
}

interface Batch {
  buffers: ResourceGroup
  points: GPUBuffer
  faces: GPUBuffer
  count: number
}

export class HorseHerd {
  private batch: Batch | undefined
  private herd: readonly Horse[] | undefined
  private failed = false
  revision = 0
  get building() {
    return !forms && !this.failed
  }
  get any() {
    return !!this.batch
  }

  constructor(private readonly device: GPUDevice) {
    void loadHorses().catch(error => {
      this.failed = true
      console.warn('Horse mesh unavailable', error)
    })
  }
  gather(s: Settings, terrain: Terrain) {
    if (!forms) return
    const land = pasture(s, terrain),
      herd = horsesOn(land, s.horses)
    if (this.herd === herd) return
    const next = herd.length
      ? allocateTogether(buffers => {
          const { vertices, indices } = horseMesh(herd, land)
          const points = buffers.upload(this.device, 'Horse coats', vertices, GPUBufferUsage.VERTEX)
          const faces = buffers.upload(this.device, 'Horse faces', indices, GPUBufferUsage.INDEX)
          return { buffers, points, faces, count: indices.length }
        })
      : undefined
    this.destroy()
    this.herd = herd
    this.batch = next
    this.revision++
  }
  draw(pass: GPURenderPassEncoder, pipeline: GPURenderPipeline) {
    if (!this.batch) return
    pass.setPipeline(pipeline)
    pass.setVertexBuffer(0, this.batch.points)
    pass.setIndexBuffer(this.batch.faces, 'uint32')
    pass.drawIndexed(this.batch.count)
  }
  destroy() {
    this.batch?.buffers.destroy()
    this.batch = undefined
    this.herd = undefined
  }
}
