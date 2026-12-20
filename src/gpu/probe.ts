import { sphereOptics } from '../sim/suspended'
import { DataUtils, Ray, Vector3 } from 'three'
import type { CameraRig } from '../sim/camera'
import { balls, type Settings } from '../sim/settings'
import type { Simulation } from '../sim/dynamics'
import type { WaveGrid } from './solver'
import { riverFlow, riverVelocity } from '../sim/environment'
import { macroPatch } from '../sim/close-focus'
import { sluice } from '../sim/foundry'

export interface ProbePoint {
  x: number
  y: number
}
export interface Reading extends ProbePoint {
  hex: string
  target?: 'Water' | 'Stone' | 'Plants' | 'Sky' | 'Fire'
  audio?: 'Falls' | 'Birds' | 'Fire'
  label: string
  detail: string
  position: string
  focalPlane?: number
  closeup?: Partial<Settings> | undefined
}

// Depth textures cannot be partially copied to a CPU buffer. Read one opaque
// sample and one wave-grid cell with a single invocation, only while probing.
// The linear color texture stores the material identifier in the unused
// alpha channel. Read it before the display pass makes pixels opaque.
export function identify(id: number, s: Settings): Pick<Reading, 'label' | 'detail' | 'target' | 'audio'> | undefined {
  if (id === 103) {
    const { ior, mirror } = sphereOptics(s)
    return {
      label: 'Suspended sphere',
      audio: 'Falls',
      detail: `IOR ${ior.toFixed(3)} · ${Math.round(mirror * 100)}% silver`,
      target: 'Water',
    }
  }
  if (id >= 96 && id <= 100)
    return {
      label: ['Orb pavilion', 'Windmill', 'Spacecraft', 'Tower', 'Sphere & box'][id - 96]!,
      detail: 'VRML worlds',
    }
  if (id === 102) return { label: 'Office tower', detail: `Window lights · ${s.saverCity}×` }
  if (id === 47) return { label: 'Aquarium fish', detail: `${s.tankShoals} shoals · ${s.tankSize}×` }
  if (id === 63) return { label: 'Checkerball', detail: `${s.checkerBall} m · ${s.checkerSpin} Hz` }
  if (id === 85) return { label: 'Island machinery', detail: 'Meridian Isles', target: 'Stone' }
  if (id === 86) {
    const towers = `${s.cityTowers} ${s.cityTowers === 1 ? 'tower' : 'towers'}`
    const open = s.outfallFlow > 0 && s.freeze < 100 ? Math.round(s.outfallCount) : 0
    const drains = `${open} flowing ${open === 1 ? 'drain' : 'drains'}`
    const detail = sluice(s)
      ? `${s.citySluice} m gate clearance · ${drains}`
      : `${towers} · ${s.cityLift ? `${s.cityLift} m lift` : drains}`
    return { label: 'City works', detail, target: 'Stone' }
  }
  if (id === 87)
    return { audio: 'Fire', label: 'Steel drum', detail: `${s.barrelHeat} K · ${s.barrelFlame} m flames`, target: 'Fire' }
  if (id === 88)
    return { label: 'Gallery', detail: `${s.hallBays} bays · ${s.tileWidth} m tiles`, target: 'Stone' }
  if (id === 89) return { label: 'Gallery light', detail: `${s.tubeHue}° · ${s.tubePower}×` }
  if (id === 91 || id === 92)
    return {
      label: id === 91 ? 'Biomechanical ribs' : 'Industrial machinery',
      detail: 'Machine Garden',
      target: 'Stone',
    }
  if (id === 94)
    return { label: 'Spillway mask', detail: `${s.maskFangs} teeth · ${s.maskScale}×`, target: 'Stone' }
  if (id === 90)
    return { label: 'Carved stone', detail: `Cloud Terraces · ${s.terraceLevels} tiers`, target: 'Stone' }
  const plant: Record<number, string> = {
    11: 'Leaf',
    12: 'Branch',
    13: 'Foliage',
    17: 'Fern',
    18: 'Grass',
    19: 'Seed head',
    20: 'Hemp',
    21: 'Shrub',
    22: 'Wood',
    23: 'Vine',
    24: 'Ivy leaf',
    25: 'Creeper flower',
    27: 'Fern',
    28: 'Shrub',
    29: 'Shrub',
    34: 'Palm trunk',
    35: 'Palm frond',
    95: 'Evergreen',
    36: 'Mushroom',
    37: 'Tendril',
  }
  if (plant[id])
    return {
      label: plant[id]!,
      target: 'Plants',
      detail:
        id === 36
          ? s.mushroom + ' · ' + s.fungi + ' caps'
          : id === 20
            ? 'Hemp · ' + s.hemp + ' stems'
            : 'Wind ' + s.wind.toFixed(1) + ' m/s · ' + s.look,
    }
  const prop: Record<number, string> = {
    41: 'Macaw',
    42: 'Bat',
    43: 'Hearth wood',
    44: 'Reef fish',
    45: 'Manta ray',
    46: 'Moon jelly',
    51: 'Skipping stone',
    81: 'Ball',
    82: 'Oil drum',
    61: 'Flying toaster',
    62: 'Buttered toast',
  }
  const label = prop[id] ?? (id >= 52 ? balls[id - 52] : undefined)
  if (!label) return
  if (id === 61 || id === 62)
    return { label, detail: `${s.toastFlap.toFixed(2)} Hz · ${Math.round(s.toastHeat * 100)}% brown` }
  if (id === 43) return { audio: 'Fire', label, detail: s.fire ? 'Hearth · ' + s.warmth + ' K' : 'Wood', target: 'Fire' }
  return {
    label,
    ...(id === 41 ? { audio: 'Birds' as const } : {}),
    detail:
      id >= 44 && id <= 46
        ? 'Swimming · ' + s.swimSpeed.toFixed(2) + '×'
        : id === 41
          ? s.birdDetail + ' · ' + s.birds + ' birds'
          : id === 42
            ? s.bats + ' bats'
            : 'Gravity ' + s.gravity.toFixed(1) + ' m/s²',
  }
}
const code = `
@group(0) @binding(0) var depth:texture_depth_2d;
@group(0) @binding(1) var<storage,read> waves:array<vec4f>;
@group(0) @binding(2) var<storage,read_write> sampleData:array<u32>;
@group(0) @binding(3) var tags:texture_2d<f32>;
@compute @workgroup_size(1) fn pick(){
 let pos=vec2i(i32(sampleData[0]),i32(sampleData[1]));
 let wave=waves[sampleData[2]];
 sampleData[4]=u32(round(textureLoad(tags,pos,0).a));
 sampleData[0]=bitcast<u32>(textureLoad(depth,pos,0));
 sampleData[1]=bitcast<u32>(wave.x);
 sampleData[2]=bitcast<u32>(wave.y);
 sampleData[3]=bitcast<u32>(wave.z);
}`

export function readColor(bytes: ArrayBuffer, format: GPUTextureFormat) {
  const rgb =
    format === 'rgba16float'
      ? Array.from(new Uint16Array(bytes, 16, 3), (x) => DataUtils.fromHalfFloat(x) * 255)
      : Array.from(new Uint8Array(bytes, 16, 3))
  if (format === 'bgra8unorm') rgb.reverse()
  return (
    '#' +
    rgb
      .map((x) =>
        Math.max(0, Math.min(255, Math.round(x)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}

export class PixelProbe {
  private readonly pipeline: GPUComputePipeline
  private readonly sample: GPUBuffer
  private readonly result: GPUBuffer
  busy = false
  constructor(private readonly device: GPUDevice) {
    this.pipeline = device.createComputePipeline({
      layout: 'auto',
      compute: { module: device.createShaderModule({ code }), entryPoint: 'pick' },
    })
    this.sample = device.createBuffer({
      size: 20,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC,
    })
    this.result = device.createBuffer({
      size: 28,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })
  }
  async read(
    point: ProbePoint,
    output: GPUTexture,
    depth: GPUTexture,
    tags: GPUTexture,
    grid: WaveGrid,
    rig: CameraRig,
    s: Settings,
    sim: Simulation,
  ): Promise<Reading> {
    this.busy = true
    try {
      const { width, height, format } = output
      // The composited colour is full size. A/B previews and spatial
      // upscaling can put the active depth and object tags on a smaller grid.
      const pixel = (u: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(u * n)))
      const x = pixel(point.x, width)
      const y = pixel(point.y, height)
      const dx = pixel(point.x, depth.width)
      const dy = pixel(point.y, depth.height)
      const inv = rig.inverse.clone()
      const view = rig.camera.matrixWorldInverse.clone()
      const world = (z: number) =>
        new Vector3((2 * (dx + 0.5)) / depth.width - 1, 1 - (2 * (dy + 0.5)) / depth.height, z).applyMatrix4(
          inv,
        )
      const eye = rig.camera.position.clone()
      const ray = world(1).sub(eye).normalize()
      const surface = sim.pickPool(new Ray(eye, ray), s) ?? eye
      const distance = eye.distanceTo(surface)
      const ix = Math.round((surface.x / s.basin + 0.5) * grid.n)
      const iz = Math.round(((surface.z + 12) / s.basin) * grid.n)
      const valid = distance > 0 && ix >= 0 && ix < grid.n && iz >= 0 && iz < grid.n
      const { device, pipeline } = this
      device.queue.writeBuffer(this.sample, 0, new Uint32Array([dx, dy, valid ? iz * grid.n + ix : 0, 0]))
      const cmd = device.createCommandEncoder()
      const pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(
        0,
        device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: depth.createView() },
            { binding: 3, resource: tags.createView() },
            { binding: 1, resource: { buffer: grid.current } },
            { binding: 2, resource: { buffer: this.sample } },
          ],
        }),
      )
      pass.dispatchWorkgroups(1)
      pass.end()
      cmd.copyBufferToBuffer(this.sample, 0, this.result, 0, 16)
      cmd.copyBufferToBuffer(this.sample, 16, this.result, 24, 4)
      cmd.copyTextureToBuffer(
        { texture: output, origin: [x, y] },
        { buffer: this.result, offset: 16 },
        [1, 1],
      )
      device.queue.submit([cmd.finish()])
      await this.result.mapAsync(GPUMapMode.READ)
      const buf = this.result.getMappedRange()
      const hex = readColor(buf, format)
      const [z = 1, wave = 0, velocity = 0, foam = -1] = new Float32Array(buf, 0, 4)
      const p = world(z)
      // The pool composites over the opaque pass without writing depth.
      const pool = valid && foam >= 0 && distance < eye.distanceTo(p)
      if (pool) surface.y += (wave * s.ripple) / 100
      const pos = pool ? surface : p
      const tag = new Uint32Array(buf, 24, 1)[0]!
      const body =
        tag === 63
          ? sim.bodies.find((b) => b.kind === 'Checkerball')
          : sim.bodies.find(
              (b) => b.kind !== 'Checkerball' && b.p.distanceToSquared(pos) < (b.radius + 0.025) ** 2,
            )
      let water = false
      let label = '≈ ' + s.bed,
        detail: string = s.look
      if (body) {
        water = body.kind === 'drop'
        label = '≈ ' + (body.kind === 'drop' ? s.liquid : body.kind)
        detail = `${(body.radius * 200).toFixed(1)} cm · ${body.v.length().toFixed(2)} m/s`
      } else if (pool) {
        water = true
        label = '≈ ' + s.liquid + ' · pool'
        detail = `${velocity.toFixed(2)} m/s ↑ · ${Math.round(foam * 100)}% foam`
      } else if (z >= 0.999999) {
        label = 'Sky'
        detail = s.backdrop === 'Landscape' ? s.sky : s.backdrop
      } else if (s.riverEnabled && p.y > 6.25 && p.z < -3.2 && Math.abs(p.x) < s.riverWidth * 0.65 + 1) {
        water = true
        label = '≈ River'
        detail = riverVelocity(s).toFixed(2) + ' m/s · ' + s.liquid
      } else if (p.y > 0 && p.y < 6.55 && p.z > -3.42 && p.z < 0.9 && Math.abs(p.x + 0.72) < 2.1 * s.lip) {
        water = true
        label = '≈ ' + s.waterfallShape + ' falls'
        detail = riverFlow(s).toFixed(2) + ' m³/s · ' + s.liquid
      }
      const position =
        !pool && z >= 0.999999
          ? `${x}, ${y} px`
          : pos
              .toArray()
              .map((v) => v.toFixed(2))
              .join('  ') + ' m'
      const found = identify(tag, s)
      return {
        ...point,
        label,
        detail,
        hex,
        position,
        ...(z < 0.999999 || pool
          ? {
              focalPlane: Math.min(35, Math.max(s.macroRatio ? .071 : .5, -pos.clone().applyMatrix4(view).z)),
              closeup: macroPatch(pos.toArray(), eye.toArray()),
            }
          : {}),
        ...(found ?? (water ? { audio: 'Falls' as const, target:'Water' as const } : {})),
        ...(found && body && !found.target
          ? { detail: `${(body.radius * 200).toFixed(1)} cm · ${body.v.length().toFixed(2)} m/s` }
          : {}),
      }
    } finally {
      if (this.result.mapState === 'mapped') this.result.unmap()
      this.busy = false
    }
  }
  destroy() {
    this.sample.destroy()
    this.result.destroy()
  }
}
