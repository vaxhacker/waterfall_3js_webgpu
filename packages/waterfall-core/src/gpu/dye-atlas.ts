import { DataUtils } from 'three'
import type { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { stationWidth } from '@waterfallsim/studio/scene/channel'
import { dyeColor } from '@waterfallsim/studio/scene/dye'
import { dyeTravel } from '@waterfallsim/studio/scene/dye-current'
import {
  dyeContact,
  dyeEddies,
  dyeEddyLimit,
  dyeEddyList,
  dyeEddyStride,
  dyeGrid,
  dyeGridDepth,
  dyeGridSide,
} from '@waterfallsim/studio/scene/dye-eddies'
import { dyeLimit, type DyeFlow, type DyePoint, type DyeRow } from '@waterfallsim/studio/scene/dye-flow'
import { LIP } from '@waterfallsim/studio/scene/nappe'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import strokes from './dye-atlas.wgsl'
import { ResourceGroup } from '@waterfallsim/studio/graphics/resources'

const kernels = new WeakMap<GPUDevice, GPURenderPipeline>()
const preparing = new WeakMap<GPUDevice, Promise<void>>()
const lanes = [0, 1, 2] as const
const stride = 16
const format = 'rgba16float'
// Rows of a buffer copy start on 256 bytes: 256 texels of four half floats.
const lower = 4 * 256
const cells = dyeGridSide ** 2
// Two rows for each list of eddies and eight for its map.
const listRows = 2 + dyeGridDepth / 4

function strokeSpec(device: GPUDevice): GPURenderPipelineDescriptor {
  const module = device.createShaderModule({ code: strokes, label: 'Dye deposition' })
  const add: GPUBlendComponent = { srcFactor: 'one', dstFactor: 'one' }
  return {
    label: 'Dye deposition',
    layout: 'auto',
    vertex: {
      module,
      entryPoint: 'dyeVS',
      buffers: [
        {
          arrayStride: 4 * stride,
          stepMode: 'instance',
          attributes: [0, 1, 2, 3].map(shaderLocation => ({
            shaderLocation,
            offset: 16 * shaderLocation,
            format: 'float32x4' as const,
          })),
        },
      ],
    },
    primitive: { topology: 'triangle-strip' },
    fragment: {
      module,
      entryPoint: 'dyeFS',
      targets: [{ format, blend: { color: add, alpha: add } }],
    },
  }
}

function pipeline(device: GPUDevice) {
  const existing = kernels.get(device)
  if (existing) return existing
  const result = device.createRenderPipeline(strokeSpec(device))
  kernels.set(device, result)
  return result
}

/** Compile the strokes before a scene with dye opens. A failed hint leaves
 * them to the first stroke. */
export function warmDye(device: GPUDevice, inTurn = <T>(start: () => Promise<T>) => start()) {
  if (kernels.has(device) || !device.createRenderPipelineAsync) return
  const begun = preparing.get(device)
  if (begun) return begun
  const job = inTurn(() => device.createRenderPipelineAsync(strokeSpec(device)))
    .then(
      result => {
        if (!kernels.has(device)) kernels.set(device, result)
      },
      () => {},
    )
    .finally(() => preparing.delete(device))
  preparing.set(device, job)
  return job
}

// The channel and falling sheet share material coordinates. One continuous
// segment can straddle the lip. The second region is the world-space pool.
// At most two pieces per adjacent pair, one on each side of impact.
export class DyeGeometry {
  readonly data = new Float32Array(dyeLimit * 3 * 2 * stride)
  fill(flow: DyeFlow, s: Settings, size: number) {
    let i = 0
    const lip = stationWidth(s, 0)
    const landing = s.dyeCurls && flow.landing ? dyeTravel(flow.landing) : undefined
    const stream = (p: DyePoint) => (p.z < 0 ? p.z : LIP * p.z)
    const stroke = (a: DyePoint, b: DyePoint, from: DyeRow, to: DyeRow, lane: number) => {
      const pool = a.stage === 1
      // Keep physical radii in metres through a taper or shaped crest.
      const w = pool ? s.basin : a.z >= 0 && b.z >= 0 ? lip : stationWidth(s, Math.max(0, -0.5 * (a.z + b.z)))
      const data = this.data
      data[i++] = pool ? a.x : a.x * w
      data[i++] = pool ? a.z : stream(a)
      data[i++] = pool ? b.x : b.x * w
      data[i++] = pool ? b.z : stream(b)
      data[i++] = from.radius
      data[i++] = to.radius
      data[i++] = from.dose
      data[i++] = to.dose
      data[i++] = from.mark
      data[i++] = to.mark
      data[i++] = lane
      data[i++] = +pool
      data[i++] = w
      data[i++] = pool ? s.basin : s.riverLength + LIP
      data[i++] = pool ? 12 : s.riverLength
      data[i++] = size
    }
    for (const lane of lanes) {
      let prior: DyePoint | undefined
      let last: DyeRow | undefined
      let connected = false,
        extended = false
      for (const row of flow.rows) {
        const p = row.points[lane]
        let join = false,
          extend = false
        if (prior && last) {
          if (row.joined && p.stage !== 2) {
            if (p.stage !== prior.stage) {
              // Do not let an impact draw a chord across unrelated UVs.
              const jet = p.stage === 0 ? p : prior
              const end = p.stage === 0 ? row : last
              // An overtaking row can leave one airborne sample between
              // two wet ones. Its short stroke to the water is already its
              // full contribution. A second stroke or an isolated dot here
              // would flash at full strength just before it disappears.
              if (jet.z > 0.7) {
                if (!extended && LIP * (1 - jet.z) > 0.00001)
                  stroke(jet, { x: jet.x, z: 1, stage: 0 }, end, end, lane)
                if (p.stage === 0) extend = true
                else connected = true
              }
              // A swinging cord moves between releases. Finish the pool
              // stroke under its current tip, using only the stored print.
              // Reject cuts, distant banks and jumps across a curved lip.
              if (landing && connected && prior.stage === 1 && p.stage === 0 && p.z > 0.9) {
                const tip = landing.contact(p.x)
                const gap = Math.hypot(tip.x - prior.x, tip.z - prior.z)
                if (gap < Math.min(0.65, row.radius + 0.12)) {
                  // The rendered sheet meets the back of the pressure
                  // band. Extend the taper under it by at most 12 cm.
                  const back = Math.min(0.12, 0.4 * row.radius)
                  const x = tip.x - back * landing.ahead.x,
                    z = tip.z - back * landing.ahead.z
                  if (Math.hypot(x - prior.x, z - prior.z) > 0.001)
                    stroke(prior, { x, z, stage: 1 }, last, row, lane)
                }
              }
            } else {
              const dx = (p.x - prior.x) * (p.stage === 0 ? lip : 1)
              const dz = p.stage === 0 ? stream(p) - stream(prior) : p.z - prior.z
              // Lifting the nozzle and large edits can separate sections.
              // Cut stretched fibres before they cross an entire bay.
              const length2 = dx * dx + dz * dz
              if (length2 < 1e-10) {
                // Many consecutive releases can occupy a stopped lip.
                prior = p
                last = row
                continue
              }
              if (length2 < (1.9 + 2 * row.radius) ** 2) {
                stroke(prior, p, last, row, lane)
                join = true
              }
            }
          }
          if (!join && !connected && !extended) stroke(prior, prior, last, last, lane)
        }
        extended = extend
        connected = join
        prior = p.stage === 2 ? undefined : p
        last = row
      }
      if (prior && last && !connected && !extended) stroke(prior, prior, last, last, lane)
    }
    return i / stride
  }
}

const dry = new Float32Array(24)
export function dyeUniforms(s: Settings, flow: DyeFlow, active: boolean) {
  if (!active) return dry
  return [
    s.dyeOpacity / 100,
    s.dyeVeins / 100,
    s.dyeMask / 100,
    s.dyePaper / 100,
    ...dyeColor(s, 'A').toArray(),
    s.basin,
    ...dyeColor(s, 'B').toArray(),
    LIP,
    ...dyeColor(s, 'C').toArray(),
    1,
    flow.travel,
    flow.flight,
    flow.pool,
    s.dyeStir / 100,
    (s.riverLength * s.dyeStation) / 100,
    stationWidth(s, 0),
    s.dyeWidth,
    s.dyeMix / 100,
  ]
}

export class DyeAtlas {
  private readonly resources = new ResourceGroup()
  readonly image: GPUTexture
  readonly view: GPUTextureView
  private readonly field = new DyeGeometry()
  private readonly buffer: GPUBuffer
  private readonly rolls: GPUBuffer
  private readonly eddies = new Float32Array(2 * dyeEddyList)
  private readonly halves = new Uint16Array(2 * listRows * lower)
  private readonly near = new Float32Array(dyeGridDepth * cells)
  private rolling = false
  private readonly draw: GPURenderPipeline
  private revision = -1
  private source?: DyeFlow
  private width = 0
  private bank = 0
  private shape: Settings['waterfallShape'] | undefined
  private strength = 0
  private length = 0
  private basin = 0
  private landing: DyeFlow['landing']

  constructor(
    private device: GPUDevice,
    readonly size: number,
  ) {
    try {
      this.image = this.resources.add(
        device.createTexture({
          label: 'Dye concentration',
          size: [size * 1.5, size + 2 * listRows],
          format,
          usage:
            GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
        }),
      )
      this.view = this.image.createView()
      this.buffer = this.resources.add(
        device.createBuffer({
          label: 'Dye sections',
          size: this.field.data.byteLength,
          usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.VERTEX,
        }),
      )
      this.rolls = this.resources.add(
        device.createBuffer({
          label: 'Dye eddies',
          size: this.halves.byteLength,
          usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC,
        }),
      )
      this.draw = pipeline(device)
    } catch (error) {
      this.resources.destroy()
      throw error
    }
  }

  update(cmd: GPUCommandEncoder, flow: DyeFlow, s: Settings) {
    const width = stationWidth(s, 0)
    const landing = s.dyeCurls ? flow.landing : undefined
    if (
      this.landing === landing &&
      this.source === flow &&
      this.revision === flow.revision &&
      this.width === width &&
      this.bank === s.riverWidth &&
      this.shape === s.waterfallShape &&
      this.strength === s.fallStrength &&
      this.length === s.riverLength &&
      this.basin === s.basin
    )
      return
    const count = this.field.fill(flow, s, this.size)
    if (count) this.device.queue.writeBuffer(this.buffer, 0, this.field.data, 0, count * stride)
    const pass = cmd.beginRenderPass({
      label: 'Dye transport',
      colorAttachments: [{ view: this.view, loadOp: 'clear', clearValue: [0, 0, 0, 0], storeOp: 'store' }],
    })
    if (count) {
      // The last rows belong to the eddies.
      pass.setViewport(0, 0, this.size * 1.5, this.size, 0, 1)
      pass.setPipeline(this.draw)
      pass.setVertexBuffer(0, this.buffer)
      pass.draw(4, count)
    }
    pass.end()
    this.revision = flow.revision
    this.source = flow
    this.width = width
    this.bank = s.riverWidth
    this.shape = s.waterfallShape
    this.strength = s.fallStrength
    this.length = s.riverLength
    this.basin = s.basin
    this.landing = landing
  }

  /** List the eddies below the pigment. Transport clears the rows, so call this after it. */
  roll(cmd: GPUCommandEncoder, flow: DyeFlow, s: Settings, transit: CascadeTransit, time: number) {
    const on = s.dyeCurls + s.dyeCrisp > 0
    if (!on && !this.rolling) return
    this.rolling = on
    const e = dyeEddies(s, flow, transit, time, true, this.eddies),
      half = this.halves
    const set = (i: number, x: number) => (half[i] = DataUtils.toHalfFloat(x))
    const line = s.dyeCurls && dyeContact(flow) ? flow.landing : undefined
    // Two lists, each with its map: the eddies in the pool, then the splash.
    for (let list = 0; list < 2; list++) {
      const from = list * dyeEddyList,
        to = listRows * lower * list
      for (let k = 0; k < 4; k++) set(to + k, e[from + k]!)
      set(to + lower, s.dyeCrisp / 100)
      // The same row supplies the contact blend and sub-pixel filtering.
      set(to + lower + 1, s.dyeCurlTurns > 0 ? s.dyeCurls / 100 : 0)
      // The final columns after the roll list hold the recorded contact
      // line and cord swing. A held print must never follow live clocks.
      set(to + lower + 2, line ? s.dyeSplash / 100 : 0)
      for (let k = 0; k < 9; k++) set(to + 4 * (dyeEddyLimit + 1) + k, line?.[k] ?? 0)
      // Each list stores one secondary jet, just beyond the contact line.
      for (let k = 0; k < 4; k++) set(to + 4 * (dyeEddyLimit + 4) + k, e[from + 4 + k] ?? 0)
      for (let n = 1; n <= dyeEddyLimit; n++) {
        const i = from + dyeEddyStride * n,
          j = to + 4 * n,
          stretch = e[i + 4]!
        set(j, e[i]!)
        set(j + 1, e[i + 1]!)
        set(j + 2, e[i + 2]! * stretch)
        set(j + 3, e[i + 3]!)
        set(lower + j, stretch)
        set(lower + j + 1, e[i + 5]!)
        // Half floats step by 8 mm across the pool. Send what they drop too.
        set(lower + j + 2, e[i]! - DataUtils.fromHalfFloat(half[j]!))
        set(lower + j + 3, e[i + 1]! - DataUtils.fromHalfFloat(half[j + 1]!))
      }
      const box = [0, 1, 2, 3].map(k => DataUtils.fromHalfFloat(half[to + k]!))
      const near = dyeGrid(e, from, box, this.near)
      for (let c = 0; c < cells; c++)
        for (let k = 0; k < dyeGridDepth; k++)
          set(to + (2 + (k >> 2)) * lower + 4 * c + (k & 3), near[dyeGridDepth * c + k]!)
    }
    this.device.queue.writeBuffer(this.rolls, 0, half)
    cmd.copyBufferToTexture(
      { buffer: this.rolls, bytesPerRow: 2 * lower },
      { texture: this.image, origin: [0, this.size] },
      [cells, 2 * listRows],
    )
  }

  destroy() {
    this.resources.destroy()
  }
}
