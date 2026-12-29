import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, type PropertyValues } from 'lit'
import { analog, analogKeys, analogModel, analogModels, type AnalogField, type AnalogModel } from '@waterfallsim/studio/scene/analog-design'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import { analogChoices, analogFace, tonePosition, toneText, type ToneKnob } from '@waterfallsim/studio/ui/analog-face'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { DialGesture } from '@waterfallsim/studio/ui/dial-gesture'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import type { VintageRack } from '@waterfallsim/studio/scene/vintage-design'
import '@waterfallsim/studio/ui/vintage-panel'
import '@waterfallsim/studio/ui/precise-value'
import '@waterfallsim/studio/ui/face-picker'
import styles from './styles/strip-tone.css'

// Pass the six readings as primitives. A moving instrument, meter or other
// channel never repaints this bank or its illustrated popover.
export class StripTone extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    vintage: {attribute:false}, scene: {attribute:false}, saved: {attribute:false}, track: {}, model: {type:Number}, bypass: {type:Boolean}, sampleRate: {type:Number},
    low: {type:Number}, mid: {type:Number}, hz: {type:Number}, high: {type:Number},
  }
  declare vintage: VintageRack
  declare scene?: object | undefined
  declare saved?: Record<AnalogField, number>
  declare track: TrackId
  declare model: number
  declare bypass: boolean
  declare sampleRate?: number
  declare low: number
  declare mid: number
  declare hz: number
  declare high: number
  private readonly gestures = new SceneGesture(this)
  private control(name: ToneKnob) {
    return new DialGesture(this, this.gestures, () => analogKeys(this.track)[name])
  }
  private readonly hands = {
    Low: this.control('Low'), Mid: this.control('Mid'), Hz: this.control('Hz'), High: this.control('High'),
  }
  private readonly preview = (id: AnalogModel) =>
    analogFace(id, this.low, this.mid, this.hz, this.high, this.sampleRate)

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('track') || changed.has('scene')) {
      this.gestures.retire()
      for (const hand of Object.values(this.hands)) hand.end()
    }
  }
  private dial(name: ToneKnob, live: number) {
    const key = analogKeys(this.track)[name], hand = this.hands[name], value = hand.value ?? this.saved?.[name] ?? live
    const [label,min,max,step,unit] = analog.controls[key]
    const display = toneText(name,value)
    const reading = hand.value === undefined && live !== value ? toneText(name, live) : undefined
    const position = tonePosition(name, hand.value ?? live)
    const log = name === 'Hz'
    const hint = analog.advice[key] + ' Drag up or right. Shift for fine changes. Double-click to reset.'
    const set = (v: number) => emit(this, 'tune', { [key]: v })
    const input = (event: Event) => {
      const v = (event.currentTarget as HTMLInputElement).valueAsNumber
      // This inverts tonePosition on a 0…1000 slider. Near 120 Hz one step is only
      // about 0.51 Hz. Rounding to whole hertz leaves 956 distinct frequencies
      // across the 1001 positions.
      const next = log ? Math.round(min * (max/min)**(v/1000)) : Number(v.toFixed(1))
      hand.move(next)
      set(next)
    }
    return html`<div class="dial" data-knob=${name} style=${'--angle:'+(270*position-135)+'deg'}
        @focusin=${()=>emit(this,'focus-mix',key)}>
      <i aria-hidden="true"></i><span>${name}</span>
      <input type="range" data-setting=${key} aria-label=${label} aria-description=${hint}
        aria-valuetext=${display+' '+unit+(reading ? ' · Live '+reading+' '+unit : '')} min=${log?0:min} max=${log?1000:max} step=${step}
        .value=${String(log?Math.round(position*1000):hand.value ?? live)} @input=${input}
        @keydown=${inputDispatcher.focused((event: KeyboardEvent) => {
          if (!hand.key(event, value)) return
          if (event.currentTarget && hand.value !== undefined && value !== live) {
            const range = event.currentTarget as HTMLInputElement
            range.valueAsNumber = log ? Math.round(tonePosition(name, value) * 1000) : value
          }
        })}
        @pointerdown=${(event:PointerEvent)=>hand.press(event,value,log?(v:number)=>tonePosition(name,v)*1000:value)}
        @pointermove=${(event:PointerEvent)=>hand.turn(event)}
        @lostpointercapture=${hand.end} @dblclick=${()=>set(analog.defaults[key])}/>
      <precise-value .scene=${this.scene} .live=${reading} .param=${key} .value=${value} .label=${label} .text=${display}></precise-value>
    </div>`
  }

  private choose(event: CustomEvent<AnalogModel>) {
    event.stopPropagation()
    const index = analogModels.indexOf(event.detail)
    if (index !== -1 && index !== (this.saved?.Model ?? this.model)) emit(this, 'tune', { [analogKeys(this.track).Model]: index })
  }
  protected override render() {
    const { Model, Bypass } = analogKeys(this.track)
    const model = analogModel(this.saved?.Model ?? this.model)
    const bypass = this.saved ? this.saved.Bypass >= .5 : this.bypass
    // Keep the plate on the sounding circuit while the controls edit the saved one.
    return html`<div class="plate" data-model=${analogModel(this.model)} ?data-bypassed=${this.bypass}>
      <div class="selector">
        <div class="switches">
        <button type="button" data-setting=${Bypass} aria-pressed=${!bypass}
          aria-label=${analog.controls[Bypass][0].replace('bypass','on')}
          aria-description=${bypass?'Enable strip tone.':'Bypass strip tone and keep the insert rack.'}
          @focus=${()=>emit(this,'focus-mix',Bypass)}
          @click=${()=>emit(this,'tune',{[Bypass]:bypass?0:1})}>Tone</button>
        <vintage-panel .scene=${this.scene} .rack=${this.vintage} .track=${this.track} .rate=${this.sampleRate}></vintage-panel></div>
        <face-picker .label=${analog.controls[Model][0]} .setting=${Model} .hint=${analog.advice[Model]}
          .value=${model} .options=${analogChoices} .preview=${this.preview}
          @focusin=${()=>emit(this,'focus-mix',Model)} @choose=${this.choose}></face-picker>
      </div>
      ${this.dial('Low',this.low)}${this.dial('Mid',this.mid)}${this.dial('Hz',this.hz)}${this.dial('High',this.high)}
    </div>`
  }
}
customElements.define('strip-tone', StripTone)
