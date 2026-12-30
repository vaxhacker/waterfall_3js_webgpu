import { css, html, LitElement, nothing } from 'lit'
import { ranges, type Program, type Tuning } from '@waterfallsim/studio/controls/controllers/profiles'
import { emit } from '@waterfallsim/studio/ui/events'
import shared from '../styles/binding-controls.css'
import '@waterfallsim/studio/ui/controllers/pad-dial'

type Key = keyof Tuning | 'zone' | 'vibration' | 'sensitivity' | 'resistance'
const labels = {
  move:['Left stick','Left stick gain'], look:['Right stick','Right stick gain'],
  curve:['Curve','Above 100% makes small moves gentler'], trigger:['Triggers','Analog trigger gain'],
  zone:['Dead zone','Ignore small movements around the centre'],
  vibration:['Vibration','Master strength of the two motors'],
  spray:['Spray','Water near the camera'], impact:['Impacts','Stone strikes'],
  pulse:['Beat','Pulse level when the beat switch is on'], speaker:['Sound','Level of the separate controller cues'],
  sensitivity:['Gyro','Motion sensitivity'], resistance:['Resistance','Adaptive trigger resistance'],
}
const extras = {
  zone:[5,50,16], vibration:[0,100,35], sensitivity:[10,200,100], resistance:[0,6,4],
} as const
export function setDial(p: Program, key: Key, value: number) {
  if (key === 'zone') p.zone = value / 100
  else if (key === 'vibration' || key === 'sensitivity' || key === 'resistance') p.sense[key] = value
  else p.tune[key] = value
}

export class PadControls extends LitElement {
  static override properties = {
    soundOnly:{ type:Boolean }, external:{ type:Boolean }, program:{ attribute:false }, feedback:{ type:Boolean }, extended:{ type:Boolean },
    canChoose:{ type:Boolean }, status:{}, sound:{}, soundOn:{ type:Boolean }, busy:{ type:Boolean },
  }
  declare soundOnly: boolean
  declare external: boolean
  declare program: Program
  declare feedback: boolean
  declare extended: boolean
  declare canChoose: boolean
  declare status: string
  declare sound: string
  declare soundOn: boolean
  declare busy: boolean
  static override styles = [shared, css`
    :host { display:block; }
    .dials { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:3px; padding:10px 4px; background:linear-gradient(#233740,#15242b); }
    .detail { display:grid; gap:10px; padding:12px; border-top:1px solid var(--rim); }
    .detail .dials { border-radius:7px; }
    .detail .sound, .detail .extra { grid-template-columns:repeat(2,minmax(0,1fr)); }
    strong { font-size:13px; color:var(--mint); }
    .row { display:flex; align-items:center; flex-wrap:wrap; gap:10px; font-size:12px; }
    .row label { display:flex; align-items:center; gap:6px; }
    small { line-height:1.45; }
    @container (width < 400px) { .dials { padding-inline:2px; --pad-label-height:2lh; } .detail { padding:7px; } }
  `]
  private dial(key: Key) {
    const { zone, sense, tune } = this.program
    const value = key === 'zone' ? Math.round(zone * 100) :
      key === 'vibration' || key === 'resistance' || key === 'sensitivity' ? sense[key] : tune[key]
    const [min,max,initial] = ({ ...ranges, ...extras })[key]
    const [label,hint] = this.external && key === 'spray' ? ['Fine','Light feedback'] :
      this.external && key === 'impact' ? ['Impact','Strong feedback'] : labels[key]
    return html`<pad-dial .label=${label} .hint=${hint} .value=${value} .initial=${initial}
      .min=${min} .max=${max} .step=${key === 'resistance' ? 2 : 1} .unit=${key === 'resistance' ? '/6' : '%'}
      ?warm=${this.feedback || key === 'zone'} @dial-value=${({ detail }: CustomEvent<number>) =>
        emit(this,'pad-dial-change',{ key, value:detail })}></pad-dial>`
  }
  protected override render() {
    if (!this.feedback) return html`<div class="dials">
      ${this.dial('zone')}${this.dial('move')}${this.dial('look')}${this.dial('curve')}${this.dial('trigger')}
    </div>`
    return html`<section class="detail">
      ${this.soundOnly ? html`<strong>Sound cues</strong>
        <div class="dials sound">${this.dial('speaker')}${this.dial('pulse')}</div>` :
        html`<strong>Haptics & sound</strong>
          <small>${this.status}</small>
          <div class="dials">${this.dial('vibration')}${this.dial('spray')}${this.dial('impact')}${this.dial('pulse')}${this.dial('speaker')}</div>`}
      <div class="row"><label><input type="checkbox" .checked=${this.program.sense.beat}
        @change=${(event: Event) => emit(this,'pad-beat',(event.target as HTMLInputElement).checked)}> ${this.soundOnly ? 'Sound on the beat' : 'Pulse on the beat'}</label></div>
      ${this.extended && !this.soundOnly ? html`<div class="dials extra">${this.dial('sensitivity')}${this.dial('resistance')}</div>` : nothing}
      <div class="row"><button ?disabled=${!this.canChoose && !this.soundOn && !this.busy}
        @click=${() => emit(this,'pad-sound',null)}>${this.busy ? 'Cancel' : this.soundOn ? 'Stop cues' : 'Enable sound cues'}</button></div>
      <small role="status">${this.sound || (this.canChoose ? 'Choose an output for feedback and beats. The main mix stays on its current speakers.' :
        'Select a connected controller for separate sound cues.')}</small>
    </section>`
  }
}
customElements.define('pad-controls', PadControls)
