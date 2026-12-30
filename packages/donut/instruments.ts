import { html, svg } from 'lit'
import { toggleButton } from '@waterfallsim/sdk/controls'
import { directionOf, fmtNum, fmtPair, lengthOf, termPair, wrapPosition, type UV } from '@waterfallsim/donut/math'
import type { XYZ } from '@waterfallsim/sdk/geometry'
import { arcReading, inspectPoint, ruler } from '@waterfallsim/donut/survey'
import { preview } from '@waterfallsim/donut/preview'
import { sample, sceneShape, morphReading, type Scene } from '@waterfallsim/donut/scene'
import type { Edit } from '@waterfallsim/donut/settings'

const fmt = (v:number) => String(+v.toFixed(6))
const vector = (p: XYZ) => '(' + p.map(fmt).join(', ') + ')'
const clamp = (x:number) => Math.max(0,Math.min(1,x))
const angle = (d:number|null) => d === null ? 'undefined' : fmt(d)+'°'
type Target = 'probe' | 'probe2' | 'pin'
const colors = {probe:'#8ff9d2',probe2:'#ffb875',pin:'#c5a4ff'}
const names = {probe:'A',probe2:'B',pin:'Pin'}

function location(e:PointerEvent,w:number,h:number) {
  const el = e.currentTarget as SVGSVGElement
  if (e.type==='pointerdown' && e.button===0) el.setPointerCapture(e.pointerId)
  if (!el.hasPointerCapture(e.pointerId)) return
  const box = el.getBoundingClientRect()
  return { x:w*(e.clientX-box.left)/box.width, y:h*(e.clientY-box.top)/box.height }
}

function rose(start:number, sweep:number, radius:number, drag?: (e:PointerEvent) => void) {
  const polar = (d:number, r:number) => [160+r*Math.cos(d*Math.PI/180),111-r*Math.sin(d*Math.PI/180)].join(',')
  const path = Array.from({length:181},(_,i) => polar(start+sweep*i/180,radius)).join(' L')
  return html`<svg viewBox="0 0 320 222" class=${drag?'plot interactive':'plot'} role="img"
      aria-label="Graduated angle dial" @pointerdown=${drag} @pointermove=${drag}>
    <g fill="none" stroke="#6da2ba66">
      <path d="M44 111H276 M160 4V218"/>
      ${[18,36,54,72,90,100].map(r => svg`<circle cx="160" cy="111" r=${r}/>`)}
      ${Array.from({length:72},(_,i) => svg`<path stroke=${i%6?'#7399b4':'#e6f9ff'}
        d=${'M'+polar(i*5,100)+' L'+polar(i*5,i%6?96:89)}/>`)}
    </g>
    <g fill="#c7dcf0" font-size="10" text-anchor="middle" dominant-baseline="middle">
      ${Array.from({length:12},(_,i) => svg`<text transform=${'translate('+polar(i*30,80)+')'}>${i*30}°</text>`)}
    </g>
    <path d=${'M160 111 L'+path+'Z'} fill="#73ecc525"/>
    <path d=${'M'+path} fill="none" stroke="#ffe098" stroke-width="3"/>
    ${[start,start+sweep].map((d,i) => svg`<g stroke=${i?colors.probe2:colors.probe} stroke-width="2">
      <path d=${'M160 111 L'+polar(d,radius)}/><circle transform=${'translate('+polar(d,radius)+')'} r="5" fill="#0f2032"/></g>`)}
    <circle cx="160" cy="111" r="3" fill="white"/>
  </svg>`
}

export class SurveyTools {
  private selected: Target = 'probe2'
  private handle: 'start' | 'end' = 'end'
  constructor(private update: () => void, private edit: Edit) {}

  private map(s:Scene, protractor:boolean) {
    const sh = sceneShape(s)
    const which:Target[] = protractor ? ['probe','pin','probe2'] : ['probe','probe2']
    const selected = which.includes(this.selected) ? this.selected : 'probe2'
    const height = sh.family==='sheet' ? 268 : 132
    const bottom = height+26
    const x = (p:UV) => 26+268*(p.u-sh.u.min)/(sh.u.max-sh.u.min)
    const y = (p:UV) => bottom-height*(p.v-sh.v.min)/(sh.v.max-sh.v.min)
    const xy = (p:UV) => x(p)+','+y(p)
    const move = (p:UV) => this.edit({ [selected]:p },selected)
    const drag = (e:PointerEvent) => {
      const at = location(e,320,height+52)
      if (!at) return
      const snap = which.find(key => key!==selected && Math.hypot(at.x-x(s[key]),at.y-y(s[key]))<.75)
      move(snap ? {...s[snap]} : { u:sh.u.min+clamp((at.x-26)/268)*(sh.u.max-sh.u.min),
        v:sh.v.min+clamp((bottom-at.y)/height)*(sh.v.max-sh.v.min) })
    }
    const step = (e:KeyboardEvent) => {
      const delta = e.key==='ArrowUp'||e.key==='ArrowRight'?1:e.key==='ArrowDown'||e.key==='ArrowLeft'?-1:0
      if (!delta) return
      e.preventDefault()
      const key = e.key==='ArrowUp'||e.key==='ArrowDown'?'v':'u'
      const c = sh[key]
      move({ ...s[selected], [key]:Math.max(c.min,Math.min(c.max,s[selected][key]+delta*(c.unit?1:.01))) })
    }
    const path = ruler(s,128).route.points.map(p => wrapPosition(sh,p))
    return html`<div class="buttons">${which.map(key => toggleButton({ text:'Move '+names[key],pressed:selected===key },
      () => { this.selected=key; this.update() }))}</div>
      <svg viewBox=${'0 0 320 '+(height+52)} class="plot interactive" role="img" tabindex="0" aria-label="Survey map"
        @pointerdown=${drag} @pointermove=${drag} @keydown=${step}>
        <g stroke="#71bbdd29" fill="none">
          ${Array.from({length:21},(_,i) => svg`<path d=${'M'+(26+13.4*i)+' 26v'+height}/>
            <path stroke="#abcade" d=${'M'+(26+13.4*i)+' 26v-'+(i%5?4:10)}/>`)}
          ${Array.from({length:11},(_,i) => svg`<path d=${'M26 '+(26+height*i/10)+'h268'}/>
            <path stroke="#abcade" d=${'M26 '+(26+height*i/10)+'h-'+(i%5?4:10)}/>`)}
          <rect x="26" y="26" width="268" height=${height} stroke="#8fbad4"/>
        </g>
        <g font-size="10" fill="#d1e6ff" text-anchor="middle">
          <text x="160" y="13">${sh.u.plain} · ${sh.u.min} → ${sh.u.max}${sh.u.unit}</text>
          <text x="160" y=${bottom+18}>${sh.v.plain} ↑ · ${sh.v.min} → ${sh.v.max}${sh.v.unit}</text>
        </g>
        ${protractor ? svg`<path d=${'M'+xy(s.probe)+' L'+xy(s.pin)+' L'+xy(s.probe2)}
          stroke="#ffc890" stroke-width="2" fill="none"/>` :
          svg`<path stroke="#ffce81" stroke-width="2" fill="none" d=${path.map((p,i) => {
            const prev = path[i-1]
            return (!prev || Math.abs(x(p)-x(prev))>134 || Math.abs(y(p)-y(prev))>height/2 ? 'M':'L')+xy(p)
          }).join(' ')}/>`}
        ${which.map(key => svg`<g transform=${'translate('+xy(s[key])+')'} fill=${colors[key]}>
          <circle r=${selected===key?6:4} stroke="black"/>
          <text font-size="12" text-anchor="middle" y=${y(s[key])<44?19:-9}>${names[key]}</text></g>`)}
      </svg>
      <output>${which.map(key => html`<div style=${'color:'+colors[key]}>${names[key]} · ${fmt(s[key].u)}${sh.u.unit}
        , ${fmt(s[key].v)}${sh.v.unit}</div>`)}</output>
      <small>Drag or use arrows. ${sh.family==='sheet' ? 'Both axes use the same scale.' : 'This coordinate map can distort distances and angles.'} A is the white dot. B is the second point. Values use the base surface before relief.</small>`
  }

  ruler(s: Scene) {
    const reading = ruler(s)
    return html`${this.map(s,false)}
      <output>Chord ${fmt(reading.chord)} · Path ${fmt(reading.length)}<br>
        Δu ${fmt(reading.du)} · Δv ${fmt(reading.dv)}<br>
        Change on doubling ${fmt(reading.change)}<br>
        Pair distance ${fmt(reading.separation)}</output>
      <div class="buttons"><button @click=${() => this.edit({ measure:'between',showArc:false,loopT:1 })}>Show path</button>
        <button @click=${() => this.edit({probe:s.probe2,probe2:s.probe})}>Reverse</button>
        <button @click=${() => this.edit({measure:'off',showArc:false})}>Hide path</button></div>`
  }

  protractor(s: Scene) {
    const reading = ruler(s)
    const sh = sceneShape(s)
    return html`${this.map(s,true)}
      <output>3D angle A · Pin · B　${angle(reading.angle)}<br>
        Change of phase A → B　${angle(reading.phase)}</output>
      ${reading.angle===null ? html`<small>Move the pin away from both endpoints to form two arms.</small>` :
        rose(0,reading.angle,68)}
      <button @click=${() => this.edit({pin:{u:s.probe.u,v:sh.v.min+(.5+(s.probe.v-sh.v.min)/(sh.v.max-sh.v.min))%1*(sh.v.max-sh.v.min)}})}>Offset pin</button>
      <small>Moving the pin also moves the centre of a pin spread.</small>`
  }

  circle(s: Scene, full:boolean) {
    const r = arcReading(s,full)
    const drag = (e:PointerEvent) => {
      const p = location(e,320,222)
      if (!p) return
      if (full) {
        const radius = Math.hypot(p.x-160,p.y-111)/112
        this.edit({loopSize:Math.max(.1,Math.min(.6,Math.round(radius*100)/100))},'loopSize')
      } else {
        const degrees = (Math.round(Math.atan2(111-p.y,p.x-160)*180/Math.PI)+360)%360
        if (this.handle==='start') this.edit({arcStart:degrees},'arcStart')
        else {
          const sweep = (degrees-s.arcStart+360)%360
          const turn = Math.abs(s.arcSweep)>180 ? 360 : 0
          const extent = sweep || turn
          this.edit({arcSweep:s.arcSweep<0 ? (sweep ? sweep-360 : -turn) : extent},'arcSweep')
        }
      }
    }
    return html`${full ? '' : html`<div class="buttons">
      ${(['start','end'] as const).map(k => toggleButton({text:k==='start'?'Move start':'Move end',pressed:k===this.handle},
        () => {this.handle=k;this.update()}))}
      <button @click=${() => this.edit({arcSweep:-s.arcSweep})}>Reverse sweep</button>
      <button @click=${() => this.edit({arcSweep:s.arcSweep<0 ? -360 : 360})}>Full turn</button></div>`}
      ${rose(s.arcStart,full?360:s.arcSweep,full?s.loopSize*112:68,drag)}
      ${full ? html`<small>Drag radially. This radius also sets the circle in Measure and Arc.</small>
        <div class="buttons"><button @click=${() => this.edit({measure:'loop',loop:'circle',loopT:0,showArc:false})}>Draw circle</button>
          <button @click=${() => this.edit({measure:'off',showArc:false})}>Clear path</button></div>` : ''}
      ${r.touchesBoundary ? html`<small role="status">This path reaches a coordinate boundary. Clamping at an edge can shorten it.</small>` : ''}
      ${r.short ? html`<small role="status">Parts of this circle take too long to follow. They stop short of the radius.</small>` : ''}
      <output>Radius ${fmt(s.loopSize)} · ${fmt(r.radians)} rad<br>
        Surface path ${fmt(r.length)} · Chord ${fmt(r.chord)}<br>
        Flat ${full?'circumference':'arc'} ${fmt(r.flatLength)} · ${full?'area':'signed sector'} ${fmt(r.flatSector)}<br>
        Change on doubling ${fmt(r.change)}<br>
        Start ${fmtPair(r.first)} · End ${fmtPair(r.last)}</output>`
  }

  inspector(s: Scene) {
    const m=morphReading(s)
    const p = inspectPoint(s)
    const sh = sceneShape(s)
    return html`${preview(s,'Inspect surface',probe => this.edit({probe},'probe'))}
      <small>Drag on the surface. The Inspector follows the white dot.</small>
      <output>u ${fmt(s.probe.u)} · v ${fmt(s.probe.v)}<br>XYZ ${vector(p.xyz)}<br>
        Pair ${fmtPair(p.value)} · |z| ${fmtNum(lengthOf(p.value))} · ${angle(directionOf(p.value))}</output>
      <section><b>Local geometry</b><output>∂P/∂u ${vector(p.u)}<br>∂P/∂v ${vector(p.v)}<br>
        Normal ${p.normal?vector(p.normal):'singular chart'}<br>
        E ${fmt(p.E)} · F ${fmt(p.F)} · G ${fmt(p.G)}<br>Area density ${fmt(p.area)}</output></section>
      <section><b>Contributions</b>${m?html`<output>${m.source} · ${fmt(1-m.f)} × ${fmtPair(m.a)}<br>
        ${m.target} · ${fmt(m.f)} × ${fmtPair(m.b)}</output>`:sample(s, () => s.terms.map(t => {
        const q = termPair(sh,t,s.probe.u,s.probe.v)
        return html`<output>${t.n}　${fmtPair(q)} · ${angle(directionOf(q))}</output>`
      }))}</section>`
  }
}
