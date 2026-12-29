import type { CoverageTextures } from '@waterfallsim/studio/graphics/coverage'
import { stops, type Zone } from '@waterfallsim/studio/scene/zones'
import {
  alongRamp,
  measure,
  sources,
  tileAt,
  tileBytes,
  tilePitch,
  unpackTile,
  type ProbeRequest,
  type Source,
} from '@waterfallsim/studio/scene/eyedropper'
import { Ray, Vector3 } from 'three'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import type { RockSlide } from '@waterfallsim/studio/graphics/rock-slide'
import type { WaveGrid } from '@waterfallsim/studio/graphics/solver'
import { pickRiver } from '@waterfallsim/studio/scene/channel'
import { dyeSource } from '@waterfallsim/studio/scene/dye-flow'
import { riverFlow, riverVelocity } from '@waterfallsim/studio/scene/environment'
import { macroPatch } from '@waterfallsim/studio/scene/close-focus'

import {
  identify,
  readZoneWeights,
  zoneForTag,
  zoneTint,
  type Reading,
} from '@waterfallsim/studio/graphics/probe'
import code from './pixel-probe.wgsl'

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
    masks?: CoverageTextures,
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
      // A manual descent can put the eye under water with the automatic dive switched off.
      const surface = sim.pickPool(new Ray(eye, ray), s, rig.dive.active) ?? eye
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
        cmd.copyTextureToBuffer(
          { texture: masks.dry, origin: [dx, dy] },
          { buffer: this.result, offset: 20 },
          [1, 1],
        )
        cmd.copyTextureToBuffer(
          { texture: masks.wet, origin: [dx, dy] },
          { buffer: this.result, offset: 24 },
          [1, 1],
        )
      }
      // Copy both views now. Source, area and ramp stop can all change
      // on a pin without touching the GPU or sampling a different frame.
      let size = headerBytes
      const points = alongRamp(point)
      const queueTiles = (texture: GPUTexture, source: Source) =>
        points.map(p => {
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
      const image = { Scene: scene.map(read => read(buf)), Display: display.map(read => read(buf)) }
      const hex = measure(image.Display.at(-1)!, 1).hex
      const [z = 1, wave = 0, velocity = 0, foam = -1, alpha = 0] = new Float32Array(buf, 0, 5)
      const materials = masks
        ? readZoneWeights(new Uint8Array(buf, 20, 4), new Uint8Array(buf, 24, 4))
        : undefined
      const p = world(z)
      // The pool composites over the opaque pass without writing depth.
      const film = s.hardFloor && valid ? (sim.floor?.sample(surface.x, surface.z, 1) ?? 0) : 0
      const pool =
        valid &&
        foam >= 0 &&
        (s.hardFloor
          ? film >= 0.0001 && alpha >= 1 && alpha <= 1.25
          : (alpha > 1 && alpha <= 1.25) || distance < eye.distanceTo(p))
      if (pool && !s.hardFloor) surface.y += (wave * s.ripple) / 100
      const pos = pool ? surface : p
      // Resolve a picked nozzle against the same camera that supplied
      // the depth sample. Keep a little clearance for animated chop.
      const river =
        inPicture && point.commit && s.riverEnabled && !pool ? pickRiver(new Ray(eye, ray), s) : null
      const dye =
        river && eye.distanceTo(river) <= eye.distanceTo(p) + 0.4 ? dyeSource(s, river.x, river.z) : undefined
      const tag = Math.round(alpha)
      const body =
        tag === 63
          ? sim.bodies.find(b => b.kind === 'Checkerball')
          : sim.bodies.find(
              b => b.kind !== 'Checkerball' && b.p.distanceToSquared(pos) < (b.radius + 0.025) ** 2,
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
      } else if (
        (alpha > 0 && alpha < 1) ||
        // Water on a rock slope leaves the tag of the stone behind it.
        (p.y > 0 &&
          p.y < 6.55 &&
          (slide
            ? slide.flow.covers(slide.levels.data, p)
            : p.z > -3.42 && p.z < 0.9 && Math.abs(p.x + 0.72) < 2.1 * s.lip) &&
          (s.freeze > 0 || sim.transit.flowing(s, riverFlow(s))))
      ) {
        zone = 'Sheet'
        label = '≈ ' + s.waterfallShape + ' falls'
        detail = riverFlow(s).toFixed(2) + ' m³/s · ' + s.liquid
      }
      const position =
        !pool && z >= 0.999999
          ? `${x}, ${y} px`
          : pos
              .toArray()
              .map(v => v.toFixed(2))
              .join('  ') + ' m'
      const found = identify(tag, s)
      // An object can be seen through refracting water. Preserve its
      // name, with the measured surface as the suggested grade zone.
      const dominant = materials?.[0]?.zone
      if (dominant && !found && dominant !== zone) {
        // Leaves and translucent spray can cover a different depth sample.
        // Do not label that background as the visible surface.
        label =
          dominant === 'Plants'
            ? 'Foliage'
            : dominant === 'Sheet'
              ? 'Waterfall'
              : dominant === 'Props'
                ? 'Props & wildlife'
                : dominant === 'Stone'
                  ? s.bed
                  : dominant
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
              focalPlane: Math.min(
                35,
                Math.max(s.macroRatio ? 0.071 : 0.5, -pos.clone().applyMatrix4(view).z),
              ),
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
