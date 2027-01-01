import { LIP } from '@waterfallsim/studio/scene/nappe'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { designSurface, fract, type DesignTransit } from '@waterfallsim/studio/scene/designer-flow'
import { filaments, type SheetContext } from '@waterfallsim/studio/ui/designer-filaments'
import { paintSheet, projectSheet } from '@waterfallsim/studio/ui/designer-sheet'
import type { DesignerBank } from '@waterfallsim/studio/ui/designer-programs'
import { grid, measurements } from '@waterfallsim/studio/ui/designer-survey'
import { projection, type Camera, type Projection, type Surface, type Pixel } from '@waterfallsim/studio/ui/designer-view'

export interface DesignerJob {
  settings: Settings
  bank: DesignerBank
  width: number
  height: number
  camera: Camera
  time: number
  transit: DesignTransit | undefined
  pointer: Pixel | undefined
}

const tau = 2 * Math.PI
const seed = (index: number) => fract(Math.sin(751.3 * index + 0.185) * 43758.545)
type Painter = SheetContext
type Project = Projection['project']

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

/** Draw and probe the same frame on either the visible or the worker canvas. */
export function paintDesigner(ctx: Painter, job: DesignerJob) {
  const { settings: s, bank, width, height, camera, time, transit, pointer } = job
  const surface = designSurface(s, time, transit)
  const view = projection(width, height, camera)
  const { sheet, probe } = projectSheet(surface, view, pointer)
  ctx.save()
  paintSheet(ctx, sheet, filaments)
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
  return !!probe
}
