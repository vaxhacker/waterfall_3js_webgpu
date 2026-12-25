import type { CoverageMaps } from '../../picture/coverage'
import { stops, zones, type Zone } from '../../../simulation/picture/zones'
import {
  alongRamp, measure, sources, tileAt, tileBytes, tilePitch, unpackTile,
  type ProbeImage, type ProbeRequest, type Source,
} from '../../../simulation/camera/probe/eyedropper'
import { sphereOptics } from '../../../simulation/water/spheres/suspended'
import { Ray, Vector3 } from 'three'
import type { CameraRig } from '../../../simulation/camera/camera'
import { balls, type Settings } from '../../../simulation/settings/settings'
import type { Simulation } from '../../../simulation/core/dynamics'
import type { RockSlide } from '../../land/rock-slide/rock-slide'
import type { WaveGrid } from '../../water/pool/solver'
import { pickRiver } from '../../../simulation/water/river/channel'
import { dyeSource } from '../../../simulation/water/dye/dye-flow'
import { riverFlow, riverVelocity } from '../../../simulation/core/environment'
import { macroPatch } from '../../../simulation/camera/close-focus'
import { sluice } from '../../../simulation/buildings/foundry/foundry'

export type { ProbePoint } from '../../../simulation/camera/probe/eyedropper'

export interface MaterialWeight {
  zone: Zone
  amount: number
}

/** Rgba8unorm coverage of the six explicit layers and residual props.
 * The same normalization as coverageAt in post.wgsl keeps tiny rounding
 * residuals at transparent edges from overstating coverage. */
export function readZoneWeights(dry: Uint8Array, wet: Uint8Array): MaterialWeight[] {
  const bytes=[...dry.subarray(0,3),...wet.subarray(0,3)]
  const total=bytes.reduce((a,b)=>a+b,0)
  bytes.push(Math.max(0,255-total))
  return zones.map((zone,i)=>({zone,amount:bytes[i]!/Math.max(255,total)}))
    .filter(item=>item.amount>0)
    .sort((a,b)=>b.amount-a.amount)
}

export interface Reading extends ProbeRequest {
  hex: string
  image: ProbeImage
  zone: Zone
  materials?: MaterialWeight[]
  target?: 'Water' | 'Stone' | 'Plants' | 'Sky' | 'Fire' | 'Midtones'
  audio?: 'Falls' | 'Birds' | 'Fire'
  label: string
  detail: string
  position: string
  world?: [number, number, number]
  dye?: { dyeStation: number; dyeAcross: number }
  focalPlane?: number
  closeup?: Partial<Settings> | undefined
}

// The built environment shares the stone grade. In the VRML set only
// the spacecraft and sphere & box sculptures use the props grade.
export function zoneForTag(id: number): Zone {
  if (id === 109) return 'Spray'
  if ((id >= 11 && id <= 40) || id === 95 || (id >= 113 && id <= 115) || id === 120 || id === 121) return 'Plants'
  if ((id >= 85 && id <= 94) || id === 96 || id === 97 || id === 99 || id === 102 || id === 111 || id === 122) return 'Stone'
  if (id === 123) return 'Pool'
  return 'Props'
}
const zoneTint = {
  Sky: 'Sky', Stone: 'Stone', Plants: 'Plants', Pool: 'Water',
  Sheet: 'Water', Spray: 'Water', Props: 'Midtones',
} as const

export function identify(id: number, s: Settings): Pick<Reading, 'label' | 'detail' | 'target' | 'audio'> | undefined {
  if (id === 38) return { label: 'Lily pad', detail: `${s.lilyDiameter} cm · ${s.lilyHue}°`, target: 'Plants' }
  if (id === 39) return { label: 'Water lily', detail: `${s.lilySize} cm · ${Math.round(s.lilyOpen * 100)}% open`, target: 'Plants' }
  if (id === 40) return { label: s.duckweed ? s.pondScum ? 'Duckweed & pond scum' : 'Duckweed' : 'Pond scum',
    detail: `Duckweed ${s.duckweed}% · Algae ${s.pondScum}%`, target: 'Plants' }
  if (id === 48) return { label: 'Frog', detail: `${s.frogLength} cm · ${s.frogHops ? 'Hop interval ' + s.frogHops + ' s' : 'Resting'}` }
  if (id === 109) return { label: s.liquid + ' drop', detail: 'Refracting droplet', audio: 'Falls' }
  if (id === 108) return { label: 'Suspended crystal', detail: `${s.shardLength} m · ${s.shardHue}°` }
  if (id>=105&&id<=107){
    const lamp = (['key','fill','rim'] as const)[id-105]!
    return {label: ['Key tube','Fill tube','Rim tube'][id-105]!,detail:`${s[`${lamp}Kelvin`]} K · ${s[`${lamp}Bar`]} m`}
  }
  if (id === 104)
    return {label: 'CRT monitor',detail: `${s.crtLines} lines · ${s.crtPower}× phosphor`}
  if (id === 103 || id === 110) {
    const { ior, mirror } = sphereOptics(s)
    return {
      label: id === 103 ? 'Suspended sphere' : Math.round(s.orbHalfTurns) % 2 ? 'Möbius band' : s.orbHalfTurns ? 'Twisted ribbon' : 'Liquid hoop',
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
  if (id === 85) return { label: 'Waterfront', detail: 'World', target: 'Stone' }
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
  if (id === 93)
    return { label: 'Swimming pool', detail: `Riveria · ${s.resortPitch} m tiles · ${s.resortLamps} lamp pairs`, target: 'Stone' }
  if (id === 88)
    return { label: 'Gallery', detail: `${s.hallBays} bays · ${s.tileWidth} m tiles`, target: 'Stone' }
  if (id === 89) return { label: 'Gallery light', detail: `${s.tubeKelvin} K · ${s.tubePower}×` }
  if (id === 91 || id === 92)
    return {
      label: id === 91 ? 'Biomechanical ribs' : 'Industrial machinery',
      detail: 'Machine Garden',
      target: 'Stone',
    }
  if (id === 111) return { label: 'A Wizard’s Palace', detail: `${s.palaceSpan} m gate · ${s.palaceBays} bays`, target: 'Stone' }
  if (id === 122) return { label: 'Ice front', detail: `${s.frontHeight} m high · ${s.frontDistance} m away`, target: 'Stone' }
  if (id === 123) return { label: 'Sea', detail: 'In front of the ice', target: 'Water' }
  if (id === 112) return { label: 'Wizard hat', detail: `${s.wizardHat} m brim · ${s.wizardHatHue}° felt` }
  if (id === 94) {
    const teeth = Math.round(s.maskFangs) + (s.maskJaw && s.maskTusks ? 6 : 0)
    const ribs = Math.round(s.maskRibs) * 2
    const count = `${teeth} ${teeth === 1 ? 'tooth' : 'teeth'}${ribs ? ` · ${ribs} ribs` : ''}`
    return { label: 'Spillway mask', detail: `${count} · ${s.maskScale}×`, target: 'Stone' }
  }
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
    30: 'Branching vine',
    31: 'Branching leaf',
    32: 'Branching flower',
    33: 'Clinging root',
    34: 'Palm trunk',
    35: 'Palm frond',
    95: 'Evergreen',
    36: 'Mushroom',
    37: 'Tendril',
    113: 'Tree root',
    114: 'Mangrove leaf',
    115: 'Poppy',
    120: 'Christmas tree',
    121: 'Redwood',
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
            : id >= 30 && id <= 33
              ? `Side shoots ${Math.round(s.branchForks * 100)}% · Need for water ${Math.round(s.branchThirst * 100)}%`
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
    83: 'Rubber duck',
    61: 'Flying toaster',
    62: 'Buttered toast',
    116: 'Roof worker',
    118: 'Deer',
    119: 'Christmas decoration',
  }
  const label = prop[id] ?? (id >= 52 ? balls[id - 52] : undefined)
  if (!label) return
  if (id === 61 || id === 62)
    return { label, detail: `${s.toastFlap.toFixed(2)} Hz · ${Math.round(s.toastHeat * 100)}% brown` }
  if (id === 116) return { label, detail: 'Power station' }
  if (id === 119) return { label, detail: s.xmasTheme }
  if (id === 118) return { label, detail: `${s.deerKind} · ${s.deer} on the bank` }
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
// Read one depth sample and wave-grid cell. The raw alpha distinguishes
// a transparent falling sheet from a rounded material ID on opaque geometry.
const code = `
@group(0) @binding(0) var depth:texture_depth_2d;
@group(0) @binding(1) var<storage,read> waves:array<vec4f>;
@group(0) @binding(2) var<storage,read_write> sampleData:array<u32>;
@group(0) @binding(3) var tags:texture_2d<f32>;
@compute @workgroup_size(1) fn pick(){
 let pos=vec2i(i32(sampleData[0]),i32(sampleData[1]));
 let wave=waves[sampleData[2]];
 sampleData[4]=bitcast<u32>(textureLoad(tags,pos,0).a);
 sampleData[0]=bitcast<u32>(textureLoad(depth,pos,0));
 sampleData[1]=bitcast<u32>(wave.x);
 sampleData[2]=bitcast<u32>(wave.y);
 sampleData[3]=bitcast<u32>(wave.z);
}`

export function readColor(bytes: ArrayBuffer, format: GPUTextureFormat) {
  const one = tileAt({ x: 0, y: 0 }, { width: 1, height: 1 })
  return measure(unpackTile(bytes, 16, format, 'Display', one), 1).hex
}

// Depth, the wave sample and raw material tag use 20 bytes. Leave room
// for the existing optional pair of RGBA8 coverage masks and align to 8.
const headerBytes = 32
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
      size: headerBytes + sources.length * stops.length * tileBytes,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })
  }
  async read(
    point: ProbeRequest,
    output: GPUTexture,
    depth: GPUTexture,
    tags: GPUTexture,
    grid: WaveGrid,
    rig: CameraRig,
    s: Settings,
    sim: Simulation,
    masks?: CoverageMaps,
    slide?: RockSlide,
  ): Promise<Reading> {
    this.busy = true
    try {
      // The composited colour is full size. A/B previews and spatial
      // upscaling can put the active depth and object tags on a smaller grid.
      const { x, y } = tileAt(point, output)
      const scenePoint = (p: ProbeRequest) => rig.scenePoint(p, s)
      const { x: dx, y: dy } = tileAt(scenePoint(point), depth)
      const inv = rig.inverse.clone()
      const view = rig.camera.matrixWorldInverse.clone()
      const world = (z: number) =>
        new Vector3((2 * (dx + 0.5)) / depth.width - 1, 1 - (2 * (dy + 0.5)) / depth.height, z).applyMatrix4(
          inv,
        )
      const eye = rig.camera.position.clone()
      const ray = world(1).sub(eye).normalize()
      const inPicture = rig.inPicture(point.y)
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
      cmd.copyBufferToBuffer(this.sample, 0, this.result, 0, 20)
      if (masks) {
        // Reuse the one probe readback. Asking for a pixel never enables
        // coverage or adds another pass to an ordinary scene.
        cmd.copyTextureToBuffer({texture:masks.dry,origin:[dx,dy]},{buffer:this.result,offset:20},[1,1])
        cmd.copyTextureToBuffer({texture:masks.wet,origin:[dx,dy]},{buffer:this.result,offset:24},[1,1])
      }
      // Copy both views now. Source, area and ramp stop can all change
      // on a pin without touching the GPU or sampling a different frame.
      let size = headerBytes
      const points = alongRamp(point)
      const queueTiles = (texture: GPUTexture, source: Source) => points.map((p) => {
        const bounds = tileAt(source === 'Scene' ? scenePoint(p) : p, texture)
        const offset = size
        const format = texture.format
        cmd.copyTextureToBuffer(
          { texture, origin: [bounds.left, bounds.top] },
          { buffer: this.result, offset, bytesPerRow: tilePitch },
          [bounds.columns, bounds.rows],
        )
        size += tileBytes
        return (data: ArrayBuffer) => unpackTile(data, offset, format, source, bounds)
      })
      const scene = queueTiles(tags, 'Scene')
      const display = queueTiles(output, 'Display')
      device.queue.submit([cmd.finish()])
      await this.result.mapAsync(GPUMapMode.READ, 0, size)
      const buf = this.result.getMappedRange(0, size)
      const image = { Scene: scene.map((read) => read(buf)), Display: display.map((read) => read(buf)) }
      const hex = measure(image.Display.at(-1)!, 1).hex
      const [z = 1, wave = 0, velocity = 0, foam = -1, alpha = 0] = new Float32Array(buf, 0, 5)
      const materials = masks ? readZoneWeights(new Uint8Array(buf, 20, 4), new Uint8Array(buf, 24, 4)) : undefined
      const p = world(z)
      // The pool composites over the opaque pass without writing depth.
      const film = s.hardFloor && valid ? sim.floor?.sample(surface.x, surface.z, 1) ?? 0 : 0
      const pool = valid && foam >= 0 && (s.hardFloor
        ? film >= 0.0001 && alpha >= 1 && alpha <= 1.25
        : (alpha > 1 && alpha <= 1.25) || distance < eye.distanceTo(p))
      if (pool && !s.hardFloor) surface.y += (wave * s.ripple) / 100
      const pos = pool ? surface : p
      // Resolve a picked nozzle against the same camera that supplied
      // the depth sample. Keep a little clearance for animated chop.
      const river = inPicture && point.commit && s.riverEnabled && !pool ? pickRiver(new Ray(eye, ray), s) : null
      const dye = river && eye.distanceTo(river) <= eye.distanceTo(p) + .4
        ? dyeSource(s, river.x, river.z) : undefined
      const tag = Math.round(alpha)
      const body =
        tag === 63
          ? sim.bodies.find((b) => b.kind === 'Checkerball')
          : sim.bodies.find(
              (b) => b.kind !== 'Checkerball' && b.p.distanceToSquared(pos) < (b.radius + 0.025) ** 2,
            )
      let zone: Zone = 'Stone'
      let label = '≈ ' + s.bed,
        detail: string = s.look
      if (body) {
        zone = body.kind === 'drop' ? 'Spray' : 'Props'
        label = '≈ ' + (body.kind === 'drop' ? s.liquid : body.kind)
        detail = `${(body.radius * 200).toFixed(1)} cm · ${body.v.length().toFixed(2)} m/s`
      } else if (pool) {
        zone = 'Pool'
        label = '≈ ' + s.liquid + (s.hardFloor ? ' · hard floor' : ' · pool')
        detail = s.hardFloor
          ? `${(film * 100).toFixed(2)} cm deep · ${s.floorDrain.toFixed(0)}% drains open`
          : `${velocity.toFixed(2)} m/s ↑ · ${Math.round(foam * 100)}% foam`
      } else if (s.hardFloor && tag === 91) {
        label = '≈ ' + s.bed + ' · hard floor'
        detail = 'Exposed floor'
      } else if (z >= 0.999999) {
        zone = 'Sky'
        label = 'Sky'
        detail = s.backdrop === 'Landscape' ? s.sky : s.backdrop
      } else if (s.riverEnabled && p.y > 6.25 && p.z < -3.2 && Math.abs(p.x) < s.riverWidth * 0.65 + 1) {
        zone = 'Pool'
        label = '≈ River'
        detail = riverVelocity(s).toFixed(2) + ' m/s · ' + s.liquid
      } else if ((alpha > 0 && alpha < 1) ||
        // Water on a rock slope leaves the tag of the stone behind it.
        (p.y > 0 && p.y < 6.55 &&
          (slide ? slide.flow.covers(slide.levels.data, p)
            : p.z > -3.42 && p.z < 0.9 && Math.abs(p.x + 0.72) < 2.1 * s.lip) &&
          (s.freeze > 0 || sim.transit.flowing(s, riverFlow(s))))) {
        zone = 'Sheet'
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
      // An object can be seen through refracting water. Preserve its
      // name, with the measured surface as the suggested grade zone.
      const dominant = materials?.[0]?.zone
      if (dominant && !found && dominant !== zone) {
        // Leaves and translucent spray can cover a different depth sample.
        // Do not label that background as the visible surface.
        label = dominant === 'Plants' ? 'Foliage' : dominant === 'Sheet' ? 'Waterfall' :
          dominant === 'Props' ? 'Props & wildlife' : dominant === 'Stone' ? s.bed : dominant
        detail = 'Mixed coverage'
      }
      zone = dominant ?? (found ? zoneForTag(tag) : zone)
      const water = zone === 'Pool' || zone === 'Sheet' || zone === 'Spray'
      if (zone === 'Spray' && !body && !found) {
        label = 'Spray & drops'
        detail = s.liquid
      }
      return {
        ...point,
        ...(dye ? { dye } : {}),
        image,
        zone,
        target: zoneTint[zone],
        label,
        detail,
        hex,
        ...(materials ? { materials } : {}),
        position,
        ...(inPicture && (z < 0.999999 || pool)
          ? {
              world: pos.toArray(),
              focalPlane: Math.min(35, Math.max(s.macroRatio ? .071 : .5, -pos.clone().applyMatrix4(view).z)),
              closeup: macroPatch(pos.toArray(), eye.toArray(), s),
            }
          : {}),
        ...(found ?? (water ? { audio: 'Falls' as const } : {})),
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
