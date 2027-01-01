import { reliefMask, reliefOrder, reliefSources, reliefZoom } from '@waterfallsim/studio/scene/reliefs'
import { horizons, type Settings } from '@waterfallsim/studio/scene/settings'
import { materialSides, type MaterialSide } from '@waterfallsim/studio/scene/texture-budget'
import { compactGalaxy, compactLayers, galaxy, layers } from '@waterfallsim/studio/graphics/material-files'
import type { Cinematic, Geology } from '@waterfallsim/studio/scene/geometry-detail'
import redCliff from '../materials/geology/rock_face.webp'
import slabs from '../materials/geology/rock_face_04.webp'
import outcrop from '../materials/geology/aerial_rocks_01.webp'
import starter from '../materials/start.webp'
import fan from '../materials/hemp/fan.webp'
import minerals from './minerals.json'
import mipCode from './material-mip.wgsl'
import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { lakeLand } from '@waterfallsim/studio/scene/lake-cliff'
import gorgeMap from '../materials/multnomah.webp'
import cliffMap from '../materials/shore/weathering.webp'
export { gorgeMap, cliffMap }

const surfaces: Record<Geology, string> = {
  Original: '',
  'Red cliff': redCliff,
  'Fractured slabs': slabs,
  'Mossy outcrop': outcrop,
}

export function atlas(device: GPUDevice, side: MaterialSide = 2048) {
  return device.createTexture({
    label: 'Landscape materials and forest panorama',
    size: [side, side, layers.length],
    mipLevelCount: Math.log2(side) + 1,
    format: 'rgba8unorm',
    usage:
      GPUTextureUsage.TEXTURE_BINDING |
      GPUTextureUsage.COPY_DST |
      GPUTextureUsage.RENDER_ATTACHMENT |
      GPUTextureUsage.STORAGE_BINDING,
  })
}

// Public-domain JPEGs remain separate from the landscape preview. Only a
// matching structure needs an image, even in the self-contained edition.
export const reliefFiles = reliefOrder.map(name => `museum/${reliefSources[name][0]}`)
export { fan as hempMap }
const hempWidth = 1024,
  hempHeight = 256
const hempIndex = layers.length + reliefFiles.length

// Two photographic patches, OpenGL normal, ARM, displacement. The latter
// three describe the host rock. Both banded stones reuse the same URLs.
type Patch = { x: number; y: number; side: number }
type MineralLayer = { file: string; patch?: Patch }
export const mineralFiles = minerals.map(({ rock, patches }): MineralLayer[] => [
  ...patches.map(patch => ({ file: `minerals/${patch.name}.jpg`, patch })),
  ...['nor_gl', 'arm', 'disp'].map(map => ({ file: `minerals/${rock}_${map}_1k.jpg` })),
])
const firstMineral = hempIndex + 1
const gorgeIndex = firstMineral + minerals.length
const cliffIndex = gorgeIndex + 1
// bankLook leaves scanned minerals and detailed glacial ice untouched.
export function needsCliffMap(s: Settings) {
  if (!lakeLand(s) || (s.cliffGrain <= 0 && s.cliffLichen <= 0) || mineralIndex(s.bed) >= 0) return false
  return s.bed !== 'Glacial ice' || (s.look !== 'Photorealistic' && s.look !== 'Ultra photorealistic')
}

export function mineralIndex(bed: Settings['bed']) {
  return minerals.findIndex(entry => entry.bed === bed)
}

function reliefURL(index: number) {
  const file = reliefFiles[index]
  if (!file) throw Error('Invalid museum layer')
  const data = document.getElementById('cascade-museum')?.textContent
  return data ? JSON.parse(data)[file] : file
}

// The small atlas contains the same 24 layers as the full resolution maps.
// At 256 square the first view needs just 1/64th of their base pixels.
const tile = 256
const terrainLayers = 12
const streams = new WeakMap<GPUTexture, MaterialStream>()

export function streamedMaps(maps: GPUTexture) {
  return streams.get(maps)
}

async function decode(src: string, side = 0, patch?: Patch) {
  // Browsers decode a file off the page thread. createImageBitmap(<img>)
  // decodes a second time on that thread, which stops the page.
  const file = await (await fetch(src, { priority: 'low', signal: AbortSignal.timeout(15_000) })).blob()
  const bitmapOf = (options: ImageBitmapOptions) =>
    patch
      ? createImageBitmap(file, patch.x, patch.y, patch.side, patch.side, options)
      : createImageBitmap(file, options)
  const image = await bitmapOf({ premultiplyAlpha: 'none' })
  if (!side || (image.width === side && image.height === side)) return image
  try {
    const bitmap = await bitmapOf({
      premultiplyAlpha: 'none',
      resizeHeight: side,
      resizeWidth: side,
      resizeQuality: 'high',
    })
    if (bitmap.width === side && bitmap.height === side) return bitmap
    // Some browsers accept resize options without applying them. Copying a
    // smaller rectangle of that bitmap would crop the texture at the corner.
    bitmap.close()
    const small = document.createElement('canvas')
    small.width = small.height = side
    const ctx = small.getContext('2d')
    if (!ctx) throw Error('Cannot resize material')
    ctx.drawImage(image, 0, 0, side, side)
    return await createImageBitmap(small, { premultiplyAlpha: 'none' })
  } finally {
    image.close()
  }
}

export class MaterialStream {
  private readonly starterLevel: number
  private readonly compact: boolean
  private readonly pipeline: GPUComputePipeline
  private readonly pending = new Set<number>()
  private readonly requested = new Set<number>()
  private readonly failed = new Set<number>()
  /** Textures that failed for good. A fallback shows in their place. */
  readonly missing = new Set<number | 'galaxy'>()
  private running = 0
  private stopped = false
  private lastSky = ''
  private lastPlanet = ''
  private lastMoon = ''
  private baseCount = 0
  private viewIsSmall = true
  get detailed() {
    return this.baseCount === terrainLayers
  }
  mask = 0
  view: GPUTextureView
  constructor(
    private readonly device: GPUDevice,
    readonly texture: GPUTexture,
    private readonly redraw: () => void,
  ) {
    this.starterLevel = Math.log2(texture.width / tile)
    this.compact = texture.width < 2048
    this.view = texture.createView({ baseMipLevel: this.starterLevel })
    this.pipeline = device.createComputePipeline({
      layout: 'auto',
      compute: {
        module: device.createShaderModule({ label: 'Material mipmaps', code: mipCode }),
        entryPoint: 'mip',
      },
    })
  }
  mipmaps(first: number, count: number, level: number, texture = this.texture) {
    const cmd = this.device.createCommandEncoder()
    const layer = (mip: number) =>
      texture.createView({
        dimension: '2d-array',
        baseArrayLayer: first,
        arrayLayerCount: count,
        baseMipLevel: mip,
        mipLevelCount: 1,
      })
    let input = layer(level)
    const pass = cmd.beginComputePass()
    pass.setPipeline(this.pipeline)
    for (let i = level + 1; i < texture.mipLevelCount; i++) {
      const output = layer(i)
      const x = Math.ceil(Math.max(1, texture.width >> i) / 8)
      const y = Math.ceil(Math.max(1, texture.height >> i) / 8)
      pass.setBindGroup(
        0,
        this.device.createBindGroup({
          layout: this.pipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: input },
            { binding: 1, resource: output },
          ],
        }),
      )
      pass.dispatchWorkgroups(x, y, count)
      input = output
    }
    pass.end()
    this.device.queue.submit([cmd.finish()])
  }
  async prepare(input = decode(starter)) {
    const sheet = await input
    try {
      if (this.stopped) return
      for (let z = 0; z < layers.length; z++) {
        this.device.queue.copyExternalImageToTexture(
          { source: sheet, origin: [(z % 6) * tile, Math.floor(z / 6) * tile] },
          { texture: this.texture, origin: [0, 0, z], mipLevel: this.starterLevel },
          [tile, tile],
        )
      }
      this.mipmaps(0, layers.length, this.starterLevel)
    } finally {
      sheet.close()
    }
    for (let i = 0; i < terrainLayers; i++) this.pending.add(i)
  }
  private want(layer: number) {
    if (this.requested.has(layer)) return
    this.requested.add(layer)
    this.pending.add(layer)
  }
  private globe(type: string) {
    if (type === 'Earth') {
      this.want(12)
      this.want(23)
    } else if (type === 'Jupiter' || type === 'Mars') {
      const west = type === 'Jupiter' ? 19 : 21
      this.want(west)
      this.want(west + 1)
    }
  }
  surfaceStatus = ''
  // Mean linear reflectance of each diffuse scan, rounded to two places.
  // Preserve the scene's exposure when the selected mineral changes.
  get surfaceMean() {
    return this.choice?.surface === 'Mossy outcrop' ? 0.18 : 0.07
  }
  surfaceView: GPUTextureView | undefined
  private rockSurface: GPUTexture | undefined
  private choice: Cinematic | undefined
  private loadingSurface = false
  surface(choice?: Cinematic) {
    if (
      this.stopped ||
      (choice?.surface === this.choice?.surface && choice?.resolution === this.choice?.resolution)
    )
      return
    this.choice = choice
    this.rockSurface?.destroy()
    this.rockSurface = this.surfaceView = undefined
    this.surfaceStatus = ''
    if (!choice || choice.surface === 'Original') return
    if (this.compact) {
      this.surfaceStatus = 'Compact textures keep the original rock.'
      return
    }
    this.surfaceStatus = 'Loading rock texture…'
    if (!this.loadingSurface) void this.loadSurface()
  }
  // Serialize switches so rapid selection never queues several 64 MiB uploads.
  private async loadSurface() {
    this.loadingSurface = true
    while (!this.stopped && this.choice && this.choice.surface !== 'Original') {
      const choice = this.choice
      let image: ImageBitmap | undefined
      let texture: GPUTexture | undefined
      try {
        const side = choice.resolution
        image = await decode(surfaces[choice.surface], side)
        if (this.stopped || choice !== this.choice) continue
        const device = this.device
        let error: GPUError | null
        device.pushErrorScope('out-of-memory')
        try {
          texture = device.createTexture({
            label: choice.surface,
            size: [side, side],
            format: 'rgba8unorm',
            mipLevelCount: Math.log2(side) + 1,
            usage:
              GPUTextureUsage.TEXTURE_BINDING |
              GPUTextureUsage.STORAGE_BINDING |
              GPUTextureUsage.COPY_DST |
              GPUTextureUsage.RENDER_ATTACHMENT,
          })
        } finally {
          error = await device.popErrorScope()
        }
        if (error) throw Error(error.message)
        for (let y = 0; y < side && !this.stopped && choice === this.choice; y += 512) {
          device.queue.copyExternalImageToTexture(
            { source: image, origin: [0, y] },
            { texture, origin: [0, y] },
            [side, 512],
          )
          await device.queue.onSubmittedWorkDone()
        }
        if (this.stopped || choice !== this.choice) continue
        this.mipmaps(0, 1, 0, texture)
        this.surfaceView = texture.createView()
        this.rockSurface = texture
        texture = undefined
        this.surfaceStatus = choice.surface + ' ready. ' + side / 1024 + 'K loaded.'
      } catch (error) {
        if (this.stopped || choice !== this.choice) continue
        this.surfaceStatus = 'Texture unavailable. Using original rock.'
        console.warn(this.surfaceStatus, error)
      } finally {
        image?.close()
        texture?.destroy()
      }
      break
    }
    this.loadingSurface = false
    if (!this.stopped) this.redraw()
  }
  galaxyView?: GPUTextureView
  private panorama: GPUTexture | undefined
  private loadingGalaxy = false
  private async loadGalaxy() {
    this.loadingGalaxy = true
    try {
      const image = await decode(this.compact ? compactGalaxy : galaxy)
      try {
        if (this.stopped) return
        const texture = this.device.createTexture({
          label: this.compact ? 'Milky Way 2K' : 'Milky Way 8K',
          size: [image.width, image.height],
          format: 'rgba8unorm',
          mipLevelCount: Math.floor(Math.log2(image.width)) + 1,
          usage:
            GPUTextureUsage.TEXTURE_BINDING |
            GPUTextureUsage.STORAGE_BINDING |
            GPUTextureUsage.COPY_DST |
            GPUTextureUsage.RENDER_ATTACHMENT,
        })
        this.panorama = texture
        // Copying the whole sheet at once stops the page for a tenth of a second.
        const rows = image.height / 16
        for (let y = 0; y < image.height; y += rows) {
          this.device.queue.copyExternalImageToTexture(
            { source: image, origin: [0, y] },
            { texture, origin: [0, y] },
            [image.width, rows],
          )
          await this.device.queue.onSubmittedWorkDone()
          if (this.stopped) return
        }
        this.mipmaps(0, 1, 0, texture)
        this.galaxyView = texture.createView()
        this.redraw()
      } finally {
        image.close()
      }
    } catch (error) {
      this.missing.add('galaxy')
      console.warn('Keeping procedural stars. Panorama unavailable.', error)
    } finally {
      this.loadingGalaxy = false
    }
  }
  private reliefMaps?: GPUTexture
  reliefView?: GPUTextureView
  reliefReady = 0
  get reliefSide() {
    return this.texture.width / 4
  }
  // Allocate at the first successful decode. The binding otherwise
  // borrows the existing rock array and no relief vertices are visible.
  private reliefTarget() {
    if (!this.reliefMaps) {
      const side = this.reliefSide
      this.reliefMaps = this.device.createTexture({
        label: 'Architectural reliefs · The Met, CC0',
        size: [side, side, reliefFiles.length],
        format: 'rgba8unorm',
        mipLevelCount: Math.log2(side) + 1,
        usage:
          GPUTextureUsage.TEXTURE_BINDING |
          GPUTextureUsage.STORAGE_BINDING |
          GPUTextureUsage.COPY_DST |
          GPUTextureUsage.RENDER_ATTACHMENT,
      })
      this.reliefView = this.reliefMaps.createView()
    }
    return this.reliefMaps
  }
  private hempMaps?: GPUTexture
  hempView?: GPUTextureView
  // The scan and the flower relief have separate mip chains. Both arrive
  // in one small file, only for scenes that actually use detailed plants.
  private hempTarget() {
    this.hempMaps ??= this.device.createTexture({
      label: 'Hemp leaf and bract relief',
      size: [hempWidth, hempHeight, 2],
      format: 'rgba8unorm',
      mipLevelCount: 11,
      usage:
        GPUTextureUsage.TEXTURE_BINDING |
        GPUTextureUsage.STORAGE_BINDING |
        GPUTextureUsage.COPY_DST |
        GPUTextureUsage.RENDER_ATTACHMENT,
    })
    return this.hempMaps
  }
  private async loadHemp() {
    const source = await decode(fan)
    try {
      if (this.stopped) return
      if (source.width !== hempWidth || source.height !== hempHeight * 2)
        throw Error('Unexpected hemp sheet size')
      const texture = this.hempTarget()
      const { width, height } = texture
      for (let z = 0; z < 2; z++) {
        this.device.queue.copyExternalImageToTexture(
          { source, origin: [0, height * z] },
          { texture, origin: [0, 0, z] },
          [width, height],
        )
      }
      this.mipmaps(0, 2, 0, texture)
      this.hempView = texture.createView()
    } finally {
      source.close()
    }
  }
  private readonly minerals = new Map<number, { texture: GPUTexture; view: GPUTextureView }>()
  mineralView(bed: Settings['bed']) {
    return this.minerals.get(mineralIndex(bed))?.view
  }
  // Separate arrays let two stages show different stones during a dissolve.
  // Keep the lower atlas budget on small devices. Expose a view only
  // after all layers have uploaded so a partial download never appears.
  async installMineral(index: number, fill: (target: GPUTexture) => Promise<void>) {
    const side = Math.min(1024, this.texture.width)
    const count = mineralFiles[index]!.length
    this.device.pushErrorScope('out-of-memory')
    let texture: GPUTexture
    let failure: GPUError | null
    try {
      texture = this.device.createTexture({
        label: 'Mineral · two photos, normal, ARM, height',
        size: [side, side, count],
        format: 'rgba8unorm',
        mipLevelCount: Math.log2(side) + 1,
        usage:
          GPUTextureUsage.TEXTURE_BINDING |
          GPUTextureUsage.STORAGE_BINDING |
          GPUTextureUsage.COPY_DST |
          GPUTextureUsage.RENDER_ATTACHMENT,
      })
    } finally {
      failure = await this.device.popErrorScope()
    }
    if (this.stopped || failure) {
      texture.destroy()
      if (failure) throw Error(failure.message)
      return
    }
    try {
      await fill(texture)
      if (this.stopped) {
        texture.destroy()
        return
      }
      this.mipmaps(0, count, 0, texture)
      const view = texture.createView()
      this.minerals.get(index)?.texture.destroy()
      this.minerals.set(index, { texture, view })
    } catch (error) {
      texture.destroy()
      throw error
    }
  }
  private async loadMineral(index: number) {
    await this.installMineral(index, async texture => {
      // Decode one layer at a time within the usual streaming budget.
      for (const [z, { file, patch }] of mineralFiles[index]!.entries()) {
        if (this.stopped) return
        const url = globalThis.document?.getElementById(file)?.textContent || file
        const source = await decode(url, texture.width, patch)
        try {
          if (this.stopped) return
          this.device.queue.copyExternalImageToTexture({ source }, { texture, origin: [0, 0, z] }, [
            texture.width,
            texture.height,
          ])
        } finally {
          source.close()
        }
      }
    })
  }
  // The two shores use the same sampler slot. Keep both images through
  // a dissolve, and allocate only when the corresponding terrain is requested.
  private readonly shores = new Map<'cliff' | 'gorge', GPUTexture>()
  gorgeView?: GPUTextureView
  cliffView?: GPUTextureView
  private shoreTarget(shore: 'cliff' | 'gorge') {
    const current = this.shores.get(shore)
    if (current) return current
    const side = Math.min(this.texture.width, 1024)
    const texture = this.device.createTexture({
      label:
        shore === 'gorge'
          ? 'Multnomah · basalt, moss, concrete and wet stone'
          : 'Lake cliff · stone, height and lichen',
      size: [side, side],
      format: 'rgba8unorm',
      // Leave a margin between the four squares of the gorge map.
      mipLevelCount: Math.log2(side) + (shore === 'gorge' ? -2 : 1),
      usage:
        GPUTextureUsage.TEXTURE_BINDING |
        GPUTextureUsage.STORAGE_BINDING |
        GPUTextureUsage.COPY_DST |
        GPUTextureUsage.RENDER_ATTACHMENT,
    })
    this.shores.set(shore, texture)
    return texture
  }
  private async loadShore(shore: 'cliff' | 'gorge') {
    const side = Math.min(this.texture.width, 1024)
    const image = await decode(shore === 'gorge' ? gorgeMap : cliffMap, side)
    try {
      if (this.stopped) return
      const texture = this.shoreTarget(shore)
      this.device.queue.copyExternalImageToTexture({ source: image }, { texture }, [side, side])
      this.mipmaps(0, 1, 0, texture)
      if (shore === 'gorge') this.gorgeView = texture.createView()
      else this.cliffView = texture.createView()
    } finally {
      image.close()
    }
  }
  request(s: Settings) {
    if (hasGorge(s)) this.want(gorgeIndex)
    if (needsCliffMap(s)) this.want(cliffIndex)
    const mineral = mineralIndex(s.bed)
    if (mineral >= 0) this.want(firstMineral + mineral)
    // Share the pending queue, decode budget, retry and still-export barrier.
    if (s.foliage && s.hemp > 0 && s.hempForm !== 'Classic fans') this.want(hempIndex)
    const requested = reliefMask(s)
    for (let mask = requested, i = 0; mask; mask >>= 1, i++) if (mask & 1) this.want(layers.length + i)
    const planet = (s.orreryEnabled ? s.orreryPlanetRadius : s.planet) ? s.planetType : '',
      moon = (s.orreryEnabled ? s.orreryMoonRadius : s.moon) ? s.moonType : ''
    if (this.lastSky !== s.backdrop) {
      this.lastSky = s.backdrop
      const sky = horizons.indexOf(s.backdrop)
      if (sky >= 9 && sky <= 11 && !this.loadingGalaxy && !this.galaxyView) void this.loadGalaxy()
      if (sky >= 1 && sky <= 6) this.want(12 + sky)
    }
    if (planet !== this.lastPlanet) {
      this.lastPlanet = planet
      this.globe(planet)
    }
    if (moon !== this.lastMoon) {
      this.lastMoon = moon
      this.globe(moon)
    }
    // Submit the first preview frame before starting full-resolution traffic.
    if (!this.running && this.pending.size && !this.stopped) setTimeout(() => this.pump(), 0)
  }
  // Avoid a material change halfway through a multi-exposure still.
  async settle(signal: AbortSignal) {
    this.pump()
    while (
      !this.stopped &&
      (this.loadingSurface || this.loadingGalaxy || this.running || this.pending.size)
    ) {
      signal.throwIfAborted()
      await new Promise(resolve => setTimeout(resolve, 25))
    }
    signal.throwIfAborted()
  }
  // Let browser decodes overlap earlier GPU work. Keep at most three 16 MiB
  // layers in flight, including any uploads waiting for a busy GPU queue.
  private pump() {
    const parallel = this.compact ? 1 : 3
    while (!this.stopped && this.running < parallel && this.pending.size) {
      const index = this.pending.values().next().value!
      this.pending.delete(index)
      this.running++
      void this.step(index).finally(() => {
        this.running--
        this.pump()
      })
    }
  }
  private async loadLayer(index: number) {
    const source = this.compact ? compactLayers : layers
    const relief = index >= layers.length
    const layer = relief ? index - layers.length : index
    const side = relief ? this.reliefSide : this.texture.width
    const extent = relief ? side * reliefZoom(layer) : side
    const offset = (extent - side) / 2
    const image = await decode(relief ? reliefURL(layer) : source[index]!, extent)
    try {
      if (this.stopped) return
      const texture = relief ? this.reliefTarget() : this.texture
      this.device.queue.copyExternalImageToTexture(
        { source: image, origin: [offset, offset] },
        { texture, origin: [0, 0, layer] },
        [side, side],
      )
      this.mipmaps(layer, 1, 0, texture)
      if (relief) this.reliefReady |= 1 << layer
      else this.mask |= 1 << layer
    } finally {
      image.close()
    }
  }
  private async step(index: number) {
    try {
      if (index === cliffIndex) await this.loadShore('cliff')
      else if (index === gorgeIndex) await this.loadShore('gorge')
      else if (index >= firstMineral) await this.loadMineral(index - firstMineral)
      else if (index === hempIndex) await this.loadHemp()
      else await this.loadLayer(index)
      // The smallest atlas decodes serially. Its twelve 512² base layers
      // together occupy 12 MiB, less than one desktop upload. Fence them
      // together or slow GPUs wait for an entire scene draw between layers.
      // Optional layers still have individual lifetimes and redraws.
      const smallBase = this.texture.width === 512 && index < terrainLayers
      if (!smallBase || this.baseCount + 1 === terrainLayers) await this.device.queue.onSubmittedWorkDone()
      if (this.stopped) return
    } catch (error) {
      if (!this.stopped) {
        const fallback =
          index >= firstMineral
            ? 'Keeping procedural stone'
            : index === hempIndex
              ? 'Keeping procedural hemp'
              : index >= layers.length
                ? 'Keeping plain masonry'
                : 'Keeping preview texture'
        console.warn(fallback, index, error)
        if (!this.failed.has(index)) {
          this.failed.add(index)
          this.pending.add(index)
          return
        }
        this.missing.add(index)
        if (index >= terrainLayers && index < layers.length) this.requested.delete(index)
      }
    }
    if (this.stopped) return
    if (index < terrainLayers) this.baseCount++
    if (this.detailed && index < terrainLayers && this.viewIsSmall) {
      this.viewIsSmall = false
      this.view = this.texture.createView()
      performance.mark('cascade:materials', { detail: this.mask })
    }
    if (index >= terrainLayers || this.detailed) this.redraw()
  }
  stop() {
    this.stopped = true
    this.rockSurface?.destroy()
    this.panorama?.destroy()
    this.reliefMaps?.destroy()
    this.hempMaps?.destroy()
    for (const texture of this.shores.values()) texture.destroy()
    this.shores.clear()
    for (const { texture } of this.minerals.values()) texture.destroy()
    this.minerals.clear()
  }
}

// Catch a failed allocation before building any views or dispatching mips.
// Never overlap the error scope with parallel scene setup.
export async function allocateAtlas(device: GPUDevice, maximum: MaterialSide) {
  for (const side of materialSides) {
    if (side > maximum) continue
    device.pushErrorScope('out-of-memory')
    let texture: GPUTexture
    let failure: GPUError | null
    try {
      texture = atlas(device, side)
    } finally {
      failure = await device.popErrorScope()
    }
    if (!failure) return texture
    texture.destroy()
  }
  throw Error('The GPU could not allocate the smallest texture set. Close other graphics apps and reload.')
}

export async function loadRock(
  device: GPUDevice,
  redraw: () => void,
  side: MaterialSide = 2048,
  overlap = false,
) {
  // Firefox can queue the allocation response behind unrelated shaders.
  // Decode just the starter while waiting. Keep every GPU upload outside
  // the allocation error scope, including after a fallback to a smaller atlas.
  const starterImage = overlap ? decode(starter) : undefined
  void starterImage?.catch(() => {})
  let texture: GPUTexture | undefined
  let stream: MaterialStream | undefined
  try {
    texture = await allocateAtlas(device, side)
    stream = new MaterialStream(device, texture, redraw)
    streams.set(texture, stream)
    await stream.prepare(starterImage)
    return texture
  } catch (error) {
    // Once handed over, prepare owns the bitmap even when an upload fails.
    if (!stream)
      void starterImage?.then(
        image => image.close(),
        () => {},
      )
    stream?.stop()
    texture?.destroy()
    throw error
  }
}
