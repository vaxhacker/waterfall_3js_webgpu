import { html, svg } from 'lit'
import { toggleButton } from '@waterfallsim/sdk/controls'
import { fmtNum, fmtPair, lengthOf, newTermId, SHAPES, type Pair } from '@waterfallsim/donut/math'
import { positionsFor, pullWithParts, putBack, takeOut, takeOutBlock } from '@waterfallsim/donut/math/pull'
import { blockWords, resultLine, resultText, shelfWords, verdict, whyTable } from '@waterfallsim/donut/math/pull-words'
import type { Scene } from '@waterfallsim/donut/scene'
import type { Edit } from '@waterfallsim/donut/settings'
import { trace } from '@waterfallsim/donut/plots'

function paper(paths: Pair[][], i: number) {
  let radius = 1
  for (const points of paths) for (const p of points) radius = Math.max(radius, lengthOf(p))
  const x = (p: Pair) => 160 + p.x * 85/radius
  const y = (p: Pair) => 95 - p.y * 85/radius
  return html`<svg viewBox="0 0 320 190" class="plot" role="img" aria-label="Stored, turned and running average paths">
    <path d="M10 95H310 M160 0V190" stroke="#b9d1ff44"/>
    ${paths.map((points, j) => svg`<g stroke=${['#7dccff','#ffb675','#7ef3cd'][j]}>
      <polyline fill="none" points=${points.map(p => x(p).toFixed(2) + ',' + y(p).toFixed(2)).join(' ')}/>
      <circle cx=${x(points[i]!)} cy=${y(points[i]!)} r="4" fill="#0b1528"/></g>`)}
  </svg>`
}

export function pullView(s: Scene, edit: Edit, walk: () => void, moving: boolean) {
  const shape = SHAPES[s.shapeId], axis = s.lineAxis, k = s.pullK
  const c = shape[axis], fixed = axis === 'u' ? s.probe.v : s.probe.u
  const everyPosition = s.averaging === 'every'
  const N = everyPosition ? positionsFor(s.terms, k, axis) : s.positions
  const restore = html`<section><b>Shelf</b><output>${s.shelf.length ? shelfWords(shape, s.shelf) : 'Empty'}</output>
    <button ?disabled=${!s.shelf.length} @click=${() =>
      edit({ terms: putBack(s.terms, s.shelf, newTermId), shelf: [] })}>Put them all back</button></section>`
  if (s.spread !== 'stripes') return html`<p>Choose stripes to isolate a wave along this line.</p>${restore}`
  const { pulled, parts } = pullWithParts(shape, s.terms, axis, fixed, k, N)
  const { average, stored, turned, soFar } = pulled
  const block = takeOutBlock(shape, s.terms, axis, fixed, k, everyPosition, average)
  const data = { shape, terms: s.terms, axis, fixed, k, everyPosition, N, average }
  const why = whyTable(shape, axis, k, everyPosition ? null : N, parts, average)
  const details = verdict(data)
  const i = Math.min(N-1, Math.round((s.probe[axis] - c.min) / (c.max - c.min) * N))
  const paths = [stored, turned, soFar]
  const pick = (e: PointerEvent) => {
    const el = e.currentTarget as HTMLElement
    if (e.type === 'pointerdown') el.setPointerCapture(e.pointerId)
    if (!el.hasPointerCapture(e.pointerId)) return
    const box = el.getBoundingClientRect()
    const f = Math.max(0, Math.min(1, (e.clientX-box.left)/box.width))
    edit({ probe: { ...s.probe, [axis]: c.min + (c.max - c.min)*f } }, 'probe')
  }
  return html`<div class="buttons">${[-3,-2,-1,0,1,2,3,4].map(n =>
    toggleButton({ text: String(n), pressed: n === k, hint: s.terms.some(t => t.n === n) ? 'In the list' : 'Test this wave' },
      () => edit({ pullK: n })))}</div>
    <output>${resultText(resultLine(data))}</output>
    <small>${N} samples along ${c.plain}. Turn each pair back by ${fmtNum(k)} × its angle.</small>
    <div class="interactive" @pointerdown=${pick} @pointermove=${pick}>
      ${s.figure === 'paper' ? paper(paths, i) : paths.map((path,j) => html`
        <small>${['Stored x','Turned x','Average x'][j]}</small>${trace(path.map(p => p.x))}`)}
    </div>
    <output>Sample ${i+1} · ${fmtNum(pulled.ts[i]!)}${c.unit}<br>Stored ${fmtPair(stored[i]!)}
      <br>Turned ${fmtPair(turned[i]!)}<br>Mean so far ${fmtPair(soFar[i]!)}</output>
    ${toggleButton({ text: moving ? 'Stop' : c.wraps ? 'Go once round' : 'Go once across', pressed: moving }, walk)}
    <button ?disabled=${!!block} @click=${() => {
      const { left, taken } = takeOut(s.terms, k, axis)
      edit({ terms: left, shelf: [...s.shelf, ...taken] })
    }}>Take out ${k}</button>
    ${block ? html`<small>${blockWords(block, shape, axis, k)}</small>` : ''}
    ${restore}
    <details><summary>Why these waves survive</summary>
      <p>${details.lead}</p>${details.notes.map(note => html`<p>${note}</p>`)}
      ${why.rows.map(r => html`<section><b>${r.name}</b>${r.round}<output>${r.average}</output></section>`)}
      ${why.more}<p>${why.total}</p>
    </details>`
}
