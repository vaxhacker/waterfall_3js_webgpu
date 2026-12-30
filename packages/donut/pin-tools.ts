import { html, svg } from 'lit'
import { colorPicker, rangeInput, selectField, toggleButton } from '@waterfallsim/sdk/controls'
import { cross, dot, norm, scale, sightLine, subtract, threePointArc, type XYZ } from '@waterfallsim/sdk/geometry'
import { downloadText } from '@waterfallsim/studio/ui/json-files'
import { numberInput } from '@waterfallsim/studio/ui/number-field'
import { fmtPair, type UV } from '@waterfallsim/donut/math'
import { dropPin, editPin, pinColors, pinLimit, pinName, reorderPin, surveyFor, surveyPatch, type SurveyPin } from '@waterfallsim/donut/math/pins'
import { inspectPoint, measurePins, point3, ruler, surveyCSV } from '@waterfallsim/donut/survey'
import type { Edit } from '@waterfallsim/donut/settings'
import { sceneShape, type DonutDocument } from '@waterfallsim/donut/scene'

const fmt = (v:number|null, unit = '') => v===null ? '—' : String(+v.toFixed(6))+unit
const deg = (v:number|null) => fmt(v,'°')
const vector = (v:XYZ) => v.map(n => fmt(n)).join(', ')
const uv = ({u,v}:UV) => ({u,v})
const label = (p:SurveyPin) => '#'+p.id+(p.name ? ' '+p.name : '')
const pages = ['Edit','Route','Calipers','3-point'] as const
type Page = typeof pages[number]
type Mode = 'drop'|'move'|'off'

/** Look squarely at the three-point plane with the first radius pointing
 * right. In this basis the path through the middle point runs counterclockwise. */
function circleDiagram(pins:SurveyPin[], points:[XYZ,XYZ,XYZ], circle:{center:XYZ;radius:number;radians:number}) {
  const [a,b,c] = points
  const axis = scale(subtract(a,circle.center),1/circle.radius)
  const n = cross(subtract(b,a),subtract(c,a))
  const up = cross(scale(n,1/norm(n)),axis)
  const xy = points.map(p => {
    const radius = scale(subtract(p,circle.center),70/circle.radius)
    return [150+dot(axis,radius),88-dot(up,radius)].join(',')
  })
  return html`<svg class="plot" viewBox="0 0 300 176" role="img" aria-label="Circle and arc through the three pins">
    <circle cx="150" cy="88" r="70" fill="none" stroke="#aecfee" stroke-dasharray="3 4"/>
    <path d=${'M150,88 L'+xy[0]+' A70 70 0 '+(circle.radians>Math.PI?1:0)+' 0 '+xy[2]+' Z'}
      stroke="#ffd074" stroke-width="2" fill="#ffd07420"/>
    <polygon points=${xy.join(' ')} fill="#8afae92b" stroke="#8afae9" stroke-width="1.5"/>
    <circle cx="150" cy="88" r="3" fill="white"/>
    ${pins.map((p,i) => svg`<g transform=${'translate('+xy[i]+')'}>
        <circle r="10" stroke=${p.color} stroke-width="3" fill="#101c30"/>
        <text y="4" fill="white" font-size="11" text-anchor="middle">${p.id}</text>
      </g>`)}
  </svg>`
}

/** A controller per document. Selection and the next color are local UI state.
 * The host forwards taps from its renderer using place(). */
export class PinTools {
  mode: Mode = 'off'
  private page: Page = 'Edit'
  private selected = 0
  private station = 50
  private custom = ''
  private notice = ''
  private from = 0
  private via = 0
  private to = 0

  constructor(readonly doc:DonutDocument, private update:()=>void, private edit:Edit,
    private history:(redo:boolean)=>void, private show?: (id:string)=>void) {}

  private get s() { return this.doc.value }
  private get pins() { return surveyFor(this.s).pins }
  get current() { return this.pins.find(p => p.id===this.selected) ?? this.pins.at(-1) }
  get color() { return this.custom || Object.values(pinColors)[this.pins.length%Object.keys(pinColors).length]! }

  arm(mode:Mode) {
    this.mode = mode
    this.notice = ''
    this.update()
  }
  choose(id:number) {
    this.selected = id
    this.notice = ''
    this.update()
  }
  place(at:UV|null) {
    if (this.mode==='off') return
    if (!at) {
      this.notice = 'Missed the surface. Try the colored mesh or the map below.'
      this.update()
    } else if (this.mode==='move' && this.current) {
      this.edit(editPin(this.s,this.current.id,uv(at)))
      this.arm('off')
    } else this.add(at)
  }
  private add(at:UV) {
    if (this.pins.length===pinLimit) {
      this.notice = 'All '+pinLimit+' pins are in use. Move or delete a pin.'
      this.update()
      return
    }
    const patch = dropPin(this.s,at,this.color)
    this.edit(patch)
    this.choose(patch.surveys[this.s.shapeId]!.pins.at(-1)!.id)
  }

  view() {
    const s = this.s, board = surveyFor(s), {pins,closed,display} = board
    const pin = this.current, full = pins.length===pinLimit
    const stats = measurePins(s)
    const previous = (redo:boolean) => {
      this.arm('off')
      this.history(redo)
    }
    return html`<div class="pin-panel">
      <div class="row">
        ${toggleButton({text:'Drop pins',pressed:this.mode==='drop',disabled:full && this.mode!=='drop'},
          () => this.arm(this.mode==='drop'?'off':'drop'))}
        ${toggleButton({text:'Move #'+(pin?.id ?? '–'),pressed:this.mode==='move',disabled:!pin},
          () => this.arm(this.mode==='move'?'off':'move'))}
        <button ?disabled=${!this.doc.canUndo} @click=${() => previous(false)}>Undo</button>
        <button ?disabled=${!this.doc.canRedo} @click=${() => previous(true)}>Redo</button>
      </div>
      <small role="status">${this.notice || (this.mode==='move' ? 'Tap the new location for #'+pin?.id+'.' :
        this.mode==='drop' ? 'Tap the surface to add pins. Drag to orbit. Esc ends drops.' :
        'Choose Drop pins, then tap the surface. Drag to orbit.')}</small>
      <div class="row"><b>Next color</b>
        ${toggleButton({text:'Auto',pressed:!this.custom},() => {this.custom='';this.update()})}</div>
      ${colorPicker({label:'Next pin',value:this.color,colors:pinColors},color => {this.custom=color;this.update()})}
      ${pins.length ? html`<div class="pin-stops" role="group" aria-label="Pins in route order">
        ${pins.map(p => html`<button title=${label(p)} aria-label=${'Select '+label(p)}
          aria-pressed=${pin===p} @click=${() => this.choose(p.id)}>
          <i style=${'background-color:'+p.color}></i>${p.id}</button>`)}
      </div>
      <div class="pin-stats">
        <span>${pins.length} ${pins.length===1?'pin':'pins'}</span>
        <span>${closed?'Perimeter':'Path'}<b>${fmt(stats.length)}</b></span>
        <span>Chords<b>${fmt(stats.chordSum)}</b></span>
      </div>
      <div class="row" role="group" aria-label="Pin instruments">
        ${pages.map(text => toggleButton({text,pressed:this.page===text},() => {this.page=text;this.update()}))}
      </div>
      ${this.page==='Route' ? this.route(stats) :
        this.page==='Calipers' ? this.calipers() :
        this.page==='3-point' ? this.triangle() : this.editor(pin!,stats)}
      <section><div class="row">
        ${selectField({label:'Show pins'},(['route','pins','hidden'] as const).map((mode,i) =>
          html`<option value=${mode} .selected=${display===mode}>${['Pins + path','Pins only','Hidden'][i]}</option>`),
          (_,i) => this.edit(surveyPatch(s,{display:(['route','pins','hidden'] as const)[i]!})))}
        <button @click=${() => downloadText(surveyCSV(s),'donut-'+s.shapeId+'-pins.csv','csv')}>CSV</button>
        <button @click=${() => { this.edit(surveyPatch(s,{pins:[]}));this.arm('off') }}>Clear pins</button>
      </div></section>` : html`<p>Add two pins to use the calipers, or three for angles, circles and area.</p>`}
      ${this.map()}
      <div class="buttons">
        <button ?disabled=${full} @click=${() => this.add(s.probe)}>Pin at A</button>
        <button ?disabled=${full} @click=${() => this.add(s.probe2)}>Pin at B</button>
        <button ?disabled=${full} @click=${() => this.add(s.pin)}>Pin at center</button>
      </div>
      <small>${sceneShape(s).name} · ${pins.length}/${pinLimit} pins. Each surface keeps its own set.
        Save scene in Files to keep them. Distances use model units before relief.</small>
    </div>`
  }

  private editor(pin:SurveyPin, stats:ReturnType<typeof measurePins>) {
    const s = this.s, i = this.pins.indexOf(pin), sh = sceneShape(s)
    const {xyz,value,normal,area} = stats.points[i]!
    const patch = (change:Partial<SurveyPin>) => this.edit(editPin(s,pin.id,change))
    const use = (target:string) => {
      this.arm('off')
      this.edit({probe:uv(pin)})
      this.show?.(target)
    }
    return html`<div class="row"><b>#${pin.id}</b>
      <input aria-label="Pin name" placeholder="Name this pin" maxlength="40" .value=${pin.name}
        @change=${(e:Event) => patch({name:pinName((e.target as HTMLInputElement).value)})}
        @keydown=${(e:KeyboardEvent) => { if (e.key==='Enter') (e.target as HTMLInputElement).blur() }}>
      <button @click=${() => {this.edit(editPin(s,pin.id,null));this.arm('off')}}>Delete</button></div>
      ${colorPicker({label:'Recolor #'+pin.id,value:pin.color,colors:pinColors},color => patch({color}))}
      <div class="row">${(['u','v'] as const).map(k => html`<label>${sh[k].plain} ${sh[k].unit}
        ${numberInput({name:'Pin '+k,value:pin[k],min:sh[k].min,max:sh[k].max,tip:sh[k].plain,change:n => patch({[k]:n})})}
      </label>`)}</div>
      <output>XYZ　${vector(xyz)}<br>Field　${fmtPair(value)}<br>
        Normal　${normal ? vector(normal) : 'undefined'}<br>Area density　${fmt(area)}</output>
      <div class="buttons">
        <button @click=${() => use('inspector')}>Inspect</button>
        <button @click=${() => use('compass')}>Center compass</button>
        <button @click=${() => use('arc')}>Center arc</button>
      </div>
      <small>These shortcuts copy #${pin.id} to the white dot A.</small>`
  }

  private route(stats:ReturnType<typeof measurePins>) {
    const s = this.s, {closed,pins} = surveyFor(s)
    const i = pins.indexOf(this.current!), p = pins[i]!
    const {polygon,legs} = stats
    return html`<div class="row">
      ${toggleButton({text:'Close loop',pressed:closed,disabled:pins.length<3},() => this.edit(surveyPatch(s,{closed:!closed})))}
      <button ?disabled=${!i} @click=${() => this.edit(reorderPin(s,p.id,i-1))}>#${p.id} earlier</button>
      <button ?disabled=${i===pins.length-1} @click=${() => this.edit(reorderPin(s,p.id,i+1))}>#${p.id} later</button>
    </div>
    ${polygon ? html`<output>Net projected area　${fmt(polygon.projectedArea)}<br>
      Triangle fan area　${fmt(polygon.fanArea)}<br>Signed XY area　${fmt(polygon.vector[2])}</output>
      <small>Areas use straight edges in space. A folded fan can overlap. See Pins in the Encyclopedia.</small>` :
      html`<small>Use three or more pins and close the loop for perimeter and area.</small>`}
    ${legs.length ? html`<output>Between stops　↑ ${fmt(stats.ascent)}　↓ ${fmt(stats.descent)}</output>
      <table><thead><tr><th>Leg</th><th>Chord</th><th>Path</th><th>Total</th></tr></thead>
        <tbody>${legs.map(l => html`<tr><th>${l.a.id}→${l.b.id}</th>
          <td>${fmt(l.chord)}</td><td>${fmt(l.length)}</td><td>${fmt(l.cumulative)}</td></tr>`)}</tbody>
      </table>` : ''}`
  }

  private selector(title:string, p:SurveyPin, set:(id:number)=>void) {
    return html`<label>${title}${selectField({label:title},this.pins.map(pin =>
      html`<option value=${pin.id} .selected=${pin===p}>${label(pin)}</option>`),v => {set(Number(v));this.update()})}</label>`
  }
  private calipers() {
    const pins = this.pins, s = this.s
    if (pins.length<2) return html`<small>Add one more pin for calipers.</small>`
    const a = pins.find(p => p.id===this.from) ?? pins[0]!
    const b = pins.find(p => p.id===this.to) ?? pins.at(-1)!
    const r = ruler({...s,probe:a,probe2:b})
    const l = sightLine(point3(s,a),point3(s,b))
    const record = (at:UV) => {
      this.from = a.id
      this.to = b.id
      this.add(at)
    }
    const mid = r.route.pointAt(.5)
    const z = r.route.points.map(p => point3(s,p)[2])
    const lo = Math.min(...z), hi = Math.max(...z)
    const y = (height:number) => hi-lo<1e-12 ? 48 : 84-72*(height-lo)/(hi-lo)
    const at = r.route.pointAt(this.station/100), sample = inspectPoint(s,at)
    return html`<div class="row">
      ${this.selector('From',a,id => this.from=id)}${this.selector('To',b,id => this.to=id)}
      <button @click=${() => { this.from=b.id;this.to=a.id;this.update() }}>Swap</button>
    </div><output>Chord ${fmt(l.chord)} · Path ${fmt(r.length)}<br>
      ΔXYZ　${vector(l.delta)}<br>Horizontal ${fmt(l.run)} · Rise ${fmt(l.rise)}<br>
      Azimuth ${deg(l.azimuth)} · Tilt ${deg(l.elevation)}<br>Grade ${fmt(l.grade,'%')}<br>
      Chord midpoint　${vector(l.midpoint)}<br>Route at ½　${fmt(mid.u)}, ${fmt(mid.v)}<br>
      Pair distance ${fmt(r.separation)} · Phase ${deg(r.phase)}<br>
      Change on doubling ${fmt(r.change)}</output>
    <small>Azimuth runs from +X toward +Y. Tilt is measured up from XY. A dash means undefined.</small>
    <div class="buttons">
      <button @click=${() => {
        this.arm('off')
        this.edit({probe:uv(a),probe2:uv(b),measure:'between',showArc:false,loopT:1})
        this.show?.('ruler')
      }}>Send to ruler</button>
      <button ?disabled=${pins.length===pinLimit} @click=${() => record(mid)}>Pin at ½</button>
    </div>
    <section><h3>Height along the route</h3>
      <svg class="plot" viewBox="0 0 300 96" role="img" aria-label="Elevation profile by coordinate progress">
        <path d="M10 12H290 M10 48H290 M10 84H290 M80 12V84 M150 12V84 M220 12V84" stroke="#7abede44"/>
        <polyline points=${z.map((v,i) => (10+i*280/(z.length-1))+','+y(v)).join(' ')}
          fill="none" stroke="#83efdc" stroke-width="2"/>
        <path stroke="#ffd074" d=${'M'+(10+this.station*2.8)+' 6v84'}/>
        <circle fill="#ffd074" cx=${10+this.station*2.8} cy=${y(sample.xyz[2])} r="4"/>
      </svg>
      ${rangeInput({label:'Route progress',value:this.station,min:0,max:100,step:1,unit:'%',
        tip:'Percent of the coordinate step',change:n => {this.station=n;this.update()}})}
      <output>${this.station}% · Z ${fmt(sample.xyz[2])} · ${fmtPair(sample.value)}<br>Low ${fmt(lo)} · High ${fmt(hi)}</output>
      <button ?disabled=${pins.length===pinLimit} @click=${() => record(at)}>Pin at ${this.station}%</button>
      <small>The horizontal axis follows the coordinate step. Low and high use 513 samples.</small>
    </section>`
  }

  private triangle() {
    const s = this.s, pins = this.pins
    if (pins.length<3) return html`<small>Place three pins to fit a circle and measure an angle.</small>`
    const a = pins.find(p => p.id===this.from) ?? pins[0]!
    const b = pins.find(p => p.id===this.via) ?? pins[1]!
    const c = pins.find(p => p.id===this.to) ?? pins.at(-1)!
    const A = point3(s,a), B = point3(s,b), C = point3(s,c)
    const r = threePointArc(A,B,C), circle = r.circle
    return html`<div class="row">
      ${this.selector('From',a,id => this.from=id)}${this.selector('Vertex',b,id => this.via=id)}
      ${this.selector('To',c,id => this.to=id)}
    </div>
    <output>Angle at #${b.id}　${deg(r.angle)}<br>
      Triangle area ${fmt(r.area)} · Perimeter ${fmt(r.perimeter)}</output>
    ${circle ? html`${circleDiagram([a,b,c],[A,B,C],circle)}<output>Center　${vector(circle.center)}<br>Radius ${fmt(circle.radius)} · Diameter ${fmt(2*circle.radius)}<br>
      Sweep ${deg(circle.radians*180/Math.PI)} · Arc ${fmt(circle.length)}<br>
      Sector area ${fmt(circle.sector)}</output>
      <small>The circle lies in the plane of the three points. Its arc runs through the vertex.</small>` :
      html`<small>Choose three distinct points away from a straight line to fit a circle.</small>`}
    <button @click=${() => {
      this.arm('off')
      this.edit({probe:uv(a),pin:uv(b),probe2:uv(c)})
      this.show?.('protractor')
    }}>Send to protractor</button>
    <small>This also sets the spread center to #${b.id}.</small>`
  }

  private map() {
    const s = this.s, sh = sceneShape(s)
    const place = (e:MouseEvent) => {
      const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
      const offset = (n:number,min:number,max:number) => min+(max-min)*Math.max(0,Math.min(1,n))
      const at = {u:offset((e.clientX-r.left)/r.width,sh.u.min,sh.u.max),
        v:offset((r.bottom-e.clientY)/r.height,sh.v.min,sh.v.max)}
      if (this.mode==='move') this.place(at)
      else this.add(at)
    }
    return html`<details><summary>Coordinate map · reach hidden faces</summary>
      <svg class="plot interactive" viewBox="0 0 300 150" role="img" aria-label="Pin map" @click=${place}>
        <path stroke="#94c9ea44" d=${Array.from({length:11},(_,i) => 'M'+(i*30)+' 0v150 M0 '+(i*15)+'h300').join(' ')}/>
        ${this.pins.map(p => svg`<g transform=${'translate('+(300*(p.u-sh.u.min)/(sh.u.max-sh.u.min))+','+
          (150*(sh.v.max-p.v)/(sh.v.max-sh.v.min))+')'}>
          <circle r="9" fill="#071329" stroke=${p.color} stroke-width="3"/>
          <text text-anchor="middle" y="4" font-size="11" fill="white">${p.id}</text></g>`)}
      </svg>
      <small>Tap to ${this.mode==='move'?'move':'add'} a pin. ${sh.u.plain} increases right, ${sh.v.plain} up.
        The grid shows coordinates. Edit sets exact values.</small></details>`
  }
}
