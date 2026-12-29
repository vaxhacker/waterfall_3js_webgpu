import { html } from 'lit'
import { divergingRGB, directionRGB, fmtNum, sequentialRGB, SHAPES } from '@waterfallsim/donut/math'
import { markSet, marksCSS } from '@waterfallsim/donut/math/marks'
import type { Scene } from '@waterfallsim/donut/scene'
import type { PaintRange } from '@waterfallsim/donut/surface/engine'

/** Use the renderer's measured range and the same colour functions as its mesh. */
export function legend(s: Scene, range: PaintRange) {
  const paints = s.paintAll ? ['direction','x','y','length'] as const : [s.paint]
  return html`<div class="keys">${paints.map(paint => {
    if (paint === 'multiplicity') {
      const ms = markSet(SHAPES[s.shapeId], s.terms)
      const max = ms.lineMax
      return html`<small>Patterns together · ${ms.places.length} places · ${ms.dots.length} edge points</small>
        <div class="row">${Array.from({length: Math.min(max,8)}, (_,i) => {
          const n = 1 + Math.round(i*(max-1)/Math.max(1,Math.min(max,8)-1))
          return html`<b style=${'color:'+marksCSS(n,max)}>${n}</b>`
        })}</div>
        <small>Grey marks the common start. Constant wave 0 is excluded.</small>`
    }
    const dir = paint === 'direction'
    const len = paint === 'length'
    const max = dir ? 360 : Math.max(1,len ? range.maxLen : paint === 'x' ? range.maxAbsX : range.maxAbsY)
    const colour = (t: number) => 'rgb(' + (dir ? directionRGB(t*360) : len ? sequentialRGB(t) : divergingRGB(2*t-1)).join(',') + ')'
    const stops = Array.from({length:37}, (_,i) => colour(i/36)).join(',')
    return html`<div class="scale"><div class="row"><small>${dir ? '0°' : len ? '0' : fmtNum(-max)}</small>
      <b>${paint}</b><small>${fmtNum(max)}${dir ? '°' : ''}</small></div>
      <div style=${'height:6px;border-radius:3px;background:linear-gradient(90deg,'+stops+')'}></div></div>`
  })}</div>`
}
