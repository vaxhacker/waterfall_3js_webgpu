import { css, html, LitElement, nothing, type PropertyValues } from 'lit'
import { indexedSelect, rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import type { PianoController } from '@waterfallmusic/sdk/piano-controller'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'

const shortcuts = 'AWSEDFTGYHUJK'
const pitchNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const nameOf = (n: number) => `${pitchNames[n % 12]}${Math.floor(n / 12) - 1}`
const channels = channelNumbers.map(n => `CH ${String(n).padStart(2, '0')}`)
const codeOf = (e: KeyboardEvent) => e.code || (e.key === ' ' ? 'Space' : e.key.toUpperCase())
// Offset the accidentals slightly on either side of D, G and A as on a physical keybed.
const offsets = [0, 0.89, 1, 2.11, 2, 3, 3.86, 4, 5, 5, 6.14, 6]
const keybed = Array.from({ length: 25 }, (_, i) => {
  const x = (offsets[i % 12] ?? 0) + Math.floor(i / 12) * 7
  const black = pitchNames[i % 12]?.endsWith('♯')
  const letter = shortcuts.charAt(i > 12 ? i - 12 : i)
  return { i, x, black, letter, shift: i > 12 }
})

/** A live MIDI source. Each physical key or fingertip owns its original note until release. */
export class MusicPiano extends LitElement {
  static override properties = { controller: { attribute: false } }
  declare controller: PianoController | undefined
  private listening: PianoController | undefined
  private channel = 0
  private root = 48
  private velocity = 100
  private bend = 0
  private mod = 0
  private latch = false
  private space = false
  private bendPointer: number | undefined
  private readonly owners = new Map<string, number>()
  private readonly fingers = new Set<number>()

  override connectedCallback() {
    super.connectedCallback()
    this.bind(this.controller)
    window.addEventListener('keyup', this.keyUp)
    window.addEventListener('blur', this.leave)
    window.addEventListener('pointerup', this.spring, true)
    window.addEventListener('pointercancel', this.spring, true)
    document.addEventListener('visibilitychange', this.visibility)
  }
  override disconnectedCallback() {
    this.bind(undefined)
    window.removeEventListener('keyup', this.keyUp)
    window.removeEventListener('blur', this.leave)
    window.removeEventListener('pointerup', this.spring, true)
    window.removeEventListener('pointercancel', this.spring, true)
    document.removeEventListener('visibilitychange', this.visibility)
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('controller') && this.isConnected) this.bind(this.controller)
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<HTMLElement>('.instrument')?.focus(options)
  }
  private bind(next?: PianoController) {
    if (next === this.listening) return
    this.listening?.removeEventListener('change', this.refresh)
    this.listening?.removeEventListener('reset', this.reset)
    this.release(this.listening)
    this.listening = next
    this.channel = next?.channel ?? 0
    next?.addEventListener('change', this.refresh)
    next?.addEventListener('reset', this.reset)
    this.requestUpdate()
  }
  private readonly refresh = () => {
    const next = this.listening?.channel ?? 0
    if (next !== this.channel) {
      // An external channel change has already retired the old route.
      this.channel = next
      this.release(undefined)
    }
    this.requestUpdate()
  }
  private readonly reset = () => this.release(undefined)
  private readonly leave = () => this.release(this.listening)
  private readonly visibility = () => {
    if (document.hidden) this.leave()
  }
  private focusOut(e: FocusEvent) {
    if (!(e.relatedTarget instanceof Node && this.renderRoot.contains(e.relatedTarget))) this.leave()
  }
  private release(out: PianoController | undefined) {
    const notes = new Set(this.owners.values())
    const pedal = this.latch || this.space
    const bend = this.bend,
      mod = this.mod
    this.fingers.clear()
    this.owners.clear()
    this.latch = this.space = false
    this.bendPointer = undefined
    this.bend = this.mod = 0
    for (const n of notes) out?.note(n, 0)
    if (pedal) out?.cc(64, 0)
    if (bend) out?.bend(0)
    if (mod) out?.cc(1, 0)
    if (notes.size || pedal || bend || mod) this.requestUpdate()
  }
  private panic() {
    this.leave()
    this.listening?.stop()
  }
  private choose(channel: number) {
    if (channel === this.channel) return
    this.leave()
    this.listening?.choose(channel)
    this.refresh()
    this.focus({ preventScroll: true })
  }
  private octave(delta: number) {
    this.root = Math.max(0, Math.min(96, this.root + delta * 12))
    this.requestUpdate()
  }
  private pedal(latch: boolean, space: boolean) {
    const was = this.latch || this.space
    this.latch = latch
    this.space = space
    if ((latch || space) !== was) this.listening?.cc(64, was ? 0 : 127)
    this.requestUpdate()
  }
  private pitch(value: number) {
    if (this.bend === value) return
    this.bend = value
    this.listening?.bend(value)
    this.requestUpdate()
  }
  private readonly spring = (e: PointerEvent) => {
    if (this.bendPointer !== e.pointerId) return
    this.bendPointer = undefined
    this.pitch(0)
  }
  private play(owner: string, note?: number) {
    const last = this.owners.get(owner)
    if (last === note) return
    this.owners.delete(owner)
    const others = new Set(this.owners.values())
    if (last !== undefined && !others.has(last)) this.listening?.note(last, 0)
    if (note !== undefined) {
      this.owners.set(owner, note)
      if (!others.has(note)) this.listening?.note(note, this.velocity)
    }
    this.requestUpdate()
  }
  private pointer(e: PointerEvent) {
    if (e.type === 'lostpointercapture' && e.target !== e.currentTarget) return
    const id = e.pointerId
    const owner = `pointer-${id}`
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return
      e.preventDefault()
      this.focus({ preventScroll: true })
      const bed = e.currentTarget as HTMLElement
      bed.setPointerCapture(id)
      this.fingers.add(id)
    }
    if (!this.fingers.has(id)) return
    if (e.type === 'pointerdown' || e.type === 'pointermove') {
      // Capture survives a slide off the keys. Hit-test in our own shadow tree.
      const hit =
        e.type === 'pointerdown'
          ? (e.target as Element)
          : this.shadowRoot?.elementFromPoint(e.clientX, e.clientY)
      const key = hit?.closest<HTMLElement>('button[data-note]')
      this.play(owner, key ? Number(key.dataset.note) : undefined)
    } else {
      this.fingers.delete(id)
      this.play(owner)
    }
  }
  private keyDown(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
    const target = e.target as HTMLElement
    const letter = e.key.toUpperCase()
    const i = shortcuts.indexOf(letter)
    const code = codeOf(e)
    if (e.key === 'Escape') {
      if (!e.repeat) this.panic()
    } else if (target instanceof HTMLSelectElement) return
    else if (target.dataset.note && (e.key === 'Enter' || code === 'Space')) {
      if (!e.repeat) this.play(code, Number(target.dataset.note))
    } else if (target.dataset.note && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const n = Number(target.dataset.note) + (e.key === 'ArrowRight' ? 1 : -1)
      this.renderRoot.querySelector<HTMLElement>(`[data-note="${n}"]`)?.focus({ preventScroll: true })
    } else if (code === 'Space' && !(target instanceof HTMLButtonElement)) {
      if (!e.repeat) this.pedal(this.latch, true)
    } else if (letter === 'Z' || letter === 'X') {
      if (!e.repeat) this.octave(letter === 'Z' ? -1 : 1)
    } else if (letter.length === 1 && i >= 0) {
      if (!e.repeat) this.play(code, this.root + i + (e.shiftKey ? 12 : 0))
    } else return
    e.preventDefault()
    e.stopPropagation()
  }
  private readonly keyUp = (e: KeyboardEvent) => {
    const code = codeOf(e)
    if (code === 'Space' && this.space) this.pedal(this.latch, false)
    this.play(code)
  }

  private wheel(pitch: boolean) {
    const name = pitch ? 'Pitch bend' : 'Modulation'
    const value = pitch ? this.bend : this.mod
    const n = Math.round((value * 100) / 8192)
    return html`<label class="wheel" data-wheel=${pitch ? 'bend' : 'mod'}
      @pointerdown=${(e: PointerEvent) => {
        if (pitch && e.button === 0) this.bendPointer = e.pointerId
      }}
      @lostpointercapture=${this.spring}
      @focusout=${() => {
        if (pitch && this.bendPointer === undefined) this.pitch(0)
      }}
      @keydown=${(e: KeyboardEvent) => {
        if (!pitch || !['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].includes(e.key)) return
        e.preventDefault()
        e.stopPropagation()
        const delta = e.shiftKey ? 64 : 512
        this.pitch(
          Math.max(
            -8192,
            Math.min(8191, this.bend + (['ArrowUp', 'ArrowRight'].includes(e.key) ? delta : -delta)),
          ),
        )
      }}
      @keyup=${(e: KeyboardEvent) => {
        if (pitch && /^(Arrow|Page|Home|End)/.test(e.key)) this.pitch(0)
      }}>
      <span>${pitch ? 'Bend' : 'Mod'}</span>
      ${rangeInput({
        label: name,
        value,
        min: pitch ? -8192 : 0,
        max: pitch ? 8191 : 127,
        step: 1,
        unit: '',
        tip: pitch ? 'Release to return to center' : 'Modulation wheel · CC 1',
        change: v => {
          if (pitch) this.pitch(v)
          else {
            this.mod = v
            this.listening?.cc(1, v)
            this.requestUpdate()
          }
        },
      })}
      <b>${pitch ? `${(n > 0 ? '+' : '') + n}%` : this.mod}</b>
    </label>`
  }
  protected override render() {
    const out = this.controller
    if (!out) return nothing
    const pressed = new Set(this.owners.values())
    const chord = [...pressed]
      .sort((a, b) => a - b)
      .map(nameOf)
      .join(' ')
    return html`<section class="instrument" tabindex="0" aria-label="MIDI piano"
      @focusout=${this.focusOut} @keydown=${this.keyDown}>
      <header>
        <div class="mark" aria-hidden="true"><em>PIANO</em><small>MIDI</small></div>
        <div class="screen">
          ${indexedSelect({ label: 'MIDI channel' }, channels, out.channel, n => this.choose(n), 1)}
          <div class="destination" title=${out.destination}>${out.destination}</div>
          <div class="notes" title=${chord} ?data-playing=${pressed.size > 0}>
            <i></i>${chord || nameOf(this.root)}</div>
        </div>
        <label class="velocity">
          Velocity <b>${this.velocity}</b>
          ${rangeInput({
            label: 'Velocity',
            min: 1,
            max: 127,
            value: this.velocity,
            step: 1,
            unit: '',
            tip: 'Note-on velocity',
            change: v => {
              this.velocity = v
              this.requestUpdate()
            },
          })}
        </label>
        <div class="octave" role="group" aria-label="Octave">
          <button type="button" title="Octave down · Z" aria-label="Octave down" ?disabled=${this.root === 0} @click=${() => this.octave(-1)}>−</button>
          <span>Octave<b>${this.root / 12 - 1}</b></span>
          <button type="button" title="Octave up · X" aria-label="Octave up" ?disabled=${this.root === 96} @click=${() => this.octave(1)}>+</button>
        </div>
        ${toggleButton(
          {
            text: 'Sustain',
            setting: 'sustain',
            hint: 'Hold Space for temporary sustain · CC 64',
            pressed: this.latch || this.space,
          },
          () => this.pedal(!this.latch, this.space),
        )}
        <button class="panic" type="button" @click=${this.panic}>Panic</button>
      </header>
      <div class="deck">
        <div class="wheels">${this.wheel(true)}${this.wheel(false)}</div>
        <div role="group" aria-label="Piano keys" class="keys"
          @pointerdown=${this.pointer} @pointermove=${this.pointer} @pointerup=${this.pointer}
          @pointercancel=${this.pointer} @lostpointercapture=${this.pointer}>
          ${keybed.map(({ i, x, black, letter, shift }) => {
            const note = this.root + i
            const name = nameOf(note)
            return html`<button type="button" tabindex=${i === 0 ? 0 : -1} data-note=${note}
              class=${black ? 'black' : 'white'} ?data-upper=${shift} style=${`--x:${x}`}
              aria-label=${name} aria-keyshortcuts=${shift ? `Shift+${letter}` : letter}
              aria-pressed=${pressed.has(note)}>
              ${black ? nothing : html`<span>${name}</span>`}
              <kbd>${shift ? '⇧' : ''}${letter}</kbd>
            </button>`
          })}
        </div>
      </div>
    </section>`
  }

  static override styles = css`
    :host{display:block;container:piano / inline-size;min-width:0;color-scheme:dark}
    *{box-sizing:border-box}
    .instrument{
      --ice:#87f4dd;--lamp:#ffce73;--mono:ui-monospace,"SFMono-Regular",Consolas,monospace;
      font:600 12px/1.1 system-ui,sans-serif;color:#f6f9fd;user-select:none;
      background:linear-gradient(105deg,#ffffff0c,transparent 32%,#0001 62%,#c2deff0a),
        linear-gradient(#536172,#394550 55px,#262e3a 100%);
      border:1px solid #11181e;box-shadow:inset 0 1px #ffffff57,inset 0 -2px #0c141a8f;
      padding:10px;outline:0;border-radius:5px
    }
    button,input,select{cursor:pointer;color:inherit;font:inherit;min-width:0;margin:0}
    button,select{padding:0 3px}
    button:disabled{cursor:default;opacity:.54}
    .instrument:focus-visible, :is(button,input,select):focus-visible{outline:2px solid var(--lamp);outline-offset:-2px}
    header{display:grid;grid-template-columns:80px minmax(0,1fr) minmax(94px,.45fr) 116px 84px 62px;gap:9px;align-items:center}
    .mark{display:grid;text-shadow:0 1px 1px #111c24}
    .mark em{font:italic 950 22px/1 system-ui;letter-spacing:-.06em;transform:skew(-6deg)}
    .mark small{display:flex;align-items:center;gap:5px;font:700 10px/1.4 var(--mono);letter-spacing:.25em;color:#b1f6ed}
    .mark small::after{content:"";height:7px;flex:1;transform:skew(-26deg);background:repeating-linear-gradient(90deg,#a1eee6 0 4px,transparent 4px 7px)}
    .screen{
      display:grid;grid-template-columns:72px minmax(0,1fr);gap:3px 9px;align-items:center;padding:5px;
      background:linear-gradient(#122129,#0c191d);border:1px solid #0a1217;border-radius:4px;
      box-shadow:0 1px #a5b4c066,inset 0 2px 5px #030b0ee6;
      font:600 12px/1.2 var(--mono);color:var(--ice)
    }
    select{grid-row:span 2;width:100%;height:34px;appearance:auto;color:var(--lamp);font-weight:700;
      background:#182932;border-radius:2px;border:1px solid #456068}
    .destination,.notes{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .notes{font:600 11px/1.2 var(--mono);color:#a7bbbc}
    .notes i,header button[aria-pressed]::before{content:'';display:inline-block;width:7px;height:7px;margin-right:6px;
      border-radius:50%;background:#283d42;box-shadow:0 0 0 1px #12191e,0 1px 0 1px #ffffff2a}
    .notes[data-playing]{color:var(--lamp)}
    .notes[data-playing] i{background:var(--lamp);box-shadow:0 0 6px #ffbb4280}
    header button{
      border:1px solid #17202a;border-radius:4px;min-height:35px;color:#f0f6fa;text-shadow:0 1px 1px #101826;
      background:linear-gradient(#536374,#293444);box-shadow:inset 0 1px #e0ebff48,0 2px #172329,0 3px 3px #0004;
      font:700 11px/1.1 system-ui,sans-serif
    }
    header button:hover:enabled,select:hover{filter:brightness(1.14)}
    header button:active:enabled,header button[aria-pressed=true]{
      box-shadow:inset 0 2px 4px #020c10a6;transform:translateY(1px);background:#1c3b40;color:#abffeb
    }
    header button[aria-pressed=true]::before{background:var(--ice);box-shadow:0 0 6px #52ffcc99}
    header .panic{background:linear-gradient(#985047,#632e2b);color:#fff3e8;border-color:#472320}
    .velocity,.octave span,.wheel{font:700 10px/1.1 system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#e3edf5}
    .velocity{display:grid;grid-template-columns:1fr auto;align-items:center;gap:2px 3px}
    b{color:var(--lamp);font:700 12px/1.1 var(--mono);letter-spacing:0}
    .octave{display:grid;grid-template-columns:1fr auto 1fr;gap:4px;align-items:center}
    .octave button{font-size:18px}
    .octave span{display:grid;text-align:center;gap:3px}
    .octave b{font-size:14px}
    input{appearance:none;outline-offset:1px;touch-action:none}
    .velocity input{grid-column:1/-1;width:100%;height:22px;background:linear-gradient(#0e161e 0 50%,#a1b3c455 85%,#c8d7ec55) center / 100% 6px no-repeat}
    .velocity input::-webkit-slider-thumb{
      appearance:none;width:14px;height:20px;border:1px solid #131920;border-radius:3px;
      background:linear-gradient(to right,#74818d,#bdc8cd 38%,#213439 40% 60%,#bdc8cd 62%,#798189);
      box-shadow:0 1px #0c121b,inset 0 1px #f5ffff
    }
    .velocity input::-moz-range-thumb{width:12px;height:18px;border:1px solid #131920;border-radius:3px;background:#c8d5df}
    .deck{display:grid;grid-template-columns:90px 1fr;gap:9px;margin-top:10px}
    .wheels{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:6px 2px;background:#202d38;
      border-radius:4px;box-shadow:inset 0 1px 4px #020709aa,0 1px #ffffff26}
    .wheel{display:grid;grid-template-rows:auto minmax(0,1fr) auto;justify-items:center;gap:4px;min-width:0}
    .wheel b{font-size:11px}
    .wheel input{
      writing-mode:vertical-lr;direction:rtl;inline-size:100%;min-inline-size:0;block-size:31px;
      --rib:linear-gradient(#536371,#121b24 7%,#293744 45%,#bed3da 46% 54%,#303e4b 55%,#131b25 92%,#495b6b);
      background:linear-gradient(#070c13,transparent 40%,transparent 60%,#080d14),
        repeating-linear-gradient(#243441 0 2px,#516070 2px 3px,#101821 3px 5px);
      border:1px solid #0c121a;border-radius:5px;box-shadow:inset 0 0 6px #000,0 1px #a29f9452
    }
    .wheel input::-webkit-slider-thumb{appearance:none;width:29px;height:25px;border:1px solid #080e12;border-radius:4px;
      background:var(--rib);box-shadow:0 2px 4px #000b}
    .wheel input::-moz-range-thumb{width:28px;height:24px;border:1px solid #080e12;border-radius:4px;background:var(--rib)}
    .keys{
      --whites:15;--unit:calc(100% / var(--whites));position:relative;min-width:0;
      height:clamp(128px,20cqi,198px);touch-action:none;-webkit-touch-callout:none;background:#0a1014;
      border:3px solid #151b24;border-top:6px solid #80393b;border-radius:4px;
      box-shadow:0 1px #65707b,0 -2px #141b21
    }
    .keys::after{content:'';pointer-events:none;position:absolute;z-index:3;inset:-6px 0 auto;height:22px;
      background:linear-gradient(#04060997,transparent)}
    .keys button{
      position:absolute;top:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;
      height:100%;left:calc(var(--unit) * var(--x));width:var(--unit);padding:0 0 13px;gap:3px;
      touch-action:none;border:1px solid #283034;border-radius:1px 1px 5px 5px;
      font:700 13px/1.1 var(--mono);letter-spacing:-.02em
    }
    .keys button>*{pointer-events:none}
    .keys kbd{font:600 11px/1.2 var(--mono);opacity:.75}
    .keys .white{
      color:#273642;
      background:linear-gradient(90deg,#bfbeb5,#f6f4ea 9%,#fffdf4 82%,#d7d7d1),
        #f7f6ee;box-shadow:inset 0 -5px #bebdb5,inset 0 -7px #e5e4de,inset 0 7px 13px #44321740
    }
    .keys .black{
      z-index:1;width:calc(var(--unit) * .59);transform:translateX(-50%);height:60%;color:#eff6ff;
      border:1px solid #05070a;border-bottom-width:3px;background:linear-gradient(90deg,#121922,#46505a 8%,#20272e 16%,#141921 77%,#2c333c 90%,#0f1419);
      box-shadow:inset 0 -5px #0b1015,inset 0 -7px #59616a,2px 3px 4px #1d212655
    }
    .keys .white[aria-pressed=true]{
      color:#242312;background:linear-gradient(#ffc565,#ffe19c,#ffce73);
      box-shadow:inset 0 -2px #d18e35,inset 0 8px 14px #57330945;
      padding-bottom:10px
    }
    .keys .black[aria-pressed=true]{
      color:#f2fffc;background:linear-gradient(#10383f,#116c6d);box-shadow:inset 0 -3px #71f1d9;
      padding-bottom:9px
    }
    .keys button:focus-visible{outline:3px solid #ed6a18;outline-offset:-4px}
    @media (hover:hover) {
      .keys button:hover[aria-pressed=false]{filter:brightness(.94)}
      .keys .black:hover[aria-pressed=false]{filter:brightness(1.28)}
    }
    @container piano (width < 760px) {
      header{grid-template-columns:minmax(94px,1fr) 120px 92px;gap:7px 9px}
      .mark{display:none}
      .screen{grid-area:1/1/2/3}
      .panic{grid-area:1/3/2/4}
      .deck{grid-template-columns:84px 1fr}
      .keys{height:145px}
      .keys button{font-size:12px}
      .keys kbd{font-size:10px}
    }
    @container piano (width < 640px) {
      .deck{grid-template-columns:1fr;gap:7px;margin-top:7px}
      .keys{--whites:8;height:clamp(126px,38cqi,168px)}
      .keys [data-upper]{display:none}
      .wheels{padding:3px 6px;gap:12px}
      .wheel{grid-template-columns:auto minmax(0,1fr) 33px;grid-template-rows:1fr;align-items:center;gap:4px}
      .wheel input{writing-mode:horizontal-tb;direction:ltr;inline-size:100%;block-size:28px;
        --rib:linear-gradient(90deg,#526573,#14202b 10%,#293744 44%,#a9c8da 44% 56%,#162432 56%,#13202d 90%,#506172);
        background:linear-gradient(90deg,#070c13,transparent 40%,transparent 60%,#080d14),
          repeating-linear-gradient(90deg,#243441 0 2px,#516070 2px 3px,#101821 3px 5px)}
      .wheel input::-webkit-slider-thumb{width:22px;height:26px}
      .wheel input::-moz-range-thumb{width:22px;height:24px}
    }
    @container piano (width < 390px) {
      .instrument{padding:7px}
      header{grid-template-columns:minmax(0,1fr) 106px 76px;gap:6px}
      .velocity,.octave span,.wheel{font-size:9px;letter-spacing:.01em}
      .wheels{gap:9px}
      .wheel{grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;gap:2px}
      .wheel input{grid-area:2/1/3/3}
      .wheel b{justify-self:end}
    }
    @container piano (width < 285px) {
      header{grid-template-columns:minmax(0,1fr) 78px}
      .panic{grid-area:2/2/3/3}
      .velocity{grid-area:2/1/3/2}
      .keys button{font-size:11px}
      .keys kbd{font-size:9px}
    }
  `
}
customElements.define('music-piano', MusicPiano)
