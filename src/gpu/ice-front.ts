/**
 * Draws the far wall of ice, its falls, the sea and the mist at its foot. The
 * shape comes from src/sim/ice-front.ts, everything finer is made in the
 * shader. The buffers exist only while a scene has the wall.
 */
import {
  frontLead,
  frontRoom,
  frontStride,
  hasIceFront,
  iceFrontShape,
  seaLevel,
} from '@waterfallsim/studio/scene/ice-front'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** Columns along the wall, rows up its face, rows of land on top, rows down a
 * fall and rings of the sea. */
const levels = [
  { columns: 360, face: 20, top: 7, fall: 12, rings: 44 },
  { columns: 640, face: 34, top: 9, fall: 20, rings: 50 },
  { columns: frontRoom.columns, face: 46, top: 10, fall: 26, rings: 54 },
] as const
const seaSectors = 96,
  bergCells = 14 * 7,
  mistRows = 7
const header = 20
const floats =
  header +
  frontRoom.columns * frontStride.columns +
  frontRoom.falls * frontStride.falls +
  frontRoom.bergs * frontStride.bergs

/** Two triangles for each cell of a grid. */
export function wallIndices(columns: number, rows: number) {
  const list = new Uint32Array((columns - 1) * (rows - 1) * 6)
  for (let j = 0, k = 0; j < rows - 1; j++)
    for (let i = 0; i < columns - 1; i++, k += 6) {
      const a = i + j * columns,
        b = a + columns
      list.set([a, a + 1, b, b, a + 1, b + 1], k)
    }
  return list
}

type Pass = GPURenderPassEncoder
type Get = () => GPURenderPipeline
/** What of the front has a pass of its own. */
export const frontPasses = ['frontIce', 'frontSea', 'frontBerg', 'frontFall', 'frontMist'] as const

export class IceFrontDraw {
  readonly group: GPUBindGroup
  private readonly frame: GPUBuffer
  private readonly data = new Float32Array(floats)
  private wall: { level: number; indices: GPUBuffer; count: number } | undefined
  private made = ''
  private falls = 0
  private bergs = 0
  private mist = false
  active = false
  constructor(
    private readonly device: GPUDevice,
    layout: GPUBindGroupLayout,
  ) {
    this.frame = device.createBuffer({
      label: 'Ice front',
      size: this.data.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    this.group = device.createBindGroup({
      layout,
      entries: [{ binding: 0, resource: { buffer: this.frame } }],
    })
  }
  update(s: Settings, sun: readonly [number, number, number], time: number, quality: number) {
    this.active = hasIceFront(s)
    if (!this.active) return
    const level = levels[quality] ?? levels[1],
      { data, device } = this,
      turn = (s.horizonTurn * Math.PI) / 180
    if (this.wall?.level !== quality) {
      this.wall?.indices.destroy()
      const list = wallIndices(level.columns, level.face + level.top + 1)
      const indices = device.createBuffer({
        label: 'Ice front faces',
        size: list.byteLength,
        usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
      })
      device.queue.writeBuffer(indices, 0, list)
      this.wall = { level: quality, indices, count: list.length }
    }
    data.set([
      s.frontHeight,
      s.frontDistance,
      level.columns,
      seaLevel,
      s.frontJagged,
      s.frontMist,
      s.frontFlow,
      time % 2048,
      // Air in a scene without haze still thins out what lies miles away.
      Math.cos(turn),
      Math.sin(turn),
      time % 51200,
      0.3 + 0.55 * s.horizonDepth + 0.22 * s.haze,
      level.face,
      level.top,
      level.fall,
      (Math.round(s.terrainSeed) % 97) + 3,
      // It begins under the shore that foothills.ts leaves, and ends beyond the wall.
      (s.basin - 24) / 2,
      0.53 * s.basin,
      ((150 * s.frontDistance) / s.basin) ** (1 / level.rings),
      frontLead(s),
    ])
    // The shadows only move with the sun, in steps too small to see.
    const light = sun.map(v => Math.round(v * 500) / 500) as [number, number, number]
    const made = [
      level.columns,
      s.frontHeight,
      s.frontDistance,
      s.frontFalls,
      s.frontFlow,
      s.frontJagged,
      s.terrainSeed,
      turn,
      ...light,
    ].join()
    if (made === this.made) device.queue.writeBuffer(this.frame, 0, data, 0, header)
    else {
      this.made = made
      const { columns, falls, bergs, fallCount, bergCount } = iceFrontShape(s, light, level.columns)
      data.set(columns, header)
      data.set(falls, header + columns.length)
      data.set(bergs, header + columns.length + falls.length)
      this.falls = fallCount
      this.bergs = bergCount
      device.queue.writeBuffer(this.frame, 0, data)
    }
    this.mist = s.frontMist > 0
  }
  private get level() {
    return levels[this.wall!.level] ?? levels[1]
  }
  /** The ice and the sea, in front of the sky. The sea has no place in the mirror of the pool. */
  drawSolid(pass: Pass, ice: Get, berg: Get, sea?: Get) {
    if (!this.active || !this.wall) return
    pass.setBindGroup(1, this.group)
    pass.setPipeline(ice())
    pass.setIndexBuffer(this.wall.indices, 'uint32')
    pass.drawIndexed(this.wall.count)
    if (this.bergs) {
      pass.setPipeline(berg())
      pass.draw(6 * bergCells, this.bergs)
    }
    if (!sea) return
    pass.setPipeline(sea())
    pass.draw(6 * seaSectors * this.level.rings)
  }
  /** Falling water and mist, over the ice and the sky behind it. */
  drawWater(pass: Pass, fall: Get, mist: Get) {
    if (!this.active || !this.wall) return
    pass.setBindGroup(1, this.group)
    if (this.falls) {
      pass.setPipeline(fall())
      pass.draw(12 * this.level.fall, this.falls)
    }
    if (!this.mist) return
    pass.setPipeline(mist())
    pass.draw(6 * mistRows * Math.floor(this.level.columns / 4 - 1), 2)
  }
  destroy() {
    this.wall?.indices.destroy()
    this.wall = undefined
    this.frame.destroy()
  }
}
