import { horizons, type Settings } from '../sim/settings'
import galaxy from '../materials/galaxy.webp'
import starter from '../materials/start.webp'
import sky0 from '../materials/sky0.webp'
import sky1 from '../materials/sky1.webp'
import sky2 from '../materials/sky2.webp'
import sky3 from '../materials/sky3.webp'
import sky4 from '../materials/sky4.webp'
import sky5 from '../materials/sky5.webp'
import jupiterWest from '../materials/jovian-0.webp'
import jupiterEast from '../materials/jovian-1.webp'
import marsWest from '../materials/mars-map-0.webp'
import marsEast from '../materials/mars-map-1.webp'
import weather from '../materials/atmosphere.webp'
import earth from '../materials/earth.webp'
import cliff from '../materials/rock_face_02.webp'
import cliffNormal from '../materials/rock_face_02-n.webp'
import stone from '../materials/rock_moss_set_01.webp'
import stoneNormal from '../materials/rock_moss_set_01-n.webp'
import fern from '../materials/fern_02.webp'
import willow from '../materials/shrub_02.webp'
import sorrel from '../materials/shrub_03.webp'
import west from '../materials/canopy-0.webp'
import east from '../materials/canopy-1.webp'
import color from '../materials/diff.webp'
import normal from '../materials/nor_gl.webp'
import arm from '../materials/arm.webp'

const layers = [
  color,
  normal,
  arm,
  cliff,
  cliffNormal,
  stone,
  stoneNormal,
  fern,
  willow,
  sorrel,
  west,
  east,
  earth,
  sky0,
  sky1,
  sky2,
  sky3,
  sky4,
  sky5,
  jupiterWest,
  jupiterEast,
  marsWest,
  marsEast,
  weather,
]

export function atlas(device: GPUDevice) {
  return device.createTexture({
    label: 'Landscape materials and forest panorama',
    size: [2048, 2048, layers.length],
    mipLevelCount: 12,
    format: 'rgba8unorm',
    usage:
      GPUTextureUsage.TEXTURE_BINDING |
      GPUTextureUsage.COPY_DST |
      GPUTextureUsage.RENDER_ATTACHMENT |
      GPUTextureUsage.STORAGE_BINDING,
  })
}

// The small atlas contains the same 24 layers as the full resolution maps.
// At 256 square the first view needs just 1/64th of their base pixels.
const baseLevel = 3
const tile = 2048 >> baseLevel
const terrainLayers = 12
const streams = new WeakMap<GPUTexture, MaterialStream>()

export function streamedMaps(maps: GPUTexture) {
  return streams.get(maps)
}

async function decode(src: string, resize = false) {
  const image = new Image()
  image.decoding = 'async'
  image.src = src
  const limit = window.setTimeout(() => {
    image.removeAttribute('src')
  }, 15000)
  try {
    await image.decode()
  } finally {
    clearTimeout(limit)
  }
  return createImageBitmap(image, {
    premultiplyAlpha: 'none',
    ...(resize && image.naturalHeight !== 2048
      ? { resizeHeight: 2048, resizeWidth: 2048, resizeQuality: 'high' }
      : {}),
  })
}

// Downsample on the GPU. Each invocation covers four adjacent texels.
// Weight transparent leaf edges by coverage to keep a dark matte out.
const mipCode = `
 @group(0) @binding(0) var source:texture_2d_array<f32>;
 @group(0) @binding(1) var dest:texture_storage_2d_array<rgba8unorm,write>;
 @compute @workgroup_size(8,8)
 fn mip(@builtin(global_invocation_id) id:vec3u){
   if(any(id.xy>=textureDimensions(dest))){return;}
   let p=vec2i(id.xy)*2;
   let layer=i32(id.z);
   let a=textureLoad(source,p,layer,0);
   let b=textureLoad(source,p+vec2i(1,0),layer,0);
   let c=textureLoad(source,p+vec2i(0,1),layer,0);
   let d=textureLoad(source,p+vec2i(1,1),layer,0);
   let w=a.a+b.a+c.a+d.a;
   let rgb=(a.rgb*a.a+b.rgb*b.a+c.rgb*c.a+d.rgb*d.a)/max(.0001,w);
   textureStore(dest,vec2i(id.xy),layer,vec4f(rgb,w*.25));
 }`

export class MaterialStream {
  private readonly pipeline: GPUComputePipeline
  private readonly pending = new Set<number>()
  private readonly requested = new Set<number>()
  private readonly failed = new Set<number>()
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
    this.view = texture.createView({ baseMipLevel: baseLevel })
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
      const n = Math.ceil((texture.width >> i) / 8)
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
      pass.dispatchWorkgroups(n, Math.ceil((texture.height >> i) / 8), count)
      input = output
    }
    pass.end()
    this.device.queue.submit([cmd.finish()])
  }
  async prepare() {
    const sheet = await decode(starter)
    try {
      if (this.stopped) return
      for (let z = 0; z < layers.length; z++) {
        this.device.queue.copyExternalImageToTexture(
          { source: sheet, origin: [(z % 6) * tile, Math.floor(z / 6) * tile] },
          { texture: this.texture, origin: [0, 0, z], mipLevel: baseLevel },
          [tile, tile],
        )
      }
      this.mipmaps(0, layers.length, baseLevel)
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
  galaxyView?: GPUTextureView
  private panorama: GPUTexture | undefined
  private loadingGalaxy = false
  private async loadGalaxy() {
    this.loadingGalaxy = true
    try {
      const image = await decode(galaxy)
      try {
        if (this.stopped) return
        const texture = this.device.createTexture({
          label: 'Milky Way 8K',
          size: [image.width, image.height],
          format: 'rgba8unorm',
          mipLevelCount: 13,
          usage:
            GPUTextureUsage.TEXTURE_BINDING |
            GPUTextureUsage.STORAGE_BINDING |
            GPUTextureUsage.COPY_DST |
            GPUTextureUsage.RENDER_ATTACHMENT,
        })
        this.panorama = texture
        this.device.queue.copyExternalImageToTexture({ source: image }, { texture }, [
          image.width,
          image.height,
        ])
        this.mipmaps(0, 1, 0, texture)
        this.galaxyView = texture.createView()
        this.redraw()
      } finally {
        image.close()
      }
    } catch {
      console.warn('Keeping procedural stars. Panorama unavailable.')
    } finally {
      this.loadingGalaxy = false
    }
  }
  request(s: Settings) {
    const planet = s.planet ? s.planetType : '',
      moon = s.moon ? s.moonType : ''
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
    while (!this.stopped && (this.loadingGalaxy || this.running || this.pending.size)) {
      signal.throwIfAborted()
      await new Promise((resolve) => setTimeout(resolve, 25))
    }
    signal.throwIfAborted()
  }
  // Let browser decodes overlap earlier GPU work. Keep at most three 16 MiB
  // layers in flight, including any uploads waiting for a busy GPU queue.
  private pump() {
    while (!this.stopped && this.running < 3 && this.pending.size) {
      const index = this.pending.values().next().value!
      this.pending.delete(index)
      this.running++
      void this.step(index).finally(() => {
        this.running--
        this.pump()
      })
    }
  }
  private async step(index: number) {
    try {
      const image = await decode(layers[index]!, true)
      try {
        if (this.stopped) return
        this.device.queue.copyExternalImageToTexture(
          { source: image },
          { texture: this.texture, origin: [0, 0, index] },
          [2048, 2048],
        )
        this.mipmaps(index, 1, 0)
        this.mask |= 1 << index
      } finally {
        image.close()
      }
      await this.device.queue.onSubmittedWorkDone()
      if (this.stopped) return
    } catch (error) {
      if (!this.stopped) {
        console.warn('Keeping preview texture', index, error)
        if (!this.failed.has(index)) {
          this.failed.add(index)
          this.pending.add(index)
          return
        } else if (index >= terrainLayers) this.requested.delete(index)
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
    this.panorama?.destroy()
  }
}

export async function loadRock(device: GPUDevice, redraw: () => void) {
  const texture = atlas(device)
  const stream = new MaterialStream(device, texture, redraw)
  streams.set(texture, stream)
  await stream.prepare()
  return texture
}
