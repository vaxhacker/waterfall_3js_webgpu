import { pinLegs, surveyFor } from '@waterfallsim/donut/math/pins'
import type { OverlayData } from '@waterfallsim/donut/surface/overlay'
import { arcRoute } from '@waterfallsim/donut/survey'
import { contourQuantity } from '@waterfallsim/donut/math/analyse'
import { fmtCoord, fmtPair, joinFailures, measurePath, measureWalk } from '@waterfallsim/donut/math'
import { markSet } from '@waterfallsim/donut/math/marks'
import { readPoint, sample, sceneShape, transition, type Scene } from '@waterfallsim/donut/scene'
import { ShapeEngine, type EngineState, type TipRow3 } from '@waterfallsim/donut/surface/engine'

/** Use continuous UV paths. The engine wraps them on the displayed mesh, including relief. */
export function pinOverlay(s: Scene, selected?: number): OverlayData | null {
  const board = surveyFor(s)
  if (!board.pins.length || board.display==='hidden') return null
  const sh = sceneShape(s)
  const legs = board.display==='route' ? pinLegs(board) : []
  return {
    family:sh.family, hideKey:true, dotNames:['Selected','Pin'],
    dots:board.pins.map(p => ({ ...p,name:String(p.id),big:p.id===selected })),
    styles:legs.map(({a}) => ({name:String(a.id),colour:a.color,width:3})),
    lines:legs.map(({a,b},style) => ({
      style,path:measurePath(sh,'between',a,b,s.loop,s.loopSize,128).points,
    })),
  }
}

/** Renderer only. Camera gestures belong to the host’s viewfinder. */
export class DonutRenderer {
  readonly engine: ShapeEngine
  private previous?: Scene
  private selection: number | null | undefined
  private field?: Pick<EngineState, 'fails' | 'marks'>
  constructor(host: HTMLElement, layer: HTMLElement) {
    this.engine = new ShapeEngine(host, layer, false)
  }
  /** Pass null to suppress the pins on a background comparison layer. */
  draw(s: Scene, selected?: number | null) {
    const e = this.engine
    const p = this.previous
    if (!e.ok) return
    if (!p || s.shapeId!==p.shapeId || p.mix?.motion!==s.mix?.motion || p.mix?.b!==s.mix?.b || p.mix?.a.deck.shapeId!==s.mix?.a.deck.shapeId || !!transition(p.mix)!==!!transition(s.mix) || surveyFor(s)!==surveyFor(p) || this.selection!==selected) {
      this.selection = selected
      e.setAnnotations(selected===null ? null : pinOverlay(s,selected))
    }
    if (p===s) return
    const shape = sceneShape(s)
    const moving = transition(s.mix)
    sample(s, () => {
      if (moving) this.field = {fails:{u:false,v:false},marks:null}
      else if (transition(p?.mix ?? null) || !this.field || !p || p.terms !== s.terms || p.shapeId !== s.shapeId || p.paint !== s.paint ||
          p.spread !== s.spread || p.pin !== s.pin) {
        this.field = { fails: joinFailures(shape, s.terms),
          marks: s.paint === 'multiplicity' ? markSet(shape, s.terms) : null }
      }
      e.setState({ ...s, ...this.field, transition:moving, labels:!moving && s.labels, centre: s.spread === 'stripes' ? null : s.pin, quad: !moving && s.paintAll,
        contours: !moving && s.contours ? contourQuantity(s.relief, s.paint) : null })
      if (!p || !!moving!==!!transition(p.mix) || p.shapeId !== s.shapeId || p.azimuth !== s.azimuth || p.elevation !== s.elevation || p.zoom !== s.zoom || p.panX !== s.panX || p.panY !== s.panY)
        e.setView(s.azimuth, s.elevation, s.zoom, s.panX, s.panY)
      const m = s.measure === 'off' ? null : measureWalk(shape, s.terms, s.measure, s.probe, s.probe2, s.loop, s.loopSize)
      const tip = (u: number, v: number): TipRow3[] => [
        [shape.u.plain, fmtCoord(u, shape.u.unit), 'a'], [shape.v.plain, fmtCoord(v, shape.v.unit), 'b'],
        ['pair', fmtPair(readPoint(s, { u, v }))],
      ]
      const arc = s.showArc && !m ? arcRoute(s) : null
      e.setMarks({
        probe: s.probe, tip: tip(s.probe.u, s.probe.v), tipFor: tip, probe2: s.measure === 'between' ? s.probe2 : null,
        path: m?.route.points ?? arc?.points ?? null, routeAt: m?.route.routeAt ?? arc?.routeAt ?? null, walk: m?.walk.cum ?? null,
        holdT: arc ? 1 : s.loopT, pingPong: s.measure === 'between', turnValid: !!m && !m.walk.throughPit && !m.walk.noJoin,
        tipAt: (u, v) => [['pair', fmtPair(readPoint(s, { u, v }))]], labels: s.labels,
      })
    })
    this.previous = s
  }
  dispose() { this.engine.onFrame = null; this.engine.dispose() }
}
