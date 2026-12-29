import type { Matrix4 } from 'three'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import type { GeometryScale } from '@waterfallsim/studio/scene/geometry-detail'
import type { LandPart } from '@waterfallsim/studio/scene/land-parts'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { drawBankRanges } from '@waterfallsim/studio/graphics/bank-draw'
import { BankView, bankFill } from '@waterfallsim/studio/graphics/bank-visibility'
import { ordinary, type Variant } from '@waterfallsim/studio/graphics/coverage'
import type { Field } from '@waterfallsim/studio/graphics/field'
import type { IceConeDraw } from '@waterfallsim/studio/graphics/ice-cone'
import type { LipStones } from '@waterfallsim/studio/graphics/lip-rapids'
import type { MossCoat } from '@waterfallsim/studio/graphics/moss-coat'
import type { PlacedStones } from '@waterfallsim/studio/graphics/placed-rocks'
import type { LandscapeData } from '@waterfallsim/studio/graphics/preparation'
import type { RenderAssets } from '@waterfallsim/studio/graphics/render-assets'
import type { QualityLevel } from '@waterfallsim/studio/graphics/render-quality'
import type { RockSlide } from '@waterfallsim/studio/graphics/rock-slide'
import { linearProjection } from '@waterfallsim/studio/graphics/scan-visibility'
import type { TreeRootDraw } from '@waterfallsim/studio/graphics/tree-root-draw'

/** The light, probe and camera passes share exactly the geometry that
 * is ready for this frame. A warming optional mesh stays out of all three. */
export interface GroundMeshes {
  stone: GPUBuffer
  architecture: LandscapeData['architecture']
  hemp: LandscapeData['hemp']
  count: number
  density: number
  field: Field
  stones: PlacedStones | undefined
  slide: RockSlide | undefined
  lipStones: LipStones | undefined
  treeRoots: TreeRootDraw | undefined
  iceCone: IceConeDraw | undefined
}

interface TerrainFrame {
  s: Settings
  camera: CameraRig
  quality: QualityLevel
  miniature: boolean
  geometry: GeometryScale
  solidCount: number
  banks: [BankView, BankView, ...BankView[]]
  parts: readonly LandPart[]
  scanned: GPURenderPipeline
  flooded: boolean
  drySlide: boolean
  parted: boolean
  mirrorScans: 'reflection' | 'all'
  drawBanks: (
    pass: GPURenderPassEncoder,
    limit: number,
    density: number,
    depthOnly: boolean,
    variant: Variant,
    hidden?: readonly number[],
  ) => void
  floor: ((pass: GPURenderPassEncoder, variant: Variant) => void) | undefined
}

type View = 0 | 1
type Pass = GPURenderPassEncoder

export function prepareTerrain(assets: RenderAssets, ground: GroundMeshes, frame: TerrainFrame) {
  const { pipelines: p } = assets
  const { stone, architecture, field, stones, slide, treeRoots, iceCone, lipStones, count, density } = ground
  const { s, camera, banks, solidCount, scanned, mirrorScans, drawBanks, geometry } = frame
  const cinema = geometry.cinematic

  // Keep the pipeline access lazy. Most scenes have no placed boulders.
  function solids(
    pass: Pass,
    mode: 'view' | 'probe',
    variant: Variant,
    close?: ReturnType<PlacedStones['close']>,
  ) {
    if (stones?.any) {
      stones.draw(pass, variant(frame.flooded ? p.floodPlacedStone : p.placedStone), close)
      if (mode === 'view' && frame.parted) stones.draw(pass, variant(p.rockWater), close)
    }
    if (slide) {
      pass.setBindGroup(1, assets.bankPass())
      slide.drawStone(pass, variant(p.bank(frame.drySlide ? 'slideStone' : 'floodSlideStone', frame.parts)))
    }
    treeRoots?.draw(pass, p, variant)
    iceCone?.draw(
      pass,
      () => variant(p.icicles),
      () => variant(p.iceGround),
      () => variant(p.iceShell),
    )
  }

  function probe(pass: Pass, variant: Variant, vp: Matrix4, face: number) {
    pass.setVertexBuffer(0, stone)
    // Leave the two camera caches intact while the probe rotates.
    const slot = 2 + face
    banks[slot] ??= new BankView(true)
    const hidden = banks[slot].project(architecture.bounds, s, vp)
    drawBanks(pass, count, density, false, variant, hidden)
    const scan = variant(scanned)
    field.draw(pass, scan, s.foliage, field.project(s, vp, true, face), mirrorScans)
    lipStones?.draw(pass, scan)
    solids(pass, 'probe', ordinary)
  }

  function draw(pass: Pass, variant: Variant, index: View, vp: Matrix4, pixels: number, height: number) {
    pass.setVertexBuffer(0, stone)
    // Prime the bed and ridge before the foreground when the view can
    // afford it. The mirror gets its own occluders and budget (reviews/LOW-GPU.md).
    const bank = banks[index]
    const { fov, position } = camera.camera
    const fill = frame.miniature ? 'skip' : bankFill(frame.quality, pixels, solidCount, fov)
    const hidden = bank.project(architecture.bounds, s, vp, fill === 'foreground')
    if (fill !== 'skip') drawBanks(pass, solidCount, density, true, variant, bank.depthGaps)
    drawBanks(pass, count, density, false, variant, hidden)
    if (!index) frame.floor?.(pass, variant)

    const perMeter = height / (2 * Math.tan((fov * Math.PI) / 360))
    const detailScale = index ? 0 : geometry.projected
    const finePixels = linearProjection(s) ? perMeter * detailScale : 0
    const close = stones?.close(position, finePixels, cinema?.rocks)
    const projected = field.project(s, vp, !!index, undefined, finePixels, cinema?.vegetation, cinema?.rocks)
    const scan = variant(scanned)
    const mode = index ? mirrorScans : 'all'
    field.draw(pass, scan, s.foliage, projected, mode)
    lipStones?.draw(pass, scan)
    solids(pass, 'view', variant, close)
    const plantPixels = perMeter * (detailScale || 1) * (index ? 1 : 1 + 0.5 * (cinema?.vegetation ?? 0))
    return { index, variant, hidden, close, projected, perMeter, plantPixels, finePixels }
  }

  /** Moss blends over the sky. Reuse the exact selection that wrote depth
   * before the sky, including the camera's choice of close-up rock meshes. */
  function coat(pass: Pass, view: ReturnType<typeof draw>, moss: MossCoat, stands: boolean) {
    const { index, variant, hidden, close, projected } = view
    moss.bind(pass, index)
    for (const plant of moss.plants) {
      pass.setVertexBuffer(0, stone)
      pass.setPipeline(variant(p.coat(plant, slide ? 'Beside' : 'Bank')))
      const first = drawBankRanges(pass, hidden, 'gaps')
      // A second layer lines the gaps between raised faces. The mirror
      // is too soft to show them.
      const layers = plant === 'moss' && !index ? 2 : 1
      if (first < solidCount) pass.draw(solidCount - first, layers, first)
      const scan = variant(p.coat(plant, 'Scan'))
      field.draw(pass, scan, false, projected, index ? mirrorScans : 'all')
      stones?.draw(pass, scan, close)
      treeRoots?.drawCoat(pass, p, plant, variant)
      slide?.drawStone(pass, variant(p.coat(plant, 'Slide')), layers)
    }
    if (stands) moss.drawStrands(pass, () => variant(p.mossStrands), index)
  }

  return { probe, draw, coat }
}
