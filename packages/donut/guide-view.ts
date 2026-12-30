import { html, svg } from 'lit'
import { SHAPES, OPS, presetById, fmtPair, fmtNum } from '@waterfallsim/donut/math'
import { readPoint, type Scene } from '@waterfallsim/donut/scene'
import { arrows, corkscrew, trace } from '@waterfallsim/donut/plots'
import { preview } from '@waterfallsim/donut/preview'
import type { lesson } from '@waterfallsim/donut/lessons'
import type { Place } from '@waterfallsim/donut/guides'
import { pullOnLine, positionsFor } from '@waterfallsim/donut/math/pull'
import { pathData } from '@waterfallsim/donut/paths'

export function actionName(id: string, s: Scene) {
  const [action, arg = ''] = id.split(':')
  const shape = SHAPES[s.shapeId]
  switch (action) {
    case 'chip': return 'Add ' + arg
    case 'amt-': return 'Reduce wave ' + arg + ' by one step'
    case 'start+': return 'Turn wave ' + arg + ' by 15°'
    case 'preset': return 'Choose ' + presetById(arg)?.name
    case 'op': return OPS.find(o => o.id === arg)?.name(shape) ?? arg
    case 'shape': case 'more': return 'Choose ' + SHAPES[arg as Scene['shapeId']].name
    case 'size+': return 'Increase relief height'
    case 'four': return 'Four at once'
    case 'code': return 'Apply code ÷ 4'
    case 'look': return 'Look from the ' + arg
    default: return id.replace(':',' ').replace(/^./, a => a.toUpperCase())
  }
}

/** Normalised map of the guide scene. A target at a pole accepts every
 * longitude. Only the local step changes when the reader reaches a mark. */
export function guideView(result: ReturnType<typeof lesson>, next: () => void) {
  const { scene, step, look } = result
  const sh = SHAPES[scene.shapeId]
  const x = (u: number) => 12 + 296 * (u - sh.u.min)/(sh.u.max-sh.u.min)
  const y = (v: number) => 120 - 108 * (v - sh.v.min)/(sh.v.max-sh.v.min)
  const marks = [...step.marks ?? [], ...step.reach ? [step.reach] : []]
  const label = (p: Place) => (p.anyU ? '' : fmtNum(p.u) + sh.u.unit + ', ') + fmtNum(p.v) + sh.v.unit
  const drag = (e: PointerEvent) => {
    const el = e.currentTarget as SVGSVGElement
    if (e.type === 'pointerdown') el.setPointerCapture(e.pointerId)
    if (!el.hasPointerCapture(e.pointerId) || !step.reach) return
    const box = el.getBoundingClientRect()
    const cx = Math.max(12, Math.min(308,320*(e.clientX-box.left)/box.width))
    const cy = Math.max(12, Math.min(120,132*(e.clientY-box.top)/box.height))
    const dot = el.querySelector('.cursor')!
    dot.setAttribute('cx',String(cx))
    dot.setAttribute('cy',String(cy))
    if (Math.abs(cy-y(step.reach.v)) < 9 && (step.reach.anyU || Math.abs(cx-x(step.reach.u)) < 10)) {
      el.releasePointerCapture(e.pointerId)
      next()
    }
  }
  const detail = () => {
    if (step.show === 'dash-arrows') return arrows(scene)
    if (step.show === 'dash-corkscrew') return corkscrew(scene,look)
    if (step.show === 'pull') {
      const k = scene.pullK
      const value = pullOnLine(sh,scene.terms,'u',scene.probe.v,k,positionsFor(scene.terms,k,'u')).average
      return html`<output>Pull ${k} · mean ${fmtPair(value)}</output>`
    }
    if (step.show === 'measure' && scene.measure !== 'off') {
      const { turns, valid } = pathData(scene,true)
      return valid ? html`${trace(turns)}<output>${fmtNum(turns.at(-1)!)}° of turn</output>` :
        html`<p>Turn is undefined along this path.</p>`
    }
    return html`<output>${sh.name} · ${fmtPair(readPoint(scene))} at the dot</output>`
  }
  return html`<p>${result.text}</p>
    ${step.press ? html`<button class="primary" @click=${next}>${actionName(step.press,scene)}</button>` : ''}
    ${preview(scene, 'Lesson on ' + sh.name)}
    ${marks.length ? html`<svg class="plot interactive" role="img" aria-label="Guide targets" viewBox="0 0 320 132"
      @pointerdown=${drag} @pointermove=${drag}>
      <rect x="12" y="12" width="296" height="108" stroke="#7798bb" fill="none"/>
      ${marks.map(p => p.anyU ? svg`<path stroke="#ffc76b" stroke-width="4" d=${'M12 '+y(p.v)+'H308'}/>` :
        svg`<circle cx=${x(p.u)} cy=${y(p.v)} r="9" stroke="#ffc76b" stroke-width="2" fill="none"/>`)}
      <circle class="cursor" cx=${x(scene.probe.u)} cy=${y(scene.probe.v)} r="5" fill="white"/>
    </svg>${marks.map(p => html`<small>${p.name} · ${label(p)}</small>`)}` : ''}
    ${detail()}`
}
