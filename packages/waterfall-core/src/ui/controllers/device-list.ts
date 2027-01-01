import { midiPicture } from '@waterfallsim/studio/ui/controllers/midi-panel'
import type { MidiRow } from '@waterfallsim/studio/controls/midi-input'
import { css, html, LitElement, nothing, svg } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from '@waterfallsim/studio/ui/events'
import shared from '../styles/binding-controls.css'
import type { Model } from '@waterfallsim/studio/controls/controllers/catalog'

export interface PadRow {
  port: number
  model: Model
  connected: boolean
  active: boolean
  title: string
}
const keyboard = svg`<svg viewBox="0 0 100 54" aria-hidden="true">
  <rect x="3" y="10" width="94" height="40" rx="5" fill="#867f68"/>
  <rect x="3" y="7" width="94" height="40" rx="4" fill="#f9ecc6"/>
  ${[11,20,29].map(y => svg`<path d="M8 ${y+3}h85" stroke="#444248" stroke-width="7" stroke-dasharray="7 2"/>`)}
  <path d="M8 40h14m4 0h45m4 0h16" stroke="#4c4f4d" stroke-width="5"/></svg>`
function pad(model?: Model) {
  const offset = model?.family === 'xbox' || model?.family === 'switch'
  return svg`<svg viewBox="0 0 100 54" aria-hidden="true">
    <path d="M10 15L14 4h22l2 8h24l2-8h22l4 11" fill="#83929d" stroke="#14191e" stroke-width="3"/>
    <path d="M6 20Q8 6 24 8l26 2 26-2q16-2 18 12l4 20q0 18-14 10L70 39H30L16 50Q2 58 2 40Z" fill="#aa9475"/>
    <path d="M6 18Q8 5 24 7l26 2 26-2q16-2 18 11l4 20q0 17-14 9L70 36H30L16 47Q2 55 2 38Z"
      fill=${offset ? '#88979e' : '#efddb8'} stroke="#151c21" stroke-width="1.6"/>
    <path d="M36 12h28l-2 10H38Z" fill=${model?.family === 'sony' ? '#344451' : '#b9a88c'}/>
    <path d="M40 14h20" stroke=${model?.accent ?? '#f63'} stroke-width="2"/>
    <g transform=${offset ? 'translate(34 36)' : 'translate(20 23)'}>
      <path d="M-9 0H9M0-9V9" stroke="#17242c" stroke-width="6"/></g>
    ${[offset ? [20,21] : [35,36],[65,36]].map(([x,y]) => svg`<circle cx=${x} cy=${y} r="8" fill="#122028"/>
      <circle cx=${x} cy=${y} r="5" fill="#394552" stroke="#869698"/>`)}
    <circle cx="80" cy="22" r="12" fill="#19232a"/>
    ${['#f26a54','#ffcf53','#69bce8','#b887df'].map((fill,i) => svg`<circle cx=${[80,87,73,80][i]} cy=${[29,22,22,15][i]} r="3.3" fill=${fill}/>`)}
  </svg>`
}

export class DeviceList extends LitElement {
  static override properties = {
    padsFirst:{ type:Boolean }, rows:{ attribute:false }, midi:{attribute:false}, current:{}, removable:{ type:Boolean }, confirming:{ state:true },
  }
  declare padsFirst: boolean
  declare rows: PadRow[]
  declare midi?: MidiRow[]
  declare current: number | 'keyboard' | 'gamepad' | `midi:${number}`
  declare removable: boolean
  declare private confirming: boolean
  static override styles = [shared, css`
    :host { display:flex; flex-direction:column; background:#0f1b21; min-width:0; border-right:1px solid var(--rim); }
    header { padding:12px 10px 6px; color:var(--muted); text-transform:uppercase; letter-spacing:.14em; font:bold 10px system-ui; }
    .items { display:flex; flex-direction:column; gap:6px; padding:6px; max-height:510px; overflow:auto; scrollbar-width:thin; }
    .item { flex:none; display:grid; justify-items:center; gap:3px; padding:7px 4px; position:relative; border-color:transparent; background:#15252c; min-width:0; }
    @container (width >= 820px) {
      .items:has(:nth-child(6)) .item { grid-template-columns:45px minmax(0,1fr); justify-items:start; min-height:53px; }
      .items:has(:nth-child(6)) svg { grid-row:1/3; align-self:center; max-width:100%; }
      .items:has(:nth-child(6)) i { right:1px; top:1px; }
    }
    .item:hover { border-color:#86a2ae; }
    .item[aria-pressed=true] { border-color:var(--tone,var(--mint)); color:var(--tone,var(--mint)); background:#22383f; }
    .item:focus-visible { outline:2px solid white; outline-offset:-3px; color:white; }
    svg { width:68px; max-width:80%; filter:drop-shadow(0px 3px 2px #0006); }
    .item b, .item small { max-width:100%; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; font-size:11px; }
    .item small { font-size:10px; }
    i { position:absolute; top:6px; right:6px; width:6px; height:6px; border-radius:50%; background:#6e8189; }
    i[data-on] { background:var(--mint); }
    i[data-active] { background:var(--amber); box-shadow:0 0 7px var(--amber); }
    .tools { margin-top:auto; padding:7px; display:flex; gap:5px; border-top:1px solid var(--rim); }
    .tools button { flex:1; font-size:20px; padding:1px; }
    .remove { display:grid; padding:8px; gap:5px; font-size:11px; }
    .remove button { margin:0; padding:3px; font-size:12px; }
    @container (width < 820px) {
      :host { flex-direction:row; border-right:none; border-bottom:1px solid var(--rim); }
      header { display:none; }
      .items { flex-direction:row; flex:auto; }
      .item { flex:none; width:97px; padding:4px 3px; }
      .item small { display:none; }
      svg { width:52px; }
      .tools { flex-direction:column; padding:5px; border:none; margin:0; }
      .tools button { width:34px; min-height:30px; }
      .remove { max-width:115px; }
    }
  `]
  private choose(value: DeviceList['current']) {
    this.confirming = false
    emit(this, 'pick-device', value)
  }
  protected override render() {
    const midi = this.midi ? repeat(this.midi.length ? this.midi : [{port:1,name:'MIDI',icon:'MIDI' as const,connected:false,enabled:true}], r => r.port, r => html`
        <button class="item" aria-label=${r.connected || this.midi?.length ? 'MIDI '+r.port+' · '+r.name : 'MIDI'}
          aria-pressed=${this.current === 'midi:'+r.port} title=${r.name} @click=${()=>this.choose(`midi:${r.port}`)}>
          <i ?data-on=${r.connected && r.enabled}></i>${midiPicture(r.icon)}
          <b>${r.name}</b><small>${this.midi?.length ? 'MIDI '+r.port+(r.connected ? r.enabled ? ' · '+r.icon : ' · Off' : ' · Offline') : 'Connect input'}</small>
        </button>`) : nothing
    return html`<header>Devices</header><div class="items">
      <button class="item" aria-label="Gamepad" aria-pressed=${this.current === 'gamepad'} title="Shared gamepad defaults"
        @click=${() => this.choose('gamepad')}>${pad()}<b>Gamepad</b><small>Shared layout</small></button>
      ${this.padsFirst ? nothing : midi}
      ${repeat(this.rows, r => r.port, r => html`<button class="item" style="--tone:${r.model.accent}"
        aria-label=${`Controller ${r.port + 1} · ${r.model.title}`} aria-pressed=${this.current === r.port}
        title=${r.title} @click=${() => this.choose(r.port)}>
        <i ?data-on=${r.connected} ?data-active=${r.active}></i>${pad(r.model)}
        <b>${r.port + 1} · ${r.model.title}</b><small>${r.connected ? r.title : 'Offline'}</small></button>`)}
      ${this.padsFirst ? midi : nothing}
      <button class="item" aria-label="Keyboard" aria-pressed=${this.current === 'keyboard'}
        @click=${() => this.choose('keyboard')}>${keyboard}<b>Keyboard</b></button>
    </div>
    ${this.confirming && this.removable ? html`<div class="remove">Reset this slot to shared settings?
      <button @click=${() => { this.confirming = false }}>Keep</button>
      <button @click=${() => { this.confirming = false; emit(this, 'remove-device', this.current) }}>Remove</button></div>` :
      html`<div class="tools">
        <button aria-label="Add controller slot" title="Prepare a slot before connecting" @click=${() => emit(this,'add-device',null)}>+</button>
        <button aria-label="Remove slot settings" title="Return this slot to the shared layout" ?disabled=${!this.removable}
          @click=${() => { this.confirming = true }}>−</button></div>`}`
  }
}
customElements.define('controller-list', DeviceList)
