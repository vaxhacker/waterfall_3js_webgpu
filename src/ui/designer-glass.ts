import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { transportWeight } from '@waterfallsim/studio/scene/transit-tube'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { DesignTransit } from '@waterfallsim/studio/scene/designer-flow'
import { paintDesigner, type DesignerJob } from '@waterfallsim/studio/ui/designer-paint'
import { designerKeys, type DesignerBank } from '@waterfallsim/studio/ui/designer-programs'
import type { DesignerRaster } from '@waterfallsim/studio/ui/designer-raster'
import type { Camera, Pixel } from '@waterfallsim/studio/ui/designer-view'

// Both the worker snapshot and change detection follow this same list.
// Copy the physical controls, never a whole scene with its mixer and routes.
const physical = [
  ...designerKeys.filter(key => key !== 'flow' && key !== 'fallDelay'),
  'space', 'pattern', 'region', 'cityBasin', 'citySluice', 'machineCut', 'hardFloor', 'terrainSeed',
  'hallBays', 'hallBypass', 'hallCut', 'resortEnabled', 'resortReplace',
  'sideJets', 'depth', 'meander', 'riverEnabled', 'riverWidth', 'riverLength',
  'riverGrade', 'riverDepth', 'freeze', 'wind', 'gasPressure', 'gravity', 'jetAir', 'jetDrag',
  'jetLaunch', 'density', 'tension', 'viscosity', 'fluidity', 'temperature', 'syrupHeat', 'syrupResistance',
  'liquid', 'liquidB', 'liquidC', 'liquidD', 'liquidMix', 'mixBias', 'mixDoseC', 'mixDoseD', 'timeScale',
  'surgeKind', 'realHeight', 'realPace', 'realClumps', 'realLight', 'realSurges',
] as const satisfies readonly (keyof Settings)[]

// The simulation can hold the water still while its clock, audio and
// unrelated controls continue to advance. Compare the physical inputs
// because both the live controls and transit strip change in place.
export function designerFrame(
  s: Settings,
  bank: DesignerBank,
  width: number,
  height: number,
  camera: Camera,
  time: number,
  transit?: DesignTransit,
  pointer?: Pixel,
) {
  return [
    width, height, camera.yaw, camera.pitch, camera.x, camera.y, camera.zoom, pointer?.x, pointer?.y,
    bank === 'Spray', ...physical.map(key => s[key]), riverFlow(s), transportWeight(s), transit?.stretch,
    transit?.seconds ?? time * s.fallDirection, transit?.cycles, ...(transit?.profile ?? []),
  ]
}

export function drawDesigner(
  ctx: CanvasRenderingContext2D,
  s: Settings,
  bank: DesignerBank,
  width: number,
  height: number,
  camera: Camera,
  time: number,
  transit?: DesignTransit,
  pointer?: Pixel,
  raster?: DesignerRaster,
) {
  const job: DesignerJob = { settings: s, bank, width, height, camera, time, transit, pointer }
  if (raster) {
    // The gate meter belongs to the live simulation and cannot cross the
    // worker boundary. Send its actual flow and delay as a direct feed.
    // A linked river must not multiply the measured discharge a second time.
    const settings: Record<string, unknown> = {
      flow: riverFlow(s), fallDelay: transportWeight(s), riverLinked: false, worksEnabled: false,
    }
    for (const key of physical) settings[key] = s[key]
    // Only the live strip crosses the boundary. postMessage snapshots the
    // typed array without detaching it from the simulation.
    const strip = transit && { seconds: transit.seconds, cycles: transit.cycles, profile: transit.profile,
      ...(transit.stretch === undefined ? {} : { stretch: transit.stretch }) }
    if (raster.submit({ ...job, settings: settings as Settings, transit: strip }, ctx.canvas, (image, probing) => {
      ctx.save()
      ctx.resetTransform()
      ctx.globalCompositeOperation = 'copy'
      ctx.drawImage(image, 0, 0)
      ctx.restore()
      ctx.canvas.toggleAttribute('data-probing', probing)
    })) return
  }
  return paintDesigner(ctx, job)
}
