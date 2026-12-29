import { arcRoute } from '@waterfallsim/donut/survey'
import { contourQuantity } from '@waterfallsim/donut/math/analyse'
import { fmtCoord, fmtPair, joinFailures, measureWalk, SHAPES } from '@waterfallsim/donut/math'
import { markSet } from '@waterfallsim/donut/math/marks'
import { readPoint, sample, type Scene } from '@waterfallsim/donut/scene'
import { ShapeEngine, type EngineState, type TipRow3 } from '@waterfallsim/donut/surface/engine'

/** Renderer only. Camera gestures belong to the host’s viewfinder. */
export class DonutRenderer {
  readonly engine: ShapeEngine
  private previous?: Scene
  private field?: Pick<EngineState, 'fails' | 'marks'>
  constructor(host: HTMLElement, layer: HTMLElement) {
    this.engine = new ShapeEngine(host, layer, false)
  }
  draw(s: Scene) {
    const e = this.engine
    const p = this.previous
    if (!e.ok || p === s) return
    const shape = SHAPES[s.shapeId]
    sample(s, () => {
      if (!this.field || !p || p.terms !== s.terms || p.shapeId !== s.shapeId || p.paint !== s.paint ||
          p.spread !== s.spread || p.pin !== s.pin) {
        this.field = { fails: joinFailures(shape, s.terms),
          marks: s.paint === 'multiplicity' ? markSet(shape, s.terms) : null }
      }
      e.setState({ ...s, ...this.field, centre: s.spread === 'stripes' ? null : s.pin, quad: s.paintAll,
        contours: s.contours ? contourQuantity(s.relief, s.paint) : null })
      if (!p || p.shapeId !== s.shapeId || p.azimuth !== s.azimuth || p.elevation !== s.elevation || p.zoom !== s.zoom || p.panX !== s.panX || p.panY !== s.panY)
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
