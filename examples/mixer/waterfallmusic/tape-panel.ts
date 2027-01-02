import { LitElement, css, html, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import '@waterfallmusic/sdk/key'
import { guard } from 'lit/directives/guard.js'
import { rangeKey } from '@waterfallsim/studio/ui/knob-response'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { makeConfig, type FourConfig } from '@waterfallmusic/sdk/four-model'

interface TapeActions {
  play(): void
  stop(): void
  save(): void
}

// Give a focused cassette key its normal Space activation, even after a
// pointer press. Holding Enter must not turn a single Stop into a rewind.
function localKey(event: KeyboardEvent) {
  if (event.key === 'Enter' && event.repeat) event.preventDefault()
  if (event.key === ' ' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey)
    event.stopPropagation()
}

/** Stable transport keys for a tape panel. The host owns the clock and audio. */
export function tapeTransport(
  actions: TapeActions,
  { playing, rewind, disabled }: { playing: boolean; rewind: boolean; disabled: boolean },
) {
  return guard(
    [actions, playing, rewind, disabled],
    () => html`
    <music-key id="stop" .label=${rewind ? 'Stop cassette · Return to start' : 'Stop cassette'}
      .hint=${rewind ? 'Return tape to start' : 'Stop here. Press Stop again to return to the start.'}
      @keydown=${localKey} @click=${actions.stop}>${rewind ? 'STOP → 0' : '■ STOP'}</music-key>
    <music-key id="play" label="Play cassette" hint="Play cassette" aria-pressed=${playing}
      ?disabled=${disabled} @keydown=${localKey} @click=${actions.play}>▶ PLAY</music-key>
    <music-key id="save" label="Export WAV" hint="Export this tape as a stereo WAV"
      ?disabled=${disabled} @keydown=${localKey} @click=${actions.save}>Export WAV</music-key>
  `,
  )
}

/** Both native buttons and Lit keys sit on the same two-pixel key bed. */
export const tapeKeys = css`
  :is(button,music-key) {
    position:relative; border-radius:3px; border:1px solid #0d1720;
    box-shadow:0 2px #09111a,0 3px 3px #07121c80,inset 0 1px #fff4,inset 0 -2px #0a141d47;
    transition:transform 65ms,box-shadow 65ms
  }
  :is(button,music-key):is(:active,[aria-pressed=true]):not(:disabled,[disabled]) {
    transform:translateY(2px); box-shadow:inset 0 2px 3px #08131f66,0 1px #ffffff38
  }
  :is(button,music-key):is([aria-pressed],:active):not([disabled])::after {
    content:""; position:absolute; width:9px; height:3px; border-radius:1px; top:2px; left:calc(50% - 4.5px);
    background:#12212d; box-shadow:inset 0 1px #090d16,0 1px #fff3; pointer-events:none
  }
  :is(button,music-key):is([aria-pressed=true],:active):not([disabled])::after {
    background:var(--lamp,#81ffcc); box-shadow:0 0 0 1px #0f252bc9,0 0 5px var(--lamp,#78ffd1)
  }
  @media(prefers-reduced-motion:reduce) { :is(button,music-key) { transition:none } }
  @media(forced-colors:active) {
    :is(button,music-key)[aria-pressed=true] { border:2px solid Highlight }
  }
`

const effects = [
  ['motor', 'Wobble', 'Slows and bends tape speed.', 'M2 13Q6 1 10 13T21 13T38 13'],
  ['selector', 'Cycle tracks', 'Brings up one track at a time.', ''],
  ['rep', 'Stutter', 'Loops a short slice until Stop.', 'M3 18V5L12 15V18M15 18V5L24 15V18M27 18V5L36 15V18'],
  ['sub', 'Low cut', 'Cuts rumble below 50 Hz before drive.', 'M3 20C12 20 9 6 19 6H37'],
  ['od', 'Overdrive', 'Adds grit to the whole mix.', 'M2 12L6 5H15L24 19H33L38 12'],
  ['ladder', 'Low pass', 'Softens highs. Zero mutes the mix.', 'M3 9H14Q17 9 19 5C25 -1 23 20 37 20'],
] as const
type Effect = (typeof effects)[number][0]
const defaults = makeConfig()
const controls = {
  motor: [['sag', 'Depth', 0, 1, 0.01]],
  selector: [['rate', 'Rate', 0.5, 20, 0.5]],
  rep: [['repeat', 'Slice', 20, 320, 1]],
  sub: [],
  od: [['grind', 'Drive', 0, 30, 0.5]],
  ladder: [
    ['freq', 'Cutoff', 0, 1, 0.001],
    ['res', 'Resonance', 0, 1, 0.01],
  ],
} as const
type Param = (typeof controls)[Effect][number]

function display(key: Param[0], value: number) {
  if (key === 'freq') {
    const hz = Math.round(32 * (18000 / 32) ** value)
    return value === 0 ? 'Mute' : hz < 1000 ? hz + ' Hz' : (hz / 1000).toFixed(2) + ' kHz'
  }
  if (key === 'grind') return '+' + value + ' dB'
  if (key === 'repeat') return value + ' ms'
  if (key === 'rate') return value + ' Hz'
  return Math.round(value * 100) + '%'
}

/** A fixed 280° scale and fluted skirt. Only the cap turns. */
export const tapeDials = css`
  .dial {
    position:relative; display:inline-block; flex:none; border-radius:50%;
    width:32px; height:32px;
    background:linear-gradient(#fff2cf,#fff2cf) top center / 2px 15% no-repeat,
      conic-gradient(from 140deg,var(--panel) 80deg,transparent 80deg),
      repeating-conic-gradient(from -1deg,#fff8dc 0 2deg,transparent 2deg 28deg)
  }
  .dial:before,.dial:after { content:""; position:absolute; border-radius:50% }
  .dial:before {
    inset:11%; background:linear-gradient(145deg,#ffffff33,#04070b99 77%),
      repeating-conic-gradient(#2d3438 0 5deg,#111518 5deg 10deg);
    box-shadow:0 0 0 1px #101318,inset 0 1px #ffffff38,1px 3px 3px #000c
  }
  .dial:after {
    inset:20%; transform:rotate(var(--turn));
    background:linear-gradient(#151818,#151818) top center / 13% 56% no-repeat,
      radial-gradient(circle,transparent 50%,#281c1233 69%,#0005 71%), var(--ink);
    box-shadow:0 0 0 1px #070b10, inset 0 0 2px #fff8
  }
`

/** One drag per pot, retained across Lit updates so two fingers can turn two controls. */
function dial([key, title, min, max, step]: Param) {
  const drag = new RotaryDrag()
  return (cfg: FourConfig, change: (key: Param[0], n: number) => void) =>
    guard([cfg[key]], () => {
      const value = cfg[key]
      const text = display(key, value)
      const degrees = (280 * (value - min)) / (max - min) - 140
      return html`<div class="pot">
      <div class="turn">
        <i class="dial" style="--turn:${degrees}deg"></i>
        <input type="range" @keydown=${rangeKey} data-dial=${key} min=${min} max=${max} step=${step}
          .value=${live(String(value))} aria-label=${title} aria-valuetext=${text}
          title="${title} · Drag to turn · Shift for fine control · Double-click to reset"
          @pointerdown=${(e: PointerEvent) => drag.start(e, value)}
          @pointermove=${(e: PointerEvent) => drag.move(e)}
          @pointerup=${(e: PointerEvent) => {
            drag.move(e)
            drag.end(e)
          }}
          @lostpointercapture=${(e: PointerEvent) => drag.end(e)}
          @pointercancel=${(e: PointerEvent) => drag.end(e)}
          @wheel=${(e: WheelEvent) => drag.wheel(e)}
          @dblclick=${() => change(key, defaults[key])}
          @input=${(e: Event) => change(key, (e.currentTarget as HTMLInputElement).valueAsNumber)}>
      </div>
      <span>${title}<b>${text}</b></span>
    </div>`
    })
}

/** Each latching key lives directly under the controls it switches in. */
export class TapeEffects extends LitElement {
  static override properties = { cfg: { attribute: false } }
  declare cfg: FourConfig
  private readonly bank = effects.map(([id, label, hint, path]) => ({
    id,
    label,
    hint,
    symbol:
      id === 'selector'
        ? html`<span class="steps" aria-hidden="true"><i>1</i><i>2</i><i>3</i><i>4</i></span>`
        : html`<svg viewBox="0 0 40 24" aria-hidden="true">
          <path d=${path} fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>`,
    dials: controls[id].map(dial),
  }))
  constructor() {
    super()
    this.cfg = makeConfig()
  }
  static override styles = [
    tapeKeys,
    tapeDials,
    css`
    :host { display:block; min-width:0; color:#f6f0dd; container:tape-effects / inline-size;
      font:700 11px/1.2 Arial; text-transform:uppercase; letter-spacing:.6px; --panel:#303c47 }
    header { display:flex; align-items:center; gap:9px; margin-bottom:5px }
    strong { font:900 13px Arial; letter-spacing:1.2px }
    .target { font-size:10px; color:#d9e1df }
    header:after { content:""; flex:1; height:1px; background:#dbcdaa94; order:1 }
    output { color:#ffd691; order:2; white-space:nowrap }
    header music-key { order:3; padding:8px 10px 4px; --ink:#f7b760; --lamp:#ffe281; min-height:28px }
    .bank { display:grid; grid-template-columns:repeat(12,minmax(0,1fr)); border-block:1px solid #a8a898;
      background:linear-gradient(105deg,#ffffff05,#0001),var(--panel) }
    .unit { grid-column:span 4; min-width:0; display:flex; gap:4px; flex-direction:column;
      padding:5px 5px 10px; --ink:#8dd9b2 }
    .unit+.unit { border-left:1px solid #b4b7ae70 }
    .unit:nth-child(4) { border-left:0 }
    .unit:nth-child(n+4) { border-top:1px solid #b4b7ae70; grid-column:span 3; --ink:#f6ad50 }
    .unit:last-child { grid-column:span 6 }
    .pots,.pot { display:flex; align-items:center; justify-content:center; flex:1; gap:4px; min-width:0 }
    .pot { font-size:10px; letter-spacing:.25px; flex-direction:column; text-align:center; gap:1px }
    .pot span { min-width:0 }
    .pot b { display:block; margin-top:1px; font:700 11px/1.15 monospace; color:var(--ink);
      text-transform:none; letter-spacing:0; white-space:nowrap }
    .turn { position:relative; width:48px; height:48px; flex:none; display:grid; place-items:center }
    .turn .dial { width:44px; height:44px }
    .turn input { position:absolute; inset:0; width:100%; height:100%; margin:0;
      opacity:0; cursor:ns-resize; touch-action:none }
    .turn:has(:focus-visible) { outline:2px solid #ffcd84; border-radius:50% }
    .turn:hover+span,.turn:focus-within+span { color:#ffdba4 }
    music-key { align-self:center; min-height:33px; padding:9px 2px 5px; cursor:pointer;
      font:800 11px Arial; letter-spacing:0; text-transform:uppercase; white-space:nowrap;
      color:#1b2328; --lamp:#65ffa9;
      background:linear-gradient(#f2eddf,#ddd7c6 80%,#b4b1a5 83%,#999687) }
    :is(.unit,header) music-key[aria-pressed]:after { width:14px; left:calc(50% - 7px); height:4px; top:2px }
    .unit music-key { width:min(100%,139px); box-sizing:border-box }
    .unit:last-child music-key { width:min(100%,211px) }
    music-key:hover { filter:brightness(1.1) }
    music-key[aria-pressed=true] {
      background:linear-gradient(#0003,#fff1 40%,transparent),var(--ink); color:#0e161d }
    .unit:nth-child(n+4) music-key { --lamp:#fff382 }
    .bank.off music-key[aria-pressed=true] { background:#a09e95; --lamp:#422e20 }
    .bank.off music-key[aria-pressed=true]:after { box-shadow:0 0 0 1px #29251c }
    svg { display:inline-block; width:23px; height:15px; margin-right:5px; vertical-align:middle }
    .fixed svg { width:40px; height:48px; color:var(--ink); margin:0 }
    .steps { display:inline-flex; gap:2px; vertical-align:middle; margin-right:4px }
    .steps i { font:9px monospace; color:#ece7d4; background:#293032; padding:1px }
    :host([data-step="0"]) .bank:not(.off) [aria-pressed=true] i:first-child,
    :host([data-step="1"]) .bank:not(.off) [aria-pressed=true] i:nth-child(2),
    :host([data-step="2"]) .bank:not(.off) [aria-pressed=true] i:nth-child(3),
    :host([data-step="3"]) .bank:not(.off) [aria-pressed=true] i:nth-child(4) {
      background:#75ffad; color:#0a1b10; box-shadow:0 0 3px #3ec491
    }
    @container tape-effects (max-width:452px) {
      .unit { padding-inline:3px }
      .unit music-key { font-size:10px; padding-inline:0; min-height:38px }
      .target, music-key svg { display:none }
      .steps { position:absolute; top:5px; left:50%; transform:translateX(-50%); margin:0 }
      .unit:nth-child(2) music-key { padding-top:16px }
      .unit:nth-child(2) music-key:after { left:7px; top:8px; width:6px; height:5px }
      .pot b { font-size:10px }
    }
    @container tape-effects (max-width:310px) {
      .pot,.unit music-key { font-size:9px; letter-spacing:0 }
      header { gap:5px }
      strong { font-size:11px }
    }
    @media(pointer:coarse) { .unit music-key,header music-key { min-height:42px } }
    @media(forced-colors:active) { .turn input { opacity:1 } }
    `,
  ]
  private change() {
    this.requestUpdate()
    this.dispatchEvent(new CustomEvent('tape-effects-change', { bubbles: true, composed: true }))
  }
  private toggle(key: Effect) {
    this.cfg[key] = !this.cfg[key]
    if (this.cfg[key]) this.cfg.mods = true
    this.change()
  }
  private readonly turn = (key: Param[0], value: number) => {
    this.cfg[key] = value
    // A live cutoff sweep still engages the filter. Turning a knob leaves bypass in place.
    if (key === 'freq' && this.cfg.mods) this.cfg.ladder = true
    this.change()
  }
  protected override render() {
    const c = this.cfg
    const count = effects.filter(([id]) => c[id]).length
    return html`<header><strong>Tape effects</strong><span class="target">Playback + WAV</span>
      <output>${!c.mods ? 'Bypassed' : c.ladder && !c.freq ? 'Muted' : count ? count + ' on' : 'All off'}</output>
      <music-key id="bypass" label="Bypass tape effects" .pressed=${!c.mods}
        .hint=${'Keep the settings and skip all six effects'} @click=${() => {
          c.mods = !c.mods
          this.change()
        }}>Bypass</music-key></header>
      <div class=${c.mods ? 'bank' : 'bank off'} role="group" aria-label="Effects on playback and stereo mix">
        ${this.bank.map(({ id, label, hint, symbol, dials }) =>
          guard(
            [c[id], ...controls[id].map(([key]) => c[key])],
            () => html`<div class="unit" role="group" aria-label=${label} title=${hint}>
            <div class="pots">${
              id === 'sub'
                ? html`<div class="pot fixed">${symbol}<span>Fixed<b>50 Hz</b></span></div>`
                : dials.map(pot => pot(c, this.turn))
            }</div>
            <music-key data-switch=${id} .pressed=${c[id]} .label=${label} .hint=${hint} @click=${() => this.toggle(id)}>
              ${id === 'sub' ? nothing : symbol}${label}
            </music-key></div>`,
          ),
        )}
      </div>`
  }
}
customElements.define('music-tape-effects', TapeEffects)
