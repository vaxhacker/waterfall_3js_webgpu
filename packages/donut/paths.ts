import { stepKey } from '@waterfallsim/studio/ui/reference/step-key'
import { html, svg } from 'lit'
import { fmtNum, fmtPair, lengthOf, measureWalk, SHAPES, storedPair, wrapPosition, type Pair, type UV } from '@waterfallsim/donut/math'
import { lineAlong, positionsFor } from '@waterfallsim/donut/math/analyse'
import { LOOKS, project, type Camera } from '@waterfallsim/donut/math/projection'
import { sample, type Scene } from '@waterfallsim/donut/scene'
import type { Edit } from '@waterfallsim/donut/settings'

export type Graph = 'scope' | 'plane' | 'coil' | 'length' | 'turns'
export function pathData(s: Scene, measured: boolean) {
  return sample(s, () => {
    const sh = SHAPES[s.shapeId]
    if (measured && s.measure !== 'off') {
      const { route, walk } = measureWalk(sh, s.terms, s.measure, s.probe, s.probe2, s.loop, s.loopSize)
      const pairs = route.points.map(p => {
        const q = wrapPosition(sh,p)
        return storedPair(sh,s.terms,q.u,q.v)
      })
      return { pairs, progress: s.loopT, turns: walk.cum, valid: !walk.noJoin && !walk.throughPit }
    }
    const axis = s.lineAxis, c = sh[axis]
    const line = lineAlong(sh, s.terms, axis, axis === 'u' ? s.probe.v : s.probe.u,
      positionsFor(sh, s.terms, axis, 480))
    const pairs = Array.from(line.x, (x, i) => ({ x, y: line.y[i]! }))
    return { pairs, progress: (s.probe[axis] - c.min)/(c.max - c.min), turns: [], valid: true }
  })
}

export function livePoint(s: Scene): UV {
  if (s.measure === 'off') return s.probe
  const { route } = sample(s, () => measureWalk(SHAPES[s.shapeId], s.terms,
    s.measure as 'between' | 'loop', s.probe, s.probe2, s.loop, s.loopSize))
  return route.pointAt(s.loopT)
}

export function pathGraph(s: Scene, kind: Graph, measured: boolean, edit: Edit,
  camera: Camera = LOOKS.corner, orbit?: (camera: Camera) => void) {
  if (measured && s.measure === 'off') return html`<p>Choose a loop or two positions in Measure to trace a path.</p>`
  const { pairs, progress, turns, valid } = pathData(s, measured)
  if (kind === 'turns' && !valid) return html`<p>Direction is undefined through a zero or an open seam.</p>`
  const steps = pairs.length - 1
  const trips = kind === 'scope' ? Number(s.trips) : 1
  let peak = 1e-9
  for (const p of pairs) peak = Math.max(peak, lengthOf(p))
  const top = turns.reduce((m, t) => Math.max(m, Math.abs(t)), 1)
  const map = (p: Pair, i: number, second: boolean) => {
    const f = i / steps
    const x = p.x / peak, y = p.y / peak
    if (kind === 'plane') return [160 + 85*x, 100 - 85*y] as const
    if (kind === 'coil') {
      const q = project(camera, [3*f - 1.5, y * .5, x * .5])
      const scale = camera.tilt === 0 && camera.turn === 90 ? 170 : 93
      return [160 + scale*q.x, 100 - scale*q.y] as const
    }
    const v = kind === 'turns' ? turns[i]! / top : kind === 'length' ? lengthOf(p)/peak : second ? y : x
    return [10 + 300*f/trips, 100 - 85*v] as const
  }
  const path = pairs.map((p,i) => map(p,i,false))
  const index = Math.round(steps * progress)
  const points = (second: boolean) => (second ? pairs.map((p,i) => map(p,i,true)) : path)
    .map(([x,y]) => x.toFixed(2) + ',' + y.toFixed(2)).join(' ')
  const xs = points(false), ys = kind === 'scope' ? points(true) : ''
  const choose = (fraction: number) => {
    const f = Math.max(0, Math.min(1, fraction))
    const axis = s.lineAxis, c = SHAPES[s.shapeId][axis]
    edit(measured ? { loopT: f } : { probe: { ...s.probe, [axis]: c.min + (c.max - c.min)*f } }, 'trace')
  }
  const drag = (e: PointerEvent) => {
    const el = e.currentTarget as SVGSVGElement
    if (e.type === 'pointerdown') {
      el.setPointerCapture(e.pointerId)
      el.dataset.orbit = String(!!orbit && (e.shiftKey || e.button !== 0))
    }
    if (!el.hasPointerCapture(e.pointerId)) return
    if (el.dataset.orbit === 'true') {
      if (e.type === 'pointermove') orbit?.({ turn: camera.turn + e.movementX, tilt: Math.max(-90,Math.min(90,camera.tilt - e.movementY)) })
      return
    }
    const box = el.getBoundingClientRect()
    const px = (e.clientX - box.left) / box.width * 320
    const py = (e.clientY - box.top) / box.height * 200
    if (kind === 'plane' || kind === 'coil') {
      let nearest = index, distance = Infinity
      for (let i = 0; i <= steps; i++) {
        const [x,y] = path[i]!
        const d = (px-x)**2 + (py-y)**2 + Math.abs(i-index) / steps
        if (d < distance) { nearest = i; distance = d }
      }
      choose(nearest/steps)
    } else {
      const phase = Math.max(0, Math.min(1, (px - 10)/300)) * trips
      choose(phase === trips ? 1 : phase % 1)
    }
  }
  const key = (e: KeyboardEvent) => {
    const step = stepKey(e,progress*100,101)
    if (step !== undefined) choose(step/100)
  }
  const line = (second: boolean) => {
    const [cx,cy] = map(pairs[index]!,index,second)
    return svg`<polyline fill="none" stroke=${second ? '#ffac71' : '#7adfed'} stroke-width="1.3" points=${second ? ys : xs}/>
      <circle cx=${cx} cy=${cy} r="3.5" fill="white"/>`
  }
  return html`<svg class="plot interactive" viewBox="0 0 320 200" role="img" aria-label=${kind + ' trace'}
    tabindex="0" @keydown=${key} @pointerdown=${drag} @pointermove=${drag} @contextmenu=${(e: Event) => e.preventDefault()}>
    ${Array.from({length:11}, (_, i) => svg`<path d=${'M' + (10+30*i) + ' 10v180 M10 ' + (10+18*i) + 'h300'} stroke="#9aabd326"/>`)}
    ${Array.from({ length: trips }, (_,i) => svg`<g transform=${'translate(' + 300*i/trips + ',0)'}>
      ${kind !== 'scope' || s.channelX ? line(false) : ''}${kind === 'scope' && s.channelY ? line(true) : ''}</g>`)}
  </svg>
  <output>${fmtNum(progress*100)}% · ${fmtPair(pairs[index]!)} ·
    ${kind === 'turns' ? fmtNum(turns[index]!) + '°' : 'Length ' + fmtNum(lengthOf(pairs[index]!))}</output>
  <small>Drag the trace or use ← →.${orbit ? ' Shift-drag to rotate.' : ''}</small>`
}
