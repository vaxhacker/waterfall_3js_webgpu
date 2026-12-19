import { incomingDimensions } from '../sim/performance'
import { transitionUniforms } from '../sim/transition'
import { RenderTimer } from './timer'
import { saverUniforms } from '../sim/saver'
import breakfast from './breakfast.wgsl'
import { moteUniforms, moteBatches } from '../sim/motes'
import motes from './motes.wgsl'
import { oilUniforms } from '../sim/oil'
import { skyUniforms } from '../sim/sky'
import { lifeUniforms } from '../sim/life'
import { rippleUniforms } from '../sim/ripples'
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
import { Field, fieldKey, instanceLayout } from './field'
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
import type { Terrain } from '../sim/terrain'
import { WaveGrid } from './solver'
import common from './common.wgsl'
import channel from './channel.wgsl'
import scene from './scene.wgsl'
import falls from './falls.wgsl'
import botany from './botany.wgsl'
import weather from './weather.wgsl'
import elements from './elements.wgsl'
import pool from './pool.wgsl'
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
    { binding: 7, visibility: F, texture: { sampleType: 'float', viewDimension: '2d-array' } },
    { binding: 6, visibility: F, buffer: { type: 'read-only-storage' } },
  ])
  const water = layoutFor(device, [storage(0), texture(1), texture(2, true), texture(3), texture(4)])
  const rays = layoutFor(device, [storage(0), storage(5)])
  const lens = layoutFor(device, [texture(0)])
  const bright = layoutFor(device, [texture(0), texture(1, true)])
  const finish = layoutFor(device, [texture(0), texture(1, true), texture(2), texture(3), texture(4)])
  const shader = (label: string, body: string) => device.createShaderModule({ code: common + body, label })
  const env = shader('Landscape', channel + scene),
    drops = shader('Cascade', channel + falls + elements + weather + botany + marine + motes)
  let kitchen: GPUShaderModule | undefined
  const surface = shader('Refraction', pool),
    grade = shader('Optics', post)
  function pipeline(
    module: GPUShaderModule,
    vs: string,
    fs: string,
    opts: {
      geometry?: boolean
      scanned?: boolean
      depth?: 'write' | 'read'
      transparent?: boolean
      extra?: GPUBindGroupLayout
      output?: GPUTextureFormat
    } = {},
  ) {
    return device.createRenderPipeline({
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
        targets: [
          {
            format: opts.output ?? FLOAT,
            ...(opts.transparent
              ? {
                  blend:
                    fs === 'boltFS' || fs === 'rayFS'
                      ? { ...blend, color: { operation: 'add', srcFactor: 'one', dstFactor: 'one' } }
                      : fs === 'fallsFS'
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
    })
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
  return {
    prop: (item: SceneProp) =>
      optional('prop:' + item.id, () =>
        pipeline(
          item.module === 'saver'
            ? (kitchen ??= shader('Breakfast', breakfast))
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
        ),
      ),
    rays,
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
    get extended() {
      return optional('extended', () => pipeline(grade, 'quad', 'finish', { output: FLOAT, extra: finish }))
    },
    globals,
    water,
    lens,
    bright,
    finish,
    shadow,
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
        pipeline(drops, 'flameVS', 'flameFS', { depth: 'read', transparent: true }),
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
    sky: pipeline(env, 'quad', 'atmosphere', { depth: 'read' }),
    rocks: pipeline(env, 'rockVS', 'rockFS', { geometry: true, depth: 'write' }),
    get ice() {
      return optional('ice', () => pipeline(drops, 'iceVS', 'iceFS', { depth: 'write', transparent: true }))
    },
    curtain: pipeline(drops, 'fallsVS', 'fallsFS', { depth: 'write', transparent: true }),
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

function targets(device: GPUDevice, w: number, h: number, quality: number) {
  function make(label: string, format: GPUTextureFormat, divisor = 1, extra = 0) {
    return device.createTexture({
      label,
      format,
      size: [Math.ceil(w / divisor), Math.ceil(h / divisor)],
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | extra,
    })
  }
  const div = quality === 2 && w < 4500 ? 1 : quality === 0 ? 3 : 2
  return {
    opaque: make('Bed', FLOAT, 1, GPUTextureUsage.COPY_SRC),
    depth: make('Depth', DEPTH),
    color: make('Pool', FLOAT, 1, GPUTextureUsage.COPY_DST),
    mirror: make('Reflection', FLOAT, div),
    mirrorZ: make('Reflection depth', DEPTH, div),
    glow: make('Bloom', FLOAT, 4),
  }
}
export class Renderer {
  private readonly p: ReturnType<typeof makePipelines>
  private readonly lamp = new OrthographicCamera(-15, 15, 15, -15, 0.1, 90)
  private readonly light = new Matrix4()
  private readonly sun = new Vector3()
  private readonly sunScreen = new Vector3()
  private readonly frameData = new Float32Array(2048)
  private readonly views = new WeakMap<GPUTexture, GPUTextureView>()
  private bindings?: ReturnType<Renderer['makeBindings']>
  private readonly field: Field
  private readonly props: PropPass
  private readonly ribbonGrids = new Map<number, GPUBuffer>()
  private readonly roots = new Float32Array(32 * 4)
  private plantRoots() {
    for (let i = 0; i < 32; i++) {
      const sign = i % 2 ? 1 : -1
      const z = i < 6 ? [2.8, 1.1, -1.35, -1.6, 5.55, 5.1][i]! : -1.45 + ((i * 3.31) % 8.65)
      let x = sign * (i < 16 ? 3.99 + Math.sin(i * 4) * 0.55 : 2.35 + ((i * 0.791) % 1.37)) - 0.52
      for (let n = 0; n < 16 && this.terrain.at(x, z) < 0.06; n++) x += sign * 0.12
      this.roots.set([x, this.terrain.at(x, z) - 0.065, z, sign], 4 * i)
    }
  }
  private mesh(
    cache: Map<number, GPUBuffer>,
    key: number,
    generate: (value: number) => Float32Array | Uint32Array,
    usage: number,
  ) {
    let buffer = cache.get(key)
    if (!buffer) {
      buffer = this.upload(generate(key), usage)
      cache.set(key, buffer)
    }
    return buffer
  }
  private stone: GPUBuffer
  private area: string
  private readonly bodyData = new Float32Array(MAX_BODIES * 12)
  private readonly bodies: GPUBuffer
  private readonly shadow: GPUTexture
  private readonly noise: GPUTexture
  private readonly uniforms: GPUBuffer[]
  terrain: Terrain
  private bed: GPUBuffer
  private readonly shared: GPUBindingResource[]
  private readonly sunGroup: GPUBindGroup
  private counts: number[]
  private readonly optics = new OpticalClock()
  private history: GPUTexture | undefined
  private sunMap: GPUTexture | undefined
  private images?: ReturnType<typeof targets>
  private indices?: GPUBuffer
  private grid?: WaveGrid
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
    pipelines?: ReturnType<typeof makePipelines>,
    private readonly miniature = false,
  ) {
    this.p = pipelines ?? makePipelines(device, format)
    this.lamp.coordinateSystem = WebGPUCoordinateSystem
    this.lamp.updateProjectionMatrix()

    this.props = new PropPass(this.p.prop, (data) => this.upload(data, GPUBufferUsage.VERTEX))
    this.field = new Field(device)
    this.area = fieldKey(settings)
    const { vertices, solidCount, terrain, field } = landscapes.read(settings, this.miniature)
    if (this.miniature) this.previewVertices = new Float32Array(vertices.buffer)
    this.counts = [solidCount, vertices.length / 8]
    this.terrain = terrain
    this.field.update(settings, this.terrain, field)
    this.plantRoots()
    this.stone = this.upload(vertices, GPUBufferUsage.VERTEX)
    this.bed = this.upload(this.terrain.heights, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST)
    this.bodies = device.createBuffer({
      size: this.bodyData.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
    this.shadow = device.createTexture({
      size: miniature ? [768, 768] : [3072, 3072],
      format: DEPTH,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    this.noise = randomTexture(device)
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
      device.createBuffer({ size: 8192, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }),
    )
    this.shared = [this.noise.createView(), linear, this.view(this.shadow), compare, { buffer: this.bodies }]
    this.sunGroup = this.group(this.p.shadow.getBindGroupLayout(0), [{ buffer: this.uniforms[0]! }])
  }
  preview(format: GPUTextureFormat, s: Settings) {
    return new Renderer(this.device, format, this.maps, s, this.p, true)
  }
  partner(s: Settings) {
    return new Renderer(this.device, FLOAT, this.maps, s, this.p, this.miniature)
  }
  compositeTarget(w: number, h: number, budget: number) {
    const [width, height] = incomingDimensions(w, h, budget)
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
    const waves = new Map<
      GPUBuffer,
      { globals: GPUBindGroup[]; water: GPUBindGroup; rays: GPUBindGroup | undefined }
    >()
    return {
      rt,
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
      bright: this.group(p.bright, [color, depth]),
      finish: this.group(p.finish, [color, depth, glow, incoming, trails]),
      display: this.group(p.finish, [opaque, depth, glow, incoming, trails]),
      forGrid: (buffer: GPUBuffer) => {
        let groups = waves.get(buffer)
        if (!groups) {
          groups = {
            globals: this.uniforms.map((uniform) =>
              this.group(p.globals, [{ buffer: uniform }, ...this.shared, { buffer }, atlas, galaxy]),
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
  private upload(data: Float32Array | Uint32Array, usage: GPUBufferUsageFlags) {
    const buf = this.device.createBuffer({ size: data.byteLength, usage, mappedAtCreation: true })
    new Uint8Array(buf.getMappedRange()).set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength))
    buf.unmap()
    return buf
  }
  clear() {
    this.reset = true
  }
  private timer?: RenderTimer
  gpuSample: ((ms: number) => void) | undefined
  private probe?: PixelProbe
  inspect(point: ProbePoint, output: GPUTexture, camera: CameraRig, s: Settings, sim: Simulation) {
    if (!this.images || !this.grid || this.probe?.busy) return
    this.probe ??= new PixelProbe(this.device)
    return this.probe.read(point, output, this.images.depth, this.images.color, this.grid, camera, s, sim)
  }
  destroy() {
    this.timer?.dispose()
    this.probe?.destroy()
    this.history?.destroy()
    this.sunMap?.destroy()
    this.props.destroy()
    this.field.destroy()
    this.indices?.destroy()
    this.grid?.destroy()
    for (const item of [
      ...this.ribbonGrids.values(),
      this.stone,
      this.bodies,
      this.bed,
      this.shadow,

      this.noise,
      ...this.uniforms,
      ...Object.values(this.images ?? {}),
    ])
      item.destroy()
  }
  private setup(w: number, h: number, q: number) {
    if (q !== this.quality) {
      this.grid?.destroy()
      this.indices?.destroy()
      const n = [128, 256, 512][q]!
      this.grid = new WaveGrid(this.device, n, this.bed)
      this.indices = this.upload(gridIndices(n), GPUBufferUsage.INDEX)
    }
    if (w !== this.width || h !== this.height || q !== this.quality) {
      for (const tex of Object.values(this.images ?? {})) tex.destroy()
      this.images = targets(this.device, w, h, q)
      this.width = w
      this.height = h
      this.quality = q
    }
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
  ) {
    const q = detail.indexOf(s.quality)
    const { device, p } = this
    const w = output.width,
      h = output.height
    const area = fieldKey(s)
    if (area !== this.area) {
      const { vertices, solidCount, terrain, field } = landscapes.read(
        s,
        this.miniature,
        this.previewVertices,
      )
      if (this.miniature) this.previewVertices = new Float32Array(vertices.buffer)
      this.area = area
      this.stone.destroy()
      this.counts = [solidCount, vertices.length / 8]
      this.terrain = terrain
      this.field.update(s, this.terrain, field)
      this.plantRoots()
      this.stone = this.upload(vertices, GPUBufferUsage.VERTEX)
      sim.terrain = this.terrain
      device.queue.writeBuffer(this.bed, 0, this.terrain.heights)
      this.shadowKey = ''
      this.clear()
    }
    this.setup(w, h, q)
    const rt = this.images!,
      grid = this.grid!
    if (this.history && (!s.shutter || this.history.width !== w || this.history.height !== h)) {
      this.history.destroy()
      this.history = undefined
    }
    if (s.shutter && !this.history) {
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
    if (this.reset) this.optics.reset()
    const optics = this.optics.tick(sim.time, s)
    optics[18] = side
    optics[19] = +(s.shutter > 0)
    if (this.reset) {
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
    const { globals, water: waterGroup, rays } = bindings.forGrid(grid.current)
    const { sun, lamp, light, sunScreen } = this
    sun.setFromSphericalCoords(1, ((90 - s.elevation) * Math.PI) / 180, ((180 - s.sun) * Math.PI) / 180)
    lamp.position.copy(sun).multiplyScalar(46)
    lamp.lookAt(0, 0, 0)
    lamp.updateMatrixWorld()
    light.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse)
    sunScreen.copy(sun).multiplyScalar(100).add(camera.camera.position).applyMatrix4(camera.vp)
    const meshSize = this.miniature ? 32 : [44, 88, 152][q]!
    const subdivisions = [meshSize, Math.ceil(meshSize * 0.52)]
    const birdLevel = Math.min(this.miniature ? 1 : 2, plumageLevels.indexOf(s.birdDetail))
    const discharge = riverFlow(s)

    // Magma, mud and blood retain an intrinsic reflection in poolFS.
    const reflect =
      s.liquid === 'Blood' ||
      (s.model === 'Physical' && (s.reflection > 0 || s.liquid === 'Magma' || s.liquid === 'Mud'))
    {
      const values = [
        ...camera.vp.elements,
        ...camera.inverse.elements,
        ...light.elements,
        ...camera.camera.position.toArray(),
        sim.time,
        ...sun.toArray(),
        s.exposure,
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
        w,
        h,
        sunScreen.z > 1 ? 9 : sunScreen.x * 0.5 + 0.5,
        0.5 - sunScreen.y * 0.5,
        textureIds.indexOf(s.look),
        s.grain / 100,
        s.textureScale,
        regions.indexOf(s.region),
        s.fluidity,
        s.lip,
        s.reach,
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
        ...sim.hearth.tip.toArray(),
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
        orbitalIrradiance(s.moon, s.moonPhase, s.moonLight),
        orbitalIrradiance(s.planet, s.planetPhase, s.planetLight),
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
        0,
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
        effect?.mode === 'Bitshift' ? 1 : effect?.mode === 'Ring mod' ? 2 : effect?.mode === 'Cut' ? 3 : 0,
        effect?.visibility ?? 1,
        effect?.progress ?? 0,
        0,
        ...designerUniforms(s),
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
        s.iceGrain,
        s.iceFissure,
        s.iceScatter,
        s.iceGlaze,
        ...transitionUniforms(mix?.shape ?? effect?.shape, effect?.mode),
      ]
      const u = this.frameData
      u.set(values)
      device.queue.writeBuffer(this.uniforms[0]!, 0, u, 0, values.length)
      if (reflect) {
        // writeBuffer snapshots its input. Only Globals.detail.yz change.
        const detailOffset = 3 * 16 + 8 * 4
        u[detailOffset + 1] = subdivisions[1]!
        u[detailOffset + 2] = 1
        device.queue.writeBuffer(this.uniforms[1]!, 0, u, 0, values.length)
      }
    }
    let solidCount = 0,
      dropEnd = sim.bodies.length
    const dt = sim.fractionalTime
    // Pack solids first and glass last without allocating an array per drop.
    const data = this.bodyData
    for (const b of sim.bodies) {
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
      // The final two floats are zero padding.
    }
    if (sim.bodies.length) device.queue.writeBuffer(this.bodies, 0, this.bodyData, 0, sim.bodies.length * 12)
    const count = this.counts[+s.foliage]!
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
        s.ruinWear,
        s.riverGrade,
        s.riverRiffles,
        s.riverEnabled,
        s.riverLength,
        s.riverWidth,
        s.riverDepth,
        s.meander,
        s.lip,
        s.sun,
        s.elevation,
        s.space,
        s.foliage,
        s.warp,
        s.space === 'Gorge' && s.pattern === 'None'
          ? Math.floor(sim.time * (this.miniature ? 2 : s.quality === 'Low' ? 8 : 20)) *
            Math.min(1, s.sway) *
            Number(s.foliage)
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
    const timer =
      sampleTime && device.features.has('timestamp-query') && !this.timer?.busy
        ? (this.timer ??= new RenderTimer(device))
        : undefined
    const clouds = moteBatches(s, sim)
    for (let i = reflect ? 1 : 0; i >= 0; i--) {
      const pass = cmd.beginRenderPass({
        ...(timer && i === (reflect ? 1 : 0) ? timer.start() : {}),
        colorAttachments: [color(i ? rt.mirror : rt.opaque)],
        depthStencilAttachment: z(i ? rt.mirrorZ : rt.depth),
      })
      pass.setBindGroup(0, globals[i]!)
      pass.setPipeline(p.rocks)
      pass.setVertexBuffer(0, this.stone)
      pass.draw(count)
      this.field.draw(pass, p.scanned, s.foliage)
      // Opaque depth rejects hidden sky fragments before atmospheric shading.
      // Transparent props still need the sky in their background.
      pass.setPipeline(p.sky)
      pass.draw(3)
      this.props.draw(pass, s, birdLevel, !!i)
      if (discharge > 0 || s.freeze > 0 || s.riverEnabled) {
        const m = subdivisions[i]!
        pass.setPipeline(p.curtain)
        pass.setIndexBuffer(this.mesh(this.ribbonGrids, m, gridIndices, GPUBufferUsage.INDEX), 'uint32')
        pass.drawIndexed(m * m * 6, 15)
        if (s.freeze > 0) {
          pass.setPipeline(p.ice)
          pass.draw(12 * 18 * 6, 184)
        }
        if (s.freeze < 100 && s.spray > 0 && discharge > 0) {
          pass.setPipeline(p.spray)
          const particles = Math.floor([2600, 8500, 24000][q]! * (i ? 0.4 : 1))
          pass.draw(6, particles)
          if (!i && s.bubbleRadius > 0) pass.draw(6, particles, 0, 32768)
        }
      }
      if (lightning.power > 0.001 && s.boltType !== 'Sheet') {
        pass.setPipeline(p.bolt)
        pass.draw(192 * 6, s.branches * 3 + 1)
      }
      if (s.fire || sim.hearth.state !== 'Ready') {
        pass.setPipeline(p.logs)
        if (s.fire) pass.draw(16 * 12, 7, 0, 1)
        if (sim.hearth.state !== 'Ready') pass.draw(16 * 12, 1)
        if ((s.fire && sim.quench.burn > 0) || sim.hearth.heat > 0.04) {
          pass.setPipeline(p.flame)
          if (s.fire && sim.quench.burn > 0) pass.draw(6, 1)
          if (sim.hearth.heat > 0.04) pass.draw(6, 1, 0, 1)
        }
        pass.setPipeline(p.plume)
        pass.draw(6, 384)
      }
      if (solidCount) {
        pass.setPipeline(p.bodies)
        pass.draw(6 * 32 * 18, solidCount)
      }
      if (clouds.length) {
        pass.setPipeline(p.motes)
        for (const { count, first } of clouds) pass.draw(6, count, 0, first)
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
      beam.drawIndexed(grid.n * grid.n * 6)
      beam.end()
    }
    const water = cmd.beginRenderPass({ colorAttachments: [color(rt.color, 'load')] })
    water.setPipeline(p.pool)
    water.setBindGroup(0, globals[0]!)
    water.setBindGroup(1, waterGroup)
    water.setIndexBuffer(this.indices!, 'uint32')
    water.drawIndexed(grid.n * grid.n * 6)
    water.end()
    // All three overlays share color and depth. Preserve draw order without
    // storing and reloading both attachments between effects.
    const drops = sim.bodies.length - solidCount
    const leaves = s.foliage && s.leafFall > 0
    const particles =
      s.weather === 'Clear' ? 0 : s.weather === 'Drizzle' ? 2400 : s.weather === 'Blizzard' ? 28000 : 12500
    const rain = Math.floor((particles * s.rain) / 100)
    if (heat.heat || drops || leaves || rain) {
      const pass = cmd.beginRenderPass({
        colorAttachments: [color(rt.color, 'load')],
        depthStencilAttachment: { ...z(rt.depth), depthLoadOp: 'load' },
      })
      pass.setBindGroup(0, globals[0]!)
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
        ...(timer && target === output ? timer.end() : {}),
        colorAttachments: [color(target)],
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, globals[0]!)
      pass.setBindGroup(1, inputs)
      pass.draw(3)
      pass.end()
    }
    if (this.history && bindings.shutter) {
      postPass(rt.opaque, p.shutter, bindings.shutter)
      cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: this.history }, [w, h])
    }
    if (s.bloom || s.shafts || s.halation) postPass(rt.glow, p.bloom, bindings.bright)
    const target = filtered ? rt.opaque : output
    postPass(target, target.format === FLOAT ? p.extended : p.output, bindings.finish)
    if (filtered) postPass(output, output.format === FLOAT ? p.displayHDR : p.display, bindings.display)
    timer?.encode(cmd)
    device.queue.submit([cmd.finish()])
    if (timer && sampleTime) void timer.measure(sampleTime)
  }
}
