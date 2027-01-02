import { routeDisplay } from '@waterfallsim/studio/ui/route-digits'
import { html, LitElement } from 'lit'
import { sampleTogether, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import type { MeterReader } from '@waterfallsim/studio/scene/mixer'
import type { FourInput } from '@waterfallmusic/sdk/four-routing'
import { db } from '@waterfallmusic/sdk/four-model'
import { mixerSyncStyle } from '@waterfallmusic/sdk/four-output'
import { tapeDials, tapeKeys } from '@waterfallmusic/sdk/tape-panel'
import { meterPair, meterPosition } from '@waterfallmusic/sdk/tape-meters'

/** A patch display can watch the existing mixer even with no tape loaded.
 * Reading the meters must never open a recorder or wake an audio context. */
export class TapeInputs extends LitElement {
  static override properties = {
    inputs: { attribute: false },
    names: { attribute: false },
    reader: { attribute: false },
  }
  declare inputs: readonly (FourInput | undefined)[]
  declare names: readonly string[]
  declare reader?: MeterReader
  private lights: { bar: HTMLElement; number: HTMLElement; level: number }[] = []

  constructor() {
    super()
    new VisibleMeter(
      this,
      40,
      () => !!this.reader,
      () => this.sample(),
      undefined,
      sampleTogether,
    )
  }
  protected override createRenderRoot() {
    return this
  }
  protected override render() {
    return this.inputs.map(
      (
        bus,
        i,
      ) => html`<span class="socket" title=${bus ? this.names[i] + (bus === 'Master' ? ' · Input peak in dBFS' : ' · Strip peak in dBFS before mono conversion') : 'No input'}
      data-connected=${String(!!bus)}>
      <b>${i + 1}</b><span class="input-name">${this.names[i]}</span><small></small>
      <span class="peakLine" aria-hidden="true"><i></i></span>
    </span>`,
    )
  }
  protected override updated() {
    this.lights = Array.from(this.querySelectorAll('.socket'), socket => ({
      bar: socket.querySelector('i')!,
      number: socket.querySelector('small')!,
      level: -1,
    }))
    this.sample()
  }
  private sample() {
    let main: ReturnType<MeterReader> | undefined
    for (let i = 0; i < this.lights.length; i++) {
      const lamp = this.lights[i]!
      const bus = this.inputs[i]
      let peak = 0
      if (bus && this.reader) {
        if (bus === 'Master') {
          // The same post-limiter node as masterTap, upstream of Listen.
          main ??= this.reader(bus, 'Limiter')
          peak = main[i]!
        } else {
          const pair = this.reader(bus)
          peak = Math.max(pair[0], pair[1])
        }
      }
      const signal = peak > 0 && Number.isFinite(peak)
      const target = signal ? Math.round(meterPosition(peak) * 4) : 0
      const reading = !bus ? '' : !signal ? '−∞' : String(Math.round(db(peak)))
      if (lamp.number.textContent !== reading) lamp.number.textContent = reading
      const level = Math.max(target, lamp.level - 3)
      if (lamp.level === level) continue
      lamp.level = level
      lamp.bar.style.transform = 'scaleX(' + (1 - level / 32) + ')'
    }
  }
}
customElements.define('music-tape-inputs', TapeInputs)

/** Static shadow DOM. Tape labels and recording status are set as text by the controller. */
export const fourFace = `
<style>
  ${routeDisplay.map(sheet => sheet.cssText).join('\n')}
  :host {
    display: block;
    container: four / inline-size;
    min-width: 0;
    width: 100%;
    color: #ecf2ee;
    color-scheme: dark;
    font: 12px Arial, sans-serif;
    text-shadow: none;
    background: #111c26;
  }
  main { width: min(1240px,100%); min-width: 0; margin: 0 auto; padding: 4px 4px 8px }
  [hidden] { display: none !important }
  * { box-sizing: border-box }
  .row, .readbar, .keys { display: flex; align-items: center; justify-content: space-between; gap: 6px }
  small, label { font: bold 10px/1.3 Arial; letter-spacing: .9px; text-transform: uppercase }
  button, input { font: inherit; color: inherit; cursor: pointer }
  button { border: 1px solid #151c22; border-radius: 4px; padding: 7px; background: linear-gradient(#485662,#273440);
    box-shadow: 0 2px 2px #111b,inset 0 1px #fff3; font-weight: bold; font-size: 11px }
  button:active, button.on { background: #ffe4a5; color: #1b2732; box-shadow: inset 0 2px 3px #36251566 }
  button:hover:not(:disabled) { filter: brightness(1.18) }
  button:disabled { cursor: default; opacity: .48 }
  button:focus-visible, input:focus-visible, [tabindex]:focus-visible { outline: 2px solid #ffbd58;
    outline-offset: 2px }
  input[type=range] { accent-color: #e1b45e; min-width: 0; width: 100%; margin: 0 }

  /* Detail faders use the marked caps from the channel strips. */
  @media (forced-colors:none) {
    .detail input[type=range] {
      appearance:none; height:20px; border:0; border-radius:0; color:inherit;
      background:linear-gradient(#050b10 0 4px,#ffffff45 4px 5px) center / 100% 5px no-repeat,
        repeating-linear-gradient(90deg,#eee9d482 0 1px,transparent 1px 10%) center / calc(100% - 16px) 11px no-repeat;
      --cap:var(--ac,#eee9d4);
      --ribs:linear-gradient(90deg,#fff6,transparent 36%,#1c2024 37% 62%,transparent 63%,#0004),
        repeating-linear-gradient(90deg,transparent 0 2px,#0002 2px 3px),var(--cap)
    }
    .detail input[type=range]::-webkit-slider-thumb {
      appearance:none; width:16px; height:18px; border:1px solid #0b1016; border-radius:2px;
      background:var(--ribs); box-shadow:0 2px 2px #000a,inset 0 1px #fff8 }
    .detail input[type=range]::-moz-range-thumb {
      width:14px; height:16px; border:1px solid #0b1016; border-radius:2px;
      background:var(--ribs); box-shadow:0 2px 2px #000a,inset 0 1px #fff8 }
  }

  /* One static screen print under the recessed panels. Keep it outside the
     moving meter, reel and waveform layers. */
  .machine { position:relative; isolation:isolate; padding:14px 17px 16px; border-radius:15px;
    border:3px solid #667a78; border-bottom:7px solid #324649; background:#56857f;
    box-shadow:inset 0 0 0 2px #f5f0da,0 8px 18px #0009 }
  .landscape { position:absolute; z-index:-1; inset:2px; border-radius:11px; overflow:hidden;
    pointer-events:none; background:repeating-linear-gradient(173deg,#7baba0 0 7px,#659892 8px 26px,#56857f 27px 37px) }
  .landscape svg { display:block; width:100%; height:106px }
  .landscape::after { content:''; position:absolute; top:102px; bottom:0; left:51%; width:5%;
    background:repeating-linear-gradient(91deg,#95cabc 0 3px,#d7ead5 4px 5px,#aad2bf 6px 8px,#fff8d9 9px 10px);
    clip-path:polygon(10% 0,86% 0,67% 43%,86% 72%,100% 100%,0 100%,33% 45%) }
  .top { display:grid; grid-template-columns:minmax(0,1.15fr) minmax(0,1fr); gap:30px }
  .crown { display:grid; grid-template-columns:minmax(260px,1fr) minmax(696px,61%); align-items:start; gap:8px;
    padding-bottom:14px }
  .brand { color:#192e38; white-space:nowrap; padding:6px; min-width:0 }
  .word { font:900 clamp(19px,2.15cqi,27px)/1.1 Arial,sans-serif; letter-spacing:.65px }
  .word em { letter-spacing:-1px }
  .brand small { display:block; font:700 12px/1.9 monospace; letter-spacing:1.2px }
  .brand:after { content:''; display:block; width:209px; height:4px;
    background:linear-gradient(90deg,currentColor 68%,#238574 68% 76%,#f1b359 76% 84%,#ed5276 84% 92%,#4a78a1 92%) }
  .meter { box-shadow: inset 0 4px 10px #000,0 1px #7c8d99; border: 3px solid #13202c; border-radius: 6px;
    background: linear-gradient(174deg,#101b23,#0c1117); padding: 6px 10px }
  .readbar { color: #f6cb82; font: 12px monospace; letter-spacing: 1px }
  .readbar b { color: #ffc269 }
  #scrub.selecting .readhead:not(.mainhead) .jog { cursor:crosshair }
  #scrub.selecting .readhead:not(.mainhead) .jog:after { display:none }
  canvas { display: block; width: 100%; contain: inline-size }
  #vu { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; margin-block:6px }
  .dialMeter { min-width:0; overflow:hidden; border-radius:3px; border:2px solid #080f15;
    box-shadow:0 1px #596471; background:radial-gradient(ellipse at 50% 90%,#fff8db 20%,#f8e3b9 68%,#c4aa81) }
  .dialMeter svg { display:block; width:100%; max-height:100px; box-shadow:inset 0 3px 6px #4e341c55 }
  .peakLine { background:linear-gradient(90deg,#75d4af 0 50%,#ffc06c 50% 75%,#fa6a5b 75%); position:relative;
    height:7px; border-top:2px solid #0e1925 }
  .peakLine:after { content:""; position:absolute; inset:0; background:repeating-linear-gradient(90deg,#0c1722 0 2px,transparent 2px 3.125%) }
  .peakLine i { position:absolute; inset:0; background:#263741; transform-origin:right }
  .peakLine b { position:absolute; z-index:1; width:2px; height:100%; background:#fff4c9; transform:translateX(-100%) }
  .face .readbar { font:11px monospace; letter-spacing:.3px }
  #level { color:#ffdc9e }
  #waves { touch-action: none }

  /* Console. On a phone the seven tags pick a single full-width strip. */
  .strips { display: grid; grid-template-columns: repeat(7,minmax(0,1fr)); border: 1px solid #162332;
    border-radius: 4px; overflow: hidden; margin-top: 0; background: var(--panel); --panel:#303c47; box-shadow: 0 1px #abc9da55; flex: 1 }
  .strip { display: flex; align-items: center; flex-direction: column; border-right: 1px solid #14212f;
    box-shadow: inset 1px 0 #ffffff19; background: #16212e23; padding: 7px 4px 8px; justify-content: space-evenly;
    min-width: 0 }
  .strip.ret { background: #1323384a }
  .strip.sel { box-shadow: inset 0 3px var(--mark); background: #edfafa13 }
  .tag { width: 94%; background: var(--mark); color: #142332; font-weight: 900; border: 1px solid #192633;
    overflow: hidden; font-size: 10px; text-transform: uppercase; letter-spacing: .8px; padding: 7px 0 }
  .strip.sel .tag { outline: 1px solid #fff; outline-offset: 1px }
  .rot { display: flex; align-items: center; justify-content: center; gap: 4px; width: 100%; position: relative;
    min-height: 42px; cursor: ns-resize; user-select: none; touch-action: none }
  .rot span { font: bold 9px Arial; width: 26px; letter-spacing: 0; color: #dde6ed }
  ${tapeDials.cssText}
  .rot:focus, .rot:hover { background: #1c2c3b }
  .rot:hover span, .rot:focus span { color: #ffe2a8 }
  .group { display: grid; width: 100%; border-bottom: 1px solid #192632; border-top: 1px solid #ffffff22; padding: 0 }
  .lamp { height: 5px; background: #111b27; width: 80%; margin: 1px auto 6px; border-radius: 2px;
    box-shadow: inset 0 0 3px #000 }
  .lamp i { display: block; height: 100%; background: #ffb44d; transform:scaleX(0); transform-origin:left; box-shadow: 0 0 4px #f79439 }
  .mute { font-size: 9px; letter-spacing: 1px; margin: 3px 0; height: 24px; padding: 3px 9px; white-space: nowrap }
  .mute.on { background: #ff705f; color: #151b20 }
  .fader { display: flex; justify-content: center; align-items: center; width: 100%; gap: 5px;
    background: repeating-linear-gradient(#c2d4de82 0 1px,transparent 1px 12.5px) left center/8px 100% no-repeat;
    height: 139px; margin: 6px 0 }
  .fader input { --thumb: 31px; -webkit-appearance: none; appearance: none; writing-mode: vertical-lr; direction: rtl;
    border-radius: 5px; height: 100%; width: 24px;
    background: linear-gradient(90deg,transparent 8px,#0c141d 9px 14px,#8b9ba685 15px,transparent 16px);
    box-shadow: none; margin: 0 4px; min-width: 24px; touch-action: pan-x }
  .fader input::-webkit-slider-thumb { appearance: none; width: var(--thumb); height: var(--thumb); border: 1px solid #111923;
    border-radius: 3px; box-shadow: 0 4px 4px #000a;
    background: linear-gradient(#fff9,transparent 22%,transparent 42%,#28354a 43% 55%,transparent 56%,transparent 80%,#9c998c 95%),repeating-linear-gradient(#eeeada 0 2px,#c5c4b7 2px 3px) }
  .fader input::-moz-range-thumb { box-sizing: border-box; background: var(--mark); width: var(--thumb); height: var(--thumb) }
  .bar { height:100%; width:9px; overflow:hidden; border-radius:2px; box-shadow:0 0 0 2px #0c1722,0 1px 0 2px #8296a1;
    background:linear-gradient(#f06451 11%,#f1bb5d 11% 30%,#6bdfbe 30%); position:relative }
  .bar:after { content:""; position:absolute; inset:0; background:repeating-linear-gradient(#0e1a23 0 1px,transparent 1px 5%) }
  .bar i { display:block; height:100%; background:#23343d; transform-origin:top }
  .name { color: #dce2dd; margin: 0 auto; text-align: center; font: bold 11px Arial; letter-spacing: .5px }

  .detail { border:1px solid #142434; border-top:2px solid #eeb578; background:#243b4d;
    padding:0 10px; border-radius:0 0 4px 4px; margin-top:-7px }
  .detail summary { cursor:pointer; line-height:36px; color:#ffcd83 }
  .detail summary span { float:right; font-size:11px; color:#d7e3ea }
  .detail[open] { padding-bottom:10px }
  .detail label { display:grid; gap:4px; font-size:9px; color:#cfdee4; letter-spacing:.4px }
  .detail output { color:#ffce80 }
  .tune { display:grid; gap:12px; margin-top:10px; grid-template-columns:minmax(0,1fr) minmax(0,1.6fr); align-items:center }
  .tune:has(#graph[hidden]), .tune:not(:has(label)) { grid-template-columns:1fr }
  #params:not(:has(label)) { display:none }
  #graph { touch-action: none; background: #0a141a; cursor: move; border-radius: 4px; height: 132px }
  #params { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 8px 14px }
  .face { grid-area: 1 / 1; min-width: 0; display: flex; flex-direction: column; gap: 8px }
  .library { display:grid; grid-template-columns:minmax(0,1fr) minmax(90px,31%); gap:9px;
    align-items:center; margin-bottom:10px; min-width:0 }
  .bed { background:#0c1622; border-radius:6px; box-shadow:inset 0 2px 4px #02080e,0 1px #98a9b5;
    border:1px solid #12202c; position:relative }
  .bed svg { width: 100%; display: block; user-select: none; touch-action: pan-y }
  .grab { cursor: grab; touch-action: none }
  .grab:active { cursor: grabbing }
  .keys { padding:3px 3px 5px; gap:3px; border-radius:4px;
    background:#10171c; box-shadow:inset 0 2px 2px #000b,0 1px #ffffff45 }
  .keys music-key { cursor:pointer; flex:1; min-width:0; border-radius:2px; padding:11px 0 12px; white-space:nowrap;
    font:900 11px Arial; color:#1a232d; --cap:#eee9d7;
    background:linear-gradient(#fff7,transparent 12% 72%,#fff4 74%,#0002 76%,#0003),var(--cap) }
  .keys music-key[disabled] { cursor:default; opacity:.48 }
  .keys music-key:hover:not([disabled]) { filter:brightness(1.18) }
  .keys #play { --cap:#b9dcd0 }
  .keys #play[aria-pressed=true] { --cap:#86d4b2 }
  .keys #save { --cap:#f0c57c; color:#281e12; flex:1.35 }
  .keys music-key[aria-pressed=true] { background:linear-gradient(#0002,transparent 28% 80%,#0002),var(--cap) }
  .shelf { display:grid; gap:6px; min-width:0; align-self:stretch; grid-template-rows:auto repeat(4,minmax(0,1fr)) }
  .shelf:before { content:"Cassettes"; font:800 10px/1 Arial; letter-spacing:1.4px; text-transform:uppercase }
  .shelf button { min-width:0; grid-template-columns:minmax(0,1fr); color:#edeee3; text-align:left; padding:4px 6px 4px 12px; display:grid;
    align-content:center; gap:1px; min-height:33px; border-left:4px solid #132636; background:linear-gradient(#475c6b,#324656) }
  .shelf button.on { background:linear-gradient(#ffefcc,#ead4af); color:#18232d; border-left-color:#ff3984; --lamp:#ff5b91 }
  .shelf button span { font:bold 13px Arial; text-overflow:ellipsis; overflow:hidden; white-space:nowrap }
  .shelf small { font:11px monospace; text-transform:none; letter-spacing:0; opacity:.88 }
  #shelf button:after { left:3px; top:calc(50% - 6px); height:12px; width:3px }
  .transport { margin-top:10px }
  .status { display:grid; grid-template-columns:auto minmax(0,1fr); align-items:center; gap:7px }
  .status #link { min-width:76px; min-height:40px }
  .status #bank { padding:8px 4px 5px; min-height:35px }
  #msg { color: #d0e2e4; font: 11px/1.45 monospace; margin-top: 6px;
    min-height: 16px; overflow-wrap: anywhere }
  #lcdpos { font-size: 16px }
  #retro { margin-top:11px }
  .mute { --lamp:#ff9072 }
  #bank, #link { --lamp:#ffd565 }
  .side { grid-area: 1 / 2; display: flex; flex-direction: column; min-width: 0; justify-content: start }
  .side>div:first-child { flex: 1; min-width: 0 }
  .meter, .tune>*, .top>* { min-width: 0 }
  .strip .fader { position: relative }
  .fader:before { content: "0"; position: absolute; left: 5%; color: #e2e5da; font: 10px monospace; top: 40px }
  #readouts { margin-top: 3px; font: 11px monospace; display: flex; justify-content: space-between; color: #d8e5e6 }
  .bed:after { content: ''; pointer-events: none; position: absolute; inset: 0;
    box-shadow: inset 0 -2px 8px #0c1826cb; border-radius: 8px;
    background: linear-gradient(114deg,transparent 8%,#efffff0a 8.1%,transparent 8.35%,transparent 83%,#eef2dd14 83.4%,transparent 84%) }
  .strip .rot { min-height: 35px }
  .strip .group:first-of-type { margin-top: 5px }
  .strip .rot span { font-size: 10px }

  #stereo { display: flex; align-items: center; background: linear-gradient(#1d3145,#1a2938); gap: 12px;
    box-shadow: 0 1px #ffffff33,inset 0 1px 3px #121b28; border-radius: 5px; padding: 7px 10px }
  #stereo>b { color: #ffbe86; font: 900 11px/1.25 Arial; text-transform: uppercase; letter-spacing: 1.4px }
  #post { flex: 1; display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 8px }
  .unit { min-width: 0 }
  .unit>span { display: block; color: #c9d8e2; letter-spacing: 1.1px; text-transform: uppercase;
    font: 700 10px/1.6 Arial }
  .unit music-dropdown { margin-top: 2px }
  music-dropdown { --drop-line: #0d1823; --drop-lit: #84e0c5; --drop-field: #0f1b29; --drop-field-over: #223a51;
    --drop-menu:#202d3c; --drop-menu-ink:#f1efe3; min-width:0; display:block;
    --drop-ink:var(--ac,#ffda99); container:selector / inline-size }
  music-dropdown i { display:flex; flex:none; pointer-events:none }
  music-dropdown i svg { width:29px; height:18px }
  @container selector (max-width:136px) { music-dropdown i { display:none } }
  music-dropdown::part(field) { box-shadow:inset 0 1px 4px #0009,0 1px #f2f2ff29 }
  #settings { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:6px }

  /* Each row is one effect. Its trim changes the return shared by all four tracks. */
  #fx { container:sends / inline-size; min-width:0; background:#162737; border:1px solid #0e1d29;
    box-shadow:inset 0 2px 5px #0006,0 1px #abc9da58; border-radius:5px; padding:6px }
  .fxhead,.audition { display:flex; align-items:center; gap:5px }
  .fxhead { justify-content:space-between; padding:0 2px 7px }
  .fxhead strong { text-transform:uppercase; font:800 11px Arial; letter-spacing:1.2px }
  .audition span { color:#cedade; font-size:11px; margin-right:4px }
  .audition button { min-height:30px; padding:6px 11px 4px; font-size:11px }
  .sendbox { --ac:#8de3cb; display:grid; gap:6px; min-width:0;
    grid-template-columns:minmax(120px,1.75fr) repeat(4,minmax(0,1fr)) minmax(90px,1.25fr);
    align-items:stretch; padding:6px; background:linear-gradient(110deg,#27474a,#192f35);
    border-left:3px solid var(--ac); border-radius:3px }
  .fxb { --ac:#ffc079; background:linear-gradient(110deg,#4d3f34,#302e2b); margin-top:5px }
  .bushead { display:grid; align-content:space-evenly; gap:4px; min-width:0 }
  .bushead music-dropdown { --drop-lit:var(--ac) }
  .bushead strong { font:800 12px Arial; color:var(--ac) }
  .bushead strong:before { content:"A"; display:inline-block; background:var(--ac); color:#14202c;
    text-align:center; width:16px; border-radius:2px; font:bold 11px/16px Arial; margin-right:5px }
  .fxb .bushead strong:before { content:"B" }
  .bushead output { font:10px/1.2 ui-monospace,monospace; color:var(--ac) }
  .send,.trim { display:grid; min-width:0; gap:4px; grid-template-rows:29px auto }
  .send button { --lamp:var(--ac); padding:6px 1px 3px; font-size:11px; background:linear-gradient(#435366,#26303a) }
  .send button[aria-pressed=true] { background:var(--ac); color:#101d28 }
  .trim { border-left:1px solid #ffffff36; padding-left:6px }
  .trim b { align-self:center; text-align:center; text-transform:uppercase; color:var(--ac);
    font:800 10px/1.25 Arial; letter-spacing:.55px }
  .audition #soloa.on { background:#8de3cb }
  .audition #solob.on { background:#ffc079 }
  #fx[data-monitor="1"] .fxa, #fx[data-monitor="2"] .fxb { outline:1px solid var(--ac) }
  @container sends (max-width:535px) {
    .sendbox { grid-template-columns:repeat(4,minmax(0,1fr)); padding:5px; gap:5px }
    .bushead { grid-column:1/3; grid-row:1; padding-right:3px }
    .trim { grid-column:3/5; grid-row:1; gap:0; grid-template-rows:20px auto; align-content:center }
    .send { grid-template-rows:34px auto }
    .fxhead { flex-wrap:wrap }
    .audition { flex:1; justify-content:end }
    .audition button { min-height:34px; padding-inline:7px }
  }
  @container sends (max-width:400px) {
    .fxhead strong { letter-spacing:.6px }
    .audition { flex-basis:100% }
    .audition button { flex:1; padding-inline:1px; min-width:0 }
    .audition span { font-size:10px; margin:0 }
  }
  @media (pointer:coarse) { .send { grid-template-rows:38px auto } .audition button { min-height:38px } }

  /* The four hit areas share a canvas. Keep its edges aligned with the jog targets. */
  #scrub { --ht: 52px; --begin: 50px; --end: 126px; position: relative; margin-top: 4px }
  #waves, #heads { width: calc(100% - var(--end) - var(--begin)); height: calc(var(--ht)*4); left: var(--begin);
    position: absolute; top: 0; pointer-events: none }
  #heads { overflow: clip }
  #scrub:not(.selecting) #heads { display: none }
  #heads i { display: block; height: 25%; width: 1px; background:#142a24 }
  #syncAll, .readhead button { border: 1px solid #4e6f7d; border-radius: 3px; color: #e6f3f6; box-shadow: none;
    background: #20313e; font-size: 10px; letter-spacing: 0; padding: 4px 5px }
  .readhead { display: grid; grid-template-columns: var(--begin) minmax(0,1fr) 84px 42px; height: var(--ht);
    align-items: center; font: 11px monospace }
  /* Keep each arm key in the same grid as its hit area and read head. */
  .readhead .arm { width:44px; height:40px; padding:7px 0 2px; color:#f3ede3; border-color:#111920;
    background:linear-gradient(#556779,#273440); font:bold 13px/1.1 monospace; --lamp:#ff7159 }
  .readhead .arm:before { content:'ARM'; display:block; font:800 9px/1.25 Arial; letter-spacing:.9px }
  .readhead .arm[aria-pressed=true] { background:linear-gradient(#ffb29b,#ff746f); color:#401827;
    --lamp:#fffac8; opacity:1 }
  .readhead .arm:disabled:not([aria-pressed=true]) { opacity:.72; background:#20313e }
  .readhead .arm:focus-visible { outline-offset:0 }
  @media (pointer:coarse) { .readhead .arm { height:44px } }
  #waves { background:var(--lcd-glass); border-radius:3px; box-shadow:var(--lcd-edge) }
  #lcdpos, .readhead label.lcd { display:grid; position:relative; align-items:center; min-width:0;
    padding:0 4px; text-transform:none; letter-spacing:0; color:var(--lcd-ink); border-radius:4px }
  #lcdpos { min-width:79px; height:25px }
  .readhead label.lcd { height:36px; margin:0 3px; cursor:text }
  .reading { display:flex; align-items:center; justify-content:flex-end; gap:3px; min-width:0 }
  .reading svg { width:100%; height:14px; min-width:0; flex-shrink:1; display:block }
  .reading small { font:700 10px/1 Arial,sans-serif; text-transform:none; letter-spacing:0 }
  .readhead .reading svg { height:12px }
  .readhead .reading { gap:2px }
  .readhead input { position:absolute; inset:0; width:100%; min-width:0; height:100%; padding:0 2px;
    border:0; text-align:right; background:transparent; color:transparent; font:12px monospace; cursor:text }
  .readhead label:focus-within .reading { visibility:hidden }
  .readhead input:focus { color:var(--lcd-ink); background:var(--lcd-glass); z-index:2 }
  .readhead label.shifted { border-color:#ad743a }
  .readhead .jog.snap { box-shadow:inset 0 -2px #488260 }
  @media (forced-colors:active) {
    #waves, #heads { forced-color-adjust:none }
    .readhead .reading { visibility:hidden }
    .readhead input { color:CanvasText }
  }
  .readhead label.shifted+button { border-color: #ab7c42; color: #ffcf77 }
  .jog { display: flex; align-items: center; justify-content: center; position: relative; height: 100%;
    cursor: ew-resize; touch-action: none; user-select: none }
  .jog:hover, .jog:focus, .jog.grabbing { background: #a4d2ed20 }
  .jog.grabbing { outline: 1px solid #ffce85 }
  .jog:after { content: ''; position: absolute; width: 6px; left: calc(var(--mark) - 3px); top: 0;
    border-top: 4px solid #ffd073; border-inline: 3px solid transparent; box-sizing: border-box }
  .mainhead { margin-top: 2px; height:32px }
  .mainhead b { color: #ffbd66; width:44px; text-align:center }
  .mainhead .jog { height: 89%; color: #dde1de; border-block: 1px solid #47535b;
    background: repeating-linear-gradient(90deg,#0e1920 0 3px,#26343e 3px 5px); box-shadow: inset 0 3px 6px #000 }
  .mainhead .jog strong { font: bold 10px monospace; letter-spacing: 1.2px; text-shadow: 0 1px 2px #000 }
  .mainhead .jog.grabbing { color: #ffce7a }
  .mainhead .jog:after { border-block: 0; background: #f9ba68; width: 2px; height: 100%; opacity: .7 }
  #scrub .jog:focus-visible { outline-offset: -2px }


  /* Follow the desktop window as it resizes, even on wide displays. */
  @container four (max-width: 1090px) {
    #settings { grid-template-columns:repeat(3,minmax(0,1fr)) }
    .top { gap: 10px }
    .machine { padding-inline: 10px }
    .tag { font-size: 9px; letter-spacing: 0 }
    .strip .rot span { font-size: 9px }
    .strip .rot { gap: 1px }
    .crown { grid-template-columns:minmax(210px,1fr) minmax(650px,65%) }
    .word { font-size:19px }
    .brand small { font-size:11px }
  }

  @container four (max-width: 1020px) {
    .readbar { letter-spacing: 0 }
    .tag { font-size: 9px }
    .readbar, .readbar b, #readouts { font-size: 10px }
  }

  @container four (max-width: 980px) {
    .top { gap: 10px }
    .rot span { width: auto }
    .dial { width: 27px; height: 27px }
    .tag { font-size: 9px }
    .machine { padding: 10px }
  }

  @media (max-height: 920px) {
    @container four (min-width: 826px) {
      .machine { padding: 9px 12px }
      .face { gap: 6px }

      .meter { padding: 4px 8px }
      .keys music-key { padding: 10px 0 }
      #stereo { padding: 4px 8px }
      .strip { padding-block: 6px }
      .strip .rot { min-height: 32px }
      .strip .dial { width: 30px; height: 30px }
      .fader { height: 112px }
      .fader:before { top: 34px }
      .group { padding: 0 }
      #fx { padding: 5px }
      .strip .group:first-of-type { margin-top: 2px }
    }
  }

  @container four (min-width: 826px) and (max-width: 960px) {
    .strip .rot { flex-direction: column; min-height: 41px }
    .top { grid-template-columns: 1.25fr 1fr }
    #post { gap: 4px }
    .unit>span { font-size: 9px }
    .strip .mute { padding-inline: 4px }

  }

  @container four (max-width: 825px) {
    .top { display: grid; grid-template-columns: minmax(0,1fr); gap: 8px }
    .rot { flex-direction: column; gap: 1px; height: 49px }
    .dial { width: 32px; height: 32px }
    .rot span { font-size: 9px }
    .machine { padding: 10px 7px }
    .keys music-key { font-size: 10px }
    .tune { grid-template-columns: 1fr }
    .strip { padding: 6px 1px }
    .tag { letter-spacing: 0 }
    .mute { padding: 6px 2px }
    .fader { background: none; gap: 2px }
    .bar { width: 6px }
    .name { font-size: 9px }
    .face, .side, .side>div:first-child { display: contents }

    .library { grid-row:2; width:min(100%,480px); margin:auto }
    #channel { grid-row:10 }
    .face .readbar { letter-spacing:0 }
    .timebase { display:none }
    #readouts { flex-wrap:wrap; gap:2px 4px }
    .side .meter { grid-row: 3 }
    .transport { grid-row:4; margin:0 }
    #stereo { grid-row:7 }
    #fx { grid-row:8 }
    #retro { grid-row:5; margin-top:0 }
    .face .meter { grid-row:6 }
    .strips { grid-row: 9 }
    #msg { grid-row: 11 }

    #settings { grid-template-columns: repeat(3,minmax(0,1fr)) }
    .strip .rot { min-height: 45px; height: 49px }
    #stereo>b { display: none }

  }

  @container four (max-width: 430px) { .dialMeter .minor { display:none } }
  @container four (max-width: 590px) {
    .strips { grid-template-rows: 46px auto; gap: 2px; padding: 3px }
    .strip { display: contents }
    .strip>:not(.tag) { display: none }
    .tag { grid-row: 1; width: 100%; height: 44px; font-size: clamp(7px,2.2cqi,9px); letter-spacing: -.12px;
      padding-inline: 0 }
    .strip.sel .tag { outline: 2px solid #ffc865; outline-offset: -2px }
    .strip.sel .group { display: flex; grid-column: 1/-1 }
    .strip.sel .rot { display: flex; justify-content: center; min-width: 40px }
    .strip.sel>.rot { grid-column: 1/3 }
    .strip.sel .lamp { display: block; grid-column: 3/-1; align-self: center }
    .strip.sel .mute { grid-column: 3/5; display: block; height: 44px }
    .strip.sel .fader { display: flex; grid-column: 1/-1; margin: 0; background: none; height: 39px; grid-row: 5 }
    .strip.sel .fader input { writing-mode: horizontal-tb; direction: ltr; width: 94%; height: 32px; margin: 0; touch-action: pan-y;
      background: linear-gradient(transparent 36%,#111b23 37% 60%,#8599a3 61% 64%,transparent 65%) }
    .fader:before, .strip.sel .bar { display: none }
    .strip.sel .group .rot { width: 25%; flex: 1 }
    .strip.sel .name { display: block; align-self: center; font-size: 12px; grid-row: 4; grid-column: 5/-1 }
    .detail { padding-inline:6px }
    .detail summary span { font-size:10px }
    .library { gap:6px; grid-template-columns:minmax(0,1fr) minmax(85px,29%) }
    .shelf { gap:5px }
    .shelf button { min-height:38px; padding:3px 2px 3px 10px }
    .shelf button span { font-size:11px }
    .shelf small { font-size:10px }
    .face .readbar { font-size:10px }
    #settings { gap:8px }
    #readouts { font-size: 9px }
    .meter { padding: 5px 6px }
    .readbar { font-size: 9px }
    .machine { padding: 7px 6px }
    #stereo { padding: 5px 7px; gap: 4px }
    .unit>span { letter-spacing: .3px; font-size: 9px }
    .keys music-key { font-size: 10px }
    #params { grid-template-columns: repeat(2,minmax(0,1fr)) }
    #post { gap: 4px }

    .brand { padding-inline: 3px }
    .strip.sel .fader input::-webkit-slider-thumb {
      background: linear-gradient(90deg,#fff8,transparent 42%,#19212d 43% 55%,transparent 56%,#5555),repeating-linear-gradient(90deg,#eeeada 0 2px,#c5c4b7 2px 3px) }
    .mainhead .jog strong { white-space: nowrap; letter-spacing: 0; text-align: center }
    .side .meter { min-width: 0 }
  }

  @media (max-height: 860px) {
    @container four (min-width: 826px) {
      #scrub { --ht: 44px }
      .strip .fader { height: 100px }
      .strip .fader:before { top: 30px }
      .strip .rot { min-height: 30px }
      .side .meter { padding-block: 4px }
      .strip .mute { margin: 0 }
      .group .rot .dial { width: 28px; height: 28px }
    }
  }

  @container four (max-width: 600px) {
    #scrub { --ht: 44px; --end: 114px }
    .readhead { grid-template-columns: var(--begin) minmax(0,1fr) 70px 44px }
    .readhead button, .readhead input { height: 37px }
    #syncAll { padding: 7px }
    .mainhead .jog strong { font-size: 9px; letter-spacing: 0 }
    .readhead input { font-size: 11px; height:100% }
    .readhead input:focus { left:auto; width:86px; font-size:16px }
    .readhead label.lcd { padding:0 2px; height:39px }
    .reading small { font-size:9px }
    .readhead .reading { display:grid; gap:3px; grid-template-columns:minmax(0,1fr); justify-items:end }
    .readhead .reading small { line-height:8px }
  }
  @media (pointer: coarse) {
    #scrub { --ht: 44px }
    .keys music-key { min-height:42px }
    .readhead button, .readhead input { height: 37px }
  }

  /* Input routing belongs to Audio Mixer. This panel shows what reaches the armed tracks. */
  .capture {
    display:grid; grid-template-columns:minmax(112px,1fr) minmax(0,1.6fr) 96px minmax(195px,1.45fr);
    align-items:center; gap:6px; padding:6px; border-radius:5px;
    background:linear-gradient(#263d52,#1a2a38);
    box-shadow:inset 0 1px 3px #0f1a2780,0 1px #cfe2e850; border:1px solid #102230
  }
  .monitorRow { display:grid; grid-template-columns:minmax(0,1fr); align-items:center; gap:4px 6px;
    padding:4px 6px 6px; border-radius:4px; background:#152533; box-shadow:inset 0 1px 3px #0008,0 1px #fff2 }
  .monitorRow header { display:flex; grid-column:1/-1; align-items:center; justify-content:space-between; gap:3px;
    flex-wrap:wrap; font:bold 10px Arial; text-transform:uppercase; letter-spacing:.55px; color:#d8e0e4 }
  #outLevel { font:11px monospace; text-transform:none; letter-spacing:0; color:#99e4cc }
  #outLevel.silent { color:#ffae87 }
  .monitorRow .listen { grid-template-columns:repeat(3,minmax(0,1fr)) }
  .monitorRow button { min-height:31px }
  @media (pointer:coarse) { .monitorRow .listen button { min-height:44px } }

  .capture label { display: grid; gap: 3px; min-width: 0; color: #c9d8e2; letter-spacing: 1.1px }
  #tapeName { width:100%; min-width:0; height:32px; padding:4px 6px; cursor:text; border-radius:3px;
    border:1px solid #0b161f; box-shadow:0 1px #fff3;
    border-left: 6px solid #ff3186; background: #f7ebd1; color: #202332; font: bold italic 16px Georgia,serif;
    text-transform: none; letter-spacing: normal }
  .source-panel { display: grid; gap: 2px; align-content: center; min-width: 0; align-self: stretch; padding: 5px 9px;
    border: 1px solid #132331; border-radius: 4px; background: #0b141c; box-shadow: inset 0 2px 5px #0008, 0 1px #fff2 }
  #source, #captureState { overflow-wrap:anywhere }
  #source { min-width:0; color:#91e4cb; font:bold 12px/1.35 monospace }
  .patch { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px 10px }
  .socket { display:grid; grid-template-columns:14px minmax(0,1fr) auto; gap:1px 4px; align-items:center }
  .socket .input-name { font:600 11px/1.3 Arial,sans-serif; overflow:hidden; white-space:nowrap; text-overflow:ellipsis }
  .socket small { color:#ffda98; font:10px monospace; letter-spacing:0; text-align:right; min-width:3ch }
  .socket b { text-align:center; color:#12282a; background:#91e4cb; border-radius:2px }
  .socket .peakLine { grid-column:1/-1; height:5px; border-top:0 }
  .socket[data-connected=false] { color:#82959e }
  .socket[data-connected=false] b { background:#273640; color:inherit }
  .socket[data-connected=false] .peakLine { opacity:.3 }
  #state[data-record] { color:#ff806c }
  #scrub.recording #heads { display:none }
  #scrub.recording .arm[aria-pressed=true] { background:#ff7662; box-shadow:0 0 6px #ff554580 }
  #captureState { font:11px/1.35 Arial; color:#f3d59a; font-variant-numeric:tabular-nums }
  #captureState:empty { display: none }
  .capture-keys { display:grid; align-content:center; gap:5px }
  .capture-keys button { min-height:34px; padding:6px 3px; font-size:12px }
  #capture { min-height:44px; color:#3c0e19; background:linear-gradient(#ffac91,#f67670 78%,#bd5852);
    font-weight:900; --lamp:#fff0ba }
  #capture:before { content:''; display:inline-block; width:9px; height:9px; background:#761325;
    border-radius:50%; margin-right:6px; box-shadow:inset 0 1px 2px #430720 }
  #capture[aria-pressed=true] { color:#fff7df; background:#b61a35; opacity:1 }
  #capture[aria-pressed=true]:before { background:#fff7cd; box-shadow:0 0 7px #ffcf67 }
  @media (pointer:coarse) { #recordLive, #cancelCapture { min-height:44px } }
  @container four (max-width:924px) {
    .crown { display:block; padding-bottom:10px }
    .brand { min-height:84px }
    .landscape svg { height:95px; width:145% }
  }
  @container four (max-width:825px) {
    .landscape::after { display:none }
  }
  @container four (max-width:600px) {
    .landscape svg { width:185% }
    .brand { padding-top:9px }
    .brand:after { width:164px }
    .brand small { font-size:10px }
    .word { font-size:17px }
    .mainhead { height:44px }
  }
  @container four (max-width: 680px) {
    .capture { grid-template-columns:minmax(0,1fr) 96px; padding:5px }
    .monitorRow { grid-column:1/-1; display:flex; gap:6px }
    .monitorRow header { flex:1; min-width:0; display:grid }
    #outLevel { overflow-wrap:anywhere }
    #listenKeys { flex:2; min-width:150px }
    .monitorRow button { min-height:36px }
    .source-panel { grid-row:2; grid-column:1/-1; padding:4px 7px }
    .capture-keys { align-self:end }
    #source { font-size:11px }
  }
  #rate { min-width:98px }
  @container four (max-width: 355px) {
    main { padding-inline: 1px }

    .detail summary span { display:none }

    .meter { padding-inline: 4px }
    #lcdpos { min-width:65px }
    #lcdpos .reading svg { height:11px }
    #syncAll { padding-inline: 3px }
    .mainhead .jog strong { font-size: 8px }
    .unit>span { font-size: 8px }
  }
  #syncKey { display:contents }
  .imprint { text-align:center; letter-spacing:1px; font:700 10px/1.45 Arial,sans-serif; text-wrap:balance; color:#eaf0d7; background:#233f43; padding:6px 12px; margin:9px auto 0; width:fit-content;
    border-radius:3px; box-shadow:0 1px #cde2c0 }
  .shelf:before { color:#fffde4; text-shadow:0 1px 2px #183633 }
  #msg:not(:empty) { padding:3px 7px; border-radius:3px; background:#142a31 }
  @media (forced-colors:active) { .landscape { display:none } }
  ${tapeKeys.cssText}
  ${mixerSyncStyle.cssText}
</style>
<main aria-label="Waterfall Four">
  <div class="machine">
    <div class="landscape" aria-hidden="true">
      <svg viewBox="0 0 1200 106" preserveAspectRatio="none">
        <defs>
          <path id="fir" d="M0 0L5 18H3L9 30H6L13 43H-13L-6 30H-9L-3 18H-5Z"/>
          <g id="grove"><use href="#fir"/><use href="#fir" x="14" y="9"/><use href="#fir" x="27" y="-8"/>
            <use href="#fir" x="43" y="3"/><use href="#fir" x="53" y="12"/></g>
        </defs>
        <path fill="#f6ecd3" d="M0 0H1200V106H0Z"/>
        <circle cx="363" cy="65" r="43" fill="#f0b271"/>
        <path stroke="#f6ecd3" stroke-width="2" d="M320 49H407M320 56H407M320 63H407"/>
        <path fill="#c3d7c6" d="M0 90L215 79L257 55L283 61L320 37L369 66L426 31L459 52L489 25L556 55L640 13L1200 78V106H0Z"/>
        <path fill="#8eb9ad" d="M0 91L230 69L272 72L328 46L368 69L436 49L481 70L525 45L644 67L712 22L1200 84V106H0Z"/>
        <path fill="#608d87" d="M0 90L220 80L300 65L368 76L425 70L460 77L620 44L730 65L1200 68V106H0Z"/>
        <g fill="#396565"><use href="#grove" x="233" y="61"/><use href="#grove" x="285" y="71"/>
          <use href="#grove" x="414" y="54"/><use href="#grove" x="462" y="47"/></g>
        <path fill="#94bfaf" d="M175 101Q334 70 473 77L672 78L682 106H606L572 88L269 89Z"/>
        <path fill="#53857f" d="M0 86L294 90L356 84L437 93L609 86L622 106H0ZM670 93L988 73L1200 79V106H671Z"/>
        <g stroke="#efefd3" stroke-width="2" fill="none">
          <path d="M280 87L334 83H392M325 90L429 81H466M420 86L498 84Q632 75 628 106M480 81Q643 71 635 106M521 83Q654 74 646 106M536 88Q671 67 659 106M575 81Q681 71 667 106"/>
        </g>
        <path stroke="#395854" stroke-width="1.5" fill="none" d="M310 26q5 -2 8 2q3 -6 9 -4M385 20q5 0 6 3q3 -5 8 -4M403 30q3 0 5 2q3 -4 6 -3"/>
      </svg>
    </div>
    <div class="crown">
    <div class="brand">
      <div class="word">WATERFALL <em>FOUR</em></div>
      <small>4 TRACK / STEREO OUT</small>
    </div>
    <section class="capture" aria-label="Record to cassette">
      <label>
        Tape label
        <input id="tapeName" type="text" maxlength="18" autocomplete="off" spellcheck="false" value="Tape 1" />
      </label>
      <div class="source-panel">
        <span id="source"></span>
        <span id="captureState" role="status"></span>
      </div>
      <div class="capture-keys">
        <button type="button" id="capture" aria-pressed="false">Record</button>
        <button type="button" id="recordLive" title="Record the armed inputs now, without starting the song">Record live</button>
        <button type="button" id="cancelCapture" hidden>Cancel</button>
      </div>
      <div class="monitorRow">
        <header>Listen <output id="outLevel" aria-live="polite"></output></header>
        <div id="listenKeys"></div>
      </div>
    </section>
    </div>
    <div class="top">
      <div class="side">
        <div>
          <div class="library">
          <div class="bed">
            <svg
              viewBox="39 8 382 264"
              aria-label="Pink cassette with two exposed reels and a loose ribbon"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="shell" x2=".22" y2="1">
                  <stop stop-color="#ff81bf" />
                  <stop offset=".34" stop-color="#ff418e" />
                  <stop offset=".83" stop-color="#fd1479" />
                  <stop offset="1" stop-color="#bd1054" />
                </linearGradient>
                <linearGradient id="metal" x2=".25" y2="1">
                  <stop stop-color="#7a8390" />
                  <stop offset=".37" stop-color="#fff" />
                  <stop offset=".55" stop-color="#88959d" />
                  <stop offset="1" stop-color="#333e4c" />
                </linearGradient>
                <pattern id="lines" width="3" height="4" patternUnits="userSpaceOnUse">
                  <path d="M0 1H3" stroke="#871445" opacity=".38" />
                </pattern>
                <pattern id="paper" width="4" height="4" patternUnits="userSpaceOnUse">
                  <path d="M0 1H4" stroke="#59412a" opacity=".07" />
                </pattern>
                <radialGradient id="oxide">
                  <stop stop-color="#70392a" />
                  <stop offset=".76" stop-color="#281619" />
                  <stop offset=".89" stop-color="#533028" />
                  <stop offset="1" stop-color="#211415" />
                </radialGradient>
                <g id="screw">
                  <circle r="6" fill="#341431" />
                  <circle r="5" fill="url(#metal)" />
                  <path d="M-3 0H3 M0 -3V3" stroke="#252027" stroke-width="1.7" transform="rotate(31)" />
                </g>
                <g id="hub">
                  <circle r="31" fill="#1c1620" stroke="#f693b8" stroke-width="2" />
                  <circle r="25" stroke="#f7f1d2" stroke-width="9" />
                  <circle r="19" fill="#171b22" stroke="#efe3c4" stroke-width="8" stroke-dasharray="8 11.897" />
                  <circle r="12" fill="url(#metal)" stroke="#111827" stroke-width="3" />
                  <circle r="6" fill="#333846" />
                </g>
                <clipPath id="labelArea"><rect x="104" y="34" width="226" height="31" /></clipPath>
                <clipPath id="window"><rect x="100" y="81" width="260" height="86" rx="41" /></clipPath>
              </defs>
              <rect x="46" y="21" width="368" height="222" rx="14" fill="#0009" />
              <rect x="46" y="15" width="368" height="219" rx="12" fill="url(#shell)" stroke="#ac124f" stroke-width="3" />
              <rect
                x="49"
                y="17"
                width="362"
                height="211"
                rx="10"
                stroke="#ff9dca"
                stroke-width="1.8"
                fill="url(#lines)"
              />
              <rect x="65" y="31" width="330" height="156" rx="8" fill="#a01851" />
              <rect x="68" y="33" width="324" height="151" rx="6" fill="#f8e7c3" />
              <rect x="68" y="33" width="324" height="151" rx="6" fill="url(#paper)" />
              <path d="M68 63H392 M68 72H392" stroke="#433749" stroke-width="1" />
              <rect x="78" y="40" width="23" height="20" fill="#2c2935" />
              <text x="84" y="56" fill="#fff1cc" font-size="16" font-weight="bold">A</text>
              <text
                id="cassetteName"
                x="112"
                y="59"
                font-family="Georgia,serif"
                font-weight="bold"
                font-style="italic"
                font-size="22"
                transform="rotate(-2 115 64)"
                clip-path="url(#labelArea)"
                fill="#262238"
              >
                Tape 1
              </text>
              <text id="cassetteNumber" x="337" y="58" font-weight="900" fill="#212631" font-size="19">01</text>
              <path d="M68 84H392V98H68Z" fill="#fd2673" />
              <path d="M68 101H392V115H68Z" fill="#fd7d42" />
              <path d="M68 118H392V132H68Z" fill="#fec454" />
              <g clip-path="url(#window)">
                <rect x="100" y="81" width="260" height="86" fill="#15121a" />
                <circle id="packL" cx="145" cy="124" r="75" fill="url(#oxide)" />
                <circle id="packR" cx="315" cy="124" r="46" fill="url(#oxide)" />
                <path d="M190 109H270M190 139H270" stroke="#fc968b" opacity=".45" />
                <path
                  d="M198 117V127M213 117V127M228 117V132M243 117V127M258 117V127"
                  stroke="#e9ddd2"
                  stroke-width="2"
                />
              </g>
              <rect x="100" y="81" width="260" height="86" rx="41" stroke="#29252c" stroke-width="4" fill="none" />
              <g transform="translate(145 124)"><use href="#hub" id="wheelL" /></g>
              <g transform="translate(315 124)"><use href="#hub" id="wheelR" /></g>
              <g fill="transparent" class="grab">
                <circle
                  cx="145"
                  cy="124"
                  r="40"
                  data-reel="L"
                  tabindex="0"
                  aria-label="Left reel. Hold to brake or drag to wind."
                />
                <circle
                  cx="315"
                  cy="124"
                  r="40"
                  data-reel="R"
                  tabindex="0"
                  aria-label="Right reel. Hold to brake or drag to wind."
                />
              </g>
              <text
                x="230"
                y="179"
                font-family="monospace"
                text-anchor="middle"
                font-size="9"
                font-weight="bold"
                letter-spacing="2"
                fill="#371b2b"
              >
                FOUR TRACK • STEREO
              </text>
              <path d="M98 231L115 195H345L362 231Z" fill="url(#shell)" stroke="#bd1156" stroke-width="2" />
              <g fill="#24212a" stroke="#ff89bb" stroke-width="2">
                <circle cx="137" cy="217" r="9" />
                <circle cx="323" cy="217" r="9" />
                <rect x="163" y="206" width="26" height="17" rx="5" />
                <rect x="271" y="206" width="26" height="17" rx="5" />
              </g>
              <use href="#screw" x="59" y="28" />
              <use href="#screw" x="401" y="28" />
              <use href="#screw" x="59" y="220" />
              <use href="#screw" x="401" y="220" />
              <use href="#screw" x="230" y="208" />
              <rect x="204" y="228" width="52" height="26" rx="6" fill="url(#metal)" />
              <path d="M213 240H247" stroke="#573522" stroke-width="6" />
              <path id="tape" d="M76 231Q230 243 384 231" fill="none" stroke="#82452c" stroke-width="7" />
              <path
                id="pull"
                d="M76 231Q230 243 384 231"
                fill="none"
                stroke="transparent"
                stroke-width="42"
                tabindex="0"
                class="grab"
                aria-label="Drag ribbon down to bend pitch"
              />
              <g fill="url(#metal)" stroke="#17141c" stroke-width="3">
                <circle cx="76" cy="232" r="11" />
                <circle cx="384" cy="232" r="11" />
              </g>
              <path d="M224 268L230 261L236 268" fill="none" stroke="#ff4c96" stroke-width="2" />
            </svg>
          </div>
          <div class="shelf" id="shelf" role="group" aria-label="Cassettes"></div>
          </div>
          <div class="meter">
            <div class="readbar">
              <b id="state">STOP</b>
              <span id="waveMode">SCRUB / DELAY</span>
              <button type="button" id="syncAll">Sync all</button>
              <span id="lcdpos" class="lcd" role="timer"></span>
            </div>
            <div id="scrub">
              <canvas id="waves" aria-hidden="true"></canvas>
              <div id="heads" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
            </div>
            <music-tape-edits id="edits"></music-tape-edits>
          </div>
          <div class="transport">
            <div class="status">
              <div id="syncKey"></div>
              <div id="tapeKeys" class="keys" role="group" aria-label="Cassette controls"></div>
              <button type="button" id="bank" class="on">Cassette</button>
              <music-lcd-range id="rate" label="Tape speed" caption="Speed" unit="×" min=".25" max="2" step=".01" value="1"></music-lcd-range>
            </div>
          </div>
          <music-tape-effects id="retro" role="group" aria-label="Tape effects"></music-tape-effects>
          <div id="msg" aria-live="polite"></div>
        </div>
      </div>
      <div class="face">
        <div class="meter">
          <div class="readbar">
            <b>STEREO OUT</b>
            <span class="timebase">300 ms · dBFS</span>
            <span id="level">−∞ dBFS</span>
          </div>
          <div id="vu">${meterPair}</div>
          <div id="readouts">
            <span id="bp">Parallel 0 dB</span>
            <span id="sp">Limiter 0 dB</span>
            <span id="tp">True peak −∞</span>
          </div>
        </div>
        <div id="stereo">
          <b>
            Stereo
            <br />
            output
          </b>
          <div id="post"></div>
        </div>
        <section id="fx" aria-label="Effects sends"></section>
        <div class="strips" id="strips"></div>
        <details class="detail" id="channel">
          <summary><b id="channelName"></b><span>EQ · Compression · Tape</span></summary>
          <div id="settings" class="row"></div>
          <div class="tune">
            <canvas id="graph" aria-label="EQ curve. Drag points to set gain and frequency."></canvas>
            <div id="params"></div>
          </div>
        </details>
      </div>
    </div>
    <footer class="imprint">WATERFALL EXPERIMENTAL AUDIO DIST. BY WATERFALL CO.</footer>
  </div>
</main>
`
