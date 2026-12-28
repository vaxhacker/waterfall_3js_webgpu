// The pool reads mirror depth in place of the maps used only on land.
// Apply this list both to the layout and to each wave buffer's resources.
export function poolFrameBinding({ binding }: { binding: number }) {
  return binding !== 8 && binding !== 11 && binding !== 14
}

/** One set per pipeline plan. A preview can share these layouts with its
 * parent, but another device always builds its own. */
export function sceneLayouts(device: GPUDevice) {
  const group = (label: string, entries: GPUBindGroupLayoutEntry[]) =>
    device.createBindGroupLayout({ label, entries })
  const { FRAGMENT, VERTEX } = GPUShaderStage
  const texture = (
    binding: number,
    depth = false,
    visibility: GPUShaderStageFlags = FRAGMENT,
  ): GPUBindGroupLayoutEntry => ({
    binding,
    visibility,
    texture: { sampleType: depth ? 'depth' : 'float' },
  })
  const storage = (binding: number): GPUBindGroupLayoutEntry => ({
    binding,
    visibility: VERTEX,
    buffer: { type: 'read-only-storage' },
  })
  const view: GPUBindGroupLayoutEntry[] = [
    { binding: 0, visibility: FRAGMENT | VERTEX, buffer: {} },
    texture(1, false, FRAGMENT | VERTEX),
    { binding: 2, visibility: FRAGMENT | VERTEX, sampler: {} },
  ]
  const sunlight: GPUBindGroupLayoutEntry[] = [
    texture(3, true),
    { binding: 4, visibility: FRAGMENT, sampler: { type: 'comparison' } },
  ]
  const atlas: GPUBindGroupLayoutEntry = {
    binding: 7,
    visibility: FRAGMENT,
    texture: { sampleType: 'float', viewDimension: '2d-array' },
  }
  // Grading has eight inputs in group 1. Avoid filling all sixteen
  // fragment texture slots with unrelated geometry and surface maps.
  const postFrame = group('Post frame', [...view, ...sunlight, texture(9), texture(10)])
  // Only the sky samples the panorama. Share its group across the main
  // view, the mirror and the probe faces, leaving four slots free on land.
  const panorama = group('Panorama', [texture(8)])
  const skyFrame = group('Sky frame', [...view, atlas, texture(9)])
  const sceneFrame: GPUBindGroupLayoutEntry[] = [
    ...view,
    ...sunlight,
    storage(5),
    texture(9),
    texture(10),
    texture(11),
    texture(12),
    atlas,
    { binding: 6, visibility: FRAGMENT | VERTEX, buffer: { type: 'read-only-storage' } },
    { binding: 13, visibility: VERTEX | FRAGMENT, buffer: { type: 'read-only-storage' } },
    texture(14),
    { ...storage(15), visibility: FRAGMENT },
  ]
  const globals = group('Globals', sceneFrame)
  const poolFrame = group('Pool frame', sceneFrame.filter(poolFrameBinding))
  const probeInputs = group('Probe inputs', [storage(0), texture(2, true), storage(5)])
  // Banks and scans share the optional geology texture. The pool and grading
  // pipelines retain four spare fragment slots on a minimum device.
  const bankPhase = group('Bank phase', [
    { binding: 0, visibility: FRAGMENT, buffer: {} },
    texture(13),
    { ...atlas, binding: 14 },
    { ...atlas, binding: 15 },
    { ...atlas, binding: 16 },
  ])
  const water = group('Water', [
    storage(0),
    texture(1),
    texture(2, true),
    texture(3),
    texture(4),
    storage(5),
    texture(6, true),
    { ...storage(7), visibility: FRAGMENT },
    { binding: 8, visibility: FRAGMENT, buffer: { type: 'storage' } },
    { binding: 9, visibility: FRAGMENT, texture: { viewDimension: 'cube' } },
  ])
  const rays = group('Rays', [storage(0), storage(5)])
  const lens = group('Lens', [texture(0)])
  const poolCover = group('Pool cover', [texture(0), texture(1, true)])
  const fireMapInput = group('Fire map input', [texture(0)])
  const fireInputs = group('Fire inputs', [texture(0), texture(1, false, VERTEX), texture(2, true)])
  /** What stands behind drifting spray, so that it fades out before it. */
  const airDepth = group('Air depth', [texture(2, true)])
  const curtainInputs = group('Curtain inputs', [
    texture(0),
    { binding: 1, visibility: FRAGMENT, texture: { viewDimension: 'cube' } },
    texture(2, true),
  ])
  const sphereInputs = group('Sphere inputs', [
    texture(0),
    { binding: 1, visibility: FRAGMENT | VERTEX, buffer: {} },
    { binding: 2, visibility: FRAGMENT, texture: { viewDimension: 'cube' } },
  ])
  const bright = group('Bright', [texture(0), texture(5), texture(6), texture(7)])
  const finish = group('Finish', [
    texture(0, false, FRAGMENT | VERTEX),
    texture(1, true),
    texture(2),
    texture(3),
    texture(4),
    texture(5),
    texture(6),
    texture(7),
  ])
  // One bed of poppies: its settings and the look of each kind.
  const poppyFrame = group('Poppy frame', [{ binding: 0, visibility: FRAGMENT | VERTEX, buffer: {} }])
  const mossFrame = group('Moss frame', [
    { binding: 0, visibility: FRAGMENT | VERTEX, buffer: {} },
    { ...atlas, binding: 1 },
  ])
  const strandFrame = group('Strand frame', [
    { binding: 0, visibility: FRAGMENT | VERTEX, buffer: {} },
    { ...atlas, binding: 1 },
    storage(2),
  ])
  // A herd of deer: the joints and the look of each animal.
  const deerFrame = group('Deer frame', [{ binding: 0, visibility: FRAGMENT | VERTEX, buffer: {} }])
  // One grove of redwoods: its trees, its bark and its leaves.
  const redwoodEntries: GPUBindGroupLayoutEntry[] = [
    { binding: 0, visibility: FRAGMENT | VERTEX, buffer: {} },
    { binding: 1, visibility: FRAGMENT | VERTEX, sampler: {} },
    ...[2, 3, 4].map(binding => ({ ...atlas, binding, visibility: FRAGMENT | VERTEX })),
    texture(5, true),
  ]
  const redwoodFrame = group('Redwood frame', redwoodEntries)
  // Its passes that blend over the finished picture also read the fog in front of them.
  const redwoodHaze = group('Redwood haze', [
    ...redwoodEntries,
    { binding: 6, visibility: FRAGMENT, texture: { viewDimension: '3d' } },
    { binding: 7, visibility: FRAGMENT, sampler: {} },
  ])
  const redwoodShapes = group('Redwood shapes', [{ binding: 0, visibility: VERTEX, buffer: {} }])
  // The Christmas trees and everything on them.
  const xmasFrame = group('Xmas frame', [{ binding: 0, visibility: FRAGMENT | VERTEX, buffer: {} }])
  const sunFrame = group('Sun frame', view)

  // The base frame and the optional second group completely describe
  // layout compatibility. Effects with the same inputs can share it.
  const layouts = new Map<GPUBindGroupLayout, Map<GPUBindGroupLayout | undefined, GPUPipelineLayout>>()
  function layout(frame: GPUBindGroupLayout, extra?: GPUBindGroupLayout) {
    let family = layouts.get(frame)
    if (!family) {
      family = new Map()
      layouts.set(frame, family)
    }
    let result = family.get(extra)
    if (!result) {
      result = device.createPipelineLayout({
        label: extra ? `${frame.label} + ${extra.label}` : frame.label,
        bindGroupLayouts: extra ? [frame, extra] : [frame],
      })
      family.set(extra, result)
    }
    return result
  }

  const groups = {
    postFrame,
    panorama,
    skyFrame,
    globals,
    poolFrame,
    probeInputs,
    bankPhase,
    water,
    rays,
    lens,
    poolCover,
    fireMapInput,
    fireInputs,
    airDepth,
    curtainInputs,
    sphereInputs,
    bright,
    finish,
    poppyFrame,
    mossFrame,
    strandFrame,
    deerFrame,
    xmasFrame,
    sunFrame,
  } satisfies Record<string, GPUBindGroupLayout>
  return {
    layout,
    groups,
    redwoods: { frame: redwoodFrame, haze: redwoodHaze, shapes: redwoodShapes },
  }
}

export type SceneLayouts = ReturnType<typeof sceneLayouts>
