import { html, LitElement, type PropertyValues } from 'lit'
import { analog, analogKeys, analogModel, analogModels, type AnalogModel } from '../../../simulation/effects/analog-design'
import type { TrackId } from '../../../simulation/sound/mixer/insert-design'
import { analogChoices, analogFace, tonePosition, toneText, type ToneKnob } from '../../effects/analog-face'
import { emit } from '../../controls/events'
import { foundation } from '../../controls/foundation'
import { HeldValue } from '../../settings/held-value'
import { RotaryDrag } from '../../controls/rotary'
import '../../controls/precise-value'
import '../../controls/face-picker'
import styles from './strip-tone.css'

// Pass the six readings as primitives. A moving instrument, meter or other
// channel never repaints this bank or its illustrated popover.
export class StripTone extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    track: {}, model: {type:Number}, bypass: {type:Boolean}, sampleRate: {type:Number},
    low: {type:Number}, mid: {type:Number}, hz: {type:Number}, high: {type:Number},
  }
  declare track: TrackId
  declare model: number
  declare bypass: boolean
  declare sampleRate?: number
  declare low: number
  declare mid: number
  declare hz: number
  declare high: number
  private readonly drag = new RotaryDrag()
  /** One for each knob, since two fingers can hold two. */
  private readonly hands: Record<ToneKnob, HeldValue> = {
    Low: new HeldValue(this), Mid: new HeldValue(this), Hz: new HeldValue(this), High: new HeldValue(this),
  }
  private readonly preview = (id: AnalogModel) =>
    analogFace(id, this.low, this.mid, this.hz, this.high, this.sampleRate)

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('track')) for (const hand of Object.values(this.hands)) hand.end()
  }
  private dial(name: ToneKnob, live: number) {
    const key = analogKeys(this.track)[name], hand = this.hands[name], value = hand.value ?? live
    const [label,min,max,step,unit] = analog.controls[key]
    const display = toneText(name,value)
    const position = tonePosition(name,value)
    const log = name === 'Hz'
    const hint = analog.advice[key] + ' Drag up or right. Shift for fine changes. Double-click to reset.'
    const set = (v: number) => emit(this, 'tune', { [key]: v })
    const input = (event: Event) => {
      const v = (event.currentTarget as HTMLInputElement).valueAsNumber
      const next = log ? Math.round(min * (max/min)**(v/1000)) : Number(v.toFixed(1))
      hand.move(next)
      set(next)
    }
    return html`<div class="dial" data-knob=${name} style=${'--angle:'+(270*position-135)+'deg'}
        @focusin=${()=>emit(this,'focus-mix',key)}>
      <i aria-hidden="true"></i><span>${name}</span>
      <input type="range" data-setting=${key} aria-label=${label} aria-description=${hint}
        aria-valuetext=${display+' '+unit} min=${log?0:min} max=${log?1000:max} step=${step}
        .value=${String(log?Math.round(position*1000):value)} @input=${input}
        @keydown=${(event:KeyboardEvent)=>hand.key(event,value)} @blur=${hand.end}
        @pointerdown=${(event:PointerEvent)=>{hand.press(event,value); this.drag.start(event,log?position*1000:value)}}
        @pointermove=${(event:PointerEvent)=>this.drag.move(event)}
        @lostpointercapture=${()=>this.drag.end()} @dblclick=${()=>set(analog.defaults[key])}/>
      <precise-value .param=${key} .value=${value} .label=${label} .text=${display}></precise-value>
    </div>`
  }

  private choose(event: CustomEvent<AnalogModel>) {
    event.stopPropagation()
    const index = analogModels.indexOf(event.detail)
    if (index !== -1 && index !== this.model) emit(this, 'tune', { [analogKeys(this.track).Model]: index })
  }
  protected override render() {
    const { Model, Bypass } = analogKeys(this.track)
    const model = analogModel(this.model)
    return html`<div class="plate" data-model=${model} ?data-bypassed=${this.bypass}>
      <div class="selector">
        <button type="button" data-setting=${Bypass} aria-pressed=${!this.bypass}
          aria-label=${analog.controls[Bypass][0].replace('bypass','on')}
          aria-description=${this.bypass?'Enable strip tone.':'Bypass strip tone and keep the insert rack.'}
          @focus=${()=>emit(this,'focus-mix',Bypass)}
          @click=${()=>emit(this,'tune',{[Bypass]:this.bypass?0:1})}>Tone</button>
        <face-picker .label=${analog.controls[Model][0]} .setting=${Model} .hint=${analog.advice[Model]}
          .value=${model} .options=${analogChoices} .preview=${this.preview}
          @focusin=${()=>emit(this,'focus-mix',Model)} @choose=${this.choose}></face-picker>
      </div>
      ${this.dial('Low',this.low)}${this.dial('Mid',this.mid)}${this.dial('Hz',this.hz)}${this.dial('High',this.high)}
    </div>`
  }
}
customElements.define('strip-tone', StripTone)
