import { html, svg } from 'lit'
import { SHAPES, SHAPE_IDS, fmtPair, directionOf, fmtNum, type ShapeInfo, type ShapeId } from '@waterfallsim/donut/math'
import { nativeUV, transitionChart } from '@waterfallsim/donut/math/deform'
import { readPoint, sceneShape, transition, type Mix, type Scene } from '@waterfallsim/donut/scene'

/** Project the real parametric surface. The two line families distinguish
 * constant u from constant v, even where a fold changes orientation. */
export function wireFigure(sh:ShapeInfo) {
  const path = (fixedU:boolean,n:number) => {
    let d=''
    for (let i=0;i<=n;i++) for (let j=0;j<=32;j++) {
      const {u,v}=nativeUV(sh.id,fixedU?{u:i/n,v:j/32}:{u:j/32,v:i/n})
      const [x,y,z]=sh.point(u,v)
      const X=.83*x+.56*y, Y=.29*x-.43*y+.86*z
      d+=(j?'L':'M')+(50+27*X).toFixed(1)+' '+(35-27*Y).toFixed(1)
    }
    return d
  }
  return html`<svg class="wire-figure" viewBox="0 0 100 70" aria-hidden="true" fill="none" stroke="currentColor">
    <path d=${path(true,14)} opacity=".52" stroke-width=".8"/>
    <path d=${path(false,7)} stroke-width="1.15"/></svg>`
}

export function shapePalette(id:ShapeId, choose:(id:ShapeId)=>void) {
  return html`<div class="shape-palette">${SHAPE_IDS.map(k=>html`<button aria-label=${'Choose '+SHAPES[k].name}
    @click=${()=>choose(k)} aria-pressed=${k===id} title=${SHAPES[k].blurb}>
      ${wireFigure(SHAPES[k])}${SHAPES[k].name}</button>`)}</div>`
}

export function morphFigure(m:Mix,dual:boolean) {
  const moving=transition(m)
  const a=SHAPES[m.a.deck.shapeId],b=SHAPES[m.b.deck.shapeId]
  const middle=moving?transitionChart(moving):m.position<.5?a:b
  return html`<div class="morph-figure" aria-label="A/B preview">
    <div>${wireFigure(a)}<b>A · ${a.name}</b></div><span>→</span>
    <div>${wireFigure(middle)}<b>${dual?'Reading':moving?'Shape':'Rail'} · ${Math.round(m.position*100)}%</b></div><span>→</span>
    <div>${wireFigure(b)}<b>B · ${b.name}</b></div>
  </div>`
}

const series = (s:Scene) => {
  const {u} = sceneShape(s)
  return Array.from({length:81},(_,i)=>readPoint(s,{u:u.min+(u.max-u.min)*i/80,v:s.probe.v}))
}
const axis=svg`<path opacity=".45" d="M4 32H96M50 4V60" stroke-dasharray="2 3"/>`
function plot(group:string,s:Scene) {
  const z=readPoint(s)
  const graphic=()=>{
    switch(group) {
      case 'wave-lab':
      case 'graphs': {
        const data=series(s)
        const scale=24/Math.max(1,...data.map(p=>Math.hypot(p.x,p.y)))
        const trace=(key:'x'|'y'|'xy')=>data.map((p,i)=>
          (i?'L':'M')+(key==='xy'?50+p.x*scale:4+i*1.15).toFixed(1)+' '+(32-p[key==='x'?'x':'y']*scale).toFixed(1)).join('')
        return group==='graphs'?svg`${axis}<path d=${trace('xy')}/>
          <circle cx=${50+z.x*scale} cy=${32-z.y*scale} r="3" fill="white"/>`:
          svg`${axis}<path d=${trace('x')}/><path stroke="#ff9c77" d=${trace('y')}/>`
      }
      case 'inspection': {
        const angle=directionOf(z)
        return svg`${axis}<circle cx="50" cy="32" r="25" opacity=".5"/>
          ${angle===null?'':svg`<path transform=${'rotate('+(-angle)+' 50 32)'} d="M50 32H85M78 26L85 32 78 38"/>`}
          <circle cx="50" cy="32" r="2.5" fill="white"/>`
      }
      case 'measurement':
        return svg`<path stroke-dasharray="3 3" d="M14 46A37 37 0 0 1 84 25"/>
          <path d="M14 46 48 11 84 46ZM32 46Q32 37 26 34M20 54H80"/>
          ${Array.from({length:13},(_,i)=>svg`<path d=${'M'+(20+5*i)+' 54v'+(i%3?3:6)}/>`)}
          <circle cx="14" cy="46" r="4" fill="#ff665e"/><circle cx="48" cy="11" r="4" fill="#ffcc45"/>
          <circle cx="84" cy="46" r="4" fill="#44edc0"/>`
      case 'analysis':
        return svg`<path fill="currentColor" opacity=".23" d="M22 52V34Q43 2 66 24V52Z"/>
          <path d="M6 52H94M11 59V6M13 51Q38 -11 89 43M16 41L55 4"/>
          <circle cx="33" cy="25" r="3" fill="white"/>`
      case 'library':
        return svg`<path d="M50 17Q32 6 10 11V49Q35 45 50 55Q65 45 90 49V11Q68 6 50 17V55"/>
          <path d="M18 24Q30 20 42 26M18 32Q30 28 42 34M18 40Q30 36 42 42M58 40L65 27 72 36 81 19" stroke="#faf4be"/>`
      default:
        return svg`<rect x="10" y="8" width="57" height="38" rx="4"/><path d="M10 18H67M16 13H27"/>
          <rect x="34" y="25" width="54" height="33" rx="4" fill="#162237"/>
          <path d="M34 34H88M41 30H54M45 43H77M45 50H68"/>`
    }
  }
  return html`<svg viewBox="0 0 100 64" aria-hidden="true" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${graphic()}</svg>`
}

/** Each window has a short lesson. Opening one is read-only. */
export function toolFigure(group:string,id:string,title:string,hint:string,s:Scene,example:string,run?:(()=>void)) {
  const sh=sceneShape(s)
  const reading=()=>{
    switch(group) {
      case 'wave-lab': return html`<span class="plot-x">x</span> + <span class="plot-y">iy</span> · ${fmtPair(readPoint(s))} at the dot`
      case 'surface': return sh.name+' · '+sh.u.short+' × '+sh.v.short
      case 'inspection': return 'P = ('+sh.point(s.probe.u,s.probe.v).map(n=>fmtNum(n)).join(', ')+')'
      case 'graphs': return 'x against y · '+sh.u.short+' varies'
      default: return hint
    }
  }
  return html`<div class="tool-figure" data-figure=${group}>
    ${group==='surface'||group==='gallery'?wireFigure(sh):plot(group,s)}
    <div><b>${id==='presets'?'Preset gallery':title}</b><small>${reading()}</small>
      ${run?html`<button class="try-example" @click=${run}>${example} →</button>`:''}</div>
  </div>`
}
