import {html, LitElement, nothing} from 'lit'
import {colorHex, colorTargets} from '../sim/color'
import {dyeRamp} from '../sim/dye'
import type {Settings} from '../sim/settings'
import {paletteHex, stops, zones, zoneLabels, type Zone} from '../sim/zones'
import type {ColorPick,ProbeTransfer} from './color-console'
import {emit} from './events'
import {foundation} from './foundation'
import styles from './styles/color-source.css'

type Target = Exclude<ColorPick,'zone'>
type Item = {id:string, label:string, hex?:string, ramp?:readonly string[]}
/** The destination owns the transfer. Browsing never changes a setting,
 * activates a palette, moves a camera or opens another studio window. */
export class ColorSource extends LitElement {
  static override properties={
    settings:{attribute:false}, target:{}, destination:{}, sample:{}, ramp:{attribute:false},
    source:{state:true}, material:{state:true}, hint:{}
  }
  static override styles=[...foundation,styles]
  declare settings:Settings
  declare target:Target
  declare destination:string
  declare sample?:string
  declare ramp?:readonly string[]
  declare hint:string
  declare private source?:string
  declare private material?:Zone
  private items(){
    const list:Item[]=[{id:'image',label:'Scene pixel'}]
    if(this.sample)list.push({id:'last',label:'Sample '+this.sample.toUpperCase(),hex:this.sample})
    if(this.target==='stop'){
      if(this.ramp?.length===5)list.push({id:'ramp',label:'Sampled ramp',ramp:this.ramp})
      list.push({id:'dye',label:'Dye pigments',ramp:dyeRamp(this.settings)})
    }
    if(this.target!=='tint') for(const tint of colorTargets){
      list.push({id:'tint'+tint,label:tint+' tint',hex:colorHex(this.settings,tint)})
    }
    if(this.target!=='stop') for(const stop of stops)list.push({id:'stop'+stop,label:'Palette stop '+stop,hex:paletteHex(this.settings,stop)})
    return list
  }
  focusPick(){this.renderRoot.querySelector('button')?.focus({preventScroll:true})}
  private apply(item:Item,zone?:Zone){
    const target=zone?'zone':this.target
    if(item.id==='image'){
      emit(this,'sample-color',{target,zone})
      return
    }
    const hex=item.hex??item.ramp?.[2]
    if(!hex)return
    const data:ProbeTransfer={hex,target,...(zone?{zone}:{}),...(item.ramp?{ramp:item.ramp}:{})}
    emit(this,'use-color',data)
  }
  protected override render(){
    const list=this.items()
    const item=list.find(t=>t.id===this.source)??list[0]!
    const zone=this.target==='stop'?this.material:undefined
    const destination=zone?zoneLabels[zone]+' only':item.ramp?'all five stops':this.destination
    const pick=item.id==='image'
    const label=pick?'Sample scene for '+destination:(this.target==='band'?'Center ':'Set ')+destination
    const tip=zone?'Replace the palette and send it only to '+zoneLabels[zone].toLowerCase()+'. All other palette sends go to zero.':
      pick?this.hint:this.target==='band'?'Move the center to this hue. The image changes when the band has a correction.':
      item.ramp?'Replace all five stops and keep the material levels.':'Copy this color to '+destination+'.'
    const swatch=item.hex??(item.ramp?'linear-gradient(90deg,'+item.ramp.join(',')+')':'')
    return html`<label>From
      <select aria-label="Color source" aria-description="Choose a source. The adjacent command applies it."
        @change=${(e:Event)=>this.source=(e.currentTarget as HTMLSelectElement).value}>
        ${list.map(x=>html`<option value=${x.id} .selected=${x===item}>${x.label}</option>`)}
      </select></label>
      ${this.target==='stop'?html`<select aria-label="Palette destination" aria-description="Keep the material levels or replace them with one material at full strength."
        @change=${(e:Event)=>this.material=(e.currentTarget as HTMLSelectElement).value as Zone}>
        <option value="">Keep levels</option>
        ${zones.map(z=>html`<option value=${z} .selected=${zone===z}>${zoneLabels[z]} only</option>`)}
      </select>`:nothing}
      <button type="button" aria-label=${label} aria-description=${tip} data-tip=${tip} @click=${()=>this.apply(item,zone)}>
        ${swatch?html`<i aria-hidden="true" style="background:${swatch}"></i>`:nothing}
        ${pick?(this.target==='band'?'Pick hue':'Pick color'):label}
      </button>
      ${zone?html`<small>${tip}</small>`:nothing}`
  }
}
customElements.define('color-source',ColorSource)
