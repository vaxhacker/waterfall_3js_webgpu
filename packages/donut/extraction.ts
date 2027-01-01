import { stepKey } from '@waterfallsim/studio/ui/reference/step-key'
import { html, svg } from 'lit'
import { toggleButton } from '@waterfallsim/sdk/controls'
import { fmtNum, fmtPair, lengthOf, newTermId, SHAPES, type Pair } from '@waterfallsim/donut/math'
import { positionsFor, pullIndex, pullOnLine, pullWithParts, putBack, shelve, takeOut, takeOutBlock, turnedAt, type Pulled } from '@waterfallsim/donut/math/pull'
import { blockWords, resultLine, resultText, shelfWords, verdict, whyTable } from '@waterfallsim/donut/math/pull-words'
import { readPoint, sample, transition, type Scene } from '@waterfallsim/donut/scene'
import type { Edit } from '@waterfallsim/donut/settings'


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

/** A continuous reference curve and the actual averaging grid are distinct.
 * Sparse measurements are marked with circles and the mean is a staircase. */
function steps(dense: Pulled, grid: Pulled, end: Pair[], here: Pair[], f: number) {
  const n = grid.ts.length
  const x = (fraction: number) => 8 + 304*fraction
  return html`<small>Blue · x　Orange · y　Dashed · final mean<br>
    Vertical marker · position${grid !== dense ? '　Circles · samples used' : ''}</small>
    ${[dense.stored, dense.turned, grid.soFar].map((data, j) => {
      const title = ['1 · Stored', '2 · Turned back', '3 · Running mean'][j]!
      let peak = Math.max(1e-9,lengthOf(end[j]!))
      for (const p of data) peak = Math.max(peak, lengthOf(p))
      const y = (v: number) => 41 - 35*v/peak
      return html`<small>${title} · ±${fmtNum(peak)}</small>
        <svg class="plot" viewBox="0 0 320 82" role="img" aria-label=${title}>
          <path d="M8 41H312" stroke="#b9d1ff44"/>
          <path d=${'M'+x(f)+' 4V78'} stroke="#fff8"/>
          ${(['x','y'] as const).map(axis => {
            const path = data.map((p,i) => {
              const px = x(i/data.length).toFixed(2)
              const py = y(p[axis]).toFixed(2)
              return j === 2 && i ? 'H'+px+'V'+py : (i ? 'L' : 'M')+px+' '+py
            }).join('') + (j === 2 ? 'H312' : 'L312 '+y(end[j]![axis]))
            const samples = [grid.stored, grid.turned, grid.soFar][j]!
            return svg`<g stroke=${axis === 'x' ? '#7adfed' : '#ffac71'} fill="none">
              <path d=${path} stroke-width="1.3"/>
              ${j === 1 ? svg`<path d=${'M8 '+y(grid.average[axis])+'H312'} stroke-dasharray="4 4"/>` : ''}
              ${grid === dense ? '' : samples.map((p,i) =>
                svg`<circle cx=${x(i/n)} cy=${y(p[axis])} r="3"/>`)}
              <circle cx=${x(f)} cy=${y(here[j]![axis])} r="2.6" fill="white"/>
            </g>`
          })}
        </svg>`
    })}`
}

export function pullView(s: Scene, edit: Edit, walk: () => void, moving: boolean) {
  const shape = SHAPES[s.shapeId]
  const restore = html`<section><b>Shelf</b><output>${s.shelf.length ? shelfWords(shape, s.shelf) : 'Empty'}</output>
    <button ?disabled=${!s.shelf.length} @click=${() =>
      edit({ terms: putBack(s.terms, s.shelf, newTermId), shelf: [] })}>Put them all back</button></section>`
  if (transition(s.mix)) return html`<p>Move the morph to either end to isolate a native wave.</p>`
  if (s.spread !== 'stripes') return html`<p>Choose stripes to isolate a wave along this line.</p>${restore}`
  return sample(s, () => pullWorksheet(s,edit,walk,moving,restore))
}

function pullWorksheet(s: Scene, edit: Edit, walk: () => void, moving: boolean, restore: ReturnType<typeof html>) {
  const shape = SHAPES[s.shapeId], axis = s.lineAxis, k = s.pullK
  const c = shape[axis], fixed = axis === 'u' ? s.probe.v : s.probe.u
  const everyPosition = s.averaging === 'every'
  const N = everyPosition ? positionsFor(s.terms, k, axis) : s.positions
  const { pulled, parts } = pullWithParts(shape, s.terms, axis, fixed, k, N)
  const { average, stored, turned, soFar } = pulled
  const block = takeOutBlock(shape, s.terms, axis, fixed, k, everyPosition, average)
  const data = { shape, terms: s.terms, axis, fixed, k, everyPosition, N, average }
  const why = whyTable(shape, axis, k, everyPosition ? null : N, parts, average)
  const details = verdict(data)
  const f = (s.probe[axis] - c.min) / (c.max - c.min)
  const i = pullIndex(f, N)
  const here = [readPoint(s), turnedAt(shape,s.terms,axis,fixed,k,s.probe[axis]), soFar[i]!]
  function plot() {
    if (s.figure === 'paper') return paper(paths,i)
    const dense = everyPosition ? pulled : pullOnLine(shape,s.terms,axis,fixed,k,positionsFor(s.terms,k,axis))
    const end = [readPoint(s,{ ...s.probe, [axis]: c.max }), turnedAt(shape,s.terms,axis,fixed,k,c.max), average]
    return steps(dense,pulled,end,here,f)
  }
  const move = (fraction: number) => edit({ probe: {
    ...s.probe, [axis]: c.min + (c.max - c.min)*Math.min(1, Math.max(0, fraction)),
  } }, 'probe')
  const key = (e: KeyboardEvent) => {
    const step = stepKey(e,f*N,N+1)
    if (step !== undefined) move(step/N)
  }
  const paths = [stored, turned, soFar]
  const pick = (e: PointerEvent) => {
    const el = e.currentTarget as HTMLElement
    if (e.type === 'pointerdown') el.setPointerCapture(e.pointerId)
    if (!el.hasPointerCapture(e.pointerId)) return
    const box = el.getBoundingClientRect()
    const x = (e.clientX-box.left)/box.width
    move(s.figure === 'paper' ? x : (320*x-8)/304)
  }
  return html`<div class="buttons">${[-3,-2,-1,0,1,2,3,4].map(n =>
    toggleButton({ text: String(n), pressed: n === k, hint: s.terms.some(t => t.n === n) ? 'In the list' : 'Test this wave' },
      () => edit({ pullK: n })))}</div>
    <output>${resultText(resultLine(data))}</output>
    <small>${N} samples along ${c.plain}. Turn each pair back by ${fmtNum(k)} × its angle.</small>
    <div class="interactive" tabindex="0" @keydown=${key} @pointerdown=${pick} @pointermove=${pick}>
      ${plot()}
    </div>
    <small>Drag or use ← → to move by sample. The endpoint completes the mean.</small>
    <output>At ${fmtNum(s.probe[axis])}${c.unit} · stored ${fmtPair(here[0]!)}
      <br>Turned ${fmtPair(here[1]!)}<br>After sample ${i+1} at ${fmtNum(pulled.ts[i]!)}${c.unit}
      <br>Mean so far ${fmtPair(soFar[i]!)}</output>
    ${toggleButton({ text: moving ? 'Stop' : c.wraps ? 'Go once round' : 'Go once across', pressed: moving }, walk)}
    <button ?disabled=${!!block} @click=${() => {
      const { left, taken } = takeOut(s.terms, k, axis)
      edit({ terms: left, shelf: shelve(s.shelf, taken, newTermId) })
    }}>Take out ${k}</button>
    ${block ? html`<small>${blockWords(block, shape, axis, k)}</small>` : ''}
    ${restore}
    <details><summary>Why these waves survive</summary>
      <p>${details.lead}</p>${details.notes.map(note => html`<p>${note}</p>`)}
      ${why.rows.map(r => html`<section><b>${r.name}</b>${r.round}<output>${r.average}</output></section>`)}
      ${why.more}<p>${why.total}</p>
    </details>`
}
