import type { Settings } from '@waterfallsim/studio/scene/settings'
import { gridSizes, type QualityLevel } from '@waterfallsim/studio/graphics/render-quality'
import { allocateTogether, type ResourceGroup } from '@waterfallsim/studio/graphics/resources'
import { DEPTH, FLOAT } from '@waterfallsim/studio/graphics/vertex-layouts'

// Binding 3 always requires a depth view. Disabled shadows never sample it.
// Low budgets a ninth as many texels for both the live map and its cached bed.
export function shadowSide(s: Pick<Settings, 'shadows' | 'quality'>, miniature: boolean) {
  if (!s.shadows) return 1
  if (miniature) return 768
  return s.quality === 'Low' ? 1024 : 3072
}

export function shadowMap(device: GPUDevice, side: number) {
  return device.createTexture({
    label: 'Sun shadow depth',
    size: [side, side],
    format: DEPTH,
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  })
}

function reflections(group: ResourceGroup, device: GPUDevice, width: number, height: number) {
  const make = (label: string, format: GPUTextureFormat) =>
    group.add(
      device.createTexture({
        label,
        format,
        size: [width, height],
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      }),
    )
  return { mirror: make('Reflection', FLOAT), mirrorZ: make('Reflection depth', DEPTH) }
}

/** The depth of the solid scene alone, for falls that test their skins against it. */
export const solidDepth = (device: GPUDevice, width: number, height: number) =>
  device.createTexture({
    label: 'Depth behind the falls',
    format: DEPTH,
    size: [width, height],
    usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
  })

export type Targets = ReturnType<typeof allocate> & { solid?: GPUTexture; horizontalGlow?: GPUTexture }
function allocate(
  group: ResourceGroup,
  device: GPUDevice,
  w: number,
  h: number,
  quality: QualityLevel,
  mw: number,
  mh: number,
) {
  function make(label: string, format: GPUTextureFormat, divisor = 1, extra = 0) {
    return group.add(
      device.createTexture({
        label,
        format,
        size: [Math.ceil(w / divisor), Math.ceil(h / divisor)],
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | extra,
      }),
    )
  }
  const mapWidth = w < 400 ? 128 : gridSizes[quality].sky
  return {
    radiance: group.add(
      device.createTexture({
        label: 'Sky radiance and reflection roughness',
        size: [mapWidth, mapWidth / 2],
        mipLevelCount: 6,
        format: FLOAT,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      }),
    ),
    opaque: make('Bed', FLOAT, 1, GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST),
    depth: make('Depth', DEPTH, 1, GPUTextureUsage.COPY_SRC),
    color: make('Pool', FLOAT, 1, GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC),
    ...reflections(group, device, mw, mh),
    glow: make('Bloom', FLOAT, 4),
  }
}

interface FrameSize {
  width: number
  height: number
  quality: QualityLevel
  reflect: boolean
  photo: boolean
  halfReflections: boolean
  rayScale: number
  scatter: boolean
}

/** Owns the transient attachments of one view. A new object invalidates
 * bindings even when only the mirror or the second bloom pass changes. */
export class RenderTargets {
  private images?: Targets
  private level = -1

  get current() {
    return this.images
  }
  get quality() {
    return this.level
  }

  prepare(device: GPUDevice, size: FrameSize) {
    const { width, height, quality, reflect, photo, halfReflections, rayScale, scatter } = size
    // Ultra reflects at full size. A photo ignores the half-size preference.
    const full = quality === 2 && (photo || !halfReflections)
    const divisor = Math.max(quality === 0 ? 3 : full ? 1 : 2, Math.max(width, height) / 3840)
    const mw = reflect ? Math.ceil((width * rayScale) / divisor) : 1
    const mh = reflect ? Math.ceil((height * rayScale) / divisor) : 1
    let images = this.images
    if (!images || images.color.width !== width || images.color.height !== height || this.level !== quality) {
      this.release()
      images = allocateTogether(group => allocate(group, device, width, height, quality, mw, mh))
      this.level = quality
    } else if (images.mirror.width !== mw || images.mirror.height !== mh) {
      // An inactive mirror still needs a binding. A black texel prevents a
      // previous scene's highlights from leaking into the next one.
      // Replace the pair together. A failed depth allocation must not leave
      // destroyed textures in a set that still matches the old dimensions.
      const next = allocateTogether(group => reflections(group, device, mw, mh))
      images.mirror.destroy()
      images.mirrorZ.destroy()
      images = { ...images, ...next }
    }
    // Retain the complete base set even if the optional blur cannot be added.
    this.images = images
    if (scatter && !images.horizontalGlow) {
      const horizontalGlow = device.createTexture({
        label: 'Horizontal bloom',
        format: FLOAT,
        size: [images.glow.width, images.glow.height],
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      })
      this.images = { ...images, horizontalGlow }
    }
    return this.images
  }

  /** Transfer only the larger set. History, waves and shadows stay with
   * their own scenes. The next frame checks size and quality again. */
  take(previous: RenderTargets) {
    const incoming = previous.images
    if (!incoming) return false
    const current = this.images
    if (current && incoming.color.width * incoming.color.height <= current.color.width * current.color.height)
      return false
    this.release()
    this.images = incoming
    this.level = previous.level
    delete previous.images
    previous.level = -1
    return true
  }

  release() {
    if (!this.images) return
    for (const image of Object.values(this.images)) image.destroy()
    delete this.images
    this.level = -1
  }
}
