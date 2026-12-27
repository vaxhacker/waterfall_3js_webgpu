import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
import { trackName, type TrackId } from '../sim/insert-design'
import { starting, vintageUnits, type Dial, type Unit, type Vintage, type VintageRack } from '../sim/vintage-design'
import { vintageResponse } from '../sim/vintage-filter'
import { emit } from './events'
import { RotaryDrag } from './rotary'
import styles from './styles/vintage-panel.css'

const format = (d: Dial,x: number) => d.titles?.[d.stops!.indexOf(x)] ??
  (d.unit === 'Hz' && x === 0 ? 'Off' : x+(d.unit ? ' '+d.unit : ''))
const freqLabel = (x: number) => x<1000 ? String(x) : (x/1000)+'k'
const unitFor = (v?: Vintage) => vintageUnits.find(u=>u.id===v?.id) ?? vintageUnits[0]!
const initial = (u: Unit): Vintage => ({id:u.id,on:false,values:starting(u)})

export class VintagePanel extends LitElement {
  static override properties = {
    track:{}, rack:{attribute:false}, rate:{type:Number}, opened:{state:true}, memory:{state:true},
  }
  static override styles = styles
  declare track: TrackId
  declare rack: VintageRack
  declare rate?: number
  declare private opened: boolean
  declare private memory: Vintage | undefined
  private readonly drag = new RotaryDrag()
  private readonly slots = new Map<string,Vintage>()
  private get dialog() { return this.renderRoot.querySelector('dialog')! }
  private get current() { return this.rack?.[this.track] ?? initial(vintageUnits[0]!) }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('track')) {
      this.memory = undefined
      this.slots.clear()
      if (this.opened) this.dialog.close()
    }
  }
  private write(v?: Vintage) {
    const rack = {...this.rack}
    if (v) rack[this.track]=v
    else delete rack[this.track]
    emit(this,'tune',{ vintageEQ:Object.keys(rack).length ? rack : null })
  }
  private select(id: string) {
    const prev=this.current
    this.slots.set(prev.id,prev)
    const next=this.slots.get(id) ?? initial(vintageUnits.find(u=>u.id===id)!)
    this.write({...next,on:prev.on})
  }
  private plot(v: Vintage) {
    const rate=this.rate ?? 48000, max=Math.min(rate*.48,20000), span=Math.log(max/20)
    const hz=(t:number)=>20*Math.exp(span*t)
    const data=vintageResponse(v,rate,Array.from({length:361},(_,i)=>hz(i/360)))
    const range=Math.max(6,Math.ceil(Math.min(36,Math.max(...data.map(x=>Math.abs(x.db))))/6)*6)
    const path=data.map(({db},i)=>(40+i*2)+','+(68-56*Math.max(-1,Math.min(1,db/range))).toFixed(2)).join(' ')
    const inspect=(e:PointerEvent)=>{
      const box=(e.currentTarget as SVGElement).getBoundingClientRect()
      const i=Math.min(360,Math.max(0,Math.round(360*((e.clientX-box.left)/box.width*780-40)/720)))
      const point=data[i]!
      const text=this.renderRoot.querySelector('output')!
      text.textContent=Math.round(hz(i/360))+' Hz  ·  '+point.db.toFixed(2)+' dB  ·  '+Math.round(Math.atan2(point.im,point.re)*180/Math.PI)+'°'
    }
    return html`<div class="scope"><div><span>Linear EQ · color excluded</span>
      <output>${v.on ? 'EQ in' : 'Bypass'} · ${rate/1000} kHz</output></div>
      <svg viewBox="0 0 780 158" role="img" aria-label="Filter magnitude in decibels" @pointermove=${inspect}>
        ${[-1,-.5,0,.5,1].map(n=>svg`<path d=${'M40 '+(68-56*n)+'h720'} class=${n?'':'zero'}/>
          <text x="32" text-anchor="end" y=${73-56*n}>${n*range}</text>`)}
        ${[20,50,100,200,500,1000,2000,5000,10000,20000].filter(f=>f<=max).map(f=>{
          const x=40+720*Math.log(f/20)/span
          return svg`<path d=${'M'+x+' 12v112'}/><text x=${x} y="147" text-anchor="middle">${freqLabel(f)}</text>`
        })}
        <polyline points=${path} />
      </svg></div>`
  }
  private dial(v:Vintage,group:string,d:Dial) {
    const x=v.values[d.key]!, name=group+' · '+d.label
    const set=(n:number)=>{
      const latest=this.current
      if (latest.id===v.id) this.write({...latest,values:{...latest.values,[d.key]:n}})
    }
    const stop=d.stops?.indexOf(x), max=d.log ? 2000 : d.max, min=d.log ? 0 : d.min
    const value=d.log ? Math.round(2000*Math.log(x/d.min)/Math.log(d.max/d.min)) : x
    const pos=stop===undefined ? (value-min)/(max-min) : stop/(d.stops!.length-1)
    const change=(e: Event)=>{
      const raw=Number((e.currentTarget as HTMLInputElement).value)
      set(d.log ? Math.round(d.min*(d.max/d.min)**(raw/2000)) : raw)
    }
    return html`<div class="control" data-key=${d.key}>
      <span>${d.label}</span>
      ${d.stops ? html`<label class="switch"><i class=${d.titles?'toggle':'detent'} style=${'--turn:'+(pos*270-135)+'deg;--slot:'+pos*100+'%'}>
        </i><select aria-label=${name} @change=${change}>
        ${d.stops.map(n=>html`<option .selected=${n===x} value=${n}>${format(d,n)}</option>`)}</select></label>` :
        html`<label class="pot"><i style=${'--turn:'+(pos*270-135)+'deg'}></i>
        <input type="range" min=${min} max=${max} step=${d.step} .value=${String(value)} aria-label=${name}
          aria-valuetext=${format(d,x)} @input=${change}
          @pointerdown=${(e:PointerEvent)=>this.drag.start(e,value)}
          @pointermove=${(e:PointerEvent)=>this.drag.move(e)}
          @wheel=${(e:WheelEvent)=>this.drag.wheel(e)}
          @lostpointercapture=${()=>this.drag.end()} @dblclick=${()=>set(d.start)} /></label>
        <span class="read"><input type="number" min=${d.min} max=${d.max} step=${d.step} .value=${String(x)}
          aria-label=${name+' exact'} @change=${(e:Event)=>{
            const a=e.currentTarget as HTMLInputElement
            if (Number.isFinite(a.valueAsNumber)&&a.validity.valid) set(a.valueAsNumber)
            else a.value=String(x)
          }} />${d.unit}</span>`}
    </div>`
  }
  private panel(v:Vintage) {
    const u=unitFor(v)
    return html`<article class=${u.id} style=${'--paint:'+u.paint+';--cap:'+u.cap}>
      <header><div><small>WATERFALL   /   ${trackName(this.track)}</small>
        <h2>${u.name}</h2></div>
        <select class="model" aria-label="Vintage equalizer" @change=${(e:Event)=>this.select((e.target as HTMLSelectElement).value)}>
          ${[...new Set(vintageUnits.map(m=>m.family))].map(f=>html`<optgroup label=${f}>
          ${vintageUnits.filter(m=>m.family===f).map(m=>html`<option value=${m.id} .selected=${m===u}>${m.name}</option>`)}</optgroup>`)}
        </select>
        <button class="power" aria-pressed=${v.on} @click=${()=>this.write({...v,on:!v.on})}>${v.on?'EQ in':'Bypass'}</button>
        <button aria-label="Close vintage equalizer" @click=${()=>this.dialog.close()}>✕</button>
      </header>
      ${this.plot(v)}
      <section>${u.groups.map(([group,...dials])=>html`<fieldset><legend>${group}</legend>
        ${dials.map(d=>this.dial(v,group,d))}</fieldset>`)}</section>
      <footer><p>${u.guide}</p>
        <div><button @click=${()=>this.write({...v,on:true,values:{...starting(u),...u.example}})}>Try sound</button>
        <button @click=${()=>this.write({...v,values:starting(u)})}>Reset</button>
        <button @click=${()=>{this.memory=v}}>Store A</button>
        <button ?disabled=${!this.memory} @click=${()=>{const a=this.memory; this.memory=v; this.write(a)}}>Swap A/B</button>
        <button @click=${()=>{this.write();this.dialog.close()}}>Remove</button></div>
        <small>After Tone · before the rack · Shift for fine moves · double-click a knob to reset</small>
      </footer>
    </article>`
  }
  protected override render() {
    const v=this.current
    return html`<button class="open" aria-haspopup="dialog" title="Vintage equalizers" aria-label="Open vintage equalizers"
      data-active=${String(v.on)} @click=${async()=>{this.opened=true;await this.updateComplete;this.dialog.showModal()}}>EQ+</button>
      <dialog aria-label="Vintage equalizers" @close=${()=>{this.opened=false;this.drag.end()}}
        @keydown=${(e:KeyboardEvent)=>e.stopPropagation()}>
        ${this.opened ? this.panel(v) : nothing}
      </dialog>`
  }
}
customElements.define('vintage-panel',VintagePanel)
