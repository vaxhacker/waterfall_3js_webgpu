import { riverFlow } from '../../../simulation/water/discharge'
import { lipBlocked } from '../../../simulation/water/river/lip-rapids'
import { airTime, LIP } from '../../../simulation/water/falls/nappe'
import { copySettings } from '../../../simulation/core/frames'
import type { Settings } from '../../../simulation/settings/settings'
import { transportWeight } from '../../../simulation/water/falls/transit-tube'
import { designSurface, fract, type DesignTransit } from '../../../simulation/water/designer/designer-flow'
import { filaments } from './designer-filaments'
import { paintSheet, projectSheet } from './designer-sheet'
import { designerKeys, type DesignerBank } from './designer-programs'
import type { DesignerRaster } from './designer-raster'
import { grid, measurements } from './designer-survey'
import { projection, type Camera, type Projection, type Surface, type Pixel } from './designer-view'

const tau = 2 * Math.PI
const seed = (index: number) => fract(Math.sin(751.3 * index + 0.185) * 43758.545)
type Painter = CanvasRenderingContext2D
type Project = Projection['project']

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
    bank === 'Spray', ...designerKeys.map(key => s[key]),
    ...(s.lipRocks ? [lipBlocked(s), s.riverLength, s.riverWidth, s.riverGrade, s.meander] : []),
    s.region, s.riverEnabled, s.sideJets, s.freeze, s.wind, s.gasPressure, s.gravity,
    s.jetDrag, s.jetLaunch, s.jetAir, s.density, s.tension, s.viscosity,
    // Use the resolved discharge and flight for linked rivers, gates and
    // temperature-dependent syrups. A transit owns both clocks when present.
    riverFlow(s), airTime(s), transit?.stretch, transportWeight(s),
    transit?.seconds ?? time * s.fallDirection, transit?.cycles, ...(transit?.profile ?? []),
  ]
}

/** The gold wire cone remains adjustable with the valve closed. Actual
 * particles use the feed at emission time and disappear at the floor. */
function jet(ctx: Painter, s: Settings, surface: Surface, project: Project, edit: boolean) {
  if (!s.jetSpray && !edit) return
  const { release, duration, trace } = surface.cone()
  if (edit) {
    ctx.lineWidth = 1
    ctx.strokeStyle = '#ffc580c7'
    ctx.setLineDash([4, 3])
    ctx.beginPath()
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j <= 24; j++) {
        const point = trace((i * tau) / 4, 1, (duration * j) / 24)
        if (point.y > LIP) break
        const p = project(point)
        if (!j) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      }
    }
    ctx.stroke()
    ctx.setLineDash([])
  }
  const level = s.jetSpray * (1 - s.freeze / 100)
  if (!level) return
  ctx.lineWidth = 1.25
  ctx.strokeStyle = '#ffd997df'
  ctx.beginPath()
  for (let i = 0; i < level * 6; i++) {
    const age = fract(surface.seconds / duration + seed(i)) * duration
    if (surface.feed(release, age) < 0.05) continue
    const angle = i * 2.4,
      aperture = seed(i + 307)
    const point = trace(angle, aperture, age)
    if (point.y >= LIP) continue
    const a = project(point),
      b = project(trace(angle, aperture, age + 0.012))
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
  }
  ctx.stroke()
}

export function drawDesigner(
  ctx: Painter,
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
  // Freeze the inputs needed for the survey at presentation time. The
  // simulation may already have advanced when the image comes back.
  if (raster) {
    s = copySettings(s)
    if (transit) transit = { seconds: transit.seconds, cycles: transit.cycles, profile: transit.profile.slice(),
      ...(transit.stretch === undefined ? {} : { stretch: transit.stretch }) }
  }
  const surface = designSurface(s, time, transit)
  const view = projection(width, height, camera)
  const { sheet, probe } = projectSheet(surface, view, pointer)
  const present = (image?: ImageBitmap) => {
    ctx.save()
    if (image) {
      ctx.resetTransform()
      ctx.globalCompositeOperation = 'copy'
      ctx.drawImage(image, 0, 0)
    } else paintSheet(ctx, sheet, filaments)
    ctx.restore()
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    grid(ctx, view, camera)
    ctx.globalCompositeOperation = 'source-over'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    if (surface.stones.length) {
      ctx.lineWidth = 1.25
      ctx.strokeStyle = '#ffd997'
      ctx.beginPath()
      for (const stone of surface.stones) for (const line of stone) {
        line.forEach((point, i) => {
          const { x, y } = view.project(point)
          if (i) ctx.lineTo(x, y)
          else ctx.moveTo(x, y)
        })
      }
      ctx.stroke()
    }
    jet(ctx, s, surface, view.project, bank === 'Spray')
    measurements(ctx, s, view, camera, surface, probe)
    ctx.restore()
  }
  if (!raster?.submit(sheet, ctx.canvas, present)) present()
  return probe
}
