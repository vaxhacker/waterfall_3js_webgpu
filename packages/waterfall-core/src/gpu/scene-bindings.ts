import type { CoverageTextures } from '@waterfallsim/studio/graphics/coverage'
import type { ScenePipelines } from '@waterfallsim/studio/graphics/pipelines'
import type { Targets } from '@waterfallsim/studio/graphics/render-targets'
import { sceneAttachments } from '@waterfallsim/studio/graphics/scene-attachments'
import { poolFrameBinding } from '@waterfallsim/studio/graphics/scene-layouts'

export type CameraBuffers = [scene: GPUBuffer, mirror: GPUBuffer]
export type SharedResources = [
  noise: GPUTextureView,
  linear: GPUSampler,
  shadow: GPUTextureView,
  compare: GPUSampler,
  bodies: GPUBufferBinding,
]

/** One default view for the lifetime of each texture. Mip and cube views
 * have their own descriptors and stay with the passes that need them. */
export function textureViews() {
  const views = new WeakMap<GPUTexture, GPUTextureView>()
  return (texture: GPUTexture) => {
    let view = views.get(texture)
    if (!view) {
      view = texture.createView()
      views.set(texture, view)
    }
    return view
  }
}

/** Dense layouts use the resource index as the binding number. */
export function bindGroup(device: GPUDevice, layout: GPUBindGroupLayout, resources: GPUBindingResource[]) {
  return device.createBindGroup({
    layout,
    entries: resources.map((resource, binding) => ({ resource, binding })),
  })
}

/** Stable across scene edits and resizes. The shadow slot can change when
 * quality changes, so its texture is also part of the key below. */
export interface BindingContext {
  device: GPUDevice
  p: ScenePipelines
  uniforms: CameraBuffers
  shared: SharedResources
  bed: GPUBuffer
  unusedHistory: GPUBuffer
  fallbackCube: GPUTextureView
  fallbackDepth: GPUTextureView
  view: ReturnType<typeof textureViews>
}

/** Every resource that can change inside a renderer. Bindings for wave
 * buffers and the local cube have smaller, independent caches below. */
interface SceneInputs {
  rt: Targets
  atlas: GPUTextureView
  galaxy: GPUTextureView
  dye: GPUTextureView
  destination: GPUTexture
  world: GPUTexture | undefined
  patterns: GPUTextureView | undefined
  masks: CoverageTextures | undefined
  history: GPUTexture | undefined
  spray: GPUBuffer | undefined
  shadow: GPUTexture
  bankLight: GPUTexture
  contact: GPUBuffer
  sunMap: GPUTexture | undefined
}

function sameInputs<T extends object>(previous: T, current: T) {
  for (const key in current) if (previous[key] !== current[key]) return false
  return true
}

export function cameraEntries({ uniforms, shared }: BindingContext, index: 0 | 1) {
  return [
    { binding: 0, resource: { buffer: uniforms[index] } },
    { binding: 1, resource: shared[0] },
    { binding: 2, resource: shared[1] },
  ]
}

function skyBindings(context: BindingContext, { rt, atlas, galaxy }: SceneInputs) {
  const { device, p } = context
  const views = Array.from({ length: rt.radiance.mipLevelCount }, (_, baseMipLevel) =>
    rt.radiance.createView({ baseMipLevel, mipLevelCount: 1 }),
  )
  const panorama = device.createBindGroup({
    layout: p.panorama,
    entries: [{ binding: 8, resource: galaxy }],
  })
  const levels = views.map((view, i) => ({
    view,
    inputs: device.createBindGroup({
      label: i ? `Sky filter level ${i}` : 'Sky capture',
      layout: p.skyFrame,
      entries: [
        ...cameraEntries(context, 0),
        { binding: 7, resource: atlas },
        // Capture binds a spare 2D view. Filtering reads only the preceding
        // mip so the pass cannot sample its own attachment.
        { binding: 9, resource: views[i - 1] ?? galaxy },
      ],
    }),
  }))
  return { levels, panorama, key: '' }
}

function postBindings(context: BindingContext, inputs: SceneInputs) {
  const { device, p, shared, view } = context
  const { rt, galaxy, world, destination, history, masks } = inputs
  const opaque = view(rt.opaque),
    depth = view(rt.depth),
    color = view(rt.color)
  const glow = view(rt.glow),
    incoming = view(destination)
  const trails = history ? view(history) : glow
  const dry = masks ? view(masks.dry) : galaxy
  const wet = masks ? view(masks.wet) : galaxy
  const matte = masks?.matte ? view(masks.matte) : galaxy
  const postView = (index: 0 | 1) =>
    device.createBindGroup({
      layout: p.postFrame,
      entries: [
        ...cameraEntries(context, index),
        { binding: 3, resource: shared[2] },
        { binding: 4, resource: shared[3] },
        { binding: 9, resource: view(rt.radiance) },
        { binding: 10, resource: world ? view(world) : galaxy },
      ],
    })
  const finish = (from: GPUTextureView, to: GPUTextureView, previous: GPUTextureView) =>
    bindGroup(device, p.finish, [from, depth, glow, to, previous, dry, wet, matte])

  // A video return texture can survive thousands of frames. Its input
  // alternates between the pool and opaque targets as effects toggle.
  const poolVideo = new WeakMap<GPUTexture, GPUBindGroup>()
  const opaqueVideo = new WeakMap<GPUTexture, GPUBindGroup>()
  function processor(fromColor: boolean, memory = rt.glow) {
    const cache = fromColor ? poolVideo : opaqueVideo
    let group = cache.get(memory)
    if (!group) {
      group = finish(fromColor ? color : opaque, incoming, view(memory))
      cache.set(memory, group)
    }
    return group
  }

  return {
    post: postView(0),
    mirrorPost: postView(1),
    columnDepth: bindGroup(device, p.poolCover, [opaque, view(rt.mirrorZ)]),
    columnLayer: bindGroup(device, p.poolCover, [glow, view(rt.mirrorZ)]),
    shutter: history ? finish(color, trails, glow) : undefined,
    lens: bindGroup(device, p.lens, [opaque]),
    poolCover: bindGroup(device, p.poolCover, [opaque, depth]),
    horizontalGlow: bindGroup(device, p.lens, [glow]),
    verticalGlow: bindGroup(device, p.poolCover, [
      rt.horizontalGlow ? view(rt.horizontalGlow) : color,
      depth,
    ]),
    bright: device.createBindGroup({
      layout: p.bright,
      entries: [
        { binding: 0, resource: color },
        { binding: 5, resource: dry },
        { binding: 6, resource: wet },
        { binding: 7, resource: matte },
      ],
    }),
    processor,
    finish: finish(color, incoming, trails),
    display: finish(opaque, incoming, trails),
  }
}

/** A separate group for each side of the wave grid. The light survey and
 * water history can be rebuilt after the grid has already been bound. */
function waveBindings(context: BindingContext, inputs: SceneInputs, buffer: GPUBuffer) {
  const { device, p, uniforms, shared, bed, unusedHistory, view } = context
  const { rt, atlas, galaxy, world, patterns, dye, contact, bankLight, spray, sunMap } = inputs
  const [noise, linear, shadow, compare, bodies] = shared
  const depth = view(rt.depth)
  function resources(uniform: GPUBuffer, shade = shadow) {
    const entries: GPUBindingResource[] = [
      { buffer: uniform },
      noise,
      linear,
      shade,
      compare,
      bodies,
      { buffer },
      atlas,
      galaxy,
      view(rt.radiance),
      world ? view(world) : galaxy,
      patterns ?? galaxy,
      dye,
      { buffer: contact },
      view(bankLight),
      { buffer: spray ?? bed },
    ]
    return entries.map((resource, binding) => ({ resource, binding }))
  }

  const bindShaded = (uniform: GPUBuffer, shade?: GPUTextureView) =>
    device.createBindGroup({
      layout: p.globals,
      entries: resources(uniform, shade).filter(({ binding }) => binding !== 8),
    })
  // Callers map lists of cameras. Keep the index out of the shadow slot.
  const bindView = (uniform: GPUBuffer) => bindShaded(uniform)
  let pool: { cube: GPUTextureView; grid: GPUBuffer; memory: GPUBuffer; group: GPUBindGroup } | undefined
  function water(cube: GPUTextureView, grid = bed, memory = unusedHistory) {
    if (pool?.cube === cube && pool.grid === grid && pool.memory === memory) return pool.group
    const group = bindGroup(device, p.water, [
      { buffer },
      view(rt.opaque),
      depth,
      view(rt.mirror),
      view(sunMap ?? rt.glow),
      { buffer: bed },
      view(rt.mirrorZ),
      { buffer: grid },
      { buffer: memory },
      cube,
    ])
    pool = { cube, grid, memory, group }
    return group
  }

  return {
    bindView,
    bindShaded,
    water,
    globals: [bindView(uniforms[0]), bindView(uniforms[1])] as const,
    poolFrame: device.createBindGroup({
      layout: p.poolFrame,
      entries: resources(uniforms[0]).filter(poolFrameBinding),
    }),
    probeInputs: device.createBindGroup({
      layout: p.probeInputs,
      entries: [
        { binding: 0, resource: { buffer } },
        { binding: 2, resource: depth },
        { binding: 5, resource: { buffer: bed } },
      ],
    }),
  }
}

function sceneBindings(context: BindingContext, inputs: SceneInputs, sky: ReturnType<typeof skyBindings>) {
  const { device, p, uniforms, shared, view, fallbackCube, fallbackDepth } = context
  const { rt, atlas, shadow } = inputs
  const waves = new WeakMap<GPUBuffer, ReturnType<typeof waveBindings>>()
  const reflections = new WeakMap<GPUTextureView, GPUBindGroup>()
  const traced = new WeakMap<GPUTextureView, GPUBindGroup>()
  const color = view(rt.color)
  return {
    inputs,
    rt,
    attachments: sceneAttachments(rt, inputs.masks, view),
    sky,
    frozen: undefined as { batch: symbol; time: number; waves: GPUBuffer; mask: number } | undefined,
    ...postBindings(context, inputs),
    scan:
      shadow.width > 1
        ? device.createBindGroup({
            layout: p.scanShadow.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: { buffer: uniforms[0] } },
              { binding: 2, resource: shared[1] },
              { binding: 7, resource: atlas },
            ],
          })
        : undefined,
    // The reflection camera must never read its own attachment.
    curtain: bindGroup(device, p.curtainInputs, [color, fallbackCube, fallbackDepth]),
    curtainFor(cube: GPUTextureView, solid?: GPUTexture) {
      const cache = solid ? traced : reflections
      let group = cache.get(cube)
      if (!group) {
        const behind = solid ? view(solid) : fallbackDepth
        group = bindGroup(device, p.curtainInputs, [color, cube, behind])
        cache.set(cube, group)
      }
      return group
    },
    forGrid(buffer: GPUBuffer) {
      let groups = waves.get(buffer)
      if (!groups) {
        groups = waveBindings(context, inputs, buffer)
        waves.set(buffer, groups)
      }
      return groups
    },
  }
}

export type SceneBindings = ReturnType<typeof sceneBindings>

/** Changing a mirror, mask or transition destination must not invalidate
 * the six sky attachments when the radiance map and its sources survive. */
export function bindingsFor(context: BindingContext, inputs: SceneInputs, previous?: SceneBindings) {
  if (previous && sameInputs(previous.inputs, inputs)) return previous
  const sky =
    previous &&
    previous.rt.radiance === inputs.rt.radiance &&
    previous.inputs.atlas === inputs.atlas &&
    previous.inputs.galaxy === inputs.galaxy
      ? previous.sky
      : skyBindings(context, inputs)
  return sceneBindings(context, inputs, sky)
}
