import { riverFlow, focalLength, focusDistance } from '../sim/environment'
import { lampUniforms, orbitalIrradiance } from '../sim/lighting'
import { macaw } from './macaw'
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
import { groundPlants, landscape } from './landscape'
import { Terrain } from '../sim/terrain'
import { WaveGrid } from './solver'
import common from './common.wgsl'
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
  alpha: { operation: 'add', srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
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
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * (n + 1) + i
      values.set([k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1], (j * n + i) * 6)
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
    { binding: 7, visibility: F, texture: { sampleType: 'float', viewDimension: '2d-array' } },
    { binding: 6, visibility: F, buffer: { type: 'read-only-storage' } },
  ])
  const water = layoutFor(device, [storage(0), texture(1), texture(2, true), texture(3)])
  const lens = layoutFor(device, [texture(0)])
  const bright = layoutFor(device, [texture(0), texture(1, true)])
  const finish = layoutFor(device, [texture(0), texture(1, true), texture(2), texture(3)])
  const shader = (label: string, body: string) => device.createShaderModule({ code: common + body, label })
  const env = shader('Landscape', scene),
    drops = shader('Cascade', falls + elements + weather + botany)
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
                    fs === 'boltFS'
                      ? { ...blend, color: { operation: 'add', srcFactor: 'one', dstFactor: 'one' } }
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
  return {
    scanShadow,
    macaws: pipeline(env, 'birdVS', 'birdFS', { geometry: true, depth: 'write' }),
    scanned: pipeline(env, 'scanVS', 'scanFS', { scanned: true, depth: 'write' }),
    extended: pipeline(grade, 'quad', 'finish', { output: FLOAT, extra: finish }),
    globals,
    water,
    lens,
    bright,
    finish,
    shadow,
    bolt: pipeline(drops, 'boltVS', 'boltFS', { depth: 'read', transparent: true }),
    bubble: pipeline(drops, 'bubbleVS', 'bubbleFS', { depth: 'write', transparent: true }),
    vapor: pipeline(drops, 'vaporVS', 'plumeFS', { depth: 'read', transparent: true }),
    logs: pipeline(drops, 'logVS', 'logFS', { depth: 'write' }),
    flame: pipeline(drops, 'flameVS', 'flameFS', { depth: 'read', transparent: true }),
    plume: pipeline(drops, 'plumeVS', 'plumeFS', { depth: 'read', transparent: true }),
    weather: pipeline(drops, 'weatherVS', 'weatherFS', { depth: 'read', transparent: true }),
    sky: pipeline(env, 'quad', 'atmosphere', { depth: 'read' }),
    rocks: pipeline(env, 'rockVS', 'rockFS', { geometry: true, depth: 'write' }),
    bats: pipeline(drops, 'batVS', 'batFS', { depth: 'write' }),
    plants: pipeline(drops, 'floraVS', 'floraFS', { depth: 'write' }),
    ice: pipeline(drops, 'iceVS', 'iceFS', { depth: 'write', transparent: true }),
    spores: pipeline(drops, 'sporeVS', 'sporeFS', { depth: 'read', transparent: true }),
    curtain: pipeline(drops, 'fallsVS', 'fallsFS', { depth: 'write', transparent: true }),
    spray: pipeline(drops, 'sprayVS', 'particleFS', { depth: 'read', transparent: true }),
    glass: pipeline(drops, 'bodiesVS', 'lensFS', { depth: 'write', extra: lens }),
    bodies: pipeline(drops, 'solidVS', 'solidFS', { depth: 'write' }),
    crown: pipeline(drops, 'crownVS', 'crownFS', { depth: 'read', transparent: true }),
    pool: pipeline(surface, 'poolVS', 'poolFS', { extra: water }),
    bloom: pipeline(grade, 'quad', 'bloomFS', { extra: bright }),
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
  private readonly field: Field
  private readonly parrots = new Map<number, GPUBuffer>()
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

    this.field = new Field(device)
    this.area = fieldKey(settings)
    const { vertices, solidCount, roots } = landscape(settings, this.miniature)
    if (this.miniature) this.previewVertices = new Float32Array(vertices.buffer)
    this.counts = [solidCount, vertices.length / 8]
    this.terrain = new Terrain(vertices, solidCount, settings.basin, settings.depth)
    this.field.update(settings, this.terrain)
    this.plantRoots()
    groundPlants(vertices, roots, this.terrain)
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
      device.createBuffer({ size: 4096, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }),
    )
    this.shared = [
      this.noise.createView(),
      linear,
      this.shadow.createView(),
      compare,
      { buffer: this.bodies },
    ]
    this.sunGroup = this.group(this.p.shadow.getBindGroupLayout(0), [{ buffer: this.uniforms[0]! }])
  }
  preview(format: GPUTextureFormat, s: Settings) {
    return new Renderer(this.device, format, this.maps, s, this.p, true)
  }
  partner(s: Settings) {
    return new Renderer(this.device, FLOAT, this.maps, s, this.p, this.miniature)
  }
  compositeTarget(w: number, h: number) {
    const scale = Math.min(1, 1920 / Math.max(w, h))
    return this.device.createTexture({
      size: [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))],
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
  private upload(data: Float32Array | Uint32Array, usage: GPUBufferUsageFlags) {
    const buf = this.device.createBuffer({ size: data.byteLength, usage, mappedAtCreation: true })
    new Uint8Array(buf.getMappedRange()).set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength))
    buf.unmap()
    return buf
  }
  clear() {
    this.reset = true
  }
  destroy() {
    this.field.destroy()
    this.indices?.destroy()
    this.grid?.destroy()
    for (const item of [
      ...this.parrots.values(),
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
    mix?: { image: GPUTexture; progress: number },
    displayFormat = output.format,
  ) {
    const q = detail.indexOf(s.quality)
    const { device, p } = this
    const w = output.width,
      h = output.height
    if (fieldKey(s) !== this.area) {
      const { vertices, solidCount, roots } = landscape(s, this.miniature, this.previewVertices)
      if (this.miniature) this.previewVertices = new Float32Array(vertices.buffer)
      this.area = fieldKey(s)
      this.stone.destroy()
      this.counts = [solidCount, vertices.length / 8]
      this.terrain = new Terrain(vertices, solidCount, s.basin, s.depth)
      this.field.update(s, this.terrain)
      this.plantRoots()
      groundPlants(vertices, roots, this.terrain)
      this.stone = this.upload(vertices, GPUBufferUsage.VERTEX)
      sim.terrain = this.terrain
      device.queue.writeBuffer(this.bed, 0, this.terrain.heights)
      this.shadowKey = ''
      this.clear()
    }
    this.setup(w, h, q)
    const rt = this.images!,
      grid = this.grid!
    const cmd = device.createCommandEncoder()
    if (this.reset) {
      grid.clear(cmd)
      this.reset = false
    }
    grid.advance(cmd, sim, s, steps)
    const rad = Math.PI / 180,
      lightning = flash(s, sim.time),
      heat = boiling(s)
    vents(sim.ventData, s, sim.time, this.terrain)
    const globals = this.uniforms.map((buffer) =>
      this.group(this.p.globals, [
        { buffer },
        ...this.shared,
        { buffer: grid.current },
        this.maps.createView(),
      ]),
    )
    const sun = new Vector3().setFromSphericalCoords(
      1,
      ((90 - s.elevation) * Math.PI) / 180,
      ((180 - s.sun) * Math.PI) / 180,
    )
    const lamp = new OrthographicCamera(-15, 15, 15, -15, 0.1, 90)
    lamp.coordinateSystem = WebGPUCoordinateSystem
    lamp.updateProjectionMatrix()
    lamp.position.copy(sun).multiplyScalar(46)
    lamp.lookAt(0, 0, 0)
    lamp.updateMatrixWorld()
    const light = new Matrix4().multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse)
    const sunScreen = sun.clone().multiplyScalar(100).add(camera.camera.position).applyMatrix4(camera.vp)
    const meshSize = this.miniature ? 32 : [44, 88, 152][q]!
    const subdivisions = [meshSize, Math.ceil(meshSize * 0.52)]
    const birdLevel = Math.min(this.miniature ? 1 : 2, plumageLevels.indexOf(s.birdDetail))
    const discharge = riverFlow(s)

    for (let i = 0; i < 2; i++) {
      const u = new Float32Array([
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
        subdivisions[i]!,
        i,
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
        s.fire ? s.firePower : 0,
        s.flame,
        s.warmth,
        s.flicker / 100,
        s.embers / 100,
        s.smoke / 100,
        s.steam / 100,
        +s.fire,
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
        s.riverEnabled ? discharge / (s.riverWidth * s.riverDepth) : 0,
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
        ...this.roots,
      ])
      device.queue.writeBuffer(this.uniforms[i]!, 0, u)
    }
    let solidCount = 0,
      dropEnd = sim.bodies.length
    const dt = sim.fractionalTime
    sim.bodies.forEach((b) => {
      const i = b.kind === 'drop' ? --dropEnd : solidCount++
      this.bodyData.set(
        [
          b.p.x + dt * b.v.x,
          b.p.y + dt * b.v.y,
          b.p.z + dt * b.v.z,
          b.radius,
          b.v.x,
          b.v.y,
          b.v.z,
          b.age,
          b.kind === 'drop' ? 0 : b.kind === 'stone' ? 1 : 2 + balls.indexOf(b.kind),
          b.angle,
          0,
          0,
        ],
        i * 12,
      )
    })
    if (sim.bodies.length)
      device.queue.writeBuffer(this.bodies, 0, this.bodyData, 0, sim.bodies.length * 12)
    const count = this.counts[+s.foliage]!
    const z = (image: GPUTexture): GPURenderPassDepthStencilAttachment => ({
      view: image.createView(),
      depthClearValue: 1,
      depthLoadOp: 'clear',
      depthStoreOp: 'store',
    })
    const shadowKey = [
      s.sun,
      s.elevation,
      s.space,
      s.foliage,
      s.warp,
      s.space === 'Gorge'
        ? Math.floor(sim.time * (this.miniature ? 1 : 4)) * Math.min(1, s.sway) * Number(s.foliage)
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
    if (s.shadows && this.shadowKey !== shadowKey) {
      const pass = cmd.beginRenderPass({ colorAttachments: [], depthStencilAttachment: z(this.shadow) })
      pass.setPipeline(p.shadow)
      pass.setBindGroup(0, this.sunGroup)
      pass.setVertexBuffer(0, this.stone)
      pass.draw(count)
      pass.setPipeline(p.scanShadow)
      pass.setBindGroup(
        0,
        device.createBindGroup({
          layout: p.scanShadow.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: this.uniforms[0]! } },
            { binding: 2, resource: this.shared[1]! },
            { binding: 7, resource: this.maps.createView() },
          ],
        }),
      )
      this.field.draw(pass, p.scanShadow, s.foliage)
      pass.end()
      this.shadowKey = shadowKey
    }
    const color = (image: GPUTexture, loadOp: GPULoadOp = 'clear'): GPURenderPassColorAttachment => ({
      view: image.createView(),
      loadOp,
      storeOp: 'store',
      clearValue: [0, 0, 0, 1],
    })
    for (let i = 1; i >= 0; i--) {
      const pass = cmd.beginRenderPass({
        colorAttachments: [color(i ? rt.mirror : rt.opaque)],
        depthStencilAttachment: z(i ? rt.mirrorZ : rt.depth),
      })
      pass.setBindGroup(0, globals[i]!)
      pass.setPipeline(p.sky)
      pass.draw(3)
      pass.setPipeline(p.rocks)
      pass.setVertexBuffer(0, this.stone)
      pass.draw(count)
      this.field.draw(pass, p.scanned, s.foliage)
      if (s.birds > 0) {
        pass.setPipeline(p.macaws)
        const parrot = this.mesh(this.parrots, birdLevel, macaw, GPUBufferUsage.VERTEX)
        pass.setVertexBuffer(0, parrot)
        pass.draw(parrot.size / 32, s.birds)
      }
      if (s.bats) {
        pass.setPipeline(p.bats)
        pass.draw(3 * 144, s.bats)
      }
      const patches = 14 * s.palms + s.fungi + s.tendrils
      if (patches > 0) {
        pass.setPipeline(p.plants)
        pass.draw(6 * 20 * 10, patches)
      }
      if (s.spores) {
        pass.setPipeline(p.spores)
        pass.draw(6, s.spores * 6)
      }
      if (discharge > 0 || s.freeze > 0 || s.riverEnabled) {
        const m = subdivisions[i]!
        pass.setPipeline(p.curtain)
        pass.setIndexBuffer(this.mesh(this.ribbonGrids, m, gridIndices, GPUBufferUsage.INDEX), 'uint32')
        pass.drawIndexed(m * m * 6, s.riverEnabled ? 17 : 15)
        if (s.freeze > 0) {
          pass.setPipeline(p.ice)
          pass.draw(12 * 18 * 6, 184)
        }
        if (s.freeze < 100 && s.spray > 0 && discharge > 0) {
          pass.setPipeline(p.spray)
          pass.draw(6, Math.floor([2600, 8500, 24000][q]! * (i ? 0.4 : 1)))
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
        if (s.fire || sim.hearth.heat > 0.04) {
          pass.setPipeline(p.flame)
          if (s.fire) pass.draw(6, 1)
          if (sim.hearth.heat > 0.04) pass.draw(6, 1, 0, 1)
        }
        pass.setPipeline(p.plume)
        pass.draw(6, 384)
      }
      if (sim.bodies.length) {
        pass.setPipeline(p.bodies)
        if (solidCount) pass.draw(6 * 32 * 18, solidCount)
      }
      if (
        s.crown > 0 &&
        sim.rings.some((v, j) => j % 4 === 3 && v > 0 && sim.time - sim.rings[j - 1]! < 1)
      ) {
        pass.setPipeline(p.crown)
        pass.draw(96 * 6, 8)
      }
      pass.end()
    }
    cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: rt.color }, [w, h])
    const water = cmd.beginRenderPass({ colorAttachments: [color(rt.color, 'load')] })
    water.setPipeline(p.pool)
    water.setBindGroup(0, globals[0]!)
    water.setBindGroup(
      1,
      this.group(p.water, [
        { buffer: grid.current },
        rt.opaque.createView(),
        rt.depth.createView(),
        rt.mirror.createView(),
      ]),
    )
    water.setIndexBuffer(this.indices!, 'uint32')
    water.drawIndexed(grid.n * grid.n * 6)
    water.end()
    if (heat.heat) {
      const hot = cmd.beginRenderPass({
        colorAttachments: [color(rt.color, 'load')],
        depthStencilAttachment: { ...z(rt.depth), depthLoadOp: 'load' },
      })
      hot.setBindGroup(0, globals[0]!)
      hot.setPipeline(p.bubble)
      hot.draw(24 * 10 * 6, s.ventCount)
      hot.setPipeline(p.vapor)
      hot.draw(6, s.ventCount * 10)
      hot.end()
    }
    if (sim.bodies.length) {
      const drops = cmd.beginRenderPass({
        colorAttachments: [color(rt.color, 'load')],
        depthStencilAttachment: { ...z(rt.depth), depthLoadOp: 'load' },
      })
      drops.setPipeline(p.glass)
      drops.setBindGroup(0, globals[0]!)
      drops.setBindGroup(1, this.group(p.lens, [rt.opaque.createView()]))
      drops.draw(6, sim.bodies.length - solidCount, 0, solidCount)
      drops.end()
    }
    if ((s.foliage && s.leafFall > 0) || s.weather !== 'Clear') {
      const precip = cmd.beginRenderPass({
        colorAttachments: [color(rt.color, 'load')],
        depthStencilAttachment: { ...z(rt.depth), depthLoadOp: 'load' },
      })
      precip.setPipeline(p.weather)
      precip.setBindGroup(0, globals[0]!)
      if (s.foliage && s.leafFall > 0) precip.draw(6, 860)
      if (s.weather !== 'Clear') {
        const count = s.weather === 'Drizzle' ? 2400 : s.weather === 'Blizzard' ? 28000 : 12500
        precip.draw(6, Math.floor((count * s.rain) / 100), 0, 860)
      }
      precip.end()
    }
    const inputs = [rt.color.createView(), rt.depth.createView()]
    for (const bloom of [true, false]) {
      const pass = cmd.beginRenderPass({ colorAttachments: [color(bloom ? rt.glow : output)] })
      pass.setPipeline(bloom ? p.bloom : output.format === FLOAT ? p.extended : p.output)
      pass.setBindGroup(0, globals[0]!)
      pass.setBindGroup(
        1,
        bloom
          ? this.group(p.bright, inputs)
          : this.group(p.finish, [...inputs, rt.glow.createView(), (mix?.image ?? rt.glow).createView()]),
      )
      pass.draw(3)
      pass.end()
    }
    device.queue.submit([cmd.finish()])
  }
}
