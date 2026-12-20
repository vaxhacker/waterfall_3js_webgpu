import { SpherePass } from './suspended'
import suspendedShader from './suspended.wgsl'
import { macroAmount } from '../sim/close-focus'
import { lensExposure } from '../sim/lens'
import { rootedPatches } from './planting'
import { incomingDimensions } from '../sim/performance'
import { transitionUniforms } from '../sim/transition'
import type { DisplayPass } from './reconstruction'
import { RenderTimer } from './timer'
import { nightUniforms } from '../sim/night-effects'
import digital from './digital.wgsl'
import aquarium from './aquarium.wgsl'
import desktop from './desktop.wgsl'
import { saverUniforms } from '../sim/saver'
import archiveShader from './web-worlds.wgsl'
import webLight from './web-light.wgsl'
import checkerShader from './checker.wgsl'
import breakfast from './breakfast.wgsl'
import { moteUniforms, moteBatches } from '../sim/motes'
import motes from './motes.wgsl'
import { oilUniforms } from '../sim/oil'
import { skyUniforms } from '../sim/sky'
import { lifeUniforms } from '../sim/life'
import { rippleUniforms } from '../sim/ripples'
import { stoneProfiles, stoneTints } from '../sim/stone'
import marine from './marine.wgsl'
import { colorUniforms } from '../sim/color'
import { OpticalClock } from '../sim/optics'
import { PixelProbe, type ProbePoint } from './probe'
import { textureUniforms } from '../sim/textures'
import { designerUniforms } from '../sim/designer'
import { streamedMaps } from './materials'
import { riverVelocity, riverSurface, riverFlow, focalLength, focusDistance } from '../sim/environment'
import { lampUniforms, orbitalIrradiance } from '../sim/lighting'
import { PropPass, type SceneProp } from './props'
import { Field, fieldKey, instanceLayout, uploadScans } from './field'
import { boiling, vents, flash } from '../sim/thermal'
import {
  demos,
  plumageLevels,
  horizons,
  planetTypes,
  boltTypes,
  stocks,
  distortions,
  filters,
} from '../sim/settings'
import { Matrix4, OrthographicCamera, Vector3, WebGPUCoordinateSystem } from 'three'
import type { CameraRig } from '../sim/camera'
import { fallTime, MAX_BODIES, type Simulation } from '../sim/dynamics'
import { PIT } from '../sim/hearth'
import {
  balls,
  textureIds,
  regions,
  weatherTypes,
  beds,
  detail,
  liquids,
  models,
  skies,
  spaces,
  type Settings,
} from '../sim/settings'
import { landscapes } from './cache'
import type { LandscapeData } from './preparation'
import type { Terrain } from '../sim/terrain'
import { WaveGrid } from './solver'
import common from './common.wgsl'
import growthShader from './growth.wgsl'
import scenery from './scenery.wgsl'
import { whirlUniforms } from '../sim/whirlpool'
import { mixtureUniforms, shareOf } from '../sim/liquid-mix'
import { sandUniforms } from '../sim/sand'
import cataract from './cataract.wgsl'
import rainbowShader from './rainbow.wgsl'
import waterLightShader from './water-light.wgsl'
import nappeShader from './nappe.wgsl'
import { sheetGrid, sheetUniforms, traceCurtain, sprayUniforms, primaryOnly } from '../sim/whitewater'
import { veilUniforms } from '../sim/veil'
import terraceShader from './terraces.wgsl'
import foundryShader from './foundry.wgsl'
import { foundryUniforms, skyService } from '../sim/foundry'
import skycityShader from './skycity.wgsl'
import { effluentUniforms } from '../sim/effluent'
import { liminalUniforms } from '../sim/liminal'
import liminalShader from './liminal.wgsl'
import { machinesUniforms } from '../sim/machines'
import machinesShader from './machines.wgsl'
import { sunsUniforms } from '../sim/suns'
import sunsShader from './suns.wgsl'
import drawingShader from './drawing.wgsl'
import { drawingLooks } from '../sim/drawing'
import printShader from './printmaking.wgsl'
import { printmakingUniforms } from '../sim/printmaking'
import { maskUniforms } from '../sim/mask'
import maskShader from './mask.wgsl'
import { drawingUniforms } from '../sim/drawing'
import { syrupUniforms, syrupShare } from '../sim/syrup'
import { evergreenUniforms } from '../sim/evergreen'
import { airjetUniforms } from '../sim/airjet'
import airjetShader from './airjet.wgsl'
import { orbitUniforms } from '../sim/orbits'
import { checkerUniforms } from '../sim/checker'
import { industrialUniforms } from '../sim/industrial'
import { webWorldUniforms } from '../sim/vr-world'
import idleShader from './idle.wgsl'
import { idleUniforms } from '../sim/idle'
import traces from './traces.wgsl'
import planetariumShader from './planetarium.wgsl'
import { waterLightUniforms } from '../sim/water-light'
import { jetReach, nappeUniforms } from '../sim/nappe'
import { planetariumUniforms } from '../sim/planetarium'
import veilShader from './veil.wgsl'
import landingShader from './landing.wgsl'
import plungeShader from './plunge.wgsl'
import { growthUniforms } from '../sim/growth'
import { sceneryUniforms } from '../sim/scenery'
import channel from './channel.wgsl'
import millShader from './mill.wgsl'
import scene from './scene.wgsl'
import falls from './falls.wgsl'
import firShader from './evergreen.wgsl'
import botany from './botany.wgsl'
import weather from './weather.wgsl'
import elements from './elements.wgsl'
import pool from './pool.wgsl'
import { fireUniforms } from '../sim/fire'
import { stationUniforms } from '../sim/station'
import { meridianUniforms } from '../sim/meridian-controls'
import meridian from './meridian.wgsl'
import station from './station.wgsl'
import { illuminationUniforms } from '../sim/illumination'
import illumination from './illumination.wgsl'
import post from './post.wgsl'

const FLOAT: GPUTextureFormat = 'rgba16float'
const DEPTH: GPUTextureFormat = 'depth32float'
const blend: GPUBlendState = {
  color: { operation: 'add', srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
  alpha: { operation: 'add', srcFactor: 'zero', dstFactor: 'one' },
}
const geo: GPUVertexBufferLayout = {
  arrayStride: 32,
  attributes: [
    { shaderLocation: 0, offset: 0, format: 'float32x3' },
    { shaderLocation: 1, offset: 12, format: 'float32x3' },
    { shaderLocation: 2, offset: 24, format: 'float32x2' },
  ],
}
function gridIndices(n: number) {
  const values = new Uint32Array(n * n * 6)
  let offset = 0
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * (n + 1) + i
      values[offset++] = k
      values[offset++] = k + 1
      values[offset++] = k + n + 1
      values[offset++] = k + 1
      values[offset++] = k + n + 2
      values[offset++] = k + n + 1
    }
  return values
}
function randomTexture(device: GPUDevice) {
  const noise = device.createTexture({
    size: [512, 512],
    format: 'rgba8unorm',
    usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
  })
  const values = new Uint8Array(512 * 512 * 4)
  let seed = 31
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    values[i] = seed >>> 24
  }
  device.queue.writeTexture({ texture: noise }, values, { bytesPerRow: 2048 }, [512, 512])
  return noise
}
function layoutFor(device: GPUDevice, entries: GPUBindGroupLayoutEntry[]) {
  return device.createBindGroupLayout({ entries })
}
function makePipelines(device: GPUDevice, format: GPUTextureFormat) {
  const F = GPUShaderStage.FRAGMENT,
    V = GPUShaderStage.VERTEX
  const texture = (binding: number, depth = false, visibility: number = F): GPUBindGroupLayoutEntry => ({
    binding,
    visibility,
    texture: { sampleType: depth ? 'depth' : 'float' },
  })
  const storage = (binding: number): GPUBindGroupLayoutEntry => ({
    binding,
    visibility: V,
    buffer: { type: 'read-only-storage' },
  })
  const globals = layoutFor(device, [
    { binding: 0, visibility: F | V, buffer: {} },
    texture(1, false, F | V),
    { binding: 2, visibility: F | V, sampler: {} },
    texture(3, true),
    { binding: 4, visibility: F, sampler: { type: 'comparison' } },
    storage(5),
    texture(8),
    texture(9),
    { binding: 7, visibility: F, texture: { sampleType: 'float', viewDimension: '2d-array' } },
    { binding: 6, visibility: F, buffer: { type: 'read-only-storage' } },
  ])
  const water = layoutFor(device, [storage(0), texture(1), texture(2, true), texture(3), texture(4)])
  const rays = layoutFor(device, [storage(0), storage(5)])
  const lens = layoutFor(device, [texture(0)])
  const sphereInputs = layoutFor(device, [texture(0), { binding: 1, visibility: F | V, buffer: {} }])
  const bright = layoutFor(device, [texture(0), texture(1, true)])
  const finish = layoutFor(device, [texture(0), texture(1, true), texture(2), texture(3), texture(4)])
  const shader = (label: string, body: string) =>
    device.createShaderModule({
      code:
        common +
        digital +
        veilShader +
        foundryShader +
        skycityShader +
        liminalShader +
        machinesShader +
        sunsShader +
        maskShader +
        airjetShader +
        planetariumShader +
        body,
      label,
    })
  const env = shader(
      'Landscape',
      channel + landingShader + scenery + growthShader + station + meridian + terraceShader + millShader + scene,
    ),
    drops = shader(
      'Cascade',
      channel + station + landingShader + plungeShader + nappeShader + waterLightShader + falls + cataract + elements + weather + botany + firShader + marine + motes,
    )
  let kitchen: GPUShaderModule | undefined
  function saverShader() {
    kitchen ??= shader('Breakfast', channel + breakfast + checkerShader + webLight + archiveShader + desktop + aquarium + traces)
    return kitchen
  }
  const surface = shader('Refraction', landingShader + plungeShader + webLight + waterLightShader + pool),
    grade = shader('Optics', rainbowShader + illumination + idleShader + printShader + drawingShader + post)
  function descriptor(
    module: GPUShaderModule,
    vs: string,
    fs: string,
    opts: {
      drawing?: boolean
      geometry?: boolean
      scanned?: boolean
      depth?: 'write' | 'read'
      transparent?: boolean
      extra?: GPUBindGroupLayout
      output?: GPUTextureFormat
    } = {},
  ): GPURenderPipelineDescriptor {
    return {
      label: fs,
      layout: device.createPipelineLayout({
        bindGroupLayouts: opts.extra ? [globals, opts.extra] : [globals],
      }),
      vertex: {
        module,
        entryPoint: vs,
        buffers: opts.scanned ? [geo, instanceLayout] : opts.geometry ? [geo] : [],
      },
      fragment: {
        module,
        entryPoint: fs,
        ...(opts.drawing ? { constants: { drawing: 1 } } : {}),
        targets: [
          {
            format: opts.output ?? FLOAT,
            ...(opts.transparent
              ? {
                  blend:
                    fs === 'boltFS' || fs === 'rayFS' || fs === 'shardGlowFS'
                      ? { ...blend, color: { operation: 'add', srcFactor: 'one', dstFactor: 'one' } }
                      : fs === 'fallsFS' && opts.depth === 'write'
                        ? { ...blend, alpha: { operation: 'add', srcFactor: 'one', dstFactor: 'zero' } }
                        : blend,
                }
              : {}),
          },
        ],
      },
      ...(opts.depth
        ? {
            depthStencil: {
              format: DEPTH,
              depthWriteEnabled: opts.depth === 'write',
              depthCompare: 'less-equal',
            },
          }
        : {}),
    }
  }
  function pipeline(...args: Parameters<typeof descriptor>) {
    return device.createRenderPipeline(descriptor(...args))
  }
  const shadow = device.createRenderPipeline({
    label: 'Sun shadow map',
    layout: 'auto',
    vertex: { module: env, entryPoint: 'shadowVS', buffers: [geo] },
    depthStencil: {
      format: DEPTH,
      depthWriteEnabled: true,
      depthCompare: 'less',
      depthBias: 2,
      depthBiasSlopeScale: 1.5,
    },
  })
  const scanShadow = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: env, entryPoint: 'scanSun', buffers: [geo, instanceLayout] },
    fragment: { module: env, entryPoint: 'cutout', targets: [] },
    depthStencil: {
      format: DEPTH,
      depthWriteEnabled: true,
      depthCompare: 'less',
      depthBias: 2,
      depthBiasSlopeScale: 1.5,
    },
  })
  // Keep optional effects out of the first frame. Each pipeline is compiled
  // once per device and shared with previews and incoming worlds.
  const cache = new Map<string, GPURenderPipeline>()
  function optional(key: string, make: () => GPURenderPipeline) {
    let result = cache.get(key)
    if (!result) {
      result = make()
      cache.set(key, result)
    }
    return result
  }
  const compiling = new Set<string>()
  let globeModule: GPUShaderModule | undefined
  function sphereDescriptor() {
    globeModule ??= shader('Suspended lenses', waterLightShader + suspendedShader)
    return descriptor(globeModule, 'sphereVS', 'sphereFS', { depth: 'write', extra: sphereInputs })
  }
  const propKey = (item: SceneProp) => 'prop:' + item.module + ':' + item.vertex + ':' + item.fragment
  const propDescriptor = (item: SceneProp) =>
    descriptor(
      item.module === 'saver' || item.module === 'archive'
        ? saverShader()
        : item.module === 'landscape'
          ? env
          : drops,
      item.vertex,
      item.fragment,
      {
        geometry: 'generate' in item.geometry,
        depth: item.transparent ? 'read' : 'write',
        transparent: !!item.transparent,
      },
    )
  return {
    prop: (item: SceneProp) =>
      optional(propKey(item), () => device.createRenderPipeline(propDescriptor(item))),
    warmProp(item: SceneProp) {
      const key = propKey(item)
      if (cache.has(key) || compiling.has(key)) return
      compiling.add(key)
      // A cut can arrive first. Keep its synchronous pipeline if it did.
      void device.createRenderPipelineAsync(propDescriptor(item)).then(
        (result) => {
          compiling.delete(key)
          if (!cache.has(key)) cache.set(key, result)
        },
        () => compiling.delete(key),
      )
    },
    rays,
    sphereInputs,
    get sphere() {
      return optional('lenses', () => device.createRenderPipeline(sphereDescriptor()))
    },
    warmSpheres() {
      if (cache.has('lenses') || compiling.has('lenses')) return
      compiling.add('lenses')
      void device.createRenderPipelineAsync(sphereDescriptor()).then(
        (result) => {
          compiling.delete('lenses')
          if (!cache.has('lenses')) cache.set('lenses', result)
        },
        () => compiling.delete('lenses'),
      )
    },
    get rayLight() {
      return optional('caustics', () =>
        pipeline(surface, 'rayVS', 'rayFS', { transparent: true, extra: rays }),
      )
    },
    get shutter() {
      return optional('shutter', () => pipeline(grade, 'quad', 'shutterFS', { extra: finish }))
    },
    scanShadow,
    scanned: pipeline(env, 'scanVS', 'scanFS', { scanned: true, depth: 'write' }),
    get leafEdges() {
      return optional('leafEdges', () =>
        pipeline(env, 'scanVS', 'leafEdgesFS', { scanned: true, transparent: true, depth: 'read' }),
      )
    },
    drawingOutput: (target: GPUTextureFormat) =>
      optional('art:' + target, () =>
        pipeline(grade, 'quad', 'finish', { extra: finish, output: target, drawing: true }),
      ),
    get extended() {
      return optional('extended', () => pipeline(grade, 'quad', 'finish', { output: FLOAT, extra: finish }))
    },
    globals,
    water,
    lens,
    bright,
    finish,
    shadow,
    get litDrums() {
      return optional('litDrums', () =>
        pipeline(drops, 'litDrumVS', 'barrelFS', { depth: 'read', transparent: true }),
      )
    },
    get barrels() {
      return optional('barrels', () =>
        pipeline(env, 'barrelVS', 'barrelFS', { depth: 'read', transparent: true }),
      )
    },
    get outfalls() {
      return optional('outfalls', () =>
        pipeline(env, 'outfallVS', 'outfallFS', { depth: 'write', transparent: true }),
      )
    },
    get shards() {
      return optional('shards', () => pipeline(env, 'shardVS', 'shardFS', { depth: 'write' }))
    },
    get shardGlow() {
      return optional('shardGlow', () =>
        pipeline(env, 'shardGlowVS', 'shardGlowFS', { depth: 'read', transparent: true }),
      )
    },
    get bolt() {
      return optional('bolt', () => pipeline(drops, 'boltVS', 'boltFS', { depth: 'read', transparent: true }))
    },
    get bubble() {
      return optional('bubble', () =>
        pipeline(drops, 'bubbleVS', 'bubbleFS', { depth: 'write', transparent: true }),
      )
    },
    get motes() {
      return optional('motes', () =>
        pipeline(drops, 'moteVS', 'moteFS', { depth: 'read', transparent: true }),
      )
    },
    get vapor() {
      return optional('vapor', () =>
        pipeline(drops, 'vaporVS', 'plumeFS', { depth: 'read', transparent: true }),
      )
    },
    get logs() {
      return optional('logs', () => pipeline(drops, 'logVS', 'logFS', { depth: 'write' }))
    },
    get flame() {
      return optional('flame', () =>
        pipeline(drops, 'flameVS', 'flameFS', { depth: 'write', transparent: true }),
      )
    },
    get plume() {
      return optional('plume', () =>
        pipeline(drops, 'plumeVS', 'plumeFS', { depth: 'read', transparent: true }),
      )
    },
    get weather() {
      return optional('weather', () =>
        pipeline(drops, 'weatherVS', 'weatherFS', { depth: 'read', transparent: true }),
      )
    },
    captureSky: pipeline(env, 'quad', 'captureSky'),
    filterSky: pipeline(env, 'quad', 'filterSky'),
    sky: pipeline(env, 'quad', 'atmosphere', { depth: 'read' }),
    get built() {
      return optional('architecture', () =>
        pipeline(env, 'rockVS', 'builtFS', { geometry: true, depth: 'write' }),
      )
    },
    rocks: pipeline(env, 'rockVS', 'rockFS', { geometry: true, depth: 'write' }),
    get ice() {
      return optional('ice', () => pipeline(drops, 'iceVS', 'iceFS', { depth: 'write', transparent: true }))
    },
    get glisten() {
      return optional('glisten', () =>
        pipeline(drops, 'fallsVS', 'fallsFS', { depth: 'read', transparent: true, extra: lens }),
      )
    },
    curtain: pipeline(drops, 'fallsVS', 'fallsFS', { depth: 'write', transparent: true, extra: lens }),
    spray: pipeline(drops, 'sprayVS', 'particleFS', { depth: 'read', transparent: true }),
    get glass() {
      return optional('glass', () => pipeline(drops, 'bodiesVS', 'lensFS', { depth: 'write', extra: lens }))
    },
    get bodies() {
      return optional('bodies', () => pipeline(drops, 'solidVS', 'solidFS', { depth: 'write' }))
    },
    get crown() {
      return optional('crown', () =>
        pipeline(drops, 'crownVS', 'crownFS', { depth: 'read', transparent: true }),
      )
    },
    pool: pipeline(surface, 'poolVS', 'poolFS', { extra: water }),
    bloom: pipeline(grade, 'quad', 'bloomFS', { extra: bright }),
    get display() {
      return optional('display', () => pipeline(grade, 'quad', 'display', { extra: finish, output: format }))
    },
    get displayHDR() {
      return optional('displayHDR', () =>
        pipeline(grade, 'quad', 'display', { extra: finish, output: FLOAT }),
      )
    },
    output: pipeline(grade, 'quad', 'finish', { extra: finish, output: format }),
  }
}

const noSphereCasts = new Float32Array(20)

function targets(device: GPUDevice, w: number, h: number, quality: number) {
  function make(label: string, format: GPUTextureFormat, divisor = 1, extra = 0) {
    return device.createTexture({
      label,
      format,
      size: [Math.ceil(w / divisor), Math.ceil(h / divisor)],
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | extra,
    })
  }
  const div = Math.max(quality === 2 ? 1 : quality === 0 ? 3 : 2, Math.max(w, h) / 3840)
  const mapWidth = w < 400 ? 128 : [256, 512, 1024][quality]!
  return {
    radiance: device.createTexture({
      label: 'Sky radiance and reflection roughness',
      size: [mapWidth, mapWidth / 2],
      mipLevelCount: 6,
      format: FLOAT,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    }),
    opaque: make('Bed', FLOAT, 1, GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST),
    depth: make('Depth', DEPTH),
    color: make('Pool', FLOAT, 1, GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC),
    mirror: make('Reflection', FLOAT, div),
    mirrorZ: make('Reflection depth', DEPTH, div),
    glow: make('Bloom', FLOAT, 4),
  }
}
// Read-only GPU data follows the device across the primary view, previews and
// incoming scenes. Releasing the outgoing renderer must leave its partner intact.
class RenderAssets {
  private users = 0
  private readonly grids = new Map<number, GPUBuffer>()
  readonly pipelines: ReturnType<typeof makePipelines>
  readonly scans: ReturnType<typeof uploadScans>
  readonly noise: GPUTexture
  readonly props: PropPass
  constructor(
    private readonly device: GPUDevice,
    format: GPUTextureFormat,
  ) {
    this.pipelines = makePipelines(device, format)
    this.scans = uploadScans(device)
    this.noise = randomTexture(device)
    this.props = new PropPass(this.pipelines.prop, (data) => this.upload(data, GPUBufferUsage.VERTEX))
  }
  upload(data: Float32Array | Uint32Array, usage: GPUBufferUsageFlags) {
    const buf = this.device.createBuffer({ size: data.byteLength, usage, mappedAtCreation: true })
    new Uint8Array(buf.getMappedRange()).set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength))
    buf.unmap()
    return buf
  }
  grid(n: number) {
    let grid = this.grids.get(n)
    if (!grid) {
      grid = this.upload(gridIndices(n), GPUBufferUsage.INDEX)
      this.grids.set(n, grid)
    }
    return grid
  }
  retain() {
    this.users++
  }
  release() {
    if (--this.users) return
    this.props.destroy()
    this.scans.vertices.destroy()
    this.scans.indices.destroy()
    this.noise.destroy()
    for (const grid of this.grids.values()) grid.destroy()
  }
}

export class Renderer {
  private readonly p: ReturnType<typeof makePipelines>
  private readonly lamp = new OrthographicCamera(-15, 15, 15, -15, 0.1, 90)
  private readonly light = new Matrix4()
  private readonly sun = new Vector3()
  private readonly sunScreen = new Vector3()
  private readonly frameData = new Float32Array(4096)
  private readonly views = new WeakMap<GPUTexture, GPUTextureView>()
  private bindings?: ReturnType<Renderer['makeBindings']>
  private readonly field: Field
  private readonly roots = new Float32Array(32 * 4)
  private stone: GPUBuffer
  private uploadQueue?: { vertices: Float32Array; cursor: number } | undefined
  private area: string
  private bareArea: string
  private readonly bodyData = new Float32Array(MAX_BODIES * 12)
  private readonly bodies: GPUBuffer
  private readonly shadow: GPUTexture
  private readonly noise: GPUTexture
  private readonly uniforms: GPUBuffer[]
  terrain: Terrain
  private bed: GPUBuffer
  private readonly shared: GPUBindingResource[]
  private readonly sunGroup: GPUBindGroup
  private architecture: { start: number; end: number }
  private counts: number[]
  private readonly optics = new OpticalClock()
  private history: GPUTexture | undefined
  private sunMap: GPUTexture | undefined
  private images?: ReturnType<typeof targets>
  private indices?: GPUBuffer
  private grid?: WaveGrid
  private darkroom?: {grid:WaveGrid; clock:OpticalClock}
  private spheres?: SpherePass
  private photoMirror: {batch:symbol; target:GPUTexture; time:number} | undefined
  private shadowKey = ''
  private reset = false
  private previewVertices?: Float32Array
  private quality = -1
  private width = 0
  private height = 0
  constructor(
    private readonly device: GPUDevice,
    format: GPUTextureFormat,
    private readonly maps: GPUTexture,
    settings: Settings,
    private readonly assets = new RenderAssets(device, format),
    private readonly miniature = false,
    staged = false,
    prepared?: LandscapeData,
  ) {
    assets.retain()
    this.p = assets.pipelines
    this.lamp.coordinateSystem = WebGPUCoordinateSystem
    this.lamp.updateProjectionMatrix()

    this.field = new Field(device, assets.scans)
    this.area = fieldKey(settings)
    this.bareArea = settings.foliage ? fieldKey({ ...settings, foliage: false }) : this.area
    const { vertices, solidCount, withoutHemp, terrain, field, architecture } = prepared ?? landscapes.read(settings, this.miniature)
    if (this.miniature && !prepared) this.previewVertices = new Float32Array(vertices.buffer)
    this.architecture = architecture
    this.counts = [solidCount, withoutHemp, vertices.length / 8]
    this.terrain = terrain
    this.field.update(settings, this.terrain, field)
    rootedPatches(settings, this.terrain, this.roots)
    if (staged) {
      this.stone = device.createBuffer({
        size: vertices.byteLength,
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
      })
      this.uploadQueue = { vertices, cursor: 0 }
    } else this.stone = this.assets.upload(vertices, GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST)
    this.bed = this.assets.upload(this.terrain.heights, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST)
    this.bodies = device.createBuffer({
      size: this.bodyData.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
    this.shadow = device.createTexture({
      size: miniature ? [768, 768] : [3072, 3072],
      format: DEPTH,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    this.noise = assets.noise
    const linear = device.createSampler({
      magFilter: 'linear',
      minFilter: 'linear',
      mipmapFilter: 'linear',
      addressModeU: 'repeat',
      addressModeV: 'repeat',
    })
    const compare = device.createSampler({
      compare: 'less-equal',
      magFilter: 'linear',
      minFilter: 'linear',
      mipmapFilter: 'linear',
    })
    this.uniforms = [0, 1].map(() =>
      device.createBuffer({
        size: this.frameData.byteLength,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      }),
    )
    this.shared = [this.noise.createView(), linear, this.view(this.shadow), compare, { buffer: this.bodies }]
    this.sunGroup = this.group(this.p.shadow.getBindGroupLayout(0), [{ buffer: this.uniforms[0]! }])
  }
  preview(format: GPUTextureFormat, s: Settings, prepared?: LandscapeData) {
    return new Renderer(this.device, format, this.maps, s, this.assets, true, false, prepared)
  }
  partner(s: Settings, staged = false, prepared?: LandscapeData) {
    return new Renderer(this.device, FLOAT, this.maps, s, this.assets, this.miniature, staged, prepared)
  }
  matches(s: Settings) {
    return (s.foliage ? this.area : this.bareArea) === fieldKey(s)
  }
  prefetch(s: Settings) {
    if (s.orbCount > 0) this.p.warmSpheres()
    streamedMaps(this.maps)?.request(s)
  }
  // Spread a large vertex upload across the hold. A manual advance can still
  // flush the remaining bytes before drawing any triangles from this buffer.
  stageUpload(frames = 1) {
    const queued = this.uploadQueue
    if (!queued) return
    const { vertices, cursor } = queued
    const left = vertices.length - cursor
    const count = Math.min(left, Math.max(256 * 1024, Math.ceil(left / frames)))
    this.device.queue.writeBuffer(this.stone, cursor * 4, vertices, cursor, count)
    queued.cursor += count
    if (count === left) this.uploadQueue = undefined
  }
  private birdLevel(s: Settings) {
    return Math.min(this.miniature ? 1 : 2, plumageLevels.indexOf(s.birdDetail))
  }
  warm(s: Settings, morph: boolean) {
    if (s.orbCount > 0) this.p.warmSpheres()
    this.assets.props.warm(s, this.birdLevel(s), this.p.warmProp)
    const q = detail.indexOf(s.quality)
    this.waves(q)
    if (this.architecture.start < this.architecture.end) void this.p.built
    if (morph) {
      if (drawingLooks.some((mode) => mode === s.look)) this.p.drawingOutput(FLOAT)
      else void this.p.extended
    }
    if (s.freeze > 0) void this.p.ice
    if (s.barrelCount > 0) void this.p.barrels
    if (s.outfallCount > 0) void this.p.outfalls
    if (s.shardCount > 0) {
      void this.p.shards
      if (s.shardGlow > 0) void this.p.shardGlow
    }
    if (s.fire) {
      void this.p.logs
      void this.p.flame
      void this.p.plume
    }
    if (s.weather !== 'Clear' || s.leafFall) void this.p.weather
    if (s.rayFocus) void this.p.rayLight
    if (s.shutter) void this.p.shutter
  }
  compositeTarget(w: number, h: number, budget: number, exact = false) {
    const [width, height] = exact ? [w, h] as const : incomingDimensions(w, h, budget)
    return this.device.createTexture({
      size: [width, height],
      format: FLOAT,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
  }
  private group(layout: GPUBindGroupLayout, resources: GPUBindingResource[]) {
    return this.device.createBindGroup({
      layout,
      entries: resources.map((resource, binding) => ({ resource, binding })),
    })
  }
  private view(texture: GPUTexture) {
    let view = this.views.get(texture)
    if (!view) {
      view = texture.createView()
      this.views.set(texture, view)
    }
    return view
  }
  // Resizing replaces the targets, streaming swaps the atlas view, and a
  // transition changes the destination. Within each set, waves ping-pong
  // between two buffers while all other resources keep their identities.
  private makeBindings(
    rt: ReturnType<typeof targets>,
    atlas: GPUTextureView,
    destination: GPUTexture,
    galaxy: GPUTextureView,
  ) {
    const { p } = this
    const opaque = this.view(rt.opaque),
      depth = this.view(rt.depth)
    const color = this.view(rt.color),
      glow = this.view(rt.glow),
      incoming = this.view(destination)
    const history = this.history,
      sunMap = this.sunMap
    const trails = history ? this.view(history) : glow
    const levels = Array.from({ length: rt.radiance.mipLevelCount }, (_, baseMipLevel) =>
      rt.radiance.createView({ baseMipLevel, mipLevelCount: 1 }),
    )
    const waves = new Map<
      GPUBuffer,
      {
        skyInputs: GPUBindGroup[]
        globals: GPUBindGroup[]
        water: GPUBindGroup
        rays: GPUBindGroup | undefined
      }
    >()
    return {
      rt,
      levels,
      atlas,
      galaxy,
      destination,
      history,
      sunMap,
      shutter: history ? this.group(p.finish, [color, depth, glow, trails, glow]) : undefined,
      scan: this.device.createBindGroup({
        layout: p.scanShadow.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: this.uniforms[0]! } },
          { binding: 2, resource: this.shared[1]! },
          { binding: 7, resource: atlas },
        ],
      }),
      lens: this.group(p.lens, [opaque]),
      curtain: this.group(p.lens, [color]),
      bright: this.group(p.bright, [color, depth]),
      finish: this.group(p.finish, [color, depth, glow, incoming, trails]),
      display: this.group(p.finish, [opaque, depth, glow, incoming, trails]),
      forGrid: (buffer: GPUBuffer) => {
        let groups = waves.get(buffer)
        if (!groups) {
          groups = {
            // A render attachment must never also be visible as an input.
            // The first draw binds a spare 2D view, then only mip i-1.
            skyInputs: levels.map((_, i) =>
              this.group(p.globals, [
                { buffer: this.uniforms[0]! },
                ...this.shared,
                { buffer },
                atlas,
                galaxy,
                levels[i - 1] ?? galaxy,
              ]),
            ),
            globals: this.uniforms.map((uniform) =>
              this.group(p.globals, [
                { buffer: uniform },
                ...this.shared,
                { buffer },
                atlas,
                galaxy,
                this.view(rt.radiance),
              ]),
            ),
            water: this.group(p.water, [
              { buffer },
              opaque,
              depth,
              this.view(rt.mirror),
              sunMap ? this.view(sunMap) : glow,
            ]),
            rays: sunMap
              ? this.device.createBindGroup({
                  layout: p.rays,
                  entries: [
                    { binding: 0, resource: { buffer } },
                    { binding: 5, resource: { buffer: this.bed } },
                  ],
                })
              : undefined,
          }
          waves.set(buffer, groups)
        }
        return groups
      },
    }
  }
  clear() {
    this.reset = true
  }
  private timer?: RenderTimer
  gpuSample: ((ms: number) => void) | undefined
  private probe?: PixelProbe
  inspect(point: ProbePoint, output: GPUTexture, camera: CameraRig, s: Settings, sim: Simulation) {
    if (!this.images || this.bindings?.rt !== this.images || !this.grid || this.probe?.busy) return
    this.probe ??= new PixelProbe(this.device)
    return this.probe.read(point, output, this.images.depth, this.images.color, this.grid, camera, s, sim)
  }
  destroy() {
    this.timer?.dispose()
    this.probe?.destroy()
    this.spheres?.destroy()
    this.history?.destroy()
    this.sunMap?.destroy()
    this.assets.release()
    this.field.destroy()
    this.grid?.destroy()
    this.darkroom?.grid.destroy()
    delete this.darkroom
    for (const item of [
      this.stone,
      this.bodies,
      this.bed,
      this.shadow,

      ...this.uniforms,
      ...Object.values(this.images ?? {}),
    ])
      item.destroy()
  }
  releaseTargets() {
    this.darkroom?.grid.destroy()
    delete this.darkroom
    this.photoMirror = undefined
    for (const texture of Object.values(this.images ?? {})) texture.destroy()
    delete this.images
    delete this.bindings
    this.width = this.height = 0
  }
  // The retiring partner drew at display size. Reuse those transient
  // attachments for the first full frame. History, waves and shadows stay
  // with their own scene. setup still checks size and quality on every draw.
  takeTargets(previous: Renderer) {
    if (!previous.images || previous.width * previous.height <= this.width * this.height) return
    for (const texture of Object.values(this.images ?? {})) texture.destroy()
    this.images = previous.images
    delete previous.images
    this.width = previous.width
    this.height = previous.height
    this.quality = previous.quality
  }
  private waves(q: number) {
    const n = [128, 256, 512][q]!
    if (n !== this.grid?.n) {
      this.grid?.destroy()
      this.grid = new WaveGrid(this.device, n, this.bed)
      this.indices = this.assets.grid(n)
    }
  }
  private setup(w: number, h: number, q: number, frozen = false) {
    // A print can use denser geometry but must keep the exact live wave buffers.
    if (!frozen || !this.grid) this.waves(q)
    if (w !== this.width || h !== this.height || q !== this.quality) {
      for (const tex of Object.values(this.images ?? {})) tex.destroy()
      this.images = targets(this.device, w, h, q)
      this.width = w
      this.height = h
      this.quality = q
    }
  }

  // Picking, automatic throws and acoustic reflections all need the same
  // height field before the first physics step of a new scene.
  syncTerrain(s: Settings, sim: Simulation, prepared?: LandscapeData) {
    const area = fieldKey(s)
    if (area !== (s.foliage ? this.area : this.bareArea)) {
      this.uploadQueue = undefined
      const { vertices, solidCount, withoutHemp, terrain, field, architecture } = prepared ?? landscapes.read(
        s,
        this.miniature,
        this.previewVertices,
      )
      if (this.miniature && !prepared) this.previewVertices = new Float32Array(vertices.buffer)
      // A planted mesh already contains the bare prefix. Going the other
      // way can require more vertices, but the water and collision bed stay.
      const bareArea = s.foliage ? fieldKey({ ...s, foliage: false }) : area
      const changedBed = bareArea !== this.bareArea
      this.area = area
      this.bareArea = bareArea
      this.architecture = architecture
      this.counts = [solidCount, withoutHemp, vertices.length / 8]
      this.terrain = terrain
      this.field.update(s, this.terrain, field)
      rootedPatches(s, this.terrain, this.roots)
      // Queue writes follow previously submitted draws. Old tail vertices
      // are never addressed, and a much smaller scene releases excess space.
      if (vertices.byteLength <= this.stone.size && this.stone.size <= 2 * vertices.byteLength) {
        this.device.queue.writeBuffer(this.stone, 0, vertices)
      } else {
        this.stone.destroy()
        this.stone = this.assets.upload(vertices, GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST)
      }
      this.shadowKey = ''
      if (changedBed) {
        this.device.queue.writeBuffer(this.bed, 0, this.terrain.heights)
        this.clear()
      }
    }
    sim.terrain = this.terrain
  }

  render(
    output: GPUTexture,
    camera: CameraRig,
    sim: Simulation,
    s: Settings,
    steps: number,
    mix?: { image: GPUTexture; progress: number; shape: import('../sim/slides').TransitionShape },
    displayFormat = output.format,
    effect?: import('../sim/slides').SlideFrame,
    display?: DisplayPass,
  ) {
    const q = detail.indexOf(s.quality)
    const { device, p } = this
    const w = output.width,
      h = output.height
    this.syncTerrain(s, sim)
    this.stageUpload()
    const film = camera.film
    this.setup(w, h, q, !!film)
    const rt = this.images!
    const motion = film?.offset.motion
    const live = this.grid!
    if (motion && !this.darkroom) {
      this.darkroom = { grid: new WaveGrid(this.device, live.n, this.bed), clock: this.optics.fork() }
    }
    const darkroom = motion ? this.darkroom : undefined
    const grid = darkroom?.grid ?? live
    if (!film && this.history && (!s.shutter || this.history.width !== w || this.history.height !== h)) {
      this.history.destroy()
      this.history = undefined
    }
    if (!film && s.shutter && !this.history) {
      this.history = device.createTexture({
        label: 'Exposure history',
        size: [w, h],
        format: FLOAT,
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
      })
    }
    const side = grid.n * 2
    if (this.sunMap && (!s.rayFocus || this.sunMap.width !== side)) {
      this.sunMap.destroy()
      this.sunMap = undefined
    }
    if (s.rayFocus && !this.sunMap) {
      this.sunMap = device.createTexture({
        label: 'Refracted sunlight',
        size: [side, side],
        format: FLOAT,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      })
    }
    const cmd = device.createCommandEncoder()
    if (darkroom && motion?.first) {
      darkroom.clock = this.optics.fork()
      if (this.reset) {
        grid.clear(cmd)
        darkroom.clock.reset()
      } else grid.rewind(cmd, live)
    }
    const clock = darkroom?.clock ?? this.optics
    if (this.reset && !motion) clock.reset()
    const exposureStep = motion ? sim.fractionalTime : 0
    const optics = clock.tick(sim.time + exposureStep, s)
    if (!q) optics[3] = 0
    optics[18] = side
    optics[19] = +(s.shutter > 0)
    if (this.reset && !motion) {
      grid.clear(cmd)
      this.reset = false
    }
    grid.advance(cmd, sim, s, steps)
    const rad = Math.PI / 180,
      lightning = flash(s, sim.time),
      heat = boiling(s)
    if (heat.frequency) vents(sim.ventData, s, sim.time, this.terrain)
    const stream = streamedMaps(this.maps)
    stream?.request(s)
    const atlas = stream?.view ?? this.view(this.maps)
    const galaxy = stream?.galaxyView ?? this.view(this.noise)
    const destination = mix?.image ?? rt.glow
    if (
      this.bindings?.rt !== rt ||
      this.bindings.atlas !== atlas ||
      this.bindings.galaxy !== galaxy ||
      this.bindings.destination !== destination ||
      this.bindings.history !== this.history ||
      this.bindings.sunMap !== this.sunMap
    )
      this.bindings = this.makeBindings(rt, atlas, destination, galaxy)
    const bindings = this.bindings
    const { skyInputs, globals, water: waterGroup, rays } = bindings.forGrid(grid.current)
    const { sun, lamp, light, sunScreen } = this
    sun.setFromSphericalCoords(1, ((90 - s.elevation) * Math.PI) / 180, ((180 - s.sun) * Math.PI) / 180)
    lamp.position.copy(sun).multiplyScalar(46)
    lamp.lookAt(0, 0, 0)
    lamp.updateMatrixWorld()
    light.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse)
    sunScreen.copy(sun).multiplyScalar(100).add(camera.camera.position).applyMatrix4(camera.vp)
    const { width: fullWidth, height: fullHeight, stride } = film?.plan ?? { width: w, height: h, stride: 1 }
    const scaleX = fullWidth / (w * stride), scaleY = fullHeight / (h * stride)
    const dx = -(film?.offset.x ?? 0) / (w * stride), dy = -(film?.offset.y ?? 0) / (h * stride)
    const meshSize = sheetGrid(s, this.miniature)
    const mirrorGrid = Math.min(meshSize, this.miniature ? 32 : [44, 88, 152][q]!)
    const subdivisions = [meshSize, Math.ceil(mirrorGrid * 0.52)]
    const birdLevel = this.birdLevel(s)
    const discharge = riverFlow(s)
    const shape = designerUniforms(s)
    const single = primaryOnly(s, shape)
    const leafEdges = !this.miniature && q > 0 && s.foliage && s.foliageFilter > 0 &&
      (s.look === 'Photorealistic' || s.look === 'Ultra photorealistic')

    // Magma, mud and blood retain an intrinsic reflection in poolFS.
    const reflect =
      shareOf(s, 'Blood') > 0 ||
      (s.model === 'Physical' && (s.reflection > 0 || shareOf(s, 'Magma') > 0 || shareOf(s, 'Mud') > 0))
    // Reflections are a secondary screen texture. Re-rasterizing it at
    // different subpixel phases repeats the pass grid inside highlights.
    // Freeze it at the unshifted lens, separately for each side of a mix.
    const batch = stride>1 ? film?.offset.batch : undefined
    const previous = this.photoMirror
    const mirrorPass = reflect && !(batch && previous?.batch===batch &&
      previous.target===rt.mirror && previous.time===sim.time)
    const checker = sim.syncChecker(s)
    const cityService = skyService(s, sim.time)
    if (s.orbCount >= 0.5) this.spheres ??= new SpherePass(device, p.sphereInputs)
    const spheres = s.orbCount >= 0.5 ? this.spheres : undefined
    const sphereCasts = spheres?.prepare(s, sim.time, this.miniature, this.view(rt.opaque), sim.spheres.responses, sim.riverTravel) ?? noSphereCasts
    const dt = sim.fractionalTime
    {
      const values = [
        ...camera.vp.elements,
        ...camera.inverse.elements,
        ...light.elements,
        ...camera.camera.position.toArray(),
        sim.time + exposureStep,
        ...sun.toArray(),
        lensExposure(s),
        discharge,
        Math.log10(1 + s.viscosity),
        s.tension,
        s.ior,
        s.ripple / 100,
        s.travel,
        s.normal / 100,
        s.reflection / 100,
        ...liquids[s.liquid].tint,
        s.absorption,
        beds.indexOf(s.bed),
        skies.indexOf(s.sky),
        spaces.indexOf(s.space),
        Object.keys(liquids).indexOf(s.liquid),
        s.vibrance / 100,
        s.bloom / 100,
        s.shafts / 100,
        s.mist / 100,
        s.gravity,
        s.wind,
        fallTime(s),
        s.warp,
        grid.n,
        meshSize,
        0,
        +s.shadows,
        s.wetness / 100,
        s.foam / 100,
        s.spray / 100,
        +s.trace,
        +s.aa,
        +s.ao,
        models.indexOf(s.model),
        q,
        fullWidth,
        fullHeight,
        sunScreen.z > 1 ? 9 : (sunScreen.x * 0.5 + 0.5 - dx) / scaleX,
        (0.5 - sunScreen.y * 0.5 - dy) / scaleY,
        textureIds.indexOf(s.look),
        s.grain / 100,
        s.textureScale,
        regions.indexOf(s.region),
        s.fluidity,
        s.lip,
        jetReach(s, discharge),
        s.breakup,
        s.attack,
        s.hold,
        s.decay,
        s.pulse / 100,
        s.beads,
        s.stretch,
        s.variance / 100,
        s.sunlight,
        s.freeze / 100,
        s.icicles,
        s.frost / 100,
        s.translucency / 100,
        weatherTypes.indexOf(s.weather),
        s.rain / 100,
        s.slant,
        s.fallSpeed,
        s.flakes,
        s.fluff / 100,
        s.lightning / 100,
        s.leafFall / 100,
        s.shrubs / 100,
        s.grass / 100,
        s.hemp / 100,
        s.sway,
        s.hempHeight,
        s.hempLeaf,
        s.autumn / 100,
        +s.foliage,
        s.waveK,
        s.phase,
        s.harmonic,
        s.chaos,
        s.fire ? sim.quench.burn * s.firePower : 0,
        s.flame,
        s.warmth,
        s.flicker / 100,
        s.embers / 100,
        s.smoke / 100,
        s.steam / 100,
        s.fire ? sim.quench.burn : 0,
        sim.hearth.tip.x + dt * sim.hearth.velocity.x,
        sim.hearth.tip.y + dt * sim.hearth.velocity.y,
        sim.hearth.tip.z + dt * sim.hearth.velocity.z,
        sim.hearth.heat,
        ...sim.hearth.steamAt.toArray(),
        sim.hearth.steam,
        focusDistance(s, sim.time),
        s.aperture / 100,
        +s.bars,
        +s.inverted,
        ...PIT.toArray(),
        +(s.fire || sim.hearth.state !== 'Ready'),
        +(sim.hearth.state === 'Floating'),
        s.roll,
        +(displayFormat === FLOAT),
        s.highlights,
        s.breeze,
        (s.bearing * Math.PI) / 180,
        s.gust,
        s.gustPeriod,
        s.flutter,
        s.windScale,
        s.fernFlex,
        s.grassFlex,
        s.hempFlex,
        s.leafSpeed,
        s.twirl,
        s.swirl,
        s.pi / Math.PI,
        s.folds,
        s.rate,
        s.amplitude,
        distortions.indexOf(s.pattern),
        s.frequency,
        s.mistDrift,
        s.eddies,
        filters.indexOf(s.filter),
        s.filterMix,
        s.pixel,
        s.bokeh,
        s.basin,
        (s.basin - 24) / 2,
        s.depth,
        s.foreground,
        s.shoreFoam,
        s.clearWater,
        s.swell,
        s.glass,
        s.current,
        s.caustics,
        s.magmaHeat,
        s.crust,
        ...camera.target.toArray(),
        s.sugar,
        s.birds,
        s.flight,
        s.altitude,
        s.wingbeat,
        s.spacing,
        s.flockWidth,
        s.macawSize,
        s.plumage,
        s.birdGlow,
        s.wake,
        s.crown,
        s.skipMist,
        s.detailGain,
        s.detailScale,
        s.detailDrift,
        s.detailLayers,
        ...sim.rings,
        s.planet * rad,
        (s.longitude + sim.time * s.orbitSpeed) * rad,
        s.latitude * rad,
        planetTypes.indexOf(s.planetType),
        s.moon * rad,
        (s.moonX + sim.time * s.moonSpeed) * rad,
        s.moonY * rad,
        planetTypes.indexOf(s.moonType),
        s.rotation * rad * sim.time,
        s.rings,
        s.ringTilt * rad,
        s.planetPhase * rad,
        s.moonPhase * rad,
        s.stars,
        s.craters,
        s.mineral,
        s.clay,
        s.vapor,
        s.ventCount,
        s.haze,
        boltTypes.indexOf(s.boltType),
        s.branches,
        s.boltWidth,
        s.boltReach,
        lightning.x,
        s.chainLinks,
        s.boltColor,
        lightning.id,
        lightning.power,
        lightning.age,
        s.flashDuration,
        s.sheetGlow,
        stocks.indexOf(s.stock),
        s.iso,
        s.grainSize,
        s.grainColor,
        s.filmRate,
        s.contrast,
        s.halation,
        s.filmMix,
        s.glitch,
        s.tear,
        s.split,
        s.blockLoss,
        s.scramble,
        s.glitchSeed,
        s.dither,
        mix?.progress ?? 0,
        s.rasterLines,
        s.vertexSnap,
        s.gilding,
        s.veil,
        s.leafSize,
        s.leafCurl,
        s.leafSpread,
        s.leafGold,
        s.leafDepth,
        s.leafLift,
        s.leafClusters,
        0,
        heat.heat,
        heat.rise,
        heat.radius,
        heat.frequency,
        ...sim.ventData,
        s.palms,
        s.palmHeight,
        s.palmLean,
        s.strata,
        s.fungi,
        s.fungusSize,
        s.alienHue * rad,
        s.bioGlow,
        s.riverWidth,
        s.riverDepth,
        riverVelocity(s),
        s.meander,
        s.riverEnabled ? s.riverLength : 0,
        s.rapids,
        s.tendrils,
        s.spores,
        demos.indexOf(s.demo),
        s.demoMix,
        s.demoRate,
        s.demoScale,
        s.demoFolds,
        s.earthClouds,
        s.earthLongitude * rad,
        s.earthTilt * rad,
        s.fStop,
        s.blades,
        s.irisAngle * rad,
        birdLevel,
        s.roundIris,
        s.stretchLens,
        s.tiltFocus,
        focalLength(s),
        s.iceRidge,
        s.iceVeins,
        s.iceDrip,
        s.sensor,
        s.flameRadius,
        s.flameSpeed,
        s.fireCurl,
        s.fireDensity,
        s.sparkSpeed,
        s.sparkDrag,
        s.smokeLift,
        s.coalGlow,
        horizons.indexOf(s.backdrop),
        rad * (s.skyYaw + s.skyDrift * sim.time),
        s.skyRise,
        s.skyPower,
        s.turbulence,
        s.plunge,
        s.chop,
        s.foamLife,
        s.filmNm,
        s.oilShine,
        s.necking,
        s.resinBubbles,
        s.dropMin * 0.001,
        s.dropMax * 0.001,
        s.dropBias,
        s.windows,
        s.ink,
        s.hatching,
        s.inkLevels,
        s.blockSize,
        s.ambient,
        s.shadowFloor,
        s.sunRadius,
        s.starlight * s.stars,
        orbitalIrradiance(s.moon, s.moonPhase, s.moonLight, s.worldSunHeight),
        orbitalIrradiance(s.planet, s.planetPhase, s.planetLight, s.worldSunHeight),
        0,
        0,
        ...lampUniforms(s),
        s.batSpeed,
        s.batSize,
        s.sigil,
        +s.altar,
        ...riverSurface(s),
        sim.riverTravel + sim.fractionalTime * riverVelocity(s),
        ...this.roots,
        stream?.mask ?? 0xffffff,
        (mix?.shape.feather ?? 0) / 100,
        (mix?.shape.warp ?? 0) / 100,
        (mix?.shape.swirl ?? 0) / 100,
        s.relief,
        s.microDetail,
        s.penumbra,
        0,
        s.courseHeight,
        s.ruinWear,
        s.monumentGold,
        s.terracePaint,
        s.skyContrast,
        s.skySaturation,
        s.skyBlur,
        0,
        s.julia,
        s.juliaX,
        s.juliaY,
        s.juliaZoom,
        s.skipGlow,
        s.skipHue / 360,
        s.skipCycle,
        s.skipBands,
        s.riverGrade,
        s.riverRiffles,
        s.riverShear,
        s.riverSilt,
        s.palmGirth,
        s.palmTaper,
        s.palmCurve,
        s.palmBark,
        s.palmFronds,
        s.palmReach,
        s.palmWidth,
        s.palmDroop,
        s.palmSplits,
        s.palmRibs,
        s.palmSway,
        s.palmTempo,
        s.palmTint * rad,
        s.palmDry,
        s.palmLight,
        s.palmTwist * rad,
        effect?.mode === 'Bitshift'
          ? 1
          : effect?.mode === 'Ring mod'
            ? 2
            : effect?.mode === 'Cut'
              ? 3
              : effect?.mode === 'Fade'
                ? 4
                : 0,
        effect?.visibility ?? 1,
        effect?.progress ?? 0,
        effect?.mode === 'Fade' ? effect.shape.fadeBlur * (1 - effect.visibility) : 0,
        ...shape,
        ...textureUniforms(s),
        ...optics,
        ...colorUniforms(s),
        ...lifeUniforms(s),
        ...rippleUniforms(s),
        ...sim.quench.uniforms(s),
        ...skyUniforms(s),
        ...oilUniforms(s),
        ...moteUniforms(s, sim),
        ...saverUniforms(s),
        ...nightUniforms(s),
        s.iceGrain,
        s.iceFissure,
        s.iceScatter,
        s.iceGlaze,
        ...transitionUniforms(mix?.shape ?? effect?.shape, effect?.mode),
        ...sceneryUniforms(s),
        ...sim.riverWakes.data,
        ...whirlUniforms(s),
        ...sandUniforms(s),
        ...mixtureUniforms(s),
        ...sim.transit.uniforms(s, sim.time, discharge, fallTime(s), exposureStep),
        ...sprayUniforms(s, shape),
        ...veilUniforms(s),
        ...growthUniforms(s, sim.time),
        ...illuminationUniforms(s),
        ...fireUniforms(s),
        ...meridianUniforms(s),
        ...stationUniforms(s),
        ...foundryUniforms(s, sim.drumFires.heat),
        ...sim.drumFires.uniforms(),
        ...effluentUniforms(s),
        ...liminalUniforms(s),
        ...machinesUniforms(s),
        ...sunsUniforms(s),
        ...printmakingUniforms(s),
        ...maskUniforms(s),
        ...drawingUniforms(s),
        ...syrupUniforms(s),
        ...sheetUniforms(s, this.miniature),
        ...evergreenUniforms(s),
        ...airjetUniforms(s, sim.time),
        ...orbitUniforms(s),
        ...checkerUniforms(s, checker, dt, checker ? sim.poolLevel(s, checker.p.x, checker.p.z) : 0),
        ...industrialUniforms(s),
        ...webWorldUniforms(s),
        ...sim.airMotion.uniforms(s, sim.time, sim.quench.burn, sim.hearth.heat),
        ...idleUniforms(s),
        ...planetariumUniforms(s),
        ...nappeUniforms(s),
        ...cityService,
        ...waterLightUniforms(s),
        macroAmount(s),
        s.macroStack / 2000,
        s.macroVignette,
        0,
        ...sphereCasts,
        s.syrupBubble * .001,
        s.syrupScatter,
        s.syrupPearls,
        s.syrupLens,
        scaleX,
        scaleY,
        dx,
        dy,
        1 / stride,
        film?.plan.samples ?? 1,
        +leafEdges,
        batch ? 1 : 0,
        s.sprayFilter,
        s.foliageFilter,
        s.glintFilter,
        s.contactFilter,
      ]
      const u = this.frameData
      u.set(values)
      device.queue.writeBuffer(this.uniforms[0]!, 0, u, 0, values.length)
      if (mirrorPass) {
        // writeBuffer snapshots its input before we prepare the second camera.
        if (batch && film) {
          u.set(film.reference.vp.elements,0)
          u.set(film.reference.inverse.elements,16)
          // This reference view has one sample per texel and no film shift.
          u.set([1,1,0,0,1,1,+leafEdges,0],values.length-12)
        }
        const detailOffset = 3 * 16 + 8 * 4
        u[detailOffset + 1] = subdivisions[1]!
        u[detailOffset + 2] = 1
        device.queue.writeBuffer(this.uniforms[1]!, 0, u, 0, values.length)
      }
    }
    // The checker uses its own high-resolution mesh in both scene passes.
    // Exclude that one body from both ends of the packed instance range.
    const bodyCount = sim.bodies.length - (checker ? 1 : 0)
    let solidCount = 0,
      dropEnd = bodyCount
    // Pack solids first and glass last without allocating an array per drop.
    const data = this.bodyData
    let burningDrums = false
    for (const b of sim.bodies) {
      if (b.kind === 'Checkerball') continue
      const i = (b.kind === 'drop' ? --dropEnd : solidCount++) * 12
      data[i] = b.p.x + dt * b.v.x
      data[i + 1] = b.p.y + dt * b.v.y
      data[i + 2] = b.p.z + dt * b.v.z
      data[i + 3] = b.radius
      data[i + 4] = b.v.x
      data[i + 5] = b.v.y
      data[i + 6] = b.v.z
      data[i + 7] = b.age
      data[i + 8] = b.kind === 'drop' ? 0 : b.kind === 'stone' ? 1 : 2 + balls.indexOf(b.kind)
      data[i + 9] = b.angle
      if (b.kind === 'Oil drum') {
        data[i + 10] = b.heat ?? 0
        if (b.heat) burningDrums = true
      }
      if (b.kind === 'stone') {
        const rock = b.stone ?? s
        data[i + 10] = stoneProfiles[rock.skipShape].mesh
        data[i + 11] = stoneTints[rock.skipColor]
      }
    }
    if (bodyCount) device.queue.writeBuffer(this.bodies, 0, this.bodyData, 0, bodyCount * 12)
    const count = this.counts[s.foliage ? (s.hemp > 0 ? 2 : 1) : 0]!
    const z = (image: GPUTexture): GPURenderPassDepthStencilAttachment => ({
      view: this.view(image),
      depthClearValue: 1,
      depthLoadOp: 'clear',
      depthStoreOp: image === rt.mirrorZ ? 'discard' : 'store',
    })
    const shadowKey =
      s.shadows &&
      [
        stream?.detailed,
        s.cityBasin ? cityService.join() : '',
        s.foliageFilter,
        s.plantAge,
        s.growSeconds,
        s.growFront,
        s.growWave,
        s.growCycle,
        s.growSeconds ? Math.floor(sim.time * 20) : 0,
        s.vineDensity,
        s.vineDrop,
        s.vineWall,
        s.vineRock,
        s.vineReach,
        s.vineSize,
        s.vineWind,
        s.vineFruit,
        s.ruinWear,
        s.riverGrade,
        s.riverRiffles,
        s.riverEnabled,
        s.riverLength,
        s.riverWidth,
        s.riverDepth,
        s.meander,
        s.lip,
        s.waterfallShape,
        s.fallStrength,
        s.sun,
        s.elevation,
        s.space,
        s.foliage,
        s.warp,
        s.orrery ? s.meridianDial : 0,
        s.tideWheel || s.orrery ? s.tideDrive : 0,
        s.space === 'Gorge' && s.pattern === 'None'
          ? Math.floor(sim.time * (this.miniature ? 2 : s.quality === 'Low' ? 8 : 20)) *
            (s.skiff || ((s.tideWheel || s.orrery) && s.tideDrive)
              ? 1
              : Math.min(1, s.sway) * Number(s.foliage))
          : sim.time,
        s.shrubs,
        s.grass,
        s.hemp,
        s.hempHeight,
        s.hempLeaf,
        s.pattern,
        s.foreground,
        s.breeze,
        s.bearing,
        s.wind,
        s.sway,
        s.gust,
        s.gustPeriod,
        s.flutter,
        s.windScale,
        s.grassFlex,
        s.hempFlex,
        s.fernFlex,
        s.pi,
        s.amplitude,
        s.rate,
        s.frequency,
        s.folds,
      ].join('/')
    if (shadowKey && this.shadowKey !== shadowKey) {
      const pass = cmd.beginRenderPass({ colorAttachments: [], depthStencilAttachment: z(this.shadow) })
      pass.setPipeline(p.shadow)
      pass.setBindGroup(0, this.sunGroup)
      pass.setVertexBuffer(0, this.stone)
      pass.draw(count)
      pass.setBindGroup(0, bindings.scan)
      this.field.draw(pass, p.scanShadow, s.foliage)
      pass.end()
      this.shadowKey = shadowKey
    }
    const color = (image: GPUTexture, loadOp: GPULoadOp = 'clear'): GPURenderPassColorAttachment => ({
      view: this.view(image),
      loadOp,
      storeOp: 'store',
      clearValue: [0, 0, 0, 1],
    })
    const crown =
      s.crown > 0 && sim.rings.some((v, j) => j % 4 === 3 && v > 0 && sim.time - sim.rings[j - 1]! < 1)
    const sampleTime = this.gpuSample
    let timer: RenderTimer | undefined
    if (sampleTime && device.features.has('timestamp-query') && !this.timer?.busy) {
      this.timer ??= new RenderTimer(device)
      timer = this.timer
    }
    for (const [level, view] of bindings.levels.entries()) {
      const pass = cmd.beginRenderPass({
        label: level ? 'Filter sky' : 'Capture sky',
        ...(timer && level === 0 ? timer.start() : {}),
        colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }],
      })
      pass.setBindGroup(0, skyInputs[level]!)
      pass.setPipeline(level === 0 ? p.captureSky : p.filterSky)
      pass.draw(3)
      pass.end()
    }
    const clouds = moteBatches(s, sim)
    const flowing = sim.transit.flowing(s, discharge)
    const sprayCount = s.freeze < 100 && s.spray > 0 && flowing ? [2600, 8500, 24000][q]! : 0
    const hearth = s.fire || sim.hearth.state !== 'Ready'
    const flames = hearth || (burningDrums && s.barrelFlame > 0) || sim.drumFires.steaming
    // Only the opaque logs belong in depth before refraction. Rendering
    // translucent fire against the banks before the pool lets a patch of
    // distant water replace it wherever a gap opens between the logs.
    const drawHeat = (pass: GPURenderPassEncoder) => {
      if (hearth) {
        if ((s.fire && sim.quench.burn > 0) || sim.hearth.heat > 0.04) {
          pass.setPipeline(p.flame)
          if (s.fire && sim.quench.burn > 0) pass.draw(6, 1)
          if (sim.hearth.heat > 0.04) pass.draw(6, 1, 0, 1)
        }
        pass.setPipeline(p.plume)
        pass.draw(6, 384)
      }
      if (burningDrums && s.barrelFlame > 0) {
        pass.setPipeline(p.litDrums)
        pass.draw(6, solidCount)
      }
      if (sim.drumFires.steaming) {
        pass.setPipeline(p.plume)
        pass.draw(6, 8 * 32, 0, 384)
      }
    }
    for (let i = mirrorPass ? 1 : 0; i >= 0; i--) {
      let pass = cmd.beginRenderPass({
        colorAttachments: [color(i ? rt.mirror : rt.opaque)],
        depthStencilAttachment: z(i ? rt.mirrorZ : rt.depth),
      })
      pass.setBindGroup(0, globals[i]!)
      pass.setPipeline(p.rocks)
      pass.setVertexBuffer(0, this.stone)
      const { start, end } = this.architecture
      if (start === end) pass.draw(count)
      else {
        if (start) pass.draw(start)
        if (count > end) pass.draw(count - end, 1, end)
        pass.setPipeline(p.built)
        pass.draw(end - start, 1, start)
      }
      this.field.draw(pass, p.scanned, s.foliage)
      // Opaque depth rejects hidden sky fragments before atmospheric shading.
      // Transparent props still need the sky in their background.
      pass.setPipeline(p.sky)
      pass.draw(3)
      this.assets.props.draw(pass, s, birdLevel, !!i)
      if (s.shardCount > 0) {
        pass.setPipeline(p.shards)
        pass.draw(72, Math.round(s.shardCount))
      }
      if (s.outfallCount > 0) {
        pass.setPipeline(p.outfalls)
        pass.draw(12 * 24 * 6, Math.round(s.outfallCount))
      }
      if (flowing || s.freeze > 0 || s.riverEnabled) {
        const m = subdivisions[i]!
        if (!i && traceCurtain(s, this.miniature)) {
          // The final target is free until we shade the pool. Reuse it as
          // the image behind the sheet. No extra full-resolution allocation.
          pass.end()
          cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: rt.color }, [w, h])
          pass = cmd.beginRenderPass({
            label: 'Refracting waterfall',
            colorAttachments: [color(rt.opaque, 'load')],
            depthStencilAttachment: { ...z(rt.depth), depthLoadOp: 'load' },
          })
          pass.setBindGroup(0, globals[0]!)
        }
        pass.setPipeline(p.curtain)
        pass.setBindGroup(1, bindings.curtain)
        pass.setIndexBuffer(this.assets.grid(m), 'uint32')
        // Write the river and the main jets to the depth buffer once.
        // Fine translucent strands test this surface, but must never
        // carve dark vertical slits through the foam or hide mist.
        const countPerLayer = single ? 1 : 5
        const layered =
          shareOf(s, 'Water') > 0 && (s.look === 'Photorealistic' || s.look === 'Ultra photorealistic')
        // Reuse the central ribbon of the second layer for the back of
        // the water volume. Draw it with depth writes so either bank can
        // see a continuous silhouette without another draw or grid.
        const closed = layered && s.jetBulk > 0
        // The shader clips the two foam skins of pure metal and syrup.
        // Do not submit their indices, especially on macro-size meshes.
        const layers = syrupShare(s) >= 1 || shareOf(s, 'Liquid metal') >= 1 ? 1 : 3
        const opaque = layered ? countPerLayer + Number(closed) : countPerLayer * layers
        pass.drawIndexed(m * m * 6, opaque)
        if (layered) {
          pass.setPipeline(p.glisten)
          pass.drawIndexed(m * m * 6, countPerLayer * 3 - opaque, 0, 0, opaque)
        }
        if (s.freeze > 0) {
          pass.setPipeline(p.ice)
          pass.draw(12 * 18 * 6, single ? 108 : 184)
        }
        if (i && sprayCount) {
          pass.setPipeline(p.spray)
          pass.draw(6, Math.floor(0.4 * sprayCount))
        }
      }
      // Composite fractional coverage over the actual cascade and sky.
      // The opaque leaf interiors already own their depth and probe IDs.
      if (!i && leafEdges) this.field.draw(pass, p.leafEdges, true, true)
      if (s.shardCount > 0 && s.shardGlow > 0) {
        pass.setPipeline(p.shardGlow)
        pass.draw(6, Math.round(s.shardCount))
      }
      if (lightning.power > 0.001 && s.boltType !== 'Sheet') {
        pass.setPipeline(p.bolt)
        pass.draw(192 * 6, s.branches * 3 + 1)
      }
      if (hearth) {
        pass.setPipeline(p.logs)
        if (s.fire) pass.draw(16 * 12, 7, 0, 1)
        if (sim.hearth.state !== 'Ready') pass.draw(16 * 12, 1)
      }
      if (solidCount) {
        pass.setPipeline(p.bodies)
        pass.draw(6 * 32 * 18, solidCount)
      }
      if (i && spheres) spheres.draw(pass, p.sphere)
      if (i && flames) drawHeat(pass)
      if (i && clouds.length) {
        pass.setPipeline(p.motes)
        for (const { count, first } of clouds) pass.draw(6, count, 0, first)
      }
      if (s.barrelCount > 0) {
        pass.setPipeline(p.barrels)
        pass.draw(6, Math.round(s.barrelCount))
      }
      if (crown) {
        pass.setPipeline(p.crown)
        pass.draw(96 * 6, 8)
      }
      pass.end()
    }
    cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: rt.color }, [w, h])
    if (this.sunMap && rays) {
      const beam = cmd.beginRenderPass({
        label: 'Sun ray footprints',
        colorAttachments: [color(this.sunMap)],
      })
      beam.setPipeline(p.rayLight)
      beam.setBindGroup(0, globals[0]!)
      beam.setBindGroup(1, rays)
      beam.setIndexBuffer(this.indices!, 'uint32')
      beam.drawIndexed(grid.n * grid.n * 6, optics[3] ? 3 : 1)
      beam.end()
    }
    const water = cmd.beginRenderPass({ colorAttachments: [color(rt.color, 'load')] })
    water.setPipeline(p.pool)
    water.setBindGroup(0, globals[0]!)
    water.setBindGroup(1, waterGroup)
    water.setIndexBuffer(this.indices!, 'uint32')
    water.drawIndexed(grid.n * grid.n * 6)
    water.end()
    // At full quality, the rear interface also sees the pool. The
    // cheaper path samples the opaque world with the waterfall intact.
    if (spheres && q && !this.miniature) {
      cmd.copyTextureToTexture({ texture: rt.color }, { texture: rt.opaque }, [w, h])
    }
    // All overlays share color and depth. Preserve draw order without
    // storing and reloading both attachments between effects.
    const drops = bodyCount - solidCount
    const leaves = s.foliage && s.leafFall > 0
    const particles =
      s.weather === 'Clear' ? 0 : s.weather === 'Drizzle' ? 2400 : s.weather === 'Blizzard' ? 28000 : 12500
    const rain = Math.floor((particles * s.rain) / 100)
    if (spheres || flames || heat.heat || drops || leaves || rain || sprayCount || clouds.length) {
      const pass = cmd.beginRenderPass({
        colorAttachments: [color(rt.color, 'load')],
        depthStencilAttachment: { ...z(rt.depth), depthLoadOp: 'load' },
      })
      pass.setBindGroup(0, globals[0]!)
      if (spheres) spheres.draw(pass, p.sphere)
      if (flames) drawHeat(pass)
      // Composite airborne particles over the pool. In the refraction
      // source their transparent pixels were overwritten at the waterline.
      if (sprayCount) {
        pass.setPipeline(p.spray)
        pass.draw(6, sprayCount)
        if (s.bubbleRadius > 0) pass.draw(6, sprayCount, 0, 32768)
      }
      if (clouds.length) {
        pass.setPipeline(p.motes)
        for (const { count, first } of clouds) pass.draw(6, count, 0, first)
      }
      if (heat.heat) {
        pass.setPipeline(p.bubble)
        pass.draw(24 * 10 * 6, s.ventCount)
        pass.setPipeline(p.vapor)
        pass.draw(6, s.ventCount * 10)
      }
      if (drops) {
        pass.setPipeline(p.glass)
        pass.setBindGroup(1, bindings.lens)
        pass.draw(6, drops, 0, solidCount)
      }
      if (leaves || rain) {
        pass.setPipeline(p.weather)
        if (leaves) pass.draw(6, 860)
        if (rain) pass.draw(6, rain, 0, 860)
      }
      pass.end()
    }
    // Glass has finished reading the opaque target. Reuse it as the
    // graded input to the optional pixel format pass, even at 16K.
    const filtered = s.filter !== 'None' && s.filterMix > 0
    const postPass = (target: GPUTexture, pipeline: GPURenderPipeline, inputs: GPUBindGroup) => {
      const pass = cmd.beginRenderPass({
        ...(timer && !display && target === output ? timer.end() : {}),
        colorAttachments: [color(target)],
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, globals[0]!)
      pass.setBindGroup(1, inputs)
      pass.draw(3)
      pass.end()
    }
    if (!film && this.history && bindings.shutter) {
      postPass(rt.opaque, p.shutter, bindings.shutter)
      cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: this.history }, [w, h])
    }
    if (s.bloom || s.shafts || s.halation || s.lampMist) postPass(rt.glow, p.bloom, bindings.bright)
    const target = filtered ? rt.opaque : output
    const finalPass = drawingLooks.some((mode) => mode === s.look)
      ? p.drawingOutput(target.format)
      : target.format === FLOAT
        ? p.extended
        : p.output
    postPass(target, finalPass, bindings.finish)
    if (filtered) postPass(output, output.format === FLOAT ? p.displayHDR : p.display, bindings.display)
    display?.encode(cmd, timer)
    timer?.encode(cmd)
    device.queue.submit([cmd.finish()])
    if (!batch || !reflect) this.photoMirror=undefined
    else if (mirrorPass) this.photoMirror={batch,target:rt.mirror,time:sim.time}
    if (timer && sampleTime) void timer.measure(sampleTime)
  }
}
